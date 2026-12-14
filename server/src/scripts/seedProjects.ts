import mongoose from 'mongoose';
import { connectDatabase } from '../config/db';
import { Project } from '../models/Project';
import { Experience } from '../models/Experience';
import {
  LEGACY_DEMO_PROJECT_SLUGS,
  SCRAPED_PROJECTS_SEED,
} from '../data/scrapedProjectsSeed';
import {
  EXPERIENCE_SEED,
  LEGACY_DEMO_EXPERIENCE_COMPANIES,
} from '../data/experienceSeed';
import { experienceSchema, projectSchema } from '../schemas/validation';

/**
 * Standalone CLI seeder for Ahmed Gafar's scraped projects & work experience.
 *
 * Usage:
 *   npm run seed:projects          -> Upserts/adds all 9 scraped projects & 3 real experiences (removes legacy demo entries)
 *   npm run seed:projects:replace  -> Replaces ALL existing projects and experiences in MongoDB with the seed data
 */
async function run(): Promise<void> {
  const replaceAll = process.argv.includes('--replace');

  // Validate every project & experience record against Zod schemas before touching the DB
  for (const item of SCRAPED_PROJECTS_SEED) {
    const parsed = projectSchema.safeParse(item);
    if (!parsed.success) {
      console.error(
        `[seed] Project validation failed for "${item.slug}":`,
        parsed.error.flatten().fieldErrors
      );
      process.exit(1);
    }
  }

  for (const exp of EXPERIENCE_SEED) {
    const parsed = experienceSchema.safeParse(exp);
    if (!parsed.success) {
      console.error(
        `[seed] Experience validation failed for "${exp.role} @ ${exp.company}":`,
        parsed.error.flatten().fieldErrors
      );
      process.exit(1);
    }
  }

  await connectDatabase();

  if (replaceAll) {
    const deletedProjects = await Project.deleteMany({});
    await Project.insertMany(SCRAPED_PROJECTS_SEED);

    const deletedExperiences = await Experience.deleteMany({});
    await Experience.insertMany(EXPERIENCE_SEED);

    console.log(
      `[seed] Replaced ${deletedProjects.deletedCount ?? 0} projects with ${SCRAPED_PROJECTS_SEED.length} scraped projects, and ${deletedExperiences.deletedCount ?? 0} experiences with ${EXPERIENCE_SEED.length} real experiences.`
    );
  } else {
    // Projects upsert
    const legacyProjectsRemoved = await Project.deleteMany({
      slug: { $in: [...LEGACY_DEMO_PROJECT_SLUGS] },
    });

    let projInserted = 0;
    let projUpdated = 0;
    for (const item of SCRAPED_PROJECTS_SEED) {
      const existing = await Project.findOne({ slug: item.slug });
      if (existing) {
        await Project.updateOne({ _id: existing._id }, { $set: item });
        projUpdated += 1;
      } else {
        await Project.create(item);
        projInserted += 1;
      }
    }

    // Experience upsert (removes legacy demo companies, upserts real roles by role + company)
    const legacyExpRemoved = await Experience.deleteMany({
      company: { $in: [...LEGACY_DEMO_EXPERIENCE_COMPANIES] },
    });

    let expInserted = 0;
    let expUpdated = 0;
    for (const exp of EXPERIENCE_SEED) {
      const existing = await Experience.findOne({ role: exp.role, company: exp.company });
      if (existing) {
        await Experience.updateOne({ _id: existing._id }, { $set: exp });
        expUpdated += 1;
      } else {
        await Experience.create(exp);
        expInserted += 1;
      }
    }

    console.log(
      `[seed] Projects: ${projInserted} inserted, ${projUpdated} updated, ${legacyProjectsRemoved.deletedCount ?? 0} legacy removed.`
    );
    console.log(
      `[seed] Experiences: ${expInserted} inserted, ${expUpdated} updated, ${legacyExpRemoved.deletedCount ?? 0} legacy removed.`
    );
  }

  await mongoose.disconnect();
}

run().catch(async (err) => {
  console.error('[seed] Failed:', err);
  try {
    await mongoose.disconnect();
  } catch {
    // ignore disconnect errors
  }
  process.exit(1);
});
