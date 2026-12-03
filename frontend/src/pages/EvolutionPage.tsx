import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowLeftRight,
  CalendarRange,
  Check,
  History,
  LineChart as LineChartIcon,
  Plus,
  Ruler,
  Trash2,
} from 'lucide-react';
import { EmptyState, ErrorState, Field, PageHeader, PageLoader, ProgressBar, Spinner, Stat, cn } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { useAsync } from '@/hooks/useAsync';
import { api, errorMessage } from '@/services/api';
import type { ProgressOverview, User } from '@/types';
import { addDays, formatNumber, formatShortDate, todayLocal } from '@/utils/format';

type Tab = 'measures' | 'charts' | 'compare' | 'program';

const STAGES = [
  {
    id: 1,
    title: 'Semanas 1–4: Adaptação e consistência',
    items: [
      'Estabelecer rotina de treinos e horários',
      'Aprender a registrar cargas e repetições',
      'Validar a alimentação e atingir proteína diária',
      'Acompanhar peso e medidas iniciais',
    ],
  },
  {
    id: 2,
    title: 'Semanas 5–8: Progressão',
    items: [
      'Avaliar aumento gradual das cargas',
      'Observar evolução das repetições (progressão dupla)',
      'Verificar recuperação entre musculação e jiu-jitsu',
      'Ajustar alimentação conforme tendência de peso',
    ],
  },
  {
    id: 3,
    title: 'Semanas 9–12: Avaliação',
    items: [
      'Comparar peso inicial e atual',
      'Comparar medidas corporais (cintura, braço, peito, perna)',
      'Avaliar desempenho e consistência geral',
      'Identificar pontos que precisam de ajustes no próximo ciclo',
    ],
  },
];

