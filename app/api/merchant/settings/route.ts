import { verifyMessage } from "ethers";
import { MERCHANT } from "@/lib/demo";
import { readLastPayoutChange, readPayout, savePayout } from "@/lib/payout";
import { checkPayoutChange } from "@/lib/payoutAuth";
import { monadConfig } from "@/lib/web3/monad";

export const runtime = "nodejs";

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
      lastIssuedAt: await readLastPayoutChange(),
      recover: verifyMessage,
    });
    if (!check.ok) return Response.json({ ok: false, error: check.error }, { status: check.status });

    const payoutAddress = body.payoutAddress as string;
    await savePayout(payoutAddress, body.issuedAt as number);
    return Response.json({
      ok: true,
      result: { wallet: MERCHANT.wallet, payoutAddress, message: "Payout address updated" },
    });
  } catch {
    return Response.json({ ok: false, error: "Failed to update settings" }, { status: 500 });
  }
}
