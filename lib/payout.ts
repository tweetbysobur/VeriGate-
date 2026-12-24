/**
 * The merchant's payout address and the record of which transactions already
 * paid an invoice. Durable via KV when configured, otherwise in-process memory.
 *
 * Server-only.
 */
import "server-only";
import { MERCHANT } from "./demo";
import { kvEnabled, kvGetJson, kvSetJson } from "./kv";

const PAYOUT_KEY = `merchant:${MERCHANT.wallet}:payout`;
const LAST_CHANGE_KEY = `merchant:${MERCHANT.wallet}:payout_issued_at`;
const usedTxKey = (hash: string) => `verigate:paid_tx:${hash.toLowerCase()}`;

const mem: { payout: string | null; lastIssuedAt: number | null; usedTx: Map<string, string> } = {
  payout: null,
  lastIssuedAt: null,
  usedTx: new Map(),
};

/** The saved payout address, or null when none was set (payouts go to the merchant wallet). */
export async function readPayout(): Promise<string | null> {
  return kvEnabled ? kvGetJson<string>(PAYOUT_KEY) : mem.payout;
}

export async function readLastPayoutChange(): Promise<number | null> {
  return kvEnabled ? kvGetJson<number>(LAST_CHANGE_KEY) : mem.lastIssuedAt;
}

export async function savePayout(payout: string, issuedAt: number): Promise<void> {
  if (kvEnabled) {
    await kvSetJson(LAST_CHANGE_KEY, issuedAt);
    await kvSetJson(PAYOUT_KEY, payout);
  } else {
    mem.lastIssuedAt = issuedAt;
    mem.payout = payout;
  }
}

/** The invoice a transaction already paid, if any. */
export async function invoiceForTx(hash: string): Promise<string | null> {
  return kvEnabled ? kvGetJson<string>(usedTxKey(hash)) : mem.usedTx.get(hash.toLowerCase()) ?? null;
}

export async function recordTxForInvoice(hash: string, invoiceId: string): Promise<void> {
  if (kvEnabled) await kvSetJson(usedTxKey(hash), invoiceId);
  else mem.usedTx.set(hash.toLowerCase(), invoiceId);
}
