"use client";

import { useState } from "react";
import type { StepDef, StepState } from "./pipeline";
import { Spinner } from "@/components/ui";

function Marker({ status, n }: { status: StepState["status"]; n: number }) {
  if (status === "running") return <Spinner className="size-4" />;
  const tone =
    status === "passed" ? "bg-success" : status === "failed" ? "bg-danger" : "bg-idle";
  return (
    <span className="flex size-4 items-center justify-center">
      {status === "idle" ? (
        <span className="num text-[12px] text-ink-3">{n}</span>
      ) : (
        <span className={`size-2 rounded-full ${tone}`} />
      )}
    </span>
  );
}

const RESULT: Record<StepState["status"], { text: string; cls: string }> = {
  idle: { text: "", cls: "text-ink-3" },
  running: { text: "Checking", cls: "text-brand" },
  passed: { text: "Passed", cls: "text-success" },
  failed: { text: "Stopped", cls: "text-danger" },
};

/** One check in the payment, as a line: number, what is checked, what came back. */
export function StepRow({ def, state, n }: { def: StepDef; state: StepState; n: number }) {
  const [open, setOpen] = useState(false);
  const r = RESULT[state.status];

  return (
    <li className="border-t border-line-soft py-3 first:border-t-0">
      <div className="flex items-start gap-3">
        <span className="pt-0.5">
          <Marker status={state.status} n={n} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <p className={`text-[14px] font-medium ${state.status === "idle" ? "text-ink-2" : "text-ink"}`}>
              {state.title ?? def.label}
            </p>
            {r.text && <span className={`shrink-0 text-[13px] ${r.cls}`}>{r.text}</span>}
          </div>
          {(state.detail || state.status === "idle") && (
            <p className="mt-0.5 text-[13px] leading-relaxed text-ink-3">{state.detail ?? def.blurb}</p>
          )}

          {state.status === "failed" && state.action && (
            <a
              href={state.action.href}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex text-[13px] font-medium text-brand underline-offset-4 hover:underline"
            >
              {state.action.label}
            </a>
          )}

          {state.status !== "idle" && (
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-3">
              <span className="num">{def.endpoint}</span>
              {state.source === "simulated" && <span>Simulated</span>}
              {state.payload != null && (
                <button onClick={() => setOpen((o) => !o)} className="font-medium text-brand underline-offset-4 hover:underline">
                  {open ? "Hide response" : "Show response"}
                </button>
              )}
            </div>
          )}

          {open && state.payload != null && (
            <pre className="num mt-2 max-h-52 overflow-auto rounded-md border border-line bg-surface-2 p-3 text-[11.5px] leading-relaxed text-ink-2">
              {JSON.stringify(state.payload, null, 2)}
            </pre>
          )}
        </div>
      </div>
    </li>
  );
}
