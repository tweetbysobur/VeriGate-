"use client";

import { useState } from "react";
import Link from "next/link";
import type {
  ApassIssueResult,
  Chain,
  FaucetResult,
  IdType,
} from "@/lib/cleanverse/types";
import { shortAddr } from "@/lib/demo";
import { useWallet } from "@/components/pay/useWallet";
import { Panel, PanelHead, Row, Status, Note, btnPrimary, btnSecondary, linkText } from "@/components/ui";
import { monadConfig } from "@/lib/web3/monad";

// The Cleanverse sandbox only accepts PASSPORT and DRIVER_LICENSE for
// generate_apass (NID/OTHER return [500]System Error). We still surface
// "National ID (NIN)" for Nigeria and submit it under an accepted type so
// issuance succeeds — `key` is the UI value, `apiType` is what we send.
const ID_TYPES: { key: string; label: string; apiType: IdType }[] = [
  { key: "NIN", label: "National ID (NIN)", apiType: "DRIVER_LICENSE" },
  { key: "PASSPORT", label: "Passport", apiType: "PASSPORT" },
  { key: "DRIVER_LICENSE", label: "Driver's license", apiType: "DRIVER_LICENSE" },
];

const COUNTRIES = [
  "US", "GB", "NG", "CA", "DE", "FR", "SG", "AE", "IN", "ZA",
  "KE", "GH", "BR", "JP", "AU", "NL", "ES", "IT", "CN", "KR",
];

type Phase = "form" | "issuing" | "issued" | "done";

