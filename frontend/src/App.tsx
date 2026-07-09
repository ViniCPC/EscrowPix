import { useEffect, useState } from 'react';
import { ConnectWalletButton } from './components/wallet/ConnectWalletButton';
import { WalletProvider } from './components/wallet/WalletProvider';
import { ContractDetailPage } from './pages/ContractDetailPage';
import { DevPage } from './pages/DevPage';
import { HomePage } from './pages/HomePage';
import { NewContractPage } from './pages/NewContractPage';
import { NotFoundPage } from './pages/NotFoundPage';

export function App() {
  const pathname = usePathname();

  return (
    <WalletProvider>
      <main className="min-h-screen bg-wash text-ink">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
          <header className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-surface/70 p-4 shadow-panel backdrop-blur">
            <a href="/">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-500">
                EscrowPix
              </p>
              <p className="mt-1 bg-[linear-gradient(100deg,#f7f3ff_0%,#14f195_52%,#9945ff_100%)] bg-clip-text text-lg font-semibold text-transparent">
                Dashboard
              </p>
            </a>
            <nav className="flex items-center gap-3">
              <a
                className="text-sm font-semibold text-muted transition hover:text-brand-500"
                href="/dev"
              >
                Dev
              </a>
              <ConnectWalletButton />
            </nav>
          </header>

          {renderRoute(pathname)}
        </div>
      </main>
    </WalletProvider>
  );
}

function renderRoute(pathname: string) {
  if (pathname === '/') {
    return <HomePage />;
  }

  if (pathname === '/contracts/new') {
    return <NewContractPage />;
  }

  if (pathname === '/dev') {
    return <DevPage />;
  }

  const contractMatch = pathname.match(/^\/contracts\/([^/]+)$/);

  if (contractMatch) {
    return <ContractDetailPage contractId={decodeURIComponent(contractMatch[1])} />;
  }

  return <NotFoundPage />;
}

function usePathname() {
  const [pathname, setPathname] = useState(window.location.pathname);

  useEffect(() => {
    const updatePathname = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', updatePathname);
    return () => window.removeEventListener('popstate', updatePathname);
  }, []);

  return pathname;
}
