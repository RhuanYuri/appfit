import { randomUUID } from 'node:crypto';
import {
  createBodyMeasurementSchema,
  createWeightRecordSchema,
  reminderActionSchema,
} from '@pulsofit/shared';
import { desc, eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { db } from '../../db/client.js';
import {
  bodyMeasurements,
  userPreferences,
  users,
  weightRecords,
} from '../../db/schema.js';
import { AppError, requireAuth } from '../../plugins/auth.js';

export async function measurementsRoutes(app: FastifyInstance) {
  app.get(
    '/measurements/summary',
    {
      preHandler: requireAuth,
      schema: { tags: ['Measurements'], summary: 'Consultar registros corporais opcionais' },
    },
    async (request) => {
      const userId = request.authUser!.id;

      const [[user], [prefs], weights, bodies] = await Promise.all([
        db.select().from(users).where(eq(users.id, userId)),
        db.select().from(userPreferences).where(eq(userPreferences.userId, userId)),
        db
          .select()
          .from(weightRecords)
          .where(eq(weightRecords.userId, userId))
          .orderBy(desc(weightRecords.recordedAt))
          .limit(30),
        db
          .select()
          .from(bodyMeasurements)
          .where(eq(bodyMeasurements.userId, userId))
          .orderBy(desc(bodyMeasurements.recordedAt))
          .limit(30),
      ]);

      const now = new Date();
      const reminderDue =
        !user?.isTeenAccount &&
        Boolean(prefs?.bodyMetricsReminderEnabled) &&
        (!prefs?.bodyMetricsNextReminderAt || prefs.bodyMetricsNextReminderAt <= now);

      return {
        consentGranted: Boolean(prefs?.consentBodyMetrics),
        reminderEnabled: Boolean(prefs?.bodyMetricsReminderEnabled) && !user?.isTeenAccount,
        reminderDue,
        nextReminderAt: prefs?.bodyMetricsNextReminderAt ?? null,
        latestWeight: weights[0]
          ? { ...weights[0], weightKg: Number(weights[0].weightKg) }
          : null,
        latestMeasurement: bodies[0] ?? null,
        weightHistory: weights.map((w) => ({ ...w, weightKg: Number(w.weightKg) })),
        measurementHistory: bodies,
      };
    },
  );

  app.post(
    '/measurements/weight',
    {
      preHandler: requireAuth,
      schema: { tags: ['Measurements'], summary: 'Registrar peso opcional (requer confirmação)' },
    },
    async (request, reply) => {
      const userId = request.authUser!.id;
      const body = createWeightRecordSchema.parse(request.body);

      const [prefs] = await db
        .select()
        .from(userPreferences)
        .where(eq(userPreferences.userId, userId));
      if (!prefs?.consentBodyMetrics) {
        throw new AppError(
          403,
          'Ative o consentimento para registros corporais antes de salvar.',
          'CONSENT_REQUIRED',
        );
      }

      const [created] = await db
        .insert(weightRecords)
        .values({
          id: body.id ?? randomUUID(),
          userId,
          weightKg: String(body.weightKg),
          recordedAt: body.recordedAt ? new Date(body.recordedAt) : new Date(),
          notes: body.notes ?? null,
        })
        .returning();

      // Push reminder +30 days ahead if enabled
      if (prefs.bodyMetricsReminderEnabled) {
        await db
          .update(userPreferences)
          .set({
            bodyMetricsNextReminderAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            updatedAt: new Date(),
          })
          .where(eq(userPreferences.userId, userId));
      }

      return reply.status(201).send({
        record: created ? { ...created, weightKg: Number(created.weightKg) } : null,
      });
    },
  );

  app.post(
    '/measurements/body',
    {
      preHandler: requireAuth,
      schema: {
        tags: ['Measurements'],
        summary: 'Registrar medidas corporais opcionais (requer confirmação)',
      },
    },
    async (request, reply) => {
      const userId = request.authUser!.id;
      const body = createBodyMeasurementSchema.parse(request.body);

      const [prefs] = await db
        .select()
        .from(userPreferences)
        .where(eq(userPreferences.userId, userId));
      if (!prefs?.consentBodyMetrics) {
        throw new AppError(
          403,
          'Ative o consentimento para registros corporais antes de salvar.',
          'CONSENT_REQUIRED',
        );
      }

      const toNumStr = (v: number | null | undefined) => (v != null ? String(v) : null);

      const [created] = await db
        .insert(bodyMeasurements)
        .values({
          id: body.id ?? randomUUID(),
          userId,
          recordedAt: body.recordedAt ? new Date(body.recordedAt) : new Date(),
          waistCm: toNumStr(body.waistCm),
          hipCm: toNumStr(body.hipCm),
          chestCm: toNumStr(body.chestCm),
          leftArmCm: toNumStr(body.leftArmCm),
          rightArmCm: toNumStr(body.rightArmCm),
          leftForearmCm: toNumStr(body.leftForearmCm),
          rightForearmCm: toNumStr(body.rightForearmCm),
          leftThighCm: toNumStr(body.leftThighCm),
          rightThighCm: toNumStr(body.rightThighCm),
          leftCalfCm: toNumStr(body.leftCalfCm),
          rightCalfCm: toNumStr(body.rightCalfCm),
          customMetrics: body.customMetrics,
          notes: body.notes ?? null,
        })
        .returning();

      if (prefs.bodyMetricsReminderEnabled) {
        await db
          .update(userPreferences)
          .set({
            bodyMetricsNextReminderAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            updatedAt: new Date(),
          })
          .where(eq(userPreferences.userId, userId));
      }

      return reply.status(201).send({ measurement: created });
    },
  );

  app.post(
    '/measurements/reminder-action',
    {
      preHandler: requireAuth,
      schema: { tags: ['Measurements'], summary: 'Adiar, ignorar ou desativar lembrete de 30 dias' },
    },
    async (request) => {
      const userId = request.authUser!.id;
      const { action } = reminderActionSchema.parse(request.body);

      if (action === 'disable') {
        await db
          .update(userPreferences)
          .set({
            bodyMetricsReminderEnabled: false,
            bodyMetricsNextReminderAt: null,
            updatedAt: new Date(),
          })
          .where(eq(userPreferences.userId, userId));
      } else if (action === 'snooze_7d') {
        await db
          .update(userPreferences)
          .set({
            bodyMetricsNextReminderAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            updatedAt: new Date(),
          })
          .where(eq(userPreferences.userId, userId));
      } else {
        // dismiss -> schedule again in 30 days
        await db
          .update(userPreferences)
          .set({
            bodyMetricsNextReminderAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            updatedAt: new Date(),
          })
          .where(eq(userPreferences.userId, userId));
      }

      return { ok: true, action };
    },
  );
}
