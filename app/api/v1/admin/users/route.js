import { authorizeAdminRequest } from "../../../../../lib/admin.js";
import { getPostgresPool } from "../../../../../lib/postgres.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const access = await authorizeAdminRequest(request, ["users.manage"]);
    if (access.response) {
      return access.response;
    }

    const result = await getPostgresPool().query(
      `SELECT app_users.id, app_users.email, app_users.email_verified_at,
              app_users.created_at, app_users.profile_id,
              app_access_profiles.name AS profile_name
       FROM app_users
       JOIN app_access_profiles ON app_access_profiles.id = app_users.profile_id
       ORDER BY LOWER(app_users.email)`,
    );

    return Response.json({
      users: result.rows.map((user) => ({
        ...user,
        id: String(user.id),
        profile_id: String(user.profile_id),
      })),
    });
  } catch (error) {
    console.error("Failed to retrieve users for administration:", error);
    return Response.json(
      { error: "Não foi possível carregar os usuários." },
      { status: 503 },
    );
  }
}
