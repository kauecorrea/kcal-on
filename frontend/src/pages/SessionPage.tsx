import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Clock,
  LineChart,
  Plus,
  RotateCcw,
  Timer,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { RestTimerBar } from '@/components/RestTimerBar';
import { ErrorState, PageHeader, PageLoader, ProgressBar, Spinner, cn } from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { useRestTimer } from '@/hooks/useRestTimer';
import { api, errorMessage } from '@/services/api';
import type { LastPerformance, SessionExercise, WorkoutSession } from '@/types';
import { durationMinutes, formatLongDate, formatNumber, formatShortDate, formatTime, restLabel } from '@/utils/format';

export function SessionPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, error, loading, reload } = useAsync(
    () =>
      api.get<{ session: WorkoutSession; lastPerformance: Record<string, LastPerformance> }>(
        `/workout-sessions/${id}`,
      ),
    [id],
  );

  const [exercises, setExercises] = useState<SessionExercise[]>([]);
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<WorkoutSession['status']>('in_progress');
  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>({});

  const timer = useRestTimer();
  const dirtyRef = useRef(false);
  const latestRef = useRef({ exercises, notes });
  latestRef.current = { exercises, notes };

  useEffect(() => {
    if (!data) return;
    setExercises(data.session.exercises);
    setNotes(data.session.notes ?? '');
    setStatus(data.session.status);
    dirtyRef.current = false;
  }, [data]);

  async function persist(
    nextExercises = latestRef.current.exercises,
    nextNotes = latestRef.current.notes,
    nextStatus?: WorkoutSession['status'],
  ) {
    if (!id) return;
    setSaving(true);
    setSaveErr(null);
    try {
      const res = await api.put<{ session: WorkoutSession }>(`/workout-sessions/${id}`, {
        exercises: nextExercises.map((e) => ({
          exerciseId: e.exerciseId,
          completed: e.completed,
          notes: e.notes,
          sets: e.sets,
        })),
        notes: nextNotes,
        ...(nextStatus ? { status: nextStatus } : {}),
      });
      dirtyRef.current = false;
      setStatus(res.session.status);
      setLastSavedAt(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
      return res.session;
    } catch (e) {
      setSaveErr(errorMessage(e));
      return null;
    } finally {
      setSaving(false);
    }
  }

  // Auto-save após alterações (debounce de 800 ms)
  useEffect(() => {
    if (!dirtyRef.current) return;
    const t = window.setTimeout(() => {
      void persist();
    }, 800);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercises, notes]);

  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorState message={error ?? 'Sessão não encontrada'} onRetry={() => reload()} />;

  const { session, lastPerformance } = data;
  const isCompleted = status === 'completed';

  const completedSets = exercises.reduce((sum, e) => sum + e.sets.filter((s) => s.completed).length, 0);
  const totalSets = exercises.reduce((sum, e) => sum + e.sets.length, 0);
  const volume = Math.round(
    exercises.reduce(
      (sum, e) => sum + e.sets.reduce((s, x) => s + (x.completed ? (x.reps ?? 0) * (x.weight ?? 0) : 0), 0),
      0,
    ),
  );
  const duration = durationMinutes(session.startedAt, session.finishedAt);

  function mutateExercises(updater: (prev: SessionExercise[]) => SessionExercise[]) {
    dirtyRef.current = true;
    setExercises(updater);
  }

  function updateSet(exIdx: number, setIdx: number, patch: Partial<SessionExercise['sets'][number]>) {
    mutateExercises((prev) =>
      prev.map((e, i) => {
        if (i !== exIdx) return e;
        const sets = e.sets.map((s, j) => (j === setIdx ? { ...s, ...patch } : s));
        const allDone = sets.length > 0 && sets.every((s) => s.completed);
        return { ...e, sets, completed: patch.completed !== undefined ? allDone : e.completed };
      }),
    );
  }

  function toggleSetDone(exIdx: number, setIdx: number) {
    const ex = exercises[exIdx];
    const current = ex.sets[setIdx];
    const nextDone = !current.completed;
    updateSet(exIdx, setIdx, { completed: nextDone });
    if (nextDone && !isCompleted && ex.restSeconds > 0) {
      timer.start(ex.restSeconds, ex.name);
    }
  }

  function toggleExerciseDone(exIdx: number) {
    mutateExercises((prev) =>
      prev.map((e, i) => (i === exIdx ? { ...e, completed: !e.completed } : e)),
    );
  }

  function addSet(exIdx: number) {
    mutateExercises((prev) =>
      prev.map((e, i) => {
        if (i !== exIdx) return e;
        const last = e.sets[e.sets.length - 1];
        return {
          ...e,
          completed: false,
          sets: [...e.sets, { reps: last?.reps ?? null, weight: last?.weight ?? null, completed: false }],
        };
      }),
    );
  }

  function removeSet(exIdx: number, setIdx: number) {
    mutateExercises((prev) =>
      prev.map((e, i) => {
        if (i !== exIdx || e.sets.length <= 1) return e;
        const sets = e.sets.filter((_, j) => j !== setIdx);
        return { ...e, sets, completed: sets.every((s) => s.completed) };
      }),
    );
  }

  async function finishWorkout() {
    timer.stop();
    const updated = await persist(exercises, notes, 'completed');
    if (updated) await reload(true);
  }

  async function reopenWorkout() {
    const updated = await persist(exercises, notes, 'in_progress');
    if (updated) await reload(true);
  }

  async function deleteSession() {
    if (!window.confirm('Excluir esta sessão de treino?')) return;
    setSaving(true);
    try {
      await api.delete(`/workout-sessions/${id}`);
      navigate('/historico', { replace: true });
    } catch (e) {
      setSaveErr(errorMessage(e));
      setSaving(false);
    }
  }

  const parseNum = (v: string): number | null => {
    if (v.trim() === '') return null;
    const n = Number(v.replace(',', '.'));
    return Number.isFinite(n) && n >= 0 ? n : null;
  };

  return (
    <div className="pb-10">
      <PageHeader
        title={session.workoutName}
        subtitle={
          <span className="capitalize">
            {formatLongDate(session.date)} · início {formatTime(session.startedAt)}
            {duration !== null && ` · ${duration} min`}
          </span>
        }
        back="/"
        action={
          <div className="flex items-center gap-1.5 text-xs text-muted">
            {saving ? (
              <>
                <Spinner className="h-4 w-4" /> Salvando
              </>
            ) : lastSavedAt ? (
              <span>Salvo {lastSavedAt}</span>
            ) : null}
          </div>
        }
      />

      {/* Resumo da sessão */}
      <div className="card mb-4">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="text-muted">
            Séries: <strong className="text-white">{completedSets}</strong>/{totalSets}
          </span>
          <span className="text-muted">
            Volume: <strong className="text-gold">{formatNumber(volume)} kg</strong>
          </span>
        </div>
        <ProgressBar value={completedSets} max={totalSets} />
      </div>

      {/* Lista de exercícios */}
      <div className="flex flex-col gap-3">
        {exercises.map((ex, exIdx) => {
          const last = lastPerformance[ex.exerciseId];
          const lastDone = last?.sets.filter((s) => s.completed) ?? [];
          const lastHitTop =
            lastDone.length >= ex.targetSets && lastDone.every((s) => (s.reps ?? 0) >= ex.repsMax);
          const showNotes = expandedNotes[ex.exerciseId] || Boolean(ex.notes);

          return (
            <section
              key={ex.exerciseId}
              className={cn('card transition', ex.completed && 'border-success/40 bg-success/[0.03]')}
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => toggleExerciseDone(exIdx)}
                  className={cn(
                    'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition',
                    ex.completed
                      ? 'border-success bg-success text-ink'
                      : 'border-line bg-surface-2 text-transparent hover:border-gold/60',
                  )}
                  aria-label={`Marcar ${ex.name} como concluído`}
                >
                  <Check className="h-4 w-4 stroke-[3]" />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-semibold leading-snug">{ex.name}</h2>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        className="btn-ghost p-1.5 text-gold"
                        onClick={() => timer.start(ex.restSeconds || 90, ex.name)}
                        title={`Iniciar descanso (${restLabel(ex.restSeconds)})`}
                        aria-label="Iniciar cronômetro de descanso"
                      >
                        <Timer className="h-4 w-4" />
                      </button>
                      <Link
                        to={`/exercicios/${ex.exerciseId}`}
                        className="btn-ghost p-1.5"
                        aria-label={`Histórico de ${ex.name}`}
                      >
                        <LineChart className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                  <p className="text-xs text-muted">
                    Meta: {ex.targetSets} × {ex.repsMin}–{ex.repsMax} reps · descanso {restLabel(ex.restSeconds)}
                  </p>
                  {last && (
                    <p className="mt-1 text-xs text-subtle">
                      Anterior ({formatShortDate(last.date)}):{' '}
                      {lastDone.map((s) => `${s.weight ?? 0}kg×${s.reps ?? 0}`).join(' · ')}
                    </p>
                  )}
                  {lastHitTop && (
                    <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-success">
                      <TrendingUp className="h-3.5 w-3.5" /> Último treino bateu {ex.repsMax} reps — considere subir carga
                    </p>
                  )}
                </div>
              </div>

              {/* Cabeçalho das séries */}
              <div className="mt-3 grid grid-cols-[2rem_1fr_1fr_2.75rem] items-center gap-2 px-1 text-[10px] font-semibold uppercase tracking-wider text-subtle">
                <span className="text-center">Série</span>
                <span className="text-center">Carga (kg)</span>
                <span className="text-center">Reps</span>
                <span className="text-center">Feito</span>
              </div>

              <div className="mt-1.5 flex flex-col gap-2">
                {ex.sets.map((s, setIdx) => (
                  <div
                    key={setIdx}
                    className={cn(
                      'grid grid-cols-[2rem_1fr_1fr_2.75rem] items-center gap-2 rounded-xl p-1 transition',
                      s.completed && 'bg-success/10',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => ex.sets.length > 1 && removeSet(exIdx, setIdx)}
                      title={ex.sets.length > 1 ? 'Toque para remover série' : undefined}
                      className="flex h-10 items-center justify-center rounded-lg bg-surface-3 text-xs font-bold text-muted"
                    >
                      {setIdx + 1}
                    </button>
                    <input
                      type="number"
                      step="0.5"
                      inputMode="decimal"
                      placeholder="kg"
                      className="h-10 text-center font-semibold"
                      value={s.weight ?? ''}
                      onChange={(e) => updateSet(exIdx, setIdx, { weight: parseNum(e.target.value) })}
                    />
                    <input
                      type="number"
                      inputMode="numeric"
                      placeholder={`${ex.repsMin}-${ex.repsMax}`}
                      className="h-10 text-center font-semibold"
                      value={s.reps ?? ''}
                      onChange={(e) => updateSet(exIdx, setIdx, { reps: parseNum(e.target.value) })}
                    />
                    <button
                      type="button"
                      onClick={() => toggleSetDone(exIdx, setIdx)}
                      className={cn(
                        'flex h-10 items-center justify-center rounded-xl border transition active:scale-95',
                        s.completed
                          ? 'border-success bg-success text-ink'
                          : 'border-line bg-surface-2 text-muted hover:border-gold/60',
                      )}
                      aria-label={`Concluir série ${setIdx + 1}`}
                    >
                      <Check className="h-5 w-5 stroke-[2.5]" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  className="btn-ghost px-2.5 py-1.5 text-xs"
                  onClick={() => addSet(exIdx)}
                >
                  <Plus className="h-3.5 w-3.5" /> Série
                </button>
                {!showNotes && (
                  <button
                    type="button"
                    className="btn-ghost px-2.5 py-1.5 text-xs"
                    onClick={() => setExpandedNotes((p) => ({ ...p, [ex.exerciseId]: true }))}
                  >
                    + Observação
                  </button>
                )}
              </div>

              {showNotes && (
                <input
                  className="mt-2 w-full text-sm"
                  placeholder="Observações do exercício (execução, dor, margem)..."
                  value={ex.notes}
                  onChange={(e) =>
                    mutateExercises((prev) =>
                      prev.map((item, i) => (i === exIdx ? { ...item, notes: e.target.value } : item)),
                    )
                  }
                />
              )}
            </section>
          );
        })}
      </div>

      {/* Observações gerais */}
      <div className="card mt-4">
        <p className="label mb-2">Observações do treino</p>
        <textarea
          rows={2}
          className="w-full text-sm"
          placeholder="Como foi o treino hoje, energia, sono..."
          value={notes}
          onChange={(e) => {
            dirtyRef.current = true;
            setNotes(e.target.value);
          }}
        />
      </div>

      {saveErr && <p className="mt-3 text-sm text-danger">{saveErr}</p>}

      <div className="mt-5 flex flex-col gap-2.5">
        {!isCompleted ? (
          <button className="btn-primary w-full py-4 text-base" disabled={saving} onClick={finishWorkout}>
            <CheckCircle2 className="h-5 w-5" /> Finalizar treino
          </button>
        ) : (
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-success/40 bg-success/10 px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-medium text-success">
              <Clock className="h-4 w-4" />
              Treino finalizado {session.finishedAt ? `às ${formatTime(session.finishedAt)}` : ''}
            </div>
            <button className="btn-secondary px-3 py-1.5 text-xs" disabled={saving} onClick={reopenWorkout}>
              <RotateCcw className="h-3.5 w-3.5" /> Reabrir
            </button>
          </div>
        )}

        <button className="btn-danger w-full py-3 text-sm" disabled={saving} onClick={deleteSession}>
          <Trash2 className="h-4 w-4" /> Excluir sessão
        </button>
      </div>

      <RestTimerBar
        running={timer.running}
        remaining={timer.remaining}
        duration={timer.duration}
        label={timer.label}
        onAdd={timer.add}
        onStop={timer.stop}
      />
    </div>
  );
}
