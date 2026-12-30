import { formatWeight, kgToLb, lbToKg } from '@pulsofit/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Flag,
  Pause,
  Play,
  Plus,
  RefreshCw,
  SkipForward,
  Timer,
  Trash2,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ExerciseCombobox, type ExerciseItem } from '../components/ExerciseCombobox.js';
import { GymCombobox } from '../components/GymCombobox.js';
import { ModalDialog } from '../components/ModalDialog.js';
import { ExerciseStopwatch, RestCountdown } from '../components/WorkoutTimers.js';
import { useAuth } from '../context/AuthContext.js';
import { apiFetch } from '../lib/api.js';
import { triggerHaptic } from '../lib/feedback.js';
import { enqueueOutboxMutation, readOfflineCache, saveOfflineCache } from '../lib/offline.js';

export function SessionExecutionPage() {
  const { id } = useParams<{ id: string }>();
  const { me, isOnline, refreshSyncStatus } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const [session, setSession] = useState<any>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [restTriggerKey, setRestTriggerKey] = useState(0);
  const [subModalOpen, setSubModalOpen] = useState(false);
  const [replaceMode, setReplaceMode] = useState(false);
  const [sessionNotes, setSessionNotes] = useState('');
  const [gymSaveError, setGymSaveError] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [showRestPanel, setShowRestPanel] = useState(false);
  const [showExStopwatch, setShowExStopwatch] = useState(false);

  const weightUnit = me?.preferences.weightUnit ?? 'kg';
  const autoStartRest = me?.preferences.autoStartRestTimer ?? true;
  const soundEnabled = me?.preferences.soundEnabled ?? true;
  const hapticsEnabled = me?.preferences.hapticsEnabled ?? true;
  const notificationsEnabled = me?.preferences.notificationsEnabled ?? true;

  const { data } = useQuery({
    queryKey: ['session', id],
    queryFn: async () => {
      try {
        const res = await apiFetch<{ session: any }>(`/sessions/${id}`);
        await saveOfflineCache(`session-${id}`, res.session);
        return res.session;
      } catch {
        return readOfflineCache<any>(`session-${id}`);
      }
    },
    enabled: Boolean(id),
  });

  const { data: exercisesData } = useQuery({
    queryKey: ['exercises'],
    queryFn: () => apiFetch<{ items: ExerciseItem[] }>('/exercises'),
    enabled: isOnline,
  });

  const { data: gymsData } = useQuery({
    queryKey: ['gyms'],
    queryFn: () => apiFetch<{ items: any[] }>('/gyms'),
    enabled: isOnline,
  });

  useEffect(() => {
    if (data) {
      setSession(data);
      setSessionNotes(data.notes ?? '');
    }
  }, [data]);

  if (!session) {
    return (
      <div className="p-8 text-center text-sm text-[var(--pf-text-muted)]">
        Carregando sessão de treino...
      </div>
    );
  }

  const exercises = session.exercises ?? [];
  const currentEx = exercises[activeIdx];
  const nextExercises = exercises.slice(activeIdx + 1, activeIdx + 4);

  async function persistSets(sessionExerciseId: string, updatedSets: any[]) {
    // Save immediately in local cache for crash/offline safety
    const nextSession = {
      ...session,
      exercises: exercises.map((ex: any) =>
        ex.id === sessionExerciseId ? { ...ex, sets: updatedSets } : ex,
      ),
    };
    setSession(nextSession);
    await saveOfflineCache(`session-${session.id}`, nextSession);

    if (isOnline) {
      try {
        const res = await apiFetch<{ session: any }>(
          `/sessions/${session.id}/exercises/${sessionExerciseId}/sets`,
          {
            method: 'PUT',
            body: JSON.stringify({ sets: updatedSets }),
          },
        );
        setSession(res.session);
        return;
      } catch {
        // Fallback to outbox
      }
    }

    for (const s of updatedSets) {
      await enqueueOutboxMutation({
        clientMutationId: crypto.randomUUID(),
        entityType: 'workout_set_upsert',
        clientUpdatedAt: new Date().toISOString(),
        payload: { ...s, sessionExerciseId },
      });
    }
    await refreshSyncStatus();
  }

  async function toggleSetComplete(setIdx: number) {
    if (!currentEx) return;
    triggerHaptic(hapticsEnabled, 35);
    const nowIso = new Date().toISOString();
    const updatedSets = currentEx.sets.map((s: any, i: number) =>
      i === setIdx
        ? {
            ...s,
            isCompleted: !s.isCompleted,
            completedAt: !s.isCompleted ? nowIso : null,
          }
        : s,
    );
    const justCompleted = updatedSets[setIdx]?.isCompleted;
    await persistSets(currentEx.id, updatedSets);
    if (justCompleted && currentEx.restSeconds > 0) {
      setShowRestPanel(true);
      setRestTriggerKey((k) => k + 1);
    }
  }

  async function updateSetField(setIdx: number, field: 'reps' | 'loadKg', rawValue: string) {
    if (!currentEx) return;
    const numeric = rawValue === '' ? null : Number(rawValue);
    const convertedLoad =
      field === 'loadKg' && numeric !== null && weightUnit === 'lb' ? lbToKg(numeric) : numeric;

    const updatedSets = currentEx.sets.map((s: any, i: number) =>
      i === setIdx ? { ...s, [field]: convertedLoad } : s,
    );
    await persistSets(currentEx.id, updatedSets);
  }

  async function addSet() {
    if (!currentEx) return;
    const last = currentEx.sets[currentEx.sets.length - 1];
    const nextNum = currentEx.sets.length + 1;
    const updatedSets = [
      ...currentEx.sets,
      {
        id: crypto.randomUUID(),
        setNumber: nextNum,
        reps: last?.reps ?? 10,
        loadKg: last?.loadKg ?? null,
        durationSec: last?.durationSec ?? null,
        distanceM: last?.distanceM ?? null,
        isCompleted: false,
      },
    ];
    await persistSets(currentEx.id, updatedSets);
  }

  async function removeSet(setIdx: number) {
    if (!currentEx || currentEx.sets.length <= 1) return;
    const updatedSets = currentEx.sets
      .filter((_: any, i: number) => i !== setIdx)
      .map((s: any, idx: number) => ({ ...s, setNumber: idx + 1 }));
    await persistSets(currentEx.id, updatedSets);
  }

  async function skipExercise() {
    if (!currentEx) return;
    if (isOnline) {
      await apiFetch(`/sessions/${session.id}/exercises/${currentEx.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'skipped' }),
      });
    }
    if (activeIdx < exercises.length - 1) setActiveIdx((i) => i + 1);
  }

  async function handleAddOrReplaceExercise(ex: ExerciseItem) {
    const res = await apiFetch<{ session: any }>(`/sessions/${session.id}/exercises`, {
      method: 'POST',
      body: JSON.stringify({
        replaceSessionExerciseId: replaceMode && currentEx ? currentEx.id : undefined,
        exerciseId: ex.id,
        exerciseNameSnapshot: ex.name,
        trackingTypeSnapshot: ex.trackingType,
      }),
    });
    setSession(res.session);
    setSubModalOpen(false);
    setReplaceMode(false);
  }

  async function updateSessionStatus(
    status: 'paused' | 'in_progress' | 'completed' | 'completed_partial',
  ) {
    setStatusError(null);
    const nowIso = new Date().toISOString();
    const payload = {
      status,
      notes: sessionNotes || null,
      endedAt: status === 'completed' || status === 'completed_partial' ? nowIso : null,
    };

    if (isOnline) {
      try {
        const res = await apiFetch<{ session: any }>(`/sessions/${session.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setSession(res.session);
        qc.setQueryData(['session', id], res.session);
        await saveOfflineCache(`session-${session.id}`, res.session);
        await qc.invalidateQueries({ queryKey: ['sessions'] });
        await qc.invalidateQueries({ queryKey: ['gamification'] });
        if (status === 'completed' || status === 'completed_partial') {
          navigate('/history');
        }
        return;
      } catch (err) {
        setStatusError(
          err instanceof Error
            ? err.message
            : 'Não foi possível atualizar o status da sessão.',
        );
        return;
      }
    }

    await enqueueOutboxMutation({
      clientMutationId: crypto.randomUUID(),
      entityType: 'workout_session_upsert',
      clientUpdatedAt: nowIso,
      payload: { ...session, ...payload },
    });
    const optimistic = { ...session, ...payload };
    setSession(optimistic);
    await saveOfflineCache(`session-${session.id}`, optimistic);
    await refreshSyncStatus();
    if (status === 'completed' || status === 'completed_partial') {
      navigate('/history');
    }
  }

  async function recordRest(actualSeconds: number, wasSkipped: boolean) {
    if (!currentEx) return;
    const nowIso = new Date().toISOString();
    const payload = {
      id: crypto.randomUUID(),
      setNumber: currentEx.sets.filter((s: any) => s.isCompleted).length || 1,
      plannedSeconds: currentEx.restSeconds ?? 60,
      actualSeconds,
      wasSkipped,
      startedAt: new Date(Date.now() - actualSeconds * 1000).toISOString(),
      endedAt: nowIso,
    };

    if (isOnline) {
      try {
        await apiFetch(`/sessions/${session.id}/exercises/${currentEx.id}/rests`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        return;
      } catch {
        // Fallback offline
      }
    }
    await enqueueOutboxMutation({
      clientMutationId: crypto.randomUUID(),
      entityType: 'rest_record_create',
      clientUpdatedAt: nowIso,
      payload: { ...payload, sessionExerciseId: currentEx.id },
    });
    await refreshSyncStatus();
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 pb-16">
      {/* Sticky Top Execution Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-4">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            aria-label="Voltar ao início"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[var(--pf-border)]"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </Link>
          <div>
            <h1 className="text-lg font-bold leading-tight">{session.templateNameSnapshot}</h1>
            <p className="text-xs text-[var(--pf-text-muted)]">
              Exercício {exercises.length > 0 ? activeIdx + 1 : 0} de {exercises.length} ·{' '}
              {session.status === 'paused' ? 'Pausado' : 'Em execução'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              updateSessionStatus(session.status === 'paused' ? 'in_progress' : 'paused')
            }
            className="pf-btn-press inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[var(--pf-border)] px-3.5 text-sm font-medium"
          >
            {session.status === 'paused' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            <span>{session.status === 'paused' ? 'Retomar' : 'Pausar'}</span>
          </button>
        </div>
      </div>

      {/* Session status error banner */}
      {statusError && (
        <div role="alert" className="rounded-2xl border border-[var(--pf-danger)]/40 bg-red-500/10 px-4 py-3 text-sm font-medium text-[var(--pf-danger)]">
          {statusError}
        </div>
      )}

      {/* Location selector during execution (searchable + optimistic + cache synced) */}
      <div className="pf-card rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-4 py-3.5">
        <GymCombobox
          gyms={gymsData?.items ?? []}
          value={session.gymId ?? ''}
          label="Academia / local deste treino"
          onChange={async (gymId, gymObj) => {
            setGymSaveError(null);
            const nextGymId = gymId || null;
            const nextLocationLabel = gymObj?.name ?? null;
            const prevSession = session;
            const optimistic = { ...session, gymId: nextGymId, locationLabel: nextLocationLabel };
            setSession(optimistic);
            qc.setQueryData(['session', id], optimistic);
            await saveOfflineCache(`session-${session.id}`, optimistic);

            if (isOnline) {
              try {
                const res = await apiFetch<{ session: any }>(`/sessions/${session.id}`, {
                  method: 'PATCH',
                  body: JSON.stringify({ gymId: nextGymId, locationLabel: nextLocationLabel }),
                });
                setSession(res.session);
                qc.setQueryData(['session', id], res.session);
                await saveOfflineCache(`session-${session.id}`, res.session);
                await qc.invalidateQueries({ queryKey: ['sessions'] });
              } catch (err) {
                setSession(prevSession);
                qc.setQueryData(['session', id], prevSession);
                setGymSaveError(err instanceof Error ? err.message : 'Erro ao atualizar academia');
              }
            }
          }}
        />
        {gymSaveError && (
          <p role="alert" className="mt-2 text-xs font-medium text-[var(--pf-danger)]">
            {gymSaveError}
          </p>
        )}
      </div>

      {/* Rest Countdown Timer (shown when resting, compact pill when idle) */}
      {showRestPanel ? (
        <RestCountdown
          restTriggerKey={restTriggerKey}
          plannedSeconds={currentEx?.restSeconds ?? 60}
          autoStart={autoStartRest}
          soundEnabled={soundEnabled}
          hapticsEnabled={hapticsEnabled}
          notificationsEnabled={notificationsEnabled}
          onRestComplete={async (actualSec, wasSkipped) => {
            await recordRest(actualSec, wasSkipped);
            if (wasSkipped) setShowRestPanel(false);
          }}
        />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-4 py-2.5 text-sm">
          <span className="inline-flex items-center gap-2 text-[var(--pf-text-muted)]">
            <Timer className="h-4 w-4 text-[var(--pf-primary)]" aria-hidden="true" />
            <span>
              Descanso configurado:{' '}
              <strong className="tabular-nums text-[var(--pf-text)]">
                {currentEx?.restSeconds ?? 60}s
              </strong>
            </span>
          </span>
          <button
            type="button"
            onClick={() => {
              setShowRestPanel(true);
              setRestTriggerKey((k) => k + 1);
            }}
            className="pf-btn-press inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[var(--pf-primary-light)] px-3 text-xs font-semibold text-[var(--pf-primary-dark)] dark:text-white"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" /> Iniciar descanso
          </button>
        </div>
      )}

      {/* Current Exercise Card (Large one-handed friendly controls) */}
      {currentEx ? (
        <section className="space-y-4 rounded-3xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">{currentEx.exerciseNameSnapshot}</h2>
              {currentEx.previousSets?.length > 0 && (
                <p className="mt-1 text-xs text-[var(--pf-text-muted)]">
                  Última referência:{' '}
                  {currentEx.previousSets
                    .map((p: any) =>
                      `${p.reps ?? '-'}x ${p.loadKg != null ? formatWeight(p.loadKg, weightUnit) : '-'}`,
                    )
                    .join(' · ')}{' '}
                  (mantenha ou ajuste livremente)
                </p>
              )}
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setReplaceMode(true);
                  setSubModalOpen(true);
                }}
                className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-[var(--pf-border)] px-3 text-xs font-medium"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Substituir
              </button>
              <button
                type="button"
                onClick={skipExercise}
                className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-[var(--pf-border)] px-3 text-xs font-medium"
              >
                <SkipForward className="h-3.5 w-3.5" aria-hidden="true" /> Pular
              </button>
            </div>
          </div>

          {/* Exercise Stopwatch (auto-shown for time/distance exercises; toggleable for strength) */}
          {currentEx.trackingTypeSnapshot === 'time' ||
          currentEx.trackingTypeSnapshot === 'distance' ||
          showExStopwatch ? (
            <div className="space-y-2">
              {currentEx.trackingTypeSnapshot !== 'time' &&
                currentEx.trackingTypeSnapshot !== 'distance' && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setShowExStopwatch(false)}
                      className="text-xs font-medium text-[var(--pf-text-muted)] hover:underline"
                    >
                      Ocultar cronômetro do exercício
                    </button>
                  </div>
                )}
              <ExerciseStopwatch
                key={currentEx.id}
                storageKey={currentEx.id}
                initialTargetSec={currentEx.targetDurationSec ?? 45}
                initialMode={currentEx.timerMode ?? 'auto_stop'}
                soundEnabled={soundEnabled}
                hapticsEnabled={hapticsEnabled}
                notificationsEnabled={notificationsEnabled}
                onElapsedSave={async (elapsedSec, mode) => {
                  if (isOnline) {
                    await apiFetch(`/sessions/${session.id}/exercises/${currentEx.id}`, {
                      method: 'PATCH',
                      body: JSON.stringify({ elapsedDurationSec: elapsedSec, timerMode: mode }),
                    });
                  }
                }}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowExStopwatch(true)}
              className="pf-btn-press inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface-alt)] px-3.5 text-xs font-semibold text-[var(--pf-text-muted)] hover:border-[var(--pf-primary)] hover:text-[var(--pf-primary)]"
            >
              <Timer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Usar cronômetro do exercício</span>
            </button>
          )}

          {/* Large Set Rows for One-Handed Gym Use */}
          <div className="space-y-2.5">
            {currentEx.sets.map((s: any, idx: number) => {
              const displayLoad =
                s.loadKg != null
                  ? weightUnit === 'lb'
                    ? kgToLb(Number(s.loadKg))
                    : Number(s.loadKg)
                  : '';

              return (
                <div
                  key={s.id}
                  className={`flex items-center gap-2 rounded-2xl border p-3 transition-colors ${
                    s.isCompleted
                      ? 'border-[var(--pf-success)]/50 bg-emerald-500/10'
                      : 'border-[var(--pf-border)] bg-[var(--pf-surface-alt)]'
                  }`}
                >
                  <span className="w-8 text-center text-sm font-bold text-[var(--pf-text-muted)]">
                    #{s.setNumber}
                  </span>

                  <div className="flex-1">
                    <label className="block text-[11px] text-[var(--pf-text-muted)]">
                      Carga ({weightUnit})
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      inputMode="decimal"
                      value={displayLoad}
                      onChange={(e) => updateSetField(idx, 'loadKg', e.target.value)}
                      className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3 text-base font-semibold tabular-nums"
                    />
                  </div>

                  <div className="flex-1">
                    <label className="block text-[11px] text-[var(--pf-text-muted)]">Reps</label>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={s.reps ?? ''}
                      onChange={(e) => updateSetField(idx, 'reps', e.target.value)}
                      className="min-h-12 w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3 text-base font-semibold tabular-nums"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleSetComplete(idx)}
                    aria-pressed={s.isCompleted}
                    aria-label={s.isCompleted ? `Desmarcar série ${s.setNumber}` : `Concluir série ${s.setNumber}`}
                    className={`mt-4 inline-flex min-h-13 min-w-14 items-center justify-center rounded-2xl font-bold ${
                      s.isCompleted
                        ? 'bg-[var(--pf-success)] text-white'
                        : 'bg-[var(--pf-primary)] text-white'
                    }`}
                  >
                    <Check className="h-6 w-6" aria-hidden="true" />
                  </button>

                  {currentEx.sets.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSet(idx)}
                      aria-label={`Remover série ${s.setNumber}`}
                      className="mt-4 inline-flex min-h-11 min-w-10 items-center justify-center rounded-xl text-[var(--pf-text-muted)] hover:text-[var(--pf-danger)]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={addSet}
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-2xl border border-[var(--pf-border)] font-medium hover:bg-[var(--pf-surface-alt)]"
            >
              <Plus className="h-4.5 w-4.5" aria-hidden="true" /> Adicionar série
            </button>
            {activeIdx < exercises.length - 1 && (
              <button
                type="button"
                onClick={() => setActiveIdx((i) => i + 1)}
                className="inline-flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[var(--pf-primary-light)] font-semibold text-[var(--pf-primary-dark)] dark:text-white"
              >
                <span>Próximo exercício</span>
                <ChevronRight className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </section>
      ) : (
        <div className="rounded-2xl border border-dashed border-[var(--pf-border)] p-6 text-center">
          <p className="text-sm text-[var(--pf-text-muted)]">Sessão livre sem exercícios pré-carregados.</p>
          <button
            type="button"
            onClick={() => {
              setReplaceMode(false);
              setSubModalOpen(true);
            }}
            className="mt-3 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[var(--pf-primary)] px-5 font-semibold text-white"
          >
            <Plus className="h-4 w-4" /> Adicionar exercício
          </button>
        </div>
      )}

      {/* Next exercises & Quick switcher */}
      <section className="rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-semibold">Sequência da sessão</h3>
          <button
            type="button"
            onClick={() => {
              setReplaceMode(false);
              setSubModalOpen(true);
            }}
            className="text-xs font-semibold text-[var(--pf-primary)] hover:underline"
          >
            + Adicionar exercício
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {exercises.map((ex: any, i: number) => (
            <button
              key={ex.id}
              type="button"
              onClick={() => setActiveIdx(i)}
              className={`min-h-10 rounded-xl px-3 text-xs font-medium ${
                i === activeIdx
                  ? 'bg-[var(--pf-primary)] text-white'
                  : 'bg-[var(--pf-surface-alt)] text-[var(--pf-text-muted)]'
              }`}
            >
              {i + 1}. {ex.exerciseNameSnapshot}
            </button>
          ))}
        </div>
        {nextExercises.length > 0 && (
          <p className="mt-2 text-xs text-[var(--pf-text-muted)]">
            A seguir: {nextExercises.map((e: any) => e.exerciseNameSnapshot).join(' → ')}
          </p>
        )}
      </section>

      {/* Session notes & early completion */}
      <section className="space-y-3 rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-4">
        <label htmlFor="session-notes" className="block text-sm font-medium">
          Observações da sessão (como se sentiu hoje?)
        </label>
        <textarea
          id="session-notes"
          rows={2}
          value={sessionNotes}
          onChange={(e) => setSessionNotes(e.target.value)}
          placeholder="Ex.: Energia boa, mantive a carga no supino..."
          className="w-full rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] p-3 text-sm"
        />
        <div className="flex flex-wrap justify-between gap-2">
          <button
            type="button"
            onClick={() => updateSessionStatus('completed_partial')}
            className="min-h-12 rounded-xl border border-[var(--pf-border)] px-4 text-sm font-medium"
          >
            Encerrar parcialmente
          </button>
          <button
            type="button"
            onClick={() => updateSessionStatus('completed')}
            className="pf-btn-press inline-flex min-h-12 items-center gap-2 rounded-xl bg-[var(--pf-success)] px-6 text-sm font-semibold text-white hover:opacity-95"
          >
            <Flag className="h-4 w-4" aria-hidden="true" />
            <span>Concluir sessão</span>
          </button>
        </div>
      </section>

      <ModalDialog
        open={subModalOpen}
        onClose={() => setSubModalOpen(false)}
        title={replaceMode ? 'Substituir exercício' : 'Adicionar exercício à sessão'}
      >
        <ExerciseCombobox
          exercises={exercisesData?.items ?? []}
          onSelect={handleAddOrReplaceExercise}
          onCreatedCustom={() => qc.invalidateQueries({ queryKey: ['exercises'] })}
        />
      </ModalDialog>
    </div>
  );
}
