import Link from "next/link";
import { Logo } from "./Logo";
import { MobileNav } from "./MobileNav";
import { WalletButton } from "./WalletButton";
import { monadConfig } from "@/lib/web3/monad";

export function SiteHeader({
  active,
  mode = "mock",
}: {
  active: "home" | "dashboard" | "apass" | "transactions" | "institutions";
  mode?: "mock" | "live";
}) {
  const tabs = [
    { id: "home", label: "Overview", href: "/" },
    { id: "dashboard", label: "Dashboard", href: "/dashboard" },
    { id: "apass", label: "Get A-Pass", href: "/get-apass" },
    { id: "transactions", label: "Transactions", href: "/transactions" },
    { id: "institutions", label: "Institutions", href: "/institutions" },
  ] as const;

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-6 px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link href="/" aria-label="VeriGate home" className="rounded-md">
            <Logo />
          </Link>
          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
            {tabs.slice(1).map((t) => (
              <Link
                key={t.id}
                href={t.href}
                aria-current={active === t.id ? "page" : undefined}
                className={`rounded-md px-3 py-2 text-[14px] transition-colors ${
                  active === t.id ? "font-medium text-ink" : "text-ink-2 hover:text-ink"
                }`}
              >
                {t.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-2 text-[13px] text-ink-2 lg:inline-flex">
            <span className={`size-1.5 rounded-full ${mode === "live" ? "bg-success" : "bg-idle"}`} />
            {monadConfig().name}
            {mode === "live" ? null : <span className="text-ink-3">· simulated checks</span>}
          </span>
          <WalletButton />
          <MobileNav tabs={tabs} active={active} />
        </div>
      </div>
    </header>
  );
}
