import { Scale } from 'lucide-react';
import type { ContractTransaction, LedgerEntry } from '../../lib/contracts';
import { Amount, Badge, Card, EmptyState, Timestamp } from '../ui';

interface LedgerPanelProps {
  transactions: ContractTransaction[];
}

export function LedgerPanel({ transactions }: LedgerPanelProps) {
  const rows = transactions.flatMap((transaction) =>
    (transaction.entries ?? []).map((entry) => ({
      entry,
      transaction,
    })),
  );
  const totals = summarize(rows.map((row) => row.entry));

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={<Scale className="size-5" />}
        message="As entradas DEBIT/CREDIT aparecem quando uma operacao financeira cria ledger."
        title="Ledger ainda vazio"
      />
    );
  }

  return (
    <Card className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-ink">Ledger double-entry</p>
          <p className="mt-1 text-sm text-muted">
            Cada operacao financeira precisa fechar debito e credito.
          </p>
        </div>
        <Badge variant={totals.balanced ? 'success' : 'danger'}>
          {totals.balanced ? 'balanceado' : 'desbalanceado'}
        </Badge>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <SummaryCard label="Debits" totals={totals.debits} />
        <SummaryCard label="Credits" totals={totals.credits} />
      </div>

      <div className="overflow-hidden rounded-lg border border-border">
        <div className="grid grid-cols-[88px_1fr_112px] gap-3 border-b border-border bg-[#080d1a] px-4 py-3 text-xs font-semibold uppercase text-muted md:grid-cols-[96px_1.4fr_1fr_128px_128px]">
          <span>Tipo</span>
          <span>Conta</span>
          <span className="hidden md:block">Transacao</span>
          <span>Valor</span>
          <span className="hidden md:block">Criado</span>
        </div>
        <div className="divide-y divide-border">
          {rows.map(({ entry, transaction }) => (
            <div
              className="grid grid-cols-[88px_1fr_112px] gap-3 px-4 py-3 text-sm md:grid-cols-[96px_1.4fr_1fr_128px_128px]"
              key={entry.id}
            >
              <span>
                <Badge variant={entry.direction === 'DEBIT' ? 'info' : 'success'}>
                  {entry.direction}
                </Badge>
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold text-ink">
                  {entry.account.ownerRef}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {entry.account.type} / {entry.account.currency}
                </p>
              </div>
              <div className="hidden min-w-0 md:block">
                <p className="truncate font-semibold text-ink">
                  {transaction.type}
                </p>
                <p className="mt-1 text-xs text-muted">{transaction.status}</p>
              </div>
              <p className="font-semibold text-ink">
                <Amount currency={entry.currency} value={entry.amount} />
              </p>
              <p className="hidden text-xs text-muted md:block">
                <Timestamp value={entry.createdAt} />
              </p>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

function SummaryCard({
  label,
  totals,
}: {
  label: string;
  totals: Record<string, number>;
}) {
  return (
    <div className="rounded-lg border border-border bg-[#080d1a]/80 p-4">
      <p className="text-xs font-semibold uppercase text-muted">{label}</p>
      <div className="mt-3 space-y-2">
        {Object.entries(totals).map(([currency, amount]) => (
          <p className="text-sm font-semibold text-ink" key={currency}>
            <Amount currency={currency} value={amount.toFixed(currency === 'BRL' ? 2 : 6)} />
          </p>
        ))}
      </div>
    </div>
  );
}

function summarize(entries: LedgerEntry[]) {
  const debits: Record<string, number> = {};
  const credits: Record<string, number> = {};

  for (const entry of entries) {
    const bucket = entry.direction === 'DEBIT' ? debits : credits;
    bucket[entry.currency] =
      (bucket[entry.currency] ?? 0) + Number(entry.amount);
  }

  const currencies = new Set([
    ...Object.keys(debits),
    ...Object.keys(credits),
  ]);
  const balanced = [...currencies].every(
    (currency) =>
      Math.abs((debits[currency] ?? 0) - (credits[currency] ?? 0)) < 0.000001,
  );

  return {
    balanced,
    credits,
    debits,
  };
}
