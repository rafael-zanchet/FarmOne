"use client";

import { useState } from "react";

const EXPENSE_CSV_HEADERS = [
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
];

function normalizeHeader(value) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase();
}

function parseCsv(content) {
  const records = [];
  let record = [];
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
      if (field.trim()) throw new Error("Aspas inválidas no arquivo CSV.");
      field = "";
      quoted = true;
    } else if (character === ";") {
      record.push(field.trim());
      field = "";
    } else if (character === "\n" || character === "\r") {
      record.push(field.trim());
      if (record.some(Boolean)) records.push(record);
      record = [];
      field = "";
      if (character === "\r" && content[index + 1] === "\n") index += 1;
    } else {
      field += character;
    }
  }

  if (quoted) throw new Error("O arquivo CSV contém aspas sem fechamento.");
  record.push(field.trim());
  if (record.some(Boolean)) records.push(record);
  if (records.length < 2) {
    throw new Error("O CSV precisa ter o cabeçalho e pelo menos uma despesa.");
  }

  const expected = EXPENSE_CSV_HEADERS.map(normalizeHeader);
  const headers = records[0].map(normalizeHeader);
  if (new Set(headers).size !== headers.length) {
    throw new Error("O cabeçalho do CSV contém colunas repetidas.");
  }
  const missing = expected.filter((header) => !headers.includes(header));
  const unexpected = headers.filter((header) => !expected.includes(header));
  if (missing.length || unexpected.length) {
    throw new Error(
      "O cabeçalho deve conter os 13 campos do modelo, sem colunas extras.",
    );
  }

  const indexes = expected.map((header) => headers.indexOf(header));
  const rows = records.slice(1).map((cells, index) => {
    if (cells.length !== headers.length) {
      throw new Error(
        `A linha ${index + 2} possui quantidade de colunas diferente do cabeçalho.`,
      );
    }
    return indexes.map((columnIndex) => cells[columnIndex]);
  });

  return rows;
}

function downloadTemplate() {
  const csv = `${EXPENSE_CSV_HEADERS.join(";")}\r\n`;
  const url = URL.createObjectURL(
    new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "modelo-importacao-despesas.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function FinancialExpenseImport() {
  const [file, setFile] = useState(null);
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const [validated, setValidated] = useState(false);

  async function validateFile(event) {
    event.preventDefault();
    setRows([]);
    setError("");
    setValidated(false);

    if (!file) {
      setError("Selecione um arquivo CSV.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("O arquivo CSV deve ter no máximo 5 MB.");
      return;
    }

    try {
      const content = (await file.text()).replace(/^\uFEFF/, "");
      setRows(parseCsv(content));
      setValidated(true);
    } catch (parseError) {
      setError(parseError.message || "Não foi possível validar o arquivo.");
    }
  }

  return (
    <main className="financial-main">
      <section
        className="financial-shell"
        aria-labelledby="expense-import-title"
      >
        <header className="financial-header">
          <div>
            <p className="eyebrow">FarmOne Financeiro</p>
            <h1 id="expense-import-title">Importar despesas por CSV</h1>
          </div>
          <span className="financial-period">Importação CSV</span>
        </header>

        <section
          className="financial-panel"
          aria-labelledby="expense-fields-title"
        >
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Modelo do arquivo</p>
              <h2 id="expense-fields-title">Campos da planilha</h2>
            </div>
            <button
              className="secondary-button"
              type="button"
              onClick={downloadTemplate}
            >
              Baixar modelo CSV
            </button>
          </div>
          <p className="csv-import-description">
            Use um arquivo CSV separado por ponto e vírgula. A primeira linha
            deve conter os 13 campos abaixo; a ordem das colunas pode variar.
          </p>
          <div className="csv-import-fields">
            {EXPENSE_CSV_HEADERS.map((header) => (
              <span key={header}>{header}</span>
            ))}
          </div>
        </section>

        <section
          className="financial-panel"
          aria-labelledby="expense-file-title"
        >
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Arquivo</p>
              <h2 id="expense-file-title">Selecionar arquivo CSV</h2>
            </div>
          </div>
          <form className="csv-import-form" onSubmit={validateFile}>
            <label>
              Arquivo CSV
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(event) => {
                  setFile(event.target.files[0] || null);
                  setRows([]);
                  setError("");
                  setValidated(false);
                }}
                required
              />
            </label>
            <button className="primary-button" type="submit">
              Validar arquivo
            </button>
          </form>
          {file && <p className="csv-file-name">Arquivo: {file.name}</p>}
        </section>

        {error && (
          <p className="financial-message" role="alert">
            {error}
          </p>
        )}

        {validated && (
          <section
            className="financial-panel"
            aria-labelledby="expense-preview-title"
          >
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Pré-visualização</p>
                <h2 id="expense-preview-title">
                  {rows.length}{" "}
                  {rows.length === 1
                    ? "despesa encontrada"
                    : "despesas encontradas"}
                </h2>
              </div>
            </div>
            <p className="csv-import-description" role="status">
              Estrutura do arquivo validada. Exibindo até 5 linhas para
              conferência.
            </p>
            <div className="financial-table-wrap">
              <table className="financial-table">
                <thead>
                  <tr>
                    {EXPENSE_CSV_HEADERS.map((header) => (
                      <th key={header}>{header}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 5).map((row, rowIndex) => (
                    <tr key={`expense-${rowIndex}`}>
                      {row.map((value, cellIndex) => (
                        <td key={`${rowIndex}-${cellIndex}`}>{value || "-"}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </section>
    </main>
  );
}
