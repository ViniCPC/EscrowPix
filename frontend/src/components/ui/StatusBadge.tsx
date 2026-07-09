import type { ContractStatus } from '../../lib/contracts';
import { Badge, type BadgeVariant } from './Badge';

interface StatusBadgeProps {
  status: ContractStatus;
}

const statusMap: Record<
  ContractStatus,
  {
    label: string;
    variant: BadgeVariant;
  }
> = {
  AWAITING_DEPOSIT: {
    label: 'Aguardando deposito',
    variant: 'warning',
  },
  CREATED: {
    label: 'Criado',
    variant: 'neutral',
  },
  FUNDED: {
    label: 'Depositado',
    variant: 'info',
  },
  APPROVED: {
    label: 'Aprovado',
    variant: 'success',
  },
  PAID: {
    label: 'Pago',
    variant: 'success',
  },
  COMPLETED: {
    label: 'Concluido',
    variant: 'success',
  },
  DISPUTED: {
    label: 'Em disputa',
    variant: 'danger',
  },
  REFUNDED: {
    label: 'Reembolsado',
    variant: 'neutral',
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusMap[status];

  return <Badge variant={config.variant}>{config.label}</Badge>;
}
