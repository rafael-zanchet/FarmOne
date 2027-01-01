import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { authorizePermissionToken } from "../../../lib/admin.js";
import { SESSION_COOKIE_NAME } from "../../../lib/auth.js";
import FinancialCatalog from "../../../components/financial-catalog.js";
import FinancialCounterpartyImport from "../../../components/financial-counterparty-import.js";
import FinancialExpenseImport from "../../../components/financial-expense-import.js";
import FinancialDashboard from "../../../components/financial-dashboard.js";
import SiteNavigation from "../../../components/site-navigation.js";

const screens = {
  despesas: { transactionType: "expense" },
  receitas: { transactionType: "income" },
  "clientes-fornecedores": { catalog: "counterparties" },
  categorias: { catalog: "categories" },
  "formas-de-pagamento": { catalog: "paymentMethods" },
  "centro-de-custo": { catalog: "costCenters" },
  "contas-bancarias": { catalog: "bankAccounts" },
  "importar-despesas": { expenseImport: true },
  "importar-clientes-fornecedores": { importCsv: true },
};

export default async function FinanceiroScreenPage({ params }) {
  const { screen } = await params;
  const configuration = screens[screen];
  if (!configuration) notFound();

  const cookieStore = await cookies();
  const access = await authorizePermissionToken(
    cookieStore.get(SESSION_COOKIE_NAME)?.value,
    ["finance.manage"],
  );

  if (access.response) {
    if (access.response.status === 401) redirect("/entrar");
    if (access.response.status === 403) redirect("/conta");
    throw new Error("Não foi possível verificar o acesso financeiro.");
  }

  return (
    <>
      <SiteNavigation />
      {configuration.catalog ? (
        <FinancialCatalog kind={configuration.catalog} />
      ) : configuration.expenseImport ? (
        <FinancialExpenseImport />
      ) : configuration.importCsv ? (
        <FinancialCounterpartyImport />
      ) : (
        <FinancialDashboard transactionType={configuration.transactionType} />
      )}
    </>
  );
}
