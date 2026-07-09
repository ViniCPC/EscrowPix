import { FileQuestion } from 'lucide-react';
import { EmptyState } from '../components/ui';

export function NotFoundPage() {
  return (
    <EmptyState
      action={
        <a className="text-sm font-semibold text-brand-500" href="/">
          Voltar para contratos
        </a>
      }
      icon={<FileQuestion className="size-5" />}
      message="A rota informada nao existe neste fluxo."
      title="Pagina nao encontrada"
    />
  );
}
