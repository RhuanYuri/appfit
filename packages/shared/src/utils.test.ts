import { describe, expect, it } from 'vitest';
import {
  calculateLevelFromXp,
  computeTimerSnapshot,
  expandScheduleOccurrences,
  formatDurationMs,
  haversineDistanceKm,
  kgToLb,
  lbToKg,
} from './utils.js';

describe('@pulsofit/shared domain utilities', () => {
  it('computes ethical XP levels accurately', () => {
    expect(calculateLevelFromXp(0).level).toBe(1);
    const lv3 = calculateLevelFromXp(300);
    expect(lv3.level).toBe(3);
    expect(lv3.title).toBe('Rotina Estruturada');
    expect(lv3.nextLevelXp).toBe(500);
  });

  it('keeps auto_stop timer accurate across background timestamps', () => {
    const start = 1_000_000;
    const snapMid = computeTimerSnapshot(
      {
        mode: 'auto_stop',
        targetMs: 30_000,
        running: true,
        startedAtMs: start,
        accumulatedMs: 0,
        alertTriggered: false,
      },
      start + 12_500,
    );
    expect(snapMid.elapsedMs).toBe(12_500);
    expect(snapMid.shouldAutoPause).toBe(false);

    const snapDone = computeTimerSnapshot(
      {
        mode: 'auto_stop',
        targetMs: 30_000,
        running: true,
        startedAtMs: start,
        accumulatedMs: 0,
        alertTriggered: false,
      },
      start + 45_000,
    );
    expect(snapDone.elapsedMs).toBe(30_000);
    expect(snapDone.shouldAutoPause).toBe(true);
    expect(snapDone.shouldAlert).toBe(true);
  });

  it('keeps continuous timer running past target while flagging alert', () => {
    const start = 2_000_000;
    const snap = computeTimerSnapshot(
      {
        mode: 'continuous',
        targetMs: 30_000,
        running: true,
        startedAtMs: start,
        accumulatedMs: 0,
        alertTriggered: false,
      },
      start + 45_000,
    );
    expect(snap.elapsedMs).toBe(45_000);
    expect(snap.shouldAlert).toBe(true);
    expect(snap.shouldAutoPause).toBe(false);
  });

  it('computes countdown rest timer accurately', () => {
    const start = 5_000_000;
    const snap = computeTimerSnapshot(
      {
        mode: 'countdown',
        targetMs: 60_000,
        running: true,
        startedAtMs: start,
        accumulatedMs: 15_000,
        alertTriggered: false,
      },
      start + 20_000,
    );
    expect(snap.remainingMs).toBe(25_000);
    expect(formatDurationMs(snap.remainingMs)).toBe('00:25');
  });

  it('expands recurring weekday schedules within date range', () => {
    const occurrences = expandScheduleOccurrences(
      [
        {
          id: 'sch-1',
          templateId: 'tpl-1',
          scheduleType: 'workout',
          scheduledDate: '2026-12-01',
          recurrenceWeekdays: [1, 3, 5],
          recurrenceEndDate: '2026-12-10',
          notes: null,
        },
      ],
      '2026-12-01',
      '2026-12-07',
    );
    expect(occurrences.map((o) => o.occurrenceDate)).toEqual([
      '2026-12-02',
      '2026-12-04',
      '2026-12-07',
    ]);
  });

  it('converts weights and calculates São Luís gym distances', () => {
    expect(kgToLb(100)).toBe(220.5);
    expect(lbToKg(220.46)).toBeCloseTo(100, 1);
    const dist = haversineDistanceKm(-2.536325, -44.295226, -2.510625, -44.285499);
    expect(dist).toBeGreaterThan(2);
    expect(dist).toBeLessThan(4);
  });
});
