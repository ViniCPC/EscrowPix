import type { ReactNode } from 'react';
import type { Contract } from '../../lib/contracts';
import { Amount, Card, StatusBadge, Timestamp } from '../ui';

interface ContractSummaryCardProps {
  contract: Contract;
}

export function ContractSummaryCard({ contract }: ContractSummaryCardProps) {
  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-ink">
            {contract.contractorName}
          </p>
          <p className="mt-1 text-sm text-muted">{contract.freelancerName}</p>
        </div>
        <StatusBadge status={contract.status} />
      </div>

      <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-3">
        <Metric label="USDC">
          <Amount currency="USDC" value={contract.amountUsdc} />
        </Metric>
        <Metric label="BRL">
          <Amount currency="BRL" value={contract.amountBrl} />
        </Metric>
        <Metric label="Prazo">
          <Timestamp format="absolute" value={contract.deadline} />
        </Metric>
      </div>
    </Card>
  );
}

function Metric({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase text-muted">{label}</p>
      <div className="mt-1 text-sm font-semibold text-ink">{children}</div>
    </div>
  );
}
