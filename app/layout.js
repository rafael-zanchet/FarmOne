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

.admin-main {
  display: block;
  overflow: auto;
  padding: 96px 22px 56px;
}

.admin-shell {
  width: min(100%, 1120px);
  margin: 0 auto;
  font-family: Arial, sans-serif;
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

.permission-overview {
  margin-top: 24px;
}

.admin-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.admin-summary > div {
  display: grid;
  min-width: 96px;
  gap: 3px;
  padding: 9px 12px;
  border-radius: 8px;
  background: rgba(24, 49, 45, 0.06);
  text-align: center;
}

.admin-summary strong {
  font-size: 1.15rem;
}

.admin-summary span {
  color: rgba(24, 49, 45, 0.72);
  font-size: 0.72rem;
}

.permission-catalog {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 22px;
}

.permission-card {
  display: flex;
  align-items: start;
  gap: 12px;
  padding: 15px;
  border: 1px solid rgba(24, 49, 45, 0.12);
  border-radius: 9px;
  background: #f8f9f5;
}

.permission-card-icon {
  display: grid;
  width: 34px;
  height: 34px;
  flex: 0 0 34px;
  place-items: center;
  border-radius: 9px;
  background: rgba(24, 49, 45, 0.1);
  font-size: 0.86rem;
  font-weight: 700;
}

.permission-card h3 {
  margin: 1px 0 5px;
  font-size: 0.92rem;
}

.permission-card p {
  margin: 0;
  color: rgba(24, 49, 45, 0.72);
  font-size: 0.82rem;
  line-height: 1.45;
}

.profile-create-panel {
  margin-top: 20px;
}

.profile-section-heading,
.profile-list-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 20px;
}

.profile-section-heading .eyebrow {
  margin-bottom: 7px;
}

.profile-list-heading {
  margin-top: 32px;
}

.profile-list-heading h2 {
  margin: 0 0 7px;
  font-size: 1.35rem;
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

.profile-card-heading .profile-user-count {
  display: flex;
  align-items: baseline;
  gap: 4px;
}

.profile-user-count strong {
  color: #18312d;
}

.profile-permission-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 14px 0 0;
  padding: 0;
  list-style: none;
}

.profile-permission-list li {
  padding: 6px 9px;
  border: 1px solid rgba(24, 49, 45, 0.12);
  border-radius: 999px;
  background: rgba(24, 49, 45, 0.05);
  font-size: 0.8rem;
}

.profile-permission-list .permission-none {
  color: rgba(24, 49, 45, 0.72);
}

.permission-notice {
  margin: 14px 0 0;
  color: #8b3c28;
  font-size: 0.82rem;
  line-height: 1.45;
}

.profile-form fieldset .permission-option {
  flex: 1 1 245px;
  align-items: start;
  padding: 11px;
  border: 1px solid rgba(24, 49, 45, 0.12);
  border-radius: 8px;
  background: #f8f9f5;
}

.permission-option input {
  flex: 0 0 auto;
  margin-top: 2px;
}

.permission-option span {
  display: grid;
  gap: 4px;
}

.permission-option strong {
  font-size: 0.86rem;
}

.permission-option small {
  color: rgba(24, 49, 45, 0.72);
  font-size: 0.76rem;
  font-weight: 400;
  line-height: 1.4;
}

.profile-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.financial-main {
  display: block;
  overflow: auto;
  padding: 96px 22px 56px;
  background:
    radial-gradient(circle at 15% 15%, rgba(69, 125, 90, 0.12), transparent 24rem),
    #f2f5f0;
  font-family: Arial, sans-serif;
}

.financial-shell {
  width: min(100%, 1180px);
  margin: 0 auto;
}

.site-header {
  position: absolute;
  z-index: 5;
  top: 0;
  right: 0;
  left: 0;
  display: flex;
  justify-content: center;
  padding: 18px 22px;
  font-family: Arial, sans-serif;
}

