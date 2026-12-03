import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BookOpen, ChevronRight, Download, LogOut, Plus, Save, Trash2, Upload } from 'lucide-react';
import { ErrorState, Field, PageHeader, PageLoader, Spinner } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { useAsync } from '@/hooks/useAsync';
import { api, errorMessage } from '@/services/api';
import type { BodyMeasurement, User } from '@/types';
import { formatNumber, formatShortDate, todayLocal } from '@/utils/format';

export function ProfilePage() {
  const { user, setUser, logout } = useAuth();
  const { data, error, loading, reload } = useAsync(
    () => api.get<{ measurements: BodyMeasurement[] }>('/measurements?limit=30'),
    [],
  );

  // Registro rápido de peso
  const [weightInput, setWeightInput] = useState('');
  const [weightDate, setWeightDate] = useState(todayLocal());
  const [weightNotes, setWeightNotes] = useState('');
  const [loggingWeight, setLoggingWeight] = useState(false);
  const [weightErr, setWeightErr] = useState<string | null>(null);

  // Perfil e metas
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [height, setHeight] = useState('');
  const [initialWeight, setInitialWeight] = useState('');
  const [programStartDate, setProgramStartDate] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const [backupErr, setBackupErr] = useState<string | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setAge(user.profile.age ? String(user.profile.age) : '');
    setHeight(user.profile.height ? String(user.profile.height) : '');
    setInitialWeight(user.profile.initialWeight ? String(user.profile.initialWeight) : '');
    setProgramStartDate(user.programStartDate ?? '');
    setCalories(String(user.dailyTargets.calories));
    setProtein(String(user.dailyTargets.protein));
    setCarbs(String(user.dailyTargets.carbs));
    setFat(String(user.dailyTargets.fat));
  }, [user]);

  async function addWeight(e: FormEvent) {
    e.preventDefault();
    const w = Number(weightInput.replace(',', '.'));
    if (!Number.isFinite(w) || w < 20) {
      setWeightErr('Informe um peso válido em kg');
      return;
    }
    setLoggingWeight(true);
    setWeightErr(null);
    try {
      await api.post('/measurements', { date: weightDate, weight: w, notes: weightNotes.trim() });
      setWeightInput('');
      setWeightNotes('');
      await reload(true);
    } catch (err) {
      setWeightErr(errorMessage(err));
    } finally {
      setLoggingWeight(false);
    }
  }

  async function deleteMeasurement(id: string) {
    try {
      await api.delete(`/measurements/${id}`);
      await reload(true);
    } catch (err) {
      setWeightErr(errorMessage(err));
    }
  }

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    setProfileErr(null);
    const optNum = (v: string) => (v.trim() === '' ? null : Number(v.replace(',', '.')));
    try {
      const res = await api.put<{ user: User }>('/users/profile', {
        name: name.trim(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo',
        programStartDate: programStartDate || null,
        profile: {
          age: optNum(age),
          height: optNum(height),
          initialWeight: optNum(initialWeight),
        },
        dailyTargets: {
          calories: Number(calories) || 0,
          protein: Number(protein) || 0,
          carbs: Number(carbs) || 0,
          fat: Number(fat) || 0,
        },
      });
      setUser(res.user);
      setProfileMsg('Perfil atualizado.');
    } catch (err) {
      setProfileErr(errorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  }

  const weightEntries = (data?.measurements ?? []).filter((m) => m.weight !== null);
  const weightChart = [...weightEntries]
    .reverse()
    .map((m) => ({ date: formatShortDate(m.date), peso: m.weight }));

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Perfil"
        subtitle={user?.email}
        action={
          <button className="btn-ghost px-3 py-2 text-sm text-danger hover:text-danger" onClick={logout}>
            <LogOut className="h-4 w-4" /> Sair
          </button>
        }
      />

      {/* Registro rápido de peso */}
      <section className="card">
        <h2 className="mb-3 text-lg font-semibold">Registrar peso</h2>
        <form onSubmit={addWeight} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2.5">
            <Field label="Peso (kg)">
              <input
                type="number"
                step="0.1"
                inputMode="decimal"
                placeholder="68.0"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                required
              />
            </Field>
            <Field label="Data">
              <input type="date" value={weightDate} onChange={(e) => setWeightDate(e.target.value)} required />
            </Field>
          </div>
          <Field label="Observação (opcional)">
            <input
              placeholder="Em jejum pela manhã..."
              value={weightNotes}
              onChange={(e) => setWeightNotes(e.target.value)}
            />
          </Field>
          {weightErr && <p className="text-sm text-danger">{weightErr}</p>}
          <button type="submit" className="btn-primary" disabled={loggingWeight}>
            {loggingWeight ? <Spinner className="h-5 w-5 text-ink" /> : <Plus className="h-5 w-5" />} Registrar peso
          </button>
        </form>

        {loading && !data ? (
          <div className="mt-4">
            <PageLoader />
          </div>
        ) : error ? (
          <div className="mt-4">
            <ErrorState message={error} onRetry={() => reload()} />
          </div>
        ) : (
          <>
            {weightChart.length >= 2 && (
              <div className="mt-5">
                <p className="label mb-2">Evolução do peso (kg)</p>
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={weightChart} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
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
                        name="Peso (kg)"
                        stroke="#d4af37"
                        strokeWidth={2.5}
                        dot={{ r: 3.5, fill: '#d4af37' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {weightEntries.length > 0 && (
              <div className="mt-4 flex flex-col divide-y divide-line">
                {weightEntries.slice(0, 8).map((m) => (
                  <div key={m._id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <span className="font-semibold">{formatNumber(m.weight!, 1)} kg</span>
                      <span className="ml-2 text-xs text-muted">{formatShortDate(m.date)}</span>
                      {m.notes && <p className="text-xs text-subtle">{m.notes}</p>}
                    </div>
                    <button
                      type="button"
                      className="btn-ghost p-1.5 text-subtle hover:text-danger"
                      onClick={() => deleteMeasurement(m._id)}
                      aria-label="Excluir registro"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {/* Dados e metas */}
      <section className="card">
        <h2 className="mb-3 text-lg font-semibold">Dados e metas diárias</h2>
        <form onSubmit={saveProfile} className="flex flex-col gap-3">
          <Field label="Nome">
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </Field>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Idade">
              <input type="number" inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value)} />
            </Field>
            <Field label="Altura (cm)">
              <input type="number" inputMode="numeric" value={height} onChange={(e) => setHeight(e.target.value)} />
            </Field>
            <Field label="Peso ini. (kg)">
              <input
                type="number"
                step="0.1"
                inputMode="decimal"
                value={initialWeight}
                onChange={(e) => setInitialWeight(e.target.value)}
              />
            </Field>
          </div>
          <Field label="Início do ciclo de 12 semanas" hint="Opcional — exibe a semana atual no Dashboard">
            <input
              type="date"
              value={programStartDate}
              onChange={(e) => setProgramStartDate(e.target.value)}
            />
          </Field>

          <p className="label mt-2">Metas nutricionais</p>
          <div className="grid grid-cols-2 gap-2.5">
            <Field label="Calorias (kcal)">
              <input type="number" inputMode="numeric" value={calories} onChange={(e) => setCalories(e.target.value)} />
            </Field>
            <Field label="Proteínas (g)">
              <input type="number" inputMode="numeric" value={protein} onChange={(e) => setProtein(e.target.value)} />
            </Field>
            <Field label="Carboidratos (g)">
              <input type="number" inputMode="numeric" value={carbs} onChange={(e) => setCarbs(e.target.value)} />
            </Field>
            <Field label="Gorduras (g)">
              <input type="number" inputMode="numeric" value={fat} onChange={(e) => setFat(e.target.value)} />
            </Field>
          </div>

          {profileErr && <p className="text-sm text-danger">{profileErr}</p>}
          {profileMsg && <p className="text-sm text-success">{profileMsg}</p>}

          <button type="submit" className="btn-secondary mt-1" disabled={savingProfile}>
            {savingProfile ? <Spinner className="h-5 w-5" /> : <Save className="h-5 w-5" />} Salvar alterações
          </button>
        </form>
      </section>

      {/* Guia científico */}
      <Link to="/guia" className="card flex items-center justify-between gap-3 transition hover:border-gold/40">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold/10 text-gold">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <p className="font-semibold">Princípios do planejamento</p>
            <p className="text-xs text-muted">Frequência, volume, calorias, macros e recuperação</p>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 text-subtle" />
      </Link>

      {/* Exportação, backup e exclusão */}
      <section className="card flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Backup e dados pessoais</h2>
        <p className="text-xs text-muted">
          Exporte seus treinos, alimentação, medidas e suplementos em JSON ou restaure um backup anterior.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            className="btn-secondary text-sm"
            disabled={backupBusy}
            onClick={async () => {
              setBackupBusy(true);
              setBackupErr(null);
              setBackupMsg(null);
              try {
                const payload = await api.get<Record<string, unknown>>('/account/export');
                const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `kfit-backup-${todayLocal()}.json`;
                a.click();
                URL.revokeObjectURL(url);
                setBackupMsg('Backup exportado.');
              } catch (err) {
                setBackupErr(errorMessage(err));
              } finally {
                setBackupBusy(false);
              }
            }}
          >
            <Download className="h-4 w-4" /> Exportar JSON
          </button>
          <button
            type="button"
            className="btn-secondary text-sm"
            disabled={backupBusy}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-4 w-4" /> Restaurar
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={async (e: ChangeEvent<HTMLInputElement>) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              setBackupBusy(true);
              setBackupErr(null);
              setBackupMsg(null);
              try {
                const parsed = JSON.parse(await file.text()) as Record<string, unknown>;
                const res = await api.post<{ restored: number }>('/account/import', parsed);
                setBackupMsg(`Backup restaurado (${res.restored} registros).`);
                await reload(true);
              } catch (err) {
                setBackupErr(errorMessage(err));
              } finally {
                setBackupBusy(false);
              }
            }}
          />
        </div>
        {backupErr && <p className="text-sm text-danger">{backupErr}</p>}
        {backupMsg && <p className="text-sm text-success">{backupMsg}</p>}
        <button
          type="button"
          className="btn-danger mt-1 text-sm"
          disabled={backupBusy}
          onClick={async () => {
            if (!window.confirm('Tem certeza? Isso apagará permanentemente sua conta e todos os seus registros.')) return;
            setBackupBusy(true);
            try {
              await api.delete('/account');
              logout();
            } catch (err) {
              setBackupErr(errorMessage(err));
              setBackupBusy(false);
            }
          }}
        >
          <Trash2 className="h-4 w-4" /> Excluir minha conta e dados
        </button>
      </section>
    </div>
  );
}
