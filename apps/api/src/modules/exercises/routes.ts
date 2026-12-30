import { createExerciseSchema } from '@pulsofit/shared';
import { and, asc, eq, ilike, inArray, or } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { db } from '../../db/client.js';
import { exerciseMuscleGroups, exercises, muscleGroups } from '../../db/schema.js';
import { AppError, requireAuth } from '../../plugins/auth.js';
import { unlockAchievement } from '../gamification/service.js';

export async function exercisesRoutes(app: FastifyInstance) {
  app.get(
    '/exercises/muscle-groups',
    { schema: { tags: ['Exercises'], summary: 'Listar grupos musculares' } },
    async () => {
      const items = await db.select().from(muscleGroups).orderBy(asc(muscleGroups.name));
      return { items };
    },
  );

  app.get(
    '/exercises',
    { preHandler: requireAuth, schema: { tags: ['Exercises'], summary: 'Buscar exercícios' } },
    async (request) => {
      const userId = request.authUser!.id;
      const query = request.query as {
        q?: string;
        category?: string;
        equipment?: string;
        muscleGroup?: string;
        scope?: 'all' | 'mine';
      };

      const conditions = [
        query.scope === 'mine'
          ? eq(exercises.createdByUserId, userId)
          : or(eq(exercises.isPublic, true), eq(exercises.createdByUserId, userId)),
      ];

      if (query.category) {
        conditions.push(eq(exercises.category, query.category));
      }
      if (query.equipment) {
        conditions.push(ilike(exercises.equipment, `%${query.equipment}%`));
      }

      const rows = await db
        .select()
        .from(exercises)
        .where(and(...conditions))
        .orderBy(asc(exercises.name));

      const exerciseIds = rows.map((r) => r.id);
      const muscleLinks =
        exerciseIds.length > 0
          ? await db
              .select({
                exerciseId: exerciseMuscleGroups.exerciseId,
                role: exerciseMuscleGroups.role,
                slug: muscleGroups.slug,
                name: muscleGroups.name,
              })
              .from(exerciseMuscleGroups)
              .innerJoin(muscleGroups, eq(exerciseMuscleGroups.muscleGroupId, muscleGroups.id))
              .where(inArray(exerciseMuscleGroups.exerciseId, exerciseIds))
          : [];

      const byExercise = new Map<
        string,
        { primary: Array<{ slug: string; name: string }>; secondary: Array<{ slug: string; name: string }> }
      >();

      for (const link of muscleLinks) {
        const current = byExercise.get(link.exerciseId) ?? { primary: [], secondary: [] };
        if (link.role === 'primary') {
          current.primary.push({ slug: link.slug, name: link.name });
        } else {
          current.secondary.push({ slug: link.slug, name: link.name });
        }
        byExercise.set(link.exerciseId, current);
      }

      let enriched = rows.map((r) => {
        const muscles = byExercise.get(r.id) ?? { primary: [], secondary: [] };
        return {
          ...r,
          primaryMuscles: muscles.primary,
          secondaryMuscles: muscles.secondary,
        };
      });

      if (query.q && query.q.trim()) {
        const needle = query.q.trim().toLowerCase();
        enriched = enriched.filter((ex) => {
          const inName = ex.name.toLowerCase().includes(needle);
          const inAlt = ex.alternativeNames.some((a) => a.toLowerCase().includes(needle));
          const inEquip = ex.equipment.toLowerCase().includes(needle);
          const inMuscle =
            ex.primaryMuscles.some((m) => m.name.toLowerCase().includes(needle)) ||
            ex.secondaryMuscles.some((m) => m.name.toLowerCase().includes(needle));
          return inName || inAlt || inEquip || inMuscle;
        });
      }

      if (query.muscleGroup) {
        const target = query.muscleGroup.toLowerCase();
        enriched = enriched.filter(
          (ex) =>
            ex.primaryMuscles.some((m) => m.slug === target || m.name.toLowerCase().includes(target)) ||
            ex.secondaryMuscles.some((m) => m.slug === target || m.name.toLowerCase().includes(target)),
        );
      }

      return { items: enriched };
    },
  );

  app.post(
    '/exercises',
    {
      preHandler: requireAuth,
      schema: { tags: ['Exercises'], summary: 'Cadastrar exercício personalizado privado' },
    },
    async (request, reply) => {
      const userId = request.authUser!.id;
      const body = createExerciseSchema.parse(request.body);

      const allMuscles = await db.select().from(muscleGroups);
      const slugMap = new Map(allMuscles.map((m) => [m.slug, m.id]));

      const [created] = await db
        .insert(exercises)
        .values({
          name: body.name,
          alternativeNames: body.alternativeNames,
          description: body.description,
          instructions: body.instructions,
          category: body.category,
          equipment: body.equipment,
          trackingType: body.trackingType,
          mediaUrl: body.mediaUrl ?? null,
          isPublic: false, // Sempre privado por padrão
          createdByUserId: userId,
        })
        .returning();

      const links: Array<{ exerciseId: string; muscleGroupId: string; role: string }> = [];
      for (const s of body.primaryMuscleSlugs) {
        const id = slugMap.get(s);
        if (id && created) links.push({ exerciseId: created.id, muscleGroupId: id, role: 'primary' });
      }
      for (const s of body.secondaryMuscleSlugs) {
        const id = slugMap.get(s);
        if (id && created) links.push({ exerciseId: created.id, muscleGroupId: id, role: 'secondary' });
      }

      if (links.length > 0) {
        await db.insert(exerciseMuscleGroups).values(links).onConflictDoNothing();
      }

      await unlockAchievement(userId, 'first_custom_exercise');

      return reply.status(201).send({
        exercise: {
          ...created,
          primaryMuscles: body.primaryMuscleSlugs.map((slug) => ({
            slug,
            name: allMuscles.find((m) => m.slug === slug)?.name ?? slug,
          })),
          secondaryMuscles: body.secondaryMuscleSlugs.map((slug) => ({
            slug,
            name: allMuscles.find((m) => m.slug === slug)?.name ?? slug,
          })),
        },
      });
    },
  );

  app.delete(
    '/exercises/:id',
    {
      preHandler: requireAuth,
      schema: { tags: ['Exercises'], summary: 'Excluir exercício personalizado próprio' },
    },
    async (request) => {
      const userId = request.authUser!.id;
      const { id } = request.params as { id: string };
      const [deleted] = await db
        .delete(exercises)
        .where(and(eq(exercises.id, id), eq(exercises.createdByUserId, userId)))
        .returning({ id: exercises.id });

      if (!deleted) {
        throw new AppError(404, 'Exercício personalizado não encontrado.', 'NOT_FOUND');
      }
      return { ok: true };
    },
  );
}
