"use client";

import { useEffect, useState } from "react";
import FinancialAuditLog from "./financial-audit-log.js";

const emptyCounterparty = {
  name: "",
  document: "",
  type: "both",
  active: true,
  cpf: "",
  rg: "",
  birthDate: "",
  cnpj: "",
  legalName: "",
  stateRegistration: "",
  taxpayerType: "",
  municipalRegistration: "",
  email: "",
  phone: "",
  mobile: "",
  postalCode: "",
  address: "",
  addressNumber: "",
  complement: "",
  neighborhood: "",
  city: "",
};

const counterpartyFields = [
  { key: "document", label: "Documento" },
  { key: "cpf", label: "CPF" },
  { key: "rg", label: "RG" },
  { key: "birthDate", label: "Data de Nascimento", type: "date" },
  { key: "cnpj", label: "CNPJ" },
  { key: "legalName", label: "Razão Social" },
  { key: "stateRegistration", label: "Inscrição Estadual" },
  { key: "taxpayerType", label: "Tipo de Contribuinte" },
  { key: "municipalRegistration", label: "Inscrição Municipal" },
  { key: "email", label: "E-mail", type: "email" },
  { key: "phone", label: "Telefone" },
  { key: "mobile", label: "Celular" },
  { key: "postalCode", label: "CEP" },
  { key: "address", label: "Endereço" },
  { key: "addressNumber", label: "Número" },
  { key: "complement", label: "Complemento" },
  { key: "neighborhood", label: "Bairro" },
  { key: "city", label: "Cidade" },
];

const definitions = {
  counterparties: {
    title: "Clientes/Fornecedores",
    collection: "counterparties",
    endpoint: "/api/v1/counterparties",
    defaultValues: emptyCounterparty,
  },
  categories: {
    title: "Categorias",
    collection: "categories",
    endpoint: "/api/v1/financial-options",
    defaultValues: { name: "" },
  },
  paymentMethods: {
    title: "Formas de pagamento",
    collection: "paymentMethods",
    endpoint: "/api/v1/financial-options",
    defaultValues: { name: "" },
  },
  costCenters: {
    title: "Centro de custo",
    collection: "costCenters",
    endpoint: "/api/v1/financial-options",
    defaultValues: { name: "" },
  },
  bankAccounts: {
    title: "Contas bancárias",
    collection: "bankAccounts",
    endpoint: "/api/v1/financial-options",
    defaultValues: { name: "" },
  },
};

const partyTypes = {
  customer: "Cliente",
  supplier: "Fornecedor",
  both: "Cliente e fornecedor",
};

