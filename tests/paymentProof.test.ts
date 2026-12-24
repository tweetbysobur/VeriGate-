import { test } from "node:test";
import assert from "node:assert/strict";
import { provesPayment, TRANSFER_TOPIC, type RpcReceipt } from "../lib/paymentProof.ts";

const token = "0xaC0893567D43C3E7e6e35a72803df05416C1f20D";
const merchant = "0x888895E314BF33CEeBCF5320279061aed3a5E2bd";
const payer = "0x5702b24116718DCF49314231222A33403e88Aff8";
const pad = (a: string) => "0x" + a.toLowerCase().replace(/^0x/, "").padStart(64, "0");
const amount = (n: bigint) => "0x" + n.toString(16).padStart(64, "0");

function receipt(over: Partial<RpcReceipt> & { to?: string; value?: bigint; from?: string; logToken?: string } = {}): RpcReceipt {
  return {
    status: over.status ?? "0x1",
    logs: over.logs ?? [
      {
        address: over.logToken ?? token,
        topics: [TRANSFER_TOPIC, pad(over.from ?? payer), pad(over.to ?? merchant)],
        data: amount(over.value ?? BigInt(209_000_000)),
      },
    ],
  };
}

const expect = { token, recipients: [merchant], minAmount: BigInt(209_000_000) };

test("a confirmed aUSDC transfer to the merchant for the full amount proves payment", () => {
  const r = provesPayment(receipt(), expect);
  assert.equal(r.ok, true);
  assert.equal(r.ok && r.from, payer.toLowerCase());
});

test("no receipt yet means not paid", () => {
  assert.equal(provesPayment(null, expect).ok, false);
});

test("a failed transaction does not count", () => {
  assert.equal(provesPayment(receipt({ status: "0x0" }), expect).ok, false);
});

test("sending less than the invoice amount does not count", () => {
  assert.equal(provesPayment(receipt({ value: BigInt(208_999_999) }), expect).ok, false);
});

test("a transfer to someone else does not count", () => {
  assert.equal(provesPayment(receipt({ to: payer }), expect).ok, false);
});

test("a different token does not count", () => {
  assert.equal(provesPayment(receipt({ logToken: "0x1111111111111111111111111111111111111111" }), expect).ok, false);
});

test("a transaction with no transfer at all does not count", () => {
  assert.equal(provesPayment(receipt({ logs: [] }), expect).ok, false);
});

test("a transfer to the saved payout address counts", () => {
  const payout = "0x2222222222222222222222222222222222222222";
  assert.equal(provesPayment(receipt({ to: payout }), { ...expect, recipients: [merchant, payout] }).ok, true);
});
