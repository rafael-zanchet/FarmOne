import pg from "pg";
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";

const { Client } = pg;
const baseUrl = process.env.TEST_BASE_URL;

if (!baseUrl) {
  throw new Error("TEST_BASE_URL must be set by npm test.");
}

async function readPostgresSettings() {
  const client = createPostgresClient();

  try {
    await client.connect();
    const result = await client.query(`
      SELECT
        current_setting('server_version') AS version,
        current_setting('max_connections')::integer AS "maxConnections"
    `);
    return result.rows[0];
  } finally {
    await client.end();
  }
}

function createPostgresClient() {
  return new Client(
    process.env.DATABASE_URL
      ? {
          connectionString: process.env.DATABASE_URL,
          ssl: { rejectUnauthorized: true },
        }
      : {
          host: process.env.POSTGRES_HOST,
          port: Number(process.env.POSTGRES_PORT),
          database: process.env.POSTGRES_DB,
          user: process.env.POSTGRES_USER,
          password: process.env.POSTGRES_PASSWORD,
        },
  );
}

async function waitForConfirmationEmail(email, ignoredMessageIds = new Set()) {
  const mailcatcherUrl = process.env.MAILCATCHER_API_URL;
  if (!mailcatcherUrl) {
    throw new Error("MAILCATCHER_API_URL must be set to run email tests.");
  }

  const messagesUrl = new URL("/messages", `${mailcatcherUrl}/`);
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    const response = await fetch(messagesUrl);
    if (!response.ok) {
      throw new Error(`Mailcatcher returned HTTP ${response.status}.`);
    }

    const messages = await response.json();
    const message = messages.find(
      (candidate) =>
        !ignoredMessageIds.has(candidate.id) &&
        candidate.recipients?.some((recipient) =>
          recipient.toLowerCase().includes(email),
        ),
    );
    if (message) {
      const bodyUrl = new URL(
        `/messages/${message.id}.html`,
        `${mailcatcherUrl}/`,
      );
      const bodyResponse = await fetch(bodyUrl);
      if (!bodyResponse.ok) {
        throw new Error(`Mailcatcher returned HTTP ${bodyResponse.status}.`);
      }
      return { id: message.id, html: await bodyResponse.text() };
    }

    await new Promise((resolve) => setTimeout(resolve, 200));
  }

  throw new Error("Timed out waiting for the email confirmation.");
}

describe("production server", () => {
  it("serves the construction page", async () => {
    const response = await fetch(`${baseUrl}/`);
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(html).toContain("Controle Agropecuario FarmZero");
    expect(html).toContain("Tudo que você precisa saber da sua fazenda.");
    expect(html).toContain("Em Construção");
  });

  it("returns 404 for an unknown route", async () => {
    const response = await fetch(`${baseUrl}/route-that-does-not-exist`);

    expect(response.status).toBe(404);
  });

  it("serves the account and confirmation pages", async () => {
    for (const path of [
      "/cadastro",
      "/entrar",
      "/confirmar-email?token=invalid",
      "/conta",
    ]) {
      const response = await fetch(`${baseUrl}${path}`);
      expect(response.status).toBe(200);
    }
  });

  it("registers, verifies and authenticates a user with a database session", async () => {
    const email = `farmzero-${randomUUID()}@example.test`;
    const password = "FarmZero integration password 2026";

    try {
      const invalidRegistration = await fetch(`${baseUrl}/api/v1/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: "short" }),
      });
      expect(invalidRegistration.status).toBe(400);

      const registration = await fetch(`${baseUrl}/api/v1/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      expect(registration.status).toBe(202);

      const blockedLogin = await fetch(`${baseUrl}/api/v1/sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      expect(blockedLogin.status).toBe(401);

      const firstEmail = await waitForConfirmationEmail(email);
      const resend = await fetch(`${baseUrl}/api/v1/users/confirmation`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      expect(resend.status).toBe(200);
      const resentEmail = await waitForConfirmationEmail(
        email,
        new Set([firstEmail.id]),
      );

      function getConfirmationToken(html) {
        const link = html.match(/href="([^"]*\/confirmar-email\?token=[^"]+)"/);
        expect(link).not.toBeNull();
        const confirmationUrl = new URL(
          link[1].replaceAll("&amp;", "&"),
          process.env.APP_URL,
        );
        return confirmationUrl.searchParams.get("token");
      }

      const staleToken = getConfirmationToken(firstEmail.html);
      const token = getConfirmationToken(resentEmail.html);
      expect(token).toBeTruthy();

      const staleConfirmation = await fetch(`${baseUrl}/api/v1/users/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: staleToken }),
      });
      expect(staleConfirmation.status).toBe(400);

      const confirmation = await fetch(`${baseUrl}/api/v1/users/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      expect(confirmation.status).toBe(200);

      const reusedConfirmation = await fetch(
        `${baseUrl}/api/v1/users/confirm`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        },
      );
      expect(reusedConfirmation.status).toBe(400);

      const login = await fetch(`${baseUrl}/api/v1/sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      expect(login.status).toBe(200);
      const setCookie = login.headers.get("set-cookie");
      expect(setCookie).toContain("HttpOnly");
      expect(setCookie).toContain("Secure");
      expect(setCookie.toLowerCase()).toContain("samesite=lax");
      const cookie = setCookie.split(";")[0];

      const account = await fetch(`${baseUrl}/api/v1/users/me`, {
        headers: { Cookie: cookie },
      });
      expect(account.status).toBe(200);
      expect((await account.json()).user.email).toBe(email);

      const logout = await fetch(`${baseUrl}/api/v1/sessions`, {
        method: "DELETE",
        headers: { Cookie: cookie },
      });
      expect(logout.status).toBe(200);

      const expiredAccount = await fetch(`${baseUrl}/api/v1/users/me`, {
        headers: { Cookie: cookie },
      });
      expect(expiredAccount.status).toBe(401);
    } finally {
      const client = createPostgresClient();
      await client.connect();
      try {
        await client.query("DELETE FROM app_users WHERE email = $1", [email]);
      } finally {
        await client.end();
      }
    }
  });

  it("returns live status from the PostgreSQL database", async () => {
    const expectedDatabase = await readPostgresSettings();
    const requestStartedAt = Date.now();
    const response = await fetch(`${baseUrl}/api/v1/status`);
    const responseReceivedAt = Date.now();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(Date.parse(body.currentDateTime)).toBeGreaterThanOrEqual(
      requestStartedAt - 1000,
    );
    expect(Date.parse(body.currentDateTime)).toBeLessThanOrEqual(
      responseReceivedAt + 1000,
    );
    expect(body.database.version).toBe(expectedDatabase.version);
    expect(body.database.maxConnections).toBe(expectedDatabase.maxConnections);
    expect(body.database.openConnections).toEqual(expect.any(Number));
    expect(body.database.openConnections).toBeGreaterThan(0);
    expect(body.database.openConnections).toBeLessThanOrEqual(
      body.database.maxConnections,
    );
  });
});
