"use client";

import { useEffect, useState } from "react";

export default function Account() {
  const [email, setEmail] = useState("");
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
        setEmail(result.user.email);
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
      <p className="eyebrow">FarmZero</p>
      <h1 id="account-title">Sua conta</h1>
      {email && <p className="message">{email}</p>}
      {message && (
        <p className="form-message" role="status" aria-live="polite">
          {message}
        </p>
      )}
      {email && (
        <button className="logout-button" onClick={handleLogout} type="button">
          Sair da conta
        </button>
      )}
    </section>
  );
}
