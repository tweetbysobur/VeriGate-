"use client";

import { useEffect, useState } from "react";
import { useWallet } from "@/components/pay/useWallet";
import { shortAddr } from "@/lib/demo";
import { monadConfig } from "@/lib/web3/monad";
import { Panel, PanelHead, Row, Status } from "@/components/ui";

interface Readiness {
  checked: boolean;
  verified: boolean;
  tier?: string;
  sandbox: boolean;
}

async function checkApassStatus(address: string): Promise<Omit<Readiness, "checked">> {
  try {
    const res = await fetch("/api/apass/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chain: "monad", address }),
    });
    const data = await res.json();
    return { verified: data.status === "verified", tier: data.tier, sandbox: Boolean(data.sandbox) };
  } catch {
    return { verified: false, sandbox: false };
  }
}

/** Can the connected wallet pay through VeriGate right now? */
export function PaymentReadinessCard() {
  const wallet = useWallet();
  const [status, setStatus] = useState<Readiness>({ checked: false, verified: false, sandbox: false });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let live = true;
    async function run() {
      if (!wallet.account) {
        setStatus({ checked: false, verified: false, sandbox: false });
        return;
      }
      setLoading(true);
      const r = await checkApassStatus(wallet.account);
      if (!live) return;
      setStatus({ checked: true, ...r });
      setLoading(false);
    }
    run();
    return () => {
      live = false;
    };
  }, [wallet.account]);

  const ready = status.checked && status.verified;

  return (
    <Panel>
      <PanelHead
        title="Ready to pay"
        aside={
          loading ? (
            <Status tone="idle">Checking</Status>
          ) : !wallet.account ? (
            <Status tone="idle">Connect a wallet</Status>
          ) : ready ? (
            <Status tone="success">Ready</Status>
          ) : (
            <Status tone="warning">Needs an A-Pass</Status>
          )
        }
      />
      <dl className="divide-y divide-line-soft px-5 py-1">
        <Row label="Wallet">
          {wallet.account ? <span className="num">{shortAddr(wallet.account)}</span> : <span className="text-ink-3">Not connected</span>}
        </Row>
        <Row label="A-Pass">
          {!status.checked ? (
            <span className="text-ink-3">-</span>
          ) : status.verified ? (
            <Status tone="success">Verified{status.tier ? `, tier ${status.tier}` : ""}</Status>
          ) : (
            <span className="text-ink-3">None on this wallet</span>
          )}
        </Row>
        <Row label="Network">{monadConfig().name}</Row>
      </dl>
      {status.checked && status.sandbox && (
        <p className="border-t border-line-soft px-5 py-3.5 text-[13px] leading-relaxed text-ink-3">
          This runs on the Cleanverse sandbox, which verifies every test wallet. In production an A-Pass needs real KYC.
        </p>
      )}
    </Panel>
  );
}
