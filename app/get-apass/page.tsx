import { SiteHeader } from "@/components/SiteHeader";
import { GetApassForm } from "@/components/apass/GetApassForm";
import { PaymentReadinessCard } from "@/components/PaymentReadinessCard";
import { TestnetFundingSection } from "@/components/TestnetFundingSection";
import { AppFooter, PageTitle } from "@/components/ui";
import { getCleanverseConfig } from "@/lib/cleanverse/config";
import { monadConfig } from "@/lib/web3/monad";

export const dynamic = "force-dynamic";

const STEPS = [
  "Connect your wallet, or paste a Monad wallet address.",
  "Enter your name and ID details. They go to Cleanverse, which checks them.",
  "Cleanverse issues the A-Pass to that wallet on Monad.",
  "Claim test aUSDC if you want to try a payment.",
];

export default function GetApassPage() {
  const { mode } = getCleanverseConfig();
  const network = monadConfig().name;

  return (
    <div className="flex min-h-full flex-col bg-surface-2">
      <SiteHeader active="apass" mode={mode} />

      <main id="main" className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <PageTitle
          title="Get an A-Pass"
          lead="An A-Pass is a verified identity linked to your wallet. You need one to pay through VeriGate, and so does the merchant you pay."
        />

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start">
          <div className="space-y-6">
            <GetApassForm mode={mode} />
            <TestnetFundingSection />
          </div>

          <aside className="space-y-6">
            <PaymentReadinessCard />
            <div className="rounded-[10px] border border-line bg-surface p-5">
              <h2 className="text-[15px] font-semibold tracking-tight text-ink">How it works</h2>
              <ol className="mt-3 space-y-3">
                {STEPS.map((s, i) => (
                  <li key={s} className="grid grid-cols-[24px_minmax(0,1fr)] gap-2 text-[14px] leading-relaxed text-ink-2">
                    <span className="num text-[13px] text-brand">{i + 1}</span>
                    {s}
                  </li>
                ))}
              </ol>
              <p className="mt-4 border-t border-line-soft pt-4 text-[13px] leading-relaxed text-ink-3">
                VeriGate passes your details to Cleanverse to issue the A-Pass and does not save them.
              </p>
            </div>
          </aside>
        </div>
      </main>

      <AppFooter network={network} />
    </div>
  );
}
