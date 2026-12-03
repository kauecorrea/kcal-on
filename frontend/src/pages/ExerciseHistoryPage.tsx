import { Link, useParams } from 'react-router-dom';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { LineChart as LineChartIcon, TrendingUp } from 'lucide-react';
import { EmptyState, ErrorState, PageHeader, PageLoader, Stat } from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { api } from '@/services/api';
import type { ExerciseHistoryEntry } from '@/types';
import { formatNumber, formatShortDate } from '@/utils/format';

interface HistoryResponse {
  exercise: { _id: string; name: string; muscleGroups: string[] };
  entries: ExerciseHistoryEntry[];
}

export function ExerciseHistoryPage() {
  const { exerciseId } = useParams();
  const { data, error, loading, reload } = useAsync(
    () => api.get<HistoryResponse>(`/workout-sessions/history/${exerciseId}`),
    [exerciseId],
  );

  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorState message={error ?? 'Erro ao carregar'} onRetry={() => reload()} />;

  const { exercise, entries } = data;
  const chartData = [...entries]
    .reverse()
    .map((e) => ({ date: formatShortDate(e.date), peso: e.topWeight, e1rm: e.estimated1RM }));

  const bestWeight = entries.reduce((m, e) => Math.max(m, e.topWeight), 0);
  const best1RM = entries.reduce((m, e) => Math.max(m, e.estimated1RM), 0);

  return (
    <div>
      <PageHeader
        title={exercise.name}
        subtitle={`${entries.length} ${entries.length === 1 ? 'registro' : 'registros'}`}
        back="/treinos"
      />

      {entries.length === 0 ? (
        <EmptyState icon={<LineChartIcon className="h-8 w-8" />} title="Sem registros concluídos ainda">
          Conclua uma sessão com este exercício para acompanhar a evolução de carga.
        </EmptyState>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Maior carga" value={`${formatNumber(bestWeight, 1)} kg`} />
            <Stat label="1RM estimado" value={`${formatNumber(best1RM, 1)} kg`} hint="fórmula de Epley" />
          </div>

          {chartData.length >= 2 && (
            <div className="card">
              <p className="label mb-3">Evolução de carga (kg)</p>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid stroke="#262626" strokeDasharray="3 3" />
                    <XAxis dataKey="date" stroke="#737373" fontSize={11} />
                    <YAxis stroke="#737373" fontSize={11} domain={['auto', 'auto']} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#141414',
                        borderColor: '#2c2c2c',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="peso"
                      name="Carga máx (kg)"
                      stroke="#d4af37"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#d4af37' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="e1rm"
                      name="1RM est. (kg)"
                      stroke="#60a5fa"
                      strokeWidth={1.5}
                      strokeDasharray="4 4"
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2.5">
            {entries.map((entry) => {
              const done = entry.sets.filter((s) => s.completed);
              return (
                <Link
                  key={entry.sessionId}
                  to={`/sessoes/${entry.sessionId}`}
                  className="card transition hover:border-gold/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold">
                      {formatShortDate(entry.date)} · {entry.workoutName}
                    </p>
                    <span className="text-sm font-bold text-gold">{formatNumber(entry.topWeight, 1)} kg</span>
                  </div>
                  <p className="mt-1.5 text-sm text-muted">
                    {done.map((s) => `${s.weight ?? 0}kg × ${s.reps ?? 0}`).join('  ·  ')}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-subtle">
                    <span>Volume: {formatNumber(entry.volume)} kg</span>
                    {entry.hitTopOfRange && (
                      <span className="inline-flex items-center gap-1 font-medium text-success">
                        <TrendingUp className="h-3.5 w-3.5" /> Bateu o topo ({entry.repsMax} reps)
                      </span>
                    )}
                  </div>
                  {entry.notes && <p className="mt-1.5 text-xs italic text-muted">“{entry.notes}”</p>}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
