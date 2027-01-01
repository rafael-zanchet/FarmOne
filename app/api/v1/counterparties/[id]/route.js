import {
  authorizeAdminRequest,
  isValidDatabaseId,
} from "../../../../../lib/admin.js";
import { withFinancialAudit } from "../../../../../lib/financial-audit.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function validateBody(body) {
  const textFields = [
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
  const invalidText = textFields.some(
    (field) =>
      body?.[field] !== undefined &&
      body[field] !== null &&
      typeof body[field] !== "string",
  );
  const birthDate = body?.birthDate;
  const validBirthDate =
    birthDate === undefined ||
    birthDate === null ||
    birthDate === "" ||
    (typeof birthDate === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(birthDate) &&
      !Number.isNaN(Date.parse(`${birthDate}T00:00:00.000Z`)) &&
      new Date(`${birthDate}T00:00:00.000Z`).toISOString().slice(0, 10) ===
        birthDate);

  return (
    body &&
    typeof body.name === "string" &&
    body.name.trim() &&
    ["customer", "supplier", "both"].includes(body.type) &&
    (body.active === undefined || typeof body.active === "boolean") &&
    !invalidText &&
    validBirthDate
  );
}

function mapCounterparty(row) {
  return {
    id: String(row.id),
    name: row.name,
    document: row.document,
    type: row.party_type,
    active: row.active,
    cpf: row.cpf,
    rg: row.rg,
    birthDate: row.birth_date,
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

function valueFromBody(body, key, previousValue) {
  return Object.hasOwn(body, key)
    ? typeof body[key] === "string" && body[key].trim()
      ? body[key].trim()
      : null
    : previousValue;
}

export async function PATCH(request, context) {
  let access;
  try {
    access = await authorizeAdminRequest(request, ["finance.manage"]);
    if (access.response) return access.response;
  } catch (error) {
    console.error("Failed to authorize counterparty update:", error);
    return Response.json(
      { error: "Não foi possível autorizar a operação." },
      { status: 503 },
    );
  }

  const { id } = await context.params;
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Envie um JSON válido." }, { status: 400 });
  }
  if (!isValidDatabaseId(id) || !validateBody(body)) {
    return Response.json(
      { error: "Informe os dados válidos do cliente ou fornecedor." },
      { status: 400 },
    );
  }

  try {
    const counterparty = await withFinancialAudit(
      access.user,
      { action: "update", entityType: "counterparties" },
      async (client) => {
        const before = await client.query(
          `SELECT * FROM financial_counterparties
           WHERE id = $1
           FOR UPDATE`,
          [id],
        );
        if (!before.rows[0]) return null;
        const previous = before.rows[0];
        const cpf = valueFromBody(body, "cpf", previous.cpf);
        const cnpj = valueFromBody(body, "cnpj", previous.cnpj);
        const document =
          cpf || cnpj || valueFromBody(body, "document", previous.document);
        const result = await client.query(
          `UPDATE financial_counterparties
           SET name = $1, document = $2, party_type = $3, active = $4,
               cpf = $5, rg = $6, birth_date = $7, cnpj = $8,
               legal_name = $9, state_registration = $10,
               taxpayer_type = $11, municipal_registration = $12,
               email = $13, phone = $14, mobile = $15, postal_code = $16,
               address = $17, address_number = $18, complement = $19,
               neighborhood = $20, city = $21,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $22
           RETURNING *`,
          [
            body.name.trim(),
            document,
            body.type,
            body.active ?? previous.active,
            cpf,
            valueFromBody(body, "rg", previous.rg),
            valueFromBody(body, "birthDate", previous.birth_date),
            cnpj,
            valueFromBody(body, "legalName", previous.legal_name),
            valueFromBody(
              body,
              "stateRegistration",
              previous.state_registration,
            ),
            valueFromBody(body, "taxpayerType", previous.taxpayer_type),
            valueFromBody(
              body,
              "municipalRegistration",
              previous.municipal_registration,
            ),
            valueFromBody(body, "email", previous.email),
            valueFromBody(body, "phone", previous.phone),
            valueFromBody(body, "mobile", previous.mobile),
            valueFromBody(body, "postalCode", previous.postal_code),
            valueFromBody(body, "address", previous.address),
            valueFromBody(body, "addressNumber", previous.address_number),
            valueFromBody(body, "complement", previous.complement),
            valueFromBody(body, "neighborhood", previous.neighborhood),
            valueFromBody(body, "city", previous.city),
            id,
          ],
        );
        const row = result.rows[0];
        return {
          id: row.id,
          oldValues: before.rows[0],
          newValues: row,
          result: { counterparty: mapCounterparty(row) },
        };
      },
    );
    if (!counterparty) {
      return Response.json(
        { error: "Cliente ou fornecedor não encontrado." },
        { status: 404 },
      );
    }
    return Response.json(counterparty);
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
    console.error("Failed to update financial counterparty:", error);
    return Response.json(
      { error: "Não foi possível atualizar o cadastro." },
      { status: 503 },
    );
  }
}

export async function DELETE(request, context) {
  let access;
  try {
    access = await authorizeAdminRequest(request, ["finance.manage"]);
    if (access.response) return access.response;
  } catch (error) {
    console.error("Failed to authorize counterparty deletion:", error);
    return Response.json(
      { error: "Não foi possível autorizar a operação." },
      { status: 503 },
    );
  }

  const { id } = await context.params;
  if (!isValidDatabaseId(id)) {
    return Response.json(
      { error: "Cliente ou fornecedor inválido." },
      { status: 400 },
    );
  }

  try {
    const deleted = await withFinancialAudit(
      access.user,
      { action: "delete", entityType: "counterparties" },
      async (client) => {
        const result = await client.query(
          `UPDATE financial_counterparties
           SET active = FALSE, updated_at = CURRENT_TIMESTAMP
           WHERE id = $1 AND active = TRUE
           RETURNING *`,
          [id],
        );
        const row = result.rows[0];
        if (!row) return null;
        return {
          id: row.id,
          oldValues: { ...row, active: true },
          newValues: row,
          result: { deleted: true },
        };
      },
    );
    if (!deleted) {
      return Response.json(
        { error: "Cliente ou fornecedor não encontrado." },
        { status: 404 },
      );
    }
    return Response.json(deleted);
  } catch (error) {
    console.error("Failed to delete financial counterparty:", error);
    return Response.json(
      { error: "Não foi possível excluir o cadastro." },
      { status: 503 },
    );
  }
}
