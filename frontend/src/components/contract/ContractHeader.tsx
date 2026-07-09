import type { ReactNode } from 'react';
import type { Contract } from '../../lib/contracts';
import { Amount, Card, StatusBadge, Timestamp } from '../ui';

interface ContractHeaderProps {
  contract: Contract;
}

export function ContractHeader({ contract }: ContractHeaderProps) {
  return (
    <Card className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted">Contrato</p>
          <h1 className="mt-1 text-2xl font-semibold text-ink">
            {contract.contractorName}
          </h1>
          <p className="mt-2 text-sm text-muted">{contract.freelancerName}</p>
        </div>
        <StatusBadge status={contract.status} />
      </div>

      <div className="grid gap-4 border-t border-border pt-5 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label="Valor escrow">
          <Amount currency="USDC" value={contract.amountUsdc} />
        </Metric>
        <Metric label="Cotacao">
          {contract.fxRate ? `${contract.fxRate} BRL` : '--'}
        </Metric>
        <Metric label="PIX">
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
