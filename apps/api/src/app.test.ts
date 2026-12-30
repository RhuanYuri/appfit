import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from './app.js';
import { db, pool } from './db/client.js';
import { refreshTokens } from './db/schema.js';
import { runSeed } from './db/seed.js';
import { sha256Hex } from './utils/crypto.js';

describe('PulsoFit API Integration Suite', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  let accessToken = '';
  let refreshToken = '';
  const testEmail = `teste-${Date.now()}@pulsofit.dev`;

  beforeAll(async () => {
    await runSeed();
    app = await buildApp({ logger: false });
    await app.ready();
  });

  afterAll(async () => {
    if (accessToken) {
      await app.inject({
        method: 'DELETE',
        url: '/api/v1/users/me',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { password: 'Password123!' },
      });
    }
    await app.close();
    await pool.end();
  });

  it('allows PATCH, PUT, and DELETE in CORS preflight for Web client', async () => {
    const res = await app.inject({
      method: 'OPTIONS',
      url: '/api/v1/sessions/test-id',
      headers: {
        origin: 'http://localhost:5173',
        'access-control-request-method': 'PATCH',
        'access-control-request-headers': 'authorization,content-type',
      },
    });
    expect(res.statusCode).toBe(204);
    const allowed = String(res.headers['access-control-allow-methods'] ?? '');
    expect(allowed).toContain('PATCH');
    expect(allowed).toContain('PUT');
    expect(allowed).toContain('DELETE');
  });

  it('registers, logs in, rotates refresh token, and detects reuse', async () => {
    const reg = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        fullName: 'Maria Silva',
        email: testEmail,
        phone: '98999990000',
        password: 'Password123!',
      },
    });
    expect(reg.statusCode).toBe(201);
    const regBody = reg.json();
    expect(regBody.accessToken).toBeTruthy();
    expect(regBody.refreshToken).toBeTruthy();

    const login = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { email: testEmail, password: 'Password123!' },
    });
    expect(login.statusCode).toBe(200);
    accessToken = login.json().accessToken;
    refreshToken = login.json().refreshToken;

    const refreshed = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/refresh',
      payload: { refreshToken },
    });
    expect(refreshed.statusCode).toBe(200);
    const newRefresh = refreshed.json().refreshToken;
    expect(newRefresh).not.toBe(refreshToken);

    // Reusing old refresh token must fail with 401
    const reuse = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/refresh',
      payload: { refreshToken },
    });
    expect(reuse.statusCode).toBe(401);
  });

  it('serves seeded PT-BR exercises, private custom exercises, and Selfit São Luís gyms', async () => {
    const exRes = await app.inject({
      method: 'GET',
      url: '/api/v1/exercises?q=Supino',
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(exRes.statusCode).toBe(200);
    expect(exRes.json().items.length).toBeGreaterThan(0);

    const customRes = await app.inject({
      method: 'POST',
      url: '/api/v1/exercises',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: {
        name: 'Supino Especial Privado',
        category: 'peito',
        equipment: 'Halteres',
        trackingType: 'sets_reps_load',
        primaryMuscleSlugs: ['peitoral'],
      },
    });
    expect(customRes.statusCode).toBe(201);
    expect(customRes.json().exercise.isPublic).toBe(false);

    const gymsRes = await app.inject({
      method: 'GET',
      url: '/api/v1/gyms?q=Cohama',
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(gymsRes.statusCode).toBe(200);
    expect(gymsRes.json().items.some((g: { name: string }) => g.name.includes('Selfit'))).toBe(
      true,
    );
  });

  it('keeps historical sessions immutable when workout template changes and awards ethical XP', async () => {
    const exList = await app.inject({
      method: 'GET',
      url: '/api/v1/exercises?q=Supino%20Reto',
      headers: { authorization: `Bearer ${accessToken}` },
    });
    const exId = exList.json().items[0].id;

    const tplRes = await app.inject({
      method: 'POST',
      url: '/api/v1/workouts',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: {
        name: 'Treino A - Peito',
        colorHex: '#7C3AED',
        exercises: [
          {
            exerciseId: exId,
            sortOrder: 0,
            targetSets: 3,
            targetReps: '10',
            targetLoadKg: 40,
            restSeconds: 60,
          },
        ],
      },
    });
    expect(tplRes.statusCode).toBe(201);
    const tplId = tplRes.json().workout.id;

    // Start session
    const sessRes = await app.inject({
      method: 'POST',
      url: '/api/v1/sessions',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { templateId: tplId },
    });
    expect(sessRes.statusCode).toBe(201);
    const session = sessRes.json().session;
    const se = session.exercises[0];

    // Complete sets
    const setsRes = await app.inject({
      method: 'PUT',
      url: `/api/v1/sessions/${session.id}/exercises/${se.id}/sets`,
      headers: { authorization: `Bearer ${accessToken}` },
      payload: {
        sets: [
          { setNumber: 1, reps: 10, loadKg: 42.5, isCompleted: true },
          { setNumber: 2, reps: 10, loadKg: 42.5, isCompleted: true },
        ],
      },
    });
    expect(setsRes.statusCode).toBe(200);

    // Finalize session
    const doneRes = await app.inject({
      method: 'PATCH',
      url: `/api/v1/sessions/${session.id}`,
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { status: 'completed', notes: 'Treino fluido!' },
    });
    expect(doneRes.statusCode).toBe(200);

    // Edit template name & delete template -> session snapshot remains intact!
    await app.inject({
      method: 'PATCH',
      url: `/api/v1/workouts/${tplId}`,
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { name: 'Treino Alterado' },
    });

    const histRes = await app.inject({
      method: 'GET',
      url: `/api/v1/sessions/${session.id}`,
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(histRes.statusCode).toBe(200);
    expect(histRes.json().session.templateNameSnapshot).toBe('Treino A - Peito');

    // Gamification awarded XP and unlocked first_routine + first_session
    const gamRes = await app.inject({
      method: 'GET',
      url: '/api/v1/gamification/summary',
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(gamRes.statusCode).toBe(200);
    expect(gamRes.json().level.totalXp).toBeGreaterThan(0);
    expect(
      gamRes.json().achievements.find((a: { code: string; unlocked: boolean }) => a.code === 'first_session')
        ?.unlocked,
    ).toBe(true);
  });

  it('handles idempotent offline sync push without duplicating mutations', async () => {
    const mutationId = randomUUID();
    const sessionId = randomUUID();
    const payload = {
      mutations: [
        {
          clientMutationId: mutationId,
          entityType: 'workout_session_upsert',
          clientUpdatedAt: new Date().toISOString(),
          payload: {
            id: sessionId,
            templateNameSnapshot: 'Treino Offline',
            status: 'completed',
            isUnplanned: true,
          },
        },
      ],
    };

    const first = await app.inject({
      method: 'POST',
      url: '/api/v1/sync/push',
      headers: { authorization: `Bearer ${accessToken}` },
      payload,
    });
    expect(first.statusCode).toBe(200);
    expect(first.json().results[0].status).toBe('applied');

    const second = await app.inject({
      method: 'POST',
      url: '/api/v1/sync/push',
      headers: { authorization: `Bearer ${accessToken}` },
      payload,
    });
    expect(second.statusCode).toBe(200);
    expect(second.json().results[0].status).toBe('duplicate');
  });

  it('keeps body measurements strictly decoupled from gamification and exports LGPD data', async () => {
    const gamBefore = await app.inject({
      method: 'GET',
      url: '/api/v1/gamification/summary',
      headers: { authorization: `Bearer ${accessToken}` },
    });
    const xpBefore = gamBefore.json().level.totalXp;

    await app.inject({
      method: 'PATCH',
      url: '/api/v1/users/me/preferences',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { consentBodyMetrics: true },
    });

    const wRes = await app.inject({
      method: 'POST',
      url: '/api/v1/measurements/weight',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { weightKg: 72.4, confirmed: true },
    });
    expect(wRes.statusCode).toBe(201);

    const gamAfter = await app.inject({
      method: 'GET',
      url: '/api/v1/gamification/summary',
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(gamAfter.json().level.totalXp).toBe(xpBefore);

    const exportRes = await app.inject({
      method: 'GET',
      url: '/api/v1/users/me/export',
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(exportRes.statusCode).toBe(200);
    expect(exportRes.json().account.email).toBe(testEmail);
    expect(exportRes.json().bodyData.weightRecords.length).toBe(1);
  });

  it('issues 365-day sliding refresh tokens only for mobile clients while keeping web at 30 days', async () => {
    const webLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { email: testEmail, password: 'Password123!' },
    });
    expect(webLogin.statusCode).toBe(200);
    const [webTokenRow] = await db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, sha256Hex(webLogin.json().refreshToken)));
    const webDays = (webTokenRow!.expiresAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000);
    expect(webDays).toBeGreaterThan(28);
    expect(webDays).toBeLessThan(31);

    const mobileLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      headers: { 'x-client-platform': 'mobile' },
      payload: { email: testEmail, password: 'Password123!' },
    });
    expect(mobileLogin.statusCode).toBe(200);
    const [mobileTokenRow] = await db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, sha256Hex(mobileLogin.json().refreshToken)));
    const mobileDays = (mobileTokenRow!.expiresAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000);
    expect(mobileDays).toBeGreaterThan(360);

    // Rotation preserves the long-lived mobile TTL even if the header is omitted
    const mobileRefresh = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/refresh',
      payload: { refreshToken: mobileLogin.json().refreshToken },
    });
    expect(mobileRefresh.statusCode).toBe(200);
    const [rotatedRow] = await db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, sha256Hex(mobileRefresh.json().refreshToken)));
    const rotatedDays = (rotatedRow!.expiresAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000);
    expect(rotatedDays).toBeGreaterThan(360);
  });
});
