import { Minus, Plus, Timer, X } from 'lucide-react';
import { formatSeconds } from '@/utils/format';

interface Props {
  running: boolean;
  remaining: number;
  duration: number;
  label: string;
  onAdd: (seconds: number) => void;
  onStop: () => void;
}

/** Barra flutuante do cronômetro de descanso. */
export function RestTimerBar({ running, remaining, duration, label, onAdd, onStop }: Props) {
  if (!running) return null;
  const done = remaining === 0;
  const pct = duration > 0 ? ((duration - remaining) / duration) * 100 : 100;

  return (
    <div className="fixed inset-x-3 bottom-20 z-40 mx-auto max-w-md md:bottom-6">
      <div
        className={`overflow-hidden rounded-2xl border shadow-2xl backdrop-blur ${
          done ? 'border-success/50 bg-success/15' : 'border-gold/40 bg-surface-2/95'
        }`}
      >
        <div className="h-1 bg-surface-3">
          <div className={`h-full ${done ? 'bg-success' : 'bg-gold'} transition-all`} style={{ width: `${pct}%` }} />
        </div>
        <div className="flex items-center gap-3 px-4 py-3">
          <Timer className={`h-6 w-6 ${done ? 'text-success' : 'text-gold'}`} />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted">{done ? 'Descanso concluído — próxima série!' : `Descanso${label ? ` · ${label}` : ''}`}</p>
            <p className="font-mono text-2xl font-bold tabular-nums">{formatSeconds(remaining)}</p>
          </div>
          <button className="btn-secondary h-10 w-10 p-0" onClick={() => onAdd(-15)} aria-label="Menos 15 segundos">
            <Minus className="h-4 w-4" />
          </button>
          <button className="btn-secondary h-10 w-10 p-0" onClick={() => onAdd(15)} aria-label="Mais 15 segundos">
            <Plus className="h-4 w-4" />
          </button>
          <button className="btn-ghost h-10 w-10 p-0" onClick={onStop} aria-label="Fechar cronômetro">
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
