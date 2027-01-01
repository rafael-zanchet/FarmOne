import { authorizeAdminRequest } from "../../../../lib/admin.js";
import { withFinancialAudit } from "../../../../lib/financial-audit.js";
import { getPostgresPool } from "../../../../lib/postgres.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function validateTransaction(body) {
  if (!body || typeof body !== "object") {
    return "Envie um JSON válido.";
  }

  const textFields = [
    ["description", "Descrição"],
    ["category", "Categoria"],
    ["paymentMethod", "Forma de pagamento"],
    ["costCenter", "Centro de custo"],
    ["bankAccount", "Conta bancária"],
  ];
  for (const [field, label] of textFields) {
    if (typeof body[field] !== "string" || !body[field].trim()) {
      return `${label} é obrigatório.`;
    }
  }

  if (!["income", "expense"].includes(body.type)) {
    return "Tipo da transação inválido.";
  }

  if (
    body.status !== undefined &&
    !["open", "confirmed"].includes(body.status)
  ) {
    return "Status do lançamento inválido.";
  }

  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return "Informe um valor válido maior que zero.";
  }

  if (typeof body.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
    return "Informe uma data válida.";
  }

  return null;
}

async function validateCatalogOptions(body) {
  const pool = getPostgresPool();
  const checks = [
    ["category", "Categoria", "financial_categories"],
    ["paymentMethod", "Forma de pagamento", "financial_payment_methods"],
    ["costCenter", "Centro de custo", "financial_cost_centers"],
    ["bankAccount", "Conta bancária", "financial_bank_accounts"],
  ];

  for (const [field, label, table] of checks) {
    const result = await pool.query(
      `SELECT id
       FROM ${table}
       WHERE LOWER(name) = LOWER($1) AND active = TRUE`,
      [body[field].trim()],
    );
    if (!result.rows[0]) {
      return `${label} não encontrado no cadastro.`;
    }
  }
  return null;
}

function mapTransaction(row) {
  const date =
    typeof row.transaction_date === "string"
      ? row.transaction_date.slice(0, 10)
      : row.transaction_date.toISOString().slice(0, 10);

  return {
    id: String(row.id),
    description: row.description,
    category: row.category,
    amount: Number(row.amount),
    type: row.transaction_type,
    status: row.status,
    paymentMethod: row.payment_method,
    costCenter: row.cost_center,
    bankAccount: row.bank_account,
    counterpartyId: row.counterparty_id ? String(row.counterparty_id) : null,
    counterpartyName: row.counterparty_name || null,
    counterparty: row.counterparty_name || null,
    date,
  };
}

export async function GET(request) {
  try {
    const access = await authorizeAdminRequest(request, ["finance.manage"]);
    if (access.response) {
      return access.response;
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");
    const category = searchParams.get("category");
    const from = searchParams.get("from");
    const to = searchParams.get("to");

    const conditions = [];
    const values = [];
    if (["income", "expense"].includes(type)) {
      values.push(type);
      conditions.push(`transaction_type = $${values.length}`);
    }
    if (category) {
      values.push(category);
      conditions.push(`category = $${values.length}`);
    }
    if (from) {
      values.push(from);
      conditions.push(`transaction_date >= $${values.length}::DATE`);
    }
    if (to) {
      values.push(to);
      conditions.push(`transaction_date <= $${values.length}::DATE`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const result = await getPostgresPool().query(
      `SELECT transactions.*,
              counterparties.name AS counterparty_name
       FROM financial_transactions AS transactions
       LEFT JOIN financial_counterparties AS counterparties
         ON counterparties.id = transactions.counterparty_id
       ${where}
       ORDER BY transactions.transaction_date DESC, transactions.id DESC`,
      values,
    );

    return Response.json({ transactions: result.rows.map(mapTransaction) });
  } catch (error) {
    console.error("Failed to retrieve financial transactions:", error);
    return Response.json(
      { error: "Não foi possível carregar as transações." },
      { status: 503 },
    );
  }
}

export async function POST(request) {
  let access;
  try {
    access = await authorizeAdminRequest(request, ["finance.manage"]);
    if (access.response) {
      return access.response;
    }
  } catch (error) {
    console.error("Failed to authorize financial transaction creation:", error);
    return Response.json(
      { error: "Não foi possível autorizar a operação." },
      { status: 503 },
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Envie um JSON válido." }, { status: 400 });
  }

  const validationError = validateTransaction(body);
  if (validationError) {
    return Response.json({ error: validationError }, { status: 400 });
  }

  try {
    const catalogError = await validateCatalogOptions(body);
    if (catalogError) {
      return Response.json({ error: catalogError }, { status: 400 });
    }
  } catch (error) {
    console.error("Failed to validate financial catalog options:", error);
    return Response.json(
      { error: "Não foi possível validar os cadastros financeiros." },
      { status: 503 },
    );
  }

  try {
    const counterpartyId =
      body.counterpartyId ?? body.counterparty_id ?? body.counterparty ?? null;
    if (counterpartyId !== null && !/^\d+$/.test(String(counterpartyId))) {
      return Response.json(
        { error: "Cliente ou fornecedor inválido." },
        { status: 400 },
      );
    }
    if (counterpartyId !== null) {
      const counterparty = await getPostgresPool().query(
        `SELECT id FROM financial_counterparties
         WHERE id = $1 AND active = TRUE`,
        [counterpartyId],
      );
      if (!counterparty.rows[0]) {
        return Response.json(
          { error: "Cliente ou fornecedor não encontrado." },
          { status: 400 },
        );
      }
    }

    const transaction = await withFinancialAudit(
      access.user,
      { action: "create", entityType: "transactions" },
      async (client) => {
        const result = await client.query(
          `INSERT INTO financial_transactions
            (description, category, amount, transaction_type, payment_method,
             cost_center, bank_account, counterparty_id, transaction_date, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           RETURNING *`,
          [
            body.description.trim(),
            body.category.trim(),
            Number(body.amount),
            body.type,
            body.paymentMethod.trim(),
            body.costCenter.trim(),
            body.bankAccount.trim(),
            counterpartyId,
            body.date,
            body.status ?? "open",
          ],
        );
        const row = result.rows[0];
        if (counterpartyId) {
          const counterparty = await client.query(
            "SELECT name FROM financial_counterparties WHERE id = $1",
            [counterpartyId],
          );
          row.counterparty_name = counterparty.rows[0]?.name || null;
        }
        return {
          id: row.id,
          newValues: row,
          result: mapTransaction(row),
        };
      },
    );
    return Response.json({ transaction }, { status: 201 });
  } catch (error) {
    console.error("Failed to create financial transaction:", error);
    return Response.json(
      { error: "Não foi possível cadastrar a transação." },
      { status: 503 },
    );
  }
}
