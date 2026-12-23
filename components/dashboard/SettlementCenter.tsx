"use client";

import Link from "next/link";
import { fmtUsd, timeAgo, shortAddr } from "@/lib/demo";
import { settlementExplorerTx } from "@/lib/web3/settlement";
import { Panel, PanelHead, linkText } from "@/components/ui";
import { useLedger } from "./useLedger";

/** The five latest payments that settled on chain, each with its transaction. */
export function SettlementCenter() {
  const list = useLedger();
  const latest = (list ?? []).filter((x) => x.status === "settled" && x.onChain).slice(0, 5);

  return (
    <Panel>
      <PanelHead
        title="Recent settlements"
        aside={
          <Link href="/transactions" className={linkText}>
            All transactions
          </Link>
        }
      />
      {latest.length === 0 ? (
        <p className="px-5 py-6 text-[14px] leading-relaxed text-ink-3">
          {list === null
            ? "Loading"
            : "No payment has settled on chain yet. Pay one of your invoices from a wallet with an A-Pass and it shows here."}
        </p>
      ) : (
        <ul className="divide-y divide-line-soft">
          {latest.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-4 px-5 py-3 text-[14px]">
              <div className="min-w-0">
                <p className="num text-ink">{fmtUsd(p.amount)}</p>
                <p className="text-[12px] text-ink-3">{timeAgo(p.createdAt)}</p>
              </div>
              {p.txHash ? (
                <a
                  href={settlementExplorerTx(p.txHash)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="num text-[13px] text-brand underline-offset-4 hover:underline"
                >
                  {shortAddr(p.txHash, 8, 6)}
                </a>
              ) : (
                <span className="text-ink-3">-</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
