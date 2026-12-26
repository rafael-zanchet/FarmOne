import { getPostgresPool } from "../../../../../lib/postgres.js";
import { hashToken, SESSION_COOKIE_NAME } from "../../../../../lib/auth.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return Response.json(
      { error: "É necessário entrar na conta." },
      { status: 401 },
    );
  }

  try {
    const result = await getPostgresPool().query(
      `SELECT app_users.email
       FROM app_sessions
       JOIN app_users ON app_users.id = app_sessions.user_id
       WHERE app_sessions.token_hash = $1
         AND app_sessions.expires_at > CURRENT_TIMESTAMP
         AND app_users.email_verified_at IS NOT NULL`,
      [hashToken(token)],
    );

    if (!result.rows[0]) {
      return Response.json(
        { error: "A sessão expirou. Entre novamente." },
        { status: 401 },
      );
    }

    return Response.json({ user: result.rows[0] });
  } catch (error) {
    console.error("Failed to retrieve current user:", error);
    return Response.json(
      { error: "Não foi possível carregar a conta." },
      { status: 503 },
    );
  }
}
