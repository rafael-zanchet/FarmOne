import pg from "pg";
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  createSessionToken,
  hashPassword,
  hashToken,
  SESSION_COOKIE_NAME,
} from "../lib/auth.js";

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
  it("serves the public landing page with a login link", async () => {
    const response = await fetch(`${baseUrl}/`);
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(html).toContain("Controle Agropecuario FarmOne");
    expect(html).toContain('href="/entrar"');
    expect(html).toContain("Entrar");
  });

  it("redirects unauthenticated visitors away from the financial dashboard", async () => {
    const response = await fetch(`${baseUrl}/financeiro`, {
      redirect: "manual",
    });

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("/entrar");
  });

  it("restricts financial access by permission and manages transactions", async () => {
    const uniqueId = randomUUID();
    const noPermissionEmail = `farmone-no-finance-${uniqueId}@example.test`;
    const financeEmail = `farmone-finance-${uniqueId}@example.test`;
    const financeProfileName = `Finance E2E ${uniqueId}`;
    const noPermissionToken = createSessionToken();
    const financeToken = createSessionToken();
    const postgres = createPostgresClient();
    const passwordHash = await hashPassword("FarmOne finance test password");
    const description = `Venda de integração ${randomUUID()}`;
    let transactionId;
    let defaultStatusTransactionId;
    let counterpartyId;
    let importedCounterpartyIds = [];
    let postgresConnected = false;

    try {
      await postgres.connect();
      postgresConnected = true;
      const profile = await postgres.query(
        `INSERT INTO app_access_profiles (name, description, permissions)
         VALUES ($1, 'Perfil de testes financeiros', ARRAY['finance.manage'])
         RETURNING id`,
        [financeProfileName],
      );
      const profileId = profile.rows[0].id;
      const noPermissionUser = await postgres.query(
        `INSERT INTO app_users (email, password_hash, email_verified_at, profile_id)
         SELECT $1, $2, CURRENT_TIMESTAMP, id
         FROM app_access_profiles
         WHERE name = 'Usuário'
         RETURNING id`,
        [noPermissionEmail, passwordHash],
      );
      const financeUser = await postgres.query(
        `INSERT INTO app_users (email, password_hash, email_verified_at, profile_id)
         VALUES ($1, $2, CURRENT_TIMESTAMP, $3)
         RETURNING id`,
        [financeEmail, passwordHash, profileId],
      );
      await postgres.query(
        `INSERT INTO app_sessions (token_hash, user_id, expires_at)
         VALUES ($1, $2, CURRENT_TIMESTAMP + INTERVAL '1 hour'),
                ($3, $4, CURRENT_TIMESTAMP + INTERVAL '1 hour')`,
        [
          hashToken(noPermissionToken),
          noPermissionUser.rows[0].id,
          hashToken(financeToken),
          financeUser.rows[0].id,
        ],
      );

      const anonymousRead = await fetch(`${baseUrl}/api/v1/transactions`);
      expect(anonymousRead.status).toBe(401);
      const anonymousCreate = await fetch(`${baseUrl}/api/v1/transactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      expect(anonymousCreate.status).toBe(401);
      const anonymousUpdate = await fetch(`${baseUrl}/api/v1/transactions/1`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
      });
      expect(anonymousUpdate.status).toBe(401);
      const anonymousDelete = await fetch(`${baseUrl}/api/v1/transactions/1`, {
        method: "DELETE",
      });
      expect(anonymousDelete.status).toBe(401);

      const noPermissionCookie = `${SESSION_COOKIE_NAME}=${noPermissionToken}`;
      const forbiddenRead = await fetch(`${baseUrl}/api/v1/transactions`, {
        headers: { Cookie: noPermissionCookie },
      });
      expect(forbiddenRead.status).toBe(403);
      const forbiddenUpdate = await fetch(`${baseUrl}/api/v1/transactions/1`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: noPermissionCookie,
        },
        body: JSON.stringify({}),
      });
      expect(forbiddenUpdate.status).toBe(403);
      const forbiddenDelete = await fetch(`${baseUrl}/api/v1/transactions/1`, {
        method: "DELETE",
        headers: { Cookie: noPermissionCookie },
      });
      expect(forbiddenDelete.status).toBe(403);
      const forbiddenDashboard = await fetch(`${baseUrl}/financeiro`, {
        headers: { Cookie: noPermissionCookie },
        redirect: "manual",
      });
      expect(forbiddenDashboard.status).toBe(307);
      expect(forbiddenDashboard.headers.get("location")).toBe("/conta");

      const financeCookie = `${SESSION_COOKIE_NAME}=${financeToken}`;
      const dashboard = await fetch(`${baseUrl}/financeiro/despesas`, {
        headers: { Cookie: financeCookie },
      });
      const dashboardHtml = await dashboard.text();
      expect(dashboard.status).toBe(200);
      expect(dashboardHtml).toContain('id="financial-title"');
      expect(dashboardHtml).toContain("Lançamento de");
      expect(dashboardHtml).toContain("despesas");
      expect(dashboardHtml).toContain("Cliente/fornecedor");
      expect(dashboardHtml).toContain("Despesas");
      expect(dashboardHtml).toContain("Aberto");
      expect(dashboardHtml).toContain("Confirmado");
      expect(dashboardHtml).toContain("Importar NF-e por XML ou PDF");

      for (const [path, title] of [
        ["/financeiro/receitas", "Lançamento de receitas"],
        ["/financeiro/clientes-fornecedores", "Clientes/Fornecedores"],
        [
          "/financeiro/importar-clientes-fornecedores",
          "Importar clientes e fornecedores",
        ],
        ["/financeiro/importar-despesas", "Importar despesas por CSV"],
        ["/financeiro/categorias", "Categorias"],
        ["/financeiro/formas-de-pagamento", "Formas de pagamento"],
        ["/financeiro/centro-de-custo", "Centro de custo"],
        ["/financeiro/contas-bancarias", "Contas bancárias"],
      ]) {
        const screen = await fetch(`${baseUrl}${path}`, {
          headers: { Cookie: financeCookie },
        });
        expect(screen.status).toBe(200);
        const screenHtml = await screen.text();
        if (title.startsWith("Lançamento de ")) {
          expect(screenHtml).toContain("Lançamento de");
          expect(screenHtml).toContain(title.slice("Lançamento de ".length));
        } else {
          expect(screenHtml).toContain(title);
        }
        if (path === "/financeiro/importar-despesas") {
          for (const header of [
            "Data vencimento",
            "Código",
            "Fornecedor",
            "Lançamento",
            "Plano de contas",
            "Forma de pagamento",
            "Centro de custo",
            "Conta bancária",
            "Parcelas",
            "Valor total",
            "Status",
            "Data pagamento",
            "Observação",
          ]) {
            expect(screenHtml).toContain(header);
          }
        }
      }

      const categoryName = `Categoria E2E ${randomUUID()}`;
      const categoryResponse = await fetch(
        `${baseUrl}/api/v1/financial-options`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Cookie: financeCookie,
          },
          body: JSON.stringify({ kind: "categories", name: categoryName }),
        },
      );
      expect(categoryResponse.status).toBe(201);
      const categoryBody = await categoryResponse.json();
      const categoryId = categoryBody.option.id;

      const categoryUpdate = await fetch(
        `${baseUrl}/api/v1/financial-options/${categoryId}?kind=categories`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Cookie: financeCookie,
          },
          body: JSON.stringify({
            kind: "categories",
            name: `${categoryName} editada`,
          }),
        },
      );
      expect(categoryUpdate.status).toBe(200);
      expect((await categoryUpdate.json()).option.name).toBe(
        `${categoryName} editada`,
      );

      const categoryDelete = await fetch(
        `${baseUrl}/api/v1/financial-options/${categoryId}?kind=categories`,
        {
          method: "DELETE",
          headers: { Cookie: financeCookie },
        },
      );
      expect(categoryDelete.status).toBe(200);

      const anonymousImport = new FormData();
      anonymousImport.append(
        "file",
        new Blob(["<NFe><infNFe/></NFe>"], { type: "application/xml" }),
        "nfe.xml",
      );
      const anonymousImportResponse = await fetch(
        `${baseUrl}/api/v1/nfe/import`,
        {
          method: "POST",
          body: anonymousImport,
        },
      );
      expect(anonymousImportResponse.status).toBe(401);

      const anonymousCsvImport = await fetch(
        `${baseUrl}/api/v1/counterparties/import-csv`,
        { method: "POST" },
      );
      expect(anonymousCsvImport.status).toBe(401);

      const csvHeaders = [
        "Tipo",
        "Ativo",
        "Nome",
        "CPF",
        "RG",
        '"Data de Nascimento"',
        "CNPJ",
        '"Razão Social"',
        '"Inscrição Estadual"',
        '"Tipo de Contribuinte"',
        '"Inscrição Municipal"',
        "E-mail",
        "Telefone",
        "Celular",
        "CEP",
        "Endereço",
        "Número",
        "Complemento",
        "Bairro",
        "Cidade",
      ];
      const csvEscape = (value) =>
        /[;"\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
      const csvName = `Fornecedor importado ${randomUUID()}`;
      const cpf = randomUUID().replace(/\D/g, "").padEnd(11, "0").slice(0, 11);
      const cnpj = randomUUID().replace(/\D/g, "").padEnd(14, "0").slice(0, 14);
      const csvRow = (name, type, rowCpf, rowCnpj, active = "Sim") =>
        [
          type,
          active,
          name,
          rowCpf,
          "RG-CSV-123",
          "15/06/1985",
          rowCnpj,
          'Fazenda; "Razão" Social',
          "IE-123",
          "Contribuinte ICMS",
          "IM-123",
          "csv@example.test",
          "(11) 1234-5678",
          "(11) 91234-5678",
          "12345-678",
          "Rua das Flores",
          "42",
          "Sala 2",
          "Centro",
          "São Paulo",
        ]
          .map(csvEscape)
          .join(";");
      const csvContents = [
        csvHeaders.join(";"),
        csvRow(csvName, "Fornecedor", cpf, cnpj),
        csvRow(`${csvName} duplicado`, "Cliente", cpf, ""),
        csvRow(`${csvName} inativo`, "Cliente", "", "", "Não"),
        csvRow(`${csvName} inválido`, "Outro", "", ""),
      ].join("\r\n");
      const csvForm = new FormData();
      csvForm.append(
        "file",
        new Blob([`\uFEFF${csvContents}`], { type: "text/csv" }),
        "clientes-fornecedores.csv",
      );
      const csvImportResponse = await fetch(
        `${baseUrl}/api/v1/counterparties/import-csv`,
        {
          method: "POST",
          headers: { Cookie: financeCookie },
          body: csvForm,
        },
      );
      expect(csvImportResponse.status).toBe(200);
      const csvImportBody = await csvImportResponse.json();
      expect(csvImportBody.total).toBe(4);
      expect(csvImportBody.imported).toBe(2);
      expect(csvImportBody.skipped).toHaveLength(1);
      expect(csvImportBody.skipped[0].line).toBe(3);
      expect(csvImportBody.errors).toHaveLength(1);
      expect(csvImportBody.errors[0].line).toBe(5);

      const importedCounterparties = await fetch(
        `${baseUrl}/api/v1/counterparties?includeInactive=true`,
        { headers: { Cookie: financeCookie } },
      );
      const importedBody = await importedCounterparties.json();
      const importedCounterparty = importedBody.counterparties.find(
        (candidate) => candidate.name === csvName,
      );
      importedCounterpartyIds = importedCounterparty
        ? [importedCounterparty.id]
        : [];
      expect(importedCounterparty).toMatchObject({
        type: "supplier",
        active: true,
        cpf,
        rg: "RG-CSV-123",
        birthDate: "1985-06-15",
        cnpj,
        legalName: 'Fazenda; "Razão" Social',
        stateRegistration: "IE-123",
        taxpayerType: "Contribuinte ICMS",
        municipalRegistration: "IM-123",
        email: "csv@example.test",
        phone: "(11) 1234-5678",
        mobile: "(11) 91234-5678",
        postalCode: "12345-678",
        address: "Rua das Flores",
        addressNumber: "42",
        complement: "Sala 2",
        neighborhood: "Centro",
        city: "São Paulo",
      });
      const importedInactiveCounterparty = importedBody.counterparties.find(
        (candidate) => candidate.name === `${csvName} inativo`,
      );
      expect(importedInactiveCounterparty?.active).toBe(false);
      const importedUpdate = await fetch(
        `${baseUrl}/api/v1/counterparties/${importedCounterparty.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Cookie: financeCookie,
          },
          body: JSON.stringify({
            ...importedCounterparty,
            city: "Campinas",
            active: false,
          }),
        },
      );
      expect(importedUpdate.status).toBe(200);
      const importedUpdateBody = await importedUpdate.json();
      expect(importedUpdateBody.counterparty.city).toBe("Campinas");
      expect(importedUpdateBody.counterparty.active).toBe(false);
      importedCounterpartyIds.push(importedInactiveCounterparty.id);

      const xmlImport = new FormData();
      xmlImport.append(
        "file",
        new Blob(
          [
            `<NFe><infNFe><ide><nNF>123456</nNF><dhEmi>2026-12-27T10:30:00-03:00</dhEmi></ide><emit><CNPJ>12345678000199</CNPJ><xNome>Fornecedor Fazenda Teste</xNome></emit><total><ICMSTot><vNF>1250.75</vNF></ICMSTot></total></infNFe></NFe>`,
          ],
          { type: "application/xml" },
        ),
        "nfe.xml",
      );
      const xmlImportResponse = await fetch(`${baseUrl}/api/v1/nfe/import`, {
        method: "POST",
        headers: { Cookie: financeCookie },
        body: xmlImport,
      });
      expect(xmlImportResponse.status).toBe(200);
      const xmlImportBody = await xmlImportResponse.json();
      expect(xmlImportBody.document.number).toBe("123456");
      expect(xmlImportBody.document.supplier).toBe("Fornecedor Fazenda Teste");
      expect(xmlImportBody.document.amount).toBe(1250.75);
      expect(xmlImportBody.document.date).toBe("2026-12-27");

      const counterpartyName = `Cliente integração ${randomUUID()}`;
      const counterpartyResponse = await fetch(
        `${baseUrl}/api/v1/counterparties`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Cookie: financeCookie,
          },
          body: JSON.stringify({
            name: counterpartyName,
            document: "12345678000199",
            type: "customer",
          }),
        },
      );
      expect(counterpartyResponse.status).toBe(201);
      const counterpartyBody = await counterpartyResponse.json();
      counterpartyId = counterpartyBody.counterparty.id;

      const counterpartyUpdate = await fetch(
        `${baseUrl}/api/v1/counterparties/${counterpartyId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Cookie: financeCookie,
          },
          body: JSON.stringify({
            name: `${counterpartyName} editado`,
            document: "12345678000199",
            type: "both",
          }),
        },
      );
      expect(counterpartyUpdate.status).toBe(200);

      const created = await fetch(`${baseUrl}/api/v1/transactions`, {
        method: "POST",
        body: JSON.stringify({
          description,
          category: "Vendas",
          status: "confirmed",
          amount: 1250.75,
          type: "income",
          paymentMethod: "PIX",
          costCenter: "Comercial",
          bankAccount: "Conta principal",
          counterpartyId,
          date: "2026-12-27",
        }),
        headers: {
          "Content-Type": "application/json",
          Cookie: financeCookie,
        },
      });
      expect(created.status).toBe(201);
      const createdBody = await created.json();
      transactionId = createdBody.transaction.id;
      expect(createdBody.transaction.counterpartyId).toBe(counterpartyId);
      expect(createdBody.transaction.status).toBe("confirmed");

      const defaultStatusCreated = await fetch(
        `${baseUrl}/api/v1/transactions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Cookie: financeCookie,
          },
          body: JSON.stringify({
            description: `Status padrão ${randomUUID()}`,
            category: "Vendas",
            amount: 10,
            type: "expense",
            paymentMethod: "PIX",
            costCenter: "Comercial",
            bankAccount: "Conta principal",
            date: "2026-12-27",
          }),
        },
      );
      expect(defaultStatusCreated.status).toBe(201);
      const defaultStatusBody = await defaultStatusCreated.json();
      defaultStatusTransactionId = defaultStatusBody.transaction.id;
      expect(defaultStatusBody.transaction.status).toBe("open");

      const filtered = await fetch(
        `${baseUrl}/api/v1/transactions?type=income&category=Vendas&from=2026-12-01&to=2026-12-31`,
        { headers: { Cookie: financeCookie } },
      );
      expect(filtered.status).toBe(200);
      const filteredBody = await filtered.json();
      expect(
        filteredBody.transactions.some(
          (transaction) => transaction.id === transactionId,
        ),
      ).toBe(true);

      const updated = await fetch(
        `${baseUrl}/api/v1/transactions/${transactionId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Cookie: financeCookie,
          },
          body: JSON.stringify({
            ...createdBody.transaction,
            status: "open",
            amount: 1300.25,
            costCenter: "Administrativo",
          }),
        },
      );
      expect(updated.status).toBe(200);
      const updatedBody = await updated.json();
      expect(updatedBody.transaction.amount).toBe(1300.25);
      expect(updatedBody.transaction.costCenter).toBe("Administrativo");
      expect(updatedBody.transaction.status).toBe("open");

      const invalid = await fetch(`${baseUrl}/api/v1/transactions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: financeCookie,
        },
        body: JSON.stringify({
          description: `Lançamento inválido ${randomUUID()}`,
          category: "Vendas",
          amount: 10,
          type: "expense",
          paymentMethod: "PIX",
          costCenter: "Comercial",
          bankAccount: "Conta principal",
          date: "2026-12-27",
          status: "invalid",
        }),
      });
      expect(invalid.status).toBe(400);

      const deleted = await fetch(
        `${baseUrl}/api/v1/transactions/${transactionId}`,
        {
          method: "DELETE",
          headers: { Cookie: financeCookie },
        },
      );
      expect(deleted.status).toBe(200);
      transactionId = null;

      const defaultStatusDeleted = await fetch(
        `${baseUrl}/api/v1/transactions/${defaultStatusTransactionId}`,
        {
          method: "DELETE",
          headers: { Cookie: financeCookie },
        },
      );
      expect(defaultStatusDeleted.status).toBe(200);
      defaultStatusTransactionId = null;

      const counterpartyDelete = await fetch(
        `${baseUrl}/api/v1/counterparties/${counterpartyId}`,
        {
          method: "DELETE",
          headers: { Cookie: financeCookie },
        },
      );
      expect(counterpartyDelete.status).toBe(200);

      const auditResponse = await fetch(`${baseUrl}/api/v1/financial-audit`, {
        headers: { Cookie: financeCookie },
      });
      expect(auditResponse.status).toBe(200);
      const auditBody = await auditResponse.json();
      const changes = auditBody.changes;
      for (const [entityType, entityId] of [
        ["categories", categoryId],
        ["counterparties", counterpartyId],
      ]) {
        expect(
          changes
            .filter(
              (change) =>
                change.entity_type === entityType &&
                change.entity_id === entityId &&
                change.user_email === financeEmail &&
                Number.isFinite(Date.parse(change.changed_at)),
            )
            .map((change) => change.action),
        ).toEqual(expect.arrayContaining(["create", "update", "delete"]));
      }
      for (const entityId of importedCounterpartyIds) {
        expect(
          changes.some(
            (change) =>
              change.entity_type === "counterparties" &&
              change.entity_id === entityId &&
              change.user_email === financeEmail &&
              change.action === "create" &&
              Number.isFinite(Date.parse(change.changed_at)),
          ),
        ).toBe(true);
      }
      expect(
        changes.some(
          (change) =>
            change.entity_type === "counterparties" &&
            change.entity_id === importedCounterpartyIds[0] &&
            change.user_email === financeEmail &&
            change.action === "update",
        ),
      ).toBe(true);
      expect(
        changes
          .filter(
            (change) =>
              change.entity_type === "transactions" &&
              change.user_email === financeEmail &&
              Number.isFinite(Date.parse(change.changed_at)) &&
              [createdBody.transaction.id].includes(change.entity_id),
          )
          .map((change) => change.action),
      ).toEqual(expect.arrayContaining(["create", "update", "delete"]));

      const missing = await fetch(
        `${baseUrl}/api/v1/transactions/${createdBody.transaction.id}`,
        {
          method: "DELETE",
          headers: { Cookie: financeCookie },
        },
      );
      expect(missing.status).toBe(404);
    } finally {
      if (postgresConnected) {
        if (transactionId) {
          await fetch(`${baseUrl}/api/v1/transactions/${transactionId}`, {
            method: "DELETE",
            headers: { Cookie: `${SESSION_COOKIE_NAME}=${financeToken}` },
          });
        }
        if (defaultStatusTransactionId) {
          await fetch(
            `${baseUrl}/api/v1/transactions/${defaultStatusTransactionId}`,
            {
              method: "DELETE",
              headers: { Cookie: `${SESSION_COOKIE_NAME}=${financeToken}` },
            },
          );
        }
        await postgres.query(
          "DELETE FROM app_users WHERE email = ANY($1::TEXT[])",
          [[noPermissionEmail, financeEmail]],
        );
        await postgres.query(
          "DELETE FROM app_access_profiles WHERE name = $1",
          [financeProfileName],
        );
        await postgres.query(
          "DELETE FROM financial_transactions WHERE description = $1",
          [description],
        );
        if (counterpartyId) {
          await postgres.query(
            "DELETE FROM financial_counterparties WHERE id = $1",
            [counterpartyId],
          );
        }
        if (importedCounterpartyIds.length > 0) {
          await postgres.query(
            "DELETE FROM financial_counterparties WHERE id = ANY($1::BIGINT[])",
            [importedCounterpartyIds],
          );
        }
        await postgres.end();
      }
    }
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
      "/admin/usuarios",
      "/admin/perfis",
    ]) {
      const response = await fetch(`${baseUrl}${path}`);
      expect(response.status).toBe(200);
    }
  });

  it("shows the access permissions administration page", async () => {
    const response = await fetch(`${baseUrl}/admin/perfis`);
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(html).toContain("Perfis e permissões");
    expect(html).toContain("Permissões disponíveis");
    expect(html).toContain("Administrar usuários");
    expect(html).toContain("Administrar perfis");
  });

  it("registers, verifies and authenticates a user with a database session", async () => {
    const email = process.env.TEST_ADMIN_EMAIL;
    expect(email).toBeTruthy();
    const password = "FarmOne integration password 2026";
    const managedUserEmail = `farmone-managed-${randomUUID()}@example.test`;
    let accessProfileId;
    let financeProfileId;
    let profileManagerId;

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
      const accountResult = await account.json();
      expect(accountResult.user.email).toBe(email);
      expect(accountResult.user.isAdministrator).toBe(true);

      const unauthenticatedUsers = await fetch(`${baseUrl}/api/v1/admin/users`);
      expect(unauthenticatedUsers.status).toBe(401);

      const postgres = createPostgresClient();
      await postgres.connect();
      let managedUserId;
      let managedCookie;
      try {
        const managedPasswordHash = await hashPassword(
          "FarmOne managed test password",
        );
        const createdUser = await postgres.query(
          `INSERT INTO app_users (email, password_hash, email_verified_at, profile_id)
           SELECT $1, $2, CURRENT_TIMESTAMP, id
           FROM app_access_profiles
           WHERE name = 'Usuário'
           RETURNING id`,
          [managedUserEmail, managedPasswordHash],
        );
        managedUserId = String(createdUser.rows[0].id);
        const managedToken = createSessionToken();
        await postgres.query(
          `INSERT INTO app_sessions (token_hash, user_id, expires_at)
           VALUES ($1, $2, CURRENT_TIMESTAMP + INTERVAL '1 hour')`,
          [hashToken(managedToken), managedUserId],
        );
        managedCookie = `farmone_session=${managedToken}`;
      } finally {
        await postgres.end();
      }

      const forbiddenUsers = await fetch(`${baseUrl}/api/v1/admin/users`, {
        headers: { Cookie: managedCookie },
      });
      expect(forbiddenUsers.status).toBe(403);

      const users = await fetch(`${baseUrl}/api/v1/admin/users`, {
        headers: { Cookie: cookie },
      });
      expect(users.status).toBe(200);
      const usersResult = await users.json();
      const listedAdministrator = usersResult.users.find(
        (user) => user.email === email,
      );
      expect(listedAdministrator).toBeTruthy();
      expect(listedAdministrator).not.toHaveProperty("password_hash");
      expect(
        usersResult.users.some((user) => user.email === managedUserEmail),
      ).toBe(true);

      const profiles = await fetch(`${baseUrl}/api/v1/admin/profiles`, {
        headers: { Cookie: cookie },
      });
      expect(profiles.status).toBe(200);
      const profilesResult = await profiles.json();
      expect(
        profilesResult.profiles.some(
          (profile) => profile.name === "Usuário" && profile.is_system,
        ),
      ).toBe(true);

      const invalidProfile = await fetch(`${baseUrl}/api/v1/admin/profiles`, {
        method: "POST",
        headers: {
          Cookie: cookie,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "Perfil inválido",
          description: "",
          permissions: ["users.delete"],
        }),
      });
      expect(invalidProfile.status).toBe(400);

      const profile = await fetch(`${baseUrl}/api/v1/admin/profiles`, {
        method: "POST",
        headers: {
          Cookie: cookie,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "Operador de teste",
          description: "Acesso de teste à administração de usuários.",
          permissions: ["users.manage"],
        }),
      });
      expect(profile.status).toBe(201);
      const profileResult = await profile.json();
      accessProfileId = profileResult.profile.id;

      const profileManager = await fetch(`${baseUrl}/api/v1/admin/profiles`, {
        method: "POST",
        headers: {
          Cookie: cookie,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "Gerente de perfis",
          description: "Pode administrar perfis.",
          permissions: ["profiles.manage"],
        }),
      });
      expect(profileManager.status).toBe(201);
      profileManagerId = (await profileManager.json()).profile.id;

      const duplicateProfile = await fetch(`${baseUrl}/api/v1/admin/profiles`, {
        method: "POST",
        headers: {
          Cookie: cookie,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "operador de teste",
          description: "",
          permissions: [],
        }),
      });
      expect(duplicateProfile.status).toBe(409);

      const updatedProfile = await fetch(
        `${baseUrl}/api/v1/admin/profiles/${accessProfileId}`,
        {
          method: "PATCH",
          headers: {
            Cookie: cookie,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: "Operador",
            description: "Pode administrar usuários.",
            permissions: ["users.manage"],
          }),
        },
      );
      expect(updatedProfile.status).toBe(200);

      const financeProfile = await fetch(`${baseUrl}/api/v1/admin/profiles`, {
        method: "POST",
        headers: {
          Cookie: cookie,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "Acesso financeiro de teste",
          description: "Pode acessar o controle financeiro.",
          permissions: ["finance.manage"],
        }),
      });
      expect(financeProfile.status).toBe(201);
      financeProfileId = (await financeProfile.json()).profile.id;

      const assignFinanceProfile = await fetch(
        `${baseUrl}/api/v1/admin/users/${managedUserId}`,
        {
          method: "PATCH",
          headers: {
            Cookie: cookie,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ profileId: financeProfileId }),
        },
      );
      expect(assignFinanceProfile.status).toBe(200);

      const permittedTransactions = await fetch(
        `${baseUrl}/api/v1/transactions`,
        { headers: { Cookie: managedCookie } },
      );
      expect(permittedTransactions.status).toBe(200);
      const financeAccount = await fetch(`${baseUrl}/api/v1/users/me`, {
        headers: { Cookie: managedCookie },
      });
      const financeAccountResult = await financeAccount.json();
      expect(financeAccountResult.user.permissions).toContain("finance.manage");

      const restoreManagedProfile = await fetch(
        `${baseUrl}/api/v1/admin/users/${managedUserId}`,
        {
          method: "PATCH",
          headers: {
            Cookie: cookie,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ profileId: accessProfileId }),
        },
      );
      expect(restoreManagedProfile.status).toBe(200);
      const deletedFinanceProfile = await fetch(
        `${baseUrl}/api/v1/admin/profiles/${financeProfileId}`,
        { method: "DELETE", headers: { Cookie: cookie } },
      );
      expect(deletedFinanceProfile.status).toBe(200);
      financeProfileId = undefined;

      const assignProfileManager = await fetch(
        `${baseUrl}/api/v1/admin/users/${managedUserId}`,
        {
          method: "PATCH",
          headers: {
            Cookie: cookie,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ profileId: profileManagerId }),
        },
      );
      expect(assignProfileManager.status).toBe(200);

      const profileManagerList = await fetch(
        `${baseUrl}/api/v1/admin/profiles`,
        { headers: { Cookie: managedCookie } },
      );
      const profileManagerListResult = await profileManagerList.json();
      expect(profileManagerListResult.canManageProfiles).toBe(true);

      const forbiddenUserList = await fetch(`${baseUrl}/api/v1/admin/users`, {
        headers: { Cookie: managedCookie },
      });
      expect(forbiddenUserList.status).toBe(403);

      const escalatedProfile = await fetch(
        `${baseUrl}/api/v1/admin/profiles/${profileManagerId}`,
        {
          method: "PATCH",
          headers: {
            Cookie: managedCookie,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: "Gerente de perfis",
            description: "Tentativa de escalonamento.",
            permissions: ["profiles.manage", "users.manage"],
          }),
        },
      );
      expect(escalatedProfile.status).toBe(403);

      const delegatedProfile = await fetch(`${baseUrl}/api/v1/admin/profiles`, {
        method: "POST",
        headers: {
          Cookie: managedCookie,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "Perfil escalado",
          description: "",
          permissions: ["users.manage"],
        }),
      });
      expect(delegatedProfile.status).toBe(403);

      const unpermittedRoleAssignment = await fetch(
        `${baseUrl}/api/v1/admin/users/${accountResult.user.id}`,
        {
          method: "PATCH",
          headers: {
            Cookie: managedCookie,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ profileId: accessProfileId }),
        },
      );
      expect(unpermittedRoleAssignment.status).toBe(403);

      const unauthorizedBootstrapDelete = await fetch(
        `${baseUrl}/api/v1/admin/users/${accountResult.user.id}`,
        { method: "DELETE", headers: { Cookie: managedCookie } },
      );
      expect(unauthorizedBootstrapDelete.status).toBe(403);

      const assignedProfile = await fetch(
        `${baseUrl}/api/v1/admin/users/${managedUserId}`,
        {
          method: "PATCH",
          headers: {
            Cookie: cookie,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ profileId: accessProfileId }),
        },
      );
      expect(assignedProfile.status).toBe(200);

      const forbiddenAssignment = await fetch(
        `${baseUrl}/api/v1/admin/users/${accountResult.user.id}`,
        {
          method: "PATCH",
          headers: {
            Cookie: managedCookie,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ profileId: profileManagerId }),
        },
      );
      expect(forbiddenAssignment.status).toBe(403);

      const protectedBootstrapAccount = await fetch(
        `${baseUrl}/api/v1/admin/users/${accountResult.user.id}`,
        { method: "DELETE", headers: { Cookie: managedCookie } },
      );
      expect(protectedBootstrapAccount.status).toBe(409);

      const operatorList = await fetch(`${baseUrl}/api/v1/admin/profiles`, {
        headers: { Cookie: managedCookie },
      });
      const operatorListResult = await operatorList.json();
      expect(operatorListResult.canManageProfiles).toBe(false);
      expect(
        operatorListResult.profiles.find((item) => item.id === profileManagerId)
          .assignable,
      ).toBe(false);

      const invalidUserId = await fetch(
        `${baseUrl}/api/v1/admin/users/9223372036854775808`,
        {
          method: "PATCH",
          headers: {
            Cookie: cookie,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ profileId: accessProfileId }),
        },
      );
      expect(invalidUserId.status).toBe(400);

      const memberProfile = await fetch(`${baseUrl}/api/v1/admin/profiles`, {
        headers: { Cookie: cookie },
      });
      const memberProfiles = await memberProfile.json();
      expect(
        memberProfiles.profiles.find((item) => item.id === accessProfileId)
          .user_count,
      ).toBe(1);

      const protectedProfile = await fetch(
        `${baseUrl}/api/v1/admin/profiles/${accessProfileId}`,
        { method: "DELETE", headers: { Cookie: cookie } },
      );
      expect(protectedProfile.status).toBe(409);

      const protectedAdministrator = await fetch(
        `${baseUrl}/api/v1/admin/users/${accountResult.user.id}`,
        { method: "DELETE", headers: { Cookie: cookie } },
      );
      expect(protectedAdministrator.status).toBe(409);

      const deletedUser = await fetch(
        `${baseUrl}/api/v1/admin/users/${managedUserId}`,
        { method: "DELETE", headers: { Cookie: cookie } },
      );
      expect(deletedUser.status).toBe(200);

      const deletedProfile = await fetch(
        `${baseUrl}/api/v1/admin/profiles/${accessProfileId}`,
        { method: "DELETE", headers: { Cookie: cookie } },
      );
      expect(deletedProfile.status).toBe(200);
      accessProfileId = undefined;

      const deletedProfileManager = await fetch(
        `${baseUrl}/api/v1/admin/profiles/${profileManagerId}`,
        { method: "DELETE", headers: { Cookie: cookie } },
      );
      expect(deletedProfileManager.status).toBe(200);
      profileManagerId = undefined;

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
        await client.query(
          "DELETE FROM app_users WHERE email = ANY($1::text[])",
          [[email, managedUserEmail]],
        );
        if (accessProfileId) {
          await client.query("DELETE FROM app_access_profiles WHERE id = $1", [
            accessProfileId,
          ]);
        }
        if (financeProfileId) {
          await client.query("DELETE FROM app_access_profiles WHERE id = $1", [
            financeProfileId,
          ]);
        }
        if (profileManagerId) {
          await client.query("DELETE FROM app_access_profiles WHERE id = $1", [
            profileManagerId,
          ]);
        }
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
