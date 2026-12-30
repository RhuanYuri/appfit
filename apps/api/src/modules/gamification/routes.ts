import { createGoalSchema, updateGoalSchema } from '@pulsofit/shared';
import { and, asc, desc, eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { db } from '../../db/client.js';
import {
  achievements,
  personalGoals,
  userAchievements,
  userPreferences,
} from '../../db/schema.js';
import { AppError, requireAuth } from '../../plugins/auth.js';
import { getUserLevelSummary } from './service.js';

export async function gamificationRoutes(app: FastifyInstance) {
  app.get(
    '/gamification/summary',
    {
      preHandler: requireAuth,
      schema: { tags: ['Gamification'], summary: 'Resumo de XP, nível, conquistas e metas' },
    },
    async (request) => {
      const userId = request.authUser!.id;
      const [[prefs], levelSummary, allAchievements, unlockedRows, goals] = await Promise.all([
        db.select().from(userPreferences).where(eq(userPreferences.userId, userId)),
        getUserLevelSummary(userId),
        db.select().from(achievements).orderBy(asc(achievements.category)),
        db.select().from(userAchievements).where(eq(userAchievements.userId, userId)),
        db
          .select()
          .from(personalGoals)
          .where(eq(personalGoals.userId, userId))
          .orderBy(desc(personalGoals.createdAt)),
      ]);

      const unlockedMap = new Map(unlockedRows.map((u) => [u.achievementId, u.unlockedAt]));

      return {
        mode: prefs?.gamificationMode ?? 'full',
        level: levelSummary,
        achievements: allAchievements.map((a) => ({
          ...a,
          unlocked: unlockedMap.has(a.id),
          unlockedAt: unlockedMap.get(a.id) ?? null,
        })),
        goals,
      };
    },
  );

  app.post(
    '/gamification/goals',
    { preHandler: requireAuth, schema: { tags: ['Gamification'], summary: 'Criar meta pessoal' } },
    async (request, reply) => {
      const userId = request.authUser!.id;
      const body = createGoalSchema.parse(request.body);

      const [goal] = await db
        .insert(personalGoals)
        .values({
          userId,
          title: body.title,
          goalType: body.goalType,
          targetValue: body.targetValue,
          unit: body.unit,
          period: body.period,
          status: 'active',
        })
        .returning();

      return reply.status(201).send({ goal });
    },
  );

  app.patch(
    '/gamification/goals/:id',
    {
      preHandler: requireAuth,
      schema: { tags: ['Gamification'], summary: 'Atualizar, pausar ou reativar meta pessoal' },
    },
    async (request) => {
      const userId = request.authUser!.id;
      const { id } = request.params as { id: string };
      const body = updateGoalSchema.parse(request.body);

      const [existing] = await db
        .select()
        .from(personalGoals)
        .where(and(eq(personalGoals.id, id), eq(personalGoals.userId, userId)));
      if (!existing) throw new AppError(404, 'Meta não encontrada.', 'NOT_FOUND');

      const [goal] = await db
        .update(personalGoals)
        .set({
          title: body.title ?? existing.title,
          targetValue: body.targetValue ?? existing.targetValue,
          currentValue: body.currentValue ?? existing.currentValue,
          status: body.status ?? existing.status,
          updatedAt: new Date(),
        })
        .where(eq(personalGoals.id, id))
        .returning();

      return { goal };
    },
  );

  app.delete(
    '/gamification/goals/:id',
    { preHandler: requireAuth, schema: { tags: ['Gamification'], summary: 'Remover meta pessoal' } },
    async (request) => {
      const userId = request.authUser!.id;
      const { id } = request.params as { id: string };
      const [deleted] = await db
        .delete(personalGoals)
        .where(and(eq(personalGoals.id, id), eq(personalGoals.userId, userId)))
        .returning({ id: personalGoals.id });
      if (!deleted) throw new AppError(404, 'Meta não encontrada.', 'NOT_FOUND');
      return { ok: true };
    },
  );
}
