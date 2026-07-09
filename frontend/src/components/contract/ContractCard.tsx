import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Contract } from '../../lib/contracts';
import { Amount, Card, StatusBadge, Timestamp } from '../ui';

interface ContractCardProps {
  contract: Contract;
}

export function ContractCard({ contract }: ContractCardProps) {
  return (
    <a className="block" href={`/contracts/${contract.id}`}>
      <Card className="transition hover:border-brand-500/60 hover:shadow-glow">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink">
              {contract.contractorName}
            </p>
            <p className="mt-1 truncate text-sm text-muted">
              {contract.freelancerName}
            </p>
          </div>
          <StatusBadge status={contract.status} />
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <Metric label="USDC">
            <Amount currency="USDC" value={contract.amountUsdc} />
          </Metric>
          <Metric label="BRL">
            <Amount currency="BRL" value={contract.amountBrl} />
          </Metric>
          <Metric label="Atualizado">
            <Timestamp value={contract.updatedAt} />
          </Metric>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-sm font-semibold text-brand-500">
          <span>Ver contrato</span>
          <ArrowRight className="size-4" />
        </div>
      </Card>
    </a>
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
