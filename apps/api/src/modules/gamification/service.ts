import {
  GAMIFICATION_DAILY_XP_CAP,
  GAMIFICATION_MAX_SESSIONS_XP_PER_DAY,
  XP_ACTIONS,
  type XpActionCode,
  calculateLevelFromXp,
} from '@pulsofit/shared';
import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from '../../db/client.js';
import {
  achievements,
  experienceTransactions,
  notifications,
  userAchievements,
  userLevels,
  userPreferences,
} from '../../db/schema.js';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function awardXpAndCheck(params: {
  userId: string;
  actionCode: XpActionCode;
  referenceId?: string;
}) {
  const { userId, actionCode, referenceId } = params;
  const today = todayIso();

  const [prefs] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.userId, userId));

  // Still track level/history cleanly unless user explicitly turned off? Even when 'off', we keep healthy stats,
  // or respect gamificationMode === 'off' by not spamming notifications.
  const baseXp = XP_ACTIONS[actionCode];
  if (!baseXp) return { awardedXp: 0 };

  if (referenceId) {
    const [existingRef] = await db
      .select({ id: experienceTransactions.id })
      .from(experienceTransactions)
      .where(
        and(
          eq(experienceTransactions.userId, userId),
          eq(experienceTransactions.actionCode, actionCode),
          eq(experienceTransactions.referenceId, referenceId),
        ),
      );
    if (existingRef) return { awardedXp: 0 };
  }

  // Enforce max 2 scored sessions/day
  if (actionCode === 'session_completed' || actionCode === 'session_partial') {
    const sessionRows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(experienceTransactions)
      .where(
        and(
          eq(experienceTransactions.userId, userId),
          eq(experienceTransactions.earnedDate, today),
          sql`${experienceTransactions.actionCode} IN ('session_completed', 'session_partial')`,
        ),
      );
    if ((sessionRows[0]?.count ?? 0) >= GAMIFICATION_MAX_SESSIONS_XP_PER_DAY) {
      return { awardedXp: 0 };
    }
  }

  // Enforce daily XP cap (120 XP/day)
  const dayTotalRows = await db
    .select({ sum: sql<number>`coalesce(sum(${experienceTransactions.xpAmount}), 0)::int` })
    .from(experienceTransactions)
    .where(
      and(
        eq(experienceTransactions.userId, userId),
        eq(experienceTransactions.earnedDate, today),
      ),
    );
  const usedToday = dayTotalRows[0]?.sum ?? 0;
  const remainingCap = Math.max(0, GAMIFICATION_DAILY_XP_CAP - usedToday);
  const awardedXp = Math.min(baseXp, remainingCap);
  if (awardedXp <= 0) return { awardedXp: 0 };

  await db.insert(experienceTransactions).values({
    userId,
    actionCode,
    xpAmount: awardedXp,
    referenceId: referenceId ?? null,
    earnedDate: today,
  });

  const [levelRow] = await db
    .select()
    .from(userLevels)
    .where(eq(userLevels.userId, userId));

  const previousTotal = levelRow?.totalXp ?? 0;
  const previousLevel = levelRow?.currentLevel ?? 1;
  const computed = calculateLevelFromXp(previousTotal + awardedXp);

  await db
    .insert(userLevels)
    .values({
      userId,
      totalXp: computed.totalXp,
      currentLevel: computed.level,
      title: computed.title,
      lastActivityDate: today,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: userLevels.userId,
      set: {
        totalXp: computed.totalXp,
        currentLevel: computed.level,
        title: computed.title,
        lastActivityDate: today,
        updatedAt: new Date(),
      },
    });

  if (computed.level > previousLevel && prefs?.gamificationMode === 'full' && prefs?.notificationsEnabled) {
    await db.insert(notifications).values({
      userId,
      type: 'level_up',
      title: `Novo marco: ${computed.title}!`,
      body: `Você alcançou o nível ${computed.level} construindo uma rotina consistente.`,
      metadata: { level: computed.level, title: computed.title },
    });
  }

  return { awardedXp, levelInfo: computed };
}

export async function unlockAchievement(userId: string, code: string) {
  const [ach] = await db.select().from(achievements).where(eq(achievements.code, code));
  if (!ach) return null;

  const [existing] = await db
    .select()
    .from(userAchievements)
    .where(and(eq(userAchievements.userId, userId), eq(userAchievements.achievementId, ach.id)));

  if (existing) return null;

  await db.insert(userAchievements).values({
    userId,
    achievementId: ach.id,
  });

  const [prefs] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.userId, userId));

  if (prefs?.gamificationMode !== 'off' && prefs?.notificationsEnabled) {
    await db.insert(notifications).values({
      userId,
      type: 'achievement_unlocked',
      title: `Conquista desbloqueada: ${ach.title}`,
      body: ach.description,
      metadata: { code: ach.code, icon: ach.icon },
    });
  }

  return ach;
}

export async function updateConsistentWeeks(userId: string) {
  // Count distinct ISO weeks with >= 1 completed session or planned rest day
  const res = await db.execute(sql`
    SELECT COUNT(DISTINCT date_trunc('week', d))::int AS weeks
    FROM (
      SELECT started_at AS d FROM workout_sessions
      WHERE user_id = ${userId} AND status IN ('completed', 'completed_partial')
      UNION ALL
      SELECT scheduled_date::timestamptz AS d FROM workout_schedules
      WHERE user_id = ${userId} AND schedule_type = 'rest' AND scheduled_date <= CURRENT_DATE
    ) sub
  `);
  const weeks = Number((res.rows[0] as { weeks?: number } | undefined)?.weeks ?? 0);
  await db
    .insert(userLevels)
    .values({ userId, consistentWeeks: weeks, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: userLevels.userId,
      set: { consistentWeeks: weeks, updatedAt: new Date() },
    });
  return weeks;
}

export async function getUserLevelSummary(userId: string) {
  const [lvl] = await db.select().from(userLevels).where(eq(userLevels.userId, userId));
  const computed = calculateLevelFromXp(lvl?.totalXp ?? 0);
  const recentTx = await db
    .select()
    .from(experienceTransactions)
    .where(eq(experienceTransactions.userId, userId))
    .orderBy(desc(experienceTransactions.createdAt))
    .limit(10);

  return {
    ...computed,
    consistentWeeks: lvl?.consistentWeeks ?? 0,
    lastActivityDate: lvl?.lastActivityDate ?? null,
    recentTransactions: recentTx,
  };
}
