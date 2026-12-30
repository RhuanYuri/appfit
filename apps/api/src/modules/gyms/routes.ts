import { randomUUID } from 'node:crypto';
import { createGymSchema, haversineDistanceKm } from '@pulsofit/shared';
import { and, asc, desc, eq, or } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { db } from '../../db/client.js';
import { gymChains, gyms, userFavoriteGyms, workoutSessions } from '../../db/schema.js';
import { AppError, requireAuth } from '../../plugins/auth.js';
import { awardXpAndCheck } from '../gamification/service.js';

export async function gymsRoutes(app: FastifyInstance) {
  app.get(
    '/gyms',
    {
      preHandler: requireAuth,
      schema: { tags: ['Gyms'], summary: 'Listar e buscar academias (Selfit e locais manuais)' },
    },
    async (request) => {
      const userId = request.authUser!.id;
      const q = request.query as {
        q?: string;
        city?: string;
        neighborhood?: string;
        lat?: string;
        lng?: string;
      };

      const rows = await db
        .select({
          id: gyms.id,
          chainId: gyms.chainId,
          chainName: gymChains.name,
          chainSlug: gymChains.slug,
          slug: gyms.slug,
          name: gyms.name,
          address: gyms.address,
          neighborhood: gyms.neighborhood,
          city: gyms.city,
          state: gyms.state,
          zipCode: gyms.zipCode,
          latitude: gyms.latitude,
          longitude: gyms.longitude,
          openingHours: gyms.openingHours,
          source: gyms.source,
          sourceUrl: gyms.sourceUrl,
          lastVerifiedAt: gyms.lastVerifiedAt,
          isCustom: gyms.isCustom,
          isHomeLocation: gyms.isHomeLocation,
        })
        .from(gyms)
        .leftJoin(gymChains, eq(gyms.chainId, gymChains.id))
        .where(or(eq(gyms.isCustom, false), eq(gyms.createdByUserId, userId)))
        .orderBy(asc(gyms.name));

      const favs = await db
        .select()
        .from(userFavoriteGyms)
        .where(eq(userFavoriteGyms.userId, userId));
      const favMap = new Map(favs.map((f) => [f.gymId, f]));

      const userLat = q.lat ? Number(q.lat) : null;
      const userLng = q.lng ? Number(q.lng) : null;

      let items = rows.map((g) => {
        const fav = favMap.get(g.id);
        const distanceKm =
          userLat !== null &&
          userLng !== null &&
          !Number.isNaN(userLat) &&
          !Number.isNaN(userLng) &&
          g.latitude !== null &&
          g.longitude !== null
            ? haversineDistanceKm(userLat, userLng, g.latitude, g.longitude)
            : null;
        return {
          ...g,
          isFavorite: Boolean(fav),
          isPrimaryFavorite: Boolean(fav?.isPrimary),
          distanceKm,
        };
      });

      if (q.q && q.q.trim()) {
        const needle = q.q.trim().toLowerCase();
        items = items.filter(
          (g) =>
            g.name.toLowerCase().includes(needle) ||
            (g.neighborhood ?? '').toLowerCase().includes(needle) ||
            (g.address ?? '').toLowerCase().includes(needle),
        );
      }

      if (q.neighborhood) {
        const n = q.neighborhood.toLowerCase();
        items = items.filter((g) => (g.neighborhood ?? '').toLowerCase().includes(n));
      }

      if (userLat !== null && userLng !== null) {
        items.sort((a, b) => {
          if (a.isPrimaryFavorite !== b.isPrimaryFavorite) return a.isPrimaryFavorite ? -1 : 1;
          if (a.distanceKm !== null && b.distanceKm !== null) return a.distanceKm - b.distanceKm;
          return a.name.localeCompare(b.name);
        });
      }

      return { items };
    },
  );

  app.post(
    '/gyms',
    {
      preHandler: requireAuth,
      schema: { tags: ['Gyms'], summary: 'Cadastrar academia manual ou local (ex.: Casa)' },
    },
    async (request, reply) => {
      const userId = request.authUser!.id;
      const body = createGymSchema.parse(request.body);

      const [created] = await db
        .insert(gyms)
        .values({
          id: randomUUID(),
          name: body.name,
          address: body.address ?? null,
          neighborhood: body.neighborhood ?? null,
          city: body.city,
          state: body.state,
          zipCode: body.zipCode ?? null,
          latitude: body.latitude ?? null,
          longitude: body.longitude ?? null,
          source: body.isHomeLocation ? 'user-home' : 'user-manual',
          isCustom: true,
          isHomeLocation: body.isHomeLocation,
          createdByUserId: userId,
        })
        .returning();

      return reply.status(201).send({ gym: created });
    },
  );

  app.post(
    '/gyms/:id/favorite',
    {
      preHandler: requireAuth,
      schema: { tags: ['Gyms'], summary: 'Favoritar ou definir academia principal' },
    },
    async (request) => {
      const userId = request.authUser!.id;
      const { id } = request.params as { id: string };
      const body = (request.body ?? {}) as { favorite?: boolean; isPrimary?: boolean };

      const [gym] = await db.select({ id: gyms.id }).from(gyms).where(eq(gyms.id, id));
      if (!gym) throw new AppError(404, 'Academia não encontrada.', 'NOT_FOUND');

      const [existing] = await db
        .select()
        .from(userFavoriteGyms)
        .where(and(eq(userFavoriteGyms.userId, userId), eq(userFavoriteGyms.gymId, id)));

      const shouldFav = body.favorite ?? !existing;

      if (!shouldFav) {
        await db
          .delete(userFavoriteGyms)
          .where(and(eq(userFavoriteGyms.userId, userId), eq(userFavoriteGyms.gymId, id)));
        return { isFavorite: false, isPrimary: false };
      }

      if (body.isPrimary) {
        await db
          .update(userFavoriteGyms)
          .set({ isPrimary: false })
          .where(eq(userFavoriteGyms.userId, userId));
      }

      await db
        .insert(userFavoriteGyms)
        .values({
          userId,
          gymId: id,
          isPrimary: body.isPrimary ?? true,
        })
        .onConflictDoUpdate({
          target: [userFavoriteGyms.userId, userFavoriteGyms.gymId],
          set: { isPrimary: body.isPrimary ?? true },
        });

      await awardXpAndCheck({
        userId,
        actionCode: 'feature_explored',
        referenceId: 'favorite-gym',
      });

      return { isFavorite: true, isPrimary: body.isPrimary ?? true };
    },
  );

  app.get(
    '/gyms/:id/sessions',
    {
      preHandler: requireAuth,
      schema: { tags: ['Gyms'], summary: 'Histórico de sessões do usuário nesta academia' },
    },
    async (request) => {
      const userId = request.authUser!.id;
      const { id } = request.params as { id: string };

      const items = await db
        .select()
        .from(workoutSessions)
        .where(and(eq(workoutSessions.userId, userId), eq(workoutSessions.gymId, id)))
        .orderBy(desc(workoutSessions.startedAt));

      return { items };
    },
  );
}
