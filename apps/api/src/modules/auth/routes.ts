import { randomUUID } from 'node:crypto';
import {
  forgotPasswordSchema,
  loginSchema,
  refreshSchema,
  registerSchema,
  resetPasswordSchema,
} from '@pulsofit/shared';
import { and, eq, isNull } from 'drizzle-orm';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { env } from '../../config/env.js';
import { db } from '../../db/client.js';
import {
  passwordResetTokens,
  refreshTokens,
  userLevels,
  userPreferences,
  userProfiles,
  users,
  weightRecords,
} from '../../db/schema.js';
import { AppError } from '../../plugins/auth.js';
import {
  generateOpaqueToken,
  hashPassword,
  sha256Hex,
  signAccessToken,
  verifyPassword,
} from '../../utils/crypto.js';

function isMobileClient(request: FastifyRequest): boolean {
  const header = request.headers['x-client-platform'];
  return (Array.isArray(header) ? header[0] : header)?.toLowerCase() === 'mobile';
}

async function issueSessionTokens(
  userId: string,
  email: string,
  options?: { existingFamilyId?: string; isMobile?: boolean },
) {
  const familyId = options?.existingFamilyId ?? randomUUID();
  const refreshDays = options?.isMobile
    ? env.JWT_MOBILE_REFRESH_EXPIRES_IN_DAYS
    : env.JWT_REFRESH_EXPIRES_IN_DAYS;
  const accessToken = await signAccessToken({ sub: userId, email });
  const rawRefresh = generateOpaqueToken(32);
  const expiresAt = new Date(Date.now() + refreshDays * 24 * 60 * 60 * 1000);

  await db.insert(refreshTokens).values({
    userId,
    tokenHash: sha256Hex(rawRefresh),
    familyId,
    expiresAt,
  });

  return { accessToken, refreshToken: rawRefresh, expiresIn: env.JWT_ACCESS_EXPIRES_IN };
}

