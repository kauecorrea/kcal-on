import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { LineChart, Pencil, Play, TrendingUp } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { api, errorMessage } from '@/services/api';
import type { LastPerformance, WorkoutPlan, WorkoutSession } from '@/types';
import { ErrorState, PageHeader, PageLoader } from '@/components/ui';
import { formatShortDate, restLabel, todayLocal } from '@/utils/format';

export function WorkoutDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, error, loading, reload } = useAsync(
    () => api.get<{ workout: WorkoutPlan; lastPerformance: Record<string, LastPerformance> }>(`/workouts/${id}`),
    [id],
  );
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorState message={error ?? 'Erro'} onRetry={() => reload()} />;
  const { workout, lastPerformance } = data;

  async function start() {
    setBusy(true);
    setErr(null);
    try {
      const res = await api.post<{ session: WorkoutSession }>('/workout-sessions', {
        workoutPlanId: workout._id,
        date: todayLocal(),
      });
      navigate(`/sessoes/${res.session._id}`);
    } catch (e) {
      setErr(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        title={workout.name}
        subtitle={`${workout.exercises.length} exercícios · ${workout.totalSets} séries`}
        back="/treinos"
        action={
          <Link to={`/treinos/${workout._id}/editar`} className="btn-secondary px-3 py-2 text-sm">
            <Pencil className="h-4 w-4" /> Editar
          </Link>
        }
      />
      {workout.description && <p className="-mt-2 mb-4 text-sm text-muted">{workout.description}</p>}

      <div className="flex flex-col gap-2.5">
        {workout.exercises.map((e, i) => {
          const last = lastPerformance[e.exerciseId];
          const done = last?.sets.filter((s) => s.completed) ?? [];
          const hitTop = done.length >= e.sets && done.every((s) => (s.reps ?? 0) >= e.repsMax);
          return (
            <div key={e._id ?? e.exerciseId} className="card">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-3 text-xs font-bold text-muted">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{e.name}</p>
                  <p className="text-sm text-muted">
                    <span className="font-semibold text-white">{e.sets}</span> séries ×{' '}
                    <span className="font-semibold text-white">
                      {e.repsMin}–{e.repsMax}
                    </span>{' '}
                    reps · descanso {e.restLabel || restLabel(e.restSeconds)}
                  </p>
                  {last && (
                    <p className="mt-1 text-xs text-subtle">
                      Último ({formatShortDate(last.date)}):{' '}
                      {done.map((s) => `${s.weight ?? 0}kg×${s.reps ?? 0}`).join(' · ')}
                    </p>
                  )}
                  {hitTop && (
                    <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-success">
                      <TrendingUp className="h-3.5 w-3.5" /> Pronto para aumentar a carga
                    </p>
                  )}
                </div>
                <Link
                  to={`/exercicios/${e.exerciseId}`}
                  className="btn-ghost p-2"
                  aria-label={`Histórico de ${e.name}`}
                >
                  <LineChart className="h-5 w-5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {err && <p className="mt-3 text-sm text-danger">{err}</p>}
      <button className="btn-primary mt-5 w-full py-4 text-base" disabled={busy} onClick={start}>
        <Play className="h-5 w-5" /> Iniciar treino hoje
      </button>
    </div>
  );
}
