import { authorizeAdminRequest } from "../../../../../lib/admin.js";
import { getPostgresPool } from "../../../../../lib/postgres.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isValidId(id) {
  return /^\d+$/.test(id);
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

export async function PATCH(request, context) {
  try {
    const access = await authorizeAdminRequest(request, ["finance.manage"]);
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
    typeof body.counterparty !== "string" ||
    !body.counterparty.trim() ||
    body.counterparty.trim().length > 120 ||
    typeof body.category !== "string" ||
    !body.category.trim() ||
    !["income", "expense"].includes(body.type) ||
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
    const result = await getPostgresPool().query(
      `UPDATE financial_transactions
       SET description = $1, counterparty = $2, category = $3, amount = $4,
           transaction_type = $5, payment_method = $6,
           cost_center = $7, bank_account = $8, transaction_date = $9,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $10
       RETURNING *`,
      [
        body.description.trim(),
        body.counterparty.trim(),
        body.category.trim(),
        amount,
        body.type,
        body.paymentMethod.trim(),
        body.costCenter.trim(),
        body.bankAccount.trim(),
        body.date,
        id,
      ],
    );
    if (!result.rows[0]) {
      return Response.json(
        { error: "Transação não encontrada." },
        { status: 404 },
      );
    }
    return Response.json({ transaction: mapTransaction(result.rows[0]) });
  } catch (error) {
    console.error("Failed to update financial transaction:", error);
    return Response.json(
      { error: "Não foi possível atualizar a transação." },
      { status: 503 },
    );
  }
}

export async function DELETE(request, context) {
  try {
    const access = await authorizeAdminRequest(request, ["finance.manage"]);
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
    const result = await getPostgresPool().query(
      "DELETE FROM financial_transactions WHERE id = $1 RETURNING id",
      [id],
    );
    if (!result.rows[0]) {
      return Response.json(
        { error: "Transação não encontrada." },
        { status: 404 },
      );
    }
    return Response.json({ deleted: true });
  } catch (error) {
    console.error("Failed to delete financial transaction:", error);
    return Response.json(
      { error: "Não foi possível excluir a transação." },
      { status: 503 },
    );
  }
}
