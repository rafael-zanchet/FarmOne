import { authorizeAdminRequest } from "../../../../../lib/admin.js";
import { getPostgresPool } from "../../../../../lib/postgres.js";
import { parseCounterpartyCsv } from "../../../../../lib/financial-counterparty-csv.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const fieldNames = {
  tipo: "type",
  ativo: "active",
  nome: "name",
  cpf: "cpf",
  rg: "rg",
  "data de nascimento": "birthDate",
  cnpj: "cnpj",
  "razao social": "legalName",
  "inscricao estadual": "stateRegistration",
  "tipo de contribuinte": "taxpayerType",
  "inscricao municipal": "municipalRegistration",
  "e-mail": "email",
  telefone: "phone",
  celular: "mobile",
  cep: "postalCode",
  endereco: "address",
  numero: "addressNumber",
  complemento: "complement",
  bairro: "neighborhood",
  cidade: "city",
};

const importColumns = [
  "name",
  "document",
  "party_type",
  "active",
  "cpf",
  "rg",
  "birth_date",
  "cnpj",
  "legal_name",
  "state_registration",
  "taxpayer_type",
  "municipal_registration",
  "email",
  "phone",
  "mobile",
  "postal_code",
  "address",
  "address_number",
  "complement",
  "neighborhood",
  "city",
];

function normalize(value) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase();
}

function parsePartyType(value) {
  const type = normalize(value);
  if (["cliente", "customer"].includes(type)) return "customer";
  if (["fornecedor", "supplier"].includes(type)) return "supplier";
  if (
    ["ambos", "cliente e fornecedor", "cliente/fornecedor", "both"].includes(
      type,
    )
  ) {
    return "both";
  }
  return null;
}

function parseActive(value) {
  const active = normalize(value);
  if (["sim", "s", "true", "1", "ativo"].includes(active)) return true;
  if (["nao", "n", "false", "0", "inativo"].includes(active)) return false;
  return null;
}

function parseDate(value) {
  if (!value) return null;

  let year;
  let month;
  let day;
  const brDate = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  const isoDate = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (brDate) {
    [, day, month, year] = brDate;
  } else if (isoDate) {
    [, year, month, day] = isoDate;
  } else {
    return undefined;
  }
  const date = new Date(`${year}-${month}-${day}T00:00:00.000Z`);
  if (
    Number.isNaN(date.valueOf()) ||
    date.toISOString().slice(0, 10) !== `${year}-${month}-${day}`
  ) {
    return undefined;
  }
  return `${year}-${month}-${day}`;
}

function hasValidDocumentLength(value, expectedLength) {
  return !value || value.replace(/\D/g, "").length === expectedLength;
}

function mapRow(record) {
  if (record.cells.length !== Object.keys(record.indexes).length) {
    return { error: "Quantidade de colunas diferente do cabeçalho." };
  }

  const values = Object.fromEntries(
    Object.entries(fieldNames).map(([header, field]) => [
      field,
      record.cells[record.indexes[normalize(header)]]?.trim() ?? "",
    ]),
  );
  const type = parsePartyType(values.type);
  const active = parseActive(values.active);
  const birthDate = parseDate(values.birthDate);
  if (!values.name) return { error: "Nome é obrigatório." };
  if (!type) return { error: "Tipo deve ser Cliente, Fornecedor ou Ambos." };
  if (active === null) {
    return { error: "Ativo deve ser Sim/Não, true/false ou 1/0." };
  }
  if (birthDate === undefined) {
    return { error: "Data de Nascimento deve usar DD/MM/AAAA ou AAAA-MM-DD." };
  }
  if (!hasValidDocumentLength(values.cpf, 11)) {
    return { error: "CPF deve conter 11 dígitos." };
  }
  if (!hasValidDocumentLength(values.cnpj, 14)) {
    return { error: "CNPJ deve conter 14 dígitos." };
  }

  const row = {
    party_type: type,
    active,
    name: values.name,
    document: values.cpf || values.cnpj || null,
    cpf: values.cpf || null,
    rg: values.rg || null,
    birth_date: birthDate,
    cnpj: values.cnpj || null,
    legal_name: values.legalName || null,
    state_registration: values.stateRegistration || null,
    taxpayer_type: values.taxpayerType || null,
    municipal_registration: values.municipalRegistration || null,
    email: values.email || null,
    phone: values.phone || null,
    mobile: values.mobile || null,
    postal_code: values.postalCode || null,
    address: values.address || null,
    address_number: values.addressNumber || null,
    complement: values.complement || null,
    neighborhood: values.neighborhood || null,
    city: values.city || null,
  };
  return { row };
}

