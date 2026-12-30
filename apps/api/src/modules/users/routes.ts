import {
  deleteAccountSchema,
  updatePreferencesSchema,
  updateProfileSchema,
} from '@pulsofit/shared';
import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { db } from '../../db/client.js';
import {
  bodyMeasurements,
  exercises,
  gyms,
  personalGoals,
  userAchievements,
  userFavoriteGyms,
  userLevels,
  userPreferences,
  userProfiles,
  users,
  weightRecords,
  workoutSchedules,
  workoutSessions,
  workoutTemplates,
} from '../../db/schema.js';
import { AppError, requireAuth } from '../../plugins/auth.js';
import { verifyPassword } from '../../utils/crypto.js';

export async function usersRoutes(app: FastifyInstance) {
  app.get(
    '/users/me',
    { preHandler: requireAuth, schema: { tags: ['Users'], summary: 'Obter perfil e preferências' } },
    async (request) => {
      const userId = request.authUser!.id;
      const [user] = await db
        .select({
          id: users.id,
          email: users.email,
          isTeenAccount: users.isTeenAccount,
          createdAt: users.createdAt,
        })
        .from(users)
        .where(eq(users.id, userId));

      if (!user) throw new AppError(404, 'Usuário não encontrado.', 'NOT_FOUND');

      const [profile] = await db
        .select()
        .from(userProfiles)
        .where(eq(userProfiles.userId, userId));
      const [preferences] = await db
        .select()
        .from(userPreferences)
        .where(eq(userPreferences.userId, userId));

      return { user, profile, preferences };
    },
  );

  app.patch(
    '/users/me/profile',
    { preHandler: requireAuth, schema: { tags: ['Users'], summary: 'Atualizar perfil' } },
    async (request) => {
      const userId = request.authUser!.id;
      const body = updateProfileSchema.parse(request.body);

      if (body.isTeenAccount !== undefined) {
        await db
          .update(users)
          .set({ isTeenAccount: body.isTeenAccount, updatedAt: new Date() })
          .where(eq(users.id, userId));

        if (body.isTeenAccount) {
          await db
            .update(userPreferences)
            .set({ bodyMetricsReminderEnabled: false, updatedAt: new Date() })
            .where(eq(userPreferences.userId, userId));
        }
      }

      const updateValues: Record<string, unknown> = { updatedAt: new Date() };
      if (body.fullName !== undefined) updateValues.fullName = body.fullName;
      if (body.phone !== undefined) updateValues.phone = body.phone;
      if (body.avatarUrl !== undefined) updateValues.avatarUrl = body.avatarUrl;
      if (body.heightCm !== undefined) {
        updateValues.heightCm = body.heightCm !== null ? String(body.heightCm) : null;
      }
      if (body.initialWeightKg !== undefined) {
        updateValues.initialWeightKg =
          body.initialWeightKg !== null ? String(body.initialWeightKg) : null;
      }

      const [profile] = await db
        .update(userProfiles)
        .set(updateValues)
        .where(eq(userProfiles.userId, userId))
        .returning();

      return { profile };
    },
  );

  app.patch(
    '/users/me/preferences',
    { preHandler: requireAuth, schema: { tags: ['Users'], summary: 'Atualizar preferências e LGPD' } },
    async (request) => {
      const userId = request.authUser!.id;
      const body = updatePreferencesSchema.parse(request.body);

      const [user] = await db.select().from(users).where(eq(users.id, userId));
      const updateValues: Record<string, unknown> = { ...body, updatedAt: new Date() };

      // Protect teen accounts from periodic body metrics reminders
      if (user?.isTeenAccount && body.bodyMetricsReminderEnabled) {
        updateValues.bodyMetricsReminderEnabled = false;
      }

      if (updateValues.bodyMetricsReminderEnabled === true) {
        updateValues.bodyMetricsNextReminderAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      }

      const [preferences] = await db
        .update(userPreferences)
        .set(updateValues)
        .where(eq(userPreferences.userId, userId))
        .returning();

      return { preferences };
    },
  );

  app.get(
    '/users/me/export',
    {
      preHandler: requireAuth,
      schema: { tags: ['Users'], summary: 'Exportação completa de dados pessoais (LGPD)' },
    },
    async (request) => {
      const userId = request.authUser!.id;
      const [user] = await db
        .select({
          id: users.id,
          email: users.email,
          isTeenAccount: users.isTeenAccount,
          createdAt: users.createdAt,
        })
        .from(users)
        .where(eq(users.id, userId));

      const [profile] = await db
        .select()
        .from(userProfiles)
        .where(eq(userProfiles.userId, userId));
      const [preferences] = await db
        .select()
        .from(userPreferences)
        .where(eq(userPreferences.userId, userId));
      const [level] = await db.select().from(userLevels).where(eq(userLevels.userId, userId));

      const [
        customExercises,
        templates,
        schedules,
        sessions,
        weights,
        measurements,
        customGyms,
        favoriteGyms,
        goals,
        unlockedAchievements,
      ] = await Promise.all([
        db.select().from(exercises).where(eq(exercises.createdByUserId, userId)),
        db.select().from(workoutTemplates).where(eq(workoutTemplates.userId, userId)),
        db.select().from(workoutSchedules).where(eq(workoutSchedules.userId, userId)),
        db.select().from(workoutSessions).where(eq(workoutSessions.userId, userId)),
        db.select().from(weightRecords).where(eq(weightRecords.userId, userId)),
        db.select().from(bodyMeasurements).where(eq(bodyMeasurements.userId, userId)),
        db.select().from(gyms).where(eq(gyms.createdByUserId, userId)),
        db.select().from(userFavoriteGyms).where(eq(userFavoriteGyms.userId, userId)),
        db.select().from(personalGoals).where(eq(personalGoals.userId, userId)),
        db.select().from(userAchievements).where(eq(userAchievements.userId, userId)),
      ]);

      return {
        exportedAt: new Date().toISOString(),
        schemaVersion: '1.0',
        account: user,
        profile,
        preferences,
        gamification: { level, achievements: unlockedAchievements, goals },
        customExercises,
        workoutTemplates: templates,
        workoutSchedules: schedules,
        workoutSessions: sessions,
        bodyData: { weightRecords: weights, bodyMeasurements: measurements },
        gyms: { customGyms, favoriteGyms },
      };
    },
  );

  app.delete(
    '/users/me',
    {
      preHandler: requireAuth,
      schema: { tags: ['Users'], summary: 'Excluir conta permanentemente (LGPD)' },
    },
    async (request) => {
      const userId = request.authUser!.id;
      const body = deleteAccountSchema.parse(request.body);

      const [user] = await db.select().from(users).where(eq(users.id, userId));
      if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
        throw new AppError(403, 'Senha incorreta para exclusão da conta.', 'INVALID_PASSWORD');
      }

      await db.delete(users).where(eq(users.id, userId));
      return { ok: true, deletedUserId: userId };
    },
  );
}
