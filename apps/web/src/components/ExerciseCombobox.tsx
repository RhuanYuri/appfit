import {
  EXERCISE_CATEGORIES,
  TRACKING_TYPE_LABELS,
  TRACKING_TYPES,
  type ExerciseCategorySlug,
  type TrackingType,
} from '@pulsofit/shared';
import { Plus, Search } from 'lucide-react';
import React, { useId, useMemo, useState } from 'react';
import { apiFetch } from '../lib/api.js';
import { ModalDialog } from './ModalDialog.js';
import { MuscleDiagram } from './MuscleDiagram.js';

export interface ExerciseItem {
  id: string;
  name: string;
  alternativeNames: string[];
  description: string;
  instructions: string[];
  category: ExerciseCategorySlug;
  equipment: string;
  trackingType: TrackingType;
  isPublic: boolean;
  primaryMuscles: Array<{ slug: string; name: string }>;
  secondaryMuscles: Array<{ slug: string; name: string }>;
}

interface ExerciseComboboxProps {
  exercises: ExerciseItem[];
  onSelect: (exercise: ExerciseItem) => void;
  onCreatedCustom?: (exercise: ExerciseItem) => void;
  placeholder?: string;
}

export function ExerciseCombobox({
  exercises,
  onSelect,
  onCreatedCustom,
  placeholder = 'Buscar por nome, músculo ou equipamento...',
}: ExerciseComboboxProps) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<ExerciseCategorySlug>('peito');
  const [newEquipment, setNewEquipment] = useState('Halteres');
  const [newTracking, setNewTracking] = useState<TrackingType>('sets_reps_load');
  const [newMuscleSlug, setNewMuscleSlug] = useState('peitoral');
  const [newDesc, setNewDesc] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const listId = useId();
  const inputId = useId();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return exercises.slice(0, 20);
    return exercises
      .filter((ex) => {
        const inName = ex.name.toLowerCase().includes(q);
        const inAlt = ex.alternativeNames.some((a) => a.toLowerCase().includes(q));
        const inEquip = ex.equipment.toLowerCase().includes(q);
        const inCat = ex.category.toLowerCase().includes(q);
        const inMuscle =
          ex.primaryMuscles.some((m) => m.name.toLowerCase().includes(q)) ||
          ex.secondaryMuscles.some((m) => m.name.toLowerCase().includes(q));
        return inName || inAlt || inEquip || inCat || inMuscle;
      })
      .slice(0, 25);
  }, [exercises, query]);

  async function handleCreateCustom(e: React.FormEvent) {
    e.preventDefault();
    e.stopPropagation();
    setSaving(true);
    setError(null);
    try {
      const res = await apiFetch<{ exercise: ExerciseItem }>('/exercises', {
        method: 'POST',
        body: JSON.stringify({
          name: newName,
          category: newCategory,
          equipment: newEquipment,
          trackingType: newTracking,
          primaryMuscleSlugs: [newMuscleSlug],
          description: newDesc,
        }),
      });
      onCreatedCustom?.(res.exercise);
      onSelect(res.exercise);
      setCreateOpen(false);
      setQuery('');
      setNewName('');
      setNewDesc('');
      setIsOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar exercício');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="relative">
      <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium">
        Adicionar exercício ao treino
      </label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--pf-text-muted)]"
            aria-hidden="true"
          />
          <input
            id={inputId}
            type="search"
            role="combobox"
            aria-expanded={isOpen}
            aria-controls={listId}
            aria-autocomplete="list"
            value={query}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            placeholder={placeholder}
            className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] pr-4 pl-10 text-base"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setNewName(query);
            setCreateOpen(true);
          }}
          className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-[var(--pf-primary)] px-3.5 text-sm font-medium text-[var(--pf-primary)] hover:bg-[var(--pf-primary-light)]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Personalizado</span>
        </button>
      </div>

      {isOpen && (
        <div className="mt-2 max-h-72 overflow-y-auto rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-1.5 shadow-lg">
          <ul id={listId} role="listbox" aria-label="Resultados de exercícios" className="space-y-1">
            {filtered.map((ex) => (
              <li key={ex.id} role="option" aria-selected={false}>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(ex);
                    setQuery('');
                    setIsOpen(false);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-[var(--pf-surface-alt)]"
                >
                  <MuscleDiagram
                    primarySlugs={ex.primaryMuscles.map((m) => m.slug)}
                    secondarySlugs={ex.secondaryMuscles.map((m) => m.slug)}
                    size={36}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-medium">{ex.name}</span>
                      {!ex.isPublic && (
                        <span className="rounded-full bg-[var(--pf-primary-light)] px-2 py-0.5 text-xs font-medium text-[var(--pf-primary-dark)]">
                          Privado
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-[var(--pf-text-muted)]">
                      {ex.primaryMuscles.map((m) => m.name).join(', ')} · {ex.equipment}
                    </p>
                  </div>
                </button>
              </li>
            ))}

            {filtered.length === 0 && (
              <li className="p-3 text-center text-sm text-[var(--pf-text-muted)]">
                Nenhum exercício encontrado para "{query}".{' '}
                <button
                  type="button"
                  onClick={() => {
                    setNewName(query);
                    setCreateOpen(true);
                  }}
                  className="font-semibold text-[var(--pf-primary)] underline"
                >
                  Criar "{query}" agora
                </button>
              </li>
            )}
          </ul>
          <div className="mt-1 border-t border-[var(--pf-border)] pt-1 text-right">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-3 py-1.5 text-xs text-[var(--pf-text-muted)] hover:underline"
            >
              Fechar lista
            </button>
          </div>
        </div>
      )}

      <ModalDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Novo exercício personalizado (privado)"
      >
        <form onSubmit={handleCreateCustom} className="space-y-4">
          {error && (
            <div role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-[var(--pf-danger)]">
              {error}
            </div>
          )}
          <div>
            <label htmlFor="custom-ex-name" className="mb-1 block text-sm font-medium">
              Nome do exercício *
            </label>
            <input
              id="custom-ex-name"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ex.: Supino unilateral com faixa"
              className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="custom-ex-cat" className="mb-1 block text-sm font-medium">
                Categoria *
              </label>
              <select
                id="custom-ex-cat"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as ExerciseCategorySlug)}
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
              <label htmlFor="custom-ex-muscle" className="mb-1 block text-sm font-medium">
                Grupo muscular principal *
              </label>
              <select
                id="custom-ex-muscle"
                value={newMuscleSlug}
                onChange={(e) => setNewMuscleSlug(e.target.value)}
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
                <option value="corpo_todo">Corpo Todo / Mobilidade</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="custom-ex-equip" className="mb-1 block text-sm font-medium">
                Equipamento *
              </label>
              <input
                id="custom-ex-equip"
                required
                value={newEquipment}
                onChange={(e) => setNewEquipment(e.target.value)}
                className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5"
              />
            </div>
            <div>
              <label htmlFor="custom-ex-track" className="mb-1 block text-sm font-medium">
                Tipo de acompanhamento
              </label>
              <select
                id="custom-ex-track"
                value={newTracking}
                onChange={(e) => setNewTracking(e.target.value as TrackingType)}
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
            <label htmlFor="custom-ex-desc" className="mb-1 block text-sm font-medium">
              Observações / instruções (opcional)
            </label>
            <textarea
              id="custom-ex-desc"
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-3"
            />
          </div>

          <p className="text-xs text-[var(--pf-text-muted)]">
            Este exercício ficará salvo de forma privada na sua conta e já será adicionado ao treino.
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="min-h-11 rounded-xl border border-[var(--pf-border)] px-4 text-sm font-medium"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-11 rounded-xl bg-[var(--pf-primary)] px-5 text-sm font-semibold text-white hover:bg-[var(--pf-primary-dark)] disabled:opacity-60"
            >
              {saving ? 'Salvando...' : 'Criar e adicionar'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
