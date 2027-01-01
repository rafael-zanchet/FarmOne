import { authorizeAdminRequest } from "../../../../../lib/admin.js";
import { withFinancialAudit } from "../../../../../lib/financial-audit.js";
import { catalogs } from "../route.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function getCatalog(request) {
  const kind = new URL(request.url).searchParams.get("kind");
  return catalogs[kind] ? { kind, ...catalogs[kind] } : null;
}

function isValidId(id) {
  return /^[1-9]\d{0,18}$/.test(id);
}

export async function PATCH(request, context) {
  let access;
  try {
    access = await authorizeAdminRequest(request, ["finance.manage"]);
    if (access.response) return access.response;
  } catch (error) {
    console.error("Failed to authorize financial option update:", error);
    return Response.json(
      { error: "Não foi possível autorizar a operação." },
      { status: 503 },
    );
  }

  const { id } = await context.params;
  const catalog = getCatalog(request);
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Envie um JSON válido." }, { status: 400 });
  }
  if (
    !isValidId(id) ||
    !catalog ||
    body?.kind !== catalog.kind ||
    typeof body.name !== "string" ||
    !body.name.trim()
  ) {
    return Response.json(
      { error: "Informe um cadastro e um nome válidos." },
      { status: 400 },
    );
  }

  try {
    const option = await withFinancialAudit(
      access.user,
      { action: "update", entityType: catalog.kind },
      async (client) => {
        const before = await client.query(
          `SELECT id, name
           FROM ${catalog.table}
           WHERE id = $1 AND active = TRUE
           FOR UPDATE`,
          [id],
        );
        if (!before.rows[0]) return null;
        const updated = await client.query(
          `UPDATE ${catalog.table}
           SET name = $1
           WHERE id = $2
           RETURNING id, name`,
          [body.name.trim(), id],
        );
        const row = updated.rows[0];
        return {
          id: row.id,
          oldValues: before.rows[0],
          newValues: row,
          result: { option: { id: String(row.id), name: row.name } },
        };
      },
    );
    if (!option) {
      return Response.json(
        { error: "Cadastro não encontrado." },
        { status: 404 },
      );
    }
    return Response.json(option);
  } catch (error) {
    if (error.code === "23505") {
      return Response.json(
        { error: "Já existe um cadastro com este nome." },
        { status: 409 },
      );
    }
    console.error("Failed to update financial option:", error);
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
    console.error("Failed to authorize financial option deletion:", error);
    return Response.json(
      { error: "Não foi possível autorizar a operação." },
      { status: 503 },
    );
  }

  const { id } = await context.params;
  const catalog = getCatalog(request);
  if (!isValidId(id) || !catalog) {
    return Response.json(
      { error: "Cadastro financeiro inválido." },
      { status: 400 },
    );
  }

  try {
    const deleted = await withFinancialAudit(
      access.user,
      { action: "delete", entityType: catalog.kind },
      async (client) => {
        const result = await client.query(
          `UPDATE ${catalog.table}
           SET active = FALSE
           WHERE id = $1 AND active = TRUE
           RETURNING id, name, active`,
          [id],
        );
        const row = result.rows[0];
        if (!row) return null;
        return {
          id: row.id,
          oldValues: { id: row.id, name: row.name, active: true },
          newValues: row,
          result: { deleted: true },
        };
      },
    );
    if (!deleted) {
      return Response.json(
        { error: "Cadastro não encontrado." },
        { status: 404 },
      );
    }
    return Response.json(deleted);
  } catch (error) {
    console.error("Failed to delete financial option:", error);
    return Response.json(
      { error: "Não foi possível excluir o cadastro." },
      { status: 503 },
    );
  }
}
