import {
  CheckCircle2,
  CircleDollarSign,
  FilePlus2,
  RefreshCw,
  Send,
  Webhook,
} from 'lucide-react';
import type { ContractTransaction } from '../../lib/contracts';
import { Amount, Badge, Timestamp } from '../ui';

interface TimelineItemProps {
  transaction: ContractTransaction;
}

const transactionLabels: Record<string, string> = {
  CONTRACT_CREATED: 'Contrato criado',
  DEPOSIT_CONFIRMED: 'Deposito confirmado',
  RELEASE_APPROVED: 'Liberacao aprovada',
  USDC_TO_BRL_CONVERSION: 'Conversao USDC para BRL',
  PIX_PAYOUT_CREATED: 'PIX criado',
  PIX_PAYOUT_PAID: 'PIX pago',
  WEBHOOK_SENT: 'Webhook enviado',
};

export function TimelineItem({ transaction }: TimelineItemProps) {
  const Icon = iconByType(transaction.type);

  return (
    <li className="relative flex gap-4 pb-6 last:pb-0">
      <div className="absolute left-4 top-9 h-[calc(100%-2.25rem)] w-px bg-[linear-gradient(to_bottom,#14f195,#9945ff)] opacity-60 last:hidden" />
      <div className="z-10 flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-500 ring-1 ring-brand-500/35">
        <Icon className="size-4" />
      </div>
      <div className="min-w-0 flex-1 rounded-lg border border-border bg-[#0b1020]/80 p-4 shadow-panel">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-ink">
              {transactionLabels[transaction.type] ?? transaction.type}
            </p>
            <p className="mt-1 text-xs text-muted">
              <Timestamp value={transaction.createdAt} />
            </p>
          </div>
          <Badge variant={transaction.status === 'COMPLETED' ? 'success' : 'warning'}>
            {transaction.status}
          </Badge>
        </div>
        <p className="mt-3 text-sm font-semibold text-ink">
          <Amount currency={transaction.currency} value={transaction.amount} />
        </p>
      </div>
    </li>
  );
}

function iconByType(type: string) {
  if (type === 'CONTRACT_CREATED') {
    return FilePlus2;
  }

  if (type === 'DEPOSIT_CONFIRMED') {
    return CircleDollarSign;
  }

  if (type === 'USDC_TO_BRL_CONVERSION') {
    return RefreshCw;
  }

  if (type.startsWith('PIX_PAYOUT')) {
    return Send;
  }

  if (type === 'WEBHOOK_SENT') {
    return Webhook;
  }

  return CheckCircle2;
}
