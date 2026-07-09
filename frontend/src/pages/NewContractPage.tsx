import { ContractForm } from '../components/contract/ContractForm';
import { useCreateContract } from '../hooks/useCreateContract';
import type { CreateContractInput } from '../lib/contracts';
import { getErrorMessage } from '../lib/errors';
import { navigate } from '../lib/navigation';

export function NewContractPage() {
  const createContract = useCreateContract();

  async function submit(input: CreateContractInput) {
    const contract = await createContract.mutateAsync(input);
    navigate(`/contracts/${contract.id}`);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <a className="text-sm font-semibold text-brand-500" href="/">
          Voltar
        </a>
        <h1 className="mt-3 bg-[linear-gradient(100deg,#f7f3ff,#14f195)] bg-clip-text text-2xl font-semibold text-transparent">
          Novo contrato
        </h1>
        <p className="mt-1 text-sm text-muted">
          Defina o escrow antes do deposito USDC on-chain.
        </p>
      </div>

      <ContractForm
        error={createContract.isError ? getErrorMessage(createContract.error) : null}
        loading={createContract.isPending}
        onSubmit={(input) => void submit(input)}
      />
    </div>
  );
}
