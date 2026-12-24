/**
 * Proof that a payout address change comes from the merchant's own wallet.
 *
 * The dashboard asks the merchant wallet to sign a plain-text message naming the
 * new address, the network and the time. The server checks that the signature
 * recovers to the merchant wallet, that the message is fresh, and that it is newer
 * than the last change it accepted, so an old signature cannot be replayed.
 *
 * No imports, so the browser, the server and the tests share one copy.
 */

/** A signed change is accepted for this long after it was made. */
export const PAYOUT_CHANGE_MAX_AGE_MS = 5 * 60 * 1000;
/** Allowed clock drift for a message stamped slightly in the future. */
export const PAYOUT_CHANGE_MAX_SKEW_MS = 60 * 1000;

export const ADDRESS_RE = /^0x[a-fA-F0-9]{40}$/;

export function payoutChangeMessage(p: {
  merchantWallet: string;
  payoutAddress: string;
  chainId: number;
  issuedAt: number;
}): string {
  return [
    "VeriGate payout address change",
    `Merchant wallet: ${p.merchantWallet.toLowerCase()}`,
    `New payout address: ${p.payoutAddress.toLowerCase()}`,
    `Chain ID: ${p.chainId}`,
    `Issued at: ${new Date(p.issuedAt).toISOString()}`,
  ].join("\n");
}

export type PayoutCheck =
  | { ok: true }
  | { ok: false; status: 400 | 401 | 409; error: string };

/**
 * Decide whether a payout change may be saved. `recover` returns the address that
 * signed `message`, or throws for a malformed signature.
 */
export function checkPayoutChange(input: {
  merchantWallet: string;
  payoutAddress: unknown;
  signature: unknown;
  issuedAt: unknown;
  chainId: number;
  now: number;
  lastIssuedAt: number | null;
  recover: (message: string, signature: string) => string;
}): PayoutCheck {
  const { merchantWallet, payoutAddress, signature, issuedAt, chainId, now, lastIssuedAt, recover } = input;

  if (typeof payoutAddress !== "string" || !ADDRESS_RE.test(payoutAddress)) {
    return { ok: false, status: 400, error: "Enter a full wallet address that starts with 0x." };
  }
  if (payoutAddress.toLowerCase() === merchantWallet.toLowerCase()) {
    return { ok: false, status: 400, error: "The payout address is already the merchant wallet." };
  }
  if (typeof signature !== "string" || !/^0x[0-9a-fA-F]+$/.test(signature)) {
    return { ok: false, status: 401, error: "Sign the change with the merchant wallet." };
  }
  if (typeof issuedAt !== "number" || !Number.isFinite(issuedAt)) {
    return { ok: false, status: 400, error: "The signed change has no time on it." };
  }
  if (issuedAt > now + PAYOUT_CHANGE_MAX_SKEW_MS || now - issuedAt > PAYOUT_CHANGE_MAX_AGE_MS) {
    return { ok: false, status: 401, error: "This signature has expired. Sign the change again." };
  }
  if (lastIssuedAt !== null && issuedAt <= lastIssuedAt) {
    return { ok: false, status: 409, error: "This signature was already used. Sign the change again." };
  }

  let signer: string;
  try {
    signer = recover(payoutChangeMessage({ merchantWallet, payoutAddress, chainId, issuedAt }), signature);
  } catch {
    return { ok: false, status: 401, error: "The signature could not be read." };
  }
  if (signer.toLowerCase() !== merchantWallet.toLowerCase()) {
    return { ok: false, status: 401, error: "Only the merchant wallet can change the payout address." };
  }
  return { ok: true };
}
