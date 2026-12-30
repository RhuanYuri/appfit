import { randomUUID } from 'node:crypto';
import { createWorkoutTemplateSchema, updateWorkoutTemplateSchema } from '@pulsofit/shared';
import { and, asc, desc, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { db } from '../../db/client.js';
import {
  exercises,
  workoutTemplateExercises,
  workoutTemplates,
} from '../../db/schema.js';
import { AppError, requireAuth } from '../../plugins/auth.js';
import { awardXpAndCheck, unlockAchievement } from '../gamification/service.js';

async function hydrateTemplates(templateRows: Array<typeof workoutTemplates.$inferSelect>) {
  if (templateRows.length === 0) return [];
  const tplIds = templateRows.map((t) => t.id);

  const items = await db
    .select({
      id: workoutTemplateExercises.id,
      templateId: workoutTemplateExercises.templateId,
      exerciseId: workoutTemplateExercises.exerciseId,
      sortOrder: workoutTemplateExercises.sortOrder,
      targetSets: workoutTemplateExercises.targetSets,
      targetReps: workoutTemplateExercises.targetReps,
      targetLoadKg: workoutTemplateExercises.targetLoadKg,
      targetDurationSec: workoutTemplateExercises.targetDurationSec,
      targetDistanceM: workoutTemplateExercises.targetDistanceM,
      restSeconds: workoutTemplateExercises.restSeconds,
      notes: workoutTemplateExercises.notes,
      exerciseName: exercises.name,
      exerciseCategory: exercises.category,
      exerciseEquipment: exercises.equipment,
      trackingType: exercises.trackingType,
    })
    .from(workoutTemplateExercises)
    .innerJoin(exercises, eq(workoutTemplateExercises.exerciseId, exercises.id))
    .where(inArray(workoutTemplateExercises.templateId, tplIds))
    .orderBy(asc(workoutTemplateExercises.sortOrder));

  const map = new Map<string, typeof items>();
  for (const item of items) {
    const arr = map.get(item.templateId) ?? [];
    arr.push(item);
    map.set(item.templateId, arr);
  }

  return templateRows.map((t) => ({
    ...t,
    exercises: (map.get(t.id) ?? []).map((ex) => ({
      ...ex,
      targetLoadKg: ex.targetLoadKg !== null ? Number(ex.targetLoadKg) : null,
      targetDistanceM: ex.targetDistanceM !== null ? Number(ex.targetDistanceM) : null,
    })),
  }));
}

export async function workoutsRoutes(app: FastifyInstance) {
  app.get(
    '/workouts',
    { preHandler: requireAuth, schema: { tags: ['Workouts'], summary: 'Listar modelos de treino' } },
    async (request) => {
      const userId = request.authUser!.id;
      const { archived } = request.query as { archived?: string };
      const showArchived = archived === 'true';

      const rows = await db
        .select()
        .from(workoutTemplates)
        .where(
          and(
            eq(workoutTemplates.userId, userId),
            showArchived
              ? isNotNull(workoutTemplates.archivedAt)
              : isNull(workoutTemplates.archivedAt),
          ),
        )
        .orderBy(desc(workoutTemplates.updatedAt));

      return { items: await hydrateTemplates(rows) };
    },
  );

  app.get(
    '/workouts/:id',
    { preHandler: requireAuth, schema: { tags: ['Workouts'], summary: 'Detalhar modelo de treino' } },
    async (request) => {
      const userId = request.authUser!.id;
      const { id } = request.params as { id: string };
      const [row] = await db
        .select()
        .from(workoutTemplates)
        .where(and(eq(workoutTemplates.id, id), eq(workoutTemplates.userId, userId)));
      if (!row) throw new AppError(404, 'Treino não encontrado.', 'NOT_FOUND');

      const [hydrated] = await hydrateTemplates([row]);
      return { workout: hydrated };
    },
  );

  app.post(
    '/workouts',
    { preHandler: requireAuth, schema: { tags: ['Workouts'], summary: 'Criar modelo de treino' } },
    async (request, reply) => {
      const userId = request.authUser!.id;
      const body = createWorkoutTemplateSchema.parse(request.body);
      const templateId = body.id ?? randomUUID();

      await db.transaction(async (tx) => {
        await tx.insert(workoutTemplates).values({
          id: templateId,
          userId,
          name: body.name,
          description: body.description ?? null,
          colorHex: body.colorHex,
          notes: body.notes ?? null,
        });

        if (body.exercises.length > 0) {
          await tx.insert(workoutTemplateExercises).values(
            body.exercises.map((ex, idx) => ({
              id: ex.id ?? randomUUID(),
              templateId,
              exerciseId: ex.exerciseId,
              sortOrder: ex.sortOrder ?? idx,
              targetSets: ex.targetSets ?? null,
              targetReps: ex.targetReps ?? null,
              targetLoadKg: ex.targetLoadKg != null ? String(ex.targetLoadKg) : null,
              targetDurationSec: ex.targetDurationSec ?? null,
              targetDistanceM: ex.targetDistanceM != null ? String(ex.targetDistanceM) : null,
              restSeconds: ex.restSeconds ?? 60,
              notes: ex.notes ?? null,
            })),
          );
        }
      });

      await awardXpAndCheck({
        userId,
        actionCode: 'first_workout_template',
        referenceId: 'first-template',
      });
      await unlockAchievement(userId, 'first_routine');

      const [created] = await db
        .select()
        .from(workoutTemplates)
        .where(eq(workoutTemplates.id, templateId));
      const [hydrated] = await hydrateTemplates(created ? [created] : []);
      return reply.status(201).send({ workout: hydrated });
    },
  );

  app.patch(
    '/workouts/:id',
    { preHandler: requireAuth, schema: { tags: ['Workouts'], summary: 'Atualizar modelo de treino' } },
    async (request) => {
      const userId = request.authUser!.id;
      const { id } = request.params as { id: string };
      const body = updateWorkoutTemplateSchema.parse(request.body);

      const [existing] = await db
        .select()
        .from(workoutTemplates)
        .where(and(eq(workoutTemplates.id, id), eq(workoutTemplates.userId, userId)));
      if (!existing) throw new AppError(404, 'Treino não encontrado.', 'NOT_FOUND');

      await db.transaction(async (tx) => {
        await tx
          .update(workoutTemplates)
          .set({
            name: body.name ?? existing.name,
            description: body.description !== undefined ? body.description : existing.description,
            colorHex: body.colorHex ?? existing.colorHex,
            notes: body.notes !== undefined ? body.notes : existing.notes,
            version: sql`${workoutTemplates.version} + 1`,
            updatedAt: new Date(),
          })
          .where(eq(workoutTemplates.id, id));

        if (body.exercises !== undefined) {
          await tx
            .delete(workoutTemplateExercises)
            .where(eq(workoutTemplateExercises.templateId, id));

          if (body.exercises.length > 0) {
            await tx.insert(workoutTemplateExercises).values(
              body.exercises.map((ex, idx) => ({
                id: ex.id ?? randomUUID(),
                templateId: id,
                exerciseId: ex.exerciseId,
                sortOrder: idx,
                targetSets: ex.targetSets ?? null,
                targetReps: ex.targetReps ?? null,
                targetLoadKg: ex.targetLoadKg != null ? String(ex.targetLoadKg) : null,
                targetDurationSec: ex.targetDurationSec ?? null,
                targetDistanceM: ex.targetDistanceM != null ? String(ex.targetDistanceM) : null,
                restSeconds: ex.restSeconds ?? 60,
                notes: ex.notes ?? null,
              })),
            );
          }
        }
      });

      const [updated] = await db
        .select()
        .from(workoutTemplates)
        .where(eq(workoutTemplates.id, id));
      const [hydrated] = await hydrateTemplates(updated ? [updated] : []);
      return { workout: hydrated };
    },
  );

  app.post(
    '/workouts/:id/duplicate',
    { preHandler: requireAuth, schema: { tags: ['Workouts'], summary: 'Duplicar modelo de treino' } },
    async (request, reply) => {
      const userId = request.authUser!.id;
      const { id } = request.params as { id: string };

      const [source] = await db
        .select()
        .from(workoutTemplates)
        .where(and(eq(workoutTemplates.id, id), eq(workoutTemplates.userId, userId)));
      if (!source) throw new AppError(404, 'Treino não encontrado.', 'NOT_FOUND');

      const sourceExercises = await db
        .select()
        .from(workoutTemplateExercises)
        .where(eq(workoutTemplateExercises.templateId, id))
        .orderBy(asc(workoutTemplateExercises.sortOrder));

      const copyId = randomUUID();
      await db.transaction(async (tx) => {
        await tx.insert(workoutTemplates).values({
          id: copyId,
          userId,
          name: `${source.name} (Cópia)`,
          description: source.description,
          colorHex: source.colorHex,
          notes: source.notes,
        });

        if (sourceExercises.length > 0) {
          await tx.insert(workoutTemplateExercises).values(
            sourceExercises.map((ex) => ({
              id: randomUUID(),
              templateId: copyId,
              exerciseId: ex.exerciseId,
              sortOrder: ex.sortOrder,
              targetSets: ex.targetSets,
              targetReps: ex.targetReps,
              targetLoadKg: ex.targetLoadKg,
              targetDurationSec: ex.targetDurationSec,
              targetDistanceM: ex.targetDistanceM,
              restSeconds: ex.restSeconds,
              notes: ex.notes,
            })),
          );
        }
      });

      const [copy] = await db
        .select()
        .from(workoutTemplates)
        .where(eq(workoutTemplates.id, copyId));
      const [hydrated] = await hydrateTemplates(copy ? [copy] : []);
      return reply.status(201).send({ workout: hydrated });
    },
  );

  app.post(
    '/workouts/:id/archive',
    { preHandler: requireAuth, schema: { tags: ['Workouts'], summary: 'Arquivar/desarquivar treino' } },
    async (request) => {
      const userId = request.authUser!.id;
      const { id } = request.params as { id: string };
      const body = (request.body ?? {}) as { archived?: boolean };

      const [existing] = await db
        .select()
        .from(workoutTemplates)
        .where(and(eq(workoutTemplates.id, id), eq(workoutTemplates.userId, userId)));
      if (!existing) throw new AppError(404, 'Treino não encontrado.', 'NOT_FOUND');

      const nextArchived = body.archived ?? existing.archivedAt === null;
      const [updated] = await db
        .update(workoutTemplates)
        .set({ archivedAt: nextArchived ? new Date() : null, updatedAt: new Date() })
        .where(eq(workoutTemplates.id, id))
        .returning();

      return { workout: updated };
    },
  );

  app.delete(
    '/workouts/:id',
    {
      preHandler: requireAuth,
      schema: { tags: ['Workouts'], summary: 'Excluir modelo (preserva sessões históricas)' },
    },
    async (request) => {
      const userId = request.authUser!.id;
      const { id } = request.params as { id: string };
      const [deleted] = await db
        .delete(workoutTemplates)
        .where(and(eq(workoutTemplates.id, id), eq(workoutTemplates.userId, userId)))
        .returning({ id: workoutTemplates.id });
      if (!deleted) throw new AppError(404, 'Treino não encontrado.', 'NOT_FOUND');
      return { ok: true };
    },
  );
}
