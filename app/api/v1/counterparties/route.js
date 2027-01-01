import { authorizeAdminRequest } from "../../../../lib/admin.js";
import { withFinancialAudit } from "../../../../lib/financial-audit.js";
import { getPostgresPool } from "../../../../lib/postgres.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function mapCounterparty(row) {
  return {
    id: String(row.id),
    name: row.name,
    document: row.document,
    type: row.party_type,
    active: row.active,
  };
}

export async function GET(request) {
  try {
    const access = await authorizeAdminRequest(request, ["finance.manage"]);
    if (access.response) {
      return access.response;
    }

    const result = await getPostgresPool().query(
      `SELECT * FROM financial_counterparties
       WHERE active = TRUE
       ORDER BY LOWER(name)`,
    );
    return Response.json({
      counterparties: result.rows.map(mapCounterparty),
    });
  } catch (error) {
    console.error("Failed to retrieve financial counterparties:", error);
    return Response.json(
      { error: "Não foi possível carregar clientes e fornecedores." },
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
    console.error("Failed to authorize counterparty creation:", error);
    return Response.json(
      { error: "Não foi possível autorizar o cadastro." },
      { status: 503 },
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Envie um JSON válido." }, { status: 400 });
  }

  if (
    !body ||
    typeof body.name !== "string" ||
    !body.name.trim() ||
    !["customer", "supplier", "both"].includes(body.type)
  ) {
    return Response.json(
      { error: "Informe o nome e o tipo do cliente ou fornecedor." },
      { status: 400 },
    );
  }

  try {
    const counterparty = await withFinancialAudit(
      access.user,
      { action: "create", entityType: "counterparties" },
      async (client) => {
        const result = await client.query(
          `INSERT INTO financial_counterparties (name, document, party_type)
           VALUES ($1, $2, $3)
           RETURNING *`,
          [
            body.name.trim(),
            typeof body.document === "string" && body.document.trim()
              ? body.document.trim()
              : null,
            body.type,
          ],
        );
        const row = result.rows[0];
        return {
          id: row.id,
          newValues: row,
          result: mapCounterparty(row),
        };
      },
    );
    return Response.json({ counterparty }, { status: 201 });
  } catch (error) {
    if (error.code === "23505") {
      return Response.json(
        { error: "Já existe um cliente ou fornecedor com este nome." },
        { status: 409 },
      );
    }
    console.error("Failed to create financial counterparty:", error);
    return Response.json(
      { error: "Não foi possível cadastrar o cliente ou fornecedor." },
      { status: 503 },
    );
  }
}
