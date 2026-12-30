import { formatWeight, kgToLb } from '@pulsofit/shared';
import { useQuery } from '@tanstack/react-query';
import { Clock, Dumbbell, RotateCcw, TrendingUp } from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { SearchableSelect } from '../components/SearchableSelect.js';
import { useAuth } from '../context/AuthContext.js';
import { apiFetch } from '../lib/api.js';

export function HistoryPage() {
  const { data } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => apiFetch<{ items: any[] }>('/sessions'),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Histórico de sessões</h1>
        <p className="text-sm text-[var(--pf-text-muted)]">
          Registro imutável das suas atividades realizadas.
        </p>
      </div>

      <div className="space-y-3">
        {(data?.items ?? []).map((s) => {
          const end = s.endedAt ? new Date(s.endedAt) : new Date(s.updatedAt);
          const min = Math.max(0, Math.round((end.getTime() - new Date(s.startedAt).getTime() - (s.pausedMs ?? 0)) / 60000));
          return (
            <article
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-4"
            >
              <div>
                <h2 className="font-bold">{s.templateNameSnapshot}</h2>
                <p className="text-xs text-[var(--pf-text-muted)]">
                  {new Date(s.startedAt).toLocaleString('pt-BR')} · {min} min ·{' '}
                  {s.locationLabel ?? 'Sem localização'}
                </p>
                {s.notes && <p className="mt-1 text-sm text-[var(--pf-text-muted)]">"{s.notes}"</p>}
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-[var(--pf-surface-alt)] px-3 py-1 text-xs font-medium">
                  {s.status === 'completed'
                    ? 'Concluído'
                    : s.status === 'completed_partial'
                      ? 'Parcial'
                      : 'Em andamento'}
                </span>
                <Link
                  to={`/session/${s.id}`}
                  className="inline-flex min-h-10 items-center rounded-xl border border-[var(--pf-border)] px-3 text-sm font-medium hover:border-[var(--pf-primary)]"
                >
                  Detalhes
                </Link>
              </div>
            </article>
          );
        })}
        {(data?.items ?? []).length === 0 && (
          <p className="text-sm text-[var(--pf-text-muted)]">Nenhuma sessão registrada ainda.</p>
        )}
      </div>
    </div>
  );
}

