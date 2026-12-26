import nodemailer from "nodemailer";

function getEmailConfiguration() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT);
  const from = process.env.SMTP_FROM;
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;

  if (!host || !Number.isInteger(port) || port < 1 || port > 65535 || !from) {
    throw new Error(
      "SMTP_HOST, SMTP_PORT and SMTP_FROM must be configured to send email.",
    );
  }

  if (Boolean(user) !== Boolean(password)) {
    throw new Error("SMTP_USER and SMTP_PASSWORD must be set together.");
  }

  return {
    host,
    port,
    secure:
      process.env.SMTP_SECURE === undefined
        ? port === 465
        : process.env.SMTP_SECURE === "true",
    from,
    auth: user ? { user, pass: password } : undefined,
  };
}

function getConfirmationUrl(token) {
  const configuredAppUrl = process.env.APP_URL;
  if (!configuredAppUrl) {
    throw new Error("APP_URL must be configured to create email links.");
  }

  const appUrl = new URL(configuredAppUrl);
  if (!["http:", "https:"].includes(appUrl.protocol)) {
    throw new Error("APP_URL must use HTTP or HTTPS.");
  }

  const confirmationUrl = new URL("/confirmar-email", appUrl);
  confirmationUrl.searchParams.set("token", token);
  return confirmationUrl.toString();
}

export async function sendVerificationEmail(email, token) {
  const configuration = getEmailConfiguration();
  const transporter = nodemailer.createTransport({
    host: configuration.host,
    port: configuration.port,
    secure: configuration.secure,
    auth: configuration.auth,
  });
  const confirmationUrl = getConfirmationUrl(token);

  await transporter.sendMail({
    from: configuration.from,
    to: email,
    subject: "Confirme seu email - FarmZero",
    text: `Confirme seu email para acessar o FarmZero: ${confirmationUrl}`,
    html: `<p>Confirme seu email para acessar o FarmZero.</p><p><a href="${confirmationUrl}">Confirmar email</a></p><p>O link expira em 24 horas.</p>`,
  });
}
