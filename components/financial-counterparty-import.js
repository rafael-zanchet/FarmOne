"use client";

import { useState } from "react";
import { COUNTERPARTY_CSV_HEADERS } from "../lib/financial-counterparty-csv.js";

function downloadTemplate() {
  const csv = `${COUNTERPARTY_CSV_HEADERS.join(";")}\r\n`;
  const url = URL.createObjectURL(
    new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "modelo-clientes-fornecedores.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function FinancialCounterpartyImport() {
  const [file, setFile] = useState(null);
  const [isImporting, setIsImporting] = useState(false);
  const [message, setMessage] = useState("");
  const [result, setResult] = useState(null);

  async function importFile(event) {
    event.preventDefault();
    if (!file) {
      setMessage("Selecione um arquivo CSV.");
      return;
    }

    setIsImporting(true);
    setMessage("");
    setResult(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/v1/counterparties/import-csv", {
        method: "POST",
        body,
      });
      const responseBody = await response.json();
      if (!response.ok) {
        throw new Error(
          responseBody.error || "Não foi possível importar o arquivo.",
        );
      }
      setResult(responseBody);
      setMessage("Importação concluída.");
    } catch (error) {
      setMessage(error.message || "Não foi possível conectar ao servidor.");
    } finally {
      setIsImporting(false);
    }
  }

  return (
    <main className="financial-main">
      <section className="financial-shell" aria-labelledby="csv-import-title">
        <header className="financial-header">
          <div>
            <p className="eyebrow">FarmOne Financeiro</p>
            <h1 id="csv-import-title">Importar clientes e fornecedores</h1>
          </div>
          <span className="financial-period">Importação CSV</span>
        </header>

        <section className="financial-panel" aria-labelledby="csv-fields-title">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Modelo do arquivo</p>
              <h2 id="csv-fields-title">Campos aceitos</h2>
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
            Use um arquivo CSV separado por ponto e vírgula, com cabeçalho na
            primeira linha. Os nomes das colunas podem estar em qualquer ordem.
            Tipo aceita Cliente, Fornecedor ou Ambos; Ativo aceita Sim/Não,
            true/false ou 1/0. Duplicados pelo CPF/CNPJ (ou pelo nome quando não
            há documento) são ignorados e listados no resultado.
          </p>
          <div className="csv-import-fields">
            {COUNTERPARTY_CSV_HEADERS.map((header) => (
              <span key={header}>{header}</span>
            ))}
          </div>
        </section>

        <section className="financial-panel" aria-labelledby="csv-file-title">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Arquivo</p>
              <h2 id="csv-file-title">Selecionar arquivo CSV</h2>
            </div>
          </div>
          <form className="csv-import-form" onSubmit={importFile}>
            <label>
              Arquivo CSV
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(event) => {
                  setFile(event.target.files[0] || null);
                  setResult(null);
                  setMessage("");
                }}
                required
              />
            </label>
            <button
              className="primary-button"
              disabled={isImporting}
              type="submit"
            >
              {isImporting ? "Importando..." : "Importar cadastros"}
            </button>
          </form>
          {file && <p className="csv-file-name">Arquivo: {file.name}</p>}
        </section>

        {message && (
          <p className="financial-message" role="status" aria-live="polite">
            {message}
          </p>
        )}

        {result && (
          <section
            className="financial-panel"
            aria-labelledby="csv-result-title"
          >
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Resultado</p>
                <h2 id="csv-result-title">Resumo da importação</h2>
              </div>
            </div>
            <div className="csv-import-summary">
              <div>
                <strong>{result.total}</strong>
                <span>Linhas processadas</span>
              </div>
              <div>
                <strong>{result.imported}</strong>
                <span>Importados</span>
              </div>
              <div>
                <strong>{result.skipped.length}</strong>
                <span>Duplicados ignorados</span>
              </div>
              <div>
                <strong>{result.errors.length}</strong>
                <span>Linhas com erro</span>
              </div>
            </div>
            {(result.skipped.length > 0 || result.errors.length > 0) && (
              <ul className="csv-import-issues">
                {result.skipped.map((item) => (
                  <li key={`skip-${item.line}`}>
                    Linha {item.line}: {item.name} — {item.reason}
                  </li>
                ))}
                {result.errors.map((item) => (
                  <li key={`error-${item.line}`}>
                    Linha {item.line}: {item.message}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </section>
    </main>
  );
}
