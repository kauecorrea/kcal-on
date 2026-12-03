import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  Check,
  ChevronLeft,
  ChevronRight,
  History,
  Pencil,
  Pill,
  Plus,
  Save,
  Settings2,
  Trash2,
  Undo2,
  Utensils,
  X,
} from 'lucide-react';
import { EmptyState, ErrorState, Field, PageHeader, PageLoader, ProgressBar, Spinner, cn } from '@/components/ui';
import { SupplementsTab } from '@/components/SupplementsTab';
import { useAsync } from '@/hooks/useAsync';
import { api, errorMessage } from '@/services/api';
import type {
  DailyFoodResponse,
  FoodHistoryEntry,
  FoodItem,
  FoodLog,
  FoodLogStatus,
  PlannedMeal,
  Substitution,
} from '@/types';
import { addDays, formatLongDate, formatNumber, formatShortDate, todayLocal } from '@/utils/format';

type Tab = 'daily' | 'subs' | 'supplements' | 'history';

const STATUS_BADGE: Record<FoodLogStatus, { label: string; className: string }> = {
  completed: { label: 'Realizada', className: 'bg-success/15 text-success border-success/30' },
  partial: { label: 'Parcial', className: 'bg-gold/15 text-gold border-gold/30' },
  missed: { label: 'Não realizada', className: 'bg-danger/15 text-danger border-danger/30' },
};

function sumFoods(foods: FoodItem[]) {
  return {
    calories: Math.round(foods.reduce((s, f) => s + f.calories, 0)),
    protein: Math.round(foods.reduce((s, f) => s + f.protein, 0) * 10) / 10,
    carbs: Math.round(foods.reduce((s, f) => s + f.carbs, 0) * 10) / 10,
    fat: Math.round(foods.reduce((s, f) => s + f.fat, 0) * 10) / 10,
  };
}