.site-header-inner {
  display: flex;
  width: min(100%, 1180px);
  min-height: 44px;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.site-brand {
  color: #18312d;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 1.25rem;
  font-weight: 700;
  text-decoration: none;
}

.site-login-button {
  display: inline-flex;
  min-height: 42px;
  align-items: center;
  justify-content: center;
  padding: 9px 17px;
  border-radius: 8px;
  background: #18312d;
  color: #fff;
  font-size: 0.9rem;
  font-weight: 700;
  text-decoration: none;
}

.site-nav-links {
  display: flex;
  align-items: center;
  justify-content: end;
  gap: 22px;
}

.site-nav-links a {
  color: #18312d;
  font-size: 0.88rem;
  font-weight: 700;
  text-decoration: none;
  text-underline-offset: 4px;
}

.site-nav-links a:hover,
.site-nav-links a:focus-visible {
text-decoration: underline;
}

.site-finance-menu {
  position: relative;
}

.site-finance-menu summary {
  color: #18312d;
  cursor: pointer;
  font-size: 0.88rem;
  font-weight: 700;
  list-style: none;
}

.site-finance-menu summary::-webkit-details-marker {
  display: none;
}

.site-finance-menu summary::after {
  margin-left: 6px;
  content: "▾";
}

.site-finance-menu-items {
  position: absolute;
  z-index: 10;
  top: calc(100% + 10px);
  right: 0;
  display: grid;
  min-width: 230px;
  gap: 2px;
  padding: 7px;
  border: 1px solid rgba(24, 49, 45, 0.14);
  border-radius: 10px;
  background: #fff;
  box-shadow: 0 12px 28px rgba(24, 49, 45, 0.14);
}

.site-finance-menu-items a {
  padding: 9px 10px;
  border-radius: 6px;
}

.site-finance-menu-items a:hover,
.site-finance-menu-items a:focus-visible {
  background: #f2f5f0;
  text-decoration: none;
}

.site-nav-error {
  color: #a4472e;
  font-size: 0.8rem;
}

.landing-content {
  position: relative;
  z-index: 1;
  width: min(100%, 780px);
  text-align: center;
}

.landing-content h1 {
  margin: 0;
  font-size: clamp(2.3rem, 6vw, 4rem);
  font-weight: 400;
  line-height: 1.12;
}

.financial-header,
.panel-heading,
.transaction-filters,
.table-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.financial-header {
  margin-bottom: 22px;
}

.financial-header h1 {
  margin: 0;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 2.5rem;
}

.financial-header .eyebrow,
.financial-panel .eyebrow {
  margin: 0 0 6px;
  color: #377153;
}

.financial-period {
  padding: 8px 12px;
  border: 1px solid rgba(24, 49, 45, 0.14);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.8);
  font-size: 0.82rem;
  font-weight: 700;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 18px;
}

.summary-card {
  display: grid;
  gap: 8px;
  min-height: 118px;
  align-content: center;
  padding: 20px 22px;
  border: 1px solid rgba(24, 49, 45, 0.12);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 10px 30px rgba(24, 49, 45, 0.06);
}

.summary-card span {
  color: rgba(24, 49, 45, 0.68);
  font-size: 0.88rem;
  font-weight: 700;
}

.summary-card strong {
  font-family: Georgia, "Times New Roman", serif;
  font-size: 1.65rem;
}

.summary-income strong {
  color: #287a4d;
}

.summary-expense strong {
  color: #b64b35;
}

.summary-balance {
  background: #18312d;
  color: #fff;
}

.summary-balance span {
  color: rgba(255, 255, 255, 0.72);
}

.financial-panel {
  margin-bottom: 18px;
  padding: 22px;
  border: 1px solid rgba(24, 49, 45, 0.12);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 10px 30px rgba(24, 49, 45, 0.05);
}

.panel-heading {
  margin-bottom: 18px;
}

.panel-heading h2 {
  margin: 0;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 1.35rem;
}

