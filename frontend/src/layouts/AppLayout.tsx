import { NavLink, Outlet } from 'react-router-dom';
import { CalendarDays, Dumbbell, History, Home, TrendingUp, User, Utensils } from 'lucide-react';
import { cn } from '@/components/ui';
import { PwaUpdatePrompt } from '@/components/PwaUpdatePrompt';

const NAV_SIDEBAR = [
  { to: '/', label: 'Início', icon: Home, end: true },
  { to: '/semana', label: 'Semana', icon: CalendarDays },
  { to: '/treinos', label: 'Treinos', icon: Dumbbell },
  { to: '/dieta', label: 'Dieta', icon: Utensils },
  { to: '/evolucao', label: 'Evolução', icon: TrendingUp },
  { to: '/historico', label: 'Histórico', icon: History },
  { to: '/perfil', label: 'Perfil', icon: User },
];

const NAV_MOBILE = NAV_SIDEBAR.filter((item) => item.to !== '/historico');

export function AppLayout() {
  return (
    <div className="min-h-dvh md:flex">
      {/* Sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-surface/60 p-5 md:flex">
        <div className="mb-8 flex items-center gap-2.5">
          <img src="/icon.svg" alt="" className="h-9 w-9" />
          <div>
            <p className="text-lg font-extrabold tracking-tight">
              K<span className="text-gold">FIT</span>
            </p>
            <p className="text-[11px] text-subtle">Personal Fitness Tracker</p>
          </div>
        </div>
        <nav className="flex flex-col gap-1">
          {NAV_SIDEBAR.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                  isActive ? 'bg-gold/10 text-gold' : 'text-muted hover:bg-surface-2 hover:text-white',
                )
              }
            >
              <Icon className="h-5 w-5" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="safe-top mx-auto w-full max-w-3xl flex-1 px-4 pb-28 pt-5 md:px-8 md:pb-10 md:pt-8">
        <Outlet />
      </main>

      {/* Navegação inferior (celular) */}
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ink/95 backdrop-blur md:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-6">
          {NAV_MOBILE.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition',
                  isActive ? 'text-gold' : 'text-subtle',
                )
              }
            >
              <Icon className="h-5 w-5" />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>

      <PwaUpdatePrompt />
    </div>
  );
}
