import {
  ConnectionProvider,
  WalletProvider as SolanaWalletAdapterProvider,
} from '@solana/wallet-adapter-react';
import { PhantomWalletAdapter } from '@solana/wallet-adapter-phantom';
import { useMemo, type ReactNode } from 'react';
import { SOLANA_RPC_URL } from '../../lib/solana';

interface WalletProviderProps {
  children: ReactNode;
}

export function WalletProvider({ children }: WalletProviderProps) {
  const wallets = useMemo(() => [new PhantomWalletAdapter()], []);

  return (
    <ConnectionProvider endpoint={SOLANA_RPC_URL}>
      <SolanaWalletAdapterProvider autoConnect wallets={wallets}>
        {children}
      </SolanaWalletAdapterProvider>
    </ConnectionProvider>
  );
}