export function DietPage() {
  const today = todayLocal();
  const [date, setDate] = useState(today);
  const [tab, setTab] = useState<Tab>('daily');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const { data, error, loading, reload } = useAsync(
    () => api.get<DailyFoodResponse>(`/food-logs/daily?date=${date}`),
    [date],
  );
  const history = useAsync(() => api.get<{ entries: FoodHistoryEntry[] }>(`/food-logs/history?today=${today}`), [
    today,
    tab,
  ]);

  // Editor de refeição (planejada ou extra)
  const [editing, setEditing] = useState<{
    logId?: string;
    plannedMealId: string | null;
    isExtra: boolean;
    mealName: string;
    time: string;
    status: FoodLogStatus;
    foods: FoodItem[];
    notes: string;
  } | null>(null);

  // Editor de substituições
  const [subsDraft, setSubsDraft] = useState<Substitution[] | null>(null);

  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorState message={error ?? 'Erro ao carregar dieta'} onRetry={() => reload()} />;

  const { targets, consumed, remaining, mealPlan, logs } = data;
  const extraLogs = logs.filter((l) => l.isExtra);

  async function quickLog(meal: PlannedMeal, status: FoodLogStatus) {
    setBusy(true);
    setErr(null);
    try {
      await api.post('/food-logs', {
        date,
        plannedMealId: meal._id,
        mealName: meal.name,
        time: meal.time,
        isExtra: false,
        status,
        foods: status === 'missed' ? [] : meal.foods,
      });
      await reload(true);
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function removeLog(logId: string) {
    setBusy(true);
    setErr(null);
    try {
      await api.delete(`/food-logs/${logId}`);
      await reload(true);
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function openPlannedEditor(meal: PlannedMeal, existing?: FoodLog) {
    setEditing({
      logId: existing?._id,
      plannedMealId: meal._id,
      isExtra: false,
      mealName: existing?.mealName ?? meal.name,
      time: existing?.time ?? meal.time,
      status: existing?.status === 'missed' ? 'partial' : (existing?.status ?? 'completed'),
      foods: (existing && existing.foods.length > 0 ? existing.foods : meal.foods).map((f) => ({ ...f })),
      notes: existing?.notes ?? '',
    });
  }

  function openExtraEditor(existing?: FoodLog) {
    setEditing({
      logId: existing?._id,
      plannedMealId: null,
      isExtra: true,
      mealName: existing?.mealName ?? 'Refeição extra',
      time: existing?.time ?? '',
      status: existing?.status ?? 'completed',
      foods: existing?.foods.map((f) => ({ ...f })) ?? [
        { name: '', quantity: 100, unit: 'g', calories: 0, protein: 0, carbs: 0, fat: 0 },
      ],
      notes: existing?.notes ?? '',
    });
  }

  async function saveEditing(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    setErr(null);
    const cleanFoods = editing.foods.filter((f) => f.name.trim());
    try {
      if (editing.logId && editing.isExtra) {
        await api.put(`/food-logs/${editing.logId}`, {
          mealName: editing.mealName.trim(),
          time: editing.time.trim(),
          status: editing.status,
          foods: cleanFoods,
          notes: editing.notes.trim(),
        });
      } else {
        await api.post('/food-logs', {
          date,
          plannedMealId: editing.plannedMealId,
          mealName: editing.mealName.trim(),
          time: editing.time.trim(),
          isExtra: editing.isExtra,
          status: editing.status,
          foods: cleanFoods,
          notes: editing.notes.trim(),
        });
      }
      setEditing(null);
      await reload(true);
    } catch (er) {
      setErr(errorMessage(er));
    } finally {
      setBusy(false);
    }
  }

  async function saveSubstitutions() {
    if (!subsDraft) return;
    setBusy(true);
    setErr(null);
    try {
      await api.put('/meals', {
        substitutions: subsDraft.filter((s) => s.original.trim() && s.replacement.trim()),
      });
      setSubsDraft(null);
      await reload(true);
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Alimentação"
        subtitle={<span className="capitalize">{formatLongDate(date)}</span>}
        action={
          <Link to="/dieta/plano" className="btn-secondary px-3 py-2 text-xs">
            <Settings2 className="h-4 w-4" /> Plano base
          </Link>
        }
      />

      {/* Abas internas */}
      <div className="mb-4 grid grid-cols-4 gap-1 rounded-2xl border border-line bg-surface p-1">
        {[
          { key: 'daily' as const, label: 'Diário', icon: Utensils },
          { key: 'subs' as const, label: 'Trocas', icon: ArrowLeftRight },
          { key: 'supplements' as const, label: 'Suplem.', icon: Pill },
          { key: 'history' as const, label: 'Histórico', icon: History },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cn(
              'flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-semibold transition',
              tab === key ? 'bg-gold text-ink' : 'text-muted hover:text-white',
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'daily' && (
        <div className="flex flex-col gap-4">
          {/* Seletor de data */}
          <div className="flex items-center gap-2">
            <button className="btn-secondary p-2.5" onClick={() => setDate(addDays(date, -1))} aria-label="Dia anterior">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              className="btn-secondary flex-1 py-2.5 text-sm"
              disabled={date === today}
              onClick={() => setDate(today)}
            >
              {date === today ? 'Hoje' : `Voltar para hoje (${formatShortDate(today)})`}
            </button>
            <button className="btn-secondary p-2.5" onClick={() => setDate(addDays(date, 1))} aria-label="Próximo dia">
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          {/* Resumo diário de macros */}
          <section className="card p-5">
            <div className="mb-3 flex items-baseline justify-between">
              <div>
                <p className="label">Consumo diário</p>
                <p className="mt-1 text-2xl font-bold">
                  {formatNumber(consumed.calories)}{' '}
                  <span className="text-sm font-normal text-muted">/ {formatNumber(targets.calories)} kcal</span>
                </p>
              </div>
              <p className={cn('text-xs font-medium', remaining.calories >= 0 ? 'text-muted' : 'text-gold')}>
                {remaining.calories >= 0
                  ? `Faltam ${formatNumber(remaining.calories)} kcal`
                  : `+${formatNumber(Math.abs(remaining.calories))} kcal`}
              </p>
            </div>
            <ProgressBar value={consumed.calories} max={targets.calories} className="mb-4" />

            <div className="grid grid-cols-3 gap-3">
              <MacroMeter label="Proteína" value={consumed.protein} target={targets.protein} />
              <MacroMeter label="Carbo" value={consumed.carbs} target={targets.carbs} />
              <MacroMeter label="Gordura" value={consumed.fat} target={targets.fat} />
            </div>
            <p className="mt-3 text-[11px] text-subtle">
              Valores nutricionais são estimativas aproximadas; metas podem ser ajustadas em Perfil.
            </p>
          </section>

          {err && <p className="text-sm text-danger">{err}</p>}

          {/* Refeições programadas */}
          <div className="flex flex-col gap-3">
            {mealPlan.meals.map((meal) => {
              const log = logs.find((l) => !l.isExtra && l.plannedMealId === meal._id);
              const displayFoods = log && log.foods.length > 0 ? log.foods : meal.foods;
              const est = log ? log.totals : sumFoods(meal.foods);
              const badge = log ? STATUS_BADGE[log.status] : null;

              return (
                <section
                  key={meal._id}
                  className={cn(
                    'card transition',
                    log?.status === 'completed' && 'border-success/40 bg-success/[0.03]',
                    log?.status === 'partial' && 'border-gold/40',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-muted">{meal.time}</p>
                      <h2 className="text-lg font-semibold">{meal.name}</h2>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {badge && (
                        <span
                          className={cn(
                            'rounded-full border px-2.5 py-0.5 text-xs font-medium',
                            badge.className,
                          )}
                        >
                          {badge.label}
                        </span>
                      )}
                      <button
                        type="button"
                        className="btn-ghost p-1.5"
                        onClick={() => openPlannedEditor(meal, log)}
                        aria-label={`Editar ${meal.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <p className="mt-1 text-xs font-medium text-gold">
                    ~{formatNumber(est.calories)} kcal · {formatNumber(est.protein, 0)}g P ·{' '}
                    {formatNumber(est.carbs, 0)}g C · {formatNumber(est.fat, 0)}g G
                  </p>

                  {log?.status !== 'missed' && (
                    <ul className="mt-2.5 flex flex-col gap-1 text-sm text-muted">
                      {displayFoods.map((f, i) => (
                        <li key={i} className="flex justify-between gap-2">
                          <span className="truncate">{f.name}</span>
                          <span className="shrink-0 text-xs text-subtle">
                            {formatNumber(f.quantity, 0)} {f.unit ?? 'g'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {log?.notes && <p className="mt-2 text-xs italic text-subtle">“{log.notes}”</p>}

                  <div className="mt-3 flex flex-wrap gap-2">
                    {(!log || log.status !== 'completed') && (
                      <button
                        type="button"
                        className="btn-primary px-3 py-2 text-xs"
                        disabled={busy}
                        onClick={() => quickLog(meal, 'completed')}
                      >
                        <Check className="h-4 w-4" /> Realizada
                      </button>
                    )}
                    {(!log || log.status !== 'partial') && (
                      <button
                        type="button"
                        className="btn-secondary px-3 py-2 text-xs"
                        disabled={busy}
                        onClick={() => openPlannedEditor(meal, log ? { ...log, status: 'partial' } : undefined)}
                      >
                        Parcial / Ajustar
                      </button>
                    )}
                    {!log && (
                      <button
                        type="button"
                        className="btn-ghost px-3 py-2 text-xs"
                        disabled={busy}
                        onClick={() => quickLog(meal, 'missed')}
                      >
                        <X className="h-4 w-4" /> Não realizada
                      </button>
                    )}
                    {log && (
                      <button
                        type="button"
                        className="btn-ghost px-3 py-2 text-xs"
                        disabled={busy}
                        onClick={() => removeLog(log._id)}
                      >
                        <Undo2 className="h-4 w-4" /> Desfazer
                      </button>
                    )}
                  </div>
                </section>
              );
            })}
          </div>

          {/* Refeições extras */}
          {extraLogs.length > 0 && (
            <div className="flex flex-col gap-2.5">
              <p className="label mt-2">Fora do planejamento</p>
              {extraLogs.map((log) => (
                <div key={log._id} className="card">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold">
                        {log.mealName} {log.time && <span className="text-xs font-normal text-muted">· {log.time}</span>}
                      </p>
                      <p className="text-xs text-gold">
                        ~{formatNumber(log.totals.calories)} kcal · {formatNumber(log.totals.protein, 0)}g P ·{' '}
                        {formatNumber(log.totals.carbs, 0)}g C · {formatNumber(log.totals.fat, 0)}g G
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <button className="btn-ghost p-1.5" onClick={() => openExtraEditor(log)} aria-label="Editar">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        className="btn-ghost p-1.5 text-danger hover:text-danger"
                        onClick={() => removeLog(log._id)}
                        aria-label="Excluir"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button type="button" className="btn-secondary w-full" onClick={() => openExtraEditor()}>
            <Plus className="h-5 w-5" /> Registrar refeição fora do plano
          </button>
        </div>
      )}

      {tab === 'subs' && (
        <div className="flex flex-col gap-3">
          <div className="card text-xs text-muted">
            Substituições são aproximações nutricionais editáveis para facilitar a rotina quando faltar algum alimento.
          </div>

          {!subsDraft ? (
            <>
              <div className="flex flex-col gap-2">
                {mealPlan.substitutions.map((s, i) => (
                  <div key={i} className="card flex items-center justify-between gap-3">
                    <span className="text-sm text-muted">{s.original}</span>
                    <ArrowLeftRight className="h-4 w-4 shrink-0 text-gold" />
                    <span className="text-right text-sm font-semibold">{s.replacement}</span>
                  </div>
                ))}
              </div>
              <button
                className="btn-secondary w-full"
                onClick={() => setSubsDraft(mealPlan.substitutions.map((s) => ({ ...s })))}
              >
                <Pencil className="h-4 w-4" /> Editar substituições
              </button>
            </>
          ) : (
            <div className="flex flex-col gap-3">
              {subsDraft.map((s, i) => (
                <div key={i} className="card flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="label">Substituição {i + 1}</span>
                    <button
                      className="btn-ghost p-1 text-danger"
                      onClick={() => setSubsDraft((prev) => prev!.filter((_, j) => j !== i))}
                      aria-label="Remover"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <input
                    placeholder="Alimento original (ex.: 200 g de arroz cozido)"
                    value={s.original}
                    onChange={(e) =>
                      setSubsDraft((prev) =>
                        prev!.map((item, j) => (j === i ? { ...item, original: e.target.value } : item)),
                      )
                    }
                  />
                  <input
                    placeholder="Substituição (ex.: 300 g de batata cozida)"
                    value={s.replacement}
                    onChange={(e) =>
                      setSubsDraft((prev) =>
                        prev!.map((item, j) => (j === i ? { ...item, replacement: e.target.value } : item)),
                      )
                    }
                  />
                </div>
              ))}
              <button
                className="btn-secondary"
                onClick={() => setSubsDraft((prev) => [...prev!, { original: '', replacement: '' }])}
              >
                <Plus className="h-4 w-4" /> Nova substituição
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button className="btn-ghost" onClick={() => setSubsDraft(null)}>
                  Cancelar
                </button>
                <button className="btn-primary" disabled={busy} onClick={saveSubstitutions}>
                  {busy ? <Spinner className="h-5 w-5 text-ink" /> : <Save className="h-5 w-5" />} Salvar
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'supplements' && <SupplementsTab date={date} />}

      {tab === 'history' && (
        <div>
          {history.loading && !history.data ? (
            <PageLoader />
          ) : history.error || !history.data ? (
            <ErrorState message={history.error ?? 'Erro ao carregar histórico'} onRetry={() => history.reload()} />
          ) : history.data.entries.length === 0 ? (
            <EmptyState icon={<History className="h-8 w-8" />} title="Nenhum registro alimentar ainda">
              Marque suas refeições na aba Diário para acompanhar seu consumo ao longo dos dias.
            </EmptyState>
          ) : (
            <div className="flex flex-col gap-2.5">
              {history.data.entries.map((entry) => (
                <button
                  key={entry.date}
                  type="button"
                  onClick={() => {
                    setDate(entry.date);
                    setTab('daily');
                  }}
                  className="card flex items-center justify-between text-left transition hover:border-gold/40"
                >
                  <div>
                    <p className="font-semibold capitalize">{formatLongDate(entry.date)}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {entry.mealsCompleted} {entry.mealsCompleted === 1 ? 'refeição' : 'refeições'} ·{' '}
                      {formatNumber(entry.protein, 0)}g P · {formatNumber(entry.carbs, 0)}g C ·{' '}
                      {formatNumber(entry.fat, 0)}g G
                    </p>
                  </div>
                  <span className="text-base font-bold text-gold">{formatNumber(entry.calories)} kcal</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal de edição/ajuste de refeição */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <form
            onSubmit={saveEditing}
            className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-line bg-surface p-5 sm:rounded-3xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">{editing.isExtra ? 'Refeição extra' : `Ajustar ${editing.mealName}`}</h2>
              <button type="button" className="btn-ghost p-2" onClick={() => setEditing(null)} aria-label="Fechar">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              {editing.isExtra && (
                <div className="grid grid-cols-[1fr_6.5rem] gap-2">
                  <Field label="Nome">
                    <input
                      value={editing.mealName}
                      onChange={(e) => setEditing({ ...editing, mealName: e.target.value })}
                      required
                    />
                  </Field>
                  <Field label="Horário">
                    <input
                      placeholder="21:30"
                      value={editing.time}
                      onChange={(e) => setEditing({ ...editing, time: e.target.value })}
                    />
                  </Field>
                </div>
              )}

              <div>
                <p className="label mb-1.5">Status</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['completed', 'partial', 'missed'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setEditing({ ...editing, status: s })}
                      className={cn(
                        'rounded-xl border py-2 text-xs font-semibold transition',
                        editing.status === s ? 'border-gold bg-gold/10 text-gold' : 'border-line text-muted',
                      )}
                    >
                      {STATUS_BADGE[s].label}
                    </button>
                  ))}
                </div>
              </div>

              {editing.status !== 'missed' && (
                <div className="flex flex-col gap-2.5">
                  <p className="label mt-1">Alimentos</p>
                  {editing.foods.map((food, idx) => (
                    <div key={idx} className="rounded-xl border border-line bg-surface-2 p-3">
                      <div className="mb-2 flex items-center gap-2">
                        <input
                          className="min-w-0 flex-1 text-sm"
                          placeholder="Alimento"
                          value={food.name}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              foods: editing.foods.map((f, i) => (i === idx ? { ...f, name: e.target.value } : f)),
                            })
                          }
                        />
                        <button
                          type="button"
                          className="btn-ghost p-1.5 text-danger"
                          onClick={() =>
                            setEditing({ ...editing, foods: editing.foods.filter((_, i) => i !== idx) })
                          }
                          aria-label="Remover alimento"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-5 gap-1.5">
                        <MiniNum
                          label={`Qtd (${food.unit ?? 'g'})`}
                          value={food.quantity}
                          onChange={(q) => {
                            // Escala macros proporcionalmente se já havia quantidade > 0
                            const ratio = food.quantity > 0 && q >= 0 ? q / food.quantity : 1;
                            setEditing({
                              ...editing,
                              foods: editing.foods.map((f, i) =>
                                i !== idx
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
                        <MiniNum
                          label="kcal"
                          value={food.calories}
                          onChange={(v) =>
                            setEditing({
                              ...editing,
                              foods: editing.foods.map((f, i) => (i === idx ? { ...f, calories: v } : f)),
                            })
                          }
                        />
                        <MiniNum
                          label="Prot"
                          value={food.protein}
                          onChange={(v) =>
                            setEditing({
                              ...editing,
                              foods: editing.foods.map((f, i) => (i === idx ? { ...f, protein: v } : f)),
                            })
                          }
                        />
                        <MiniNum
                          label="Carb"
                          value={food.carbs}
                          onChange={(v) =>
                            setEditing({
                              ...editing,
                              foods: editing.foods.map((f, i) => (i === idx ? { ...f, carbs: v } : f)),
                            })
                          }
                        />
                        <MiniNum
                          label="Gord"
                          value={food.fat}
                          onChange={(v) =>
                            setEditing({
                              ...editing,
                              foods: editing.foods.map((f, i) => (i === idx ? { ...f, fat: v } : f)),
                            })
                          }
                        />
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    className="btn-secondary py-2 text-xs"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        foods: [
                          ...editing.foods,
                          { name: '', quantity: 100, unit: 'g', calories: 0, protein: 0, carbs: 0, fat: 0 },
                        ],
                      })
                    }
                  >
                    <Plus className="h-4 w-4" /> Adicionar alimento
                  </button>
                </div>
              )}

              <Field label="Observações">
                <input
                  placeholder="Substituição usada, apetite..."
                  value={editing.notes}
                  onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                />
              </Field>

              <button type="submit" className="btn-primary mt-2 py-3.5" disabled={busy}>
                {busy ? <Spinner className="h-5 w-5 text-ink" /> : <Save className="h-5 w-5" />} Salvar registro
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function MacroMeter({ label, value, target }: { label: string; value: number; target: number }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs">
        <span className="text-muted">{label}</span>
        <span className="font-semibold">
          {formatNumber(value, 0)}/{target}g
        </span>
      </div>
      <ProgressBar value={value} max={target} />
    </div>
  );
}

function MiniNum({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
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
