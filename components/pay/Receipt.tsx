"use client";

import Link from "next/link";
import { fmtUsd, shortAddr } from "@/lib/demo";
import { Row, Status, linkText } from "@/components/ui";
import type { Chain } from "@/lib/cleanverse/types";
import { SettlementProof } from "./SettlementProof";

export interface ReceiptData {
  amount: number;
  currency: string;
  chain: Chain;
  customer: string;
  merchant: string;
  txHash: string;
  report: { downloadUrl: string; fileName: string };
  /** Compliance proof surfaced on the receipt. */
  apassTier?: string;
  assetSymbol?: string;
  /** When set, links to the permanent receipt page /receipt/[invoiceId]. */
  invoiceId?: string;
  /** True only for a real on-chain settlement (controls the explorer link). */
  onChain?: boolean;
  blockNumber?: number;
  settledAt?: number;
}

function fullReceiptHref(data: ReceiptData): string {
  // Always carry params so the receipt renders even on a cold serverless
  // instance that never saw the invoice (the page tries the store first, then
  // falls back to these). Use the invoice id as the path id when available.
  const id = data.invoiceId ?? "r";
  const q = new URLSearchParams({
    amt: String(data.amount),
    cur: data.currency,
    cust: data.customer,
    chain: data.chain,
    ...(data.apassTier ? { tier: data.apassTier } : {}),
    ...(data.txHash && data.txHash !== "0x0" ? { tx: data.txHash } : {}),
    ...(data.onChain ? { oc: "1" } : {}),
    ...(data.report?.downloadUrl
      ? { file: data.report.fileName, url: data.report.downloadUrl }
      : {}),
  });
  return `/receipt/${id}?${q.toString()}`;
}

/** The receipt shown in checkout once every check has passed. Reads like a document, amount first. */
export function Receipt({ data }: { data: ReceiptData }) {
  const real = Boolean(data.onChain && data.txHash && data.txHash !== "0x0");
  return (
    <div className="vg-rise">
      <p className="text-[13px] text-ink-3">{real ? "Paid" : "Paid in a simulation"}</p>
      <p className="num mt-1 text-[30px] font-medium leading-none tracking-tight text-ink">
        {fmtUsd(data.amount)} <span className="text-[16px] text-ink-2">{data.assetSymbol ?? data.currency}</span>
      </p>
      <p className="mt-2 text-[14px] text-ink-2">
        {real ? "Settled on Monad. All five checks passed." : "All five checks passed. Nothing settled on chain."}
      </p>

      <dl className="mt-5 divide-y divide-line-soft border-y border-line-soft">
        {data.invoiceId && <Row label="Invoice"><span className="num">{data.invoiceId}</span></Row>}
        <Row label="From"><span className="num">{shortAddr(data.customer)}</span></Row>
        <Row label="To"><span className="num">{shortAddr(data.merchant)}</span></Row>
        <Row label="A-Pass"><Status tone="success">Verified{data.apassTier ? `, tier ${data.apassTier}` : ""}</Status></Row>
      </dl>

      <div className="mt-1">
        <SettlementProof
          txHash={data.txHash}
          blockNumber={data.blockNumber}
          timestamp={data.settledAt}
          status={real ? "confirmed" : "pending"}
        />
      </div>

      <div className="mt-4 flex flex-col gap-2 border-t border-line-soft pt-4 text-[14px]">
        {data.report.downloadUrl ? (
          <a href={data.report.downloadUrl} target="_blank" rel="noopener noreferrer" className={linkText}>
            Download the Travel Rule receipt
          </a>
        ) : (
          <span className="text-ink-3">The Travel Rule receipt is not ready yet.</span>
        )}
        <Link href={fullReceiptHref(data)} target="_blank" className={linkText}>
          Open the full receipt
        </Link>
      </div>
    </div>
  );
}
