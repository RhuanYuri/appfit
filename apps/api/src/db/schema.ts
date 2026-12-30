import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  isTeenAccount: boolean('is_teen_account').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const userProfiles = pgTable('user_profiles', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  fullName: varchar('full_name', { length: 150 }).notNull(),
  phone: varchar('phone', { length: 30 }).notNull(),
  avatarUrl: text('avatar_url'),
  heightCm: numeric('height_cm', { precision: 5, scale: 2 }),
  initialWeightKg: numeric('initial_weight_kg', { precision: 5, scale: 2 }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const userPreferences = pgTable('user_preferences', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  weightUnit: varchar('weight_unit', { length: 8 }).notNull().default('kg'),
  distanceUnit: varchar('distance_unit', { length: 8 }).notNull().default('km'),
  measurementUnit: varchar('measurement_unit', { length: 8 }).notNull().default('cm'),
  theme: varchar('theme', { length: 16 }).notNull().default('system'),
  reducedMotion: boolean('reduced_motion').notNull().default(false),
  gamificationMode: varchar('gamification_mode', { length: 16 }).notNull().default('full'),
  autoStartRestTimer: boolean('auto_start_rest_timer').notNull().default(true),
  soundEnabled: boolean('sound_enabled').notNull().default(true),
  hapticsEnabled: boolean('haptics_enabled').notNull().default(true),
  notificationsEnabled: boolean('notifications_enabled').notNull().default(true),
  bodyMetricsReminderEnabled: boolean('body_metrics_reminder_enabled').notNull().default(false),
  bodyMetricsNextReminderAt: timestamp('body_metrics_next_reminder_at', { withTimezone: true }),
  consentBodyMetrics: boolean('consent_body_metrics').notNull().default(false),
  consentLocation: boolean('consent_location').notNull().default(false),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const refreshTokens = pgTable(
  'refresh_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: varchar('token_hash', { length: 128 }).notNull().unique(),
    familyId: uuid('family_id').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('refresh_tokens_user_idx').on(table.userId)],
);

export const passwordResetTokens = pgTable(
  'password_reset_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: varchar('token_hash', { length: 128 }).notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('password_reset_user_idx').on(table.userId)],
);

export const muscleGroups = pgTable('muscle_groups', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: varchar('slug', { length: 64 }).notNull().unique(),
  name: varchar('name', { length: 80 }).notNull(),
});

export const exercises = pgTable(
  'exercises',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: varchar('slug', { length: 140 }).unique(),
    name: varchar('name', { length: 160 }).notNull(),
    alternativeNames: jsonb('alternative_names').$type<string[]>().notNull().default([]),
    description: text('description').notNull().default(''),
    instructions: jsonb('instructions').$type<string[]>().notNull().default([]),
    category: varchar('category', { length: 40 }).notNull(),
    equipment: varchar('equipment', { length: 60 }).notNull(),
    trackingType: varchar('tracking_type', { length: 24 }).notNull().default('sets_reps_load'),
    mediaUrl: text('media_url'),
    isPublic: boolean('is_public').notNull().default(false),
    createdByUserId: uuid('created_by_user_id').references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('exercises_category_idx').on(table.category),
    index('exercises_owner_idx').on(table.createdByUserId),
  ],
);

export const exerciseMuscleGroups = pgTable(
  'exercise_muscle_groups',
  {
    exerciseId: uuid('exercise_id')
      .notNull()
      .references(() => exercises.id, { onDelete: 'cascade' }),
    muscleGroupId: uuid('muscle_group_id')
      .notNull()
      .references(() => muscleGroups.id, { onDelete: 'cascade' }),
    role: varchar('role', { length: 16 }).notNull().default('primary'),
  },
  (table) => [primaryKey({ columns: [table.exerciseId, table.muscleGroupId, table.role] })],
);

export const workoutTemplates = pgTable(
  'workout_templates',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 120 }).notNull(),
    description: text('description'),
    colorHex: varchar('color_hex', { length: 16 }).notNull().default('#7C3AED'),
    notes: text('notes'),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('workout_templates_user_idx').on(table.userId)],
);

export const workoutTemplateExercises = pgTable(
  'workout_template_exercises',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    templateId: uuid('template_id')
      .notNull()
      .references(() => workoutTemplates.id, { onDelete: 'cascade' }),
    exerciseId: uuid('exercise_id')
      .notNull()
      .references(() => exercises.id, { onDelete: 'restrict' }),
    sortOrder: integer('sort_order').notNull().default(0),
    targetSets: integer('target_sets'),
    targetReps: varchar('target_reps', { length: 32 }),
    targetLoadKg: numeric('target_load_kg', { precision: 7, scale: 2 }),
    targetDurationSec: integer('target_duration_sec'),
    targetDistanceM: numeric('target_distance_m', { precision: 9, scale: 2 }),
    restSeconds: integer('rest_seconds').notNull().default(60),
    notes: text('notes'),
  },
  (table) => [index('workout_tpl_exercises_tpl_idx').on(table.templateId)],
);

