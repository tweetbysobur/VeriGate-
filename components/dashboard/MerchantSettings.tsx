"use client";

import { useEffect, useState } from "react";
import { Panel, PanelHead, btnPrimary, btnSecondary, linkText, Status } from "@/components/ui";

interface Settings {
  wallet: string;
  payoutAddress: string;
  name: string;
}

/** Where settled aUSDC is sent. */
export function MerchantSettings() {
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
    setSaving(true);
    try {
      const res = await fetch("/api/merchant/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payoutAddress: draft }),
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

  return (
    <Panel>
      <PanelHead title="Payout address" />
      <div className="space-y-3 px-5 py-4">
        <p className="text-[14px] leading-relaxed text-ink-2">Settled aUSDC is sent here on Monad.</p>
        {!settings ? (
          <p className="text-[14px] text-ink-3">-</p>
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
                {saving ? "Saving" : "Save address"}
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
