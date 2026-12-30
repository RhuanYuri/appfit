import {
  computeTimerSnapshot,
  formatDurationMs,
  type TimestampTimerState,
} from '@pulsofit/shared';
import { Minus, Pause, Play, Plus, RotateCcw, SkipForward, Timer } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { playTimerSound, sendBrowserNotification, triggerHaptic } from '../lib/feedback.js';

interface ExerciseStopwatchProps {
  storageKey: string;
  initialTargetSec?: number;
  initialMode?: 'auto_stop' | 'continuous';
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  notificationsEnabled: boolean;
  onElapsedSave?: (elapsedSec: number, mode: 'auto_stop' | 'continuous') => void;
}

export function ExerciseStopwatch({
  storageKey,
  initialTargetSec = 45,
  initialMode = 'auto_stop',
  soundEnabled,
  hapticsEnabled,
  notificationsEnabled,
  onElapsedSave,
}: ExerciseStopwatchProps) {
  const [state, setState] = useState<TimestampTimerState>(() => {
    try {
      const saved = localStorage.getItem(`pf-ex-timer-${storageKey}`);
      if (saved) return JSON.parse(saved) as TimestampTimerState;
    } catch {
      // Ignore
    }
    return {
      mode: initialMode,
      targetMs: initialTargetSec * 1000,
      running: false,
      startedAtMs: null,
      accumulatedMs: 0,
      alertTriggered: false,
    };
  });

  const [nowMs, setNowMs] = useState(() => Date.now());
  const snapshot = computeTimerSnapshot(state, nowMs);

  useEffect(() => {
    try {
      localStorage.setItem(`pf-ex-timer-${storageKey}`, JSON.stringify(state));
    } catch {
      // Ignore
    }
  }, [state, storageKey]);

  useEffect(() => {
    if (!state.running) return;
    const id = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      setState((prev) => {
        if (!prev.running) return prev;
        const snap = computeTimerSnapshot(prev, current);
        if (snap.shouldAlert || snap.shouldAutoPause) {
          if (snap.shouldAlert) {
            playTimerSound(soundEnabled, 'exercise');
            triggerHaptic(hapticsEnabled, [80, 40, 80]);
            sendBrowserNotification(
              notificationsEnabled,
              'Meta de tempo atingida!',
              prev.mode === 'auto_stop'
                ? 'Cronômetro pausado automaticamente.'
                : 'Cronômetro continua contando em modo contínuo.',
            );
          }
          if (snap.shouldAutoPause) {
            return {
              ...prev,
              running: false,
              startedAtMs: null,
              accumulatedMs: snap.elapsedMs,
              alertTriggered: true,
            };
          }
          return { ...prev, alertTriggered: true };
        }
        return prev;
      });
    }, 200);
    return () => window.clearInterval(id);
  }, [state.running, soundEnabled, hapticsEnabled, notificationsEnabled]);

  function toggleStartPause() {
    const now = Date.now();
    setNowMs(now);
    setState((prev) => {
      if (prev.running && prev.startedAtMs !== null) {
        const nextAcc = prev.accumulatedMs + (now - prev.startedAtMs);
        onElapsedSave?.(Math.floor(nextAcc / 1000), prev.mode === 'countdown' ? 'auto_stop' : prev.mode);
        return { ...prev, running: false, startedAtMs: null, accumulatedMs: nextAcc };
      }
      return { ...prev, running: true, startedAtMs: now };
    });
  }

  function reset() {
    setNowMs(Date.now());
    setState((prev) => ({
      ...prev,
      running: false,
      startedAtMs: null,
      accumulatedMs: 0,
      alertTriggered: false,
    }));
  }

  return (
    <div className="rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface-alt)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
          <Timer className="h-4 w-4 text-[var(--pf-primary)]" aria-hidden="true" />
          Cronômetro do exercício
        </span>
        <div className="flex rounded-full bg-[var(--pf-surface)] p-1 text-xs">
          <button
            type="button"
            onClick={() => setState((s) => ({ ...s, mode: 'auto_stop' }))}
            className={`rounded-full px-2.5 py-1 font-medium ${
              state.mode === 'auto_stop'
                ? 'bg-[var(--pf-primary)] text-white'
                : 'text-[var(--pf-text-muted)]'
            }`}
          >
            Parada automática
          </button>
          <button
            type="button"
            onClick={() => setState((s) => ({ ...s, mode: 'continuous' }))}
            className={`rounded-full px-2.5 py-1 font-medium ${
              state.mode === 'continuous'
                ? 'bg-[var(--pf-primary)] text-white'
                : 'text-[var(--pf-text-muted)]'
            }`}
          >
            Contínuo
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="tabular-nums text-3xl font-bold tracking-tight">
            {formatDurationMs(snapshot.elapsedMs)}
          </div>
          <div className="flex items-center gap-2 text-xs text-[var(--pf-text-muted)]">
            <label htmlFor={`target-sec-${storageKey}`}>Objetivo (seg):</label>
            <input
              id={`target-sec-${storageKey}`}
              type="number"
              min={5}
              max={3600}
              value={Math.round(state.targetMs / 1000)}
              onChange={(e) =>
                setState((s) => ({
                  ...s,
                  targetMs: Math.max(5, Number(e.target.value) || 0) * 1000,
                  alertTriggered: false,
                }))
              }
              className="w-18 rounded-lg border border-[var(--pf-border)] bg-[var(--pf-surface)] px-2 py-1 text-xs"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleStartPause}
            className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[var(--pf-primary)] px-4 font-semibold text-white hover:bg-[var(--pf-primary-dark)]"
          >
            {state.running ? (
              <>
                <Pause className="h-5 w-5" aria-hidden="true" /> Pausar
              </>
            ) : (
              <>
                <Play className="h-5 w-5" aria-hidden="true" /> Iniciar
              </>
            )}
          </button>
          <button
            type="button"
            onClick={reset}
            aria-label="Reiniciar cronômetro"
            className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)]"
          >
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