export const workoutSchedules = pgTable(
  'workout_schedules',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    templateId: uuid('template_id').references(() => workoutTemplates.id, {
      onDelete: 'set null',
    }),
    scheduleType: varchar('schedule_type', { length: 16 }).notNull().default('workout'),
    scheduledDate: date('scheduled_date').notNull(),
    recurrenceWeekdays: jsonb('recurrence_weekdays').$type<number[]>().notNull().default([]),
    recurrenceEndDate: date('recurrence_end_date'),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('workout_schedules_user_date_idx').on(table.userId, table.scheduledDate)],
);

export const gymChains = pgTable('gym_chains', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: varchar('slug', { length: 64 }).notNull().unique(),
  name: varchar('name', { length: 120 }).notNull(),
  website: text('website'),
});

export const gyms = pgTable(
  'gyms',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    chainId: uuid('chain_id').references(() => gymChains.id, { onDelete: 'set null' }),
    slug: varchar('slug', { length: 140 }).unique(),
    name: varchar('name', { length: 140 }).notNull(),
    address: text('address'),
    neighborhood: varchar('neighborhood', { length: 100 }),
    city: varchar('city', { length: 100 }).notNull().default('São Luís'),
    state: varchar('state', { length: 8 }).notNull().default('MA'),
    zipCode: varchar('zip_code', { length: 16 }),
    latitude: doublePrecision('latitude'),
    longitude: doublePrecision('longitude'),
    openingHours: jsonb('opening_hours').$type<{
      weekdays: string | null;
      saturday: string | null;
      sunday: string | null;
      summary: string[];
    } | null>(),
    source: varchar('source', { length: 80 }).notNull().default('manual'),
    sourceUrl: text('source_url'),
    lastVerifiedAt: timestamp('last_verified_at', { withTimezone: true }),
    isCustom: boolean('is_custom').notNull().default(false),
    isHomeLocation: boolean('is_home_location').notNull().default(false),
    createdByUserId: uuid('created_by_user_id').references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('gyms_city_idx').on(table.city, table.state)],
);

export const userFavoriteGyms = pgTable(
  'user_favorite_gyms',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    gymId: uuid('gym_id')
      .notNull()
      .references(() => gyms.id, { onDelete: 'cascade' }),
    isPrimary: boolean('is_primary').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.gymId] })],
);

export const workoutSessions = pgTable(
  'workout_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    templateId: uuid('template_id').references(() => workoutTemplates.id, {
      onDelete: 'set null',
    }),
    scheduleId: uuid('schedule_id').references(() => workoutSchedules.id, {
      onDelete: 'set null',
    }),
    gymId: uuid('gym_id').references(() => gyms.id, { onDelete: 'set null' }),
    templateNameSnapshot: varchar('template_name_snapshot', { length: 120 }).notNull(),
    locationLabel: varchar('location_label', { length: 120 }),
    status: varchar('status', { length: 24 }).notNull().default('in_progress'),
    isUnplanned: boolean('is_unplanned').notNull().default(false),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    endedAt: timestamp('ended_at', { withTimezone: true }),
    pausedMs: integer('paused_ms').notNull().default(0),
    notes: text('notes'),
    version: integer('version').notNull().default(1),
    clientUpdatedAt: timestamp('client_updated_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('workout_sessions_user_started_idx').on(table.userId, table.startedAt)],
);

export const workoutSessionExercises = pgTable(
  'workout_session_exercises',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => workoutSessions.id, { onDelete: 'cascade' }),
    exerciseId: uuid('exercise_id').references(() => exercises.id, { onDelete: 'set null' }),
    exerciseNameSnapshot: varchar('exercise_name_snapshot', { length: 160 }).notNull(),
    trackingTypeSnapshot: varchar('tracking_type_snapshot', { length: 24 })
      .notNull()
      .default('sets_reps_load'),
    sortOrder: integer('sort_order').notNull().default(0),
    status: varchar('status', { length: 20 }).notNull().default('pending'),
    timerMode: varchar('timer_mode', { length: 16 }).notNull().default('auto_stop'),
    targetDurationSec: integer('target_duration_sec'),
    elapsedDurationSec: integer('elapsed_duration_sec').notNull().default(0),
    restSeconds: integer('rest_seconds').notNull().default(60),
    notes: text('notes'),
  },
  (table) => [index('session_exercises_session_idx').on(table.sessionId)],
);

export const workoutSets = pgTable(
  'workout_sets',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    sessionExerciseId: uuid('session_exercise_id')
      .notNull()
      .references(() => workoutSessionExercises.id, { onDelete: 'cascade' }),
    setNumber: integer('set_number').notNull(),
    reps: integer('reps'),
    loadKg: numeric('load_kg', { precision: 7, scale: 2 }),
    durationSec: integer('duration_sec'),
    distanceM: numeric('distance_m', { precision: 9, scale: 2 }),
    isCompleted: boolean('is_completed').notNull().default(false),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    notes: text('notes'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('workout_sets_ex_idx').on(table.sessionExerciseId)],
);

