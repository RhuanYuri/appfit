import { ACHIEVEMENT_CATALOG } from '@pulsofit/shared';
import { eq } from 'drizzle-orm';
import { db, pool } from './client.js';
import {
  achievements,
  exerciseMuscleGroups,
  exercises,
  gymChains,
  gyms,
  muscleGroups,
} from './schema.js';
import { EXERCISES_SEED, MUSCLE_GROUPS_SEED } from './seeds/exercises.data.js';
import { SELFIT_SAO_LUIS_GYMS } from './seeds/selfit-gyms.data.js';

export async function runSeed() {
  console.log('Seeding muscle groups...');
  const muscleMap = new Map<string, string>();
  for (const mg of MUSCLE_GROUPS_SEED) {
    const [row] = await db
      .insert(muscleGroups)
      .values({ slug: mg.slug, name: mg.name })
      .onConflictDoUpdate({
        target: muscleGroups.slug,
        set: { name: mg.name },
      })
      .returning({ id: muscleGroups.id, slug: muscleGroups.slug });
    if (row) muscleMap.set(row.slug, row.id);
  }

  console.log(`Seeding ${EXERCISES_SEED.length} PT-BR exercises...`);
  for (const ex of EXERCISES_SEED) {
    const [inserted] = await db
      .insert(exercises)
      .values({
        slug: ex.slug,
        name: ex.name,
        alternativeNames: ex.alternativeNames,
        description: ex.description,
        instructions: ex.instructions,
        category: ex.category,
        equipment: ex.equipment,
        trackingType: ex.trackingType,
        isPublic: true,
        createdByUserId: null,
      })
      .onConflictDoUpdate({
        target: exercises.slug,
        set: {
          name: ex.name,
          alternativeNames: ex.alternativeNames,
          description: ex.description,
          instructions: ex.instructions,
          category: ex.category,
          equipment: ex.equipment,
          trackingType: ex.trackingType,
          isPublic: true,
          updatedAt: new Date(),
        },
      })
      .returning({ id: exercises.id });

    if (inserted) {
      await db
        .delete(exerciseMuscleGroups)
        .where(eq(exerciseMuscleGroups.exerciseId, inserted.id));

      const links: Array<{ exerciseId: string; muscleGroupId: string; role: string }> = [];
      for (const m of ex.primaryMuscles) {
        const mgId = muscleMap.get(m);
        if (mgId) links.push({ exerciseId: inserted.id, muscleGroupId: mgId, role: 'primary' });
      }
      for (const m of ex.secondaryMuscles) {
        const mgId = muscleMap.get(m);
        if (mgId) links.push({ exerciseId: inserted.id, muscleGroupId: mgId, role: 'secondary' });
      }
      if (links.length > 0) {
        await db.insert(exerciseMuscleGroups).values(links).onConflictDoNothing();
      }
    }
  }

  console.log('Seeding gym chains and verified Selfit São Luís units...');
  const [selfitChain] = await db
    .insert(gymChains)
    .values({
      slug: 'selfit',
      name: 'Selfit Academias',
      website: 'https://www.selfitacademias.com.br',
    })
    .onConflictDoUpdate({
      target: gymChains.slug,
      set: { name: 'Selfit Academias', website: 'https://www.selfitacademias.com.br' },
    })
    .returning({ id: gymChains.id });

  for (const unit of SELFIT_SAO_LUIS_GYMS) {
    await db
      .insert(gyms)
      .values({
        chainId: selfitChain?.id ?? null,
        slug: unit.slug,
        name: unit.name,
        address: unit.address,
        neighborhood: unit.neighborhood,
        city: unit.city,
        state: unit.state,
        zipCode: unit.zipCode,
        latitude: unit.latitude,
        longitude: unit.longitude,
        openingHours: unit.openingHours,
        source: unit.source,
        sourceUrl: unit.sourceUrl,
        lastVerifiedAt: new Date(unit.lastVerifiedAt),
        isCustom: false,
        isHomeLocation: false,
        createdByUserId: null,
      })
      .onConflictDoUpdate({
        target: gyms.slug,
        set: {
          name: unit.name,
          address: unit.address,
          neighborhood: unit.neighborhood,
          city: unit.city,
          state: unit.state,
          zipCode: unit.zipCode,
          latitude: unit.latitude,
          longitude: unit.longitude,
          openingHours: unit.openingHours,
          source: unit.source,
          sourceUrl: unit.sourceUrl,
          lastVerifiedAt: new Date(unit.lastVerifiedAt),
        },
      });
  }

  console.log('Seeding achievements catalog...');
  for (const ach of ACHIEVEMENT_CATALOG) {
    await db
      .insert(achievements)
      .values({
        code: ach.code,
        title: ach.title,
        description: ach.description,
        category: ach.category,
        icon: ach.icon,
      })
      .onConflictDoUpdate({
        target: achievements.code,
        set: {
          title: ach.title,
          description: ach.description,
          category: ach.category,
          icon: ach.icon,
        },
      });
  }

  console.log('Seed finished successfully!');
}

const isDirectRun = process.argv[1]?.endsWith('seed.ts') || process.argv[1]?.endsWith('seed.js');
if (isDirectRun) {
  runSeed()
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await pool.end();
    });
}
