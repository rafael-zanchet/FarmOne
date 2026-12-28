import { authorizeAdminRequest } from "../../../../lib/admin.js";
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

  if (
    typeof body.counterparty !== "string" ||
    !body.counterparty.trim() ||
    body.counterparty.trim().length > 120
  ) {
    return "Cliente/fornecedor é obrigatório e deve ter até 120 caracteres.";
  }

  if (!["income", "expense"].includes(body.type)) {
    return "Tipo da transação inválido.";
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

function mapTransaction(row) {
  const date =
    typeof row.transaction_date === "string"
      ? row.transaction_date.slice(0, 10)
      : row.transaction_date.toISOString().slice(0, 10);

  return {
    id: String(row.id),
    description: row.description,
    counterparty: row.counterparty,
    category: row.category,
    amount: Number(row.amount),
    type: row.transaction_type,
    paymentMethod: row.payment_method,
    costCenter: row.cost_center,
    bankAccount: row.bank_account,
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
      `SELECT * FROM financial_transactions
       ${where}
       ORDER BY transaction_date DESC, id DESC`,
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
  try {
    const access = await authorizeAdminRequest(request, ["finance.manage"]);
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
    const result = await getPostgresPool().query(
      `INSERT INTO financial_transactions
        (description, counterparty, category, amount, transaction_type,
         payment_method, cost_center, bank_account, transaction_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        body.description.trim(),
        body.counterparty.trim(),
        body.category.trim(),
        Number(body.amount),
        body.type,
        body.paymentMethod.trim(),
        body.costCenter.trim(),
        body.bankAccount.trim(),
        body.date,
      ],
    );
    return Response.json(
      { transaction: mapTransaction(result.rows[0]) },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to create financial transaction:", error);
    return Response.json(
      { error: "Não foi possível cadastrar a transação." },
      { status: 503 },
    );
  }
}