export const restRecords = pgTable(
  'rest_records',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    sessionExerciseId: uuid('session_exercise_id')
      .notNull()
      .references(() => workoutSessionExercises.id, { onDelete: 'cascade' }),
    setNumber: integer('set_number').notNull(),
    plannedSeconds: integer('planned_seconds').notNull(),
    actualSeconds: integer('actual_seconds').notNull(),
    wasSkipped: boolean('was_skipped').notNull().default(false),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
    endedAt: timestamp('ended_at', { withTimezone: true }).notNull(),
  },
  (table) => [index('rest_records_ex_idx').on(table.sessionExerciseId)],
);

export const weightRecords = pgTable(
  'weight_records',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    weightKg: numeric('weight_kg', { precision: 5, scale: 2 }).notNull(),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
    notes: text('notes'),
  },
  (table) => [index('weight_records_user_date_idx').on(table.userId, table.recordedAt)],
);

export const bodyMeasurements = pgTable(
  'body_measurements',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
    waistCm: numeric('waist_cm', { precision: 5, scale: 2 }),
    hipCm: numeric('hip_cm', { precision: 5, scale: 2 }),
    chestCm: numeric('chest_cm', { precision: 5, scale: 2 }),
    leftArmCm: numeric('left_arm_cm', { precision: 5, scale: 2 }),
    rightArmCm: numeric('right_arm_cm', { precision: 5, scale: 2 }),
    leftForearmCm: numeric('left_forearm_cm', { precision: 5, scale: 2 }),
    rightForearmCm: numeric('right_forearm_cm', { precision: 5, scale: 2 }),
    leftThighCm: numeric('left_thigh_cm', { precision: 5, scale: 2 }),
    rightThighCm: numeric('right_thigh_cm', { precision: 5, scale: 2 }),
    leftCalfCm: numeric('left_calf_cm', { precision: 5, scale: 2 }),
    rightCalfCm: numeric('right_calf_cm', { precision: 5, scale: 2 }),
    customMetrics: jsonb('custom_metrics').$type<Record<string, number>>().notNull().default({}),
    notes: text('notes'),
  },
  (table) => [index('body_measurements_user_date_idx').on(table.userId, table.recordedAt)],
);

export const achievements = pgTable('achievements', {
  id: uuid('id').defaultRandom().primaryKey(),
  code: varchar('code', { length: 64 }).notNull().unique(),
  title: varchar('title', { length: 120 }).notNull(),
  description: text('description').notNull(),
  category: varchar('category', { length: 40 }).notNull(),
  icon: varchar('icon', { length: 40 }).notNull(),
});

export const userAchievements = pgTable(
  'user_achievements',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    achievementId: uuid('achievement_id')
      .notNull()
      .references(() => achievements.id, { onDelete: 'cascade' }),
    unlockedAt: timestamp('unlocked_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('user_achievements_uniq').on(table.userId, table.achievementId)],
);

export const experienceTransactions = pgTable(
  'experience_transactions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    actionCode: varchar('action_code', { length: 64 }).notNull(),
    xpAmount: integer('xp_amount').notNull(),
    referenceId: varchar('reference_id', { length: 120 }),
    earnedDate: date('earned_date').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('xp_tx_user_date_idx').on(table.userId, table.earnedDate)],
);

export const userLevels = pgTable('user_levels', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  totalXp: integer('total_xp').notNull().default(0),
  currentLevel: integer('current_level').notNull().default(1),
  title: varchar('title', { length: 80 }).notNull().default('Explorador(a) Iniciante'),
  consistentWeeks: integer('consistent_weeks').notNull().default(0),
  lastActivityDate: date('last_activity_date'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const personalGoals = pgTable(
  'personal_goals',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 120 }).notNull(),
    goalType: varchar('goal_type', { length: 40 }).notNull(),
    targetValue: integer('target_value').notNull(),
    currentValue: integer('current_value').notNull().default(0),
    unit: varchar('unit', { length: 32 }).notNull().default('sessões'),
    status: varchar('status', { length: 16 }).notNull().default('active'),
    period: varchar('period', { length: 16 }).notNull().default('weekly'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('personal_goals_user_idx').on(table.userId)],
);

export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: varchar('type', { length: 40 }).notNull(),
    title: varchar('title', { length: 140 }).notNull(),
    body: text('body').notNull(),
    readAt: timestamp('read_at', { withTimezone: true }),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('notifications_user_idx').on(table.userId, table.createdAt)],
);

export const syncOperations = pgTable(
  'sync_operations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    clientMutationId: uuid('client_mutation_id').notNull(),
    entityType: varchar('entity_type', { length: 64 }).notNull(),
    processedAt: timestamp('processed_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('sync_operations_user_mut_uniq').on(table.userId, table.clientMutationId),
  ],
);