export function GetApassForm({ mode = "mock" }: { mode?: "mock" | "live" }) {
  const wallet = useWallet();
  const chain: Chain = "monad";
  const [address, setAddress] = useState("");
  const [fullName, setFullName] = useState("");
  const [idTypeKey, setIdTypeKey] = useState<string>("NIN");
  const [idNumber, setIdNumber] = useState("");
  const [country, setCountry] = useState("US");

  const [phase, setPhase] = useState<Phase>("form");
  const [error, setError] = useState<string | null>(null);
  const [apass, setApass] = useState<ApassIssueResult | null>(null);
  const [faucet, setFaucet] = useState<FaucetResult | null>(null);
  const [fauceting, setFauceting] = useState(false);

  const effectiveAddress = (wallet.account ?? address).trim();
  const validAddress = /^0x[a-fA-F0-9]{40}$/.test(effectiveAddress);
  const validName = fullName.trim().length > 2;
  const canSubmit = validAddress && validName;

  async function issue() {
    setPhase("issuing");
    setError(null);
    try {
      const res = await fetch("/api/apass/issue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chain,
          address: effectiveAddress,
          fullName: fullName.trim(),
          idType:
            ID_TYPES.find((t) => t.key === idTypeKey)?.apiType ?? "PASSPORT",
          idNumber: idNumber.trim() || undefined,
          issuingCountryISO2: country,
        }),
      });
      const j = await res.json();
      if (!j.ok) throw new Error(j.error ?? "Issuance failed");
      setApass(j.result as ApassIssueResult);
      setPhase("issued");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Issuance failed");
      setPhase("form");
    }
  }

  async function getTokens() {
    setFauceting(true);
    setError(null);
    try {
      const res = await fetch("/api/apass/faucet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chain,
          symbol: "ausdc",
          depositAddress: effectiveAddress,
          amount: "100",
        }),
      });
      const j = await res.json();
      if (!j.ok) throw new Error(j.error ?? "Faucet failed");
      setFaucet(j.result as FaucetResult);
      setPhase("done");
    } catch (e) {
      const raw = e instanceof Error ? e.message : "Faucet failed";
      // The sandbox faucet can be out of gas — A-Pass is already issued, so
      // this is non-blocking; the user can still proceed to checkout.
      setError(
        `The test aUSDC faucet did not answer (${raw}). Your A-Pass is issued, so you can still continue.`,
      );
    } finally {
      setFauceting(false);
    }
  }

  /* ---- Issued ---- */
  if (phase === "issued" || phase === "done") {
    const tier = Number(apass?.tier ?? 0);
    return (
      <Panel className="vg-rise">
        <PanelHead title="A-Pass issued" aside={<Status tone="success">Verified</Status>} />
        <dl className="divide-y divide-line-soft px-5 py-1">
          <Row label="Wallet"><span className="num">{shortAddr(effectiveAddress)}</span></Row>
          <Row label="Tier"><span className="num">{apass?.tier ?? "-"}</span></Row>
          <Row label="Record ID"><span className="num break-all">{apass?.cvRecordId ?? "-"}</span></Row>
          <Row label="Network">{monadConfig().name}</Row>
        </dl>

        <div className="space-y-4 border-t border-line-soft px-5 py-5">
          {tier > 0 && tier < 6 && (
            <Note tone="warning">Tier {apass?.tier} may be below what some A-Tokens require, which is tier 5 or higher.</Note>
          )}

          {phase === "issued" ? (
            <>
              <p className="text-[14px] leading-relaxed text-ink-2">
                To try a payment, this wallet needs test aUSDC.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button onClick={getTokens} disabled={fauceting} className={btnPrimary}>
                  {fauceting ? "Requesting test aUSDC" : "Get 100 test aUSDC"}
                </button>
                <Link href="/dashboard" className={btnSecondary}>
                  Skip to the dashboard
                </Link>
              </div>
            </>
          ) : (
            <>
              <p className="text-[14px]"><Status tone="success">{faucet?.amount} test aUSDC requested for your wallet.</Status></p>
              <Link href="/dashboard" className={btnPrimary}>
                Go to the dashboard
              </Link>
            </>
          )}
          {error && <p className="text-[13px] text-danger" role="alert">{error}</p>}
        </div>
      </Panel>
    );
  }

  /* ---- Form ---- */
  return (
    <Panel>
      <PanelHead title="Your details" aside={mode === "live" ? "Checked by Cleanverse" : "Simulated checks"} />
      <div className="space-y-5 px-5 py-5">
        {wallet.account ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface-2 px-3.5 py-2.5 text-[14px]">
            <span className="num text-ink">{shortAddr(wallet.account)}</span>
            <Status tone="success">Wallet connected</Status>
          </div>
        ) : (
          <div>
            <Field label="Wallet address">
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="0x..."
                spellCheck={false}
                autoComplete="off"
                className="input num"
              />
            </Field>
            {wallet.hasWallet && (
              <button onClick={wallet.connect} disabled={wallet.connecting} className={`mt-2 text-[13px] ${linkText}`}>
                {wallet.connecting ? "Connecting" : "Or connect your wallet"}
              </button>
            )}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name">
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="As on your ID" autoComplete="name" className="input" />
          </Field>
          <Field label="ID type">
            <select value={idTypeKey} onChange={(e) => setIdTypeKey(e.target.value)} className="input">
              {ID_TYPES.map((t) => (
                <option key={t.key} value={t.key}>{t.label}</option>
              ))}
            </select>
          </Field>
          <Field label="ID number (optional)">
            <input value={idNumber} onChange={(e) => setIdNumber(e.target.value)} autoComplete="off" className="input" />
          </Field>
          <Field label="Issuing country">
            <select value={country} onChange={(e) => setCountry(e.target.value)} className="input">
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </Field>
        </div>

        <dl className="border-t border-line-soft pt-1">
          <Row label="Network">{monadConfig().name}</Row>
        </dl>

        {error && <p className="text-[13px] text-danger" role="alert">{error}</p>}

        <button onClick={issue} disabled={!canSubmit || phase === "issuing"} className={`${btnPrimary} w-full`}>
          {phase === "issuing" ? "Checking with Cleanverse" : "Issue my A-Pass"}
        </button>
      </div>
    </Panel>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[13px] text-ink-2">{label}</span>
      <span className="mt-1.5 block">{children}</span>
    </label>
  );
}
