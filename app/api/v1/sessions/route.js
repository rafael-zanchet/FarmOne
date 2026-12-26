import { NextResponse } from "next/server";
import { getPostgresPool } from "../../../../lib/postgres.js";
import {
  createSessionToken,
  getSessionCookieOptions,
  hashToken,
  isValidEmail,
  normalizeEmail,
  SESSION_COOKIE_NAME,
  SESSION_DURATION_SECONDS,
  verifyPassword,
  verifyPasswordForUnknownUser,
} from "../../../../lib/auth.js";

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
    typeof body.password !== "string" ||
    body.password.length > 128
  ) {
    return Response.json(
      { error: "Informe seu email e senha." },
      { status: 400 },
    );
  }

  try {
    const email = normalizeEmail(body.email);
    const result = await getPostgresPool().query(
      `SELECT id, password_hash, email_verified_at
       FROM app_users
       WHERE email = $1`,
      [email],
    );
    const user = result.rows[0];
    const passwordMatches = user
      ? await verifyPassword(body.password, user.password_hash)
      : await verifyPasswordForUnknownUser(body.password);

    if (!user || !passwordMatches || !user.email_verified_at) {
      return Response.json(
        {
          error:
            "Email ou senha incorretos. Confirme o email se ainda não o fez.",
        },
        { status: 401 },
      );
    }

    const token = createSessionToken();
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + SESSION_DURATION_SECONDS * 1000);
    const pool = getPostgresPool();
    await pool.query(
      "DELETE FROM app_sessions WHERE expires_at <= CURRENT_TIMESTAMP",
    );
    await pool.query(
      `INSERT INTO app_sessions (token_hash, user_id, expires_at)
       VALUES ($1, $2, $3)`,
      [tokenHash, user.id, expiresAt],
    );

    const response = NextResponse.json({ message: "Entrada realizada." });
    response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return response;
  } catch (error) {
    console.error("Failed to create session:", error);
    return Response.json(
      { error: "Não foi possível entrar. Tente novamente." },
      { status: 503 },
    );
  }
}

export async function DELETE(request) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  try {
    if (token) {
      await getPostgresPool().query(
        "DELETE FROM app_sessions WHERE token_hash = $1",
        [hashToken(token)],
      );
    }

    const response = NextResponse.json({ message: "Você saiu da conta." });
    response.cookies.set(SESSION_COOKIE_NAME, "", {
      ...getSessionCookieOptions(),
      maxAge: 0,
    });
    return response;
  } catch (error) {
    console.error("Failed to end session:", error);
    return Response.json(
      { error: "Não foi possível sair da conta." },
      { status: 503 },
    );
  }
}
