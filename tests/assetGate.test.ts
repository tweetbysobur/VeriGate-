import { test } from "node:test";
import assert from "node:assert/strict";
import { assetGate } from "../lib/cleanverse/assetGate.ts";

test("a readable rule passes the asset check", () => {
  const r = assetGate("aUSDC", { rules: { rules: [{ min_tier: 5, allowed_group: "aa" }] } });
  assert.equal(r.ok, true);
});

test("the payment stops when the rules cannot be read", () => {
  const r = assetGate("aUSDC", { error: new Error("timeout") });
  assert.equal(r.ok, false);
});

test("the payment stops when Cleanverse returns no rule", () => {
  assert.equal(assetGate("aUSDC", { rules: { rules: [] } }).ok, false);
  assert.equal(assetGate("aUSDC", { rules: {} }).ok, false);
});
