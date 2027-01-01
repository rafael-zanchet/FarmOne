import { authorizeAdminRequest } from "../../../../../lib/admin.js";
import { withFinancialAudit } from "../../../../../lib/financial-audit.js";
import { getPostgresPool } from "../../../../../lib/postgres.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isValidId(id) {
  return /^\d+$/.test(id);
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

export async function PATCH(request, context) {
  let access;
  try {
    access = await authorizeAdminRequest(request, ["finance.manage"]);
    if (access.response) {
      return access.response;
    }
  } catch (error) {
    console.error("Failed to authorize financial transaction update:", error);
    return Response.json(
      { error: "Não foi possível autorizar a operação." },
      { status: 503 },
    );
  }

  const { id } = await context.params;
  if (!isValidId(id)) {
    return Response.json({ error: "Transação inválida." }, { status: 400 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Envie um JSON válido." }, { status: 400 });
  }

  const amount = Number(body?.amount);
  if (
    !body ||
    typeof body.description !== "string" ||
    !body.description.trim() ||
    typeof body.category !== "string" ||
    !body.category.trim() ||
    !["income", "expense"].includes(body.type) ||
    (body.status !== undefined &&
      !["open", "confirmed"].includes(body.status)) ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    typeof body.paymentMethod !== "string" ||
    !body.paymentMethod.trim() ||
    typeof body.costCenter !== "string" ||
    !body.costCenter.trim() ||
    typeof body.bankAccount !== "string" ||
    !body.bankAccount.trim() ||
    typeof body.date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(body.date)
  ) {
    return Response.json(
      { error: "Preencha todos os campos com valores válidos." },
      { status: 400 },
    );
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
      { action: "update", entityType: "transactions" },
      async (client) => {
        const before = await client.query(
          "SELECT * FROM financial_transactions WHERE id = $1 FOR UPDATE",
          [id],
        );
        if (!before.rows[0]) return null;
        const result = await client.query(
          `WITH updated AS (
             UPDATE financial_transactions
             SET description = $1, category = $2, amount = $3,
                 transaction_type = $4, payment_method = $5,
                 cost_center = $6, bank_account = $7, counterparty_id = $8,
                 transaction_date = $9, status = $10,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $11
             RETURNING *
           )
           SELECT updated.*,
                  counterparties.name AS counterparty_name
           FROM updated
           LEFT JOIN financial_counterparties AS counterparties
             ON counterparties.id = updated.counterparty_id`,
          [
            body.description.trim(),
            body.category.trim(),
            amount,
            body.type,
            body.paymentMethod.trim(),
            body.costCenter.trim(),
            body.bankAccount.trim(),
            counterpartyId,
            body.date,
            body.status ?? before.rows[0].status,
            id,
          ],
        );
        const row = result.rows[0];
        return {
          id: row.id,
          oldValues: before.rows[0],
          newValues: row,
          result: mapTransaction(row),
        };
      },
    );
    if (!transaction) {
      return Response.json(
        { error: "Transação não encontrada." },
        { status: 404 },
      );
    }
    return Response.json({ transaction });
  } catch (error) {
    console.error("Failed to update financial transaction:", error);
    return Response.json(
      { error: "Não foi possível atualizar a transação." },
      { status: 503 },
    );
  }
}

export async function DELETE(request, context) {
  let access;
  try {
    access = await authorizeAdminRequest(request, ["finance.manage"]);
    if (access.response) {
      return access.response;
    }
  } catch (error) {
    console.error("Failed to authorize financial transaction deletion:", error);
    return Response.json(
      { error: "Não foi possível autorizar a operação." },
      { status: 503 },
    );
  }

  const { id } = await context.params;
  if (!isValidId(id)) {
    return Response.json({ error: "Transação inválida." }, { status: 400 });
  }

  try {
    const deleted = await withFinancialAudit(
      access.user,
      { action: "delete", entityType: "transactions" },
      async (client) => {
        const before = await client.query(
          "SELECT * FROM financial_transactions WHERE id = $1 FOR UPDATE",
          [id],
        );
        if (!before.rows[0]) return null;
        await client.query("DELETE FROM financial_transactions WHERE id = $1", [
          id,
        ]);
        return {
          id,
          oldValues: before.rows[0],
          newValues: null,
          result: { deleted: true },
        };
      },
    );
    if (!deleted) {
      return Response.json(
        { error: "Transação não encontrada." },
        { status: 404 },
      );
    }
    return Response.json(deleted);
  } catch (error) {
    console.error("Failed to delete financial transaction:", error);
    return Response.json(
      { error: "Não foi possível excluir a transação." },
      { status: 503 },
    );
  }
}
