import { and, asc, desc, eq, gte, lte, sql } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { db } from '../../db/client.js';
import {
  exerciseMuscleGroups,
  muscleGroups,
  restRecords,
  workoutSessionExercises,
  workoutSessions,
  workoutSets,
} from '../../db/schema.js';
import { requireAuth } from '../../plugins/auth.js';

export async function reportsRoutes(app: FastifyInstance) {
  app.get(
    '/reports/overview',
    {
      preHandler: requireAuth,
      schema: { tags: ['Reports'], summary: 'Relatório de frequência, consistência e tempo' },
    },
    async (request) => {
      const userId = request.authUser!.id;
      const q = request.query as {
        from?: string;
        to?: string;
        templateId?: string;
        gymId?: string;
        exerciseId?: string;
      };

      const conditions = [
        eq(workoutSessions.userId, userId),
        sql`${workoutSessions.status} IN ('completed', 'completed_partial')`,
      ];
      if (q.from) conditions.push(gte(workoutSessions.startedAt, new Date(`${q.from}T00:00:00Z`)));
      if (q.to) conditions.push(lte(workoutSessions.startedAt, new Date(`${q.to}T23:59:59Z`)));
      if (q.templateId) conditions.push(eq(workoutSessions.templateId, q.templateId));
      if (q.gymId) conditions.push(eq(workoutSessions.gymId, q.gymId));

      const sessionRows = await db
        .select()
        .from(workoutSessions)
        .where(and(...conditions))
        .orderBy(desc(workoutSessions.startedAt));

      const filteredSessions = q.exerciseId
        ? await (async () => {
            const matches = await db
              .select({ sessionId: workoutSessionExercises.sessionId })
              .from(workoutSessionExercises)
              .where(eq(workoutSessionExercises.exerciseId, q.exerciseId!));
            const allowed = new Set(matches.map((m) => m.sessionId));
            return sessionRows.filter((s) => allowed.has(s.id));
          })()
        : sessionRows;

      const sessionIds = filteredSessions.map((s) => s.id);

      // Duration metrics
      const durationHistory = filteredSessions.map((s) => {
        const end = s.endedAt ?? s.updatedAt;
        const durationMinutes = Math.max(
          0,
          Math.round((end.getTime() - s.startedAt.getTime() - s.pausedMs) / 60000),
        );
        return {
          sessionId: s.id,
          name: s.templateNameSnapshot,
          date: s.startedAt.toISOString().slice(0, 10),
          durationMinutes,
          status: s.status,
        };
      });

      const avgSessionDurationMin =
        durationHistory.length > 0
          ? Math.round(
              durationHistory.reduce((acc, cur) => acc + cur.durationMinutes, 0) /
                durationHistory.length,
            )
          : 0;

      // Weekly & monthly distribution
      const byWeekMap = new Map<string, number>();
      const byMonthMap = new Map<string, number>();
      for (const s of filteredSessions) {
        const d = s.startedAt;
        const monthKey = d.toISOString().slice(0, 7);
        byMonthMap.set(monthKey, (byMonthMap.get(monthKey) ?? 0) + 1);

        const day = d.getUTCDay();
        const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - ((day + 6) % 7)));
        const weekKey = monday.toISOString().slice(0, 10);
        byWeekMap.set(weekKey, (byWeekMap.get(weekKey) ?? 0) + 1);
      }

      // Muscle distribution & rest averages
      let avgRestSeconds = 0;
      const muscleDistribution: Array<{ muscle: string; count: number }> = [];
      const exerciseDurations: Array<{ exerciseName: string; totalSeconds: number }> = [];

      if (sessionIds.length > 0) {
        const restRows = await db
          .select({ actualSeconds: restRecords.actualSeconds })
          .from(restRecords)
          .innerJoin(
            workoutSessionExercises,
            eq(restRecords.sessionExerciseId, workoutSessionExercises.id),
          )
          .where(sql`${workoutSessionExercises.sessionId} = ANY(${sql.raw(`ARRAY[${sessionIds.map((id) => `'${id}'::uuid`).join(',')}]`)})`);

        if (restRows.length > 0) {
          avgRestSeconds = Math.round(
            restRows.reduce((acc, r) => acc + r.actualSeconds, 0) / restRows.length,
          );
        }

        const seRows = await db
          .select({
            exerciseId: workoutSessionExercises.exerciseId,
            exerciseName: workoutSessionExercises.exerciseNameSnapshot,
            elapsedDurationSec: workoutSessionExercises.elapsedDurationSec,
          })
          .from(workoutSessionExercises)
          .where(sql`${workoutSessionExercises.sessionId} = ANY(${sql.raw(`ARRAY[${sessionIds.map((id) => `'${id}'::uuid`).join(',')}]`)})`);

        const exDurMap = new Map<string, number>();
        for (const se of seRows) {
          if (se.elapsedDurationSec > 0) {
            exDurMap.set(
              se.exerciseName,
              (exDurMap.get(se.exerciseName) ?? 0) + se.elapsedDurationSec,
            );
          }
        }
        for (const [exerciseName, totalSeconds] of exDurMap.entries()) {
          exerciseDurations.push({ exerciseName, totalSeconds });
        }

        const exIds = [...new Set(seRows.map((r) => r.exerciseId).filter(Boolean))] as string[];
        if (exIds.length > 0) {
          const mgRows = await db
            .select({
              exerciseId: exerciseMuscleGroups.exerciseId,
              muscleName: muscleGroups.name,
            })
            .from(exerciseMuscleGroups)
            .innerJoin(muscleGroups, eq(exerciseMuscleGroups.muscleGroupId, muscleGroups.id))
            .where(
              and(
                eq(exerciseMuscleGroups.role, 'primary'),
                sql`${exerciseMuscleGroups.exerciseId} = ANY(${sql.raw(`ARRAY[${exIds.map((id) => `'${id}'::uuid`).join(',')}]`)})`,
              ),
            );

          const exToMuscles = new Map<string, string[]>();
          for (const row of mgRows) {
            const arr = exToMuscles.get(row.exerciseId) ?? [];
            arr.push(row.muscleName);
            exToMuscles.set(row.exerciseId, arr);
          }

          const mgCount = new Map<string, number>();
          for (const se of seRows) {
            if (!se.exerciseId) continue;
            for (const m of exToMuscles.get(se.exerciseId) ?? []) {
              mgCount.set(m, (mgCount.get(m) ?? 0) + 1);
            }
          }
          for (const [muscle, count] of mgCount.entries()) {
            muscleDistribution.push({ muscle, count });
          }
          muscleDistribution.sort((a, b) => b.count - a.count);
        }
      }

      return {
        totalSessions: filteredSessions.length,
        avgSessionDurationMin,
        avgRestSeconds,
        weeklyDistribution: [...byWeekMap.entries()]
          .map(([week, count]) => ({ week, count }))
          .sort((a, b) => a.week.localeCompare(b.week)),
        monthlyDistribution: [...byMonthMap.entries()]
          .map(([month, count]) => ({ month, count }))
          .sort((a, b) => a.month.localeCompare(b.month)),
        muscleDistribution,
        durationHistory,
        exerciseDurations: exerciseDurations.sort((a, b) => b.totalSeconds - a.totalSeconds),
      };
    },
  );

  app.get(
    '/reports/exercise-progression',
    {
      preHandler: requireAuth,
      schema: { tags: ['Reports'], summary: 'Evolução histórica de carga e séries por exercício' },
    },
    async (request) => {
      const userId = request.authUser!.id;
      const q = request.query as {
        exerciseId?: string;
        from?: string;
        to?: string;
        gymId?: string;
      };

      if (!q.exerciseId) {
        return { points: [], personalRecord: null };
      }

      const conditions = [
        eq(workoutSessions.userId, userId),
        eq(workoutSessionExercises.exerciseId, q.exerciseId),
        sql`${workoutSessions.status} IN ('completed', 'completed_partial')`,
      ];
      if (q.from) conditions.push(gte(workoutSessions.startedAt, new Date(`${q.from}T00:00:00Z`)));
      if (q.to) conditions.push(lte(workoutSessions.startedAt, new Date(`${q.to}T23:59:59Z`)));
      if (q.gymId) conditions.push(eq(workoutSessions.gymId, q.gymId));

      const rows = await db
        .select({
          sessionId: workoutSessions.id,
          startedAt: workoutSessions.startedAt,
          sessionExerciseId: workoutSessionExercises.id,
          exerciseName: workoutSessionExercises.exerciseNameSnapshot,
        })
        .from(workoutSessionExercises)
        .innerJoin(workoutSessions, eq(workoutSessionExercises.sessionId, workoutSessions.id))
        .where(and(...conditions))
        .orderBy(asc(workoutSessions.startedAt));

      const points = [];
      let bestLoadKg: number | null = null;
      let bestLoadDate: string | null = null;

      for (const row of rows) {
        const sets = await db
          .select()
          .from(workoutSets)
          .where(
            and(
              eq(workoutSets.sessionExerciseId, row.sessionExerciseId),
              eq(workoutSets.isCompleted, true),
            ),
          )
          .orderBy(asc(workoutSets.setNumber));

        if (sets.length === 0) continue;

        const loads = sets
          .map((s) => (s.loadKg !== null ? Number(s.loadKg) : null))
          .filter((n): n is number => n !== null);
        const maxLoadKg = loads.length > 0 ? Math.max(...loads) : null;
        const totalVolumeKg = sets.reduce((acc, s) => {
          const l = s.loadKg !== null ? Number(s.loadKg) : 0;
          const r = s.reps ?? 0;
          return acc + l * r;
        }, 0);

        const date = row.startedAt.toISOString().slice(0, 10);
        if (maxLoadKg !== null && (bestLoadKg === null || maxLoadKg > bestLoadKg)) {
          bestLoadKg = maxLoadKg;
          bestLoadDate = date;
        }

        points.push({
          sessionId: row.sessionId,
          date,
          maxLoadKg,
          totalVolumeKg: Math.round(totalVolumeKg * 10) / 10,
          completedSets: sets.length,
          sets: sets.map((s) => ({
            setNumber: s.setNumber,
            reps: s.reps,
            loadKg: s.loadKg !== null ? Number(s.loadKg) : null,
            durationSec: s.durationSec,
          })),
        });
      }

      return {
        points,
        personalRecord: bestLoadKg !== null ? { maxLoadKg: bestLoadKg, date: bestLoadDate } : null,
      };
    },
  );
}
