import { Plus } from 'lucide-react';
import { ContractList } from '../components/contract/ContractList';
import { Button } from '../components/ui';
import { useContracts } from '../hooks/useContracts';
import { getErrorMessage } from '../lib/errors';
import { navigate } from '../lib/navigation';

export function HomePage() {
  const contractsQuery = useContracts();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="bg-[linear-gradient(100deg,#f7f3ff,#14f195)] bg-clip-text text-2xl font-semibold text-transparent">
            Contratos
          </h1>
          <p className="mt-1 text-sm text-muted">
            Acompanhe escrow, aprovacao, conversao e payout.
          </p>
        </div>
        <Button
          leadingIcon={<Plus className="size-4" />}
          onClick={() => navigate('/contracts/new')}
        >
          Novo contrato
        </Button>
      </div>

      <ContractList
        contracts={contractsQuery.data}
        error={contractsQuery.isError ? getErrorMessage(contractsQuery.error) : null}
        loading={contractsQuery.isLoading}
      />
    </div>
  );
}
