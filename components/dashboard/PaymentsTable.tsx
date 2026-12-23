"use client";

import { useState } from "react";
import Link from "next/link";
import type { PaymentRecord, PaymentStatus } from "@/lib/cleanverse/types";
import { fmtUsd, shortAddr, timeAgo } from "@/lib/demo";
import { Panel, Status, btnSmall, linkText } from "@/components/ui";

type Filter = "all" | PaymentStatus;

/** Receipt link that carries params, so it renders even on a cold instance. */
function receiptHref(p: PaymentRecord): string {
  const q = new URLSearchParams({
    amt: String(p.amount),
    cur: p.currency,
    cust: p.customer,
    chain: p.chain,
    ...(p.apassTier ? { tier: p.apassTier } : {}),
    ...(p.txHash ? { tx: p.txHash } : {}),
    ...(p.onChain ? { oc: "1" } : {}),
    ...(p.receipt
      ? { file: p.receipt.fileName, url: p.receipt.downloadUrl }
      : {}),
  });
  return `/receipt/${p.id}?${q.toString()}`;
}

function StatusText({ p }: { p: PaymentRecord }) {
  return p.status === "settled" ? <Status tone="success">Settled</Status> : <Status tone="danger">Stopped</Status>;
}

/** Identity column: the A-Pass tier for a settled payment, the reason for a stopped one. */
function Detail({ p }: { p: PaymentRecord }) {
  return p.status === "settled" ? (
    <span className="text-ink-2">A-Pass{p.apassTier ? `, tier ${p.apassTier}` : ""}</span>
  ) : (
    <span className="text-danger">{p.blockReason ?? "Failed a check"}</span>
  );
}

const who = (c: string) => (c.includes("…") ? c : shortAddr(c));

function exportCsv(rows: PaymentRecord[]) {
  const header = [
    "id",
    "timestamp_utc",
    "status",
    "customer",
    "apass_tier",
    "block_reason",
    "amount",
    "currency",
    "chain",
    "tx_hash",
    "receipt",
  ];
  const lines = rows.map((p) =>
    [
      p.id,
      new Date(p.createdAt * 1000).toISOString(),
      p.status,
      p.customer,
      p.apassTier ?? "",
      p.blockReason ?? "",
      p.amount,
      p.currency,
      p.chain,
      p.txHash ?? "",
      p.receipt?.fileName ?? "",
    ]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(","),
  );
  const csv = [header.join(","), ...lines].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `verigate-settlement-report-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function PaymentsTable({ payments }: { payments: PaymentRecord[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const rows = payments.filter((p) => filter === "all" || p.status === filter);
  const counts = {
    all: payments.length,
    settled: payments.filter((p) => p.status === "settled").length,
    blocked: payments.filter((p) => p.status === "blocked").length,
  };
  const LABEL: Record<Filter, string> = { all: "All", settled: "Settled", blocked: "Stopped" };

  return (
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-soft px-5 py-3.5">
        <div role="tablist" aria-label="Filter payments" className="flex gap-1">
          {(["all", "settled", "blocked"] as Filter[]).map((f) => (
            <button
              key={f}
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={`h-9 rounded-md px-3 text-[13px] transition-colors ${
                filter === f ? "bg-surface-2 font-medium text-ink" : "text-ink-2 hover:text-ink"
              }`}
            >
              {LABEL[f]} <span className="num text-ink-3">{counts[f]}</span>
            </button>
          ))}
        </div>
        <button onClick={() => exportCsv(rows)} disabled={rows.length === 0} className={btnSmall}>
          Export CSV
        </button>
      </div>

      {/* Phone: one line per payment */}
      <ul className="divide-y divide-line-soft sm:hidden">
        {rows.map((p) => (
          <li key={p.id} className="px-5 py-3.5 text-[14px]">
            <div className="flex items-baseline justify-between gap-3">
              <span className="num font-medium text-ink">{fmtUsd(p.amount)}</span>
              <span className="text-[13px]"><StatusText p={p} /></span>
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-3 text-[13px]">
              <span className="min-w-0 truncate">
                <span className="num text-ink-2">{who(p.customer)}</span>
                <span className="text-ink-3"> · {timeAgo(p.createdAt)}</span>
              </span>
              {p.status === "settled" && (
                <Link href={receiptHref(p)} className={`shrink-0 ${linkText}`}>
                  Receipt
                </Link>
              )}
            </div>
            {p.status === "blocked" && <p className="mt-1 text-[13px]"><Detail p={p} /></p>}
          </li>
        ))}
        {rows.length === 0 && <li className="px-5 py-6 text-[14px] text-ink-3">No {LABEL[filter].toLowerCase()} payments.</li>}
      </ul>

      {/* Wider screens: a table */}
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full min-w-[640px] text-[14px]">
          <thead>
            <tr className="border-b border-line-soft text-left text-[13px] text-ink-3">
              <th className="px-5 py-2.5 font-normal">Payment</th>
              <th className="px-5 py-2.5 font-normal">From</th>
              <th className="px-5 py-2.5 font-normal">Identity</th>
              <th className="px-5 py-2.5 text-right font-normal">Amount</th>
              <th className="px-5 py-2.5 font-normal">Status</th>
              <th className="px-5 py-2.5 font-normal">Receipt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line-soft">
            {rows.map((p) => (
              <tr key={p.id}>
                <td className="px-5 py-3">
                  <div className="num text-[13px] text-ink">{p.id}</div>
                  <div className="text-[12px] text-ink-3">{timeAgo(p.createdAt)}</div>
                </td>
                <td className="num px-5 py-3 text-[13px] text-ink">{who(p.customer)}</td>
                <td className="px-5 py-3 text-[13px]"><Detail p={p} /></td>
                <td className="num px-5 py-3 text-right text-ink">{fmtUsd(p.amount)}</td>
                <td className="px-5 py-3 text-[13px]"><StatusText p={p} /></td>
                <td className="px-5 py-3 text-[13px]">
                  {p.status === "settled" ? (
                    <Link href={receiptHref(p)} className={linkText}>Receipt</Link>
                  ) : (
                    <span className="text-ink-3">-</span>
                  )}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-6 text-[14px] text-ink-3">No {LABEL[filter].toLowerCase()} payments.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
