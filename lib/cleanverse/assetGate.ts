/**
 * Gate 2: the asset check. Pure, so it can be tested without Cleanverse.
 *
 * It fails closed. If the A-Token's rules cannot be read, or Cleanverse returns
 * no rule for the token, the payment stops here and no funds move. It never
 * passes a payment on the assumption that someone else will check later.
 */

export interface AtokenRule {
  min_tier?: number | string;
  allowed_group?: string;
}

export interface AssetGateResult {
  ok: boolean;
  title: string;
  detail: string;
}

export function assetGate(
  symbol: string,
  read: { rules: { rules?: AtokenRule[] } } | { error: unknown },
): AssetGateResult {
  if ("error" in read) {
    return {
      ok: false,
      title: "Asset rules could not be checked",
      detail: `VeriGate could not read the ${symbol} rules from Cleanverse, so the payment stopped. No funds moved. Try again in a moment.`,
    };
  }
  const rule = read.rules.rules?.[0];
  if (!rule) {
    return {
      ok: false,
      title: "No asset rule found",
      detail: `Cleanverse returned no rule for ${symbol}, so the payment stopped. No funds moved.`,
    };
  }
  return {
    ok: true,
    title: "Asset rules met",
    detail: `${symbol} rule: tier above ${rule.min_tier ?? 0}${rule.allowed_group ? ", group " + rule.allowed_group : ""}`,
  };
}