interface RestCountdownProps {
  restTriggerKey: number;
  plannedSeconds: number;
  autoStart: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  notificationsEnabled: boolean;
  onRestComplete: (actualSeconds: number, wasSkipped: boolean) => void;
}

export function RestCountdown({
  restTriggerKey,
  plannedSeconds,
  autoStart,
  soundEnabled,
  hapticsEnabled,
  notificationsEnabled,
  onRestComplete,
}: RestCountdownProps) {
  const [state, setState] = useState<TimestampTimerState>({
    mode: 'countdown',
    targetMs: plannedSeconds * 1000,
    running: false,
    startedAtMs: null,
    accumulatedMs: 0,
    alertTriggered: false,
  });
  const [nowMs, setNowMs] = useState(() => Date.now());
  const startWallRef = useRef<number | null>(null);

  useEffect(() => {
    if (restTriggerKey === 0) return;
    const now = Date.now();
    setNowMs(now);
    startWallRef.current = now;
    setState({
      mode: 'countdown',
      targetMs: plannedSeconds * 1000,
      running: autoStart,
      startedAtMs: autoStart ? now : null,
      accumulatedMs: 0,
      alertTriggered: false,
    });
  }, [restTriggerKey, plannedSeconds, autoStart]);

  useEffect(() => {
    if (!state.running) return;
    const id = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      setState((prev) => {
        if (!prev.running) return prev;
        const snap = computeTimerSnapshot(prev, current);
        if (snap.finished && !prev.alertTriggered) {
          playTimerSound(soundEnabled, 'rest');
          triggerHaptic(hapticsEnabled, [100, 50, 100]);
          sendBrowserNotification(
            notificationsEnabled,
            'Descanso concluído',
            'Você está pronto para a próxima série no seu ritmo.',
          );
          onRestComplete(Math.round(prev.targetMs / 1000), false);
          return {
            ...prev,
            running: false,
            startedAtMs: null,
            accumulatedMs: prev.targetMs,
            alertTriggered: true,
          };
        }
        return prev;
      });
    }, 200);
    return () => window.clearInterval(id);
  }, [state.running, soundEnabled, hapticsEnabled, notificationsEnabled, onRestComplete]);

  const snap = computeTimerSnapshot(state, nowMs);
  const progressPct =
    state.targetMs > 0 ? Math.round(((state.targetMs - snap.remainingMs) / state.targetMs) * 100) : 100;

  function adjustSeconds(deltaSec: number) {
    setState((prev) => ({
      ...prev,
      targetMs: Math.max(10_000, prev.targetMs + deltaSec * 1000),
      alertTriggered: false,
    }));
  }

  function togglePause() {
    const now = Date.now();
    setNowMs(now);
    setState((prev) => {
      if (prev.running && prev.startedAtMs !== null) {
        return {
          ...prev,
          running: false,
          startedAtMs: null,
          accumulatedMs: prev.accumulatedMs + (now - prev.startedAtMs),
        };
      }
      if (!startWallRef.current) startWallRef.current = now;
      return { ...prev, running: true, startedAtMs: now };
    });
  }

  function resetRest() {
    const now = Date.now();
    setNowMs(now);
    setState((prev) => ({
      ...prev,
      running: false,
      startedAtMs: null,
      accumulatedMs: 0,
      alertTriggered: false,
    }));
  }

  function skipRest() {
    const actualSec = Math.round(snap.elapsedMs / 1000);
    setState((prev) => ({
      ...prev,
      running: false,
      startedAtMs: null,
      accumulatedMs: prev.targetMs,
      alertTriggered: true,
    }));
    onRestComplete(actualSec, true);
  }

  return (
    <section
      aria-label="Temporizador de descanso"
      className="rounded-2xl border border-[var(--pf-primary)]/40 bg-[var(--pf-primary-light)]/50 p-4"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-[var(--pf-primary-dark)] dark:text-[#DDD6FE]">
            Descanso regenerativo entre séries
          </p>
          <p className="text-xs text-[var(--pf-text-muted)]">
            Respeitar o intervalo melhora a qualidade e a segurança da execução.
          </p>
        </div>
        <span className="tabular-nums text-3xl font-bold text-[var(--pf-primary-dark)] dark:text-white">
          {formatDurationMs(snap.remainingMs)}
        </span>
      </div>

      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--pf-surface)]">
        <div
          className="pf-motion h-full rounded-full bg-[var(--pf-primary)] transition-[width] duration-200"
          style={{ width: `${Math.min(100, Math.max(0, progressPct))}%` }}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => adjustSeconds(-15)}
          className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3 text-sm font-medium"
        >
          <Minus className="h-4 w-4" aria-hidden="true" /> 15s
        </button>
        <button
          type="button"
          onClick={() => adjustSeconds(15)}
          className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3 text-sm font-medium"
        >
          <Plus className="h-4 w-4" aria-hidden="true" /> 15s
        </button>
        <button
          type="button"
          onClick={togglePause}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[var(--pf-primary)] px-4 text-sm font-semibold text-white"
        >
          {state.running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          <span>{state.running ? 'Pausar' : 'Iniciar'}</span>
        </button>
        <button
          type="button"
          onClick={resetRest}
          aria-label="Reiniciar descanso"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={skipRest}
          className="ml-auto inline-flex min-h-11 items-center gap-1 rounded-xl border border-[var(--pf-border)] bg-[var(--pf-surface)] px-3 text-sm font-medium"
        >
          <SkipForward className="h-4 w-4" aria-hidden="true" /> Encerrar descanso
        </button>
      </div>
    </section>
  );
}
