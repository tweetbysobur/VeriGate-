"use client";

import { fmtUsd } from "@/lib/demo";
import { useLedger } from "./useLedger";

/** Three figures from the payment ledger. Each appears only here. */
export function LedgerStats() {
  const list = useLedger();
  const settled = list?.filter((x) => x.status === "settled") ?? [];
  const blocked = list?.filter((x) => x.status === "blocked") ?? [];
  const volume = settled.reduce((s, x) => s + x.amount, 0);

  const stats = [
    { label: "Received", value: list ? fmtUsd(volume) : "-", note: "aUSDC, settled payments" },
    { label: "Settled payments", value: list ? String(settled.length) : "-", note: "Passed every check" },
    { label: "Stopped payments", value: list ? String(blocked.length) : "-", note: "Failed a check, nothing moved" },
  ];

  return (
    <dl className="grid divide-y divide-line-soft rounded-[10px] border border-line bg-surface sm:grid-cols-3 sm:divide-x sm:divide-y-0">
      {stats.map((s) => (
        <div key={s.label} className="flex items-baseline justify-between gap-4 px-5 py-4 sm:block">
          <dt className="text-[13px] text-ink-3">{s.label}</dt>
          <dd className="num text-[22px] font-medium tracking-tight text-ink sm:mt-1.5 sm:text-[26px]">{s.value}</dd>
          <dd className="hidden text-[12px] text-ink-3 sm:mt-1 sm:block">{s.note}</dd>
        </div>
      ))}
    </dl>
  );
}