export function EvolutionPage() {
  const today = todayLocal();
  const { setUser } = useAuth();
  const [tab, setTab] = useState<Tab>('measures');

  // Datas de comparação
  const [fromA, setFromA] = useState(addDays(today, -13));
  const [toA, setToA] = useState(today);
  const [fromB, setFromB] = useState(addDays(today, -27));
  const [toB, setToB] = useState(addDays(today, -14));

  const { data, error, loading, reload } = useAsync(
    () =>
      api.get<ProgressOverview>(
        `/progress/overview?today=${today}&fromA=${fromA}&toA=${toA}&fromB=${fromB}&toB=${toB}`,
      ),
    [today, fromA, toA, fromB, toB],
  );

  // Formulário de medidas
  const [mDate, setMDate] = useState(today);
  const [weight, setWeight] = useState('');
  const [waist, setWaist] = useState('');
  const [abdomen, setAbdomen] = useState('');
  const [arm, setArm] = useState('');
  const [chest, setChest] = useState('');
  const [leg, setLeg] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);

  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorState message={error ?? 'Erro ao carregar evolução'} onRetry={() => reload()} />;

  const parseOpt = (v: string) => {
    if (!v.trim()) return null;
    const n = Number(v.replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  };

  async function saveMeasurement(e: FormEvent) {
    e.preventDefault();
    const payload = {
      date: mDate,
      weight: parseOpt(weight),
      waist: parseOpt(waist),
      abdomen: parseOpt(abdomen),
      arm: parseOpt(arm),
      chest: parseOpt(chest),
      leg: parseOpt(leg),
      notes: notes.trim(),
    };
    if (
      payload.weight === null &&
      payload.waist === null &&
      payload.abdomen === null &&
      payload.arm === null &&
      payload.chest === null &&
      payload.leg === null
    ) {
      setFormErr('Preencha pelo menos um campo de peso ou medida.');
      return;
    }
    setSaving(true);
    setFormErr(null);
    try {
      await api.post('/measurements', payload);
      setWeight('');
      setWaist('');
      setAbdomen('');
      setArm('');
      setChest('');
      setLeg('');
      setNotes('');
      await reload(true);
    } catch (err) {
      setFormErr(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function deleteMeasurement(id: string) {
    try {
      await api.delete(`/measurements/${id}`);
      await reload(true);
    } catch (err) {
      setFormErr(errorMessage(err));
    }
  }

  async function toggleStage(stage: number, completed: boolean) {
    try {
      await api.put('/progress/stages', { stage, completed });
      await reload(true);
    } catch (err) {
      setFormErr(errorMessage(err));
    }
  }

  async function setStartDate(value: string) {
    try {
      const res = await api.put<{ user: User }>('/users/profile', { programStartDate: value || null });
      setUser(res.user);
      await reload(true);
    } catch (err) {
      setFormErr(errorMessage(err));
    }
  }

  const weightPoints = data.measurements
    .filter((m) => m.weight !== null)
    .map((m) => ({ date: formatShortDate(m.date), peso: m.weight }));

  const circumPoints = data.measurements
    .filter((m) => m.waist !== null || m.abdomen !== null || m.arm !== null || m.chest !== null || m.leg !== null)
    .map((m) => ({
      date: formatShortDate(m.date),
      cintura: m.waist,
      abdomen: m.abdomen,
      braco: m.arm,
      peito: m.chest,
      perna: m.leg,
    }));

  const consistencyPoints = data.consistency.map((c) => ({
    semana: formatShortDate(c.weekStart),
    musculacao: c.workouts,
    jiujitsu: c.bjj,
  }));

  const nutritionPoints = data.nutritionSeries.map((n) => ({
    date: formatShortDate(n.date),
    kcal: n.calories,
    prot: n.protein,
  }));

  const latestWeight = [...data.measurements].reverse().find((m) => m.weight !== null)?.weight ?? null;
  const firstWeight = data.measurements.find((m) => m.weight !== null)?.weight ?? null;
  const weightDelta = latestWeight !== null && firstWeight !== null ? Math.round((latestWeight - firstWeight) * 10) / 10 : null;

  const latestWaist = [...data.measurements].reverse().find((m) => m.waist !== null)?.waist ?? null;
  const firstWaist = data.measurements.find((m) => m.waist !== null)?.waist ?? null;
  const waistDelta = latestWaist !== null && firstWaist !== null ? Math.round((latestWaist - firstWaist) * 10) / 10 : null;

  return (
    <div>
      <PageHeader
        title="Evolução"
        subtitle="Medidas, gráficos, comparação e ciclo de 12 semanas"
        action={
          <Link to="/historico" className="btn-secondary px-3 py-2 text-xs">
            <History className="h-4 w-4" /> Sessões
          </Link>
        }
      />

      {/* Abas */}
      <div className="mb-4 grid grid-cols-4 gap-1 rounded-2xl border border-line bg-surface p-1">
        {[
          { key: 'measures' as const, label: 'Medidas', icon: Ruler },
          { key: 'charts' as const, label: 'Gráficos', icon: LineChartIcon },
          { key: 'compare' as const, label: 'Comparar', icon: ArrowLeftRight },
          { key: 'program' as const, label: '12 Sem.', icon: CalendarRange },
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

      {tab === 'measures' && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Stat
              label="Peso atual"
              value={latestWeight !== null ? `${formatNumber(latestWeight, 1)} kg` : '—'}
              hint={
                weightDelta !== null
                  ? `${weightDelta >= 0 ? '+' : ''}${formatNumber(weightDelta, 1)} kg desde o início`
                  : undefined
              }
            />
            <Stat
              label="Cintura"
              value={latestWaist !== null ? `${formatNumber(latestWaist, 1)} cm` : '—'}
              hint={
                waistDelta !== null
                  ? `${waistDelta >= 0 ? '+' : ''}${formatNumber(waistDelta, 1)} cm desde o início`
                  : undefined
              }
            />
          </div>

          <section className="card">
            <h2 className="mb-3 text-lg font-semibold">Registrar medidas</h2>
            <form onSubmit={saveMeasurement} className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-2.5">
                <Field label="Data">
                  <input type="date" value={mDate} onChange={(e) => setMDate(e.target.value)} required />
                </Field>
                <Field label="Peso (kg)">
                  <input type="number" step="0.1" inputMode="decimal" placeholder="68.0" value={weight} onChange={(e) => setWeight(e.target.value)} />
                </Field>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Field label="Cintura (cm)">
                  <input type="number" step="0.1" inputMode="decimal" value={waist} onChange={(e) => setWaist(e.target.value)} />
                </Field>
                <Field label="Abdômen (cm)">
                  <input type="number" step="0.1" inputMode="decimal" value={abdomen} onChange={(e) => setAbdomen(e.target.value)} />
                </Field>
                <Field label="Braço (cm)">
                  <input type="number" step="0.1" inputMode="decimal" value={arm} onChange={(e) => setArm(e.target.value)} />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Peito (cm)">
                  <input type="number" step="0.1" inputMode="decimal" value={chest} onChange={(e) => setChest(e.target.value)} />
                </Field>
                <Field label="Perna (cm)">
                  <input type="number" step="0.1" inputMode="decimal" value={leg} onChange={(e) => setLeg(e.target.value)} />
                </Field>
              </div>
              <Field label="Observações">
                <input placeholder="Jejum, pós-treino, retenção..." value={notes} onChange={(e) => setNotes(e.target.value)} />
              </Field>
              {formErr && <p className="text-sm text-danger">{formErr}</p>}
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? <Spinner className="h-5 w-5 text-ink" /> : <Plus className="h-5 w-5" />} Salvar medidas
              </button>
            </form>
          </section>

          {data.measurements.length > 0 && (
            <section className="card">
              <p className="label mb-2">Histórico de medidas</p>
              <div className="flex flex-col divide-y divide-line">
                {[...data.measurements]
                  .reverse()
                  .slice(0, 20)
                  .map((m) => {
                    const parts = [
                      m.weight !== null && `${formatNumber(m.weight, 1)} kg`,
                      m.waist !== null && `Cintura ${formatNumber(m.waist, 1)}`,
                      m.abdomen !== null && `Abd. ${formatNumber(m.abdomen, 1)}`,
                      m.arm !== null && `Braço ${formatNumber(m.arm, 1)}`,
                      m.chest !== null && `Peito ${formatNumber(m.chest, 1)}`,
                      m.leg !== null && `Perna ${formatNumber(m.leg, 1)}`,
                    ].filter(Boolean);
                    return (
                      <div key={m._id} className="flex items-start justify-between gap-2 py-2.5 text-sm">
                        <div>
                          <p className="font-semibold">{formatShortDate(m.date)}</p>
                          <p className="text-xs text-muted">{parts.join(' · ')}</p>
                          {m.notes && <p className="text-xs italic text-subtle">“{m.notes}”</p>}
                        </div>
                        <button
                          type="button"
                          className="btn-ghost p-1.5 text-subtle hover:text-danger"
                          onClick={() => deleteMeasurement(m._id)}
                          aria-label="Excluir"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
              </div>
            </section>
          )}
        </div>
      )}

      {tab === 'charts' && (
        <div className="flex flex-col gap-4">
          <ChartCard title="Evolução do peso (kg)" empty={weightPoints.length < 2}>
            <LineChart data={weightPoints} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid stroke="#262626" strokeDasharray="3 3" />
              <XAxis dataKey="date" stroke="#737373" fontSize={11} />
              <YAxis stroke="#737373" fontSize={11} domain={['auto', 'auto']} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line type="monotone" dataKey="peso" name="Peso (kg)" stroke="#d4af37" strokeWidth={2.5} dot={{ r: 3.5 }} />
            </LineChart>
          </ChartCard>

          <ChartCard title="Medidas corporais (cm)" empty={circumPoints.length < 2}>
            <LineChart data={circumPoints} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid stroke="#262626" strokeDasharray="3 3" />
              <XAxis dataKey="date" stroke="#737373" fontSize={11} />
              <YAxis stroke="#737373" fontSize={11} domain={['auto', 'auto']} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line type="monotone" dataKey="cintura" name="Cintura" stroke="#d4af37" strokeWidth={2} connectNulls />
              <Line type="monotone" dataKey="abdomen" name="Abdômen" stroke="#60a5fa" strokeWidth={2} connectNulls />
              <Line type="monotone" dataKey="braco" name="Braço" stroke="#4ade80" strokeWidth={2} connectNulls />
              <Line type="monotone" dataKey="peito" name="Peito" stroke="#f87171" strokeWidth={2} connectNulls />
              <Line type="monotone" dataKey="perna" name="Perna" stroke="#c084fc" strokeWidth={2} connectNulls />
            </LineChart>
          </ChartCard>

          <ChartCard title="Consistência semanal (últimas 8 semanas)" empty={false}>
            <BarChart data={consistencyPoints} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="#262626" strokeDasharray="3 3" />
              <XAxis dataKey="semana" stroke="#737373" fontSize={11} />
              <YAxis stroke="#737373" fontSize={11} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="musculacao" name="Musculação" fill="#d4af37" radius={[4, 4, 0, 0]} />
              <Bar dataKey="jiujitsu" name="Jiu-jitsu" fill="#60a5fa" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartCard>

          <ChartCard title="Calorias e proteína diárias (30 dias)" empty={nutritionPoints.length < 2}>
            <LineChart data={nutritionPoints} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid stroke="#262626" strokeDasharray="3 3" />
              <XAxis dataKey="date" stroke="#737373" fontSize={11} />
              <YAxis stroke="#737373" fontSize={11} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line type="monotone" dataKey="kcal" name="Calorias" stroke="#d4af37" strokeWidth={2.5} />
              <Line type="monotone" dataKey="prot" name="Proteína (g)" stroke="#4ade80" strokeWidth={2} />
            </LineChart>
          </ChartCard>
        </div>
      )}

      {tab === 'compare' && (
        <div className="flex flex-col gap-4">
          <div className="card grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <p className="label mb-1.5 text-gold">Período A (atual)</p>
              <div className="grid grid-cols-2 gap-2">
                <input type="date" value={fromA} onChange={(e) => setFromA(e.target.value)} />
                <input type="date" value={toA} onChange={(e) => setToA(e.target.value)} />
              </div>
            </div>
            <div>
              <p className="label mb-1.5">Período B (anterior)</p>
              <div className="grid grid-cols-2 gap-2">
                <input type="date" value={fromB} onChange={(e) => setFromB(e.target.value)} />
                <input type="date" value={toB} onChange={(e) => setToB(e.target.value)} />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <CompareRow
              label="Peso médio"
              unit="kg"
              a={data.comparison.current.avgWeight}
              b={data.comparison.previous.avgWeight}
              digits={1}
            />
            <CompareRow
              label="Cintura média"
              unit="cm"
              a={data.comparison.current.avgWaist}
              b={data.comparison.previous.avgWaist}
              digits={1}
            />
            <CompareRow
              label="Média de calorias"
              unit="kcal"
              a={data.comparison.current.avgCalories}
              b={data.comparison.previous.avgCalories}
            />
            <CompareRow
              label="Média de proteína"
              unit="g"
              a={data.comparison.current.avgProtein}
              b={data.comparison.previous.avgProtein}
              digits={1}
            />
            <CompareRow
              label="Treinos concluídos"
              unit=""
              a={data.comparison.current.workoutsCompleted}
              b={data.comparison.previous.workoutsCompleted}
            />
            <CompareRow
              label="Jiu-jitsu"
              unit=""
              a={data.comparison.current.bjjCompleted}
              b={data.comparison.previous.bjjCompleted}
            />
          </div>
        </div>
      )}

      {tab === 'program' && (
        <div className="flex flex-col gap-4">
          <div className="card">
            <Field label="Início do ciclo de 12 semanas">
              <input
                type="date"
                value={data.program.startDate ?? ''}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </Field>
            {data.program.currentWeek !== null && (
              <div className="mt-4">
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="text-muted">Progresso do ciclo</span>
                  <span className="font-semibold text-gold">
                    Semana {data.program.currentWeek}/{data.program.totalWeeks}
                  </span>
                </div>
                <ProgressBar value={data.program.currentWeek} max={data.program.totalWeeks} />
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3">
            {STAGES.map((stage) => {
              const done = data.program.completedStages.includes(stage.id);
              return (
                <div key={stage.id} className={cn('card transition', done && 'border-success/40 bg-success/[0.03]')}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold">{stage.title}</h3>
                      <ul className="mt-2 flex flex-col gap-1 text-sm text-muted">
                        {stage.items.map((it) => (
                          <li key={it}>• {it}</li>
                        ))}
                      </ul>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleStage(stage.id, !done)}
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition',
                        done ? 'border-success bg-success text-ink' : 'border-line bg-surface-2 text-transparent hover:border-gold/60',
                      )}
                      aria-label={`Concluir etapa ${stage.id}`}
                    >
                      <Check className="h-4 w-4 stroke-[3]" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

const tooltipStyle = {
  backgroundColor: '#141414',
  borderColor: '#2c2c2c',
  borderRadius: '12px',
  fontSize: '12px',
};

function ChartCard({
  title,
  empty,
  children,
}: {
  title: string;
  empty: boolean;
  children: React.ReactElement;
}) {
  return (
    <div className="card">
      <p className="label mb-3">{title}</p>
      {empty ? (
        <EmptyState title="Dados insuficientes">Registre pelo menos 2 dias para visualizar este gráfico.</EmptyState>
      ) : (
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {children}
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

function CompareRow({
  label,
  unit,
  a,
  b,
  digits = 0,
}: {
  label: string;
  unit: string;
  a: number | null;
  b: number | null;
  digits?: number;
}) {
  const delta = a !== null && b !== null ? Math.round((a - b) * 10) / 10 : null;
  return (
    <div className="card flex items-center justify-between gap-3">
      <div>
        <p className="text-xs text-muted">{label}</p>
        <p className="text-lg font-bold">
          {a !== null ? `${formatNumber(a, digits)}${unit ? ` ${unit}` : ''}` : '—'}
        </p>
      </div>
      <div className="text-right">
        <p className="text-xs text-subtle">
          Anterior: {b !== null ? `${formatNumber(b, digits)}${unit ? ` ${unit}` : ''}` : '—'}
        </p>
        {delta !== null && (
          <p className={cn('text-xs font-semibold', delta > 0 ? 'text-gold' : delta < 0 ? 'text-info' : 'text-muted')}>
            {delta > 0 ? '+' : ''}
            {formatNumber(delta, digits)}
            {unit ? ` ${unit}` : ''}
          </p>
        )}
      </div>
    </div>
  );
}
