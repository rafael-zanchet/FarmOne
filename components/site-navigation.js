"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function SiteNavigation() {
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadUser() {
      try {
        const response = await fetch("/api/v1/users/me");
        if (response.status === 401) {
          return;
        }

        const result = await response.json();
        if (!response.ok) {
          throw new Error(
            result.error || "Não foi possível carregar a sessão.",
          );
        }
        setUser(result.user);
      } catch (loadError) {
        setError(loadError.message || "Não foi possível carregar a sessão.");
      }
    }

    loadUser();
  }, []);

  const isAdministrator = user?.isAdministrator;
  const permissions = user?.permissions ?? [];

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link className="site-brand" href="/">
          FarmOne
        </Link>
        {!user && (
          <Link className="site-login-button" href="/entrar">
            Entrar
          </Link>
        )}
        {user && (
          <nav className="site-nav-links" aria-label="Menu principal">
            {(isAdministrator || permissions.includes("finance.manage")) && (
              <details className="site-finance-menu">
                <summary>Financeiro</summary>
                <div className="site-finance-menu-items">
                  <Link href="/financeiro/despesas">
                    Lançamento de despesas
                  </Link>
                  <Link href="/financeiro/receitas">
                    Lançamento de receitas
                  </Link>
                  <Link href="/financeiro/clientes-fornecedores">
                    Clientes/Fornecedores
                  </Link>
                  <Link href="/financeiro/importar-clientes-fornecedores">
                    Importar clientes/fornecedores (CSV)
                  </Link>
                  <Link href="/financeiro/importar-despesas">
                    Importar despesas (CSV)
                  </Link>
                  <Link href="/financeiro/categorias">Categorias</Link>
                  <Link href="/financeiro/formas-de-pagamento">
                    Formas de pagamento
                  </Link>
                  <Link href="/financeiro/centro-de-custo">
                    Centro de custo
                  </Link>
                  <Link href="/financeiro/contas-bancarias">
                    Contas bancárias
                  </Link>
                </div>
              </details>
            )}
            {(isAdministrator || permissions.includes("users.manage")) && (
              <Link href="/admin/usuarios">Usuários</Link>
            )}
            {(isAdministrator || permissions.includes("profiles.manage")) && (
              <Link href="/admin/perfis">Perfis</Link>
            )}
            <Link href="/conta">Minha conta</Link>
          </nav>
        )}
        {error && (
          <span className="site-nav-error" role="status">
            {error}
          </span>
        )}
      </div>
    </header>
  );
}
