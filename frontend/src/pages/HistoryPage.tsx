import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Clock, Dumbbell, History } from 'lucide-react';
import { EmptyState, ErrorState, PageHeader, PageLoader, cn } from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { api } from '@/services/api';
import type { SessionListItem } from '@/types';
import { durationMinutes, formatLongDate, formatNumber, formatTime } from '@/utils/format';

export function HistoryPage() {
  const [limit, setLimit] = useState(30);
  const { data, error, loading, reload } = useAsync(
    () => api.get<{ sessions: SessionListItem[]; total: number }>(`/workout-sessions?limit=${limit}`),
    [limit],
  );

  return (
    <div>
      <PageHeader
        title="Histórico"
        subtitle={data ? `${data.total} ${data.total === 1 ? 'sessão registrada' : 'sessões registradas'}` : ' '}
      />

      {loading && !data ? (
        <PageLoader />
      ) : error || !data ? (
        <ErrorState message={error ?? 'Erro ao carregar histórico'} onRetry={() => reload()} />
      ) : data.sessions.length === 0 ? (
        <EmptyState icon={<History className="h-8 w-8" />} title="Nenhum treino registrado ainda">
          Inicie um treino na tela inicial ou na aba Treinos para começar seu histórico.
        </EmptyState>
      ) : (
        <div className="flex flex-col gap-2.5">
          {data.sessions.map((s) => {
            const mins = durationMinutes(s.startedAt, s.finishedAt);
            const inProgress = s.status === 'in_progress';
            return (
              <Link
                key={s._id}
                to={`/sessoes/${s._id}`}
                className={cn(
                  'card flex items-center gap-3.5 transition hover:border-gold/40',
                  inProgress && 'border-gold/50',
                )}
              >
                <div
                  className={cn(
                    'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
                    inProgress ? 'bg-gold/15 text-gold' : 'bg-surface-2 text-muted',
                  )}
                >
                  <Dumbbell className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-semibold">{s.workoutName}</p>
                    {inProgress && (
                      <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-semibold text-gold">
                        Em andamento
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs capitalize text-muted">
                    {formatLongDate(s.date)} · {formatTime(s.startedAt)}
                  </p>
                  <p className="mt-1 flex items-center gap-3 text-xs text-subtle">
                    <span>
                      {s.completedSets}/{s.totalSets} séries
                    </span>
                    <span>{formatNumber(s.volume)} kg</span>
                    {mins !== null && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {mins} min
                      </span>
                    )}
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-subtle" />
              </Link>
            );
          })}

          {data.sessions.length < data.total && (
            <button className="btn-secondary mt-2 w-full" onClick={() => setLimit((l) => l + 30)}>
              Carregar mais
            </button>
          )}
        </div>
      )}
    </div>
  );
}
