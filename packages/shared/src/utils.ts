import { LEVEL_DEFINITIONS } from './constants.js';

export function kgToLb(kg: number): number {
  return Math.round(kg * 2.20462262 * 10) / 10;
}

export function lbToKg(lb: number): number {
  return Math.round((lb / 2.20462262) * 100) / 100;
}

export function cmToIn(cm: number): number {
  return Math.round((cm / 2.54) * 10) / 10;
}

export function inToCm(inches: number): number {
  return Math.round(inches * 2.54 * 100) / 100;
}

export function formatWeight(kg: number, unit: 'kg' | 'lb'): string {
  const val = unit === 'lb' ? kgToLb(kg) : Math.round(kg * 10) / 10;
  return `${val} ${unit}`;
}

export function calculateLevelFromXp(totalXp: number) {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let current: (typeof LEVEL_DEFINITIONS)[number] = LEVEL_DEFINITIONS[0];
  for (const def of LEVEL_DEFINITIONS) {
    if (safeXp >= def.minXp) {
      current = def;
    }
  }
  const next = LEVEL_DEFINITIONS.find((d) => d.level === current.level + 1) ?? null;
  const xpIntoLevel = safeXp - current.minXp;
  const xpForNext = next ? next.minXp - current.minXp : 0;
  const progressPct = next ? Math.min(100, Math.round((xpIntoLevel / xpForNext) * 100)) : 100;

  return {
    level: current.level,
    title: current.title,
    color: current.color,
    totalXp: safeXp,
    nextLevelXp: next?.minXp ?? null,
    progressPct,
  };
}

export interface TimestampTimerState {
  mode: 'auto_stop' | 'continuous' | 'countdown';
  targetMs: number;
  running: boolean;
  startedAtMs: number | null;
  accumulatedMs: number;
  alertTriggered: boolean;
}

export function computeTimerSnapshot(state: TimestampTimerState, nowMs: number = Date.now()) {
  const activeSlice =
    state.running && state.startedAtMs !== null ? Math.max(0, nowMs - state.startedAtMs) : 0;
  const elapsedMs = state.accumulatedMs + activeSlice;

  if (state.mode === 'countdown') {
    const remainingMs = Math.max(0, state.targetMs - elapsedMs);
    const finished = state.targetMs > 0 && remainingMs === 0;
    return {
      elapsedMs: Math.min(elapsedMs, state.targetMs),
      remainingMs,
      finished,
      shouldAlert: finished && !state.alertTriggered,
      shouldAutoPause: finished && state.running,
    };
  }

  const reachedTarget = state.targetMs > 0 && elapsedMs >= state.targetMs;
  if (state.mode === 'auto_stop') {
    const clampedElapsedMs = state.targetMs > 0 ? Math.min(elapsedMs, state.targetMs) : elapsedMs;
    return {
      elapsedMs: clampedElapsedMs,
      remainingMs: Math.max(0, state.targetMs - clampedElapsedMs),
      finished: reachedTarget,
      shouldAlert: reachedTarget && !state.alertTriggered,
      shouldAutoPause: reachedTarget && state.running,
    };
  }

  return {
    elapsedMs,
    remainingMs: Math.max(0, state.targetMs - elapsedMs),
    finished: false,
    shouldAlert: reachedTarget && !state.alertTriggered,
    shouldAutoPause: false,
  };
}

export function formatDurationMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

export interface ScheduleRule {
  id: string;
  templateId: string | null;
  scheduleType: 'workout' | 'rest';
  scheduledDate: string;
  recurrenceWeekdays: number[];
  recurrenceEndDate: string | null;
  notes: string | null;
}

export function expandScheduleOccurrences(
  schedules: ScheduleRule[],
  fromDate: string,
  toDate: string,
): Array<ScheduleRule & { occurrenceDate: string }> {
  const results: Array<ScheduleRule & { occurrenceDate: string }> = [];
  const startCursor = new Date(`${fromDate}T00:00:00Z`);
  const endCursor = new Date(`${toDate}T00:00:00Z`);

  for (const s of schedules) {
    if (!s.recurrenceWeekdays || s.recurrenceWeekdays.length === 0) {
      if (s.scheduledDate >= fromDate && s.scheduledDate <= toDate) {
        results.push({ ...s, occurrenceDate: s.scheduledDate });
      }
      continue;
    }

    const ruleStart = new Date(`${s.scheduledDate}T00:00:00Z`);
    const effectiveStart = startCursor > ruleStart ? startCursor : ruleStart;
    const ruleEnd = s.recurrenceEndDate ? new Date(`${s.recurrenceEndDate}T00:00:00Z`) : endCursor;
    const effectiveEnd = endCursor < ruleEnd ? endCursor : ruleEnd;

    for (let d = new Date(effectiveStart); d <= effectiveEnd; d.setUTCDate(d.getUTCDate() + 1)) {
      const weekday = d.getUTCDay();
      if (s.recurrenceWeekdays.includes(weekday)) {
        const iso = d.toISOString().slice(0, 10);
        results.push({ ...s, occurrenceDate: iso });
      }
    }
  }

  return results.sort((a, b) => a.occurrenceDate.localeCompare(b.occurrenceDate));
}
