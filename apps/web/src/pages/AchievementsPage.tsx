import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, CheckCircle2, Pause, Play, Plus, Sparkles, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { ModalDialog } from '../components/ModalDialog.js';
import { useAuth } from '../context/AuthContext.js';
import { apiFetch } from '../lib/api.js';

export function AchievementsPage() {
  const { me } = useAuth();
  const qc = useQueryClient();
  const [goalOpen, setGoalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [goalType, setGoalType] = useState<'weekly_workouts' | 'rest_days' | 'new_exercises' | 'custom'>(
    'weekly_workouts',
  );
  const [targetValue, setTargetValue] = useState(3);
  const [unit, setUnit] = useState('sessões');

  const { data } = useQuery({
    queryKey: ['gamification'],
    queryFn: () => apiFetch<any>('/gamification/summary'),
  });

  async function createGoal(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch('/gamification/goals', {
      method: 'POST',
      body: JSON.stringify({ title, goalType, targetValue, unit, period: 'weekly' }),
    });
    setGoalOpen(false);
    setTitle('');
    await qc.invalidateQueries({ queryKey: ['gamification'] });
  }

  async function toggleGoalStatus(goal: any) {
    const next = goal.status === 'paused' ? 'active' : 'paused';
    await apiFetch(`/gamification/goals/${goal.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: next }),
    });
    await qc.invalidateQueries({ queryKey: ['gamification'] });
  }

  async function deleteGoal(id: string) {
    await apiFetch(`/gamification/goals/${id}`, { method: 'DELETE' });
    await qc.invalidateQueries({ queryKey: ['gamification'] });
  }

  const gamMode = me?.preferences.gamificationMode ?? 'full';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Conquistas & Metas</h1>
          <p className="text-sm text-[var(--pf-text-muted)]">
            Gamificação ética focada em hábitos saudáveis, familiaridade e respeito ao descanso.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setGoalOpen(true)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[var(--pf-primary)] px-4 text-sm font-semibold text-white"
        >
          <Plus className="h-4 w-4" aria-hidden="true" /> Nova meta pessoal
        </button>
      </div>

      {gamMode === 'off' ? (
        <div className="rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-6 text-sm text-[var(--pf-text-muted)]">
          Os elementos visuais de gamificação estão desativados nas suas configurações. Você ainda pode gerenciar suas metas pessoais abaixo.
        </div>
      ) : (
        data && (
          <section
            className="rounded-3xl p-6 text-white shadow-sm"
            style={{ backgroundColor: data.level.color }}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-white/80">
                  Nível {data.level.level}
                </p>
                <h2 className="mt-0.5 text-2xl font-bold">{data.level.title}</h2>
                <p className="mt-1 text-sm text-white/90">
                  {data.level.consistentWeeks} semana(s) consistentes · {data.level.totalXp} XP acumulados
                </p>
              </div>
              <div className="min-w-0 sm:min-w-56">
                <div className="flex justify-between text-xs text-white/90">
                  <span>Progresso do nível</span>
                  <span>
                    {data.level.nextLevelXp
                      ? `${data.level.totalXp} / ${data.level.nextLevelXp} XP`
                      : 'Nível máximo'}
                  </span>
                </div>
                <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-white/25">
                  <div
                    className="h-full rounded-full bg-white"
                    style={{ width: `${data.level.progressPct}%` }}
                  />
                </div>
              </div>
            </div>
          </section>
        )
      )}

      {/* Flexible Personal Goals */}
      <section className="rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-5">
        <h2 className="mb-3 text-lg font-semibold">Metas pessoais flexíveis</h2>
        <div className="space-y-3">
          {(data?.goals ?? []).map((g: any) => {
            const pct = Math.min(100, Math.round((g.currentValue / g.targetValue) * 100));
            return (
              <div
                key={g.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--pf-surface-alt)] p-3.5"
              >
                <div className="min-w-0 flex-1 sm:min-w-48">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{g.title}</span>
                    {g.status === 'paused' && (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-[var(--pf-warning)]">
                        Pausada
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--pf-surface)]">
                      <div
                        className="h-full rounded-full bg-[var(--pf-primary)]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="tabular-nums text-xs text-[var(--pf-text-muted)]">
                      {g.currentValue}/{g.targetValue} {g.unit}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleGoalStatus(g)}
                    className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3 text-xs font-medium"
                  >
                    {g.status === 'paused' ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                    {g.status === 'paused' ? 'Retomar' : 'Pausar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteGoal(g.id)}
                    aria-label="Excluir meta"
                    className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] text-[var(--pf-danger)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
          {(data?.goals ?? []).length === 0 && (
            <p className="text-sm text-[var(--pf-text-muted)]">
              Nenhuma meta configurada. Crie metas leves como "Reservar 2 dias de descanso na semana".
            </p>
          )}
        </div>
      </section>

      {/* Achievements Grid */}
      {gamMode !== 'off' && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">Conquistas</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(data?.achievements ?? []).map((a: any) => (
              <article
                key={a.id}
                className={`rounded-2xl border p-4 ${
                  a.unlocked
                    ? 'border-[var(--pf-primary)]/50 bg-[var(--pf-surface)]'
                    : 'border-[var(--pf-border)] bg-[var(--pf-surface-alt)] opacity-70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                      a.unlocked
                        ? 'bg-[var(--pf-primary-light)] text-[var(--pf-primary)]'
                        : 'bg-[var(--pf-surface)] text-[var(--pf-text-muted)]'
                    }`}
                  >
                    {a.unlocked ? <Sparkles className="h-5 w-5" /> : <Award className="h-5 w-5" />}
                  </div>
                  {a.unlocked && (
                    <CheckCircle2 className="h-5 w-5 text-[var(--pf-success)]" aria-label="Desbloqueada" />
                  )}
                </div>
                <h3 className="mt-3 font-bold">{a.title}</h3>
                <p className="mt-1 text-xs text-[var(--pf-text-muted)]">{a.description}</p>
                {a.unlockedAt && (
                  <p className="mt-2 text-[11px] font-medium text-[var(--pf-primary)]">
                    Desbloqueada em {new Date(a.unlockedAt).toLocaleDateString('pt-BR')}
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      <ModalDialog open={goalOpen} onClose={() => setGoalOpen(false)} title="Nova meta pessoal">
        <form onSubmit={createGoal} className="space-y-4">
          <div>
            <label htmlFor="goal-title" className="mb-1 block text-sm font-medium">
              Título *
            </label>
            <input
              id="goal-title"
              required
              placeholder="Ex.: Organizar 3 treinos na semana"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="goal-type" className="mb-1 block text-sm font-medium">
                Tipo
              </label>
              <select
                id="goal-type"
                value={goalType}
                onChange={(e) => setGoalType(e.target.value as any)}
                className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-2"
              >
                <option value="weekly_workouts">Treinos semanais</option>
                <option value="rest_days">Dias de descanso</option>
                <option value="new_exercises">Novos exercícios</option>
                <option value="custom">Personalizada</option>
              </select>
            </div>
            <div>
              <label htmlFor="goal-target" className="mb-1 block text-sm font-medium">
                Alvo
              </label>
              <input
                id="goal-target"
                type="number"
                min={1}
                value={targetValue}
                onChange={(e) => setTargetValue(Number(e.target.value) || 1)}
                className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3"
              />
            </div>
            <div>
              <label htmlFor="goal-unit" className="mb-1 block text-sm font-medium">
                Unidade
              </label>
              <input
                id="goal-unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setGoalOpen(false)}
              className="min-h-11 rounded-xl border border-[var(--pf-border)] px-4 text-sm"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-11 rounded-xl bg-[var(--pf-primary)] px-5 text-sm font-semibold text-white"
            >
              Criar meta
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
