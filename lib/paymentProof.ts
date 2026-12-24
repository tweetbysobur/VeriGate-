/**
 * Does a Monad transaction receipt prove that an invoice was paid?
 *
 * The receipt must have succeeded and carry an ERC-20 Transfer event from the
 * aUSDC A-Token to one of the merchant's addresses for at least the invoice
 * amount. Pure, so the server and the tests share it.
 */

/** keccak256("Transfer(address,address,uint256)") */
export const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

export const TX_HASH_RE = /^0x[0-9a-fA-F]{64}$/;

export interface RpcLog {
  address: string;
  topics: string[];
  data: string;
}

export interface RpcReceipt {
  status: string;
  transactionHash?: string;
  logs: RpcLog[];
}

export type ProofResult =
  | { ok: true; from: string; to: string; value: bigint }
  | { ok: false; reason: string };

/** The last 20 bytes of a 32-byte topic, as a lowercase address. */
function topicAddress(topic: string): string {
  return ("0x" + topic.slice(-40)).toLowerCase();
}

export function provesPayment(
  receipt: RpcReceipt | null,
  expect: { token: string; recipients: string[]; minAmount: bigint },
): ProofResult {
  if (!receipt) return { ok: false, reason: "The transaction is not confirmed on Monad yet." };
  if (receipt.status !== "0x1") return { ok: false, reason: "The transaction failed on Monad." };

  const token = expect.token.toLowerCase();
  const recipients = new Set(expect.recipients.map((r) => r.toLowerCase()));
  let best: { from: string; to: string; value: bigint } | null = null;

  for (const log of receipt.logs ?? []) {
    if (log.address?.toLowerCase() !== token) continue;
    if (log.topics?.[0]?.toLowerCase() !== TRANSFER_TOPIC || log.topics.length < 3) continue;
    const to = topicAddress(log.topics[2]);
    if (!recipients.has(to)) continue;
    let value: bigint;
    try {
      value = BigInt(log.data);
    } catch {
      continue;
    }
    if (!best || value > best.value) best = { from: topicAddress(log.topics[1]), to, value };
  }

  if (!best) return { ok: false, reason: "The transaction did not send aUSDC to the merchant." };
  if (best.value < expect.minAmount) return { ok: false, reason: "The transaction sent less than the invoice amount." };
  return { ok: true, ...best };
}
