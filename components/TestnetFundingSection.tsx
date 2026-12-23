"use client";

import { useState } from "react";
import { useWallet } from "@/components/pay/useWallet";
import { MONAD_GAS_FAUCET } from "@/lib/demo";
import { Panel, PanelHead, btnSmall, Status } from "@/components/ui";

/** Test funds for the connected wallet: MON for gas from Monad's faucet, aUSDC from Cleanverse's. */
export function TestnetFundingSection() {
  const wallet = useWallet();
  const [requesting, setRequesting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  async function requestAusdc() {
    if (!wallet.account) return;
    setRequesting(true);
    setResult(null);
    try {
      const res = await fetch("/api/apass/faucet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chain: "monad", symbol: "ausdc", depositAddress: wallet.account, amount: "100" }),
      });
      const data = await res.json();
      setResult(
        data.ok
          ? { ok: true, text: "Requested 100 test aUSDC. It can take a minute to reach your wallet." }
          : { ok: false, text: data.error ?? "The faucet did not accept the request. Try again later." },
      );
    } catch {
      setResult({ ok: false, text: "The faucet could not be reached. Try again later." });
    } finally {
      setRequesting(false);
    }
  }

  if (!wallet.account) return null;

  return (
    <Panel>
      <PanelHead title="Test funds" />
      <div className="space-y-4 px-5 py-4">
        <p className="text-[14px] leading-relaxed text-ink-2">
          A test payment needs MON for gas and aUSDC to pay with.
        </p>
        <div className="flex flex-wrap gap-2">
          <a href={MONAD_GAS_FAUCET} target="_blank" rel="noopener noreferrer" className={btnSmall}>
            Get MON from Monad&apos;s faucet
          </a>
          <button onClick={requestAusdc} disabled={requesting} className={btnSmall}>
            {requesting ? "Requesting" : "Request 100 test aUSDC"}
          </button>
        </div>
        {result && (
          <p className="text-[13px]" role="status">
            <Status tone={result.ok ? "success" : "danger"}>{result.text}</Status>
          </p>
        )}
      </div>
    </Panel>
  );
}
