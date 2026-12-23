"use client";

import Link from "next/link";
import { PaymentsTable } from "@/components/dashboard/PaymentsTable";
import { useLedger } from "@/components/dashboard/useLedger";
import { Panel, Spinner, btnSecondary } from "@/components/ui";

export function TransactionsClient() {
  const txns = useLedger();

  if (txns === null) {
    return (
      <Panel className="flex items-center gap-3 px-5 py-6 text-[14px] text-ink-3">
        <Spinner /> Loading payments
      </Panel>
    );
  }

  if (txns.length === 0) {
    return (
      <Panel className="px-5 py-6">
        <h2 className="text-[15px] font-semibold tracking-tight text-ink">No payments yet</h2>
        <p className="mt-1.5 max-w-[520px] text-[14px] leading-relaxed text-ink-2">
          Create an invoice on the dashboard and pay it from a wallet with an A-Pass. Each attempt shows here, settled
          or stopped, with its transaction and receipt.
        </p>
        <Link href="/dashboard" className={`${btnSecondary} mt-4`}>
          Go to the dashboard
        </Link>
      </Panel>
    );
  }

  return <PaymentsTable payments={txns} />;
}
