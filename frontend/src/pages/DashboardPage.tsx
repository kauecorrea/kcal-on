import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, ChevronRight, Flame, Moon, Play, Scale, Swords, Target, Dumbbell } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { api, errorMessage } from '@/services/api';
import type { DashboardToday, WorkoutSession } from '@/types';
import { ErrorState, PageLoader, ProgressBar, ProgressRing, StatusBadge, cn } from '@/components/ui';
import { WEEKDAYS_SHORT, formatLongDate, formatNumber, greeting, todayLocal } from '@/utils/format';

export function DashboardPage() {
  const navigate = useNavigate();
  const today = todayLocal();
  const { data, error, loading, reload } = useAsync(
    () => api.get<DashboardToday>(`/dashboard/today?today=${today}`),
    [today],
  );
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorState message={error ?? 'Erro ao carregar'} onRetry={() => reload()} />;

  const firstName = data.user.name.split(' ')[0];
  const { summary } = data.week;

  async function startWorkout(planId: string) {
    setBusy(true);
    setActionError(null);
    try {
      const res = await api.post<{ session: WorkoutSession }>('/workout-sessions', { workoutPlanId: planId, date: today });
      navigate(`/sessoes/${res.session._id}`);
    } catch (err) {
      setActionError(errorMessage(err));
      setBusy(false);
    }
  }

  async function logActivity(type: 'bjj' | 'workout', status: 'done' | 'missed') {
    setBusy(true);
    setActionError(null);
    try {
      await api.post('/activity-logs', { date: today, type, status });
      await reload(true);
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const completedToday = data.todaySessions.find((s) => s.status === 'completed');

  return (
    <div className="flex flex-col gap-4">
      <header className="mb-1">
        <p className="text-sm capitalize text-muted">{formatLongDate(data.date)}</p>
        <h1 className="text-2xl font-bold tracking-tight">
          {greeting()}, <span className="text-gold">{firstName}</span>
        </h1>
        {data.program && data.program.week > 0 && (
          <p className="mt-1 text-xs text-subtle">
            Semana {data.program.week}/{data.program.totalWeeks} · {data.program.phase}
          </p>
        )}
      </header>

      {/* Treino em andamento */}
      {data.activeSession && (
        <Link
          to={`/sessoes/${data.activeSession._id}`}
          className="card flex items-center gap-4 border-gold/50 bg-gold/5"
        >
          <ProgressRing value={data.activeSession.completedSets} max={data.activeSession.totalSets} size={52}>
            <span className="text-xs">
              {data.activeSession.completedSets}/{data.activeSession.totalSets}
            </span>
          </ProgressRing>
          <div className="flex-1">
            <p className="label text-gold">Treino em andamento</p>
            <p className="text-lg font-semibold">{data.activeSession.workoutName}</p>
          </div>
          <ChevronRight className="h-5 w-5 text-gold" />
        </Link>
      )}

      {/* Atividade de hoje */}
      <section className="card p-5">
        <div className="mb-3 flex items-center justify-between">
          <p className="label">Atividade de hoje</p>
          <StatusBadge status={data.todayStatus} />
        </div>

        {data.planned.type === 'workout' && data.plannedWorkout && (
          <>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gold/10">
                <Dumbbell className="h-6 w-6 text-gold" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">{data.plannedWorkout.name}</h2>
                <p className="text-sm text-muted">
                  {data.plannedWorkout.exerciseCount} exercícios · {data.plannedWorkout.totalSets} séries
                </p>
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              {completedToday ? (
                <Link to={`/sessoes/${completedToday._id}`} className="btn-secondary flex-1">
                  <Check className="h-5 w-5 text-success" /> Ver treino concluído
                </Link>
              ) : data.activeSession ? (
                <Link to={`/sessoes/${data.activeSession._id}`} className="btn-primary flex-1 py-4 text-base">
                  <Play className="h-5 w-5" /> Continuar treino
                </Link>
              ) : (
                <button
                  className="btn-primary flex-1 py-4 text-base"
                  disabled={busy}
                  onClick={() => startWorkout(data.plannedWorkout!._id)}
                >
                  <Play className="h-5 w-5" /> Iniciar treino
                </button>
              )}
              <Link to={`/treinos/${data.plannedWorkout._id}`} className="btn-secondary px-4" aria-label="Ver ficha">
                <ChevronRight className="h-5 w-5" />
              </Link>
            </div>
          </>
        )}

        {data.planned.type === 'bjj' && (
          <>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gold/10">
                <Swords className="h-6 w-6 text-gold" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">{data.planned.label}</h2>
                <p className="text-sm text-muted">Treino de jiu-jitsu programado</p>
              </div>
            </div>
            {data.todayStatus !== 'done' && (
              <div className="mt-5 grid grid-cols-2 gap-2">
                <button className="btn-primary py-4" disabled={busy} onClick={() => logActivity('bjj', 'done')}>
                  <Check className="h-5 w-5" /> Realizado
                </button>
                <button className="btn-secondary py-4" disabled={busy} onClick={() => logActivity('bjj', 'missed')}>
                  Não fui
                </button>
              </div>
            )}
          </>
        )}

        {data.planned.type === 'rest' && (
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-info/10">
              <Moon className="h-6 w-6 text-info" />
            </div>
            <div>
              <h2 className="text-2xl font-bold">Descanso</h2>
              <p className="text-sm text-muted">Recuperação também faz parte do treino. Priorize 7–9 h de sono.</p>
            </div>
          </div>
        )}

        {actionError && <p className="mt-3 text-sm text-danger">{actionError}</p>}
      </section>

      {/* Indicadores */}
      <section className="grid grid-cols-2 gap-3">
        <Link to="/perfil" className="card transition hover:border-gold/40">
          <div className="flex items-center justify-between">
            <p className="label">Peso atual</p>
            <Scale className="h-4 w-4 text-subtle" />
          </div>
          <p className="mt-1.5 text-2xl font-bold">
            {data.weight ? `${formatNumber(data.weight.value, 1)} kg` : '—'}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            {data.weight?.source === 'measurement' ? 'Último registro' : 'Peso inicial · registrar'}
          </p>
        </Link>
        <Link to="/dieta" className="card transition hover:border-gold/40">
          <div className="flex items-center justify-between">
            <p className="label">Alimentação hoje</p>
            <Target className="h-4 w-4 text-subtle" />
          </div>
          <p className="mt-1.5 text-2xl font-bold">
            {data.nutrition ? `${formatNumber(data.nutrition.consumed.calories)} ` : ''}
            <span className={data.nutrition ? 'text-sm font-normal text-muted' : ''}>
              {data.nutrition ? `/ ${formatNumber(data.dailyTargets.calories)}` : formatNumber(data.dailyTargets.calories)} kcal
            </span>
          </p>
          <p className="mt-0.5 text-xs text-muted">
            {data.nutrition
              ? `Proteína: ${formatNumber(data.nutrition.consumed.protein, 0)} / ${data.dailyTargets.protein} g`
              : `${data.dailyTargets.protein} g de proteína`}
          </p>
        </Link>
        <div className="card">
          <div className="flex items-center justify-between">
            <p className="label">Sequência</p>
            <Flame className={cn('h-4 w-4', data.streak > 0 ? 'text-gold' : 'text-subtle')} />
          </div>
          <p className="mt-1.5 text-2xl font-bold">
            {data.streak} {data.streak === 1 ? 'dia' : 'dias'}
          </p>
          <p className="mt-0.5 text-xs text-muted">com atividades concluídas</p>
        </div>
        <div className="card">
          <div className="flex items-center justify-between">
            <p className="label">Próximo jiu-jitsu</p>
            <Swords className="h-4 w-4 text-subtle" />
          </div>
          <p className="mt-1.5 text-2xl font-bold">
            {data.nextBjj
              ? data.nextBjj.daysAway === 0
                ? 'Hoje'
                : data.nextBjj.daysAway === 1
                  ? 'Amanhã'
                  : WEEKDAYS_SHORT[new Date(`${data.nextBjj.date}T12:00:00`).getDay()]
              : '—'}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            {data.nextBjj ? (data.nextBjj.daysAway > 1 ? `em ${data.nextBjj.daysAway} dias` : 'programado') : 'Sem agenda'}
          </p>
        </div>
      </section>

      {/* Progresso semanal */}
      <Link to="/semana" className="card p-5 transition hover:border-gold/40">
        <div className="mb-4 flex items-center justify-between">
          <p className="label">Progresso semanal</p>
          <ChevronRight className="h-4 w-4 text-subtle" />
        </div>
        <div className="mb-4 grid grid-cols-7 gap-1.5">
          {data.week.days.map((d) => (
            <div key={d.date} className="flex flex-col items-center gap-1.5">
              <span className={cn('text-[10px] font-medium', d.isToday ? 'text-gold' : 'text-subtle')}>
                {WEEKDAYS_SHORT[d.weekday]}
              </span>
              <span
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-full border text-[10px] font-bold',
                  d.status === 'done' && 'border-success/40 bg-success/20 text-success',
                  d.status === 'missed' && 'border-danger/40 bg-danger/15 text-danger',
                  d.status === 'in_progress' && 'border-gold/50 bg-gold/15 text-gold',
                  (d.status === 'pending' || d.status === 'unlogged') && 'border-line bg-surface-2 text-muted',
                  d.status === 'rest' && 'border-transparent bg-transparent text-subtle',
                  d.isToday && 'ring-2 ring-gold/60 ring-offset-2 ring-offset-surface',
                )}
                title={d.planned.label}
              >
                {d.status === 'done' ? (
                  <Check className="h-4 w-4" />
                ) : d.planned.type === 'bjj' ? (
                  'BJJ'
                ) : d.planned.type === 'rest' ? (
                  '·'
                ) : (
                  d.planned.label
                    .split(' ')
                    .map((w) => w[0])
                    .join('')
                )}
              </span>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-3">
          <div>
            <div className="mb-1.5 flex justify-between text-sm">
              <span className="text-muted">Musculação</span>
              <span className="font-semibold">
                {summary.workouts.done}/{summary.workouts.planned}
              </span>
            </div>
            <ProgressBar value={summary.workouts.done} max={summary.workouts.planned} />
          </div>
          <div>
            <div className="mb-1.5 flex justify-between text-sm">
              <span className="text-muted">Jiu-jitsu</span>
              <span className="font-semibold">
                {summary.bjj.done}/{summary.bjj.planned}
              </span>
            </div>
            <ProgressBar value={summary.bjj.done} max={summary.bjj.planned} />
          </div>
          {data.nutrition && (
            <div>
              <div className="mb-1.5 flex justify-between text-sm">
                <span className="text-muted">Alimentação (7 dias)</span>
                <span className="font-semibold">{data.nutrition.weekDaysLogged}/7 dias</span>
              </div>
              <ProgressBar value={data.nutrition.weekDaysLogged} max={7} />
            </div>
          )}
        </div>
      </Link>
    </div>
  );
}
