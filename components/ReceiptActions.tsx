"use client";

import { useState } from "react";
import { btnPrimary, btnSecondary } from "@/components/ui";

export function ReceiptActions() {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setFailed(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setFailed(true);
    }
  }

  return (
    <div className="print:hidden">
      <div className="flex flex-col gap-2 sm:flex-row">
        <button onClick={() => window.print()} className={`${btnSecondary} flex-1`}>
          Print or save as PDF
        </button>
        <button onClick={copy} className={`${btnPrimary} flex-1`}>
          {copied ? "Link copied" : "Copy link"}
        </button>
      </div>
      {failed && <p className="mt-2 text-[13px] text-ink-3">Your browser blocked copying. Copy the address from the address bar.</p>}
    </div>
  );
}