export async function authRoutes(app: FastifyInstance) {
  app.post(
    '/auth/register',
    {
      config: { rateLimit: { max: 20, timeWindow: '1 minute' } },
      schema: { tags: ['Auth'], summary: 'Cadastro rápido de usuário' },
    },
    async (request, reply) => {
      const body = registerSchema.parse(request.body);
      const email = body.email.toLowerCase();

      const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
      if (existing) {
        throw new AppError(409, 'Este e-mail já está cadastrado.', 'EMAIL_IN_USE');
      }

      const passwordHash = await hashPassword(body.password);
      const userId = randomUUID();

      await db.transaction(async (tx) => {
        await tx.insert(users).values({
          id: userId,
          email,
          passwordHash,
          isTeenAccount: body.isTeenAccount ?? false,
        });

        await tx.insert(userProfiles).values({
          userId,
          fullName: body.fullName,
          phone: body.phone,
          heightCm: body.heightCm != null ? String(body.heightCm) : null,
          initialWeightKg: body.weightKg != null ? String(body.weightKg) : null,
        });

        await tx.insert(userPreferences).values({
          userId,
          bodyMetricsReminderEnabled: body.isTeenAccount ? false : false,
          consentBodyMetrics: body.weightKg != null,
        });

        await tx.insert(userLevels).values({
          userId,
          totalXp: 0,
          currentLevel: 1,
          title: 'Explorador(a) Iniciante',
        });

        if (body.weightKg != null) {
          await tx.insert(weightRecords).values({
            userId,
            weightKg: String(body.weightKg),
            notes: 'Registro inicial opcional',
          });
        }
      });

      const tokens = await issueSessionTokens(userId, email, {
        isMobile: isMobileClient(request),
      });
      return reply.status(201).send({
        user: {
          id: userId,
          email,
          fullName: body.fullName,
          isTeenAccount: body.isTeenAccount ?? false,
        },
        ...tokens,
      });
    },
  );

  app.post(
    '/auth/login',
    {
      config: { rateLimit: { max: 30, timeWindow: '1 minute' } },
      schema: { tags: ['Auth'], summary: 'Login com e-mail e senha' },
    },
    async (request) => {
      const body = loginSchema.parse(request.body);
      const email = body.email.toLowerCase();

      const [user] = await db.select().from(users).where(eq(users.email, email));
      if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
        throw new AppError(401, 'E-mail ou senha inválidos.', 'INVALID_CREDENTIALS');
      }

      const [profile] = await db
        .select()
        .from(userProfiles)
        .where(eq(userProfiles.userId, user.id));

      const tokens = await issueSessionTokens(user.id, user.email, {
        isMobile: isMobileClient(request),
      });
      return {
        user: {
          id: user.id,
          email: user.email,
          fullName: profile?.fullName ?? '',
          isTeenAccount: user.isTeenAccount,
        },
        ...tokens,
      };
    },
  );

  app.post(
    '/auth/refresh',
    { schema: { tags: ['Auth'], summary: 'Rotação segura de refresh token' } },
    async (request) => {
      const { refreshToken } = refreshSchema.parse(request.body);
      const tokenHash = sha256Hex(refreshToken);

      const [stored] = await db
        .select()
        .from(refreshTokens)
        .where(eq(refreshTokens.tokenHash, tokenHash));

      if (!stored) {
        throw new AppError(401, 'Refresh token inválido.', 'INVALID_REFRESH');
      }

      // Reuse detection: revoke whole token family
      if (stored.revokedAt) {
        await db
          .update(refreshTokens)
          .set({ revokedAt: new Date() })
          .where(and(eq(refreshTokens.familyId, stored.familyId), isNull(refreshTokens.revokedAt)));
        throw new AppError(401, 'Sessão revogada por segurança. Faça login novamente.', 'TOKEN_REUSE');
      }

      if (stored.expiresAt < new Date()) {
        throw new AppError(401, 'Sessão expirada.', 'EXPIRED_REFRESH');
      }

      const [user] = await db.select().from(users).where(eq(users.id, stored.userId));
      if (!user) {
        throw new AppError(401, 'Usuário não encontrado.', 'INVALID_REFRESH');
      }

      await db
        .update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(eq(refreshTokens.id, stored.id));

      const webTtlMs = (env.JWT_REFRESH_EXPIRES_IN_DAYS + 1) * 24 * 60 * 60 * 1000;
      const wasLongLived = stored.expiresAt.getTime() - Date.now() > webTtlMs;

      return issueSessionTokens(user.id, user.email, {
        existingFamilyId: stored.familyId,
        isMobile: isMobileClient(request) || wasLongLived,
      });
    },
  );

  app.post(
    '/auth/logout',
    { schema: { tags: ['Auth'], summary: 'Encerrar sessão atual' } },
    async (request) => {
      const { refreshToken } = refreshSchema.parse(request.body);
      await db
        .update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(eq(refreshTokens.tokenHash, sha256Hex(refreshToken)));
      return { ok: true };
    },
  );

  app.post(
    '/auth/forgot-password',
    {
      config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
      schema: { tags: ['Auth'], summary: 'Solicitar recuperação de senha' },
    },
    async (request) => {
      const { email } = forgotPasswordSchema.parse(request.body);
      const [user] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email.toLowerCase()));

      let devResetToken: string | undefined;
      if (user) {
        const raw = generateOpaqueToken(24);
        await db.insert(passwordResetTokens).values({
          userId: user.id,
          tokenHash: sha256Hex(raw),
          expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        });
        if (env.NODE_ENV !== 'production') {
          devResetToken = raw;
        }
      }

      return {
        message: 'Se o e-mail estiver cadastrado, enviaremos instruções para redefinir a senha.',
        ...(devResetToken ? { devResetToken } : {}),
      };
    },
  );

  app.post(
    '/auth/reset-password',
    { schema: { tags: ['Auth'], summary: 'Redefinir senha com token' } },
    async (request) => {
      const body = resetPasswordSchema.parse(request.body);
      const [record] = await db
        .select()
        .from(passwordResetTokens)
        .where(eq(passwordResetTokens.tokenHash, sha256Hex(body.token)));

      if (!record || record.usedAt || record.expiresAt < new Date()) {
        throw new AppError(400, 'Token de recuperação inválido ou expirado.', 'INVALID_RESET_TOKEN');
      }

      const newHash = await hashPassword(body.newPassword);
      await db.transaction(async (tx) => {
        await tx
          .update(users)
          .set({ passwordHash: newHash, updatedAt: new Date() })
          .where(eq(users.id, record.userId));
        await tx
          .update(passwordResetTokens)
          .set({ usedAt: new Date() })
          .where(eq(passwordResetTokens.id, record.id));
        await tx
          .update(refreshTokens)
          .set({ revokedAt: new Date() })
          .where(and(eq(refreshTokens.userId, record.userId), isNull(refreshTokens.revokedAt)));
      });

      return { ok: true };
    },
  );
}