.transaction-form {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.transaction-form label,
.transaction-filters label {
  display: grid;
  gap: 7px;
  font-size: 0.82rem;
  font-weight: 700;
}

.transaction-form input,
.transaction-form select,
.transaction-filters input,
.transaction-filters select {
  width: 100%;
  min-height: 44px;
  padding: 9px 11px;
  border: 1px solid rgba(24, 49, 45, 0.24);
  border-radius: 8px;
  background: #fff;
  color: #18312d;
  font: 400 0.92rem Arial, sans-serif;
}

.transaction-form input:focus-visible,
.transaction-form select:focus-visible,
.transaction-filters input:focus-visible,
.transaction-filters select:focus-visible,
.financial-main button:focus-visible {
  outline: 2px solid #377153;
  outline-offset: 2px;
}

.primary-button,
.secondary-button,
.danger-button {
  min-height: 42px;
  padding: 9px 13px;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
  font: 700 0.86rem Arial, sans-serif;
}

.primary-button {
  background: #18312d;
  color: #fff;
}

.secondary-button {
  border: 1px solid rgba(24, 49, 45, 0.22);
  background: #fff;
  color: #18312d;
}

.danger-button {
  border: 1px solid rgba(182, 75, 53, 0.28);
  background: #fff8f6;
  color: #a23d2b;
}

.transaction-form .primary-button {
  align-self: end;
}

.nfe-dropzone {
  overflow: hidden;
  border: 1px dashed rgba(24, 49, 45, 0.42);
  border-radius: 12px;
  background: #f7f9f5;
  text-align: center;
}

.nfe-file-input {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}

.nfe-dropzone label {
  display: grid;
  min-height: 150px;
  align-content: center;
  justify-items: center;
  gap: 7px;
  padding: 18px;
  cursor: pointer;
}

.nfe-dropzone label strong {
  color: #18312d;
  font-size: 1rem;
}

.nfe-dropzone label span,
.nfe-dropzone label small {
  color: rgba(24, 49, 45, 0.68);
}

.nfe-dropzone:focus-within,
.nfe-dropzone:hover {
  border-color: #377153;
  background: #f1f6f1;
}

.nfe-file-name {
  margin: 12px 0 0;
  color: rgba(24, 49, 45, 0.72);
  font-size: 0.86rem;
}

.nfe-preview {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin-top: 14px;
}

.nfe-preview div {
  display: grid;
  gap: 5px;
  min-width: 0;
  padding: 12px;
  border: 1px solid rgba(24, 49, 45, 0.1);
  border-radius: 9px;
  background: #fff;
}

.nfe-preview span {
  color: rgba(24, 49, 45, 0.62);
  font-size: 0.76rem;
  font-weight: 700;
}

.nfe-preview strong {
  overflow: hidden;
  font-size: 0.88rem;
  text-overflow: ellipsis;
}

.financial-main button:disabled {
  cursor: wait;
  opacity: 0.65;
}

.financial-message {
  min-height: 22px;
  margin: 0 0 12px;
  color: #377153;
  font-size: 0.88rem;
  font-weight: 700;
}

.transaction-filters {
  display: grid;
  grid-template-columns: 1fr 1.4fr 1fr 1fr auto auto;
  align-items: end;
  margin-bottom: 16px;
}

.financial-table-wrap {
  overflow-x: auto;
  border: 1px solid rgba(24, 49, 45, 0.12);
  border-radius: 10px;
}

.financial-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  white-space: nowrap;
}

.financial-table th,
.financial-table td {
  padding: 13px 14px;
  border-bottom: 1px solid rgba(24, 49, 45, 0.1);
}

