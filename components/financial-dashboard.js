"use client";

import { useEffect, useMemo, useState } from "react";

const emptyForm = {
  description: "",
  counterparty: "",
  category: "",
  amount: "",
  type: "expense",
  paymentMethod: "",
  costCenter: "",
  bankAccount: "",
  date: new Date().toISOString().slice(0, 10),
};

const money = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export default function FinancialDashboard() {
  const [transactions, setTransactions] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [filters, setFilters] = useState({
    type: "",
    category: "",
    from: "",
    to: "",
  });
  const [message, setMessage] = useState("Carregando transações...");
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    async function loadInitialTransactions() {
      try {
        const response = await fetch("/api/v1/transactions");
        const result = await response.json();
        if (!response.ok) {
          throw new Error(
            result.error || "Não foi possível carregar as transações.",
          );
        }
        setTransactions(result.transactions);
        setMessage("");
      } catch (error) {
        setMessage(error.message);
      }
    }

    loadInitialTransactions();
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

  const categories = useMemo(
    () =>
      [
        ...new Set(transactions.map((transaction) => transaction.category)),
      ].sort(),
    [transactions],
  );

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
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
      counterparty: transaction.counterparty,
      category: transaction.category,
      amount: String(transaction.amount),
      type: transaction.type,
      paymentMethod: transaction.paymentMethod,
      costCenter: transaction.costCenter,
      bankAccount: transaction.bankAccount,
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
              <input
                name="category"
                value={form.category}
                onChange={(event) => updateForm("category", event.target.value)}
                maxLength={80}
                required
              />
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
              <input
                name="paymentMethod"
                value={form.paymentMethod}
                onChange={(event) =>
                  updateForm("paymentMethod", event.target.value)
                }
                maxLength={80}
                required
              />
            </label>
            <label>
              Centro de custo
              <input
                name="costCenter"
                value={form.costCenter}
                onChange={(event) =>
                  updateForm("costCenter", event.target.value)
                }
                maxLength={80}
                required
              />
            </label>
            <label>
              Conta bancária
              <input
                name="bankAccount"
                value={form.bankAccount}
                onChange={(event) =>
                  updateForm("bankAccount", event.target.value)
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
              {editingId ? "Salvar alterações" : "Cadastrar transação"}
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
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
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
                  <th>Cliente/fornecedor</th>
                  <th>Tipo</th>
                  <th>Categoria</th>
                  <th>Pagamento</th>
                  <th>Centro de custo</th>
                  <th>Conta</th>
                  <th>Valor</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td>{transaction.date.split("-").reverse().join("/")}</td>
                    <td>{transaction.description}</td>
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
