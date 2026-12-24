"use client";

import { useEffect, useState } from "react";
import type { Invoice } from "@/lib/cleanverse/types";
import { fmtUsd, timeAgo } from "@/lib/demo";
import { Panel, PanelHead, Status, btnPrimary, btnSmall } from "@/components/ui";

function payLink(inv: Invoice): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}/pay/${inv.id}?amt=${inv.amount}&item=${encodeURIComponent(inv.item)}&cur=${inv.currency}&chain=${inv.chain}&m=${encodeURIComponent(inv.merchantName)}&mw=${inv.merchantWallet}`;
}

export function InvoicePanel({ initial }: { initial: Invoice[] }) {
  const [invoices, setInvoices] = useState<Invoice[]>(initial);
  const [item, setItem] = useState("");
  const [amount, setAmount] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Refresh on mount and on focus, so payments made on the pay page show here.
  useEffect(() => {
    const refresh = async () => {
      try {
        const r = await fetch("/api/invoices");
        const j = await r.json();
        if (Array.isArray(j.invoices)) setInvoices(j.invoices);
      } catch {
        /* keep the list we have */
      }
    };
    refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);

  async function copy(inv: Invoice): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(payLink(inv));
      setCopied(inv.id);
      setTimeout(() => setCopied((c) => (c === inv.id ? null : c)), 1800);
      return true;
    } catch {
      return false;
    }
  }

  async function create() {
    setError(null);
    setNotice(null);
    const amt = Number(amount);
    if (!item.trim() || !amt || amt <= 0) {
      setError("Enter what the invoice is for and an amount above zero.");
      return;
    }
    setCreating(true);
    try {
      const r = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item: item.trim(), amount: amt }),
      });
      const j = await r.json();
      if (!j.ok) throw new Error(j.error ?? "The invoice was not created.");
      const inv = j.invoice as Invoice;
      setInvoices((prev) => [inv, ...prev]);
      setItem("");
      setAmount("");
      const ok = await copy(inv);
      setNotice(ok ? "Invoice created. Its payment link is copied." : "Invoice created. Use Copy link to share it.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "The invoice was not created.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <Panel>
      <PanelHead title="Invoices" />

      <form
        className="grid gap-3 border-b border-line-soft px-5 py-4 sm:grid-cols-[minmax(0,1fr)_140px_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          create();
        }}
      >
        <label className="block">
          <span className="text-[13px] text-ink-2">What it&apos;s for</span>
          <input value={item} onChange={(e) => setItem(e.target.value)} className="input mt-1.5" />
        </label>
        <label className="block">
          <span className="text-[13px] text-ink-2">Amount, aUSDC</span>
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
            inputMode="decimal"
            className="input num mt-1.5"
          />
        </label>
        <button type="submit" disabled={creating} className={btnPrimary}>
          {creating ? "Creating" : "Create invoice"}
        </button>
      </form>
      {(error || notice) && (
        <p className="px-5 pt-3 text-[13px]" role="status">
          {error ? <Status tone="danger">{error}</Status> : <Status tone="success">{notice}</Status>}
        </p>
      )}

      <ul className="divide-y divide-line-soft">
        {invoices.map((inv) => (
          <li key={inv.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] text-ink">{inv.item}</p>
              <p className="text-[12px] text-ink-3">
                <span className="num">{fmtUsd(inv.amount)}</span> · {timeAgo(inv.createdAt)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {inv.status === "paid" ? (
                <span className="text-[13px]"><Status tone="success">{inv.onChain === false ? "Paid, simulated" : "Paid"}</Status></span>
              ) : (
                <>
                  <button onClick={() => copy(inv)} className={btnSmall}>
                    {copied === inv.id ? "Copied" : "Copy link"}
                  </button>
                  <a
                    href={`/pay/${inv.id}?amt=${inv.amount}&item=${encodeURIComponent(inv.item)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={btnSmall}
                  >
                    Open
                  </a>
                </>
              )}
            </div>
          </li>
        ))}
        {invoices.length === 0 && (
          <li className="px-5 py-6 text-[14px] leading-relaxed text-ink-3">
            No invoices yet. Create one above, then send its link to your customer.
          </li>
        )}
      </ul>
    </Panel>
  );
}
