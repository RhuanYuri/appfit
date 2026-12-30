import { randomUUID } from 'node:crypto';
import {
  addOrReplaceSessionExerciseSchema,
  createRestRecordSchema,
  startSessionSchema,
  updateSessionExerciseSchema,
  updateSessionSchema,
  upsertSetsSchema,
} from '@pulsofit/shared';
import { and, asc, desc, eq, gte, inArray, lte, ne, sql } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { db } from '../../db/client.js';
import {
  exercises,
  personalGoals,
  restRecords,
  users,
  workoutSessionExercises,
  workoutSessions,
  workoutSets,
  workoutTemplateExercises,
  workoutTemplates,
} from '../../db/schema.js';
import { AppError, requireAuth } from '../../plugins/auth.js';
import {
  awardXpAndCheck,
  unlockAchievement,
  updateConsistentWeeks,
} from '../gamification/service.js';

async function getPreviousSetsForExercises(
  userId: string,
  exerciseIds: string[],
  excludeSessionId?: string,
) {
  const uniqueIds = [...new Set(exerciseIds.filter(Boolean))];
  const map: Record<
    string,
    Array<{ setNumber: number; reps: number | null; loadKg: number | null; durationSec: number | null; distanceM: number | null }>
  > = {};

  for (const exId of uniqueIds) {
    const prevExRows = await db
      .select({
        sessionExerciseId: workoutSessionExercises.id,
        startedAt: workoutSessions.startedAt,
      })
      .from(workoutSessionExercises)
      .innerJoin(workoutSessions, eq(workoutSessionExercises.sessionId, workoutSessions.id))
      .where(
        and(
          eq(workoutSessions.userId, userId),
          eq(workoutSessionExercises.exerciseId, exId),
          sql`${workoutSessions.status} IN ('completed', 'completed_partial')`,
          excludeSessionId ? ne(workoutSessions.id, excludeSessionId) : sql`true`,
        ),
      )
      .orderBy(desc(workoutSessions.startedAt))
      .limit(1);

    const latest = prevExRows[0];
    if (!latest) continue;

    const sets = await db
      .select()
      .from(workoutSets)
      .where(eq(workoutSets.sessionExerciseId, latest.sessionExerciseId))
      .orderBy(asc(workoutSets.setNumber));

    map[exId] = sets.map((s) => ({
      setNumber: s.setNumber,
      reps: s.reps,
      loadKg: s.loadKg !== null ? Number(s.loadKg) : null,
      durationSec: s.durationSec,
      distanceM: s.distanceM !== null ? Number(s.distanceM) : null,
    }));
  }

  return map;
}

async function loadFullSession(userId: string, sessionId: string) {
  const [session] = await db
    .select()
    .from(workoutSessions)
    .where(and(eq(workoutSessions.id, sessionId), eq(workoutSessions.userId, userId)));
  if (!session) return null;

  const sessionExercises = await db
    .select()
    .from(workoutSessionExercises)
    .where(eq(workoutSessionExercises.sessionId, session.id))
    .orderBy(asc(workoutSessionExercises.sortOrder));

  const seIds = sessionExercises.map((se) => se.id);
  const [sets, rests] =
    seIds.length > 0
      ? await Promise.all([
          db
            .select()
            .from(workoutSets)
            .where(inArray(workoutSets.sessionExerciseId, seIds))
            .orderBy(asc(workoutSets.setNumber)),
          db
            .select()
            .from(restRecords)
            .where(inArray(restRecords.sessionExerciseId, seIds))
            .orderBy(asc(restRecords.startedAt)),
        ])
      : [[], []];

  const exIds = sessionExercises
    .map((se) => se.exerciseId)
    .filter((id): id is string => Boolean(id));
  const previousSetsByExercise = await getPreviousSetsForExercises(userId, exIds, session.id);

  return {
    ...session,
    exercises: sessionExercises.map((se) => ({
      ...se,
      previousSets: se.exerciseId ? (previousSetsByExercise[se.exerciseId] ?? []) : [],
      sets: sets
        .filter((s) => s.sessionExerciseId === se.id)
        .map((s) => ({
          ...s,
          loadKg: s.loadKg !== null ? Number(s.loadKg) : null,
          distanceM: s.distanceM !== null ? Number(s.distanceM) : null,
        })),
      rests: rests.filter((r) => r.sessionExerciseId === se.id),
    })),
  };
}

