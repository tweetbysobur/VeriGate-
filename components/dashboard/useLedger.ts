"use client";

import { useEffect, useState } from "react";
import type { PaymentRecord } from "@/lib/cleanverse/types";
import { listLocal } from "@/lib/localLedger";
import { mergeLedgers } from "@/lib/mergeLedgers";

async function fetchServerLedger(): Promise<PaymentRecord[]> {
  try {
    const res = await fetch("/api/attempts", { cache: "no-store" });
    if (!res.ok) return [];
    const data = (await res.json()) as { attempts?: PaymentRecord[] };
    return Array.isArray(data.attempts) ? data.attempts : [];
  } catch {
    return [];
  }
}

/** Every payment attempt: this browser's records first, then merged with the server ledger. null while loading. */
export function useLedger(): PaymentRecord[] | null {
  const [list, setList] = useState<PaymentRecord[] | null>(null);
  useEffect(() => {
    let cancelled = false;
    const local = listLocal();
    // Show this browser's records at once, then the merged list once the server answers.
    Promise.resolve().then(() => {
      if (!cancelled) setList(local);
    });
    fetchServerLedger().then((server) => {
      if (!cancelled) setList(mergeLedgers(server, local));
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return list;
}
