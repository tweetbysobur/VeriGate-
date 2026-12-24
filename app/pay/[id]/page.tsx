import Link from "next/link";
import { Logo } from "@/components/Logo";
import { PayWithVeriGate } from "@/components/pay/PayWithVeriGate";
import { Panel, Row, Status, btnSecondary } from "@/components/ui";
import { getCleanverseConfig } from "@/lib/cleanverse/config";
import type { Invoice } from "@/lib/cleanverse/types";
import { MERCHANT, fmtUsd, shortAddr } from "@/lib/demo";
import { getInvoice } from "@/lib/invoices";
import { monadConfig } from "@/lib/web3/monad";

export const dynamic = "force-dynamic";

async function buildInvoice(id: string, sp: { amt?: string; item?: string }): Promise<Invoice | null> {
  // The stored invoice has the true status (paid or open).
  const stored = await getInvoice(id);
  if (stored) return stored;

  // A cold serverless instance may not have it: rebuild an open invoice from the link.
  const amount = Number(sp.amt);
  if (!amount || amount <= 0) return null;
  return {
    id,
    merchantName: MERCHANT.name,
    merchantWallet: MERCHANT.wallet,
    item: sp.item ? decodeURIComponent(sp.item) : "Invoice",
    amount,
    currency: "USDC",
    chain: "monad",
    status: "open",
    createdAt: Math.floor(Date.now() / 1000),
  };
}

export default async function PayInvoicePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ amt?: string; item?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { mode } = getCleanverseConfig();
  const invoice = await buildInvoice(id, sp);

  return (
    <div className="flex min-h-full flex-col bg-surface-2">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-[560px] items-center justify-between px-4">
          <Link href="/" aria-label="VeriGate home" className="rounded-md">
            <Logo size={24} />
          </Link>
          <span className="text-[13px] text-ink-3">Hosted checkout</span>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-[560px] flex-1 px-4 py-8 sm:py-12">
        {!invoice ? (
          <Panel className="p-6">
            <h1 className="text-[20px] font-semibold tracking-tight text-ink">This payment link does not work</h1>
            <p className="mt-2 text-[14px] leading-relaxed text-ink-2">
              The invoice could not be found. Ask the merchant for a new link.
            </p>
            <Link href="/" className={`${btnSecondary} mt-5`}>
              Go to VeriGate
            </Link>
          </Panel>
        ) : (
          <div className="space-y-4">
            <Panel>
              <div className="px-5 pt-5">
                <p className="text-[13px] text-ink-3">Pay {invoice.merchantName}</p>
                <h1 className="num mt-1.5 text-[34px] font-medium leading-none tracking-tight text-ink">
                  {fmtUsd(invoice.amount)} <span className="text-[17px] text-ink-2">aUSDC</span>
                </h1>
                <p className="mt-2 text-[14px] text-ink-2">{invoice.item}</p>
              </div>
              <dl className="mt-4 divide-y divide-line-soft border-t border-line-soft px-5 py-1">
                <Row label="Invoice"><span className="num">{invoice.id}</span></Row>
                <Row label="Pays to"><span className="num">{shortAddr(invoice.merchantWallet)}</span></Row>
                <Row label="Network">{monadConfig().name}</Row>
                <Row label="Status">
                  {invoice.status === "paid" ? (
                    <Status tone="success">{invoice.onChain === false ? "Paid, simulated" : "Paid"}</Status>
                  ) : (
                    <Status tone="brand">Open</Status>
                  )}
                </Row>
              </dl>
            </Panel>

            {invoice.status === "paid" ? (
              <Panel className="p-5">
                <h2 className="text-[16px] font-semibold tracking-tight text-ink">This invoice is paid</h2>
                <p className="mt-1.5 text-[14px] leading-relaxed text-ink-2">
                  Nothing more is due on it.
                </p>
                <Link href={`/receipt/${invoice.id}`} className={`${btnSecondary} mt-4`}>
                  View the receipt
                </Link>
              </Panel>
            ) : (
              <Panel className="p-5">
                <PayWithVeriGate
                  amount={invoice.amount}
                  currency={invoice.currency}
                  merchant={invoice.merchantWallet}
                  mode={mode}
                  invoiceId={invoice.id}
                  invoiceItem={invoice.item}
                />
              </Panel>
            )}

            <p className="text-center text-[13px] text-ink-3">
              Checks by Cleanverse A-Pass and A-Token{mode === "live" ? "" : ", simulated on this site"}.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
