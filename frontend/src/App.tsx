import type { ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { AppLayout } from './layouts/AppLayout';
import { PageLoader } from './components/ui';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { WeekPage } from './pages/WeekPage';
import { WorkoutsPage } from './pages/WorkoutsPage';
import { WorkoutDetailPage } from './pages/WorkoutDetailPage';
import { WorkoutEditPage } from './pages/WorkoutEditPage';
import { SessionPage } from './pages/SessionPage';
import { HistoryPage } from './pages/HistoryPage';
import { ExerciseHistoryPage } from './pages/ExerciseHistoryPage';
import { ProfilePage } from './pages/ProfilePage';
import { SchedulePage } from './pages/SchedulePage';
import { DietPage } from './pages/DietPage';
import { MealPlanEditPage } from './pages/MealPlanEditPage';
import { EvolutionPage } from './pages/EvolutionPage';
import { GuidePage } from './pages/GuidePage';

function Protected({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <Protected>
            <AppLayout />
          </Protected>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="semana" element={<WeekPage />} />
        <Route path="semana/agenda" element={<SchedulePage />} />
        <Route path="treinos" element={<WorkoutsPage />} />
        <Route path="treinos/:id" element={<WorkoutDetailPage />} />
        <Route path="treinos/:id/editar" element={<WorkoutEditPage />} />
        <Route path="dieta" element={<DietPage />} />
        <Route path="dieta/plano" element={<MealPlanEditPage />} />
        <Route path="evolucao" element={<EvolutionPage />} />
        <Route path="guia" element={<GuidePage />} />
        <Route path="sessoes/:id" element={<SessionPage />} />
        <Route path="historico" element={<HistoryPage />} />
        <Route path="exercicios/:exerciseId" element={<ExerciseHistoryPage />} />
        <Route path="perfil" element={<ProfilePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
