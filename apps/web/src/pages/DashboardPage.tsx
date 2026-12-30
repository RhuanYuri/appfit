import { useQuery } from '@tanstack/react-query';
import { Award, CalendarDays, Dumbbell, Flame, MapPin, Play, Sparkles, Target } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GymCombobox } from '../components/GymCombobox.js';
import { useAuth } from '../context/AuthContext.js';
import { apiFetch } from '../lib/api.js';
import { readOfflineCache, saveOfflineCache } from '../lib/offline.js';

export function DashboardPage() {
  const { me, isOnline } = useAuth();
  const navigate = useNavigate();
  const [selectedGymId, setSelectedGymId] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  const today = new Date().toISOString().slice(0, 10);
  const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

  const { data: workoutsData } = useQuery({
    queryKey: ['workouts'],
    queryFn: async () => {
      try {
        const res = await apiFetch<{ items: any[] }>('/workouts');
        await saveOfflineCache('workouts', res);
        return res;
      } catch {
        const cached = await readOfflineCache<{ items: any[] }>('workouts');
        return cached ?? { items: [] };
      }
    },
  });

  const { data: calendarData } = useQuery({
    queryKey: ['calendar', today, nextWeek],
    queryFn: () => apiFetch<{ items: any[] }>(`/calendar?from=${today}&to=${nextWeek}`),
    enabled: isOnline,
  });

  const { data: sessionsData } = useQuery({
    queryKey: ['sessions'],
    queryFn: async () => {
      try {
        const res = await apiFetch<{ items: any[] }>('/sessions');
        await saveOfflineCache('sessions', res);
        return res;
      } catch {
        const cached = await readOfflineCache<{ items: any[] }>('sessions');
        return cached ?? { items: [] };
      }
    },
  });

  const { data: gymsData } = useQuery({
    queryKey: ['gyms'],
    queryFn: async () => {
      try {
        const res = await apiFetch<{ items: any[] }>('/gyms');
        await saveOfflineCache('gyms', res);
        return res;
      } catch {
        const cached = await readOfflineCache<{ items: any[] }>('gyms');
        return cached ?? { items: [] };
      }
    },
  });

  const { data: gamificationData } = useQuery({
    queryKey: ['gamification'],
    queryFn: () => apiFetch<any>('/gamification/summary'),
    enabled: isOnline,
  });

  const nextPlanned = calendarData?.items?.find(
    (i) => i.scheduleType === 'workout' && i.visualStatus === 'planned',
  );
  const firstWorkout = workoutsData?.items?.[0];
  const targetTemplateId = nextPlanned?.templateId ?? firstWorkout?.id ?? null;

  const favoriteGym = gymsData?.items?.find((g) => g.isPrimaryFavorite || g.isFavorite);
  const activeGymId = selectedGymId !== null ? selectedGymId : (favoriteGym?.id ?? '');

  async function handleStartQuickSession() {
    setStarting(true);
    try {
      const gymObj = gymsData?.items?.find((g) => g.id === activeGymId);
      const res = await apiFetch<{ session: { id: string } }>('/sessions', {
        method: 'POST',
        body: JSON.stringify({
          templateId: targetTemplateId,
          scheduleId: nextPlanned?.scheduleId ?? null,
          gymId: activeGymId || null,
          locationLabel: gymObj?.name ?? null,
          isUnplanned: !nextPlanned,
        }),
      });
      navigate(`/session/${res.session.id}`);
    } finally {
      setStarting(false);
    }
  }

  const firstName = me?.profile.fullName.split(' ')[0] ?? 'Atleta';
  const showGamification = me?.preferences.gamificationMode !== 'off';
  const unlockedAchievements = (gamificationData?.achievements ?? []).filter((a: any) => a.unlocked);

  return (
    <div className="space-y-6">
      {/* Vibrant Gradient Hero with Floating Decorative Orbs */}
      <section className="pf-hero pf-fade-in rounded-3xl p-6 text-white sm:p-8">
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl"
          aria-hidden="true"
        >
          <div className="pf-hero-bubble pf-float-1 -top-12 -right-10 h-44 w-44" />
          <div className="pf-hero-bubble pf-float-2 right-24 -bottom-16 h-32 w-32 opacity-70" />
        </div>

        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <p className="text-sm font-semibold text-purple-100">
              {new Date().toLocaleDateString('pt-BR', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Olá, {firstName}! Vamos no seu ritmo hoje.
            </h1>
            <p className="mt-2 max-w-xl text-sm text-purple-100">
              {nextPlanned
                ? `Próximo planejado (${nextPlanned.date}): ${nextPlanned.templateName}`
                : firstWorkout
                  ? `Pronto para treinar? Modelo sugerido: ${firstWorkout.name}`
                  : 'Crie seu primeiro modelo de treino ou inicie uma atividade livre.'}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:min-w-80">
            <GymCombobox
              gyms={gymsData?.items ?? []}
              value={activeGymId}
              onChange={(gymId) => setSelectedGymId(gymId)}
              label="Local do treino (opcional)"
              variant="hero"
            />

            <button
              type="button"
              disabled={starting}
              onClick={handleStartQuickSession}
              className="pf-btn-press inline-flex min-h-13 items-center justify-center gap-2 rounded-2xl bg-white px-6 font-bold text-[#5B21B6] shadow-lg hover:bg-purple-50 disabled:opacity-60"
            >
              <Play className="h-5 w-5 fill-current" aria-hidden="true" />
              <span>{starting ? 'Iniciando...' : 'Iniciar treino agora'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Highlight KPI Row (3 compact columns on mobile, matching apps/mobile) */}
      <div
        className="pf-fade-in grid grid-cols-3 gap-2.5 sm:gap-4"
        style={{ animationDelay: '70ms' }}
      >
        <div className="pf-card flex flex-col items-center gap-2 rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-3 text-center sm:flex-row sm:gap-4 sm:p-4 sm:text-left">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-orange-500/15 text-orange-500 sm:h-12 sm:w-12">
            <Flame className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="tabular-nums text-xl font-extrabold sm:text-2xl">
              {gamificationData?.level.consistentWeeks ?? 0}
            </p>
            <p className="truncate text-[11px] font-medium text-[var(--pf-text-muted)] sm:text-xs">
              Semanas ativas
            </p>
          </div>
        </div>
        <div className="pf-card flex flex-col items-center gap-2 rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-3 text-center sm:flex-row sm:gap-4 sm:p-4 sm:text-left">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--pf-primary-light)] text-[var(--pf-primary)] sm:h-12 sm:w-12">
            <Sparkles className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="tabular-nums text-xl font-extrabold sm:text-2xl">
              {(sessionsData?.items ?? []).length}
            </p>
            <p className="truncate text-[11px] font-medium text-[var(--pf-text-muted)] sm:text-xs">
              Sessões
            </p>
          </div>
        </div>
        <div className="pf-card flex flex-col items-center gap-2 rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-3 text-center sm:flex-row sm:gap-4 sm:p-4 sm:text-left">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-500 sm:h-12 sm:w-12">
            <Award className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="tabular-nums text-xl font-extrabold sm:text-2xl">
              {unlockedAchievements.length}
            </p>
            <p className="truncate text-[11px] font-medium text-[var(--pf-text-muted)] sm:text-xs">
              Conquistas
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {/* Recent Sessions */}
        <section
          className="pf-card pf-fade-in rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-5"
          style={{ animationDelay: '140ms' }}
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Dumbbell className="h-4.5 w-4.5 text-[var(--pf-primary)]" aria-hidden="true" />
              Atividades recentes
            </h2>
            <Link to="/history" className="text-xs font-semibold text-[var(--pf-primary)] hover:underline">
              Ver tudo
            </Link>
          </div>
          <ul className="space-y-2.5">
            {(sessionsData?.items ?? []).slice(0, 4).map((s) => (
              <li
                key={s.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-[var(--pf-surface-alt)] px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{s.templateNameSnapshot}</p>
                  <p className="truncate text-xs text-[var(--pf-text-muted)]">
                    {new Date(s.startedAt).toLocaleDateString('pt-BR')} ·{' '}
                    {s.locationLabel ?? 'Local não informado'}
                  </p>
                </div>
                <Link
                  to={`/session/${s.id}`}
                  className="shrink-0 text-xs font-bold text-[var(--pf-primary)] hover:underline"
                >
                  Abrir
                </Link>
              </li>
            ))}
            {(sessionsData?.items ?? []).length === 0 && (
              <li className="text-sm text-[var(--pf-text-muted)]">
                Nenhuma sessão registrada ainda. Comece quando se sentir confortável.
              </li>
            )}
          </ul>
        </section>

        {/* Personal Goals */}
        <section
          className="pf-card pf-fade-in rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-5"
          style={{ animationDelay: '200ms' }}
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Target className="h-4.5 w-4.5 text-[var(--pf-primary)]" aria-hidden="true" />
              Metas pessoais flexíveis
            </h2>
            <Link to="/achievements" className="text-xs font-semibold text-[var(--pf-primary)] hover:underline">
              Gerenciar
            </Link>
          </div>
          <ul className="space-y-3">
            {(gamificationData?.goals ?? [])
              .filter((g: any) => g.status === 'active')
              .slice(0, 3)
              .map((goal: any) => {
                const pct = Math.min(100, Math.round((goal.currentValue / goal.targetValue) * 100));
                return (
                  <li key={goal.id} className="space-y-1.5">
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold">{goal.title}</span>
                      <span className="tabular-nums text-xs text-[var(--pf-text-muted)]">
                        {goal.currentValue}/{goal.targetValue} {goal.unit}
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-[var(--pf-surface-alt)]">
                      <div
                        className="pf-motion h-full rounded-full bg-gradient-to-r from-[#A78BFA] to-[#7C3AED] transition-[width] duration-700"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            {(gamificationData?.goals ?? []).filter((g: any) => g.status === 'active').length === 0 && (
              <li className="text-sm text-[var(--pf-text-muted)]">
                Defina metas leves em Conquistas — você pode pausá-las quando precisar descansar.
              </li>
            )}
          </ul>
        </section>

        {/* Gamification / Consistency */}
        <section
          className="pf-card pf-fade-in rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-5"
          style={{ animationDelay: '260ms' }}
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold">
              {showGamification ? (
                <>
                  <Award className="h-4.5 w-4.5 text-[var(--pf-primary)]" aria-hidden="true" />
                  Jornada & Consistência
                </>
              ) : (
                <>
                  <CalendarDays className="h-4.5 w-4.5 text-[var(--pf-primary)]" aria-hidden="true" />
                  Acesso rápido
                </>
              )}
            </h2>
            <Link to="/gyms" className="text-xs font-semibold text-[var(--pf-primary)] hover:underline">
              <MapPin className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
              Academias
            </Link>
          </div>

          {showGamification && gamificationData ? (
            <div className="space-y-3">
              <div className="rounded-2xl bg-[var(--pf-primary-light)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-bold text-[var(--pf-on-primary-light)]">
                    Nível {gamificationData.level.level} · {gamificationData.level.title}
                  </span>
                  <span className="shrink-0 tabular-nums text-xs font-bold text-[var(--pf-on-primary-light)]">
                    {gamificationData.level.totalXp} XP
                  </span>
                </div>
                <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-white/70">
                  <div
                    className="pf-motion h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#5B21B6] transition-[width] duration-700"
                    style={{ width: `${gamificationData.level.progressPct}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-[var(--pf-on-primary-light)]">
                  {gamificationData.level.consistentWeeks} semana(s) com atividade ou descanso respeitado
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {unlockedAchievements.slice(0, 3).map((a: any) => (
                  <span
                    key={a.id}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--pf-border)] px-2.5 py-1 text-xs font-semibold"
                  >
                    <Sparkles className="h-3 w-3 text-[var(--pf-primary)]" aria-hidden="true" />
                    {a.title}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-[var(--pf-text-muted)]">
              Modo focado ativado. Acesse seu calendário, treinos e relatórios pelo menu ao lado.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
