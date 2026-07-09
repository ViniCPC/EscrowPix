import { CheckCircle2 } from 'lucide-react';
import { useApproveContract } from '../../hooks/useApproveContract';
import { getErrorMessage } from '../../lib/errors';
import { Button } from '../ui';

interface ApproveButtonProps {
  contractId: string;
  disabled?: boolean;
}

export function ApproveButton({
  contractId,
  disabled = false,
}: ApproveButtonProps) {
  const approveContract = useApproveContract(contractId);

  async function approve() {
    const confirmed = window.confirm(
      'Confirmar aprovacao deste contrato e liberar o payout PIX?',
    );

    if (!confirmed) {
      return;
    }

    await approveContract.mutateAsync();
  }

  return (
    <div className="space-y-2">
      <Button
        disabled={disabled}
        leadingIcon={<CheckCircle2 className="size-4" />}
        loading={approveContract.isPending}
        onClick={() => void approve()}
      >
        Aprovar contrato
      </Button>
      {approveContract.isError ? (
        <p className="text-sm font-medium text-risk-700">
          {getErrorMessage(approveContract.error)}
        </p>
      ) : null}
    </div>
  );
}
