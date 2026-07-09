import {
  AlertTriangle,
  Check,
  Clock3,
  FileText,
  Inbox,
  Loader2,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { ContractSummaryCard } from '../components/contract/ContractSummaryCard';
import {
  Amount,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Spinner,
  StatusBadge,
  Timestamp,
} from '../components/ui';
import { WebhookEventCard } from '../components/webhook/WebhookEventCard';
import type { Contract } from '../lib/contracts';

const sampleDate = new Date(Date.now() + 1000 * 60 * 60 * 22).toISOString();

const sampleContract: Contract = {
  id: 'contract_123',
  contractorName: 'Empresa X',
  freelancerName: 'Joao Freelancer',
  freelancerWallet: 'pix_key_demo',
  amountUsdc: '100.000000',
  fxRate: '5.000000',
  amountBrl: '500.00',
  status: 'APPROVED',
  deadline: '2026-07-20T23:59:59.000Z',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  transactions: [],
};

export function DevPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="bg-[linear-gradient(100deg,#f7f3ff,#14f195,#9945ff)] bg-clip-text text-2xl font-semibold text-transparent">
          Design System
        </h1>
        <p className="mt-1 text-sm text-muted">
          Bancada visual dos componentes atomicos.
        </p>
      </div>

      <Section title="Buttons">
          <div className="flex flex-wrap gap-3">
            <Button leadingIcon={<Plus className="size-4" />}>Criar</Button>
            <Button
              leadingIcon={<ShieldCheck className="size-4" />}
              variant="secondary"
            >
              Revisar
            </Button>
            <Button leadingIcon={<AlertTriangle className="size-4" />} variant="danger">
              Cancelar
            </Button>
            <Button loading>Processando</Button>
          </div>
      </Section>

      <Section title="Badges">
          <div className="flex flex-wrap gap-3">
            <Badge>Neutro</Badge>
            <Badge variant="info">Info</Badge>
            <Badge variant="success">Sucesso</Badge>
            <Badge variant="warning">Atencao</Badge>
            <Badge variant="danger">Risco</Badge>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <StatusBadge status="AWAITING_DEPOSIT" />
            <StatusBadge status="FUNDED" />
            <StatusBadge status="APPROVED" />
            <StatusBadge status="PAID" />
            <StatusBadge status="DISPUTED" />
          </div>
      </Section>

      <Section title="Inputs">
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="Contratante" placeholder="Empresa X" />
            <Input
              error="Informe uma wallet valida"
              label="Wallet do freelancer"
              placeholder="wallet_solana_aqui"
            />
          </div>
      </Section>

      <Section title="Formatters">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <p className="text-xs font-semibold uppercase text-muted">USDC</p>
              <p className="mt-2 text-lg font-semibold text-ink">
                <Amount currency="USDC" value="100.000000" />
              </p>
            </Card>
            <Card>
              <p className="text-xs font-semibold uppercase text-muted">BRL</p>
              <p className="mt-2 text-lg font-semibold text-ink">
                <Amount currency="BRL" value="500.00" />
              </p>
            </Card>
            <Card>
              <p className="text-xs font-semibold uppercase text-muted">Prazo</p>
              <p className="mt-2 text-lg font-semibold text-ink">
                <Timestamp value={sampleDate} />
              </p>
            </Card>
          </div>
      </Section>

      <Section title="States">
          <div className="grid gap-4 lg:grid-cols-2">
            <EmptyState
              action={
                <Button leadingIcon={<Plus className="size-4" />}>
                  Novo contrato
                </Button>
              }
              icon={<Inbox className="size-5" />}
              message="Quando houver contratos, eles aparecem nesta lista."
              title="Nenhum contrato"
            />
            <Card className="flex items-center gap-3">
              <Spinner />
              <div>
                <p className="text-sm font-semibold text-ink">Sincronizando</p>
                <p className="mt-1 text-sm text-muted">
                  Eventos on-chain aguardam confirmacao.
                </p>
              </div>
            </Card>
          </div>
      </Section>

      <Section title="Composed">
          <div className="grid gap-4 lg:grid-cols-2">
            <ContractSummaryCard contract={sampleContract} />
            <WebhookEventCard
              event={{
                id: 'webhook_1',
                event: 'contract.paid',
                contractId: 'contract_123',
                payload: {
                  event: 'contract.paid',
                  contractId: 'contract_123',
                  amountBrl: 500,
                  status: 'PAID',
                },
                signature: 'sha256=demo_signature',
                timestampHeader: '1783632000',
                signatureValid: true,
                createdAt: new Date(Date.now() - 1000 * 60 * 3).toISOString(),
              }}
            />
          </div>
      </Section>

      <Section title="Icons">
          <div className="flex flex-wrap gap-3 text-muted">
            <FileText className="size-5" />
            <Clock3 className="size-5" />
            <Check className="size-5" />
            <Loader2 className="size-5" />
          </div>
      </Section>
    </div>
  );
}

function Section({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <section className="space-y-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
        {title}
      </h2>
      {children}
    </section>
  );
}
