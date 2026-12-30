import { z } from 'zod';
import { EXERCISE_CATEGORIES, TRACKING_TYPES } from './constants.js';

const categorySlugs = EXERCISE_CATEGORIES.map((c) => c.slug) as [
  (typeof EXERCISE_CATEGORIES)[number]['slug'],
  ...(typeof EXERCISE_CATEGORIES)[number]['slug'][],
];

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Informe seu nome completo').max(150),
  email: z.string().trim().email('E-mail inválido').max(255),
  phone: z.string().trim().min(8, 'Telefone inválido').max(30),
  password: z.string().min(8, 'A senha deve ter pelo menos 8 caracteres').max(128),
  heightCm: z.number().min(80).max(260).optional().nullable(),
  weightKg: z.number().min(20).max(350).optional().nullable(),
  isTeenAccount: z.boolean().optional().default(false),
});

export const loginSchema = z.object({
  email: z.string().trim().email('E-mail inválido'),
  password: z.string().min(1, 'Informe sua senha'),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(16),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('E-mail inválido'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16),
  newPassword: z.string().min(8, 'A nova senha deve ter pelo menos 8 caracteres').max(128),
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(150).optional(),
  phone: z.string().trim().min(8).max(30).optional(),
  avatarUrl: z.string().max(150000).nullable().optional(),
  heightCm: z.number().min(80).max(260).nullable().optional(),
  initialWeightKg: z.number().min(20).max(350).nullable().optional(),
  isTeenAccount: z.boolean().optional(),
});

export const updatePreferencesSchema = z.object({
  weightUnit: z.enum(['kg', 'lb']).optional(),
  distanceUnit: z.enum(['km', 'mi']).optional(),
  measurementUnit: z.enum(['cm', 'in']).optional(),
  theme: z.enum(['light', 'dark', 'system']).optional(),
  reducedMotion: z.boolean().optional(),
  gamificationMode: z.enum(['full', 'minimal', 'off']).optional(),
  autoStartRestTimer: z.boolean().optional(),
  soundEnabled: z.boolean().optional(),
  hapticsEnabled: z.boolean().optional(),
  notificationsEnabled: z.boolean().optional(),
  bodyMetricsReminderEnabled: z.boolean().optional(),
  consentBodyMetrics: z.boolean().optional(),
  consentLocation: z.boolean().optional(),
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Confirme sua senha para excluir a conta'),
});

export const createExerciseSchema = z.object({
  name: z.string().trim().min(2, 'Informe o nome do exercício').max(160),
  alternativeNames: z.array(z.string().trim().max(120)).max(10).optional().default([]),
  description: z.string().trim().max(1000).optional().default(''),
  category: z.enum(categorySlugs),
  equipment: z.string().trim().min(1).max(60),
  trackingType: z.enum(TRACKING_TYPES),
  primaryMuscleSlugs: z.array(z.string().min(1)).min(1, 'Selecione ao menos um grupo muscular principal'),
  secondaryMuscleSlugs: z.array(z.string().min(1)).optional().default([]),
  instructions: z.array(z.string().trim().max(400)).max(15).optional().default([]),
  mediaUrl: z.string().url().nullable().optional(),
});

export const workoutExerciseConfigSchema = z.object({
  id: z.string().uuid().optional(),
  exerciseId: z.string().uuid(),
  sortOrder: z.number().int().min(0),
  targetSets: z.number().int().min(1).max(30).nullable().optional(),
  targetReps: z.string().trim().max(32).nullable().optional(),
  targetLoadKg: z.number().min(0).max(1000).nullable().optional(),
  targetDurationSec: z.number().int().min(1).max(14400).nullable().optional(),
  targetDistanceM: z.number().min(1).max(200000).nullable().optional(),
  restSeconds: z.number().int().min(0).max(1800).optional().default(60),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const createWorkoutTemplateSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, 'Informe o nome do treino').max(120),
  description: z.string().trim().max(500).nullable().optional(),
  colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional().default('#7C3AED'),
  notes: z.string().trim().max(1000).nullable().optional(),
  exercises: z.array(workoutExerciseConfigSchema).max(60).optional().default([]),
});

