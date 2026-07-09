interface AmountProps {
  currency: 'BRL' | 'USDC' | string;
  value: number | string | null | undefined;
}

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

const tokenFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 6,
});

export function Amount({ currency, value }: AmountProps) {
  if (value === null || value === undefined || value === '') {
    return <span>--</span>;
  }

  const numericValue = Number(value);

  if (!Number.isFinite(numericValue)) {
    return <span>--</span>;
  }

  if (currency === 'BRL') {
    return <span>{brlFormatter.format(numericValue)}</span>;
  }

  return (
    <span>
      {tokenFormatter.format(numericValue)} {currency}
    </span>
  );
}