export function ReportsPage() {
  const { me } = useAuth();
  const weightUnit = me?.preferences.weightUnit ?? 'kg';
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [gymId, setGymId] = useState('');
  const [exerciseId, setExerciseId] = useState('');

  const { data: exercisesData } = useQuery({
    queryKey: ['exercises'],
    queryFn: () => apiFetch<{ items: any[] }>('/exercises'),
  });
  const { data: workoutsData } = useQuery({
    queryKey: ['workouts'],
    queryFn: () => apiFetch<{ items: any[] }>('/workouts'),
  });
  const { data: gymsData } = useQuery({
    queryKey: ['gyms'],
    queryFn: () => apiFetch<{ items: any[] }>('/gyms'),
  });

  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  if (templateId) params.set('templateId', templateId);
  if (gymId) params.set('gymId', gymId);
  if (exerciseId) params.set('exerciseId', exerciseId);

  const { data: overview } = useQuery({
    queryKey: ['reports-overview', params.toString()],
    queryFn: () => apiFetch<any>(`/reports/overview?${params.toString()}`),
  });

  const selectedExId = exerciseId || exercisesData?.items?.[0]?.id || '';
  const { data: prog } = useQuery({
    queryKey: ['reports-prog', selectedExId, from, to, gymId],
    queryFn: () => {
      const p = new URLSearchParams({ exerciseId: selectedExId });
      if (from) p.set('from', from);
      if (to) p.set('to', to);
      if (gymId) p.set('gymId', gymId);
      return apiFetch<any>(`/reports/exercise-progression?${p.toString()}`);
    },
    enabled: Boolean(selectedExId),
  });

  const points: Array<{ date: string; maxLoadKg: number | null; totalVolumeKg: number }> =
    prog?.points ?? [];
  const maxLoadVal = Math.max(1, ...points.map((p) => p.maxLoadKg ?? 0));

  const hasActiveFilters = Boolean(from || to || templateId || gymId || exerciseId);

  function clearFilters() {
    setFrom('');
    setTo('');
    setTemplateId('');
    setGymId('');
    setExerciseId('');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Relatórios & Evolução</h1>
          <p className="text-sm text-[var(--pf-text-muted)]">
            Acompanhamento informativo da sua própria jornada — sem metas obrigatórias ou pressões.
          </p>
        </div>
        <button
          type="button"
          onClick={clearFilters}
          disabled={!hasActiveFilters}
          className="pf-btn-press inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5 text-sm font-medium hover:border-[var(--pf-primary)] disabled:opacity-45"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Limpar filtros</span>
        </button>
      </div>

      {/* Filters */}
      <div className="relative z-20 grid gap-3 rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label htmlFor="rep-from" className="mb-1 block text-xs text-[var(--pf-text-muted)]">
            De
          </label>
          <input
            id="rep-from"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="min-h-10 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor="rep-to" className="mb-1 block text-xs text-[var(--pf-text-muted)]">
            Até
          </label>
          <input
            id="rep-to"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="min-h-10 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3 text-sm"
          />
        </div>
        <SearchableSelect
          label="Treino"
          value={templateId}
          onChange={setTemplateId}
          emptyLabel="Todos"
          placeholder="Buscar treino..."
          options={(workoutsData?.items ?? []).map((w) => ({
            value: w.id,
            label: w.name,
            description: w.description ?? undefined,
          }))}
        />
        <SearchableSelect
          label="Academia"
          value={gymId}
          onChange={setGymId}
          emptyLabel="Todas"
          placeholder="Buscar academia ou bairro..."
          options={(gymsData?.items ?? []).map((g) => ({
            value: g.id,
            label: g.name,
            description: g.neighborhood ?? undefined,
          }))}
        />
        <SearchableSelect
          label="Exercício"
          value={selectedExId}
          onChange={setExerciseId}
          allowEmpty={false}
          emptyLabel="Selecione..."
          placeholder="Buscar exercício..."
          options={(exercisesData?.items ?? []).map((ex) => ({
            value: ex.id,
            label: ex.name,
            description: ex.equipment ?? undefined,
          }))}
        />
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-5">
          <div className="flex items-center gap-2 text-sm text-[var(--pf-text-muted)]">
            <Dumbbell className="h-4 w-4 text-[var(--pf-primary)]" aria-hidden="true" />
            Sessões realizadas
          </div>
          <div className="tabular-nums mt-2 text-3xl font-bold">{overview?.totalSessions ?? 0}</div>
        </div>
        <div className="rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-5">
          <div className="flex items-center gap-2 text-sm text-[var(--pf-text-muted)]">
            <Clock className="h-4 w-4 text-[var(--pf-primary)]" aria-hidden="true" />
            Duração média
          </div>
          <div className="tabular-nums mt-2 text-3xl font-bold">
            {overview?.avgSessionDurationMin ?? 0} min
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-5">
          <div className="flex items-center gap-2 text-sm text-[var(--pf-text-muted)]">
            <TrendingUp className="h-4 w-4 text-[var(--pf-primary)]" aria-hidden="true" />
            Descanso médio
          </div>
          <div className="tabular-nums mt-2 text-3xl font-bold">
            {overview?.avgRestSeconds ?? 0} s
          </div>
        </div>
      </div>

      {/* Exercise Load Progression Interactive SVG Chart */}
      <section className="rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold">Progressão de carga por exercício</h2>
            {prog?.personalRecord && (
              <p className="text-xs text-[var(--pf-text-muted)]">
                Seu melhor registro: {formatWeight(prog.personalRecord.maxLoadKg, weightUnit)} em{' '}
                {prog.personalRecord.date}
              </p>
            )}
          </div>
        </div>

        {points.length > 0 ? (
          <figure>
            <svg viewBox="0 0 600 180" className="h-48 w-full" role="img" aria-label="Gráfico de progressão de carga">
              {points.map((pt, i) => {
                const load = pt.maxLoadKg ?? 0;
                const display = weightUnit === 'lb' ? kgToLb(load) : load;
                const x = points.length === 1 ? 300 : 30 + (i / (points.length - 1)) * 540;
                const y = 145 - (load / maxLoadVal) * 115;
                return (
                  <g key={`${pt.date}-${i}`}>
                    <circle cx={x} cy={y} r="6" fill="#7C3AED" />
                    <text x={x} y={y - 12} textAnchor="middle" fontSize="11" fill="currentColor">
                      {display}
                    </text>
                    <text x={x} y="170" textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.7">
                      {pt.date.slice(5)}
                    </text>
                  </g>
                );
              })}
              {points.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#7C3AED"
                  strokeWidth="3"
                  points={points
                    .map((pt, i) => {
                      const x = 30 + (i / (points.length - 1)) * 540;
                      const y = 145 - ((pt.maxLoadKg ?? 0) / maxLoadVal) * 115;
                      return `${x},${y}`;
                    })
                    .join(' ')}
                />
              )}
            </svg>
            <figcaption className="mt-2 text-xs text-[var(--pf-text-muted)]">
              Comparação histórica das suas próprias sessões ({weightUnit}).
            </figcaption>
          </figure>
        ) : (
          <p className="text-sm text-[var(--pf-text-muted)]">
            Sem registros concluídos suficientes para este exercício no período selecionado.
          </p>
        )}
      </section>

      {/* Muscle Distribution */}
      <section className="rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-5">
        <h2 className="mb-3 text-lg font-semibold">Distribuição por grupo muscular</h2>
        <div className="space-y-2.5">
          {(overview?.muscleDistribution ?? []).map((m: any) => {
            const max = Math.max(1, ...(overview?.muscleDistribution ?? []).map((x: any) => x.count));
            return (
              <div key={m.muscle} className="flex items-center gap-3 text-sm">
                <span className="w-40 truncate font-medium">{m.muscle}</span>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-[var(--pf-surface-alt)]">
                  <div
                    className="h-full rounded-full bg-[var(--pf-primary)]"
                    style={{ width: `${Math.round((m.count / max) * 100)}%` }}
                  />
                </div>
                <span className="tabular-nums w-8 text-right text-xs text-[var(--pf-text-muted)]">
                  {m.count}
                </span>
              </div>
            );
          })}
          {(overview?.muscleDistribution ?? []).length === 0 && (
            <p className="text-sm text-[var(--pf-text-muted)]">Sem dados musculares no período.</p>
          )}
        </div>
      </section>
    </div>
  );
}