export const updateWorkoutTemplateSchema = createWorkoutTemplateSchema.partial();

export const createScheduleSchema = z.object({
  id: z.string().uuid().optional(),
  templateId: z.string().uuid().nullable().optional(),
  scheduleType: z.enum(['workout', 'rest']).default('workout'),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato AAAA-MM-DD'),
  recurrenceWeekdays: z.array(z.number().int().min(0).max(6)).max(7).optional().default([]),
  recurrenceEndDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const updateScheduleSchema = createScheduleSchema.partial();

export const startSessionSchema = z.object({
  id: z.string().uuid().optional(),
  templateId: z.string().uuid().nullable().optional(),
  scheduleId: z.string().uuid().nullable().optional(),
  gymId: z.string().uuid().nullable().optional(),
  locationLabel: z.string().trim().max(120).nullable().optional(),
  nameSnapshot: z.string().trim().min(1).max(120).optional(),
  isUnplanned: z.boolean().optional().default(false),
  startedAt: z.string().datetime().optional(),
  exercises: z
    .array(
      z.object({
        id: z.string().uuid().optional(),
        exerciseId: z.string().uuid().nullable().optional(),
        exerciseNameSnapshot: z.string().trim().min(1).max(160),
        trackingTypeSnapshot: z.enum(TRACKING_TYPES),
        sortOrder: z.number().int().min(0),
        targetDurationSec: z.number().int().min(0).nullable().optional(),
        restSeconds: z.number().int().min(0).max(1800).optional().default(60),
        notes: z.string().trim().max(500).nullable().optional(),
        targetSets: z.number().int().min(1).max(20).optional().default(3),
        targetReps: z.string().trim().max(32).nullable().optional(),
        targetLoadKg: z.number().min(0).max(1000).nullable().optional(),
      }),
    )
    .optional(),
});

export const updateSessionSchema = z.object({
  status: z.enum(['in_progress', 'paused', 'completed', 'completed_partial', 'cancelled']).optional(),
  gymId: z.string().uuid().nullable().optional(),
  locationLabel: z.string().trim().max(120).nullable().optional(),
  pausedMs: z.number().int().min(0).optional(),
  endedAt: z.string().datetime().nullable().optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
});

export const addOrReplaceSessionExerciseSchema = z.object({
  id: z.string().uuid().optional(),
  replaceSessionExerciseId: z.string().uuid().optional(),
  exerciseId: z.string().uuid().nullable().optional(),
  exerciseNameSnapshot: z.string().trim().min(1).max(160),
  trackingTypeSnapshot: z.enum(TRACKING_TYPES).default('sets_reps_load'),
  sortOrder: z.number().int().min(0).optional(),
  restSeconds: z.number().int().min(0).max(1800).optional().default(60),
  targetDurationSec: z.number().int().min(0).nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const updateSessionExerciseSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'completed', 'skipped']).optional(),
  timerMode: z.enum(['auto_stop', 'continuous']).optional(),
  targetDurationSec: z.number().int().min(0).nullable().optional(),
  elapsedDurationSec: z.number().int().min(0).optional(),
  restSeconds: z.number().int().min(0).max(1800).optional(),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const upsertSetsSchema = z.object({
  sets: z
    .array(
      z.object({
        id: z.string().uuid().optional(),
        setNumber: z.number().int().min(1).max(50),
        reps: z.number().int().min(0).max(500).nullable().optional(),
        loadKg: z.number().min(0).max(1000).nullable().optional(),
        durationSec: z.number().int().min(0).max(86400).nullable().optional(),
        distanceM: z.number().min(0).max(500000).nullable().optional(),
        isCompleted: z.boolean().default(false),
        completedAt: z.string().datetime().nullable().optional(),
        notes: z.string().trim().max(300).nullable().optional(),
      }),
    )
    .max(50),
});

export const createRestRecordSchema = z.object({
  id: z.string().uuid().optional(),
  setNumber: z.number().int().min(1).max(50),
  plannedSeconds: z.number().int().min(0).max(1800),
  actualSeconds: z.number().int().min(0).max(3600),
  wasSkipped: z.boolean().default(false),
  startedAt: z.string().datetime(),
  endedAt: z.string().datetime(),
});

export const createWeightRecordSchema = z.object({
  id: z.string().uuid().optional(),
  weightKg: z.number().min(20).max(350),
  recordedAt: z.string().datetime().optional(),
  notes: z.string().trim().max(300).nullable().optional(),
  confirmed: z.literal(true, {
    errorMap: () => ({ message: 'Confirme explicitamente antes de salvar o registro.' }),
  }),
});

export const createBodyMeasurementSchema = z.object({
  id: z.string().uuid().optional(),
  recordedAt: z.string().datetime().optional(),
  waistCm: z.number().min(30).max(250).nullable().optional(),
  hipCm: z.number().min(30).max(250).nullable().optional(),
  chestCm: z.number().min(30).max(250).nullable().optional(),
  leftArmCm: z.number().min(10).max(100).nullable().optional(),
  rightArmCm: z.number().min(10).max(100).nullable().optional(),
  leftForearmCm: z.number().min(10).max(80).nullable().optional(),
  rightForearmCm: z.number().min(10).max(80).nullable().optional(),
  leftThighCm: z.number().min(20).max(150).nullable().optional(),
  rightThighCm: z.number().min(20).max(150).nullable().optional(),
  leftCalfCm: z.number().min(15).max(100).nullable().optional(),
  rightCalfCm: z.number().min(15).max(100).nullable().optional(),
  customMetrics: z.record(z.string().max(60), z.number().min(0).max(500)).optional().default({}),
  notes: z.string().trim().max(400).nullable().optional(),
  confirmed: z.literal(true, {
    errorMap: () => ({ message: 'Confirme explicitamente antes de salvar as medidas.' }),
  }),
});

export const reminderActionSchema = z.object({
  action: z.enum(['snooze_7d', 'dismiss', 'disable']),
});

export const createGymSchema = z.object({
  name: z.string().trim().min(2, 'Informe o nome do local ou academia').max(140),
  chainName: z.string().trim().max(80).nullable().optional(),
  address: z.string().trim().max(220).nullable().optional(),
  neighborhood: z.string().trim().max(100).nullable().optional(),
  city: z.string().trim().max(100).optional().default('São Luís'),
  state: z.string().trim().max(4).optional().default('MA'),
  zipCode: z.string().trim().max(16).nullable().optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  isHomeLocation: z.boolean().optional().default(false),
});

export const createGoalSchema = z.object({
  title: z.string().trim().min(2).max(120),
  goalType: z.enum(['weekly_workouts', 'rest_days', 'new_exercises', 'custom']),
  targetValue: z.number().int().min(1).max(100),
  unit: z.string().trim().max(32).default('sessões'),
  period: z.enum(['weekly', 'monthly', 'ongoing']).default('weekly'),
});

export const updateGoalSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  targetValue: z.number().int().min(1).max(100).optional(),
  currentValue: z.number().int().min(0).max(1000).optional(),
  status: z.enum(['active', 'paused', 'completed']).optional(),
});

export const syncMutationSchema = z.object({
  clientMutationId: z.string().uuid(),
  entityType: z.enum([
    'workout_session_upsert',
    'workout_set_upsert',
    'rest_record_create',
    'workout_template_upsert',
  ]),
  clientUpdatedAt: z.string().datetime(),
  payload: z.record(z.unknown()),
});

export const syncPushSchema = z.object({
  mutations: z.array(syncMutationSchema).max(200),
});
