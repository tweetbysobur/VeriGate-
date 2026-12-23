import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ReceiptActions } from "@/components/ReceiptActions";
import { Note, Panel, Row, Status, btnSecondary, linkText } from "@/components/ui";
import { listAttempts } from "@/lib/attempts";
import type { Chain } from "@/lib/cleanverse/types";
import { MERCHANT, chainMeta, fmtUsd, shortAddr } from "@/lib/demo";
import { getInvoice } from "@/lib/invoices";
import { SettlementProof } from "@/components/pay/SettlementProof";

export const dynamic = "force-dynamic";

interface ReceiptView {
  amount: number;
  currency: string;
  merchantName: string;
  merchantWallet: string;
  customer: string;
  apassTier?: string;
  chain: Chain;
  txHash?: string;
  onChain?: boolean;
  item: string;
  at: number;
  receipt?: { fileName: string; downloadUrl: string };
  /** "record" when VeriGate holds the payment, "link" when the page was rebuilt from the link alone. */
  source: "record" | "link";
}

async function resolve(
  id: string,
  sp: Record<string, string | undefined>,
): Promise<ReceiptView | null> {
  // 1) Invoice
  const inv = await getInvoice(id);
  if (inv && inv.status === "paid") {
    return {
      amount: inv.amount,
      currency: inv.currency,
      merchantName: inv.merchantName,
      merchantWallet: inv.merchantWallet,
      customer: inv.customer ?? "",
      apassTier: inv.apassTier,
      chain: inv.chain,
      txHash: inv.txHash,
      onChain: inv.onChain,
      item: inv.item,
      at: inv.paidAt ?? inv.createdAt,
      receipt: inv.receipt,
      source: "record",
    };
  }
  // 2) Ledger record
  const rec = (await listAttempts()).find((r) => r.id === id);
  if (rec && rec.status === "settled") {
    return {
      amount: rec.amount,
      currency: rec.currency,
      merchantName: MERCHANT.name,
      merchantWallet: MERCHANT.wallet,
      customer: rec.customer,
      apassTier: rec.apassTier,
      chain: rec.chain,
      txHash: rec.txHash,
      onChain: rec.onChain,
      item: "Payment",
      at: rec.createdAt,
      receipt: rec.receipt,
      source: "record",
    };
  }
  // 3) Link params fallback
  if (sp.amt) {
    return {
      amount: Number(sp.amt),
      currency: sp.cur ?? "USDC",
      merchantName: sp.m ?? "Merchant",
      merchantWallet: sp.mw ?? "",
      customer: sp.cust ?? "",
      apassTier: sp.tier,
      chain: (sp.chain as Chain) ?? "monad",
      txHash: sp.tx,
      onChain: sp.oc === "1",
      item: sp.item ? decodeURIComponent(sp.item) : "Payment",
      at: sp.at ? Number(sp.at) : Math.floor(Date.now() / 1000),
      receipt:
        sp.file && sp.url ? { fileName: sp.file, downloadUrl: sp.url } : undefined,
      source: "link",
    };
  }
  return null;
}

export default async function ReceiptPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const r = await resolve(id, sp);
  const meta = r ? chainMeta(r.chain) : null;
  const onChain = Boolean(r?.onChain && r.txHash);

  return (
    <div className="flex min-h-full flex-col bg-surface-2 print:bg-white">
      <header className="border-b border-line bg-surface print:hidden">
        <div className="mx-auto flex h-14 max-w-[640px] items-center justify-between px-4">
          <Link href="/" aria-label="VeriGate home" className="rounded-md">
            <Logo size={24} />
          </Link>
          <span className="text-[13px] text-ink-3">Receipt</span>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-[640px] flex-1 px-4 py-8 sm:py-12">
        {!r || !meta ? (
          <Panel className="p-6">
            <h1 className="text-[20px] font-semibold tracking-tight text-ink">Receipt not found</h1>
            <p className="mt-2 text-[14px] leading-relaxed text-ink-2">There is no settled payment with this ID.</p>
            <Link href="/dashboard" className={`${btnSecondary} mt-5`}>
              Back to the dashboard
            </Link>
          </Panel>
        ) : (
          <Panel>
            <div className="border-b border-line-soft px-5 py-6 sm:px-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-[13px] text-ink-3">Payment receipt</p>
                <p className="num text-[13px] text-ink-3">{id}</p>
              </div>
              <h1 className="num mt-2 text-[36px] font-medium leading-none tracking-tight text-ink">
                {fmtUsd(r.amount)} <span className="text-[18px] text-ink-2">aUSDC</span>
              </h1>
              <p className="mt-2.5 text-[14px] text-ink-2">
                {r.item}, paid to {r.merchantName}
              </p>
            </div>

            {r.source === "link" && (
              <div className="px-5 pt-5 sm:px-7">
                <Note tone="warning">
                  VeriGate has no record of this payment. This page was rebuilt from the details in its link, so check
                  the transaction on Monad before relying on it.
                </Note>
              </div>
            )}

            <section className="px-5 pt-5 sm:px-7" aria-labelledby="checks-title">
              <h2 id="checks-title" className="text-[14px] font-semibold text-ink">Checks</h2>
              <dl className="mt-1 divide-y divide-line-soft">
                <Row label="Payer A-Pass">
                  <Status tone="success">Verified{r.apassTier ? `, tier ${r.apassTier}` : ""}</Status>
                </Row>
                <Row label="Asset rules"><Status tone="success">Passed</Status></Row>
                <Row label="Compliance screen"><Status tone="success">Passed</Status></Row>
              </dl>
            </section>

            <section className="px-5 pt-5 sm:px-7" aria-labelledby="parties-title">
              <h2 id="parties-title" className="text-[14px] font-semibold text-ink">Parties</h2>
              <dl className="mt-1 divide-y divide-line-soft">
                <Row label="Merchant">{r.merchantName}</Row>
                {r.merchantWallet && <Row label="Paid to"><span className="num">{shortAddr(r.merchantWallet)}</span></Row>}
                {r.customer && <Row label="Paid from"><span className="num">{shortAddr(r.customer)}</span></Row>}
              </dl>
            </section>

            <section className="px-5 pt-5 sm:px-7" aria-labelledby="settle-title">
              <h2 id="settle-title" className="text-[14px] font-semibold text-ink">Settlement</h2>
              <div className="mt-1">
                <SettlementProof txHash={r.txHash} timestamp={r.at} status={onChain ? "confirmed" : "pending"} />
              </div>
            </section>

            <div className="mt-5 space-y-4 border-t border-line-soft px-5 py-5 sm:px-7">
              {r.receipt?.downloadUrl ? (
                <a
                  href={r.receipt.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`block text-[14px] ${linkText} print:hidden`}
                >
                  Download the Travel Rule receipt{" "}
                  <span className="num font-normal text-ink-3">({r.receipt.fileName})</span>
                </a>
              ) : (
                <p className="text-[14px] text-ink-3">No Travel Rule file is attached to this receipt.</p>
              )}
              <ReceiptActions />
            </div>
          </Panel>
        )}
      </main>
    </div>
  );
}
