"use client";

import { useEffect, useState } from "react";
import { Panel, PanelHead, btnPrimary, btnSecondary, linkText, Status } from "@/components/ui";
import { useWallet } from "@/components/pay/useWallet";
import { payoutChangeMessage } from "@/lib/payoutAuth";
import { monadConfig, signMessage, walletErrorMessage } from "@/lib/web3/monad";
import { shortAddr } from "@/lib/demo";

interface Settings {
  wallet: string;
  payoutAddress: string;
  name: string;
}

/** Where settled aUSDC is sent. */
export function MerchantSettings() {
  const wallet = useWallet();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/merchant/settings")
      .then((r) => r.json())
      .then((data) => {
        if (data.ok) {
          setSettings(data.result);
          setDraft(data.result.payoutAddress);
        }
      })
      .catch(() => setMessage({ ok: false, text: "Could not load the payout address." }));
  }, []);

  async function save() {
    if (!/^0x[a-fA-F0-9]{40}$/.test(draft)) {
      setMessage({ ok: false, text: "Enter a full wallet address that starts with 0x." });
      return;
    }
    if (!settings || !wallet.account) return;
    setSaving(true);
    setMessage(null);
    try {
      // The merchant wallet signs the change, so nobody else can redirect payouts.
      const issuedAt = Date.now();
      const text = payoutChangeMessage({
        merchantWallet: settings.wallet,
        payoutAddress: draft,
        chainId: monadConfig().chainId,
        issuedAt,
      });
      let signature: string;
      try {
        signature = await signMessage(wallet.account, text);
      } catch (e) {
        setMessage({ ok: false, text: walletErrorMessage(e) });
        return;
      }
      const res = await fetch("/api/merchant/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payoutAddress: draft, signature, issuedAt }),
      });
      const data = await res.json();
      if (data.ok) {
        setSettings((s) => (s ? { ...s, payoutAddress: data.result.payoutAddress } : s));
        setEditing(false);
        setMessage({ ok: true, text: "Payout address saved." });
      } else {
        setMessage({ ok: false, text: data.error ?? "The address was not saved." });
      }
    } catch {
      setMessage({ ok: false, text: "The address was not saved." });
    } finally {
      setSaving(false);
    }
  }

  const isMerchant = Boolean(settings && wallet.account && wallet.account.toLowerCase() === settings.wallet.toLowerCase());

  return (
    <Panel>
      <PanelHead title="Payout address" />
      <div className="space-y-3 px-5 py-4">
        <p className="text-[14px] leading-relaxed text-ink-2">Settled aUSDC is sent here on Monad.</p>
        {!settings ? (
          <p className="text-[14px] text-ink-3">-</p>
        ) : editing && !isMerchant ? (
          <div className="space-y-3">
            <p className="text-[14px] leading-relaxed text-ink-2">
              Only the merchant wallet <span className="num">{shortAddr(settings.wallet)}</span> can change this. Connect
              it, then you sign the change.
            </p>
            <div className="flex gap-2">
              {wallet.hasWallet && !wallet.account && (
                <button onClick={wallet.connect} disabled={wallet.connecting} className={`${btnPrimary} flex-1`}>
                  {wallet.connecting ? "Connecting" : "Connect wallet"}
                </button>
              )}
              <button onClick={() => setEditing(false)} className={`${btnSecondary} flex-1`}>
                Cancel
              </button>
            </div>
            {wallet.account && (
              <p className="text-[13px]"><Status tone="danger">The connected wallet is not the merchant wallet.</Status></p>
            )}
          </div>
        ) : editing ? (
          <div className="space-y-3">
            <label className="block">
              <span className="text-[13px] text-ink-2">New payout address</span>
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value.trim())}
                placeholder="0x..."
                spellCheck={false}
                autoComplete="off"
                className="input num mt-1.5"
              />
            </label>
            <div className="flex gap-2">
              <button onClick={save} disabled={saving} className={`${btnPrimary} flex-1`}>
                {saving ? "Waiting for signature" : "Sign and save"}
              </button>
              <button
                onClick={() => {
                  setEditing(false);
                  setDraft(settings.payoutAddress);
                  setMessage(null);
                }}
                className={`${btnSecondary} flex-1`}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="num break-all rounded-md border border-line bg-surface-2 px-3.5 py-2.5 text-[13px] text-ink">
              {settings.payoutAddress}
            </p>
            <button onClick={() => setEditing(true)} className={`text-[13px] ${linkText}`}>
              Change address
            </button>
          </>
        )}
        {message && (
          <p className="text-[13px]" role="status">
            <Status tone={message.ok ? "success" : "danger"}>{message.text}</Status>
          </p>
        )}
      </div>
    </Panel>
  );
}
