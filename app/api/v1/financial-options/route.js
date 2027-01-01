import { authorizeAdminRequest } from "../../../../lib/admin.js";
import { withFinancialAudit } from "../../../../lib/financial-audit.js";
import { getPostgresPool } from "../../../../lib/postgres.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const catalogs = {
  categories: {
    table: "financial_categories",
  },
  paymentMethods: {
    table: "financial_payment_methods",
  },
  costCenters: {
    table: "financial_cost_centers",
  },
  bankAccounts: {
    table: "financial_bank_accounts",
  },
};

function mapOption(row) {
  return { id: String(row.id), name: row.name };
}

export async function GET(request) {
  try {
    const access = await authorizeAdminRequest(request, ["finance.manage"]);
    if (access.response) return access.response;

    const pool = getPostgresPool();
    const result = {};
    for (const [key, catalog] of Object.entries(catalogs)) {
      const options = await pool.query(
        `SELECT id, name
         FROM ${catalog.table}
         WHERE active = TRUE
         ORDER BY LOWER(name)`,
      );
      result[key] = options.rows.map(mapOption);
    }
    return Response.json(result);
  } catch (error) {
    console.error("Failed to retrieve financial options:", error);
    return Response.json(
      { error: "Não foi possível carregar os cadastros financeiros." },
      { status: 503 },
    );
  }
}

export async function POST(request) {
  try {
    const access = await authorizeAdminRequest(request, ["finance.manage"]);
    if (access.response) return access.response;

    const body = await request.json();
    if (
      !body ||
      !catalogs[body.kind] ||
      typeof body.name !== "string" ||
      !body.name.trim()
    ) {
      return Response.json(
        { error: "Informe o tipo e o nome do cadastro." },
        { status: 400 },
      );
    }

    const catalog = catalogs[body.kind];
    const option = await withFinancialAudit(
      access.user,
      { action: "create", entityType: body.kind },
      async (client) => {
        const result = await client.query(
          `INSERT INTO ${catalog.table} (name)
           VALUES ($1)
           RETURNING id, name`,
          [body.name.trim()],
        );
        const row = result.rows[0];
        return {
          id: row.id,
          newValues: row,
          result: mapOption(row),
        };
      },
    );
    return Response.json({ option }, { status: 201 });
  } catch (error) {
    if (error.code === "23505") {
      return Response.json(
        { error: "Já existe um cadastro com este nome." },
        { status: 409 },
      );
    }
    console.error("Failed to create financial option:", error);
    return Response.json(
      { error: "Não foi possível cadastrar a opção." },
      { status: 503 },
    );
  }
}
