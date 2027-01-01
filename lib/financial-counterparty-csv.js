export const COUNTERPARTY_CSV_HEADERS = [
  "Tipo",
  "Ativo",
  "Nome",
  "CPF",
  "RG",
  "Data de Nascimento",
  "CNPJ",
  "Razão Social",
  "Inscrição Estadual",
  "Tipo de Contribuinte",
  "Inscrição Municipal",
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

function normalizeHeader(value) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase();
}

export function parseCounterpartyCsv(content) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < content.length; index += 1) {
    const character = content[index];
    if (quoted) {
      if (character === '"' && content[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        field += character;
      }
    } else if (character === '"') {
      if (field.trim()) {
        throw new Error("Aspas inválidas no arquivo CSV.");
      }
      field = "";
      quoted = true;
    } else if (character === ";") {
      row.push(field.trim());
      field = "";
    } else if (character === "\n" || character === "\r") {
      row.push(field.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      field = "";
      if (character === "\r" && content[index + 1] === "\n") index += 1;
    } else {
      field += character;
    }
  }

  if (quoted) {
    throw new Error("O arquivo CSV contém aspas sem fechamento.");
  }
  row.push(field.trim());
  if (row.some(Boolean)) rows.push(row);

  if (rows.length < 2) {
    throw new Error(
      "O CSV precisa conter o cabeçalho e pelo menos um registro.",
    );
  }

  const headers = rows[0].map(normalizeHeader);
  if (new Set(headers).size !== headers.length) {
    throw new Error("O cabeçalho do CSV contém colunas repetidas.");
  }

  const expected = COUNTERPARTY_CSV_HEADERS.map(normalizeHeader);
  const missing = expected.filter((header) => !headers.includes(header));
  const unexpected = headers.filter((header) => !expected.includes(header));
  if (missing.length > 0) {
    const labels = missing.map((header) =>
      COUNTERPARTY_CSV_HEADERS.find(
        (candidate) => normalizeHeader(candidate) === header,
      ),
    );
    throw new Error(`Colunas obrigatórias ausentes: ${labels.join(", ")}.`);
  }
  if (unexpected.length > 0) {
    throw new Error("O cabeçalho do CSV contém colunas não reconhecidas.");
  }

  const indexes = Object.fromEntries(
    headers.map((header, index) => [header, index]),
  );
  return rows.slice(1).map((cells, index) => ({
    line: index + 2,
    cells,
    indexes,
  }));
}
