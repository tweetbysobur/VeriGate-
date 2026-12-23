import { VeriGateMark } from "@/components/Logo";
import { MERCHANT, ORDER, orderTotals, fmtUsd, shortAddr } from "@/lib/demo";

// A picture of VeriGate's own checkout, drawn with the app's tokens and labelled as an example.
// It shows one payment part-way through: the three Cleanverse checks have passed and the payment
// waits for the customer to sign the transfer in their wallet. Nothing has settled, so there is
// no transaction hash and no receipt yet. On load each check settles from "Checking" to its result;
// with reduced motion the final state is simply there.
type Gate = { label: string; result: string; tone: "done" | "now" | "next"; at: number };

const GATES: Gate[] = [
  { label: "Check who is paying", result: "A-Pass verified", tone: "done", at: 500 },
  { label: "Check the asset", result: "aUSDC allowed", tone: "done", at: 800 },
  { label: "Screen the payment", result: "Allowed", tone: "done", at: 1100 },
  { label: "Settle on Monad", result: "Waiting for signature", tone: "now", at: 1400 },
  { label: "Write the receipt", result: "After settlement", tone: "next", at: 1400 },
];

const DOT = { done: "bg-success", now: "bg-brand", next: "bg-idle" } as const;
const TEXT = { done: "text-ink", now: "text-brand", next: "text-ink-3" } as const;

export function CheckoutShot() {
  const { total } = orderTotals();

  return (
    <div className="relative mx-auto mt-10 max-w-[1200px] overflow-hidden rounded-[16px] bg-field px-3 pt-5 sm:mt-16 sm:rounded-[20px] sm:px-10 sm:pt-14 lg:px-16">
      <p className="sr-only">
        Example of the VeriGate checkout: a {fmtUsd(total)} aUSDC payment to {MERCHANT.name}. Three checks have
        passed and the payment is waiting for the customer to sign it.
      </p>

      <div aria-hidden="true" className="overflow-hidden rounded-t-[12px] bg-surface text-left shadow-[0_24px_64px_-32px_rgba(10,8,60,0.7)]">
        <div className="flex h-11 items-center justify-between gap-3 border-b border-line-soft px-4 text-[12px]">
          <span className="flex items-center gap-2 text-ink-3">
            <VeriGateMark size={18} idp="shot" />
            <span className="text-ink-2">Checkout</span>
          </span>
          <span className="text-ink-3">Example payment</span>
        </div>

        <div className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] md:divide-x md:divide-line-soft">
          {/* Order. On a phone only the payee and amount show, so the picture stays short. */}
          <div className="border-b border-line-soft px-4 py-4 sm:p-7 md:border-b-0">
            <p className="text-[13px] text-ink-3">Pay {MERCHANT.name}</p>
            <p className="num mt-1.5 text-[26px] font-medium leading-none tracking-tight text-ink sm:mt-2 sm:text-[34px]">
              {total.toFixed(2)} <span className="text-[18px] text-ink-2">aUSDC</span>
            </p>
            <ul className="mt-6 hidden divide-y divide-line-soft border-y border-line-soft md:block">
              {ORDER.lines.map((l) => (
                <li key={l.name} className="flex items-baseline justify-between gap-4 py-2.5 text-[13px]">
                  <span className="min-w-0 text-ink-2">
                    {l.name}
                    {l.qty > 1 ? <span className="text-ink-3"> × {l.qty}</span> : null}
                  </span>
                  <span className="num shrink-0 text-ink">{(l.qty * l.unit).toFixed(2)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 hidden space-y-2 text-[13px] md:block">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-3">Network</dt>
                <dd className="text-ink">Monad testnet</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-3">Pays to</dt>
                <dd className="num text-ink">{shortAddr(MERCHANT.wallet)}</dd>
              </div>
            </dl>
          </div>

          {/* Checks */}
          <div className="bg-surface-2/60 px-4 py-4 sm:p-7">
            <p className="hidden text-[14px] font-medium text-ink sm:block">Payment checks</p>
            <ol className="sm:mt-4">
              {GATES.map((g, i) => (
                <li key={g.label} className="flex items-start gap-3 border-t border-line-soft py-2.5 first:border-t-0 first:pt-0 sm:py-3">
                  <span className="num w-4 shrink-0 pt-px text-[12px] text-ink-3">{i + 1}</span>
                  <span className="min-w-0 flex-1 text-[13px] text-ink-2">{g.label}</span>
                  <span className="grid shrink-0 justify-items-end text-[13px]">
                    {g.tone !== "next" && (
                      <span className="lp-wait col-start-1 row-start-1 flex items-center gap-2 text-ink-3" style={{ animationDelay: `${g.at}ms` }}>
                        <span className="size-1.5 rounded-full bg-idle" /> Checking
                      </span>
                    )}
                    <span className={`lp-show col-start-1 row-start-1 flex items-center gap-2 ${TEXT[g.tone]}`} style={{ animationDelay: `${g.at}ms` }}>
                      <span className={`size-1.5 rounded-full ${DOT[g.tone]}`} /> {g.result}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="mt-3 flex h-10 items-center justify-center rounded-md bg-brand text-[14px] font-medium text-white sm:mt-5 sm:h-11">
              Sign in your wallet
            </div>
            <p className="mt-2.5 hidden text-center text-[12px] text-ink-3 sm:block">No funds move until every check passes.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
