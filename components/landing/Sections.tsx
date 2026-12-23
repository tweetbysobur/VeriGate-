import Link from "next/link";
import { Logo } from "@/components/Logo";
import { CheckoutShot } from "@/components/landing/CheckoutShot";

const primary =
  "inline-flex h-11 items-center justify-center rounded-md bg-brand px-5 text-[15px] font-medium text-white transition-colors hover:bg-brand-strong";
const secondary =
  "inline-flex h-11 items-center justify-center rounded-md border border-line bg-surface px-5 text-[15px] font-medium text-ink transition-colors hover:border-ink-3";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="px-4 pt-14 sm:px-6 sm:pt-20">
      <div className="mx-auto grid max-w-[1200px] gap-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
        <h1
          id="hero-title"
          className="text-balance text-[40px] font-semibold leading-[1.04] tracking-[-0.035em] text-ink sm:text-[56px] lg:text-[60px]"
        >
          Stablecoin payments that check who is paying first
        </h1>
        <div className="lg:pb-1.5">
          <p className="max-w-[460px] text-[16px] leading-relaxed text-ink-2 sm:text-[17px]">
            VeriGate checks the payer&apos;s A-Pass and the asset&apos;s rules before a payment settles on Monad,
            and writes a Travel Rule receipt for every one.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link href="/dashboard" className={primary}>
              Create an invoice
            </Link>
            <Link href="/get-apass" className={secondary}>
              Get an A-Pass
            </Link>
          </div>
        </div>
      </div>
      <CheckoutShot />
    </section>
  );
}

const STEPS = [
  {
    title: "Create an invoice",
    text: "Set the amount in the dashboard. VeriGate gives you a payment link for it.",
  },
  {
    title: "Share the link",
    text: "Send it to your customer. They open a hosted checkout and connect their wallet.",
  },
  {
    title: "The payment is checked",
    text: "Cleanverse confirms their A-Pass, the aUSDC rules and the transfer. A wallet without an A-Pass is stopped and shown how to get one.",
  },
  {
    title: "You get paid, with a receipt",
    text: "They sign, aUSDC settles on Monad to your wallet, and a Travel Rule receipt is saved. Export the ledger as CSV.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-title" className="scroll-mt-20 px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto grid max-w-[1200px] gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
        <div>
          <h2 id="how-title" className="text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[40px]">
            How a payment works
          </h2>
          <p className="mt-4 max-w-[360px] text-[16px] leading-relaxed text-ink-2">
            From an invoice to a receipt an auditor can read.
          </p>
        </div>
        <ol className="border-t border-line">
          {STEPS.map((s, i) => (
            <li key={s.title} className="grid grid-cols-[32px_minmax(0,1fr)] gap-x-4 border-b border-line py-6 sm:grid-cols-[48px_minmax(0,220px)_minmax(0,1fr)] sm:gap-x-6">
              <span className="num pt-0.5 text-[14px] text-brand">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="text-[17px] font-semibold tracking-tight text-ink">{s.title}</h3>
              <p className="col-start-2 mt-1.5 text-[15px] leading-relaxed text-ink-2 sm:col-start-3 sm:mt-0">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const POINTS = [
  {
    title: "It never signs a payment",
    text: "Your customer signs the transfer in their own wallet. VeriGate only prepares it.",
  },
  {
    title: "It never holds your money",
    text: "aUSDC moves from the customer's wallet straight to your payout wallet.",
  },
  {
    title: "It never lets a failed check through",
    text: "A payment that fails any check moves nothing. The attempt is logged in your dashboard with the reason.",
  },
];

export function Guarantees() {
  return (
    <section aria-labelledby="hold-title" className="border-t border-line bg-surface-2 px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto max-w-[1200px]">
        <h2 id="hold-title" className="max-w-[620px] text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[40px]">
          What VeriGate does not do
        </h2>
        <ul className="mt-12 grid gap-x-10 gap-y-10 md:grid-cols-3">
          {POINTS.map((p) => (
            <li key={p.title} className="border-t border-ink pt-5">
              <h3 className="text-[17px] font-semibold tracking-tight text-ink">{p.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{p.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const LINKS = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Transactions", href: "/transactions" },
  { label: "Get an A-Pass", href: "/get-apass" },
  { label: "How it works", href: "/#how-it-works" },
];

export function SiteFooter({ network }: { network: string }) {
  return (
    <footer className="border-t border-line px-4 sm:px-6">
      <div className="mx-auto max-w-[1200px]">
        <div className="flex flex-col gap-6 py-16 md:flex-row md:items-end md:justify-between">
          <h2 className="max-w-[560px] text-[30px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[36px]">
            Take your first checked payment
          </h2>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/dashboard" className={primary}>
              Create an invoice
            </Link>
            <Link href="/get-apass" className={secondary}>
              Get an A-Pass
            </Link>
          </div>
        </div>
        <div className="flex flex-col gap-8 border-t border-line py-10 md:flex-row md:items-start md:justify-between">
          <div>
            <Link href="/" aria-label="VeriGate home" className="inline-flex rounded-md">
              <Logo size={24} />
            </Link>
            <p className="mt-3 max-w-[300px] text-[14px] leading-relaxed text-ink-3">
              Checks by Cleanverse A-Pass and A-Token. Settles on {network}.
            </p>
          </div>
          <nav aria-label="Footer">
            <ul className="grid grid-cols-2 gap-x-12 gap-y-3 text-[14px]">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="rounded text-ink-2 transition-colors hover:text-ink">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
