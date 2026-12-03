import { useRegisterSW } from 'virtual:pwa-register/react';
import { RefreshCw, X } from 'lucide-react';

export function PwaUpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;

  return (
    <div className="fixed inset-x-4 bottom-24 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-gold/40 bg-surface-2 p-3 shadow-xl md:bottom-6">
      <RefreshCw className="h-5 w-5 shrink-0 text-gold" />
      <p className="flex-1 text-sm">Nova versão do KFit disponível.</p>
      <button className="btn-primary px-3 py-2 text-sm" onClick={() => updateServiceWorker(true)}>
        Atualizar
      </button>
      <button className="btn-ghost p-2" onClick={() => setNeedRefresh(false)} aria-label="Fechar">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
