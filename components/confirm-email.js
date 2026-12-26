"use client";

import { useState } from "react";
import Link from "next/link";

export default function ConfirmEmail({ token }) {
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/v1/users/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const result = await response.json();
      setMessage(result.message || result.error);
      setIsConfirmed(response.ok);
    } catch {
      setMessage("Não foi possível conectar ao servidor. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="auth-card" aria-labelledby="confirm-title">
      <p className="eyebrow">FarmZero</p>
      <h1 id="confirm-title">Confirmação de email</h1>
      <p className="message">
        {token
          ? "Confirme que este email pertence a você para ativar sua conta."
          : "O link não contém um token válido. Solicite um novo email de confirmação."}
      </p>
      {token && (
        <form className="auth-form" onSubmit={handleSubmit}>
          <button disabled={isSubmitting} type="submit">
            {isSubmitting ? "Confirmando..." : "Confirmar email"}
          </button>
        </form>
      )}
      <p className="form-message" role="status" aria-live="polite">
        {message}
      </p>
      {isConfirmed && (
        <Link className="button-link" href="/entrar">
          Ir para entrar
        </Link>
      )}
      {!token && (
        <Link className="button-link" href="/entrar">
          Voltar para entrar
        </Link>
      )}
    </section>
  );
}