export async function sessionsRoutes(app: FastifyInstance) {
  app.get(
    '/sessions',
    { preHandler: requireAuth, schema: { tags: ['Sessions'], summary: 'Histórico de sessões' } },
    async (request) => {
      const userId = request.authUser!.id;
      const q = request.query as {
        from?: string;
        to?: string;
        templateId?: string;
        gymId?: string;
        status?: string;
      };

      const conditions = [eq(workoutSessions.userId, userId)];
      if (q.from) conditions.push(gte(workoutSessions.startedAt, new Date(`${q.from}T00:00:00Z`)));
      if (q.to) conditions.push(lte(workoutSessions.startedAt, new Date(`${q.to}T23:59:59Z`)));
      if (q.templateId) conditions.push(eq(workoutSessions.templateId, q.templateId));
      if (q.gymId) conditions.push(eq(workoutSessions.gymId, q.gymId));
      if (q.status) conditions.push(eq(workoutSessions.status, q.status));

      const rows = await db
        .select()
        .from(workoutSessions)
        .where(and(...conditions))
        .orderBy(desc(workoutSessions.startedAt))
        .limit(100);

      return { items: rows };
    },
  );

  app.post(
    '/sessions',
    {
      preHandler: requireAuth,
      schema: { tags: ['Sessions'], summary: 'Iniciar nova sessão de treino' },
    },
    async (request, reply) => {
      const userId = request.authUser!.id;
      const body = startSessionSchema.parse(request.body);
      const sessionId = body.id ?? randomUUID();

      let templateName = body.nameSnapshot ?? 'Treino livre';
      let templateExercises: Array<{
        id?: string;
        exerciseId: string | null;
        exerciseNameSnapshot: string;
        trackingTypeSnapshot: string;
        sortOrder: number;
        targetDurationSec: number | null;
        restSeconds: number;
        notes: string | null;
        targetSets: number;
        targetReps: string | null;
        targetLoadKg: number | null;
      }> = [];

      if (body.templateId) {
        const [tpl] = await db
          .select()
          .from(workoutTemplates)
          .where(and(eq(workoutTemplates.id, body.templateId), eq(workoutTemplates.userId, userId)));
        if (!tpl) throw new AppError(404, 'Modelo de treino não encontrado.', 'NOT_FOUND');

        templateName = body.nameSnapshot ?? tpl.name;
        const tplItems = await db
          .select({
            exerciseId: workoutTemplateExercises.exerciseId,
            sortOrder: workoutTemplateExercises.sortOrder,
            targetSets: workoutTemplateExercises.targetSets,
            targetReps: workoutTemplateExercises.targetReps,
            targetLoadKg: workoutTemplateExercises.targetLoadKg,
            targetDurationSec: workoutTemplateExercises.targetDurationSec,
            restSeconds: workoutTemplateExercises.restSeconds,
            notes: workoutTemplateExercises.notes,
            name: exercises.name,
            trackingType: exercises.trackingType,
          })
          .from(workoutTemplateExercises)
          .innerJoin(exercises, eq(workoutTemplateExercises.exerciseId, exercises.id))
          .where(eq(workoutTemplateExercises.templateId, tpl.id))
          .orderBy(asc(workoutTemplateExercises.sortOrder));

        templateExercises = tplItems.map((item) => ({
          exerciseId: item.exerciseId,
          exerciseNameSnapshot: item.name,
          trackingTypeSnapshot: item.trackingType,
          sortOrder: item.sortOrder,
          targetDurationSec: item.targetDurationSec,
          restSeconds: item.restSeconds,
          notes: item.notes,
          targetSets: item.targetSets ?? 3,
          targetReps: item.targetReps,
          targetLoadKg: item.targetLoadKg !== null ? Number(item.targetLoadKg) : null,
        }));
      } else if (body.exercises && body.exercises.length > 0) {
        templateExercises = body.exercises.map((ex, idx) => ({
          id: ex.id,
          exerciseId: ex.exerciseId ?? null,
          exerciseNameSnapshot: ex.exerciseNameSnapshot,
          trackingTypeSnapshot: ex.trackingTypeSnapshot,
          sortOrder: ex.sortOrder ?? idx,
          targetDurationSec: ex.targetDurationSec ?? null,
          restSeconds: ex.restSeconds ?? 60,
          notes: ex.notes ?? null,
          targetSets: ex.targetSets ?? 3,
          targetReps: ex.targetReps ?? null,
          targetLoadKg: ex.targetLoadKg ?? null,
        }));
      }

      const prevMap = await getPreviousSetsForExercises(
        userId,
        templateExercises.map((e) => e.exerciseId).filter((x): x is string => Boolean(x)),
      );

      await db.transaction(async (tx) => {
        await tx.insert(workoutSessions).values({
          id: sessionId,
          userId,
          templateId: body.templateId ?? null,
          scheduleId: body.scheduleId ?? null,
          gymId: body.gymId ?? null,
          templateNameSnapshot: templateName,
          locationLabel: body.locationLabel ?? null,
          status: 'in_progress',
          isUnplanned: body.isUnplanned ?? !body.templateId,
          startedAt: body.startedAt ? new Date(body.startedAt) : new Date(),
        });

        for (const item of templateExercises) {
          const seId = item.id ?? randomUUID();
          await tx.insert(workoutSessionExercises).values({
            id: seId,
            sessionId,
            exerciseId: item.exerciseId,
            exerciseNameSnapshot: item.exerciseNameSnapshot,
            trackingTypeSnapshot: item.trackingTypeSnapshot,
            sortOrder: item.sortOrder,
            status: 'pending',
            targetDurationSec: item.targetDurationSec,
            restSeconds: item.restSeconds,
            notes: item.notes,
          });

          const prevSets = item.exerciseId ? (prevMap[item.exerciseId] ?? []) : [];
          const setCount = Math.max(1, item.targetSets || 3);
          const parsedReps = item.targetReps ? parseInt(item.targetReps, 10) || null : null;

          const initialSets = Array.from({ length: setCount }, (_, i) => {
            const setNum = i + 1;
            const prev = prevSets.find((p) => p.setNumber === setNum);
            return {
              id: randomUUID(),
              sessionExerciseId: seId,
              setNumber: setNum,
              reps: prev?.reps ?? parsedReps,
              loadKg:
                prev?.loadKg != null
                  ? String(prev.loadKg)
                  : item.targetLoadKg != null
                    ? String(item.targetLoadKg)
                    : null,
              durationSec: prev?.durationSec ?? item.targetDurationSec ?? null,
              distanceM: prev?.distanceM != null ? String(prev.distanceM) : null,
              isCompleted: false,
            };
          });

          await tx.insert(workoutSets).values(initialSets);
        }
      });

      const full = await loadFullSession(userId, sessionId);
      return reply.status(201).send({ session: full });
    },
  );

  app.get(
    '/sessions/:id',
    { preHandler: requireAuth, schema: { tags: ['Sessions'], summary: 'Detalhar sessão' } },
    async (request) => {
      const userId = request.authUser!.id;
      const { id } = request.params as { id: string };
      const full = await loadFullSession(userId, id);
      if (!full) throw new AppError(404, 'Sessão não encontrada.', 'NOT_FOUND');
      return { session: full };
    },
  );

  app.patch(
    '/sessions/:id',
    {
      preHandler: requireAuth,
      schema: { tags: ['Sessions'], summary: 'Atualizar/finalizar sessão de treino' },
    },
    async (request) => {
      const userId = request.authUser!.id;
      const { id } = request.params as { id: string };
      const body = updateSessionSchema.parse(request.body);

      const [existing] = await db
        .select()
        .from(workoutSessions)
        .where(and(eq(workoutSessions.id, id), eq(workoutSessions.userId, userId)));
      if (!existing) throw new AppError(404, 'Sessão não encontrada.', 'NOT_FOUND');

      const isFinalizing =
        (body.status === 'completed' || body.status === 'completed_partial') &&
        existing.status !== 'completed' &&
        existing.status !== 'completed_partial';

      const [updated] = await db
        .update(workoutSessions)
        .set({
          status: body.status ?? existing.status,
          gymId: body.gymId !== undefined ? body.gymId : existing.gymId,
          locationLabel:
            body.locationLabel !== undefined ? body.locationLabel : existing.locationLabel,
          pausedMs: body.pausedMs ?? existing.pausedMs,
          endedAt:
            body.endedAt !== undefined
              ? body.endedAt
                ? new Date(body.endedAt)
                : null
              : isFinalizing
                ? new Date()
                : existing.endedAt,
          notes: body.notes !== undefined ? body.notes : existing.notes,
          version: sql`${workoutSessions.version} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(workoutSessions.id, id))
        .returning();

      if (body.notes && body.notes.trim().length > 0) {
        await awardXpAndCheck({
          userId,
          actionCode: 'session_note_logged',
          referenceId: `note-${id}`,
        });
      }

      if (isFinalizing) {
        await awardXpAndCheck({
          userId,
          actionCode: body.status === 'completed_partial' ? 'session_partial' : 'session_completed',
          referenceId: `session-${id}`,
        });

        await unlockAchievement(userId, 'first_session');
        await updateConsistentWeeks(userId);

        // Check new exercises tried + exercise explorer (10 distinct exercises)
        const sessionExRows = await db
          .select({ exerciseId: workoutSessionExercises.exerciseId })
          .from(workoutSessionExercises)
          .where(eq(workoutSessionExercises.sessionId, id));

        for (const row of sessionExRows) {
          if (row.exerciseId) {
            await awardXpAndCheck({
              userId,
              actionCode: 'new_exercise_tried',
              referenceId: `ex-${row.exerciseId}`,
            });
          }
        }

        const distinctEx = await db.execute(sql`
          SELECT COUNT(DISTINCT wse.exercise_id)::int AS cnt
          FROM workout_session_exercises wse
          INNER JOIN workout_sessions ws ON ws.id = wse.session_id
          WHERE ws.user_id = ${userId} AND wse.exercise_id IS NOT NULL
        `);
        if (Number((distinctEx.rows[0] as { cnt?: number } | undefined)?.cnt ?? 0) >= 10) {
          await unlockAchievement(userId, 'exercise_explorer');
        }

        // Check comeback (>= 7 days since previous completed session)
        const prevCompleted = await db
          .select({ endedAt: workoutSessions.endedAt, startedAt: workoutSessions.startedAt })
          .from(workoutSessions)
          .where(
            and(
              eq(workoutSessions.userId, userId),
              ne(workoutSessions.id, id),
              sql`${workoutSessions.status} IN ('completed', 'completed_partial')`,
            ),
          )
          .orderBy(desc(workoutSessions.startedAt))
          .limit(1);

        const prevDate = prevCompleted[0]?.endedAt ?? prevCompleted[0]?.startedAt;
        if (prevDate && Date.now() - prevDate.getTime() >= 7 * 24 * 60 * 60 * 1000) {
          await awardXpAndCheck({
            userId,
            actionCode: 'comeback_session',
            referenceId: `comeback-${id}`,
          });
          await unlockAchievement(userId, 'comeback');
        }

        // Check first month active
        const [u] = await db.select({ createdAt: users.createdAt }).from(users).where(eq(users.id, userId));
        if (u && Date.now() - u.createdAt.getTime() >= 30 * 24 * 60 * 60 * 1000) {
          await unlockAchievement(userId, 'first_month');
        }

        // Increment active weekly_workouts personal goals
        await db
          .update(personalGoals)
          .set({
            currentValue: sql`${personalGoals.currentValue} + 1`,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(personalGoals.userId, userId),
              eq(personalGoals.goalType, 'weekly_workouts'),
              eq(personalGoals.status, 'active'),
            ),
          );
      }

      return { session: await loadFullSession(userId, updated!.id) };
    },
  );

  app.post(
    '/sessions/:id/exercises',
    {
      preHandler: requireAuth,
      schema: { tags: ['Sessions'], summary: 'Adicionar ou substituir exercício na sessão' },
    },
    async (request, reply) => {
      const userId = request.authUser!.id;
      const { id } = request.params as { id: string };
      const body = addOrReplaceSessionExerciseSchema.parse(request.body);

      const [session] = await db
        .select()
        .from(workoutSessions)
        .where(and(eq(workoutSessions.id, id), eq(workoutSessions.userId, userId)));
      if (!session) throw new AppError(404, 'Sessão não encontrada.', 'NOT_FOUND');

      if (body.replaceSessionExerciseId) {
        await db
          .update(workoutSessionExercises)
          .set({
            exerciseId: body.exerciseId ?? null,
            exerciseNameSnapshot: body.exerciseNameSnapshot,
            trackingTypeSnapshot: body.trackingTypeSnapshot,
            restSeconds: body.restSeconds,
            targetDurationSec: body.targetDurationSec ?? null,
            notes: body.notes ?? null,
          })
          .where(
            and(
              eq(workoutSessionExercises.id, body.replaceSessionExerciseId),
              eq(workoutSessionExercises.sessionId, id),
            ),
          );

        return { session: await loadFullSession(userId, id) };
      }

      const existingCount = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(workoutSessionExercises)
        .where(eq(workoutSessionExercises.sessionId, id));

      const seId = body.id ?? randomUUID();
      await db.transaction(async (tx) => {
        await tx.insert(workoutSessionExercises).values({
          id: seId,
          sessionId: id,
          exerciseId: body.exerciseId ?? null,
          exerciseNameSnapshot: body.exerciseNameSnapshot,
          trackingTypeSnapshot: body.trackingTypeSnapshot,
          sortOrder: body.sortOrder ?? existingCount[0]?.count ?? 0,
          status: 'pending',
          restSeconds: body.restSeconds,
          targetDurationSec: body.targetDurationSec ?? null,
          notes: body.notes ?? null,
        });

        await tx.insert(workoutSets).values({
          id: randomUUID(),
          sessionExerciseId: seId,
          setNumber: 1,
          isCompleted: false,
        });
      });

      return reply.status(201).send({ session: await loadFullSession(userId, id) });
    },
  );

  app.patch(
    '/sessions/:id/exercises/:sessionExerciseId',
    {
      preHandler: requireAuth,
      schema: { tags: ['Sessions'], summary: 'Atualizar exercício em execução e cronômetro' },
    },
    async (request) => {
      const userId = request.authUser!.id;
      const { id, sessionExerciseId } = request.params as {
        id: string;
        sessionExerciseId: string;
      };
      const body = updateSessionExerciseSchema.parse(request.body);

      const [session] = await db
        .select({ id: workoutSessions.id })
        .from(workoutSessions)
        .where(and(eq(workoutSessions.id, id), eq(workoutSessions.userId, userId)));
      if (!session) throw new AppError(404, 'Sessão não encontrada.', 'NOT_FOUND');

      const [updated] = await db
        .update(workoutSessionExercises)
        .set(body)
        .where(
          and(
            eq(workoutSessionExercises.id, sessionExerciseId),
            eq(workoutSessionExercises.sessionId, id),
          ),
        )
        .returning();
      if (!updated) throw new AppError(404, 'Exercício da sessão não encontrado.', 'NOT_FOUND');

      return { exercise: updated };
    },
  );

  app.put(
    '/sessions/:id/exercises/:sessionExerciseId/sets',
    {
      preHandler: requireAuth,
      schema: { tags: ['Sessions'], summary: 'Salvar séries do exercício na sessão' },
    },
    async (request) => {
      const userId = request.authUser!.id;
      const { id, sessionExerciseId } = request.params as {
        id: string;
        sessionExerciseId: string;
      };
      const body = upsertSetsSchema.parse(request.body);

      const [session] = await db
        .select({ id: workoutSessions.id })
        .from(workoutSessions)
        .where(and(eq(workoutSessions.id, id), eq(workoutSessions.userId, userId)));
      if (!session) throw new AppError(404, 'Sessão não encontrada.', 'NOT_FOUND');

      await db.transaction(async (tx) => {
        await tx.delete(workoutSets).where(eq(workoutSets.sessionExerciseId, sessionExerciseId));
        if (body.sets.length > 0) {
          await tx.insert(workoutSets).values(
            body.sets.map((s) => ({
              id: s.id ?? randomUUID(),
              sessionExerciseId,
              setNumber: s.setNumber,
              reps: s.reps ?? null,
              loadKg: s.loadKg != null ? String(s.loadKg) : null,
              durationSec: s.durationSec ?? null,
              distanceM: s.distanceM != null ? String(s.distanceM) : null,
              isCompleted: s.isCompleted,
              completedAt: s.completedAt
                ? new Date(s.completedAt)
                : s.isCompleted
                  ? new Date()
                  : null,
              notes: s.notes ?? null,
            })),
          );
        }
      });

      return { session: await loadFullSession(userId, id) };
    },
  );

  app.post(
    '/sessions/:id/exercises/:sessionExerciseId/rests',
    {
      preHandler: requireAuth,
      schema: { tags: ['Sessions'], summary: 'Registrar intervalo de descanso executado' },
    },
    async (request, reply) => {
      const userId = request.authUser!.id;
      const { id, sessionExerciseId } = request.params as {
        id: string;
        sessionExerciseId: string;
      };
      const body = createRestRecordSchema.parse(request.body);

      const [session] = await db
        .select({ id: workoutSessions.id })
        .from(workoutSessions)
        .where(and(eq(workoutSessions.id, id), eq(workoutSessions.userId, userId)));
      if (!session) throw new AppError(404, 'Sessão não encontrada.', 'NOT_FOUND');

      const [created] = await db
        .insert(restRecords)
        .values({
          id: body.id ?? randomUUID(),
          sessionExerciseId,
          setNumber: body.setNumber,
          plannedSeconds: body.plannedSeconds,
          actualSeconds: body.actualSeconds,
          wasSkipped: body.wasSkipped,
          startedAt: new Date(body.startedAt),
          endedAt: new Date(body.endedAt),
        })
        .returning();

      return reply.status(201).send({ rest: created });
    },
  );
}
