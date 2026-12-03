import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import { ErrorState, Field, PageHeader, PageLoader, Spinner } from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { api, errorMessage } from '@/services/api';
import type { FoodItem, MealPlan } from '@/types';
import { formatNumber } from '@/utils/format';

interface DraftMeal {
  key: string;
  _id?: string;
  name: string;
  time: string;
  foods: FoodItem[];
}

let seq = 0;
const nextKey = () => `m${++seq}`;

export function MealPlanEditPage() {
  const navigate = useNavigate();
  const { data, error, loading, reload } = useAsync(() => api.get<{ mealPlan: MealPlan }>('/meals'), []);
  const [meals, setMeals] = useState<DraftMeal[]>([]);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!data) return;
    setMeals(
      data.mealPlan.meals.map((m) => ({
        key: m._id ?? nextKey(),
        _id: m._id,
        name: m.name,
        time: m.time,
        foods: m.foods.map((f) => ({ ...f })),
      })),
    );
  }, [data]);

  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorState message={error ?? 'Erro ao carregar plano'} onRetry={() => reload()} />;

  const allFoods = meals.flatMap((m) => m.foods);
  const totals = {
    calories: Math.round(allFoods.reduce((s, f) => s + f.calories, 0)),
    protein: Math.round(allFoods.reduce((s, f) => s + f.protein, 0) * 10) / 10,
    carbs: Math.round(allFoods.reduce((s, f) => s + f.carbs, 0) * 10) / 10,
    fat: Math.round(allFoods.reduce((s, f) => s + f.fat, 0) * 10) / 10,
  };

  const updateMeal = (key: string, patch: Partial<DraftMeal>) =>
    setMeals((prev) => prev.map((m) => (m.key === key ? { ...m, ...patch } : m)));

  const moveMeal = (index: number, dir: -1 | 1) =>
    setMeals((prev) => {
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
      await api.put('/meals', {
        meals: meals.map((m) => ({
          ...(m._id ? { _id: m._id } : {}),
          name: m.name.trim(),
          time: m.time.trim(),
          foods: m.foods.filter((f) => f.name.trim()),
        })),
      });
      navigate('/dieta');
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Editar plano alimentar"
        subtitle={`${meals.length} refeições · ~${formatNumber(totals.calories)} kcal`}
        back="/dieta"
      />

      <div className="card mb-4">
        <p className="label mb-1">Total estimado do plano base</p>
        <p className="text-sm text-gold">
          <strong>{formatNumber(totals.calories)} kcal</strong> · {formatNumber(totals.protein, 0)}g P ·{' '}
          {formatNumber(totals.carbs, 0)}g C · {formatNumber(totals.fat, 0)}g G
        </p>
        <p className="mt-1.5 text-xs text-muted">
          Alterações no plano base valem para os próximos registros. O histórico de dias anteriores é preservado.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        {meals.map((meal, mIdx) => {
          const mCal = Math.round(meal.foods.reduce((s, f) => s + f.calories, 0));
          return (
            <section key={meal.key} className="card flex flex-col gap-3">
              <div className="grid grid-cols-[1fr_5.5rem] gap-2">
                <Field label="Refeição">
                  <input
                    value={meal.name}
                    placeholder="Ex.: Almoço"
                    onChange={(e) => updateMeal(meal.key, { name: e.target.value })}
                  />
                </Field>
                <Field label="Horário">
                  <input
                    value={meal.time}
                    placeholder="12:30"
                    onChange={(e) => updateMeal(meal.key, { time: e.target.value })}
                  />
                </Field>
              </div>

              <div className="flex flex-col gap-2">
                {meal.foods.map((food, fIdx) => (
                  <div key={fIdx} className="rounded-xl border border-line bg-surface-2 p-2.5">
                    <div className="mb-2 flex items-center gap-2">
                      <input
                        className="min-w-0 flex-1 text-sm"
                        placeholder="Alimento"
                        value={food.name}
                        onChange={(e) =>
                          updateMeal(meal.key, {
                            foods: meal.foods.map((f, i) => (i === fIdx ? { ...f, name: e.target.value } : f)),
                          })
                        }
                      />
                      <button
                        type="button"
                        className="btn-ghost p-1.5 text-danger"
                        onClick={() =>
                          updateMeal(meal.key, { foods: meal.foods.filter((_, i) => i !== fIdx) })
                        }
                        aria-label="Remover alimento"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      <NumInput
                        label={`Qtd (${food.unit ?? 'g'})`}
                        value={food.quantity}
                        onChange={(q) => {
                          const ratio = food.quantity > 0 && q >= 0 ? q / food.quantity : 1;
                          updateMeal(meal.key, {
                            foods: meal.foods.map((f, i) =>
                              i !== fIdx
                                ? f
                                : food.quantity > 0
                                  ? {
                                      ...f,
                                      quantity: q,
                                      calories: Math.round(f.calories * ratio),
                                      protein: Math.round(f.protein * ratio * 10) / 10,
                                      carbs: Math.round(f.carbs * ratio * 10) / 10,
                                      fat: Math.round(f.fat * ratio * 10) / 10,
                                    }
                                  : { ...f, quantity: q },
                            ),
                          });
                        }}
                      />
                      <NumInput
                        label="kcal"
                        value={food.calories}
                        onChange={(v) =>
                          updateMeal(meal.key, {
                            foods: meal.foods.map((f, i) => (i === fIdx ? { ...f, calories: v } : f)),
                          })
                        }
                      />
                      <NumInput
                        label="Prot"
                        value={food.protein}
                        onChange={(v) =>
                          updateMeal(meal.key, {
                            foods: meal.foods.map((f, i) => (i === fIdx ? { ...f, protein: v } : f)),
                          })
                        }
                      />
                      <NumInput
                        label="Carb"
                        value={food.carbs}
                        onChange={(v) =>
                          updateMeal(meal.key, {
                            foods: meal.foods.map((f, i) => (i === fIdx ? { ...f, carbs: v } : f)),
                          })
                        }
                      />
                      <NumInput
                        label="Gord"
                        value={food.fat}
                        onChange={(v) =>
                          updateMeal(meal.key, {
                            foods: meal.foods.map((f, i) => (i === fIdx ? { ...f, fat: v } : f)),
                          })
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  className="btn-ghost px-2.5 py-1.5 text-xs"
                  onClick={() =>
                    updateMeal(meal.key, {
                      foods: [
                        ...meal.foods,
                        { name: '', quantity: 100, unit: 'g', calories: 0, protein: 0, carbs: 0, fat: 0 },
                      ],
                    })
                  }
                >
                  <Plus className="h-3.5 w-3.5" /> Alimento
                </button>
                <div className="flex items-center gap-1 text-xs text-muted">
                  <span className="mr-1">~{formatNumber(mCal)} kcal</span>
                  <button
                    type="button"
                    className="btn-ghost p-1.5"
                    disabled={mIdx === 0}
                    onClick={() => moveMeal(mIdx, -1)}
                    aria-label="Mover para cima"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className="btn-ghost p-1.5"
                    disabled={mIdx === meals.length - 1}
                    onClick={() => moveMeal(mIdx, 1)}
                    aria-label="Mover para baixo"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className="btn-ghost p-1.5 text-danger"
                    onClick={() => setMeals((prev) => prev.filter((m) => m.key !== meal.key))}
                    aria-label="Remover refeição"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      <button
        type="button"
        className="btn-secondary mt-3 w-full"
        onClick={() =>
          setMeals((prev) => [
            ...prev,
            {
              key: nextKey(),
              name: '',
              time: '15:00',
              foods: [{ name: '', quantity: 100, unit: 'g', calories: 0, protein: 0, carbs: 0, fat: 0 }],
            },
          ])
        }
      >
        <Plus className="h-5 w-5" /> Adicionar refeição
      </button>

      {err && <p className="mt-3 text-sm text-danger">{err}</p>}

      <button
        type="button"
        className="btn-primary mt-5 w-full py-4"
        disabled={saving || meals.some((m) => !m.name.trim() || !m.time.trim())}
        onClick={save}
      >
        {saving ? <Spinner className="h-5 w-5 text-ink" /> : <Save className="h-5 w-5" />} Salvar plano alimentar
      </button>
    </div>
  );
}

function NumInput({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[10px] text-subtle">{label}</span>
      <input
        type="number"
        step="0.5"
        inputMode="decimal"
        className="px-1.5 py-1.5 text-center text-xs"
        value={value}
        onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
      />
    </label>
  );
}
