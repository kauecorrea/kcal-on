import { useState, type FormEvent } from 'react';
import { Check, Pill, Plus, Trash2 } from 'lucide-react';
import { ErrorState, Field, PageLoader, Spinner, cn } from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { api, errorMessage } from '@/services/api';
import type { SupplementLog } from '@/types';
import { formatShortDate, todayLocal } from '@/utils/format';

export function SupplementsTab({ date }: { date: string }) {
  const { data, error, loading, reload } = useAsync(
    () =>
      Promise.all([
        api.get<{ logs: SupplementLog[] }>(`/supplements/daily?date=${date}`),
        api.get<{ logs: SupplementLog[] }>('/supplements/history?limit=20'),
      ]),
    [date],
  );
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [customName, setCustomName] = useState('');
  const [customQty, setCustomQty] = useState('30');
  const [customTime, setCustomTime] = useState('');

  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorState message={error ?? 'Erro ao carregar suplementos'} onRetry={() => reload()} />;

  const dailyLogs = data[0].logs;
  const historyLogs = data[1].logs;
  const creatineToday = dailyLogs.find((l) => l.supplement.toLowerCase().includes('creatina'));

  async function quickLog(supplement: string, quantity: number, time?: string) {
    setBusy(true);
    setErr(null);
    const nowTime =
      time || new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    try {
      await api.post('/supplements/log', {
        date: date || todayLocal(),
        supplement,
        quantity,
        unit: 'g',
        time: nowTime,
        completed: true,
      });
      await reload(true);
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function removeLog(id: string) {
    setBusy(true);
    try {
      await api.delete(`/supplements/${id}`);
      await reload(true);
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function addCustom(e: FormEvent) {
    e.preventDefault();
    if (!customName.trim()) return;
    await quickLog(customName.trim(), Number(customQty) || 0, customTime.trim() || undefined);
    setCustomName('');
    setCustomTime('');
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Creatina */}
      <section className={cn('card', creatineToday && 'border-success/40 bg-success/[0.03]')}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="label text-gold">Uso diário</p>
            <h2 className="mt-0.5 text-lg font-semibold">Creatina monohidratada</h2>
            <p className="mt-1 text-xs text-muted">
              3–5 g/dia · não depende do horário do treino · não exige fase de saturação.
            </p>
          </div>
          <Pill className={cn('h-5 w-5 shrink-0', creatineToday ? 'text-success' : 'text-gold')} />
        </div>
        <div className="mt-3 flex gap-2">
          {creatineToday ? (
            <div className="flex flex-1 items-center justify-between rounded-xl border border-success/30 bg-success/10 px-3 py-2 text-sm text-success">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Check className="h-4 w-4" /> Consumida ({creatineToday.quantity}g
                {creatineToday.time ? ` às ${creatineToday.time}` : ''})
              </span>
              <button
                type="button"
                className="text-xs text-muted hover:text-danger"
                disabled={busy}
                onClick={() => removeLog(creatineToday._id)}
              >
                Desfazer
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                className="btn-primary flex-1 py-2.5 text-sm"
                disabled={busy}
                onClick={() => quickLog('Creatina monohidratada', 5)}
              >
                <Check className="h-4 w-4" /> Registrar 5 g hoje
              </button>
              <button
                type="button"
                className="btn-secondary px-3 py-2.5 text-sm"
                disabled={busy}
                onClick={() => quickLog('Creatina monohidratada', 3)}
              >
                3 g
              </button>
            </>
          )}
        </div>
      </section>

      {/* Whey protein */}
      <section className="card">
        <p className="label">Opcional</p>
        <h2 className="mt-0.5 text-lg font-semibold">Whey protein</h2>
        <p className="mt-1 text-xs text-muted">
          Utilize apenas para complementar a meta diária de proteínas quando necessário.
        </p>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            className="btn-secondary flex-1 py-2.5 text-sm"
            disabled={busy}
            onClick={() => quickLog('Whey protein', 30)}
          >
            <Plus className="h-4 w-4" /> 1 dose (30 g)
          </button>
          <button
            type="button"
            className="btn-secondary px-3 py-2.5 text-sm"
            disabled={busy}
            onClick={() => quickLog('Whey protein', 45)}
          >
            45 g
          </button>
        </div>
      </section>

      {/* Outro suplemento */}
      <form onSubmit={addCustom} className="card flex flex-col gap-3">
        <p className="label">Registrar outro suplemento</p>
        <div className="grid grid-cols-[1fr_5.5rem_5.5rem] gap-2">
          <Field label="Nome">
            <input placeholder="Cafeína, ômega 3..." value={customName} onChange={(e) => setCustomName(e.target.value)} />
          </Field>
          <Field label="Qtd (g)">
            <input type="number" step="0.5" value={customQty} onChange={(e) => setCustomQty(e.target.value)} />
          </Field>
          <Field label="Horário">
            <input placeholder="18:00" value={customTime} onChange={(e) => setCustomTime(e.target.value)} />
          </Field>
        </div>
        {err && <p className="text-sm text-danger">{err}</p>}
        <button type="submit" className="btn-secondary" disabled={busy || !customName.trim()}>
          {busy ? <Spinner className="h-4 w-4" /> : <Plus className="h-4 w-4" />} Registrar
        </button>
      </form>

      {/* Histórico */}
      {historyLogs.length > 0 && (
        <section className="card">
          <p className="label mb-2">Histórico recente</p>
          <div className="flex flex-col divide-y divide-line">
            {historyLogs.map((l) => (
              <div key={l._id} className="flex items-center justify-between py-2 text-sm">
                <div>
                  <span className="font-semibold">{l.supplement}</span>
                  <span className="ml-2 text-xs text-muted">
                    {l.quantity} {l.unit} · {formatShortDate(l.date)}
                    {l.time ? ` às ${l.time}` : ''}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn-ghost p-1.5 text-subtle hover:text-danger"
                  onClick={() => removeLog(l._id)}
                  aria-label="Excluir"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
