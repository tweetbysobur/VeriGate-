import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { AppFooter, PageTitle, Panel, PanelHead, btnPrimary, btnSecondary } from "@/components/ui";
import { getCleanverseConfig } from "@/lib/cleanverse/config";
import { getInstitutions } from "@/lib/cleanverse/client";
import { monadConfig } from "@/lib/web3/monad";

export const dynamic = "force-dynamic";

const TODAY = [
  { title: "Invoices and payment links", text: "Create an invoice in the dashboard and send its hosted checkout link." },
  { title: "Checked payers", text: "Only wallets with a valid A-Pass that meet aUSDC's tier rules can pay." },
  { title: "Receipts and a ledger", text: "Each settled payment has a receipt and a Travel Rule record. Export the ledger as CSV." },
];

export default async function InstitutionsPage() {
  const { mode } = getCleanverseConfig();
  const institutions = await getInstitutions();
  const live = mode === "live";

  return (
    <div className="flex min-h-full flex-col bg-surface-2">
      <SiteHeader active="institutions" mode={mode} />

      <main id="main" className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <PageTitle
          title="For institutions"
          lead="VeriGate runs on Cleanverse, which keeps a whitelist of institutions for each A-Token. This is what VeriGate does for a business today."
        />

        <ul className="mt-8 grid gap-x-10 gap-y-8 border-t border-line pt-8 md:grid-cols-3">
          {TODAY.map((t) => (
            <li key={t.title}>
              <h2 className="text-[16px] font-semibold tracking-tight text-ink">{t.title}</h2>
              <p className="mt-1.5 text-[14px] leading-relaxed text-ink-2">{t.text}</p>
            </li>
          ))}
        </ul>

        <div className="mt-10">
          <Panel>
            <PanelHead
              title="Whitelisted on Cleanverse"
              aside={live ? `${institutions.length} listed` : undefined}
            />
            {institutions.length === 0 ? (
              <p className="px-5 py-6 text-[14px] leading-relaxed text-ink-3">
                {live
                  ? "Cleanverse returned no whitelisted institutions just now."
                  : "This list comes from Cleanverse and only loads when the site is connected to it. It is not connected here."}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-[14px]">
                  <thead>
                    <tr className="border-b border-line-soft text-left text-[13px] text-ink-3">
                      <th className="px-5 py-2.5 font-normal">Institution</th>
                      <th className="px-5 py-2.5 font-normal">Category</th>
                      <th className="px-5 py-2.5 font-normal">Assets</th>
                      <th className="px-5 py-2.5 font-normal">Chains</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line-soft">
                    {institutions.map((i) => (
                      <tr key={i.entityName}>
                        <td className="px-5 py-3">
                          <div className="text-ink">{i.serviceName}</div>
                          {i.entityName !== i.serviceName && <div className="text-[12px] text-ink-3">{i.entityName}</div>}
                        </td>
                        <td className="px-5 py-3 text-ink-2">{i.category}</td>
                        <td className="num px-5 py-3 text-[13px] text-ink-2">{i.assets.join(", ") || "-"}</td>
                        <td className="px-5 py-3 text-[13px] capitalize text-ink-2">{i.chains.join(", ")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Link href="/dashboard" className={btnPrimary}>
            Open the dashboard
          </Link>
          <Link href="/get-apass" className={btnSecondary}>
            Get an A-Pass
          </Link>
        </div>
      </main>

      <AppFooter network={monadConfig().name} />
    </div>
  );
}
