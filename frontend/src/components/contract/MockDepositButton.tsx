import { FlaskConical } from 'lucide-react';
import { useMockDepositContract } from '../../hooks/useMockDepositContract';
import { getErrorMessage } from '../../lib/errors';
import { Button } from '../ui';

interface MockDepositButtonProps {
  contractId: string;
  disabled?: boolean;
}

export function MockDepositButton({
  contractId,
  disabled = false,
}: MockDepositButtonProps) {
  const mockDeposit = useMockDepositContract(contractId);

  async function simulateDeposit() {
    await mockDeposit.mutateAsync();
  }

  return (
    <div className="space-y-2">
      <Button
        disabled={disabled}
        leadingIcon={<FlaskConical className="size-4" />}
        loading={mockDeposit.isPending}
        onClick={() => void simulateDeposit()}
      >
        Simular deposito USDC
      </Button>
      {mockDeposit.isError ? (
        <p className="text-sm font-medium text-risk-700">
          {getErrorMessage(mockDeposit.error)}
        </p>
      ) : null}
    </div>
  );
}
