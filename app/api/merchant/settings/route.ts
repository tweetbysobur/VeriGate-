import { verifyMessage } from "ethers";
import { MERCHANT } from "@/lib/demo";
import { kvEnabled, kvGetJson, kvSetJson } from "@/lib/kv";
import { checkPayoutChange } from "@/lib/payoutAuth";
import { monadConfig } from "@/lib/web3/monad";

export const runtime = "nodejs";

const PAYOUT_KEY = `merchant:${MERCHANT.wallet}:payout`;
const LAST_CHANGE_KEY = `merchant:${MERCHANT.wallet}:payout_issued_at`;

// In-process fallback when no KV store is configured.
const mem: { payout: string | null; lastIssuedAt: number | null } = { payout: null, lastIssuedAt: null };

async function readPayout(): Promise<string | null> {
  return kvEnabled ? kvGetJson<string>(PAYOUT_KEY) : mem.payout;
}
async function readLastIssuedAt(): Promise<number | null> {
  return kvEnabled ? kvGetJson<number>(LAST_CHANGE_KEY) : mem.lastIssuedAt;
}
async function save(payout: string, issuedAt: number): Promise<void> {
  if (kvEnabled) {
    await kvSetJson(LAST_CHANGE_KEY, issuedAt);
    await kvSetJson(PAYOUT_KEY, payout);
  } else {
    mem.lastIssuedAt = issuedAt;
    mem.payout = payout;
  }
}

export async function GET() {
  try {
    const payoutAddress = await readPayout();
    return Response.json({
      ok: true,
      result: { wallet: MERCHANT.wallet, payoutAddress: payoutAddress || MERCHANT.wallet, name: MERCHANT.name },
    });
  } catch {
    return Response.json({ ok: false, error: "Failed to fetch settings" }, { status: 500 });
  }
}

/** Change the payout address. Needs a fresh signature from the merchant wallet. */
export async function POST(req: Request) {
  let body: { payoutAddress?: unknown; signature?: unknown; issuedAt?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  try {
    const check = checkPayoutChange({
      merchantWallet: MERCHANT.wallet,
      payoutAddress: body.payoutAddress,
      signature: body.signature,
      issuedAt: body.issuedAt,
      chainId: monadConfig().chainId,
      now: Date.now(),
      lastIssuedAt: await readLastIssuedAt(),
      recover: verifyMessage,
    });
    if (!check.ok) return Response.json({ ok: false, error: check.error }, { status: check.status });

    const payoutAddress = body.payoutAddress as string;
    await save(payoutAddress, body.issuedAt as number);
    return Response.json({
      ok: true,
      result: { wallet: MERCHANT.wallet, payoutAddress, message: "Payout address updated" },
    });
  } catch {
    return Response.json({ ok: false, error: "Failed to update settings" }, { status: 500 });
  }
}
