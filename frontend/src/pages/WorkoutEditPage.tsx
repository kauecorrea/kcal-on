import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { api, errorMessage } from '@/services/api';
import type { WorkoutPlan } from '@/types';
import { ErrorState, Field, PageHeader, PageLoader, Spinner } from '@/components/ui';

interface DraftExercise {
  key: string;
  exerciseId?: string;
  name: string;
  sets: number;
  repsMin: number;
  repsMax: number;
  restSeconds: number;
  restLabel: string;
}

let keySeq = 0;
const newKey = () => `n${++keySeq}`;

export function WorkoutEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, error, loading, reload } = useAsync(() => api.get<{ workout: WorkoutPlan }>(`/workouts/${id}`), [id]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [items, setItems] = useState<DraftExercise[]>([]);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!data) return;
    setName(data.workout.name);
    setDescription(data.workout.description);
    setItems(
      data.workout.exercises.map((e) => ({
        key: e._id ?? newKey(),
        exerciseId: e.exerciseId,
        name: e.name,
        sets: e.sets,
        repsMin: e.repsMin,
        repsMax: e.repsMax,
        restSeconds: e.restSeconds,
        restLabel: e.restLabel,
      })),
    );
  }, [data]);

  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorState message={error ?? 'Erro'} onRetry={() => reload()} />;

  const update = (key: string, patch: Partial<DraftExercise>) =>
    setItems((prev) => prev.map((it) => (it.key === key ? { ...it, ...patch } : it)));

  const move = (index: number, dir: -1 | 1) =>
    setItems((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  async function save() {
    setSaving(true);
    setErr(null);
    try {
      await api.put(`/workouts/${id}`, {
        name,
        description,
        exercises: items.map((it) => ({
          exerciseId: it.exerciseId,
          name: it.name.trim(),
          sets: it.sets,
          repsMin: it.repsMin,
          repsMax: it.repsMax,
          restSeconds: it.restSeconds,
          // O rótulo personalizado só é mantido se o descanso não foi alterado
          restLabel: it.restLabel,
        })),
      });
      navigate(`/treinos/${id}`);
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  const num = (v: string) => (v === '' ? 0 : Number(v));
  const totalSets = items.reduce((s, it) => s + (it.sets || 0), 0);

  return (
    <div>
      <PageHeader title="Editar treino" subtitle={`${items.length} exercícios · ${totalSets} séries`} back={`/treinos/${id}`} />

      <p className="mb-4 rounded-xl border border-line bg-surface-2 px-3 py-2 text-xs text-muted">
        Alterações na ficha valem para os próximos treinos. O histórico de sessões anteriores é preservado.
      </p>

      <div className="card mb-4 flex flex-col gap-3">
        <Field label="Nome">
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Descrição">
          <input value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
      </div>

      <div className="flex flex-col gap-3">
        {items.map((it, i) => (
          <div key={it.key} className="card flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-3 text-xs font-bold text-muted">
                {i + 1}
              </span>
              <input
                className="min-w-0 flex-1"
                value={it.name}
                placeholder="Nome do exercício"
                onChange={(e) => update(it.key, { name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-4 gap-2">
              <Field label="Séries">
                <input type="number" inputMode="numeric" value={it.sets} onChange={(e) => update(it.key, { sets: num(e.target.value) })} />
              </Field>
              <Field label="Reps mín">
                <input type="number" inputMode="numeric" value={it.repsMin} onChange={(e) => update(it.key, { repsMin: num(e.target.value) })} />
              </Field>
              <Field label="Reps máx">
                <input type="number" inputMode="numeric" value={it.repsMax} onChange={(e) => update(it.key, { repsMax: num(e.target.value) })} />
              </Field>
              <Field label="Desc. (s)">
                <input
                  type="number"
                  inputMode="numeric"
                  value={it.restSeconds}
                  onChange={(e) => update(it.key, { restSeconds: num(e.target.value), restLabel: '' })}
                />
              </Field>
            </div>
            <div className="flex justify-end gap-1">
              <button className="btn-ghost p-2" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Mover para cima">
                <ArrowUp className="h-4 w-4" />
              </button>
              <button className="btn-ghost p-2" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Mover para baixo">
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                className="btn-ghost p-2 text-danger hover:text-danger"
                onClick={() => setItems((prev) => prev.filter((x) => x.key !== it.key))}
                aria-label="Remover exercício"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <button
        className="btn-secondary mt-3 w-full"
        onClick={() =>
          setItems((prev) => [
            ...prev,
            { key: newKey(), name: '', sets: 2, repsMin: 8, repsMax: 12, restSeconds: 90, restLabel: '' },
          ])
        }
      >
        <Plus className="h-5 w-5" /> Adicionar exercício
      </button>

      {err && <p className="mt-3 text-sm text-danger">{err}</p>}
      <button
        className="btn-primary mt-5 w-full py-4"
        disabled={saving || items.some((it) => !it.name.trim())}
        onClick={save}
      >
        {saving ? <Spinner className="h-5 w-5 text-ink" /> : <Save className="h-5 w-5" />} Salvar treino
      </button>
    </div>
  );
}
