const globalStyles = `
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  background: #f3f5ef;
  color: #18312d;
  font-family: Georgia, "Times New Roman", serif;
}

main {
  position: relative;
  isolation: isolate;
  display: grid;
  min-height: 100vh;
  min-height: 100svh;
  place-items: center;
  overflow: hidden;
  padding: 32px 22px;
}

main::before {
  position: absolute;
  z-index: -1;
  background-image: linear-gradient(rgba(24, 49, 45, 0.035) 1px, transparent 1px),
    linear-gradient(90deg, rgba(24, 49, 45, 0.035) 1px, transparent 1px);
  background-size: 40px 40px;
  content: "";
  inset: 0;
  mask-image: radial-gradient(ellipse at center, #000 0%, transparent 75%);
}

.construction {
  position: relative;
  z-index: 1;
  width: min(100%, 780px);
  text-align: center;
}

.eyebrow {
  margin: 0 0 14px;
  color: #a4472e;
  font-family: Arial, sans-serif;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
}

h1 {
  margin: 0 0 24px;
  font-size: 3rem;
  font-weight: 400;
  line-height: 1.1;
}

.message {
  max-width: 650px;
  margin: 0 auto;
  font-size: 1.2rem;
  line-height: 1.65;
}

.status {
  display: inline-block;
  margin: 38px 0 0;
  padding: 10px 18px;
  border: 1px solid rgba(164, 71, 46, 0.55);
  border-radius: 999px;
  color: #a4472e;
  font-family: Arial, sans-serif;
  font-size: 0.95rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.home-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 22px;
  margin-top: 34px;
  font-family: Arial, sans-serif;
}

.auth-card {
  width: min(100%, 460px);
  padding: 34px;
  border: 1px solid rgba(24, 49, 45, 0.16);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.78);
  box-shadow: 0 16px 48px rgba(24, 49, 45, 0.08);
}

.auth-card h1 {
  margin-bottom: 14px;
  font-size: 2.4rem;
}

.auth-card .message {
  font-size: 1rem;
}

.auth-form,
.resend-form {
  display: grid;
  gap: 10px;
  margin-top: 26px;
  font-family: Arial, sans-serif;
  text-align: left;
}

.auth-form label,
.resend-form label {
  margin-top: 8px;
  font-size: 0.9rem;
  font-weight: 700;
}

.auth-form input,
.resend-form input {
  width: 100%;
  min-height: 46px;
  padding: 10px 12px;
  border: 1px solid rgba(24, 49, 45, 0.28);
  border-radius: 8px;
  background: #fff;
  color: #18312d;
  font: inherit;
}

.auth-form input:focus-visible,
.resend-form input:focus-visible,
.auth-card button:focus-visible,
.button-link:focus-visible,
.text-link:focus-visible,
.back-link:focus-visible,
.auth-switch a:focus-visible {
  outline: 2px solid #a4472e;
  outline-offset: 3px;
}

.field-hint {
  color: rgba(24, 49, 45, 0.75);
  font-size: 0.8rem;
}

.auth-card button,
.button-link {
  display: inline-flex;
  min-height: 46px;
  align-items: center;
  justify-content: center;
  padding: 10px 16px;
  border: 0;
  border-radius: 8px;
  background: #18312d;
  color: #fff;
  cursor: pointer;
  font: 700 0.95rem Arial, sans-serif;
  text-decoration: none;
}

.auth-card button:disabled {
  cursor: wait;
  opacity: 0.7;
}

.auth-card .resend-form button {
  border: 1px solid rgba(24, 49, 45, 0.25);
  background: transparent;
  color: #18312d;
}

.form-message {
  min-height: 1.5em;
  margin: 16px 0 0;
  color: #a4472e;
  font-family: Arial, sans-serif;
  font-size: 0.9rem;
  line-height: 1.5;
}

.auth-switch,
.back-link {
  display: block;
  margin: 18px 0 0;
  font-family: Arial, sans-serif;
  font-size: 0.9rem;
  text-align: center;
}

.auth-switch a,
.text-link,
.back-link {
  color: #18312d;
  text-underline-offset: 4px;
}

.logout-button {
  margin-top: 26px;
}

@media (max-width: 600px) {
  h1 {
    font-size: 2.25rem;
  }

  .message {
    font-size: 1.05rem;
  }

  .auth-card {
    padding: 26px 22px;
  }

  .auth-card h1 {
    font-size: 2rem;
  }
}
`;

export const metadata = {
  title: "Controle Agropecuário FarmZero",
  description: "Tudo que você precisa saber da sua fazenda.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <head>
        <style dangerouslySetInnerHTML={{ __html: globalStyles }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
