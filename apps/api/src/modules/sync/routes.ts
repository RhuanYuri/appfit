import { randomUUID } from 'node:crypto';
import { syncPushSchema } from '@pulsofit/shared';
import { and, eq, gt } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { db } from '../../db/client.js';
import {
  restRecords,
  syncOperations,
  workoutSessionExercises,
  workoutSessions,
  workoutSets,
  workoutTemplates,
} from '../../db/schema.js';
import { requireAuth } from '../../plugins/auth.js';
import { awardXpAndCheck, unlockAchievement } from '../gamification/service.js';

export async function syncRoutes(app: FastifyInstance) {
  app.post(
    '/sync/push',
    {
      preHandler: requireAuth,
      schema: { tags: ['Sync'], summary: 'Enviar lote de mutações offline de forma idempotente' },
    },
    async (request) => {
      const userId = request.authUser!.id;
      const body = syncPushSchema.parse(request.body);
      const results: Array<{ clientMutationId: string; status: 'applied' | 'duplicate' }> = [];

      for (const mut of body.mutations) {
        const [already] = await db
          .select({ id: syncOperations.id })
          .from(syncOperations)
          .where(
            and(
              eq(syncOperations.userId, userId),
              eq(syncOperations.clientMutationId, mut.clientMutationId),
            ),
          );

        if (already) {
          results.push({ clientMutationId: mut.clientMutationId, status: 'duplicate' });
          continue;
        }

        const p = mut.payload as Record<string, any>;
        const clientTs = new Date(mut.clientUpdatedAt);

        if (mut.entityType === 'workout_session_upsert' && typeof p.id === 'string') {
          const [existing] = await db
            .select()
            .from(workoutSessions)
            .where(and(eq(workoutSessions.id, p.id), eq(workoutSessions.userId, userId)));

          if (!existing) {
            await db.insert(workoutSessions).values({
              id: p.id,
              userId,
              templateId: p.templateId ?? null,
              scheduleId: p.scheduleId ?? null,
              gymId: p.gymId ?? null,
              templateNameSnapshot: p.templateNameSnapshot ?? 'Treino Offline',
              locationLabel: p.locationLabel ?? null,
              status: p.status ?? 'in_progress',
              isUnplanned: Boolean(p.isUnplanned),
              startedAt: p.startedAt ? new Date(p.startedAt) : clientTs,
              endedAt: p.endedAt ? new Date(p.endedAt) : null,
              pausedMs: Number(p.pausedMs ?? 0),
              notes: p.notes ?? null,
              clientUpdatedAt: clientTs,
            });

            if (Array.isArray(p.exercises)) {
              for (const ex of p.exercises) {
                const seId = ex.id ?? randomUUID();
                await db
                  .insert(workoutSessionExercises)
                  .values({
                    id: seId,
                    sessionId: p.id,
                    exerciseId: ex.exerciseId ?? null,
                    exerciseNameSnapshot: ex.exerciseNameSnapshot ?? 'Exercício',
                    trackingTypeSnapshot: ex.trackingTypeSnapshot ?? 'sets_reps_load',
                    sortOrder: Number(ex.sortOrder ?? 0),
                    status: ex.status ?? 'pending',
                    timerMode: ex.timerMode ?? 'auto_stop',
                    targetDurationSec: ex.targetDurationSec ?? null,
                    elapsedDurationSec: Number(ex.elapsedDurationSec ?? 0),
                    restSeconds: Number(ex.restSeconds ?? 60),
                    notes: ex.notes ?? null,
                  })
                  .onConflictDoNothing();

                if (Array.isArray(ex.sets)) {
                  for (const s of ex.sets) {
                    await db
                      .insert(workoutSets)
                      .values({
                        id: s.id ?? randomUUID(),
                        sessionExerciseId: seId,
                        setNumber: Number(s.setNumber ?? 1),
                        reps: s.reps ?? null,
                        loadKg: s.loadKg != null ? String(s.loadKg) : null,
                        durationSec: s.durationSec ?? null,
                        distanceM: s.distanceM != null ? String(s.distanceM) : null,
                        isCompleted: Boolean(s.isCompleted),
                        completedAt: s.completedAt ? new Date(s.completedAt) : null,
                        notes: s.notes ?? null,
                      })
                      .onConflictDoNothing();
                  }
                }
              }
            }
          } else if (clientTs >= existing.clientUpdatedAt) {
            await db
              .update(workoutSessions)
              .set({
                status: p.status ?? existing.status,
                endedAt: p.endedAt ? new Date(p.endedAt) : existing.endedAt,
                pausedMs: p.pausedMs != null ? Number(p.pausedMs) : existing.pausedMs,
                notes: p.notes !== undefined ? p.notes : existing.notes,
                clientUpdatedAt: clientTs,
                updatedAt: new Date(),
              })
              .where(eq(workoutSessions.id, p.id));
          }

          if (p.status === 'completed' || p.status === 'completed_partial') {
            await awardXpAndCheck({
              userId,
              actionCode: p.status === 'completed_partial' ? 'session_partial' : 'session_completed',
              referenceId: `session-${p.id}`,
            });
            await unlockAchievement(userId, 'first_session');
          }
        } else if (mut.entityType === 'workout_set_upsert' && typeof p.id === 'string' && typeof p.sessionExerciseId === 'string') {
          await db
            .insert(workoutSets)
            .values({
              id: p.id,
              sessionExerciseId: p.sessionExerciseId,
              setNumber: Number(p.setNumber ?? 1),
              reps: p.reps ?? null,
              loadKg: p.loadKg != null ? String(p.loadKg) : null,
              durationSec: p.durationSec ?? null,
              distanceM: p.distanceM != null ? String(p.distanceM) : null,
              isCompleted: Boolean(p.isCompleted),
              completedAt: p.completedAt ? new Date(p.completedAt) : null,
              notes: p.notes ?? null,
            })
            .onConflictDoUpdate({
              target: workoutSets.id,
              set: {
                reps: p.reps ?? null,
                loadKg: p.loadKg != null ? String(p.loadKg) : null,
                durationSec: p.durationSec ?? null,
                distanceM: p.distanceM != null ? String(p.distanceM) : null,
                isCompleted: Boolean(p.isCompleted),
                completedAt: p.completedAt ? new Date(p.completedAt) : null,
                notes: p.notes ?? null,
                updatedAt: new Date(),
              },
            });
        } else if (mut.entityType === 'rest_record_create' && typeof p.sessionExerciseId === 'string') {
          await db
            .insert(restRecords)
            .values({
              id: p.id ?? randomUUID(),
              sessionExerciseId: p.sessionExerciseId,
              setNumber: Number(p.setNumber ?? 1),
              plannedSeconds: Number(p.plannedSeconds ?? 60),
              actualSeconds: Number(p.actualSeconds ?? 0),
              wasSkipped: Boolean(p.wasSkipped),
              startedAt: new Date(p.startedAt ?? mut.clientUpdatedAt),
              endedAt: new Date(p.endedAt ?? mut.clientUpdatedAt),
            })
            .onConflictDoNothing();
        } else if (mut.entityType === 'workout_template_upsert' && typeof p.id === 'string') {
          await db
            .insert(workoutTemplates)
            .values({
              id: p.id,
              userId,
              name: p.name ?? 'Treino',
              description: p.description ?? null,
              colorHex: p.colorHex ?? '#7C3AED',
              notes: p.notes ?? null,
            })
            .onConflictDoUpdate({
              target: workoutTemplates.id,
              set: {
                name: p.name ?? 'Treino',
                description: p.description ?? null,
                colorHex: p.colorHex ?? '#7C3AED',
                notes: p.notes ?? null,
                updatedAt: new Date(),
              },
            });
        }

        await db.insert(syncOperations).values({
          userId,
          clientMutationId: mut.clientMutationId,
          entityType: mut.entityType,
        });

        results.push({ clientMutationId: mut.clientMutationId, status: 'applied' });
      }

      return { serverTime: new Date().toISOString(), results };
    },
  );

  app.get(
    '/sync/pull',
    {
      preHandler: requireAuth,
      schema: { tags: ['Sync'], summary: 'Baixar alterações desde último timestamp' },
    },
    async (request) => {
      const userId = request.authUser!.id;
      const { since } = request.query as { since?: string };
      const sinceDate = since ? new Date(since) : new Date(0);

      const [templates, sessions] = await Promise.all([
        db
          .select()
          .from(workoutTemplates)
          .where(and(eq(workoutTemplates.userId, userId), gt(workoutTemplates.updatedAt, sinceDate))),
        db
          .select()
          .from(workoutSessions)
          .where(and(eq(workoutSessions.userId, userId), gt(workoutSessions.updatedAt, sinceDate))),
      ]);

      return {
        serverTime: new Date().toISOString(),
        templates,
        sessions,
      };
    },
  );
}
