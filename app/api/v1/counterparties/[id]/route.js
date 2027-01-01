import {
  authorizeAdminRequest,
  isValidDatabaseId,
} from "../../../../../lib/admin.js";
import { withFinancialAudit } from "../../../../../lib/financial-audit.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function validateBody(body) {
  return (
    body &&
    typeof body.name === "string" &&
    body.name.trim() &&
    ["customer", "supplier", "both"].includes(body.type) &&
    (body.document === undefined ||
      body.document === null ||
      typeof body.document === "string")
  );
}

function mapCounterparty(row) {
  return {
    id: String(row.id),
    name: row.name,
    document: row.document,
    type: row.party_type,
    active: row.active,
  };
}

export async function PATCH(request, context) {
  let access;
  try {
    access = await authorizeAdminRequest(request, ["finance.manage"]);
    if (access.response) return access.response;
  } catch (error) {
    console.error("Failed to authorize counterparty update:", error);
    return Response.json(
      { error: "Não foi possível autorizar a operação." },
      { status: 503 },
    );
  }

  const { id } = await context.params;
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Envie um JSON válido." }, { status: 400 });
  }
  if (!isValidDatabaseId(id) || !validateBody(body)) {
    return Response.json(
      { error: "Informe os dados válidos do cliente ou fornecedor." },
      { status: 400 },
    );
  }

  try {
    const counterparty = await withFinancialAudit(
      access.user,
      { action: "update", entityType: "counterparties" },
      async (client) => {
        const before = await client.query(
          `SELECT * FROM financial_counterparties
           WHERE id = $1 AND active = TRUE
           FOR UPDATE`,
          [id],
        );
        if (!before.rows[0]) return null;
        const result = await client.query(
          `UPDATE financial_counterparties
           SET name = $1, document = $2, party_type = $3,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $4
           RETURNING *`,
          [
            body.name.trim(),
            typeof body.document === "string" && body.document.trim()
              ? body.document.trim()
              : null,
            body.type,
            id,
          ],
        );
        const row = result.rows[0];
        return {
          id: row.id,
          oldValues: before.rows[0],
          newValues: row,
          result: { counterparty: mapCounterparty(row) },
        };
      },
    );
    if (!counterparty) {
      return Response.json(
        { error: "Cliente ou fornecedor não encontrado." },
        { status: 404 },
      );
    }
    return Response.json(counterparty);
  } catch (error) {
    if (error.code === "23505") {
      return Response.json(
        { error: "Já existe um cliente ou fornecedor com este nome." },
        { status: 409 },
      );
    }
    console.error("Failed to update financial counterparty:", error);
    return Response.json(
      { error: "Não foi possível atualizar o cadastro." },
      { status: 503 },
    );
  }
}

export async function DELETE(request, context) {
  let access;
  try {
    access = await authorizeAdminRequest(request, ["finance.manage"]);
    if (access.response) return access.response;
  } catch (error) {
    console.error("Failed to authorize counterparty deletion:", error);
    return Response.json(
      { error: "Não foi possível autorizar a operação." },
      { status: 503 },
    );
  }

  const { id } = await context.params;
  if (!isValidDatabaseId(id)) {
    return Response.json(
      { error: "Cliente ou fornecedor inválido." },
      { status: 400 },
    );
  }

  try {
    const deleted = await withFinancialAudit(
      access.user,
      { action: "delete", entityType: "counterparties" },
      async (client) => {
        const result = await client.query(
          `UPDATE financial_counterparties
           SET active = FALSE, updated_at = CURRENT_TIMESTAMP
           WHERE id = $1 AND active = TRUE
           RETURNING *`,
          [id],
        );
        const row = result.rows[0];
        if (!row) return null;
        return {
          id: row.id,
          oldValues: { ...row, active: true },
          newValues: row,
          result: { deleted: true },
        };
      },
    );
    if (!deleted) {
      return Response.json(
        { error: "Cliente ou fornecedor não encontrado." },
        { status: 404 },
      );
    }
    return Response.json(deleted);
  } catch (error) {
    console.error("Failed to delete financial counterparty:", error);
    return Response.json(
      { error: "Não foi possível excluir o cadastro." },
      { status: 503 },
    );
  }
}
