import { monadConfig } from "@/lib/web3/monad";

/** Monad mark: a rounded diamond with a round counter, in Monad's purple. */
export function MonadMark({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <mask id="monad-hole">
          <rect width="24" height="24" fill="white" />
          <circle cx="12" cy="12" r="2" fill="black" />
        </mask>
      </defs>
      <rect x="5" y="5" width="14" height="14" rx="2" transform="rotate(45 12 12)" fill="#836EF9" mask="url(#monad-hole)" />
    </svg>
  );
}

/** The active Monad network, as plain text with its mark. */
export function NetworkBadge() {
  return (
    <span className="inline-flex items-center gap-2 text-[14px] text-ink">
      <MonadMark size={14} />
      {monadConfig().name}
    </span>
  );
}
