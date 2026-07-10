import { RefreshCw } from 'lucide-react';
import { ApproveButton } from '../components/contract/ApproveButton';
import { ContractHeader } from '../components/contract/ContractHeader';
import { ContractTimeline } from '../components/contract/ContractTimeline';
import { LedgerPanel } from '../components/contract/LedgerPanel';
import { MockDepositButton } from '../components/contract/MockDepositButton';
import { Card, Spinner } from '../components/ui';
import { DepositButton } from '../components/wallet/DepositButton';
import { WebhookFeed } from '../components/webhook/WebhookFeed';
import { useContract } from '../hooks/useContract';
import { getErrorMessage } from '../lib/errors';

interface ContractDetailPageProps {
  contractId: string;
}

export function ContractDetailPage({ contractId }: ContractDetailPageProps) {
  const contractQuery = useContract(contractId);
  const contract = contractQuery.data;

  if (contractQuery.isLoading) {
    return (
      <Card className="flex min-h-64 items-center justify-center gap-3 text-muted">
        <Spinner />
        <span className="text-sm font-medium">Carregando contrato</span>
      </Card>
    );
  }

  if (contractQuery.isError || !contract) {
    return (
      <Card className="space-y-4">
        <a className="text-sm font-semibold text-brand-500" href="/">
          Voltar
        </a>
        <p className="text-sm font-medium text-risk-700">
          {contractQuery.isError
            ? getErrorMessage(contractQuery.error)
            : 'Contrato nao encontrado'}
        </p>
      </Card>
    );
  }

  const canApprove = contract.status === 'FUNDED';
  const canDeposit =
    contract.status === 'AWAITING_DEPOSIT' || contract.status === 'CREATED';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <a className="text-sm font-semibold text-brand-500" href="/">
          Voltar
        </a>
        <div className="flex items-center gap-2 text-sm text-muted">
          <RefreshCw className="size-4" />
          <span>{contractQuery.isFetching ? 'Atualizando' : 'Polling 3s'}</span>
        </div>
      </div>

      <ContractHeader contract={contract} />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Timeline
          </h2>
          <ContractTimeline transactions={contract.transactions} />
        </section>

        <aside className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Acoes
          </h2>
          <Card className="space-y-5">
            <MockDepositButton contractId={contract.id} disabled={!canDeposit} />
            {!canDeposit ? (
              <p className="text-sm text-muted">
                O deposito demo fica disponivel antes do contrato ser FUNDED.
              </p>
            ) : null}
            <div className="border-t border-border pt-5">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">
                Web3 experimental
              </p>
              <DepositButton contract={contract} disabled={!canDeposit} />
            </div>
            <div className="border-t border-border pt-5">
              <ApproveButton contractId={contract.id} disabled={!canApprove} />
              {!canApprove ? (
                <p className="text-sm text-muted">
                  O contrato precisa estar FUNDED para aprovacao manual.
                </p>
              ) : null}
            </div>
          </Card>
        </aside>
      </div>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Ledger
        </h2>
        <LedgerPanel transactions={contract.transactions} />
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Webhooks HMAC
        </h2>
        <WebhookFeed contractId={contract.id} />
      </section>
    </div>
  );
}
