import type { ReactNode } from "react";

// Shared building blocks for every page, so each screen reads as one product.

export const btnPrimary =
  "inline-flex h-11 items-center justify-center gap-2 rounded-md bg-brand px-5 text-[15px] font-medium text-white transition-colors hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-50";
export const btnSecondary =
  "inline-flex h-11 items-center justify-center gap-2 rounded-md border border-line bg-surface px-5 text-[15px] font-medium text-ink transition-colors hover:border-ink-3 disabled:cursor-not-allowed disabled:opacity-50";
export const btnSmall =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-line bg-surface px-3 text-[13px] font-medium text-ink transition-colors hover:border-ink-3 disabled:cursor-not-allowed disabled:opacity-50";
export const linkText = "font-medium text-brand underline-offset-4 hover:underline";

/** A white panel with a hairline border. */
export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-[10px] border border-line bg-surface ${className}`}>{children}</div>;
}

/** Panel heading row: a title and an optional note or action on the right. */
export function PanelHead({ title, aside }: { title: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-soft px-5 py-4">
      <h2 className="text-[15px] font-semibold tracking-tight text-ink">{title}</h2>
      {aside ? <div className="text-[13px] text-ink-3">{aside}</div> : null}
    </div>
  );
}

/** One label and value line, as on a receipt. Values that are figures use .num. */
export function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-[14px]">
      <dt className="shrink-0 text-ink-3">{label}</dt>
      <dd className="min-w-0 text-right text-ink">{children}</dd>
    </div>
  );
}

export type Tone = "success" | "danger" | "warning" | "brand" | "idle";
const DOT: Record<Tone, string> = {
  success: "bg-success",
  danger: "bg-danger",
  warning: "bg-warning",
  brand: "bg-brand",
  idle: "bg-idle",
};
const INK: Record<Tone, string> = {
  success: "text-success",
  danger: "text-danger",
  warning: "text-warning",
  brand: "text-brand",
  idle: "text-ink-3",
};

/** Status as plain text with a dot. */
export function Status({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-2 ${INK[tone]}`}>
      <span className={`size-1.5 shrink-0 rounded-full ${DOT[tone]}`} />
      {children}
    </span>
  );
}

/** A short note on a soft ground. Use for one line of context, never for decoration. */
export function Note({ tone = "idle", children }: { tone?: Tone; children: ReactNode }) {
  const ground = tone === "danger" ? "border-danger/25" : tone === "warning" ? "border-warning/25" : "border-line";
  return (
    <div className={`rounded-md border ${ground} bg-surface-2 px-3.5 py-3 text-[13px] leading-relaxed text-ink-2`}>
      {children}
    </div>
  );
}

/** Page title block used at the top of every app page. */
export function PageTitle({ title, lead, aside }: { title: ReactNode; lead?: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-[620px]">
        <h1 className="text-[30px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[36px]">{title}</h1>
        {lead ? <p className="mt-3 text-[15px] leading-relaxed text-ink-2 sm:text-[16px]">{lead}</p> : null}
      </div>
      {aside ? <div className="shrink-0">{aside}</div> : null}
    </div>
  );
}

export function Spinner({ className = "size-4" }: { className?: string }) {
  return <span aria-hidden className={`${className} vg-spin rounded-full border-2 border-brand-line border-t-brand`} />;
}

/** Simple app footer for inner pages. */
export function AppFooter({ network }: { network: string }) {
  return (
    <footer className="border-t border-line px-4 py-6 sm:px-6">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-2 text-[13px] text-ink-3 sm:flex-row sm:justify-between">
        <span>Checks by Cleanverse A-Pass and A-Token</span>
        <span>Settles on {network}</span>
      </div>
    </footer>
  );
}
