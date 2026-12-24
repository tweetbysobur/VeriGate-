import { test } from "node:test";
import assert from "node:assert/strict";
import { Wallet, verifyMessage } from "ethers";
import { checkPayoutChange, payoutChangeMessage, PAYOUT_CHANGE_MAX_AGE_MS } from "../lib/payoutAuth.ts";

const merchant = Wallet.createRandom();
const stranger = Wallet.createRandom();
const payout = "0x1111111111111111111111111111111111111111";
const chainId = 10143;
const now = 1_800_000_000_000;

async function signed(by: { signMessage(m: string): Promise<string> }, issuedAt = now, address = payout) {
  const msg = payoutChangeMessage({ merchantWallet: merchant.address, payoutAddress: address, chainId, issuedAt });
  return by.signMessage(msg);
}

function check(over: Partial<Parameters<typeof checkPayoutChange>[0]>) {
  return checkPayoutChange({
    merchantWallet: merchant.address,
    payoutAddress: payout,
    signature: "0x",
    issuedAt: now,
    chainId,
    now,
    lastIssuedAt: null,
    recover: verifyMessage,
    ...over,
  });
}

test("the merchant wallet's own signature is accepted", async () => {
  assert.deepEqual(check({ signature: await signed(merchant) }), { ok: true });
});

test("a change with no signature is refused", () => {
  const r = check({ signature: undefined });
  assert.equal(r.ok, false);
  assert.equal(!r.ok && r.status, 401);
});

test("another wallet's signature is refused", async () => {
  const r = check({ signature: await signed(stranger) });
  assert.equal(r.ok, false);
  assert.equal(!r.ok && r.status, 401);
});

test("a signature for a different address cannot be reused for this one", async () => {
  const other = "0x2222222222222222222222222222222222222222";
  const r = check({ signature: await signed(merchant, now, other) });
  assert.equal(r.ok, false);
});

test("an old signature has expired", async () => {
  const issuedAt = now - PAYOUT_CHANGE_MAX_AGE_MS - 1;
  const r = check({ issuedAt, signature: await signed(merchant, issuedAt) });
  assert.equal(r.ok, false);
});

test("the same signature cannot be replayed", async () => {
  const r = check({ signature: await signed(merchant), lastIssuedAt: now });
  assert.equal(r.ok, false);
  assert.equal(!r.ok && r.status, 409);
});

test("a malformed address is refused before any signature check", () => {
  const r = check({ payoutAddress: "0x123" });
  assert.equal(r.ok, false);
  assert.equal(!r.ok && r.status, 400);
});
