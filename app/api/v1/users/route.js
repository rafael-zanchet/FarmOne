import { getPostgresPool } from "../../../../lib/postgres.js";
import {
  createVerificationToken,
  hashPassword,
  hashToken,
  isValidEmail,
  isValidPassword,
  normalizeEmail,
  VERIFICATION_TOKEN_DURATION_HOURS,
} from "../../../../lib/auth.js";
import { sendVerificationEmail } from "../../../../lib/email.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Envie um JSON válido." }, { status: 400 });
  }

  if (
    !body ||
    typeof body !== "object" ||
    !isValidEmail(body.email) ||
    !isValidPassword(body.password)
  ) {
    return Response.json(
      {
        error: "Informe um email válido e uma senha com 12 a 128 caracteres.",
      },
      { status: 400 },
    );
  }

  const email = normalizeEmail(body.email);
  let passwordHash;
  try {
    passwordHash = await hashPassword(body.password);
  } catch (error) {
    console.error("Failed to hash user password:", error);
    return Response.json(
      { error: "Não foi possível concluir o cadastro. Tente novamente." },
      { status: 503 },
    );
  }
  const token = createVerificationToken();
  const tokenHash = hashToken(token);
  const pool = getPostgresPool();
  let shouldSendEmail = false;

  try {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const inserted = await client.query(
        `INSERT INTO app_users (email, password_hash, profile_id)
         SELECT $1, $2, id
         FROM app_access_profiles
         WHERE LOWER(name) = LOWER('Usuário')
         ON CONFLICT DO NOTHING
         RETURNING id, email_verified_at`,
        [email, passwordHash],
      );

      let user = inserted.rows[0];
      if (!user) {
        const existing = await client.query(
          "SELECT id, email_verified_at FROM app_users WHERE LOWER(email) = $1",
          [email],
        );
        user = existing.rows[0];
      }

      if (user && !user.email_verified_at) {
        const tokenExpiry = new Date(
          Date.now() + VERIFICATION_TOKEN_DURATION_HOURS * 60 * 60 * 1000,
        );
        await client.query(
          `UPDATE app_users
           SET email_verification_token_hash = $2,
               email_verification_expires_at = $3
           WHERE id = $1`,
          [user.id, tokenHash, tokenExpiry],
        );
        shouldSendEmail = true;
      }

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error("Failed to register user:", error);
    return Response.json(
      { error: "Não foi possível concluir o cadastro. Tente novamente." },
      { status: 503 },
    );
  }

  if (shouldSendEmail) {
    try {
      await sendVerificationEmail(email, token);
    } catch (error) {
      console.error("Failed to send email verification:", error);
      return Response.json(
        {
          error:
            "Cadastro salvo, mas não foi possível enviar o email de confirmação. Tente novamente.",
        },
        { status: 503 },
      );
    }
  }

  return Response.json(
    {
      message:
        "Se o email puder receber confirmação, enviaremos um link para concluir o cadastro.",
    },
    { status: 202 },
  );
}
