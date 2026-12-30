import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout.js';
import { AuthProvider, useAuth } from './context/AuthContext.js';
import { AchievementsPage } from './pages/AchievementsPage.js';
import { ForgotPasswordPage, LoginPage, RegisterPage } from './pages/AuthPages.js';
import { CalendarPage } from './pages/CalendarPage.js';
import { DashboardPage } from './pages/DashboardPage.js';
import { ExercisesPage } from './pages/ExercisesPage.js';
import { GymsPage } from './pages/GymsPage.js';
import { HistoryPage, ReportsPage } from './pages/HistoryAndReportsPages.js';
import { ProfilePage } from './pages/ProfileAndMeasurementsPage.js';
import { SessionExecutionPage } from './pages/SessionExecutionPage.js';
import { SettingsPage } from './pages/SettingsPage.js';
import { WorkoutsPage } from './pages/WorkoutsPage.js';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { me, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-[var(--pf-text-muted)]">
        Carregando PulsoFit...
      </div>
    );
  }
  if (!me) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="workouts" element={<WorkoutsPage />} />
        <Route path="exercises" element={<ExercisesPage />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="history" element={<HistoryPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="gyms" element={<GymsPage />} />
        <Route path="achievements" element={<AchievementsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route
        path="/session/:id"
        element={
          <ProtectedRoute>
            <main className="min-h-screen bg-[var(--pf-bg)] p-4 sm:p-6">
              <SessionExecutionPage />
            </main>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
