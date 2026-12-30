import {
  EXERCISE_CATEGORIES,
  TRACKING_TYPE_LABELS,
  TRACKING_TYPES,
  type ExerciseCategorySlug,
  type TrackingType,
} from '@pulsofit/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Trash2 } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { ExerciseItem } from '../components/ExerciseCombobox.js';
import { ModalDialog } from '../components/ModalDialog.js';
import { MuscleDiagram } from '../components/MuscleDiagram.js';
import { apiFetch } from '../lib/api.js';
import { readOfflineCache, saveOfflineCache } from '../lib/offline.js';

export function ExercisesPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState<string>('');
  const [onlyMine, setOnlyMine] = useState(false);
  const [selected, setSelected] = useState<ExerciseItem | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [name, setName] = useState('');
  const [altNames, setAltNames] = useState('');
  const [newCat, setNewCat] = useState<ExerciseCategorySlug>('peito');
  const [equipment, setEquipment] = useState('Halteres');
  const [trackingType, setTrackingType] = useState<TrackingType>('sets_reps_load');
  const [muscleSlug, setMuscleSlug] = useState('peitoral');
  const [description, setDescription] = useState('');

  const { data } = useQuery({
    queryKey: ['exercises'],
    queryFn: async () => {
      try {
        const res = await apiFetch<{ items: ExerciseItem[] }>('/exercises');
        await saveOfflineCache('exercises', res);
        return res;
      } catch {
        const cached = await readOfflineCache<{ items: ExerciseItem[] }>('exercises');
        return cached ?? { items: [] };
      }
    },
  });

  const filtered = useMemo(() => {
    const items = data?.items ?? [];
    const needle = q.trim().toLowerCase();
    return items.filter((ex) => {
      if (onlyMine && ex.isPublic) return false;
      if (category && ex.category !== category) return false;
      if (!needle) return true;
      return (
        ex.name.toLowerCase().includes(needle) ||
        ex.alternativeNames.some((a) => a.toLowerCase().includes(needle)) ||
        ex.equipment.toLowerCase().includes(needle) ||
        ex.primaryMuscles.some((m) => m.name.toLowerCase().includes(needle))
      );
    });
  }, [data?.items, q, category, onlyMine]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch('/exercises', {
      method: 'POST',
      body: JSON.stringify({
        name,
        alternativeNames: altNames
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        category: newCat,
        equipment,
        trackingType,
        primaryMuscleSlugs: [muscleSlug],
        description,
      }),
    });
    setCreateOpen(false);
    setName('');
    setAltNames('');
    setDescription('');
    await qc.invalidateQueries({ queryKey: ['exercises'] });
  }

  async function handleDelete(id: string) {
    await apiFetch(`/exercises/${id}`, { method: 'DELETE' });
    setSelected(null);
    await qc.invalidateQueries({ queryKey: ['exercises'] });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Biblioteca de exercícios</h1>
          <p className="text-sm text-[var(--pf-text-muted)]">
            Base em português brasileiro organizada por categoria, músculo e equipamento.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--pf-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--pf-primary-dark)]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Novo exercício privado
        </button>
      </div>

      <search className="grid grid-cols-1 gap-3 rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-4 md:grid-cols-4">
        <div className="relative min-w-0 md:col-span-2">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--pf-text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Buscar exercício por nome, músculo ou equipamento"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por nome, sinônimo, músculo ou equipamento..."
            className="min-h-11 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] pr-3.5 pl-10 text-sm"
          />
        </div>
        <select
          aria-label="Filtrar por categoria"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="min-h-11 w-full min-w-0 rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3 text-sm"
        >
          <option value="">Todas as categorias</option>
          {EXERCISE_CATEGORIES.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.label}
            </option>
          ))}
        </select>
        <label className="flex min-h-11 items-center gap-2 rounded-xl border border-[var(--pf-border)] px-3 text-sm">
          <input
            type="checkbox"
            checked={onlyMine}
            onChange={(e) => setOnlyMine(e.target.checked)}
          />
          <span>Somente personalizados</span>
        </label>
      </search>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((ex) => (
          <button
            key={ex.id}
            type="button"
            onClick={() => setSelected(ex)}
            className="pf-card pf-btn-press flex w-full min-w-0 items-start gap-3.5 overflow-hidden rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-4 text-left transition-colors hover:border-[var(--pf-primary)]"
          >
            <div className="shrink-0">
              <MuscleDiagram
                primarySlugs={ex.primaryMuscles.map((m) => m.slug)}
                secondarySlugs={ex.secondaryMuscles.map((m) => m.slug)}
                size={52}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 items-center gap-2">
                <h2 className="min-w-0 flex-1 truncate font-semibold">{ex.name}</h2>
                {!ex.isPublic && (
                  <span className="shrink-0 rounded-full bg-[var(--pf-primary-light)] px-2 py-0.5 text-xs font-medium text-[var(--pf-on-primary-light)]">
                    Privado
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-xs text-[var(--pf-text-muted)]">
                {ex.primaryMuscles.map((m) => m.name).join(', ')} · {ex.equipment}
              </p>
              <span className="mt-2 inline-block max-w-full truncate rounded-lg bg-[var(--pf-surface-alt)] px-2 py-0.5 text-xs text-[var(--pf-text-muted)]">
                {TRACKING_TYPE_LABELS[ex.trackingType]}
              </span>
            </div>
          </button>
        ))}
      </div>

      <ModalDialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name ?? ''}
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <MuscleDiagram
                primarySlugs={selected.primaryMuscles.map((m) => m.slug)}
                secondarySlugs={selected.secondaryMuscles.map((m) => m.slug)}
                size={72}
              />
              <div className="text-sm">
                <p>
                  <strong>Músculos principais:</strong>{' '}
                  {selected.primaryMuscles.map((m) => m.name).join(', ')}
                </p>
                {selected.secondaryMuscles.length > 0 && (
                  <p className="text-[var(--pf-text-muted)]">
                    <strong>Secundários:</strong>{' '}
                    {selected.secondaryMuscles.map((m) => m.name).join(', ')}
                  </p>
                )}
                <p className="text-[var(--pf-text-muted)]">
                  <strong>Equipamento:</strong> {selected.equipment}
                </p>
              </div>
            </div>
            {selected.description && <p className="text-sm">{selected.description}</p>}
            {selected.instructions.length > 0 && (
              <div>
                <h2 className="mb-1.5 text-sm font-semibold">Instruções de execução</h2>
                <ol className="list-decimal space-y-1 pl-5 text-sm text-[var(--pf-text-muted)]">
                  {selected.instructions.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>
            )}
            {!selected.isPublic && (
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => handleDelete(selected.id)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[var(--pf-danger)] px-3.5 text-sm font-medium text-[var(--pf-danger)]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" /> Excluir exercício privado
                </button>
              </div>
            )}
          </div>
        )}
      </ModalDialog>

      <ModalDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Cadastrar exercício personalizado"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label htmlFor="ex-new-name" className="mb-1 block text-sm font-medium">
              Nome *
            </label>
            <input
              id="ex-new-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5"
            />
          </div>
          <div>
            <label htmlFor="ex-new-alt" className="mb-1 block text-sm font-medium">
              Nomes alternativos (separados por vírgula)
            </label>
            <input
              id="ex-new-alt"
              value={altNames}
              onChange={(e) => setAltNames(e.target.value)}
              className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ex-new-cat" className="mb-1 block text-sm font-medium">
                Categoria
              </label>
              <select
                id="ex-new-cat"
                value={newCat}
                onChange={(e) => setNewCat(e.target.value as ExerciseCategorySlug)}
                className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3"
              >
                {EXERCISE_CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ex-new-muscle" className="mb-1 block text-sm font-medium">
                Músculo principal
              </label>
              <select
                id="ex-new-muscle"
                value={muscleSlug}
                onChange={(e) => setMuscleSlug(e.target.value)}
                className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3"
              >
                <option value="peitoral">Peitoral</option>
                <option value="dorsais">Dorsais</option>
                <option value="biceps">Bíceps</option>
                <option value="triceps">Tríceps</option>
                <option value="deltoide_lateral">Ombros</option>
                <option value="quadriceps">Quadríceps</option>
                <option value="posteriores_coxa">Posteriores de Coxa</option>
                <option value="gluteos">Glúteos</option>
                <option value="panturrilhas">Panturrilhas</option>
                <option value="abdomen">Abdômen</option>
                <option value="cardiorrespiratorio">Cardio</option>
                <option value="corpo_todo">Corpo Todo</option>
              </select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ex-new-equip" className="mb-1 block text-sm font-medium">
                Equipamento
              </label>
              <input
                id="ex-new-equip"
                required
                value={equipment}
                onChange={(e) => setEquipment(e.target.value)}
                className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5"
              />
            </div>
            <div>
              <label htmlFor="ex-new-track" className="mb-1 block text-sm font-medium">
                Acompanhamento
              </label>
              <select
                id="ex-new-track"
                value={trackingType}
                onChange={(e) => setTrackingType(e.target.value as TrackingType)}
                className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3"
              >
                {TRACKING_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {TRACKING_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="ex-new-desc" className="mb-1 block text-sm font-medium">
              Descrição
            </label>
            <textarea
              id="ex-new-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-3"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="min-h-11 rounded-xl border border-[var(--pf-border)] px-4 text-sm"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-11 rounded-xl bg-[var(--pf-primary)] px-5 text-sm font-semibold text-white"
            >
              Salvar privado
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
