import { workoutColors } from '@pulsofit/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Copy,
  Edit3,
  GripVertical,
  Play,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExerciseCombobox, type ExerciseItem } from '../components/ExerciseCombobox.js';
import { ModalDialog } from '../components/ModalDialog.js';
import { apiFetch } from '../lib/api.js';
import { readOfflineCache, saveOfflineCache } from '../lib/offline.js';

interface DraftExercise {
  exerciseId: string;
  exerciseName: string;
  trackingType: string;
  targetSets: number | null;
  targetReps: string | null;
  targetLoadKg: number | null;
  targetDurationSec: number | null;
  targetDistanceM: number | null;
  restSeconds: number;
  notes: string | null;
}

export function WorkoutsPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [showArchived, setShowArchived] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [replacingIdx, setReplacingIdx] = useState<number | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [colorHex, setColorHex] = useState<string>(workoutColors[0]);
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<DraftExercise[]>([]);

  const { data: workoutsData } = useQuery({
    queryKey: ['workouts', showArchived],
    queryFn: async () => {
      try {
        const res = await apiFetch<{ items: any[] }>(`/workouts?archived=${showArchived}`);
        await saveOfflineCache(`workouts-${showArchived}`, res);
        return res;
      } catch {
        const cached = await readOfflineCache<{ items: any[] }>(`workouts-${showArchived}`);
        return cached ?? { items: [] };
      }
    },
  });

  const { data: exercisesData } = useQuery({
    queryKey: ['exercises'],
    queryFn: () => apiFetch<{ items: ExerciseItem[] }>('/exercises'),
  });

  function openNew() {
    setEditingId(null);
    setName('');
    setDescription('');
    setColorHex(workoutColors[0]);
    setNotes('');
    setItems([]);
    setEditorOpen(true);
  }

  function openEdit(w: any) {
    setEditingId(w.id);
    setName(w.name);
    setDescription(w.description ?? '');
    setColorHex(w.colorHex ?? workoutColors[0]);
    setNotes(w.notes ?? '');
    setItems(
      (w.exercises ?? []).map((e: any) => ({
        exerciseId: e.exerciseId,
        exerciseName: e.exerciseName,
        trackingType: e.trackingType,
        targetSets: e.targetSets ?? 3,
        targetReps: e.targetReps ?? '10',
        targetLoadKg: e.targetLoadKg ?? null,
        targetDurationSec: e.targetDurationSec ?? null,
        targetDistanceM: e.targetDistanceM ?? null,
        restSeconds: e.restSeconds ?? 60,
        notes: e.notes ?? null,
      })),
    );
    setEditorOpen(true);
  }

  function addExerciseToDraft(ex: ExerciseItem) {
    const entry: DraftExercise = {
      exerciseId: ex.id,
      exerciseName: ex.name,
      trackingType: ex.trackingType,
      targetSets: ex.trackingType === 'time' || ex.trackingType === 'distance' ? 1 : 3,
      targetReps: ex.trackingType === 'sets_reps' || ex.trackingType === 'sets_reps_load' || ex.trackingType === 'bodyweight' ? '10' : null,
      targetLoadKg: null,
      targetDurationSec: ex.trackingType === 'time' ? 60 : null,
      targetDistanceM: ex.trackingType === 'distance' ? 1000 : null,
      restSeconds: 60,
      notes: null,
    };

    if (replacingIdx !== null) {
      setItems((prev) => prev.map((it, i) => (i === replacingIdx ? entry : it)));
      setReplacingIdx(null);
    } else {
      setItems((prev) => [...prev, entry]);
    }
  }

  function moveItem(from: number, to: number) {
    if (to < 0 || to >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      const [removed] = next.splice(from, 1);
      if (removed) next.splice(to, 0, removed);
      return next;
    });
  }

  async function saveWorkout(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      name,
      description: description || null,
      colorHex,
      notes: notes || null,
      exercises: items.map((item, idx) => ({
        exerciseId: item.exerciseId,
        sortOrder: idx,
        targetSets: item.targetSets,
        targetReps: item.targetReps,
        targetLoadKg: item.targetLoadKg,
        targetDurationSec: item.targetDurationSec,
        targetDistanceM: item.targetDistanceM,
        restSeconds: item.restSeconds,
        notes: item.notes,
      })),
    };

    if (editingId) {
      await apiFetch(`/workouts/${editingId}`, { method: 'PATCH', body: JSON.stringify(payload) });
    } else {
      await apiFetch('/workouts', { method: 'POST', body: JSON.stringify(payload) });
    }

    setEditorOpen(false);
    await qc.invalidateQueries({ queryKey: ['workouts'] });
  }

  async function duplicateWorkout(id: string) {
    await apiFetch(`/workouts/${id}/duplicate`, { method: 'POST', body: '{}' });
    await qc.invalidateQueries({ queryKey: ['workouts'] });
  }

  async function toggleArchive(id: string, archived: boolean) {
    await apiFetch(`/workouts/${id}/archive`, {
      method: 'POST',
      body: JSON.stringify({ archived }),
    });
    await qc.invalidateQueries({ queryKey: ['workouts'] });
  }

  async function startWorkout(w: any) {
    const res = await apiFetch<{ session: { id: string } }>('/sessions', {
      method: 'POST',
      body: JSON.stringify({ templateId: w.id }),
    });
    navigate(`/session/${res.session.id}`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Meus treinos</h1>
          <p className="text-sm text-[var(--pf-text-muted)]">
            Organize modelos reutilizáveis. Alterações aqui nunca modificam sessões já registradas.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowArchived((v) => !v)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[var(--pf-border)] px-3.5 text-sm font-medium"
          >
            <Archive className="h-4 w-4" aria-hidden="true" />
            {showArchived ? 'Ver ativos' : 'Arquivados'}
          </button>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--pf-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--pf-primary-dark)]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> Novo treino
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {(workoutsData?.items ?? []).map((w) => (
          <article
            key={w.id}
            className="flex flex-col justify-between rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-5"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-4 w-4 rounded-full"
                    style={{ backgroundColor: w.colorHex }}
                    aria-hidden="true"
                  />
                  <h2 className="text-lg font-bold">{w.name}</h2>
                </div>
                <span className="rounded-full bg-[var(--pf-surface-alt)] px-2.5 py-0.5 text-xs font-medium text-[var(--pf-text-muted)]">
                  {(w.exercises ?? []).length} exercícios
                </span>
              </div>
              {w.description && (
                <p className="mt-1.5 text-sm text-[var(--pf-text-muted)]">{w.description}</p>
              )}
              <ul className="mt-3 space-y-1 text-sm text-[var(--pf-text-muted)]">
                {(w.exercises ?? []).slice(0, 4).map((ex: any) => (
                  <li key={ex.id} className="truncate">
                    • {ex.exerciseName}{' '}
                    {ex.targetSets ? `(${ex.targetSets}x${ex.targetReps ?? ''})` : ''}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[var(--pf-border)] pt-3">
              {!showArchived && (
                <button
                  type="button"
                  onClick={() => startWorkout(w)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[var(--pf-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--pf-primary-dark)]"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" /> Iniciar
                </button>
              )}
              <button
                type="button"
                onClick={() => openEdit(w)}
                className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-[var(--pf-border)] px-3 text-sm"
              >
                <Edit3 className="h-4 w-4" aria-hidden="true" /> Editar
              </button>
              <button
                type="button"
                onClick={() => duplicateWorkout(w.id)}
                aria-label={`Duplicar ${w.name}`}
                className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-[var(--pf-border)] px-3 text-sm"
              >
                <Copy className="h-4 w-4" aria-hidden="true" /> Duplicar
              </button>
              <button
                type="button"
                onClick={() => toggleArchive(w.id, !showArchived)}
                className="ml-auto inline-flex min-h-11 items-center gap-1 rounded-xl border border-[var(--pf-border)] px-3 text-sm text-[var(--pf-text-muted)]"
              >
                <Archive className="h-4 w-4" aria-hidden="true" />
                {showArchived ? 'Restaurar' : 'Arquivar'}
              </button>
            </div>
          </article>
        ))}

        {(workoutsData?.items ?? []).length === 0 && (
          <div className="rounded-2xl border border-dashed border-[var(--pf-border)] p-8 text-center md:col-span-2">
            <p className="text-sm text-[var(--pf-text-muted)]">
              {showArchived
                ? 'Nenhum treino arquivado.'
                : 'Você ainda não criou nenhum modelo de treino. Comece criando o Treino A!'}
            </p>
          </div>
        )}
      </div>

      <ModalDialog
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingId ? 'Editar modelo de treino' : 'Novo modelo de treino'}
      >
        <form onSubmit={saveWorkout} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="wk-name" className="mb-1 block text-sm font-medium">
                Nome do treino *
              </label>
              <input
                id="wk-name"
                required
                placeholder="Ex.: Treino A — Peito e Tríceps"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5"
              />
            </div>
            <div>
              <span className="mb-1 block text-sm font-medium">Cor</span>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {workoutColors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Selecionar cor ${c}`}
                    aria-pressed={colorHex === c}
                    onClick={() => setColorHex(c)}
                    className={`h-8 w-8 rounded-full border-2 ${
                      colorHex === c ? 'border-[var(--pf-text)] scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="wk-desc" className="mb-1 block text-sm font-medium">
              Descrição / foco (opcional)
            </label>
            <input
              id="wk-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3.5 text-sm"
            />
          </div>

          <ExerciseCombobox
            exercises={exercisesData?.items ?? []}
            onSelect={addExerciseToDraft}
            onCreatedCustom={() => qc.invalidateQueries({ queryKey: ['exercises'] })}
            placeholder={
              replacingIdx !== null
                ? 'Selecione o exercício substituto...'
                : 'Buscar por nome, músculo ou equipamento...'
            }
          />

          {replacingIdx !== null && (
            <p className="text-xs font-medium text-[var(--pf-primary)]">
              Modo substituição ativo para o exercício #{replacingIdx + 1}. Escolha um item acima.
            </p>
          )}

          <div className="space-y-2.5">
            {items.map((item, idx) => (
              <div
                key={`${item.exerciseId}-${idx}`}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIdx !== null && dragIdx !== idx) moveItem(dragIdx, idx);
                  setDragIdx(null);
                }}
                className="rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface-alt)] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold">
                    <GripVertical className="h-4 w-4 cursor-grab text-[var(--pf-text-muted)]" aria-hidden="true" />
                    <span className="text-sm">
                      {idx + 1}. {item.exerciseName}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveItem(idx, idx - 1)}
                      aria-label="Mover para cima"
                      className="rounded-lg p-1.5 hover:bg-[var(--pf-surface)]"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(idx, idx + 1)}
                      aria-label="Mover para baixo"
                      className="rounded-lg p-1.5 hover:bg-[var(--pf-surface)]"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setReplacingIdx(idx)}
                      aria-label="Substituir exercício"
                      className="rounded-lg p-1.5 text-[var(--pf-primary)] hover:bg-[var(--pf-surface)]"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remover exercício"
                      className="rounded-lg p-1.5 text-[var(--pf-danger)] hover:bg-[var(--pf-surface)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div>
                    <label className="block text-[11px] text-[var(--pf-text-muted)]">Séries</label>
                    <input
                      type="number"
                      min={1}
                      value={item.targetSets ?? ''}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((it, i) =>
                            i === idx ? { ...it, targetSets: e.target.value ? Number(e.target.value) : null } : it,
                          ),
                        )
                      }
                      className="min-h-10 w-full rounded-lg border border-[var(--pf-border)] bg-[var(--pf-surface)] px-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--pf-text-muted)]">Reps / Alvo</label>
                    <input
                      value={item.targetReps ?? ''}
                      placeholder="Ex: 8-12"
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, targetReps: e.target.value || null } : it)),
                        )
                      }
                      className="min-h-10 w-full rounded-lg border border-[var(--pf-border)] bg-[var(--pf-surface)] px-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--pf-text-muted)]">Carga (kg)</label>
                    <input
                      type="number"
                      step="0.5"
                      value={item.targetLoadKg ?? ''}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((it, i) =>
                            i === idx
                              ? { ...it, targetLoadKg: e.target.value ? Number(e.target.value) : null }
                              : it,
                          ),
                        )
                      }
                      className="min-h-10 w-full rounded-lg border border-[var(--pf-border)] bg-[var(--pf-surface)] px-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--pf-text-muted)]">Descanso (s)</label>
                    <input
                      type="number"
                      step={5}
                      value={item.restSeconds}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((it, i) =>
                            i === idx ? { ...it, restSeconds: Number(e.target.value) || 0 } : it,
                          ),
                        )
                      }
                      className="min-h-10 w-full rounded-lg border border-[var(--pf-border)] bg-[var(--pf-surface)] px-2 text-sm"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="min-h-11 rounded-xl border border-[var(--pf-border)] px-4 text-sm"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-11 rounded-xl bg-[var(--pf-primary)] px-5 text-sm font-semibold text-white hover:bg-[var(--pf-primary-dark)]"
            >
              Salvar treino
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