.financial-table th {
  color: rgba(24, 49, 45, 0.68);
  font-size: 0.72rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.financial-table tbody tr:last-child td {
  border-bottom: 0;
}

.financial-table td.income {
  color: #287a4d;
  font-weight: 700;
}

.financial-table td.expense {
  color: #b64b35;
  font-weight: 700;
}

.type-badge {
  display: inline-flex;
  padding: 5px 8px;
  border-radius: 999px;
  font-size: 0.76rem;
  font-weight: 700;
}

.type-badge.income {
  background: #e8f4ed;
  color: #287a4d;
}

.type-badge.expense {
  background: #faece8;
  color: #a23d2b;
}

.status-badge {
  display: inline-flex;
  padding: 5px 8px;
  border-radius: 999px;
  font-size: 0.76rem;
  font-weight: 700;
}

.status-badge.open {
  background: #fff3d6;
  color: #815a00;
}

.status-badge.confirmed {
  background: #e8f4ed;
  color: #287a4d;
}

.table-actions {
  justify-content: flex-start;
  gap: 7px;
}

.table-actions button {
  min-height: 36px;
  padding: 7px 9px;
  font-size: 0.78rem;
}

.financial-empty {
  margin: 0;
  padding: 18px;
  color: rgba(24, 49, 45, 0.68);
  text-align: center;
}

.csv-import-description {
  margin: 0 0 16px;
  color: rgba(24, 49, 45, 0.72);
  font-size: 0.9rem;
  line-height: 1.55;
}

.csv-import-fields {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.csv-import-fields span {
  padding: 6px 9px;
  border: 1px solid rgba(24, 49, 45, 0.12);
  border-radius: 999px;
  background: #f7f9f5;
  font-size: 0.78rem;
}

.csv-import-form {
  display: flex;
  align-items: end;
  gap: 14px;
}

.csv-import-form label {
  display: grid;
  flex: 1;
  gap: 8px;
  font-size: 0.84rem;
  font-weight: 700;
}

.csv-import-form input {
  width: 100%;
  min-height: 44px;
  padding: 9px 11px;
  border: 1px solid rgba(24, 49, 45, 0.24);
  border-radius: 8px;
  background: #fff;
  color: #18312d;
  font: 400 0.92rem Arial, sans-serif;
}

.csv-import-summary {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.csv-import-summary div {
  display: grid;
  gap: 5px;
  padding: 15px;
  border-radius: 9px;
  background: #f7f9f5;
}

.csv-import-summary strong {
  font-size: 1.4rem;
}

.csv-import-summary span {
  color: rgba(24, 49, 45, 0.7);
  font-size: 0.8rem;
}

.csv-import-issues {
  display: grid;
  gap: 8px;
  margin: 16px 0 0;
  padding-left: 22px;
  color: #8b3c28;
  font-size: 0.86rem;
  line-height: 1.45;
}

.csv-file-name {
  margin: 12px 0 0;
  color: rgba(24, 49, 45, 0.72);
  font-size: 0.85rem;
}

@media (max-width: 600px) {
  .site-header {
    padding: 14px;
  }

  .site-header-inner {
    align-items: start;
    flex-wrap: wrap;
  }

  .site-nav-links {
    flex: 1 1 100%;
    justify-content: space-between;
    gap: 10px;
  }

  .site-nav-links a {
    font-size: 0.78rem;
  }

  .financial-main {
    padding: 120px 12px 38px;
  }

  .landing-main {
    padding-right: 16px;
    padding-left: 16px;
  }

  .financial-header {
    align-items: start;
  }

  .financial-header h1 {
    font-size: 2rem;
  }

  .summary-grid,
  .transaction-form {
    grid-template-columns: 1fr;
  }

  .summary-card {
    min-height: 96px;
  }

  .financial-panel {
    padding: 16px;
  }

  .transaction-filters {
    grid-template-columns: 1fr 1fr;
  }

  .nfe-preview {
    grid-template-columns: 1fr 1fr;
  }

  .transaction-filters button {
    width: 100%;
  }

  .csv-import-form {
    align-items: stretch;
    flex-direction: column;
  }

  .csv-import-summary {
    grid-template-columns: 1fr 1fr;
  }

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
    padding: 120px 14px 38px;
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

  .permission-catalog {
    grid-template-columns: 1fr;
  }

  .profile-section-heading,
  .profile-list-heading {
    align-items: start;
    flex-direction: column;
  }

  .profile-card-heading {
    align-items: start;
    flex-direction: column;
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
  title: "Controle Agropecuario FarmOne",
  description: "Gestão financeira e agropecuária da fazenda.",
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
