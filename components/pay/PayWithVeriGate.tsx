"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Chain, Persona } from "@/lib/cleanverse/types";
import { PERSONAS } from "@/lib/cleanverse/mock";
import { fmtUsd, isLikelyAddress, shortAddr } from "@/lib/demo";
import {
  ensureChain,
  monadConfig,
  sendAtokenTransfer,
  settlementAtoken,
  waitForReceipt,
  walletErrorMessage,
} from "@/lib/web3/monad";
import { Note, Row, Status, Spinner, btnPrimary, linkText } from "@/components/ui";
import { PayModal } from "./PayModal";
import { useWallet } from "./useWallet";

const PERSONA_ORDER: Persona[] = ["verified", "no-apass", "frozen", "low-tier"];

const SAMPLE_WALLETS: { label: string; address: string }[] = [
  { label: "A-Pass wallet", address: "0x888895E314BF33CEeBCF5320279061aed3a5E2bd" },
  { label: "No A-Pass", address: "0x9bD2A7c41E0fF5630aB81C229d4477e5e2C1a8F0" },
];

export function PayWithVeriGate({
  amount,
  currency,
  merchant,
  mode = "mock",
  invoiceId,
  invoiceItem,
}: {
  amount: number;
  currency: string;
  merchant: string;
  mode?: "mock" | "live";
  invoiceId?: string;
  invoiceItem?: string;
}) {
  const live = mode === "live";
  const wallet = useWallet();
  const chain: Chain = "monad";
  const [persona, setPersona] = useState<Persona>("verified");
  const [address, setAddress] = useState("");
  const [open, setOpen] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  // Inline A-Pass status for the active wallet (live mode).
  type ApassStatus = "verified" | "none" | "restricted" | "unknown";
  const [apass, setApass] = useState<{
    checking: boolean;
    status: ApassStatus | null;
    tier?: string;
  }>({ checking: false, status: null });

  // Customer = connected wallet (live) > manual address (live) > persona (mock).
  const customer = live
    ? wallet.account ?? address.trim()
    : PERSONAS[persona].address;

  // Real on-chain settlement only when a wallet is connected (Monad-only app).
  const canSettleReal = live && !!wallet.account;

  // In LIVE mode: require wallet connection + A-Pass for real settlement
  // In DEMO mode: allow any persona/address
  const canPay = live
    ? !!wallet.account && apass.status === "verified"  // Must have wallet + verified A-Pass
    : true;

  useEffect(() => {
    if (!live || !customer || !isLikelyAddress(chain, customer)) {
      setApass({ checking: false, status: null });
      return;
    }
    let cancelled = false;
    setApass((s) => ({ ...s, checking: true }));
    const t = setTimeout(async () => {
      try {
        const res = await fetch("/api/apass/status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chain, address: customer }),
        });
        const j = await res.json();
        if (!cancelled)
          setApass({ checking: false, status: j.status ?? "unknown", tier: j.tier });
      } catch {
        if (!cancelled) setApass({ checking: false, status: null });
      }
    }, 500);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [live, chain, customer]);

  const settleOnChain = useCallback(async () => {
    const cfg = monadConfig();
    try {
      await ensureChain(cfg);
    } catch (e) {
      throw new Error(walletErrorMessage(e));
    }

    // Fetch the merchant's payout address from settings
    let payoutAddress = merchant;
    try {
      const res = await fetch("/api/merchant/settings");
      const data = await res.json();
      if (data.ok && data.result.payoutAddress) {
        payoutAddress = data.result.payoutAddress;
      }
    } catch (e) {
      // Fallback to default merchant address if fetch fails
      console.warn("Failed to fetch payout address, using default:", e);
    }

    const { address: token, decimals } = settlementAtoken();
    const txHash = await sendAtokenTransfer({
      from: wallet.account!,
      token,
      to: payoutAddress,
      amount,
      decimals,
    });
    const receipt = await waitForReceipt(txHash);
    if (!receipt.success) {
      throw new Error(
        "The transfer was reverted on Monad. Either a compliance rule refused it or the wallet does not hold enough aUSDC.",
      );
    }
    return { txHash, blockNumber: receipt.blockNumber };
  }, [wallet.account, merchant, amount]);

  return (
    <div className="space-y-4">
      {live ? (
        <div className="space-y-3">
          {wallet.account ? (
            <div className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface-2 px-3.5 py-2.5 text-[14px]">
              <span className="num text-ink">{shortAddr(wallet.account)}</span>
              <button onClick={wallet.disconnect} className={`text-[13px] ${linkText}`}>
                Disconnect
              </button>
            </div>
          ) : wallet.hasWallet ? (
            <button onClick={wallet.connect} disabled={wallet.connecting} className={`${btnPrimary} w-full`}>
              {wallet.connecting ? "Connecting" : "Connect wallet to pay"}
            </button>
          ) : (
            <Note>
              No browser wallet found. Open this page in your wallet&apos;s own browser, such as MetaMask Mobile, or
              install a wallet that supports Monad.
            </Note>
          )}

          {!wallet.account &&
            (!showPreview ? (
              <button onClick={() => setShowPreview(true)} className={`text-[13px] ${linkText}`}>
                Check an address for an A-Pass
              </button>
            ) : (
              <label className="block">
                <span className="flex items-center justify-between gap-3 text-[13px] text-ink-2">
                  Wallet address
                  <span className="text-ink-3">Check only, nothing is paid</span>
                </span>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="0x..."
                  spellCheck={false}
                  autoComplete="off"
                  aria-invalid={Boolean(address) && !isLikelyAddress(chain, address)}
                  className={`input num mt-1.5 ${address && !isLikelyAddress(chain, address) ? "border-danger" : ""}`}
                />
                <span className="mt-2 flex flex-wrap gap-3">
                  {SAMPLE_WALLETS.map((s) => (
                    <button key={s.label} type="button" onClick={() => setAddress(s.address)} className={`text-[13px] ${linkText}`}>
                      Try: {s.label}
                    </button>
                  ))}
                </span>
              </label>
            ))}
        </div>
      ) : (
        <fieldset>
          <legend className="text-[13px] text-ink-2">Simulated payer</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {PERSONA_ORDER.map((p) => {
              const sel = p === persona;
              return (
                <button
                  key={p}
                  type="button"
                  aria-pressed={sel}
                  onClick={() => setPersona(p)}
                  className={`rounded-md border px-3 py-2.5 text-left transition-colors ${
                    sel ? "border-brand bg-brand-soft" : "border-line bg-surface hover:border-ink-3"
                  }`}
                >
                  <span className="block text-[14px] font-medium text-ink">{PERSONAS[p].label}</span>
                  <span className="mt-0.5 block text-[12px] leading-snug text-ink-3">{PERSONAS[p].description}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <dl className="border-y border-line-soft">
        <Row label="Network">{monadConfig().name}</Row>
        {live && (
          <Row label="A-Pass">
            {apass.checking ? (
              <span className="inline-flex items-center gap-2 text-ink-3"><Spinner className="size-3.5" /> Checking</span>
            ) : apass.status === "verified" ? (
              <Status tone="success">Verified{apass.tier ? `, tier ${apass.tier}` : ""}</Status>
            ) : apass.status === "none" ? (
              <Status tone="danger">None on this wallet</Status>
            ) : apass.status === "restricted" ? (
              <Status tone="danger">Frozen or below the tier rule</Status>
            ) : (
              <span className="text-ink-3">-</span>
            )}
          </Row>
        )}
      </dl>

      {wallet.error && <p className="text-[13px] text-danger" role="alert">{wallet.error}</p>}

      {live && (apass.status === "none" || apass.status === "restricted") && (
        <Note tone="danger">
          {apass.status === "none"
            ? "This wallet needs an A-Pass before it can pay. Getting one takes a few minutes."
            : `This A-Pass is frozen or its tier is below what aUSDC requires${apass.tier ? ` (tier ${apass.tier})` : ""}.`}{" "}
          {apass.status === "none" && (
            <Link href="/get-apass" className={linkText}>
              Get an A-Pass
            </Link>
          )}
        </Note>
      )}

      <button onClick={() => setOpen(true)} disabled={!canPay} className={`${btnPrimary} w-full`}>
        Pay {fmtUsd(amount)} {currency === "USDC" ? "in aUSDC" : currency}
      </button>
      <p className="text-center text-[13px] text-ink-3">
        {live && !canSettleReal
          ? "Connect a wallet with an A-Pass to pay."
          : "No funds move until every check passes."}
      </p>

      {canPay && (
        <PayModal
          open={open}
          onClose={() => setOpen(false)}
          chain={chain}
          persona={live ? "verified" : persona}
          customer={customer}
          merchant={merchant}
          amount={amount}
          currency={currency}
          mode={mode}
          settleOnChain={canSettleReal ? settleOnChain : undefined}
          invoiceId={invoiceId}
          invoiceItem={invoiceItem}
        />
      )}
    </div>
  );
}
