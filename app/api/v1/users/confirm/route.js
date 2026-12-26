import { hashToken } from "../../../../../lib/auth.js";
import { getPostgresPool } from "../../../../../lib/postgres.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Envie um JSON válido." }, { status: 400 });
  }

  if (!body || typeof body.token !== "string" || body.token.length > 128) {
    return Response.json(
      { error: "O link de confirmação é inválido ou expirou." },
      { status: 400 },
    );
  }

  try {
    const result = await getPostgresPool().query(
      `UPDATE app_users
       SET email_verified_at = CURRENT_TIMESTAMP,
           email_verification_token_hash = NULL,
           email_verification_expires_at = NULL
       WHERE email_verification_token_hash = $1
         AND email_verification_expires_at > CURRENT_TIMESTAMP
         AND email_verified_at IS NULL
       RETURNING id`,
      [hashToken(body.token)],
    );

    if (result.rowCount !== 1) {
      return Response.json(
        { error: "O link de confirmação é inválido ou expirou." },
        { status: 400 },
      );
    }

    return Response.json({ message: "Email confirmado. Você já pode entrar." });
  } catch (error) {
    console.error("Failed to confirm email:", error);
    return Response.json(
      { error: "Não foi possível confirmar o email. Tente novamente." },
      { status: 503 },
    );
  }
}
