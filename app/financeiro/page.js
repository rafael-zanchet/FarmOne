import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { authorizePermissionToken } from "../../lib/admin.js";
import { SESSION_COOKIE_NAME } from "../../lib/auth.js";
import FinancialDashboard from "../../components/financial-dashboard.js";
import SiteNavigation from "../../components/site-navigation.js";

export default async function FinanceiroPage() {
  const cookieStore = await cookies();
  const access = await authorizePermissionToken(
    cookieStore.get(SESSION_COOKIE_NAME)?.value,
    ["finance.manage"],
  );

  if (access.response) {
    if (access.response.status === 401) {
      redirect("/entrar");
    }
    if (access.response.status === 403) {
      redirect("/conta");
    }
    throw new Error("Não foi possível verificar o acesso financeiro.");
  }

  return (
    <>
      <SiteNavigation />
      <FinancialDashboard />
    </>
  );
}
