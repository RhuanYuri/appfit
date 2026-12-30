import { randomUUID } from 'node:crypto';
import {
  type CalendarVisualStatus,
  createScheduleSchema,
  expandScheduleOccurrences,
  updateScheduleSchema,
} from '@pulsofit/shared';
import { and, eq, gte, lte, sql } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { db } from '../../db/client.js';
import { workoutSchedules, workoutSessions, workoutTemplates } from '../../db/schema.js';
import { AppError, requireAuth } from '../../plugins/auth.js';
import {
  awardXpAndCheck,
  unlockAchievement,
  updateConsistentWeeks,
} from '../gamification/service.js';

export async function calendarRoutes(app: FastifyInstance) {
  app.get(
    '/calendar',
    {
      preHandler: requireAuth,
      schema: { tags: ['Calendar'], summary: 'Consultar calendário de treinos e descansos' },
    },
    async (request) => {
      const userId = request.authUser!.id;
      const q = request.query as { from?: string; to?: string };
      const today = new Date();
      const defaultFrom = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1))
        .toISOString()
        .slice(0, 10);
      const defaultTo = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 0))
        .toISOString()
        .slice(0, 10);

      const from = q.from ?? defaultFrom;
      const to = q.to ?? defaultTo;

      const [schedules, templates, sessions] = await Promise.all([
        db.select().from(workoutSchedules).where(eq(workoutSchedules.userId, userId)),
        db.select().from(workoutTemplates).where(eq(workoutTemplates.userId, userId)),
        db
          .select()
          .from(workoutSessions)
          .where(
            and(
              eq(workoutSessions.userId, userId),
              gte(workoutSessions.startedAt, new Date(`${from}T00:00:00.000Z`)),
              lte(workoutSessions.startedAt, new Date(`${to}T23:59:59.999Z`)),
            ),
          ),
      ]);

      const tplMap = new Map(templates.map((t) => [t.id, t]));
      const occurrences = expandScheduleOccurrences(
        schedules.map((s) => ({
          id: s.id,
          templateId: s.templateId,
          scheduleType: s.scheduleType === 'rest' ? 'rest' : 'workout',
          scheduledDate: s.scheduledDate,
          recurrenceWeekdays: s.recurrenceWeekdays ?? [],
          recurrenceEndDate: s.recurrenceEndDate,
          notes: s.notes,
        })),
        from,
        to,
      );

      const items = occurrences.map((occ) => {
        const linkedSession = sessions.find(
          (sess) =>
            sess.scheduleId === occ.id &&
            sess.startedAt.toISOString().slice(0, 10) === occ.occurrenceDate,
        );
        const tpl = occ.templateId ? tplMap.get(occ.templateId) : undefined;

        let visualStatus: CalendarVisualStatus = occ.scheduleType === 'rest' ? 'rest' : 'planned';
        if (linkedSession) {
          if (linkedSession.status === 'completed') visualStatus = 'completed';
          else if (linkedSession.status === 'completed_partial') visualStatus = 'partial';
          else if (linkedSession.status === 'in_progress' || linkedSession.status === 'paused') {
            visualStatus = 'in_progress';
          }
        }

        return {
          scheduleId: occ.id,
          date: occ.occurrenceDate,
          scheduleType: occ.scheduleType,
          templateId: occ.templateId,
          templateName: tpl?.name ?? (occ.scheduleType === 'rest' ? 'Dia de descanso' : 'Treino'),
          colorHex: tpl?.colorHex ?? (occ.scheduleType === 'rest' ? '#0D9488' : '#7C3AED'),
          notes: occ.notes,
          recurrenceWeekdays: occ.recurrenceWeekdays,
          visualStatus,
          sessionId: linkedSession?.id ?? null,
        };
      });

      // Include unplanned or standalone sessions not already matched by scheduleId+date
      const matchedSessionIds = new Set(items.map((i) => i.sessionId).filter(Boolean));
      const standaloneSessions = sessions
        .filter((s) => !matchedSessionIds.has(s.id))
        .map((s) => {
          let visualStatus: CalendarVisualStatus = 'in_progress';
          if (s.status === 'completed') visualStatus = 'completed';
          else if (s.status === 'completed_partial') visualStatus = 'partial';
          return {
            scheduleId: null,
            date: s.startedAt.toISOString().slice(0, 10),
            scheduleType: 'workout' as const,
            templateId: s.templateId,
            templateName: s.templateNameSnapshot,
            colorHex: (s.templateId ? tplMap.get(s.templateId)?.colorHex : undefined) ?? '#7C3AED',
            notes: s.notes,
            recurrenceWeekdays: [],
            visualStatus,
            sessionId: s.id,
            isUnplanned: s.isUnplanned,
          };
        });

      return { from, to, items: [...items, ...standaloneSessions] };
    },
  );

  app.post(
    '/calendar/schedules',
    {
      preHandler: requireAuth,
      schema: { tags: ['Calendar'], summary: 'Agendar treino ou dia de descanso' },
    },
    async (request, reply) => {
      const userId = request.authUser!.id;
      const body = createScheduleSchema.parse(request.body);

      if (body.scheduleType === 'workout' && body.templateId) {
        const [tpl] = await db
          .select({ id: workoutTemplates.id })
          .from(workoutTemplates)
          .where(and(eq(workoutTemplates.id, body.templateId), eq(workoutTemplates.userId, userId)));
        if (!tpl) throw new AppError(404, 'Treino não encontrado.', 'NOT_FOUND');
      }

      const id = body.id ?? randomUUID();
      const [created] = await db
        .insert(workoutSchedules)
        .values({
          id,
          userId,
          templateId: body.scheduleType === 'rest' ? null : (body.templateId ?? null),
          scheduleType: body.scheduleType,
          scheduledDate: body.scheduledDate,
          recurrenceWeekdays: body.recurrenceWeekdays,
          recurrenceEndDate: body.recurrenceEndDate ?? null,
          notes: body.notes ?? null,
        })
        .returning();

      const weekKey = body.scheduledDate.slice(0, 7);
      const countRows = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(workoutSchedules)
        .where(eq(workoutSchedules.userId, userId));

      if ((countRows[0]?.count ?? 0) >= 2) {
        await awardXpAndCheck({
          userId,
          actionCode: 'weekly_schedule_organized',
          referenceId: `week-${weekKey}`,
        });
        await unlockAchievement(userId, 'weekly_planner');
      }

      if (body.scheduleType === 'rest') {
        await awardXpAndCheck({
          userId,
          actionCode: 'rest_day_respected',
          referenceId: `rest-${body.scheduledDate}`,
        });
        await updateConsistentWeeks(userId);
        const restCount = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(workoutSchedules)
          .where(and(eq(workoutSchedules.userId, userId), eq(workoutSchedules.scheduleType, 'rest')));
        if ((restCount[0]?.count ?? 0) >= 3) {
          await unlockAchievement(userId, 'rest_guardian');
        }
      }

      return reply.status(201).send({ schedule: created });
    },
  );

  app.patch(
    '/calendar/schedules/:id',
    {
      preHandler: requireAuth,
      schema: { tags: ['Calendar'], summary: 'Reagendar ou editar planejamento' },
    },
    async (request) => {
      const userId = request.authUser!.id;
      const { id } = request.params as { id: string };
      const body = updateScheduleSchema.parse(request.body);

      const [existing] = await db
        .select()
        .from(workoutSchedules)
        .where(and(eq(workoutSchedules.id, id), eq(workoutSchedules.userId, userId)));
      if (!existing) throw new AppError(404, 'Agendamento não encontrado.', 'NOT_FOUND');

      const [updated] = await db
        .update(workoutSchedules)
        .set({
          templateId: body.templateId !== undefined ? body.templateId : existing.templateId,
          scheduleType: body.scheduleType ?? existing.scheduleType,
          scheduledDate: body.scheduledDate ?? existing.scheduledDate,
          recurrenceWeekdays: body.recurrenceWeekdays ?? existing.recurrenceWeekdays,
          recurrenceEndDate:
            body.recurrenceEndDate !== undefined
              ? body.recurrenceEndDate
              : existing.recurrenceEndDate,
          notes: body.notes !== undefined ? body.notes : existing.notes,
          updatedAt: new Date(),
        })
        .where(eq(workoutSchedules.id, id))
        .returning();

      return { schedule: updated };
    },
  );

  app.delete(
    '/calendar/schedules/:id',
    { preHandler: requireAuth, schema: { tags: ['Calendar'], summary: 'Remover agendamento' } },
    async (request) => {
      const userId = request.authUser!.id;
      const { id } = request.params as { id: string };
      const [deleted] = await db
        .delete(workoutSchedules)
        .where(and(eq(workoutSchedules.id, id), eq(workoutSchedules.userId, userId)))
        .returning({ id: workoutSchedules.id });
      if (!deleted) throw new AppError(404, 'Agendamento não encontrado.', 'NOT_FOUND');
      return { ok: true };
    },
  );
}
