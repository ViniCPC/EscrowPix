import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { CircleDollarSign } from 'lucide-react';
import { useState } from 'react';
import type { Contract } from '../../lib/contracts';
import { getErrorMessage } from '../../lib/errors';
import {
  getSolanaExplorerUrl,
  sendEscrowDepositTransaction,
} from '../../lib/solana';
import { Button } from '../ui';

interface DepositButtonProps {
  contract: Contract;
  disabled?: boolean;
}

export function DepositButton({ contract, disabled = false }: DepositButtonProps) {
  const { connection } = useConnection();
  const { connected, publicKey, sendTransaction } = useWallet();
  const [error, setError] = useState<string | null>(null);
  const [signature, setSignature] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function deposit() {
    if (!connected || !publicKey) {
      setError('Conecte a Phantom antes de depositar');
      return;
    }

    setError(null);
    setSignature(null);
    setLoading(true);

    try {
      const result = await sendEscrowDepositTransaction({
        connection,
        contract,
        payer: publicKey,
        sendTransaction,
      });
      setSignature(result.signature);
    } catch (depositError) {
      setError(getErrorMessage(depositError));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button
        disabled={disabled || !connected}
        leadingIcon={<CircleDollarSign className="size-4" />}
        loading={loading}
        onClick={() => void deposit()}
        variant="secondary"
      >
        Depositar USDC
      </Button>
      {!connected ? (
        <p className="text-sm text-muted">Conecte a Phantom para depositar.</p>
      ) : null}
      {signature ? (
        <a
          className="block text-sm font-semibold text-brand-500"
          href={getSolanaExplorerUrl(signature)}
          rel="noreferrer"
          target="_blank"
        >
          Ver transacao no explorer
        </a>
      ) : null}
      {error ? <p className="text-sm font-medium text-risk-700">{error}</p> : null}
    </div>
  );
}
