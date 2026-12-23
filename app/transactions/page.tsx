import { SiteHeader } from "@/components/SiteHeader";
import { TransactionsClient } from "@/components/TransactionsClient";
import { AppFooter, PageTitle } from "@/components/ui";
import { getCleanverseConfig } from "@/lib/cleanverse/config";
import { monadConfig } from "@/lib/web3/monad";

export const dynamic = "force-dynamic";

export default function TransactionsPage() {
  const { mode } = getCleanverseConfig();

  return (
    <div className="flex min-h-full flex-col bg-surface-2">
      <SiteHeader active="transactions" mode={mode} />
      <main id="main" className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <PageTitle
          title="Transactions"
          lead="Every payment attempt, settled or stopped. Settled payments link to their receipt and Monad transaction."
        />
        <div className="mt-8">
          <TransactionsClient />
        </div>
      </main>
      <AppFooter network={monadConfig().name} />
    </div>
  );
}
