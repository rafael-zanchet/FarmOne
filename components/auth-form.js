"use client";

import { useState } from "react";
import Link from "next/link";

export default function AuthForm({ mode }) {
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isRegistration = mode === "register";

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setIsSubmitting(true);
    setMessage("");

    try {
      const formData = new FormData(form);
      const response = await fetch(
        isRegistration ? "/api/v1/users" : "/api/v1/sessions",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: formData.get("email"),
            password: formData.get("password"),
          }),
        },
      );
      const result = await response.json();

      if (!response.ok) {
        setMessage(result.error || "Não foi possível concluir a solicitação.");
        return;
      }

      if (isRegistration) {
        setMessage(result.message);
        form.reset();
        return;
      }

      window.location.assign("/conta");
    } catch {
      setMessage("Não foi possível conectar ao servidor. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="auth-card" aria-labelledby="auth-title">
      <p className="eyebrow">FarmZero</p>
      <h1 id="auth-title">{isRegistration ? "Criar conta" : "Entrar"}</h1>
      <p className="message">
        {isRegistration
          ? "Cadastre seu email e senha. Enviaremos um link para confirmar seu email."
          : "Entre com seu email confirmado para acessar sua conta."}
      </p>
      <form className="auth-form" onSubmit={handleSubmit}>
        <label htmlFor="email">Email</label>
        <input
          autoComplete="email"
          id="email"
          maxLength={254}
          name="email"
          required
          type="email"
        />
        <label htmlFor="password">Senha</label>
        <input
          autoComplete={isRegistration ? "new-password" : "current-password"}
          id="password"
          maxLength={128}
          minLength={isRegistration ? 12 : undefined}
          name="password"
          required
          type="password"
        />
        {isRegistration && (
          <span className="field-hint">Use de 12 a 128 caracteres.</span>
        )}
        <button disabled={isSubmitting} type="submit">
          {isSubmitting
            ? "Aguarde..."
            : isRegistration
              ? "Criar conta"
              : "Entrar"}
        </button>
      </form>
      <p className="form-message" role="status" aria-live="polite">
        {message}
      </p>
      {isRegistration ? (
        <p className="auth-switch">
          Já tem uma conta? <Link href="/entrar">Entrar</Link>
        </p>
      ) : (
        <>
          <form
            className="resend-form"
            onSubmit={async (event) => {
              event.preventDefault();
              const form = event.currentTarget;
              setIsSubmitting(true);
              setMessage("");
              try {
                const email = new FormData(form).get("email");
                const response = await fetch("/api/v1/users/confirmation", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ email }),
                });
                const result = await response.json();
                setMessage(result.message || result.error);
              } catch {
                setMessage(
                  "Não foi possível conectar ao servidor. Tente novamente.",
                );
              } finally {
                setIsSubmitting(false);
              }
            }}
          >
            <label htmlFor="resend-email">
              Não recebeu o email de confirmação?
            </label>
            <input
              autoComplete="email"
              id="resend-email"
              maxLength={254}
              name="email"
              required
              type="email"
            />
            <button disabled={isSubmitting} type="submit">
              Reenviar confirmação
            </button>
          </form>
          <p className="auth-switch">
            Ainda não tem conta? <Link href="/cadastro">Cadastre-se</Link>
          </p>
        </>
      )}
      <Link className="back-link" href="/">
        Voltar à página inicial
      </Link>
    </section>
  );
}
