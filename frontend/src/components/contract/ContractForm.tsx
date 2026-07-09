import type { FormEvent } from 'react';
import { useState } from 'react';
import type { CreateContractInput } from '../../lib/contracts';
import { navigate } from '../../lib/navigation';
import { Button, Card, Input } from '../ui';

interface ContractFormProps {
  error?: string | null;
  loading?: boolean;
  onSubmit(input: CreateContractInput): void;
}

interface FormState {
  amountUsdc: string;
  contractorName: string;
  deadline: string;
  freelancerName: string;
  freelancerWallet: string;
}

const defaultDeadline = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7)
  .toISOString()
  .slice(0, 16);

export function ContractForm({
  error,
  loading = false,
  onSubmit,
}: ContractFormProps) {
  const [form, setForm] = useState<FormState>({
    amountUsdc: '100',
    contractorName: '',
    deadline: defaultDeadline,
    freelancerName: '',
    freelancerWallet: '',
  });
  const [fieldErrors, setFieldErrors] = useState<Partial<FormState>>({});

  function updateField(name: keyof FormState, value: string) {
    setForm((current) => ({
      ...current,
      [name]: value,
    }));
    setFieldErrors((current) => ({
      ...current,
      [name]: undefined,
    }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const errors = validate(form);
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    onSubmit({
      contractorName: form.contractorName.trim(),
      freelancerName: form.freelancerName.trim(),
      freelancerWallet: form.freelancerWallet.trim(),
      amountUsdc: Number(form.amountUsdc),
      deadline: new Date(form.deadline).toISOString(),
    });
  }

  return (
    <Card>
      <form className="grid gap-5" onSubmit={submit}>
        <div className="grid gap-4 md:grid-cols-2">
          <Input
            error={fieldErrors.contractorName}
            label="Contratante"
            name="contractorName"
            onChange={(event) => updateField('contractorName', event.target.value)}
            placeholder="Empresa X"
            value={form.contractorName}
          />
          <Input
            error={fieldErrors.freelancerName}
            label="Freelancer"
            name="freelancerName"
            onChange={(event) => updateField('freelancerName', event.target.value)}
            placeholder="Joao Freelancer"
            value={form.freelancerName}
          />
        </div>

        <Input
          error={fieldErrors.freelancerWallet}
          label="Wallet Solana do freelancer"
          name="freelancerWallet"
          onChange={(event) => updateField('freelancerWallet', event.target.value)}
          placeholder="wallet_solana_aqui"
          value={form.freelancerWallet}
        />

        <div className="grid gap-4 md:grid-cols-2">
          <Input
            error={fieldErrors.amountUsdc}
            inputMode="decimal"
            label="Valor em USDC"
            min="0.000001"
            name="amountUsdc"
            onChange={(event) => updateField('amountUsdc', event.target.value)}
            placeholder="100"
            step="0.000001"
            type="number"
            value={form.amountUsdc}
          />
          <Input
            error={fieldErrors.deadline}
            label="Prazo"
            name="deadline"
            onChange={(event) => updateField('deadline', event.target.value)}
            type="datetime-local"
            value={form.deadline}
          />
        </div>

        {error ? (
          <p className="rounded-md bg-risk-50 px-3 py-2 text-sm font-medium text-risk-700">
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-5">
          <Button onClick={() => navigate('/')} variant="secondary">
            Cancelar
          </Button>
          <Button loading={loading} type="submit">
            Criar contrato
          </Button>
        </div>
      </form>
    </Card>
  );
}

function validate(form: FormState) {
  const errors: Partial<FormState> = {};
  const amount = Number(form.amountUsdc);
  const deadline = new Date(form.deadline);

  if (!form.contractorName.trim()) {
    errors.contractorName = 'Informe o contratante';
  }

  if (!form.freelancerName.trim()) {
    errors.freelancerName = 'Informe o freelancer';
  }

  if (!form.freelancerWallet.trim()) {
    errors.freelancerWallet = 'Informe a wallet';
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    errors.amountUsdc = 'Informe um valor positivo';
  }

  if (Number.isNaN(deadline.getTime())) {
    errors.deadline = 'Informe um prazo valido';
  }

  return errors;
}
