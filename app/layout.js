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

.account-admin-link {
  margin: 22px 0 0;
  font-family: Arial, sans-serif;
  text-align: left;
}

.account-admin-link + .account-admin-link {
  margin-top: 10px;
}

.admin-main {
  display: block;
  overflow: auto;
  padding: 28px 22px 56px;
}

.admin-shell {
  width: min(100%, 1120px);
  margin: 0 auto;
  font-family: Arial, sans-serif;
}

.admin-header {
  display: flex;
  min-height: 54px;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 0 0 18px;
  border-bottom: 1px solid rgba(24, 49, 45, 0.16);
}

.admin-brand {
  color: #18312d;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 1.4rem;
  text-decoration: none;
}

.admin-header nav {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
}

.admin-header nav a {
  color: #18312d;
  font-size: 0.92rem;
  text-underline-offset: 4px;
}

.admin-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 24px;
  margin: 38px 0 24px;
}

.admin-heading h1 {
  margin-bottom: 10px;
  font-size: 2.5rem;
}

.admin-description {
  margin: 0;
  color: rgba(24, 49, 45, 0.75);
  line-height: 1.5;
}

.admin-search,
.profile-form > label {
  display: grid;
  gap: 8px;
  font-size: 0.88rem;
  font-weight: 700;
}

.admin-search input,
.profile-form > label input,
.admin-table select {
  min-height: 42px;
  padding: 9px 11px;
  border: 1px solid rgba(24, 49, 45, 0.28);
  border-radius: 7px;
  background: #fff;
  color: #18312d;
  font: 400 0.95rem Arial, sans-serif;
}

.admin-search input:focus-visible,
.profile-form input:focus-visible,
.admin-table select:focus-visible,
.admin-main button:focus-visible {
  outline: 2px solid #a4472e;
  outline-offset: 2px;
}

.admin-message {
  margin: 18px 0;
  color: #a4472e;
  font-size: 0.92rem;
  line-height: 1.5;
}

.admin-table-wrap {
  overflow-x: auto;
  border: 1px solid rgba(24, 49, 45, 0.16);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.84);
}

.admin-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
}

.admin-table th,
.admin-table td {
  padding: 14px 16px;
  border-bottom: 1px solid rgba(24, 49, 45, 0.12);
  white-space: nowrap;
}

.admin-table th {
  color: rgba(24, 49, 45, 0.72);
  font-size: 0.78rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.admin-table tbody tr:last-child td {
  border-bottom: 0;
}

.admin-table select {
  width: 100%;
  min-width: 150px;
}

.admin-badge {
  display: inline-flex;
  align-items: center;
  padding: 5px 9px;
  border-radius: 999px;
  background: rgba(24, 49, 45, 0.1);
  color: #18312d;
  font-size: 0.76rem;
  font-weight: 700;
}

.admin-badge-muted {
  background: rgba(164, 71, 46, 0.1);
  color: #a4472e;
}

.admin-main button {
  min-height: 40px;
  padding: 9px 13px;
  border: 0;
  border-radius: 7px;
  background: #18312d;
  color: #fff;
  cursor: pointer;
  font: 700 0.88rem Arial, sans-serif;
}

.admin-main button:disabled {
  cursor: wait;
  opacity: 0.65;
}

.admin-main .admin-danger-button {
  border: 1px solid rgba(164, 71, 46, 0.4);
  background: transparent;
  color: #a4472e;
}

.admin-empty {
  padding: 0 16px 16px;
  color: rgba(24, 49, 45, 0.75);
}

.admin-panel {
  padding: 22px;
  border: 1px solid rgba(24, 49, 45, 0.16);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.84);
}

.admin-panel h2 {
  margin: 0;
  font-size: 1.2rem;
}

.profile-form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
  margin-top: 20px;
}

.profile-form fieldset {
  display: flex;
  flex-wrap: wrap;
  grid-column: 1 / -1;
  gap: 12px 22px;
  padding: 12px 14px 14px;
  border: 1px solid rgba(24, 49, 45, 0.2);
  border-radius: 8px;
}

.profile-form legend {
  padding: 0 5px;
  font-size: 0.86rem;
  font-weight: 700;
}

.profile-form .permission-option {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.9rem;
}

.permission-option input {
  width: 17px;
  height: 17px;
  accent-color: #18312d;
}

.profile-form > button,
.profile-actions {
  grid-column: 1 / -1;
  justify-self: start;
}

.profile-list {
  display: grid;
  gap: 16px;
  margin-top: 24px;
}

.profile-card-heading {
  display: flex;
  align-items: start;
  justify-content: space-between;
  gap: 16px;
}

.profile-card-heading p {
  margin: 7px 0 0;
  color: rgba(24, 49, 45, 0.72);
  font-size: 0.88rem;
}

.profile-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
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

  .admin-main {
    padding: 18px 14px 38px;
  }

  .admin-header {
    align-items: start;
  }

  .admin-header nav {
    justify-content: end;
    gap: 10px 14px;
  }

  .admin-header nav a {
    font-size: 0.82rem;
  }

  .admin-heading {
    align-items: stretch;
    flex-direction: column;
    margin-top: 28px;
  }

  .admin-heading h1 {
    font-size: 2rem;
  }

  .profile-form {
    grid-template-columns: 1fr;
  }

  .profile-form fieldset,
  .profile-form > button,
  .profile-actions {
    grid-column: 1;
  }

  .admin-panel {
    padding: 18px;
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
