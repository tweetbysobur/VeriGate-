"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Chain, PaymentStepId, Persona } from "@/lib/cleanverse/types";
import { MONAD_GAS_FAUCET, chainMeta, fmtUsd, shortAddr } from "@/lib/demo";
import { btnPrimary, btnSecondary, linkText, Note, Row, Spinner } from "@/components/ui";
import { Logo } from "@/components/Logo";
import { recordLocal, newTxnId } from "@/lib/localLedger";
import { Receipt, type ReceiptData } from "./Receipt";
import { StepRow } from "./StepRow";
import {
  STEP_DEFS,
  callStep,
  initialSteps,
  type StepState,
} from "./pipeline";

type Phase = "review" | "running" | "success" | "failed";

/** Record the payment outcome — browser ledger (reliable) + best-effort server. */
function recordAttempt(body: {
  customer: string;
  chain: Chain;
  amount: number;
  currency: string;
  status: "settled" | "blocked";
  blockReason?: string;
  apassTier?: string;
  txHash?: string;
  onChain?: boolean;
  receipt?: { fileName: string; downloadUrl: string };
}) {
  // Browser ledger — always works for the user's own activity (no KV needed).
  recordLocal({
    id: newTxnId(),
    createdAt: Math.floor(Date.now() / 1000),
    ...body,
  });
  // Server ledger — best effort (durable cross-device once Vercel KV is added).
  fetch("/api/attempts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => {});
}

interface Props {
  open: boolean;
  onClose: () => void;
  chain: Chain;
  persona: Persona;
  customer: string;
  merchant: string;
  amount: number;
  currency: string;
  mode?: "mock" | "live";
  /** When set, the settle step performs a real on-chain transfer via the wallet. */
  settleOnChain?: () => Promise<{ txHash: string; blockNumber?: number }>;
  /** When set, a successful payment marks this invoice paid. */
  invoiceId?: string;
  invoiceItem?: string;
}

export function PayModal({
  open,
  onClose,
  chain,
  persona,
  customer,
  merchant,
  amount,
  currency,
  mode = "mock",
  settleOnChain,
  invoiceId,
  invoiceItem,
}: Props) {
  const realSettle = typeof settleOnChain === "function";
  const [phase, setPhase] = useState<Phase>("review");
  const [steps, setSteps] = useState<StepState[]>(initialSteps);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [netError, setNetError] = useState<string | null>(null);
  const [invoiceError, setInvoiceError] = useState<string | null>(null);
  const runningRef = useRef(false);
  const meta = chainMeta(chain);

  const reset = useCallback(() => {
    setPhase("review");
    setSteps(initialSteps());
    setReceipt(null);
    setNetError(null);
    setInvoiceError(null);
    runningRef.current = false;
  }, []);

  // Reset whenever the modal is (re)opened.
  useEffect(() => {
    if (open) reset();
  }, [open, reset]);

  // Close on Escape (except mid-run).
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && phase !== "running") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, phase, onClose]);

  const patch = (id: PaymentStepId, next: Partial<StepState>) =>
    setSteps((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...next } : s)),
    );

  async function run() {
    if (runningRef.current) return;
    runningRef.current = true;
    setNetError(null);
    setPhase("running");
    setSteps(initialSteps());

    let txHash = "0x0";
    let blockNumber: number | undefined;
    let apassTier: string | undefined;
    let report: { fileName: string; downloadUrl: string } | undefined;
    try {
      for (const def of STEP_DEFS) {
        // Real on-chain settlement via the connected wallet (Monad).
        if (def.id === "settle" && realSettle && settleOnChain) {
          patch("settle", {
            status: "running",
            title: "Settling on Monad",
            detail: "Confirm the transfer in your wallet.",
            source: "live",
          });
          try {
            const res = await settleOnChain();
            txHash = res.txHash;
            blockNumber = res.blockNumber;
            patch("settle", {
              status: "passed",
              title: "Settled on Monad",
              detail: `aUSDC transferred${res.blockNumber ? `, block ${res.blockNumber.toLocaleString()}` : ""}`,
              source: "live",
              payload: { txHash: res.txHash, blockNumber: res.blockNumber },
            });
          } catch (e) {
            const reason =
              e instanceof Error ? e.message : "Wallet transaction failed.";
            patch("settle", {
              status: "failed",
              title: "Settlement failed",
              detail: reason,
              source: "live",
            });
            recordAttempt({
              customer,
              chain,
              amount,
              currency,
              status: "blocked",
              blockReason: "Settlement failed",
              apassTier,
            });
            setPhase("failed");
            runningRef.current = false;
            return;
          }
          continue;
        }

        patch(def.id, { status: "running" });
        const out = await callStep({
          step: def.id,
          chain,
          persona,
          address: customer,
          amount: String(amount),
          merchant,
          txHash,
          realSettle,
        });

        if (def.id === "settle" && out.txHash) txHash = out.txHash;

        if (!out.ok) {
          patch(def.id, {
            status: "failed",
            title: out.title,
            detail: out.detail,
            payload: out.payload,
            source: out.source,
            action: out.action,
          });
          recordAttempt({
            customer,
            chain,
            amount,
            currency,
            status: "blocked",
            blockReason: out.title,
            apassTier,
          });
          setPhase("failed");
          runningRef.current = false;
          return;
        }

        if (def.id === "identity") {
          apassTier = out.detail.match(/tier (\d+)/i)?.[1];
        }

        patch(def.id, {
          status: "passed",
          title: out.title,
          detail: out.detail,
          payload: out.payload,
          source: out.source,
        });

        if (def.id === "audit" && out.report) {
          report = out.report;
          setReceipt({
            amount,
            currency,
            chain,
            customer,
            merchant,
            txHash,
            report: out.report,
            apassTier,
            assetSymbol: "aUSDC",
            invoiceId,
            onChain: realSettle && txHash !== "0x0",
            blockNumber,
            settledAt: Math.floor(Date.now() / 1000),
          });
        }
      }
      recordAttempt({
        customer,
        chain,
        amount,
        currency,
        status: "settled",
        apassTier,
        txHash: txHash !== "0x0" ? txHash : undefined,
        onChain: realSettle && txHash !== "0x0",
        receipt: report,
      });

      // Mark invoice as paid and ensure it persists
      if (invoiceId) {
        try {
          const res = await fetch(`/api/invoices/${invoiceId}/pay`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              customer,
              apassTier,
              txHash: txHash !== "0x0" ? txHash : undefined,
              onChain: realSettle && txHash !== "0x0",
              receipt: report,
              item: invoiceItem,
              amount,
              currency,
              chain,
            }),
          });
          if (!res.ok) {
            const j = await res.json().catch(() => ({}));
            setInvoiceError(j.error ?? "The server did not accept the payment.");
          }
        } catch {
          setInvoiceError("The server could not be reached.");
        }
      }
      setPhase("success");
    } catch (err) {
      setNetError(err instanceof Error ? err.message : "Network error");
      setPhase("failed");
    } finally {
      runningRef.current = false;
    }
  }

  if (!open) return null;

  const failed = steps.find((s) => s.status === "failed");
  const isSettle = failed?.id === "settle";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center sm:p-4"
      onClick={() => phase !== "running" && onClose()}
    >
      <div
        className="vg-rise flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[14px] bg-surface shadow-[0_24px_64px_-24px_rgba(20,21,26,0.45)] sm:rounded-[12px]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pay-title"
      >
        <div className="flex items-center justify-between border-b border-line-soft px-5 py-4">
          <Logo size={22} />
          <span className="text-[13px] text-ink-3">{mode === "live" ? meta.name : `${meta.name}, simulated`}</span>
        </div>

        <div className="border-b border-line-soft px-5 py-4">
          <p id="pay-title" className="text-[13px] text-ink-3">
            Paying <span className="num">{merchant && shortAddr(merchant)}</span>
          </p>
          <p className="num mt-1 text-[26px] font-medium leading-none tracking-tight text-ink">
            {fmtUsd(amount)} <span className="text-[15px] text-ink-2">{currency === "USDC" ? "aUSDC" : currency}</span>
          </p>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4" aria-live="polite">
          {phase === "review" ? (
            <ReviewPanel customer={customer} chain={chain} />
          ) : phase === "success" && receipt ? (
            <>
              <Receipt data={receipt} />
              {invoiceError && (
                <div className="mt-4">
                  <Note tone="warning">
                    The payment went through, but the invoice was not marked paid: {invoiceError}
                  </Note>
                </div>
              )}
            </>
          ) : (
            <>
              <ol>
                {STEP_DEFS.map((def, i) => (
                  <StepRow key={def.id} def={def} state={steps[i]} n={i + 1} />
                ))}
              </ol>
              {phase === "failed" && (
                <div className="mt-3">
                  <Note tone="danger">
                    <span className="font-medium text-danger">
                      {netError ? "The payment could not finish." : isSettle ? "The transfer did not go through." : "A check stopped this payment."}
                    </span>{" "}
                    {netError ??
                      (isSettle
                        ? failed?.detail ?? "No funds moved."
                        : "No funds moved. A payment stops at the first check that fails.")}
                    {isSettle && (
                      <span className="mt-2 flex flex-wrap gap-4">
                        <a href={MONAD_GAS_FAUCET} target="_blank" rel="noopener noreferrer" className={linkText}>
                          Get test MON for gas
                        </a>
                        <a href="/get-apass" className={linkText}>
                          Get test aUSDC
                        </a>
                      </span>
                    )}
                  </Note>
                </div>
              )}
            </>
          )}
        </div>

        <div className="border-t border-line-soft px-5 py-4">
          {phase === "review" && (
            <button onClick={run} className={`${btnPrimary} w-full`}>
              Run checks and pay
            </button>
          )}
          {phase === "running" && (
            <button disabled className={`${btnPrimary} w-full`}>
              <Spinner className="size-4 border-white/40 border-t-white" />
              Checking
            </button>
          )}
          {phase === "failed" && (
            <div className="flex gap-2">
              <button onClick={onClose} className={`${btnSecondary} flex-1`}>
                Close
              </button>
              <button onClick={run} className={`${btnPrimary} flex-1`}>
                Try again
              </button>
            </div>
          )}
          {phase === "success" && (
            <button onClick={onClose} className={`${btnSecondary} w-full`}>
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function ReviewPanel({ customer, chain }: { customer: string; chain: Chain }) {
  return (
    <div>
      <p className="text-[14px] leading-relaxed text-ink-2">
        Five checks run in order. If one fails, the payment stops and no funds move.
      </p>
      <ol className="mt-3">
        {STEP_DEFS.map((s, i) => (
          <li key={s.id} className="grid grid-cols-[20px_minmax(0,1fr)] gap-2 border-t border-line-soft py-2.5 first:border-t-0">
            <span className="num pt-px text-[12px] text-ink-3">{i + 1}</span>
            <span>
              <span className="block text-[14px] text-ink">{s.label}</span>
              <span className="block text-[13px] text-ink-3">{s.blurb}</span>
            </span>
          </li>
        ))}
      </ol>
      <dl className="mt-2 divide-y divide-line-soft border-t border-line-soft">
        <Row label="Paying from"><span className="num">{shortAddr(customer)}</span></Row>
        <Row label="Network">{chainMeta(chain).name}</Row>
      </dl>
    </div>
  );
}
