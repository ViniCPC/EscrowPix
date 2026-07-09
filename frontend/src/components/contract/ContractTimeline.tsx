import { History } from 'lucide-react';
import type { ContractTransaction } from '../../lib/contracts';
import { EmptyState } from '../ui';
import { TimelineItem } from './TimelineItem';

interface ContractTimelineProps {
  transactions: ContractTransaction[];
}

export function ContractTimeline({ transactions }: ContractTimelineProps) {
  const orderedTransactions = [...transactions].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  if (orderedTransactions.length === 0) {
    return (
      <EmptyState
        icon={<History className="size-5" />}
        message="As transacoes deste contrato aparecerao aqui."
        title="Sem eventos"
      />
    );
  }

  return (
    <ol className="rounded-lg border border-border bg-[#080d1a]/80 p-4 shadow-panel">
      {orderedTransactions.map((transaction) => (
        <TimelineItem key={transaction.id} transaction={transaction} />
      ))}
    </ol>
  );
}
