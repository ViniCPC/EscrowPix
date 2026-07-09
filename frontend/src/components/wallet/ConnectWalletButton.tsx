import { useWallet } from '@solana/wallet-adapter-react';
import { Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '../ui';

export function ConnectWalletButton() {
  const { connected, connect, disconnect, publicKey, select, wallet, wallets } =
    useWallet();
  const [loading, setLoading] = useState(false);
  const [connectWhenSelected, setConnectWhenSelected] = useState(false);
  const address = publicKey?.toBase58();

  useEffect(() => {
    if (!connectWhenSelected || !wallet || connected) {
      return;
    }

    setConnectWhenSelected(false);
    void connectWallet();
  }, [connectWhenSelected, connected, wallet]);

  async function connectWallet() {
    setLoading(true);

    try {
      if (!wallet) {
        const phantom = wallets.find((item) => item.adapter.name === 'Phantom');

        if (!phantom) {
          throw new Error('Phantom wallet was not found');
        }

        select(phantom.adapter.name);
        setConnectWhenSelected(true);
        return;
      }

      await connect();
    } finally {
      setLoading(false);
    }
  }

  async function toggleWallet() {
    if (connected) {
      await disconnect();
      return;
    }

    await connectWallet();
  }

  return (
    <Button
      leadingIcon={<Wallet className="size-4" />}
      loading={loading}
      onClick={() => void toggleWallet()}
      variant={connected ? 'secondary' : 'primary'}
    >
      {address ? `${address.slice(0, 4)}...${address.slice(-4)}` : 'Phantom'}
    </Button>
  );
}
