"use client";

import { useEffect, useState } from "react";

const actions = {
  create: "Cadastrou",
  update: "Editou",
  delete: "Excluiu",
};

const entities = {
  transactions: "lançamento",
  counterparties: "cliente/fornecedor",
  categories: "categoria",
  paymentMethods: "forma de pagamento",
  costCenters: "centro de custo",
  bankAccounts: "conta bancária",
};

export default function FinancialAuditLog({ refreshKey = 0 }) {
  const [changes, setChanges] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadChanges() {
      try {
        const response = await fetch("/api/v1/financial-audit");
        const result = await response.json();
        if (!response.ok) {
          throw new Error(
            result.error || "Não foi possível carregar o histórico.",
          );
        }
        setChanges(result.changes);
        setError("");
      } catch (loadError) {
        setError(loadError.message);
      }
    }

    loadChanges();
  }, [refreshKey]);

  return (
    <section
      className="financial-panel"
      aria-labelledby="financial-audit-title"
    >
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Rastreabilidade</p>
          <h2 id="financial-audit-title">Histórico de alterações</h2>
        </div>
      </div>
      {error && (
        <p className="financial-message" role="status">
          {error}
        </p>
      )}
      {!error && changes.length === 0 && (
        <p className="financial-empty">Nenhuma alteração registrada.</p>
      )}
      {changes.length > 0 && (
        <div className="financial-table-wrap">
          <table className="financial-table">
            <thead>
              <tr>
                <th>Data e hora</th>
                <th>Usuário</th>
                <th>Ação</th>
                <th>Cadastro</th>
              </tr>
            </thead>
            <tbody>
              {changes.map((change) => (
                <tr key={change.id}>
                  <td>{new Date(change.changed_at).toLocaleString("pt-BR")}</td>
                  <td>{change.user_email}</td>
                  <td>{actions[change.action]}</td>
                  <td>
                    {entities[change.entity_type] || change.entity_type} #
                    {change.entity_id}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
