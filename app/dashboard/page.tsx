import { SiteHeader } from "@/components/SiteHeader";
import { InvoicePanel } from "@/components/dashboard/InvoicePanel";
import { LedgerStats } from "@/components/dashboard/LedgerStats";
import { SettlementCenter } from "@/components/dashboard/SettlementCenter";
import { MerchantSettings } from "@/components/dashboard/MerchantSettings";
import { AppFooter, PageTitle } from "@/components/ui";
import { getCleanverseConfig } from "@/lib/cleanverse/config";
import { MERCHANT } from "@/lib/demo";
import { listInvoices } from "@/lib/invoices";
import { monadConfig } from "@/lib/web3/monad";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { mode } = getCleanverseConfig();
  const invoices = await listInvoices();

  return (
    <div className="flex min-h-full flex-col bg-surface-2">
      <SiteHeader active="dashboard" mode={mode} />

      <main id="main" className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <PageTitle title={MERCHANT.name} lead="Create invoices, share their payment links and see what has settled." />

        <div className="mt-8 space-y-6">
          <LedgerStats />
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:items-start">
            <InvoicePanel initial={invoices} />
            <div className="space-y-6">
              <SettlementCenter />
              <MerchantSettings />
            </div>
          </div>
        </div>
      </main>

      <AppFooter network={monadConfig().name} />
    </div>
  );
}
