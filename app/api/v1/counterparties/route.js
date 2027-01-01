import { authorizeAdminRequest } from "../../../../lib/admin.js";
import { withFinancialAudit } from "../../../../lib/financial-audit.js";
import { getPostgresPool } from "../../../../lib/postgres.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function mapCounterparty(row) {
  return {
    id: String(row.id),
    name: row.name,
    document: row.document,
    type: row.party_type,
    active: row.active,
    cpf: row.cpf,
    rg: row.rg,
    birthDate: row.birth_date
      ? new Date(row.birth_date).toISOString().slice(0, 10)
      : null,
    cnpj: row.cnpj,
    legalName: row.legal_name,
    stateRegistration: row.state_registration,
    taxpayerType: row.taxpayer_type,
    municipalRegistration: row.municipal_registration,
    email: row.email,
    phone: row.phone,
    mobile: row.mobile,
    postalCode: row.postal_code,
    address: row.address,
    addressNumber: row.address_number,
    complement: row.complement,
    neighborhood: row.neighborhood,
    city: row.city,
  };
}

const optionalTextFields = [
  "document",
  "cpf",
  "rg",
  "cnpj",
  "legalName",
  "stateRegistration",
  "taxpayerType",
  "municipalRegistration",
  "email",
  "phone",
  "mobile",
  "postalCode",
  "address",
  "addressNumber",
  "complement",
  "neighborhood",
  "city",
];

function isValidBirthDate(value) {
  return (
    value === undefined ||
    value === null ||
    value === "" ||
    (typeof value === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(value) &&
      !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)) &&
      new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value)
  );
}

function optionalText(body, field) {
  return typeof body[field] === "string" && body[field].trim()
    ? body[field].trim()
    : null;
}

export async function GET(request) {
  try {
    const access = await authorizeAdminRequest(request, ["finance.manage"]);
    if (access.response) {
      return access.response;
    }

    const includeInactive =
      new URL(request.url).searchParams.get("includeInactive") === "true";
    const result = await getPostgresPool().query(
      `SELECT * FROM financial_counterparties
       ${includeInactive ? "" : "WHERE active = TRUE"}
       ORDER BY LOWER(name)`,
    );
    return Response.json({
      counterparties: result.rows.map(mapCounterparty),
    });
  } catch (error) {
    console.error("Failed to retrieve financial counterparties:", error);
    return Response.json(
      { error: "Não foi possível carregar clientes e fornecedores." },
      { status: 503 },
    );
  }
}

export async function POST(request) {
  let access;
  try {
    access = await authorizeAdminRequest(request, ["finance.manage"]);
    if (access.response) {
      return access.response;
    }
  } catch (error) {
    console.error("Failed to authorize counterparty creation:", error);
    return Response.json(
      { error: "Não foi possível autorizar o cadastro." },
      { status: 503 },
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Envie um JSON válido." }, { status: 400 });
  }

  if (
    !body ||
    typeof body.name !== "string" ||
    !body.name.trim() ||
    !["customer", "supplier", "both"].includes(body.type) ||
    (body.active !== undefined && typeof body.active !== "boolean") ||
    optionalTextFields.some(
      (field) =>
        body[field] !== undefined &&
        body[field] !== null &&
        typeof body[field] !== "string",
    ) ||
    !isValidBirthDate(body.birthDate)
  ) {
    return Response.json(
      { error: "Informe o nome e o tipo do cliente ou fornecedor." },
      { status: 400 },
    );
  }

  try {
    const counterparty = await withFinancialAudit(
      access.user,
      { action: "create", entityType: "counterparties" },
      async (client) => {
        const result = await client.query(
          `INSERT INTO financial_counterparties
            (name, document, party_type, active, cpf, rg, birth_date, cnpj,
             legal_name, state_registration, taxpayer_type,
             municipal_registration, email, phone, mobile, postal_code,
             address, address_number, complement, neighborhood, city)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11,
                   $12, $13, $14, $15, $16, $17, $18, $19, $20, $21)
           RETURNING *`,
          [
            body.name.trim(),
            optionalText(body, "cpf") ||
              optionalText(body, "cnpj") ||
              optionalText(body, "document"),
            body.type,
            body.active ?? true,
            optionalText(body, "cpf"),
            optionalText(body, "rg"),
            body.birthDate || null,
            optionalText(body, "cnpj"),
            optionalText(body, "legalName"),
            optionalText(body, "stateRegistration"),
            optionalText(body, "taxpayerType"),
            optionalText(body, "municipalRegistration"),
            optionalText(body, "email"),
            optionalText(body, "phone"),
            optionalText(body, "mobile"),
            optionalText(body, "postalCode"),
            optionalText(body, "address"),
            optionalText(body, "addressNumber"),
            optionalText(body, "complement"),
            optionalText(body, "neighborhood"),
            optionalText(body, "city"),
          ],
        );
        const row = result.rows[0];
        return {
          id: row.id,
          newValues: row,
          result: mapCounterparty(row),
        };
      },
    );
    return Response.json({ counterparty }, { status: 201 });
  } catch (error) {
    if (error.code === "23505") {
      return Response.json(
        {
          error:
            "Já existe um cliente ou fornecedor com este nome ou documento.",
        },
        { status: 409 },
      );
    }
    console.error("Failed to create financial counterparty:", error);
    return Response.json(
      { error: "Não foi possível cadastrar o cliente ou fornecedor." },
      { status: 503 },
    );
  }
}
