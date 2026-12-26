import { getPostgresPool } from "../../../../../lib/postgres.js";
import {
  createVerificationToken,
  hashToken,
  isValidEmail,
  normalizeEmail,
  VERIFICATION_TOKEN_DURATION_HOURS,
} from "../../../../../lib/auth.js";
import { sendVerificationEmail } from "../../../../../lib/email.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Envie um JSON válido." }, { status: 400 });
  }

  if (!body || !isValidEmail(body.email)) {
    return Response.json(
      { error: "Informe um email válido." },
      { status: 400 },
    );
  }

  const email = normalizeEmail(body.email);
  const token = createVerificationToken();

  try {
    const result = await getPostgresPool().query(
      `UPDATE app_users
       SET email_verification_token_hash = $2,
           email_verification_expires_at = $3
       WHERE email = $1
         AND email_verified_at IS NULL
       RETURNING id`,
      [
        email,
        hashToken(token),
        new Date(
          Date.now() + VERIFICATION_TOKEN_DURATION_HOURS * 60 * 60 * 1000,
        ),
      ],
    );

    if (result.rowCount === 1) {
      try {
        await sendVerificationEmail(email, token);
      } catch (error) {
        console.error("Failed to resend email verification:", error);
        return Response.json(
          { error: "Não foi possível enviar o email. Tente novamente." },
          { status: 503 },
        );
      }
    }

    return Response.json({
      message:
        "Se houver um cadastro pendente para esse email, enviaremos um novo link.",
    });
  } catch (error) {
    console.error("Failed to resend email verification:", error);
    return Response.json(
      { error: "Não foi possível solicitar outro email. Tente novamente." },
      { status: 503 },
    );
  }
}
