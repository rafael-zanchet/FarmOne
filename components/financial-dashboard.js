"use client";

import { useEffect, useMemo, useState } from "react";

const emptyForm = {
  description: "",
  documentNumber: "",
  counterparty: "",
  category: "",
  amount: "",
  type: "expense",
  paymentMethod: "",
  costCenter: "",
  bankAccount: "",
  counterpartyId: "",
  date: new Date().toISOString().slice(0, 10),
};

const money = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export default function FinancialDashboard() {
  const [transactions, setTransactions] = useState([]);
  const [counterparties, setCounterparties] = useState([]);
  const [financialOptions, setFinancialOptions] = useState({
    categories: [],
    paymentMethods: [],
    costCenters: [],
    bankAccounts: [],
  });
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [importFile, setImportFile] = useState(null);
  const [importPreview, setImportPreview] = useState(null);
  const [isImporting, setIsImporting] = useState(false);
  const [filters, setFilters] = useState({
    type: "",
    category: "",
    from: "",
    to: "",
  });
  const [message, setMessage] = useState("Carregando transações...");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [counterpartyForm, setCounterpartyForm] = useState({
    name: "",
    document: "",
    type: "both",
  });
  const [optionForm, setOptionForm] = useState({
    kind: "categories",
    name: "",
  });

  async function loadTransactions(nextFilters = filters) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(nextFilters)) {
      if (value) params.set(key, value);
    }

    const response = await fetch(`/api/v1/transactions?${params}`);
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || "Não foi possível carregar.");
    }
    setTransactions(result.transactions);
  }

  useEffect(() => {
    async function loadInitialData() {
      try {
        const [
          transactionsResponse,
          counterpartiesResponse,
          financialOptionsResponse,
        ] = await Promise.all([
          fetch("/api/v1/transactions"),
          fetch("/api/v1/counterparties"),
          fetch("/api/v1/financial-options"),
        ]);
        const transactionsResult = await transactionsResponse.json();
        const counterpartiesResult = await counterpartiesResponse.json();
        const financialOptionsResult = await financialOptionsResponse.json();
        if (!transactionsResponse.ok) {
          throw new Error(
            transactionsResult.error ||
              "Não foi possível carregar as transações.",
          );
        }
        if (!counterpartiesResponse.ok) {
          throw new Error(
            counterpartiesResult.error ||
              "Não foi possível carregar clientes e fornecedores.",
          );
        }
        if (!financialOptionsResponse.ok) {
          throw new Error(
            financialOptionsResult.error ||
              "Não foi possível carregar os cadastros financeiros.",
          );
        }
        setTransactions(transactionsResult.transactions);
        setCounterparties(counterpartiesResult.counterparties);
        setFinancialOptions(financialOptionsResult);
        setMessage("");
      } catch (error) {
        setMessage(error.message);
      }
    }

    loadInitialData();
  }, []);

  const totals = useMemo(() => {
    const income = transactions
      .filter((transaction) => transaction.type === "income")
      .reduce((sum, transaction) => sum + transaction.amount, 0);
    const expense = transactions
      .filter((transaction) => transaction.type === "expense")
      .reduce((sum, transaction) => sum + transaction.amount, 0);
    return { income, expense, balance: income - expense };
  }, [transactions]);

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function saveCounterparty(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage("");
    try {
      const response = await fetch("/api/v1/counterparties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(counterpartyForm),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "Não foi possível cadastrar.");
        return;
      }

      setCounterparties((current) =>
        [...current, result.counterparty].sort((a, b) =>
          a.name.localeCompare(b.name, "pt-BR"),
        ),
      );
      setCounterpartyForm({ name: "", document: "", type: "both" });
      setMessage("Cliente ou fornecedor cadastrado.");
    } catch {
      setMessage("Não foi possível conectar ao servidor.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function saveFinancialOption(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage("");
    try {
      const response = await fetch("/api/v1/financial-options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(optionForm),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "Não foi possível cadastrar.");
        return;
      }
      setFinancialOptions((current) => ({
        ...current,
        [optionForm.kind]: [...current[optionForm.kind], result.option].sort(
          (a, b) => a.name.localeCompare(b.name, "pt-BR"),
        ),
      }));
      setOptionForm((current) => ({ ...current, name: "" }));
      setMessage("Cadastro financeiro incluído.");
    } catch {
      setMessage("Não foi possível conectar ao servidor.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function saveTransaction(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage("");

    try {
      const response = await fetch(
        editingId
          ? `/api/v1/transactions/${editingId}`
          : "/api/v1/transactions",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        },
      );
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "Não foi possível salvar.");
        return;
      }

      setForm(emptyForm);
      setEditingId(null);
      await loadTransactions(filters);
      setMessage(editingId ? "Transação atualizada." : "Transação cadastrada.");
    } catch (error) {
      setMessage(error.message || "Não foi possível conectar ao servidor.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function editTransaction(transaction) {
    setEditingId(transaction.id);
    setForm({
      description: transaction.description,
      documentNumber: transaction.documentNumber || "",
      counterparty: transaction.counterparty,
      category: transaction.category,
      amount: String(transaction.amount),
      type: transaction.type,
      paymentMethod: transaction.paymentMethod,
      costCenter: transaction.costCenter,
      bankAccount: transaction.bankAccount,
      counterpartyId: transaction.counterpartyId || "",
      date: transaction.date,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteTransaction(transaction) {
    if (!window.confirm(`Excluir a transação "${transaction.description}"?`)) {
      return;
    }

    setIsSubmitting(true);
    setMessage("");
    try {
      const response = await fetch(`/api/v1/transactions/${transaction.id}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "Não foi possível excluir.");
        return;
      }
      await loadTransactions(filters);
      setMessage("Transação excluída.");
    } catch {
      setMessage("Não foi possível conectar ao servidor.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function applyFilters(event) {
    event.preventDefault();
    setMessage("");
    try {
      await loadTransactions(filters);
    } catch (error) {
      setMessage(error.message);
    }
  }

  function clearFilters() {
    const cleared = { type: "", category: "", from: "", to: "" };
    setFilters(cleared);
    setMessage("");
    loadTransactions(cleared).catch((error) => setMessage(error.message));
  }

  async function importNfeFile(file) {
    if (!file) return;

    setImportFile(file);
    setImportPreview(null);
    setIsImporting(true);
    setMessage("");

    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/v1/nfe/import", {
        method: "POST",
        body,
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(
          result.error || "Não foi possível importar o documento.",
        );
      }
      setImportPreview(result.document);
      setMessage("Dados da nota encontrados. Confira antes de lançar.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setIsImporting(false);
    }
  }

  function useImportedData() {
    if (!importPreview) return;

    setEditingId(null);
    setForm({
      ...emptyForm,
      description:
        importPreview.description ||
        `NF-e ${importPreview.number ? `nº ${importPreview.number}` : ""}`,
      documentNumber: importPreview.number || "",
      counterparty: importPreview.supplier || "",
      category: "",
      amount: importPreview.amount ? String(importPreview.amount) : "",
      type: "expense",
      paymentMethod: "",
      costCenter: "",
      bankAccount: "",
      date: importPreview.date || new Date().toISOString().slice(0, 10),
    });
    setMessage(
      "Dados importados no formulário. Revise e cadastre a transação.",
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <main className="financial-main">
      <section className="financial-shell" aria-labelledby="financial-title">
        <header className="financial-header">
          <div>
            <p className="eyebrow">FarmOne Financeiro</p>
            <h1 id="financial-title">Controle financeiro ERP</h1>
          </div>
          <span className="financial-period">Visão geral</span>
        </header>

        <div className="summary-grid" aria-label="Resumo financeiro">
          <article className="summary-card summary-income">
            <span>Receitas</span>
            <strong>{money.format(totals.income)}</strong>
          </article>
          <article className="summary-card summary-expense">
            <span>Despesas</span>
            <strong>{money.format(totals.expense)}</strong>
          </article>
          <article className="summary-card summary-balance">
            <span>Saldo atual</span>
            <strong>{money.format(totals.balance)}</strong>
          </article>
        </div>

        <section className="financial-panel" aria-labelledby="nfe-import-title">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Importação automática</p>
              <h2 id="nfe-import-title">Importar NF-e por XML ou PDF</h2>
            </div>
            {importPreview && (
              <button
                className="primary-button"
                type="button"
                onClick={useImportedData}
              >
                Usar dados no lançamento
              </button>
            )}
          </div>

          <div
            className="nfe-dropzone"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              importNfeFile(event.dataTransfer.files[0]);
            }}
          >
            <input
              id="nfe-file"
              className="nfe-file-input"
              type="file"
              accept=".xml,.pdf,application/xml,text/xml,application/pdf"
              onChange={(event) => importNfeFile(event.target.files[0])}
            />
            <label htmlFor="nfe-file">
              <strong>
                {isImporting ? "Lendo documento..." : "Selecionar XML ou PDF"}
              </strong>
              <span>Arraste o arquivo aqui ou clique para escolher</span>
              <small>Arquivos XML e DANFE PDF, até 10 MB</small>
            </label>
          </div>

          {importFile && (
            <p className="nfe-file-name">
              Arquivo: <strong>{importFile.name}</strong>
            </p>
          )}

          {importPreview && (
            <div className="nfe-preview" aria-label="Prévia dos dados da NF-e">
              <div>
                <span>Fornecedor</span>
                <strong>{importPreview.supplier || "Não identificado"}</strong>
              </div>
              <div>
                <span>Nota</span>
                <strong>{importPreview.number || "Não identificado"}</strong>
              </div>
              <div>
                <span>Emissão</span>
                <strong>
                  {importPreview.date
                    ? importPreview.date.split("-").reverse().join("/")
                    : "Não identificada"}
                </strong>
              </div>
              <div>
                <span>Valor</span>
                <strong>
                  {importPreview.amount
                    ? money.format(importPreview.amount)
                    : "Não identificado"}
                </strong>
              </div>
            </div>
          )}
        </section>

        <section
          className="financial-panel"
          aria-labelledby="transaction-form-title"
        >
          <div className="panel-heading">
            <div>
              <p className="eyebrow">
                {editingId ? "Editando" : "Nova transação"}
              </p>
              <h2 id="transaction-form-title">
                {editingId ? "Alterar lançamento" : "Cadastrar lançamento"}
              </h2>
            </div>
            {editingId && (
              <button
                className="secondary-button"
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyForm);
                }}
              >
                Cancelar edição
              </button>
            )}
          </div>

          <form className="transaction-form" onSubmit={saveTransaction}>
            <label>
              Descrição
              <input
                name="description"
                value={form.description}
                onChange={(event) =>
                  updateForm("description", event.target.value)
                }
                maxLength={120}
                required
              />
            </label>
            <label>
              Número do documento
              <input
                name="documentNumber"
                value={form.documentNumber}
                onChange={(event) =>
                  updateForm("documentNumber", event.target.value)
                }
                maxLength={80}
              />
            </label>
            <label>
              Cliente/fornecedor
              <input
                name="counterparty"
                value={form.counterparty}
                onChange={(event) =>
                  updateForm("counterparty", event.target.value)
                }
                maxLength={120}
                required
              />
            </label>
            <label>
              Tipo
              <select
                name="type"
                value={form.type}
                onChange={(event) => updateForm("type", event.target.value)}
              >
                <option value="income">Receita</option>
                <option value="expense">Despesa</option>
              </select>
            </label>
            <label>
              Categoria
              <select
                name="category"
                value={form.category}
                onChange={(event) => updateForm("category", event.target.value)}
                required
              >
                <option value="">Selecione</option>
                {financialOptions.categories.map((option) => (
                  <option key={option.id} value={option.name}>
                    {option.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Valor
              <input
                name="amount"
                type="number"
                min="0.01"
                step="0.01"
                value={form.amount}
                onChange={(event) => updateForm("amount", event.target.value)}
                required
              />
            </label>
            <label>
              Data
              <input
                name="date"
                type="date"
                value={form.date}
                onChange={(event) => updateForm("date", event.target.value)}
                required
              />
            </label>
            <label>
              Forma de pagamento
              <select
                name="paymentMethod"
                value={form.paymentMethod}
                onChange={(event) =>
                  updateForm("paymentMethod", event.target.value)
                }
                required
              >
                <option value="">Selecione</option>
                {financialOptions.paymentMethods.map((option) => (
                  <option key={option.id} value={option.name}>
                    {option.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Centro de custo
              <select
                name="costCenter"
                value={form.costCenter}
                onChange={(event) =>
                  updateForm("costCenter", event.target.value)
                }
                required
              >
                <option value="">Selecione</option>
                {financialOptions.costCenters.map((option) => (
                  <option key={option.id} value={option.name}>
                    {option.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Conta bancária
              <select
                name="bankAccount"
                value={form.bankAccount}
                onChange={(event) =>
                  updateForm("bankAccount", event.target.value)
                }
                required
              >
                <option value="">Selecione</option>
                {financialOptions.bankAccounts.map((option) => (
                  <option key={option.id} value={option.name}>
                    {option.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Cliente / Fornecedor
              <select
                name="counterpartyId"
                value={form.counterpartyId}
                onChange={(event) =>
                  updateForm("counterpartyId", event.target.value)
                }
              >
                <option value="">Não informado</option>
                {counterparties.map((counterparty) => (
                  <option key={counterparty.id} value={counterparty.id}>
                    {counterparty.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="primary-button"
              disabled={isSubmitting}
              type="submit"
            >
              {editingId ? "Salvar alterações" : "Cadastrar transação"}
            </button>
          </form>
        </section>

        <section
          className="financial-panel"
          aria-labelledby="counterparty-form-title"
        >
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Cadastro</p>
              <h2 id="counterparty-form-title">Cliente / Fornecedor</h2>
            </div>
          </div>
          <form className="transaction-form" onSubmit={saveCounterparty}>
            <label>
              Nome
              <input
                name="name"
                value={counterpartyForm.name}
                onChange={(event) =>
                  setCounterpartyForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                maxLength={120}
                required
              />
            </label>
            <label>
              Documento
              <input
                name="document"
                value={counterpartyForm.document}
                onChange={(event) =>
                  setCounterpartyForm((current) => ({
                    ...current,
                    document: event.target.value,
                  }))
                }
                maxLength={30}
              />
            </label>
            <label>
              Tipo
              <select
                name="type"
                value={counterpartyForm.type}
                onChange={(event) =>
                  setCounterpartyForm((current) => ({
                    ...current,
                    type: event.target.value,
                  }))
                }
              >
                <option value="customer">Cliente</option>
                <option value="supplier">Fornecedor</option>
                <option value="both">Cliente e fornecedor</option>
              </select>
            </label>
            <button
              className="primary-button"
              disabled={isSubmitting}
              type="submit"
            >
              Cadastrar
            </button>
          </form>
        </section>

        <section
          className="financial-panel"
          aria-labelledby="financial-options-title"
        >
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Cadastros auxiliares</p>
              <h2 id="financial-options-title">
                Categoria, pagamento e contas
              </h2>
            </div>
          </div>
          <form className="transaction-form" onSubmit={saveFinancialOption}>
            <label>
              Tipo de cadastro
              <select
                value={optionForm.kind}
                onChange={(event) =>
                  setOptionForm((current) => ({
                    ...current,
                    kind: event.target.value,
                  }))
                }
              >
                <option value="categories">Categoria</option>
                <option value="paymentMethods">Forma de pagamento</option>
                <option value="costCenters">Centro de custo</option>
                <option value="bankAccounts">Conta bancária</option>
              </select>
            </label>
            <label>
              Nome
              <input
                value={optionForm.name}
                onChange={(event) =>
                  setOptionForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                maxLength={80}
                required
              />
            </label>
            <button
              className="primary-button"
              disabled={isSubmitting}
              type="submit"
            >
              Cadastrar opção
            </button>
          </form>
        </section>

        {message && (
          <p className="financial-message" role="status" aria-live="polite">
            {message}
          </p>
        )}

        <section
          className="financial-panel transactions-panel"
          aria-labelledby="transactions-title"
        >
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Movimentações</p>
              <h2 id="transactions-title">Transações</h2>
            </div>
          </div>

          <form className="transaction-filters" onSubmit={applyFilters}>
            <label>
              Tipo
              <select
                value={filters.type}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    type: event.target.value,
                  }))
                }
              >
                <option value="">Todos</option>
                <option value="income">Receitas</option>
                <option value="expense">Despesas</option>
              </select>
            </label>
            <label>
              Categoria
              <select
                value={filters.category}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    category: event.target.value,
                  }))
                }
              >
                <option value="">Todas</option>
                {financialOptions.categories.map((category) => (
                  <option key={category.id} value={category.name}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              De
              <input
                type="date"
                value={filters.from}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    from: event.target.value,
                  }))
                }
              />
            </label>
            <label>
              Até
              <input
                type="date"
                value={filters.to}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    to: event.target.value,
                  }))
                }
              />
            </label>
            <button className="primary-button" type="submit">
              Filtrar
            </button>
            <button
              className="secondary-button"
              type="button"
              onClick={clearFilters}
            >
              Limpar
            </button>
          </form>

          <div className="financial-table-wrap">
            <table className="financial-table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Descrição</th>
                  <th>Número do documento</th>
                  <th>Cliente/fornecedor</th>
                  <th>Tipo</th>
                  <th>Categoria</th>
                  <th>Pagamento</th>
                  <th>Centro de custo</th>
                  <th>Conta</th>
                  <th>Cliente / Fornecedor</th>
                  <th>Valor</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td>{transaction.date.split("-").reverse().join("/")}</td>
                    <td>{transaction.description}</td>
                    <td>{transaction.documentNumber || "-"}</td>
                    <td>{transaction.counterparty}</td>
                    <td>
                      <span className={`type-badge ${transaction.type}`}>
                        {transaction.type === "income" ? "Receita" : "Despesa"}
                      </span>
                    </td>
                    <td>{transaction.category}</td>
                    <td>{transaction.paymentMethod}</td>
                    <td>{transaction.costCenter}</td>
                    <td>{transaction.bankAccount}</td>
                    <td>
                      {transaction.counterpartyName ||
                        transaction.counterparty ||
                        "-"}
                    </td>
                    <td className={transaction.type}>
                      {transaction.type === "expense" ? "-" : "+"}
                      {money.format(transaction.amount)}
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          className="secondary-button"
                          type="button"
                          onClick={() => editTransaction(transaction)}
                        >
                          Editar
                        </button>
                        <button
                          className="danger-button"
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => deleteTransaction(transaction)}
                        >
                          Excluir
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {transactions.length === 0 && (
              <p className="financial-empty">Nenhuma transação encontrada.</p>
            )}
          </div>
        </section>
      </section>
    </main>
  );
}
