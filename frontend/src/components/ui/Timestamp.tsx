interface TimestampProps {
  format?: 'absolute' | 'relative';
  locale?: string;
  value: Date | string | number;
}

const absoluteFormatter = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const relativeFormatter = new Intl.RelativeTimeFormat('pt-BR', {
  numeric: 'auto',
});

const units = [
  ['year', 1000 * 60 * 60 * 24 * 365],
  ['month', 1000 * 60 * 60 * 24 * 30],
  ['day', 1000 * 60 * 60 * 24],
  ['hour', 1000 * 60 * 60],
  ['minute', 1000 * 60],
  ['second', 1000],
] as const;

export function Timestamp({
  format = 'relative',
  locale = 'pt-BR',
  value,
}: TimestampProps) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return <time>--</time>;
  }

  if (format === 'absolute') {
    return (
      <time dateTime={date.toISOString()}>
        {new Intl.DateTimeFormat(locale, {
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(date)}
      </time>
    );
  }

  return (
    <time dateTime={date.toISOString()} title={absoluteFormatter.format(date)}>
      {formatRelative(date)}
    </time>
  );
}

function formatRelative(date: Date) {
  const diffMs = date.getTime() - Date.now();
  const unit = units.find(([, value]) => Math.abs(diffMs) >= value);

  if (!unit) {
    return 'agora';
  }

  const [name, value] = unit;
  return relativeFormatter.format(
    Math.round(diffMs / value),
    name as Intl.RelativeTimeFormatUnit,
  );
}
