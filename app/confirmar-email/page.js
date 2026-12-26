import ConfirmEmail from "../../components/confirm-email.js";

export default async function EmailConfirmationPage({ searchParams }) {
  const { token } = await searchParams;

  return (
    <main>
      <ConfirmEmail token={typeof token === "string" ? token : ""} />
    </main>
  );
}
