import { Link } from 'react-router-dom';
import { ChevronRight, Dumbbell } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { api } from '@/services/api';
import type { WorkoutPlan } from '@/types';
import { EmptyState, ErrorState, PageHeader, PageLoader } from '@/components/ui';
import { WEEKDAYS } from '@/utils/format';

export function WorkoutsPage() {
  const { data, error, loading, reload } = useAsync(() => api.get<{ workouts: WorkoutPlan[] }>('/workouts'), []);

  return (
    <div>
      <PageHeader title="Treinos" subtitle="Sua divisão Upper / Lower" />
      {loading && !data ? (
        <PageLoader />
      ) : error || !data ? (
        <ErrorState message={error ?? 'Erro'} onRetry={() => reload()} />
      ) : data.workouts.length === 0 ? (
        <EmptyState icon={<Dumbbell className="h-8 w-8" />} title="Nenhum treino cadastrado" />
      ) : (
        <div className="flex flex-col gap-3">
          {data.workouts.map((w) => (
            <Link key={w._id} to={`/treinos/${w._id}`} className="card flex items-center gap-4 transition hover:border-gold/40">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gold/10 text-sm font-extrabold text-gold">
                {w.name
                  .split(' ')
                  .map((p) => p[0])
                  .join('')}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-lg font-semibold">{w.name}</p>
                <p className="text-sm text-muted">
                  {(w.weekdays ?? []).length > 0
                    ? (w.weekdays ?? []).map((d) => WEEKDAYS[d]).join(', ')
                    : 'Fora da agenda'}{' '}
                  · {w.exercises.length} exercícios · {w.totalSets} séries
                </p>
              </div>
              <ChevronRight className="h-5 w-5 text-subtle" />
            </Link>
          ))}
        </div>
      )}

      <div className="card mt-5 text-sm text-muted">
        <p className="label mb-1.5 text-gold">Progressão dupla</p>
        Quando atingir o limite superior de repetições em todas as séries, com boa execução e a margem de esforço
        planejada, aumente a carga gradualmente.
      </div>
    </div>
  );
}
