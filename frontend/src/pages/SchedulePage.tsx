import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Info, Save } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { api, errorMessage } from '@/services/api';
import type { ActivityType, ScheduleDay, WorkoutPlan } from '@/types';
import { ErrorState, PageHeader, PageLoader, Spinner, cn } from '@/components/ui';
import { WEEKDAYS, WEEK_ORDER } from '@/utils/format';

const TYPES: Array<{ value: ActivityType; label: string }> = [
  { value: 'workout', label: 'Musculação' },
  { value: 'bjj', label: 'Jiu-jitsu' },
  { value: 'rest', label: 'Descanso' },
];

export function SchedulePage() {
  const navigate = useNavigate();
  const { data, error, loading, reload } = useAsync(
    () =>
      Promise.all([
        api.get<{ schedule: { days: ScheduleDay[] } }>('/schedule'),
        api.get<{ workouts: WorkoutPlan[] }>('/workouts'),
      ]),
    [],
  );
  const [days, setDays] = useState<ScheduleDay[]>([]);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (data) setDays(data[0].schedule.days);
  }, [data]);

  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorState message={error ?? 'Erro'} onRetry={() => reload()} />;
  const workouts = data[1].workouts;

  const update = (weekday: number, patch: Partial<ScheduleDay>) =>
    setDays((prev) => prev.map((d) => (d.weekday === weekday ? { ...d, ...patch } : d)));

  const usedPlans = days.filter((d) => d.type === 'workout').map((d) => d.workoutPlanId);
  const missingPlans = workouts.filter((w) => !usedPlans.includes(w._id));

  async function save() {
    setSaving(true);
    setErr(null);
    try {
      await api.put('/schedule', {
        days: days.map((d) => ({
          weekday: d.weekday,
          type: d.type,
          workoutPlanId: d.type === 'workout' ? d.workoutPlanId : null,
          label: d.type === 'workout' ? undefined : d.label,
        })),
      });
      navigate('/semana');
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  function applyPreset(preset: 'wed-fri' | 'mon-wed') {
    const byCode = Object.fromEntries(workouts.map((w) => [w.code, w._id]));
    const layout: Record<number, { type: ActivityType; code?: string }> =
      preset === 'wed-fri'
        ? {
            1: { type: 'workout', code: 'upper-a' },
            2: { type: 'workout', code: 'lower-a' },
            3: { type: 'bjj' },
            4: { type: 'workout', code: 'upper-b' },
            5: { type: 'bjj' },
            6: { type: 'workout', code: 'lower-b' },
            0: { type: 'rest' },
          }
        : {
            1: { type: 'bjj' },
            2: { type: 'workout', code: 'upper-a' },
            3: { type: 'bjj' },
            4: { type: 'workout', code: 'lower-a' },
            5: { type: 'workout', code: 'upper-b' },
            6: { type: 'workout', code: 'lower-b' },
            0: { type: 'rest' },
          };
    setDays(
      WEEK_ORDER.map((wd) => {
        const l = layout[wd];
        return {
          weekday: wd,
          type: l.type,
          workoutPlanId: l.code ? byCode[l.code] ?? workouts[0]?._id ?? null : null,
          label: l.type === 'bjj' ? 'Jiu-jitsu' : l.type === 'rest' ? 'Descanso' : '',
        };
      }),
    );
  }

  return (
    <div>
      <PageHeader title="Agenda semanal" subtitle="Defina a atividade de cada dia" back="/semana" />

      <div className="card mb-4">
        <p className="label mb-2">Modelos rápidos</p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button className="btn-secondary py-2.5 text-sm" onClick={() => applyPreset('wed-fri')}>
            Jiu-jitsu quarta e sexta
          </button>
          <button className="btn-secondary py-2.5 text-sm" onClick={() => applyPreset('mon-wed')}>
            Jiu-jitsu segunda e quarta
          </button>
        </div>
        <p className="mt-2 flex gap-1.5 text-xs text-subtle">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Com jiu-jitsu na segunda e quarta, os treinos de musculação são redistribuídos para terça, quinta, sexta e sábado.
        </p>
      </div>

      <div className="flex flex-col gap-2.5">
        {WEEK_ORDER.map((wd) => {
          const day = days.find((d) => d.weekday === wd);
          if (!day) return null;
          return (
            <div key={wd} className="card">
              <p className="mb-2 font-semibold">{WEEKDAYS[wd]}</p>
              <div className="mb-2 grid grid-cols-3 gap-1.5">
                {TYPES.map((t) => (
                  <button
                    key={t.value}
                    onClick={() =>
                      update(wd, {
                        type: t.value,
                        workoutPlanId: t.value === 'workout' ? day.workoutPlanId ?? workouts[0]?._id ?? null : null,
                        label: t.value === 'bjj' ? 'Jiu-jitsu' : t.value === 'rest' ? 'Descanso' : day.label,
                      })
                    }
                    className={cn(
                      'rounded-lg border px-2 py-2 text-xs font-medium transition',
                      day.type === t.value ? 'border-gold bg-gold/10 text-gold' : 'border-line text-muted',
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              {day.type === 'workout' && (
                <select
                  className="w-full"
                  value={day.workoutPlanId ?? ''}
                  onChange={(e) => update(wd, { workoutPlanId: e.target.value })}
                >
                  {workouts.map((w) => (
                    <option key={w._id} value={w._id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          );
        })}
      </div>

      {missingPlans.length > 0 && (
        <p className="mt-3 text-sm text-gold">
          Atenção: {missingPlans.map((w) => w.name).join(', ')} não está na agenda.
        </p>
      )}
      {err && <p className="mt-3 text-sm text-danger">{err}</p>}

      <button className="btn-primary mt-5 w-full py-4" disabled={saving} onClick={save}>
        {saving ? <Spinner className="h-5 w-5 text-ink" /> : <Save className="h-5 w-5" />} Salvar agenda
      </button>
    </div>
  );
}