export async function POST(request) {
  let access;
  try {
    access = await authorizeAdminRequest(request, ["finance.manage"]);
    if (access.response) return access.response;
  } catch (error) {
    console.error("Failed to authorize counterparty CSV import:", error);
    return Response.json(
      { error: "Não foi possível autorizar a importação." },
      { status: 503 },
    );
  }

  let file;
  try {
    const formData = await request.formData();
    file = formData.get("file");
  } catch {
    return Response.json(
      { error: "Envie um arquivo CSV válido." },
      { status: 400 },
    );
  }
  if (!file || typeof file.text !== "function" || file.size === 0) {
    return Response.json(
      { error: "Selecione um arquivo CSV para importar." },
      { status: 400 },
    );
  }
  if (file.size > 5 * 1024 * 1024) {
    return Response.json(
      { error: "O arquivo CSV deve ter no máximo 5 MB." },
      { status: 413 },
    );
  }

  let records;
  try {
    const content = (await file.text()).replace(/^\uFEFF/, "");
    records = parseCounterpartyCsv(content);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 400 });
  }
  if (records.length > 5000) {
    return Response.json(
      { error: "O arquivo pode conter no máximo 5.000 registros." },
      { status: 413 },
    );
  }

  const imported = [];
  const skipped = [];
  const errors = [];
  const validRows = [];
  for (const record of records) {
    const result = mapRow(record);
    if (result.error) {
      errors.push({ line: record.line, message: result.error });
    } else {
      validRows.push({ ...record, row: result.row });
    }
  }

  if (validRows.length > 0) {
    const recordsToImport = validRows.map(({ line, row }) => ({
      line,
      ...row,
    }));
    let client;
    let transactionStarted = false;
    try {
      client = await getPostgresPool().connect();
      await client.query("BEGIN");
      transactionStarted = true;
      const result = await client.query(
        `WITH source AS MATERIALIZED (
           SELECT *
           FROM jsonb_to_recordset($1::JSONB) AS csv(
             line INTEGER,
             name TEXT,
             document TEXT,
             party_type TEXT,
             active BOOLEAN,
             cpf TEXT,
             rg TEXT,
             birth_date DATE,
             cnpj TEXT,
             legal_name TEXT,
             state_registration TEXT,
             taxpayer_type TEXT,
             municipal_registration TEXT,
             email TEXT,
             phone TEXT,
             mobile TEXT,
             postal_code TEXT,
             address TEXT,
             address_number TEXT,
             complement TEXT,
             neighborhood TEXT,
             city TEXT
           )
         ),
         records AS MATERIALIZED (
           SELECT source.*,
                  array_remove(
                    ARRAY[
                      regexp_replace(COALESCE(cpf, ''), '[^0-9]', '', 'g'),
                      regexp_replace(COALESCE(cnpj, ''), '[^0-9]', '', 'g')
                    ],
                    ''
                  ) AS documents
           FROM source
         ),
         existing AS MATERIALIZED (
           SELECT name,
                  array_remove(
                    ARRAY[
                      regexp_replace(COALESCE(cpf, ''), '[^0-9]', '', 'g'),
                      regexp_replace(COALESCE(cnpj, ''), '[^0-9]', '', 'g'),
                      regexp_replace(COALESCE(document, ''), '[^0-9]', '', 'g')
                    ],
                    ''
                  ) AS documents
           FROM financial_counterparties
         ),
         classified AS (
           SELECT record.*,
                  (
                    EXISTS (
                      SELECT 1
                      FROM existing
                      WHERE existing.documents && record.documents
                    )
                    OR (
                      cardinality(record.documents) = 0
                      AND EXISTS (
                        SELECT 1
                        FROM existing
                        WHERE LOWER(existing.name) = LOWER(record.name)
                      )
                    )
                    OR EXISTS (
                      SELECT 1
                      FROM records AS previous
                      WHERE previous.line < record.line
                        AND (
                          previous.documents && record.documents
                          OR (
                            cardinality(previous.documents) = 0
                            AND cardinality(record.documents) = 0
                            AND LOWER(previous.name) = LOWER(record.name)
                          )
                        )
                    )
                  ) AS is_duplicate,
                  (
                    EXISTS (
                      SELECT 1
                      FROM existing
                      WHERE LOWER(existing.name) = LOWER(record.name)
                    )
                    OR EXISTS (
                      SELECT 1
                      FROM records AS previous
                      WHERE previous.line < record.line
                        AND LOWER(previous.name) = LOWER(record.name)
                    )
                  ) AS name_conflict
           FROM records AS record
         ),
         eligible AS (
           SELECT *
           FROM classified
           WHERE NOT is_duplicate AND NOT name_conflict
         ),
         inserted AS (
           INSERT INTO financial_counterparties (${importColumns.join(", ")})
           SELECT ${importColumns.join(", ")}
           FROM eligible
           ORDER BY line
           ON CONFLICT DO NOTHING
           RETURNING *
         ),
         audit_log AS (
           INSERT INTO financial_audit_log
             (user_id, user_email, action, entity_type, entity_id, new_values)
           SELECT $2, $3, 'create', 'counterparties', id::TEXT, to_jsonb(inserted)
           FROM inserted
           RETURNING entity_id
         ),
         audit_summary AS (
           SELECT COUNT(*) AS logged FROM audit_log
         )
         SELECT classified.line,
                classified.name,
                CASE
                  WHEN classified.is_duplicate THEN 'duplicate'
                  WHEN classified.name_conflict THEN 'name_conflict'
                  WHEN inserted.id IS NOT NULL THEN 'imported'
                  ELSE 'name_conflict'
                END AS outcome,
                inserted.id::TEXT AS id,
                audit_summary.logged
         FROM classified
         LEFT JOIN inserted
           ON LOWER(inserted.name) = LOWER(classified.name)
         CROSS JOIN audit_summary
         ORDER BY classified.line`,
        [JSON.stringify(recordsToImport), access.user.id, access.user.email],
      );
      await client.query("COMMIT");
      transactionStarted = false;

      for (const row of result.rows) {
        if (row.outcome === "imported") {
          imported.push({ line: row.line, name: row.name });
        } else if (row.outcome === "duplicate") {
          skipped.push({
            line: row.line,
            name: row.name,
            reason: "Já existe um cadastro com este nome ou documento.",
          });
        } else {
          errors.push({
            line: row.line,
            message:
              "Já existe um cadastro com este nome associado a outro documento.",
          });
        }
      }
    } catch (error) {
      if (client && transactionStarted) {
        await client.query("ROLLBACK");
      }
      console.error("Failed to import financial counterparties:", error);
      return Response.json(
        { error: "Não foi possível concluir a importação do arquivo." },
        { status: 503 },
      );
    } finally {
      client?.release();
    }
  }

  return Response.json({
    total: records.length,
    imported: imported.length,
    skipped,
    errors,
  });
}
