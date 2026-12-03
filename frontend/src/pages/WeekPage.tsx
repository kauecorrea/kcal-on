import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, ChevronLeft, ChevronRight, Dumbbell, Moon, Play, Settings2, Swords, Undo2, X } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { api, errorMessage } from '@/services/api';
import type { WeekDay, WeekResponse, WorkoutSession } from '@/types';
import { ErrorState, PageHeader, PageLoader, ProgressBar, StatusBadge, cn } from '@/components/ui';
import { WEEKDAYS, addDays, formatDayMonth, todayLocal } from '@/utils/format';

export function WeekPage() {
  const today = todayLocal();
  const [ref, setRef] = useState(today);
  const { data, error, loading, reload } = useAsync(
    () => api.get<WeekResponse>(`/schedule/week?today=${today}&week=${ref}`),
    [ref, today],
  );

  const isCurrentWeek = data ? today >= data.weekStart && today <= data.weekEnd : true;

  return (
    <div>
      <PageHeader
        title="Semana"
        subtitle={data ? `${formatDayMonth(data.weekStart)} – ${formatDayMonth(data.weekEnd)}` : ' '}
        action={
          <Link to="/semana/agenda" className="btn-secondary px-3 py-2 text-sm">
            <Settings2 className="h-4 w-4" /> Agenda
          </Link>
        }
      />

      <div className="mb-4 flex items-center gap-2">
        <button className="btn-secondary p-2.5" onClick={() => setRef(addDays(data?.weekStart ?? ref, -7))} aria-label="Semana anterior">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button className="btn-secondary flex-1 py-2.5 text-sm" disabled={isCurrentWeek} onClick={() => setRef(today)}>
          {isCurrentWeek ? 'Semana atual' : 'Voltar para a semana atual'}
        </button>
        <button className="btn-secondary p-2.5" onClick={() => setRef(addDays(data?.weekStart ?? ref, 7))} aria-label="Próxima semana">
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {loading && !data ? (
        <PageLoader />
      ) : error || !data ? (
        <ErrorState message={error ?? 'Erro ao carregar'} onRetry={() => reload()} />
      ) : (
        <>
          <div className="card mb-4 grid grid-cols-2 gap-4">
            <div>
              <div className="mb-1.5 flex justify-between text-sm">
                <span className="text-muted">Musculação</span>
                <span className="font-semibold">
                  {data.summary.workouts.done}/{data.summary.workouts.planned}
                </span>
              </div>
              <ProgressBar value={data.summary.workouts.done} max={data.summary.workouts.planned} />
            </div>
            <div>
              <div className="mb-1.5 flex justify-between text-sm">
                <span className="text-muted">Jiu-jitsu</span>
                <span className="font-semibold">
                  {data.summary.bjj.done}/{data.summary.bjj.planned}
                </span>
              </div>
              <ProgressBar value={data.summary.bjj.done} max={data.summary.bjj.planned} />
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            {data.days.map((day) => (
              <DayCard key={day.date} day={day} today={today} onChange={() => reload(true)} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function DayCard({ day, today, onChange }: { day: WeekDay; today: string; onChange: () => void }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const isFuture = day.date > today;
  const Icon = day.planned.type === 'bjj' ? Swords : day.planned.type === 'rest' ? Moon : Dumbbell;
  const log = day.logs.find((l) => l.type === day.planned.type);
  const completedSession = day.sessions.find((s) => s.status === 'completed');
  const activeSession = day.sessions.find((s) => s.status === 'in_progress');

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setErr(null);
    try {
      await fn();
      onChange();
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function start() {
    if (!day.planned.workoutPlanId) return;
    setBusy(true);
    try {
      const res = await api.post<{ session: WorkoutSession }>('/workout-sessions', {
        workoutPlanId: day.planned.workoutPlanId,
        date: day.date,
      });
      navigate(`/sessoes/${res.session._id}`);
    } catch (e) {
      setErr(errorMessage(e));
      setBusy(false);
    }
  }

  const logStatus = (status: 'done' | 'missed') =>
    run(() => api.post('/activity-logs', { date: day.date, type: day.planned.type, status }));

  return (
    <div className={cn('card', day.isToday && 'border-gold/50')}>
      <div className="flex items-center gap-3">
        <div
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
            day.planned.type === 'rest' ? 'bg-info/10 text-info' : 'bg-gold/10 text-gold',
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className={cn('text-xs', day.isToday ? 'font-semibold text-gold' : 'text-muted')}>
            {day.isToday ? 'Hoje' : WEEKDAYS[day.weekday]} · {formatDayMonth(day.date)}
          </p>
          <p className="truncate font-semibold">{day.planned.label}</p>
          {day.planned.type === 'rest' && completedSession && (
            <p className="text-xs text-muted">Treino extra: {completedSession.workoutName}</p>
          )}
        </div>
        <StatusBadge status={day.status} />
      </div>

      {day.planned.type !== 'rest' && (
        <div className="mt-3 flex flex-wrap gap-2">
          {day.planned.type === 'workout' && (
            <>
              {completedSession ? (
                <Link to={`/sessoes/${completedSession._id}`} className="btn-secondary px-3 py-2 text-sm">
                  <Check className="h-4 w-4 text-success" /> Ver sessão
                </Link>
              ) : activeSession ? (
                <Link to={`/sessoes/${activeSession._id}`} className="btn-primary px-3 py-2 text-sm">
                  <Play className="h-4 w-4" /> Continuar
                </Link>
              ) : (
                !isFuture &&
                log?.status !== 'missed' && (
                  <button className="btn-primary px-3 py-2 text-sm" disabled={busy} onClick={start}>
                    <Play className="h-4 w-4" /> {day.isToday ? 'Iniciar treino' : 'Registrar treino'}
                  </button>
                )
              )}
            </>
          )}

          {day.planned.type === 'bjj' && !isFuture && log?.status !== 'done' && (
            <button className="btn-primary px-3 py-2 text-sm" disabled={busy} onClick={() => logStatus('done')}>
              <Check className="h-4 w-4" /> Realizado
            </button>
          )}

          {!isFuture && !completedSession && !activeSession && !log && (
            <button className="btn-secondary px-3 py-2 text-sm" disabled={busy} onClick={() => logStatus('missed')}>
              <X className="h-4 w-4" /> Não realizado
            </button>
          )}

          {log && (
            <button
              className="btn-ghost px-3 py-2 text-sm"
              disabled={busy}
              onClick={() => run(() => api.delete(`/activity-logs/${log._id}`))}
            >
              <Undo2 className="h-4 w-4" /> Desfazer registro
            </button>
          )}
        </div>
      )}
      {err && <p className="mt-2 text-sm text-danger">{err}</p>}
    </div>
  );
}
