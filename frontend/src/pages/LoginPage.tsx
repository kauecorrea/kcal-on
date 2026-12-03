import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { api, errorMessage } from '@/services/api';
import { Field, Spinner } from '@/components/ui';

export function LoginPage() {
  const { user, login, register } = useAuth();
  const location = useLocation();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [registrationOpen, setRegistrationOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get<{ registrationOpen: boolean }>('/auth/registration')
      .then((r) => setRegistrationOpen(r.registrationOpen))
      .catch(() => setRegistrationOpen(false));
  }, []);

  if (user) {
    const from = (location.state as { from?: string } | null)?.from ?? '/';
    return <Navigate to={from} replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') await login(email, password);
      else await register(name, email, password);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="safe-top flex min-h-dvh flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-10 flex flex-col items-center text-center">
          <img src="/icon.svg" alt="" className="mb-4 h-20 w-20" />
          <h1 className="text-3xl font-extrabold tracking-tight">
            K<span className="text-gold">FIT</span>
          </h1>
          <p className="mt-1 text-sm text-muted">Personal Fitness Tracker</p>
        </div>

        <form onSubmit={handleSubmit} className="card flex flex-col gap-4 p-5">
          <h2 className="text-lg font-semibold">{mode === 'login' ? 'Entrar' : 'Criar conta'}</h2>
          {mode === 'register' && (
            <Field label="Nome">
              <input value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" />
            </Field>
          )}
          <Field label="E-mail">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              inputMode="email"
            />
          </Field>
          <Field label="Senha" hint={mode === 'register' ? 'Mínimo de 8 caracteres' : undefined}>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={mode === 'register' ? 8 : 1}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </Field>

          {error && <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}

          <button type="submit" className="btn-primary mt-1" disabled={submitting}>
            {submitting ? <Spinner className="h-5 w-5 text-ink" /> : mode === 'login' ? 'Entrar' : 'Criar conta'}
          </button>

          {registrationOpen && (
            <button
              type="button"
              className="text-sm text-muted hover:text-gold"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError(null);
              }}
            >
              {mode === 'login' ? 'Primeiro acesso? Criar conta' : 'Já tenho conta'}
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
