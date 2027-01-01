import { authorizeAdminRequest } from "../../../../lib/admin.js";
import { getPostgresPool } from "../../../../lib/postgres.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const access = await authorizeAdminRequest(request, ["finance.manage"]);
    if (access.response) return access.response;

    const result = await getPostgresPool().query(
      `SELECT id, user_email, action, entity_type, entity_id,
              old_values, new_values, changed_at
       FROM financial_audit_log
       ORDER BY changed_at DESC, id DESC
       LIMIT 50`,
    );
    return Response.json({
      changes: result.rows.map((row) => ({
        ...row,
        id: String(row.id),
        entity_id: String(row.entity_id),
        changed_at: row.changed_at.toISOString(),
      })),
    });
  } catch (error) {
    console.error("Failed to retrieve financial audit log:", error);
    return Response.json(
      { error: "Não foi possível carregar o histórico financeiro." },
      { status: 503 },
    );
  }
}