export default function FinancialCatalog({ kind }) {
  const definition = definitions[kind];
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState(definition.defaultValues);
  const [editingId, setEditingId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("Carregando cadastros...");
  const [auditRefreshKey, setAuditRefreshKey] = useState(0);

  async function loadRecords() {
    const endpoint =
      kind === "counterparties"
        ? `${definition.endpoint}?includeInactive=true`
        : definition.endpoint;
    const response = await fetch(endpoint);
    const result = await response.json();
    if (!response.ok) {
      throw new Error(
        result.error || "Não foi possível carregar os cadastros.",
      );
    }
    setRecords(result[definition.collection]);
    setMessage("");
  }

  useEffect(() => {
    async function loadInitialRecords() {
      try {
        const endpoint =
          definition.collection === "counterparties"
            ? `${definition.endpoint}?includeInactive=true`
            : definition.endpoint;
        const response = await fetch(endpoint);
        const result = await response.json();
        if (!response.ok) {
          throw new Error(
            result.error || "Não foi possível carregar os cadastros.",
          );
        }
        setRecords(result[definition.collection]);
        setMessage("");
      } catch (error) {
        setMessage(error.message);
      }
    }

    loadInitialRecords();
  }, [definition]);

  async function saveRecord(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage("");
    const isParty = kind === "counterparties";
    const payload = isParty ? form : { kind, name: form.name };
    const endpoint = isParty
      ? editingId
        ? `${definition.endpoint}/${editingId}`
        : definition.endpoint
      : editingId
        ? `${definition.endpoint}/${editingId}?kind=${kind}`
        : definition.endpoint;

    try {
      const response = await fetch(endpoint, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "Não foi possível salvar o cadastro.");
        return;
      }
      if (isParty) {
        setRecords((current) =>
          editingId
            ? current.map((record) =>
                record.id === result.counterparty.id
                  ? result.counterparty
                  : record,
              )
            : [...current, result.counterparty].sort((a, b) =>
                a.name.localeCompare(b.name, "pt-BR"),
              ),
        );
      } else {
        await loadRecords();
      }
      setForm(definition.defaultValues);
      setEditingId(null);
      setAuditRefreshKey((current) => current + 1);
      setMessage(editingId ? "Cadastro atualizado." : "Cadastro realizado.");
    } catch (error) {
      setMessage(error.message || "Não foi possível conectar ao servidor.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function editRecord(record) {
    setEditingId(record.id);
    setForm(
      kind === "counterparties"
        ? {
            ...emptyCounterparty,
            name: record.name,
            document: record.document || "",
            type: record.type,
            active: record.active,
            cpf: record.cpf || "",
            rg: record.rg || "",
            birthDate: record.birthDate || "",
            cnpj: record.cnpj || "",
            legalName: record.legalName || "",
            stateRegistration: record.stateRegistration || "",
            taxpayerType: record.taxpayerType || "",
            municipalRegistration: record.municipalRegistration || "",
            email: record.email || "",
            phone: record.phone || "",
            mobile: record.mobile || "",
            postalCode: record.postalCode || "",
            address: record.address || "",
            addressNumber: record.addressNumber || "",
            complement: record.complement || "",
            neighborhood: record.neighborhood || "",
            city: record.city || "",
          }
        : { name: record.name },
    );
  }

  async function deleteRecord(record) {
    if (!window.confirm(`Excluir "${record.name}"?`)) return;

    setIsSubmitting(true);
    setMessage("");
    try {
      const endpoint =
        kind === "counterparties"
          ? `${definition.endpoint}/${record.id}`
          : `${definition.endpoint}/${record.id}?kind=${kind}`;
      const response = await fetch(endpoint, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "Não foi possível excluir o cadastro.");
        return;
      }
      setRecords((current) =>
        current.filter((currentRecord) => currentRecord.id !== record.id),
      );
      setAuditRefreshKey((current) => current + 1);
      if (editingId === record.id) {
        setEditingId(null);
        setForm(definition.defaultValues);
      }
      setMessage("Cadastro excluído.");
    } catch (error) {
      setMessage(error.message || "Não foi possível conectar ao servidor.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="financial-main">
      <section className="financial-shell" aria-labelledby="catalog-title">
        <header className="financial-header">
          <div>
            <p className="eyebrow">FarmOne Financeiro</p>
            <h1 id="catalog-title">{definition.title}</h1>
          </div>
          <span className="financial-period">Cadastros</span>
        </header>

        <section
          className="financial-panel"
          aria-labelledby="catalog-form-title"
        >
          <div className="panel-heading">
            <div>
              <p className="eyebrow">
                {editingId ? "Edição" : "Novo cadastro"}
              </p>
              <h2 id="catalog-form-title">
                {editingId
                  ? "Editar cadastro"
                  : `Cadastrar ${definition.title.toLowerCase()}`}
              </h2>
            </div>
            {editingId && (
              <button
                className="secondary-button"
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(definition.defaultValues);
                }}
              >
                Cancelar edição
              </button>
            )}
          </div>
          <form className="transaction-form" onSubmit={saveRecord}>
            <label>
              Nome
              <input
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                maxLength={120}
                required
              />
            </label>
            {kind === "counterparties" && (
              <>
                <label>
                  Tipo
                  <select
                    value={form.type}
                    onChange={(event) =>
                      setForm((current) => ({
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
                <label>
                  Ativo
                  <select
                    value={String(form.active)}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        active: event.target.value === "true",
                      }))
                    }
                  >
                    <option value="true">Sim</option>
                    <option value="false">Não</option>
                  </select>
                </label>
                {counterpartyFields.map((field) => (
                  <label key={field.key}>
                    {field.label}
                    <input
                      type={field.type || "text"}
                      value={form[field.key] || ""}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          [field.key]: event.target.value,
                        }))
                      }
                      maxLength={field.type === "date" ? undefined : 200}
                    />
                  </label>
                ))}
              </>
            )}
            <button
              className="primary-button"
              disabled={isSubmitting}
              type="submit"
            >
              {isSubmitting
                ? "Salvando..."
                : editingId
                  ? "Salvar alterações"
                  : "Cadastrar"}
            </button>
          </form>
        </section>

        {message && (
          <p className="financial-message" role="status" aria-live="polite">
            {message}
          </p>
        )}

        <section
          className="financial-panel"
          aria-labelledby="catalog-list-title"
        >
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Gerenciamento</p>
              <h2 id="catalog-list-title">{definition.title} cadastrados</h2>
            </div>
          </div>
          <div className="financial-table-wrap">
            <table className="financial-table">
              <thead>
                <tr>
                  <th>Nome</th>
                  {kind === "counterparties" && (
                    <>
                      <th>Documento</th>
                      <th>Tipo</th>
                      <th>Ativo</th>
                    </>
                  )}
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.id}>
                    <td>{record.name}</td>
                    {kind === "counterparties" && (
                      <>
                        <td>
                          {record.cpf || record.cnpj || record.document || "-"}
                        </td>
                        <td>{partyTypes[record.type]}</td>
                        <td>{record.active ? "Sim" : "Não"}</td>
                      </>
                    )}
                    <td>
                      <div className="table-actions">
                        <button
                          className="secondary-button"
                          type="button"
                          onClick={() => editRecord(record)}
                        >
                          Editar
                        </button>
                        {record.active && (
                          <button
                            className="danger-button"
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => deleteRecord(record)}
                          >
                            Excluir
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {records.length === 0 && (
              <p className="financial-empty">Nenhum cadastro encontrado.</p>
            )}
          </div>
        </section>
        <FinancialAuditLog refreshKey={auditRefreshKey} />
      </section>
    </main>
  );
}
