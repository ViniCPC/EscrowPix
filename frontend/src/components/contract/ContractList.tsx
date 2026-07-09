import { FileText, Plus } from 'lucide-react';
import type { Contract } from '../../lib/contracts';
import { navigate } from '../../lib/navigation';
import { Button, Card, EmptyState, Spinner } from '../ui';
import { ContractCard } from './ContractCard';

interface ContractListProps {
  contracts?: Contract[];
  error?: string | null;
  loading?: boolean;
}

export function ContractList({
  contracts = [],
  error,
  loading = false,
}: ContractListProps) {
  if (loading) {
    return (
      <Card className="flex min-h-48 items-center justify-center gap-3 text-muted">
        <Spinner />
        <span className="text-sm font-medium">Carregando contratos</span>
      </Card>
    );
  }

  if (error) {
    return (
      <EmptyState
        icon={<FileText className="size-5" />}
        message={error}
        title="Nao foi possivel carregar"
      />
    );
  }

  if (contracts.length === 0) {
    return (
      <EmptyState
        action={
          <Button
            leadingIcon={<Plus className="size-4" />}
            onClick={() => navigate('/contracts/new')}
          >
            Novo contrato
          </Button>
        }
        icon={<FileText className="size-5" />}
        message="Crie o primeiro contrato para acompanhar deposito, aprovacao e payout PIX."
        title="Nenhum contrato"
      />
    );
  }

  return (
    <div className="grid gap-4">
      {contracts.map((contract) => (
        <ContractCard contract={contract} key={contract.id} />
      ))}
    </div>
  );
}
