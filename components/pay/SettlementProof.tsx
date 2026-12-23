import { settlementExplorerTx, type SettlementStatus } from "@/lib/web3/settlement";
import { shortAddr } from "@/lib/demo";
import { monadConfig } from "@/lib/web3/monad";
import { Row, Status } from "@/components/ui";

const STATUS: Record<SettlementStatus, { text: string; tone: "success" | "warning" | "danger" }> = {
  pending: { text: "Not on chain", tone: "warning" },
  confirmed: { text: "Confirmed on Monad", tone: "success" },
  failed: { text: "Failed", tone: "danger" },
};

/**
 * On-chain facts for one settlement, so anyone can check it on the Monad explorer.
 * A simulated payment has no transaction, and says so.
 */
export function SettlementProof({
  txHash,
  blockNumber,
  timestamp,
  status,
}: {
  txHash?: string;
  blockNumber?: number;
  timestamp?: number;
  status: SettlementStatus;
}) {
  const cfg = monadConfig();
  const s = STATUS[status];
  const real = Boolean(txHash && txHash !== "0x0");
  return (
    <dl className="divide-y divide-line-soft">
      <Row label="Settlement"><Status tone={s.tone}>{s.text}</Status></Row>
      <Row label="Transaction">
        {real ? (
          <a
            href={settlementExplorerTx(txHash!)}
            target="_blank"
            rel="noopener noreferrer"
            className="num text-brand underline-offset-4 hover:underline"
          >
            {shortAddr(txHash!, 8, 6)}
          </a>
        ) : (
          <span className="text-ink-3">-</span>
        )}
      </Row>
      {blockNumber !== undefined && (
        <Row label="Block"><span className="num">{blockNumber.toLocaleString()}</span></Row>
      )}
      <Row label="Time">
        {timestamp ? <span className="num">{new Date(timestamp * 1000).toLocaleString()}</span> : <span className="text-ink-3">-</span>}
      </Row>
      <Row label="Network">
        {cfg.name} <span className="num text-ink-3">· chain {cfg.chainId}</span>
      </Row>
    </dl>
  );
}
