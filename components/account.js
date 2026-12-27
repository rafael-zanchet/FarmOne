"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function Account() {
  const [user, setUser] = useState(null);
  const [message, setMessage] = useState("Carregando sua conta...");

  useEffect(() => {
    async function loadAccount() {
      try {
        const response = await fetch("/api/v1/users/me");
        if (!response.ok) {
          window.location.assign("/entrar");
          return;
        }

        const result = await response.json();
        setUser(result.user);
        setMessage("");
      } catch {
        setMessage("Não foi possível carregar sua conta.");
      }
    }

    loadAccount();
  }, []);

  async function handleLogout() {
    try {
      const response = await fetch("/api/v1/sessions", { method: "DELETE" });
      if (response.ok) {
        window.location.assign("/entrar");
        return;
      }
    } catch {
      setMessage("Não foi possível conectar ao servidor. Tente novamente.");
      return;
    }

    setMessage("Não foi possível sair da conta. Tente novamente.");
  }

  return (
    <section className="auth-card" aria-labelledby="account-title">
      <p className="eyebrow">FarmOne</p>
      <h1 id="account-title">Sua conta</h1>
      {user && <p className="message">{user.email}</p>}
      {message && (
        <p className="form-message" role="status" aria-live="polite">
          {message}
        </p>
      )}
      {user && (
        <>
          {(user.isAdministrator ||
            user.permissions.includes("finance.manage")) && (
            <p className="account-admin-link">
              <Link className="text-link" href="/">
                Controle financeiro
              </Link>
            </p>
          )}
          {(user.isAdministrator ||
            user.permissions.includes("users.manage")) && (
            <p className="account-admin-link">
              <Link className="text-link" href="/admin/usuarios">
                Administrar usuários
              </Link>
            </p>
          )}
          {(user.isAdministrator ||
            user.permissions.includes("profiles.manage")) && (
            <p className="account-admin-link">
              <Link className="text-link" href="/admin/perfis">
                Administrar perfis
              </Link>
            </p>
          )}
          <button
            className="logout-button"
            onClick={handleLogout}
            type="button"
          >
            Sair da conta
          </button>
        </>
      )}
    </section>
  );
}
