import {
  Activity,
  Award,
  BarChart3,
  CalendarDays,
  Dumbbell,
  History,
  Home,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Settings,
  TrendingUp,
  User,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { flushOutbox } from '../lib/offline.js';

const MOBILE_TABS = [
  { to: '/', label: 'Início', icon: Home },
  { to: '/workouts', label: 'Treinos', icon: Dumbbell },
  { to: '/calendar', label: 'Calendário', icon: CalendarDays },
  { to: '/reports', label: 'Evolução', icon: TrendingUp },
  { to: '/profile', label: 'Perfil', icon: User },
];

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/workouts', label: 'Meus treinos', icon: Dumbbell },
  { to: '/exercises', label: 'Biblioteca de exercícios', icon: Activity },
  { to: '/calendar', label: 'Calendário', icon: CalendarDays },
  { to: '/history', label: 'Histórico', icon: History },
  { to: '/reports', label: 'Relatórios', icon: BarChart3 },
  { to: '/gyms', label: 'Academias', icon: MapPin },
  { to: '/achievements', label: 'Conquistas', icon: Award },
  { to: '/profile', label: 'Perfil', icon: User },
  { to: '/settings', label: 'Configurações', icon: Settings },
];

export function Layout() {
  const { me, isOnline, pendingSyncCount, refreshSyncStatus, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  async function handleManualSync() {
    await flushOutbox();
    await refreshSyncStatus();
  }

  return (
    <div className="min-h-screen bg-[var(--pf-bg)] text-[var(--pf-text)] lg:flex">
      <a
        href="#main-content"
        className="visually-hidden focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-[var(--pf-primary)] focus:px-4 focus:py-2 focus:text-white"
      >
        Pular para o conteúdo principal
      </a>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--pf-border)] bg-[var(--pf-surface)]/95 px-4 py-2.5 backdrop-blur-md lg:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Abrir menu com mais opções"
          aria-expanded={drawerOpen}
          className="pf-btn-press inline-flex min-h-10 min-w-10 items-center justify-center rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)]"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#5B21B6] text-white shadow-sm">
            <Activity className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="text-base font-extrabold tracking-tight">PulsoFit</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs">
          {isOnline ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 font-semibold text-[var(--pf-success)]">
              <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden min-[380px]:inline">Online</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 font-semibold text-[var(--pf-warning)]">
              <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
              {pendingSyncCount}
            </span>
          )}
        </div>
      </header>

      {/* Sidebar Desktop & Mobile Drawer */}
      <aside
        className={`${
          drawerOpen ? 'fixed inset-0 z-40 flex' : 'hidden'
        } lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-72 lg:shrink-0 lg:flex-col lg:border-r lg:border-[var(--pf-border)] lg:bg-[var(--pf-surface)]`}
      >
        {drawerOpen && (
          <div
            className="fixed inset-0 bg-black/40 lg:hidden"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
        )}
        <div className="relative z-10 flex h-full w-72 flex-col bg-[var(--pf-surface)] p-4">
          <div className="mb-6 flex items-center justify-between px-2">
            <div className="flex items-center gap-2.5">
              <div className="pf-pulse-ring relative flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8B5CF6] to-[#5B21B6] text-white shadow-md">
                <Activity className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <div className="text-lg font-extrabold tracking-tight">PulsoFit</div>
                <div className="text-xs text-[var(--pf-text-muted)]">Treino no seu ritmo</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Fechar menu"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl lg:hidden"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Principal" className="flex-1 space-y-1 overflow-y-auto">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setDrawerOpen(false)}
                  className={({ isActive }) =>
                    `pf-btn-press flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-gradient-to-r from-[#8B5CF6] to-[#6D28D9] text-white shadow-md shadow-purple-500/25'
                        : 'text-[var(--pf-text-muted)] hover:bg-[var(--pf-surface-alt)] hover:text-[var(--pf-text)]'
                    }`
                  }
                >
                  <Icon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="mt-4 space-y-2 border-t border-[var(--pf-border)] pt-4">
            <div className="flex items-center justify-between rounded-xl bg-[var(--pf-surface-alt)] px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium">
                {isOnline ? (
                  <>
                    <Wifi className="h-3.5 w-3.5 text-[var(--pf-success)]" aria-hidden="true" />
                    Conectado
                  </>
                ) : (
                  <>
                    <WifiOff className="h-3.5 w-3.5 text-[var(--pf-warning)]" aria-hidden="true" />
                    Modo offline
                  </>
                )}
              </span>
              {pendingSyncCount > 0 && (
                <button
                  type="button"
                  onClick={handleManualSync}
                  className="font-semibold text-[var(--pf-primary)] hover:underline"
                >
                  Sincronizar ({pendingSyncCount})
                </button>
              )}
            </div>

            <div className="flex items-center justify-between px-2 pt-1">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{me?.profile.fullName}</p>
                <p className="truncate text-xs text-[var(--pf-text-muted)]">{me?.user.email}</p>
              </div>
              <button
                type="button"
                onClick={logout}
                aria-label="Sair da conta"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-[var(--pf-text-muted)] hover:bg-[var(--pf-surface-alt)] hover:text-[var(--pf-danger)]"
              >
                <LogOut className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 px-4 pt-4 pb-28 sm:px-6 sm:pt-6 lg:p-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>

      {/* Mobile Floating Icon-Only Tab Bar (mirrors apps/mobile) */}
      <nav
        aria-label="Navegação principal mobile"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-[max(0.625rem,env(safe-area-inset-bottom))] lg:hidden"
      >
        <div className="pointer-events-auto flex w-full max-w-md items-center justify-between rounded-[32px] border border-[var(--pf-border)] bg-[var(--pf-surface)]/95 px-2 py-2 shadow-[var(--pf-shadow-strong)] backdrop-blur-md">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.to === '/'}
                aria-label={tab.label}
                title={tab.label}
                className="flex min-h-12 flex-1 items-center justify-center"
              >
                {({ isActive }) => (
                  <span
                    className={`pf-btn-press flex h-11 w-13 items-center justify-center rounded-[22px] transition-all duration-200 ${
                      isActive
                        ? 'scale-105 bg-[var(--pf-primary-light)] text-[var(--pf-primary)]'
                        : 'text-[var(--pf-text-muted)] hover:text-[var(--pf-text)]'
                    }`}
                  >
                    <Icon className="h-[23px] w-[23px]" aria-hidden="true" />
                  </span>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
