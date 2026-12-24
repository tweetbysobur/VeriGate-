import { NextRequest, NextResponse } from "next/server";
import { ensureInvoice, getInvoice, markPaid } from "@/lib/invoices";
import { getCleanverseConfig } from "@/lib/cleanverse/config";
import type { Chain } from "@/lib/cleanverse/types";
import { invoiceForTx, readPayout, recordTxForInvoice } from "@/lib/payout";
import { provesPayment, TX_HASH_RE, type RpcReceipt } from "@/lib/paymentProof";
import { monadConfig, settlementAtoken, toBaseUnits } from "@/lib/web3/monad";

async function fetchReceipt(hash: string): Promise<RpcReceipt | null> {
  const res = await fetch(monadConfig().rpcUrls[0], {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getTransactionReceipt", params: [hash] }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Monad RPC ${res.status}`);
  const json = (await res.json()) as { result?: RpcReceipt | null; error?: { message?: string } };
  if (json.error) throw new Error(json.error.message ?? "Monad RPC error");
  return json.result ?? null;
}

/**
 * Mark an invoice paid. With a transaction hash, the server reads the receipt from
 * Monad and only marks it paid if aUSDC for at least the invoice amount reached the
 * merchant, and that transaction has not paid another invoice. Without one, it is
 * only allowed when the site runs simulated checks, and is recorded as not on chain.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let body: {
    customer?: string;
    apassTier?: string;
    txHash?: string;
    receipt?: { fileName: string; downloadUrl: string };
    // fallback fields to rebuild a transient invoice that this instance has not seen
    item?: string;
    amount?: number;
    currency?: string;
    chain?: Chain;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const invoice =
    body.item && body.amount
      ? await ensureInvoice({ id, item: body.item, amount: body.amount, currency: body.currency, chain: body.chain })
      : null;
  const inv = invoice ?? (await getInvoice(id));
  if (!inv) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  if (inv.status === "paid") return NextResponse.json({ error: "This invoice is already paid." }, { status: 409 });

  const live = getCleanverseConfig().mode === "live";
  const txHash = body.txHash;

  if (!txHash) {
    if (live) {
      return NextResponse.json({ error: "A Monad transaction is needed to mark this invoice paid." }, { status: 400 });
    }
    const paid = await markPaid(id, { customer: body.customer, apassTier: body.apassTier, onChain: false, receipt: body.receipt });
    return NextResponse.json({ ok: true, invoice: paid });
  }

  if (!TX_HASH_RE.test(txHash)) {
    return NextResponse.json({ error: "That is not a transaction hash." }, { status: 400 });
  }
  const usedBy = await invoiceForTx(txHash);
  if (usedBy && usedBy !== id) {
    return NextResponse.json({ error: "This transaction already paid another invoice." }, { status: 409 });
  }

  let receipt: RpcReceipt | null;
  try {
    receipt = await fetchReceipt(txHash);
  } catch {
    return NextResponse.json({ error: "Monad could not be reached to check the payment. Try again." }, { status: 502 });
  }

  const { address: token, decimals } = settlementAtoken();
  const payout = await readPayout();
  const proof = provesPayment(receipt, {
    token,
    recipients: [inv.merchantWallet, ...(payout ? [payout] : [])],
    minAmount: toBaseUnits(inv.amount, decimals),
  });
  if (!proof.ok) return NextResponse.json({ error: proof.reason }, { status: 422 });

  await recordTxForInvoice(txHash, id);
  const paid = await markPaid(id, {
    customer: proof.from,
    apassTier: body.apassTier,
    txHash,
    onChain: true,
    receipt: body.receipt,
  });
  return NextResponse.json({ ok: true, invoice: paid });
}
