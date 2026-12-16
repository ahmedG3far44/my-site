import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { env } from './config/env';
import { connectDatabase } from './config/db';
import { Admin } from './models/Admin';
import { SiteConfig } from './models/SiteConfig';
import { About } from './models/About';
import { Experience } from './models/Experience';
import { Project } from './models/Project';
import { SkillGroup } from './models/SkillGroup';
import { Education } from './models/Education';
import { Testimonial } from './models/Testimonial';
import { ContactInfo } from './models/Contact';
import { AdminTheme } from './models/AdminTheme';
import { SeedState } from './models/SeedState';
import { getOrCreatePricingConfig } from './services/pricingEngine.service';
import {
  LEGACY_DEMO_PROJECT_SLUGS,
  SCRAPED_PROJECTS_SEED,
} from './data/scrapedProjectsSeed';
import {
  EXPERIENCE_SEED,
  LEGACY_DEMO_EXPERIENCE_COMPANIES,
} from './data/experienceSeed';
import { ensureUniqueWallpaperIds } from './lib/wallpaper';

const INITIAL_SEED_KEY = 'portfolio_initial_seed';

export interface SeedDatabaseOptions {
  force?: boolean;
}

export interface SeedDatabaseResult {
  seeded: boolean;
  seededAt: Date;
}

const PRESET_WALLPAPERS = [
  {
    id: 'preset-aurora',
    name: 'Midnight Aurora',
    url: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=2400&q=85',
    isPreset: true,
  },
  {
    id: 'preset-obsidian',
    name: 'Obsidian Peaks',
    url: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=2400&q=85',
    isPreset: true,
  },
  {
    id: 'preset-cyber',
    name: 'Neon Metropolis',
    url: 'https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=2400&q=85',
    isPreset: true,
  },
  {
    id: 'preset-dune',
    name: 'Twilight Dunes',
    url: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=2400&q=85',
    isPreset: true,
  },
  {
    id: 'preset-minimal-mesh',
    name: 'Deep Space Nebula',
    url: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=2400&q=85',
    isPreset: true,
  },
];

export async function seedDatabase(
  options: SeedDatabaseOptions = {}
): Promise<SeedDatabaseResult> {
  const { force = false } = options;

  const existingSeedState = await SeedState.findOne({ key: INITIAL_SEED_KEY }).lean();
  if (existingSeedState && !force) {
    console.log(
      `[seed] Portfolio data already seeded on ${new Date(existingSeedState.seededAt).toISOString()}. Skipping (pass --force to re-run).`
    );
    return {
      seeded: false,
      seededAt: new Date(existingSeedState.seededAt),
    };
  }

  // 1. Admin Account
  const adminCount = await Admin.countDocuments();
  if (adminCount === 0) {
    const passwordHash = await bcrypt.hash(env.ADMIN_PASSWORD, 12);
    await Admin.create({
      email: env.ADMIN_EMAIL.toLowerCase(),
      passwordHash,
      name: env.ADMIN_NAME,
      role: 'admin',
      refreshTokens: [],
    });
    console.log(`[seed] Created default admin: ${env.ADMIN_EMAIL}`);
  }

  // 2. Site Config
  const configCount = await SiteConfig.countDocuments();
  if (configCount === 0) {
    await SiteConfig.create({
      logoText: 'alex.sh',
      logoIcon: 'Terminal',
      logoImageUrl: '',
      username: 'alex',
      hostname: 'workstation',
      workspaceLabel: 'Portfolio OS',
      visibleSections: {
        about: true,
        experience: true,
        projects: true,
        skills: true,
        education: true,
        testimonials: true,
        quote: true,
        contact: true,
      },
      theme: {
        bgColor: '#0b101b',
        bgOpacity: 0.84,
        blurPx: 18,
        borderRadius: 16,
        accentColor: '#38bdf8',
        textColor: '#e2e8f0',
      },
      dock: {
        style: 'macos',
        position: 'bottom',
        widthMode: 'fit',
        layoutMode: 'floating',
        borderRadius: 18,
        bgColor: '#020617',
        bgOpacity: 0.75,
        blurPx: 24,
        showLabels: false,
      },
      topBar: {
        bgColor: '#020617',
        bgOpacity: 0.68,
        blurPx: 20,
        borderRadius: 0,
        paddingY: 8,
        floating: false,
        textColor: '#e2e8f0',
        showBattery: true,
        showWifi: true,
        showTemperature: true,
        temperatureText: '22°C',
        showDateTime: true,
        showTimezone: true,
        locationLabel: 'San Francisco',
      },
      seo: {
        tabTitle: 'Terminal Portfolio OS',
        faviconUrl: '',
        metaTitle: 'Terminal Portfolio OS — Full-Stack Software Engineer',
        metaDescription:
          'Interactive desktop-style terminal portfolio showcasing full-stack software engineering projects, architecture, skills, and experience.',
        keywords: [
          'Full-Stack Developer',
          'Software Engineer',
          'React',
          'TypeScript',
          'Node.js',
          'Portfolio',
        ],
        author: 'Ahmed Gafar',
        ogImageUrl: '',
        canonicalUrl: '',
        themeColor: '#020617',
        robots: 'index, follow',
        twitterCard: 'summary_large_image',
        twitterHandle: '',
      },
      activeWallpaperId: 'preset-aurora',
      wallpapers: PRESET_WALLPAPERS,
    });
    console.log('[seed] Created default SiteConfig');
  } else {
    // Ensure existing SiteConfig documents have unique wallpaper IDs & dock/topBar/seo/quote defaults
    const existing = await SiteConfig.findOne();
    if (existing) {
      await ensureUniqueWallpaperIds(existing);
    }
    if (
      existing &&
      (!existing.dock ||
        !existing.topBar ||
        !existing.seo ||
        typeof existing.visibleSections?.quote !== 'boolean')
    ) {
      await SiteConfig.updateOne(
        { _id: existing._id },
        {
          $set: {
            'visibleSections.quote':
              typeof existing.visibleSections?.quote === 'boolean'
                ? existing.visibleSections.quote
                : true,
            dock: existing.dock || {
              style: 'macos',
              position: 'bottom',
              widthMode: 'fit',
              layoutMode: 'floating',
              borderRadius: 18,
              bgColor: '#020617',
              bgOpacity: 0.75,
              blurPx: 24,
              showLabels: false,
            },
            topBar: existing.topBar || {
              bgColor: '#020617',
              bgOpacity: 0.68,
              blurPx: 20,
              borderRadius: 0,
              paddingY: 8,
              floating: false,
              textColor: '#e2e8f0',
              showBattery: true,
              showWifi: true,
              showTemperature: true,
              temperatureText: '22°C',
              showDateTime: true,
              showTimezone: true,
              locationLabel: 'San Francisco',
            },
            seo: existing.seo || {
              tabTitle: 'Terminal Portfolio OS',
              faviconUrl: '',
              metaTitle: 'Terminal Portfolio OS — Full-Stack Software Engineer',
              metaDescription:
                'Interactive desktop-style terminal portfolio showcasing full-stack software engineering projects, architecture, skills, and experience.',
              keywords: [
                'Full-Stack Developer',
                'Software Engineer',
                'React',
                'TypeScript',
                'Node.js',
                'Portfolio',
              ],
              author: 'Ahmed Gafar',
              ogImageUrl: '',
              canonicalUrl: '',
              themeColor: '#020617',
              robots: 'index, follow',
              twitterCard: 'summary_large_image',
              twitterHandle: '',
            },
          },
        }
      );
    }
  }

  // 3. About (no bio — clean Arch Neofetch specs + resume PDF + tools)
  const aboutCount = await About.countDocuments();
  const defaultAboutPayload = {
    fullName: 'Ahmed Gafar',
    jobTitle: 'Full-Stack Software Engineer',
    focusOn: 'Scalable Web Apps, Distributed APIs & Cloud DevOps',
    stack: 'TypeScript, React, Next.js, Node.js, Express, MongoDB, Docker',
    location: 'Cairo, Egypt (UTC+2)',
    availableForRemote: true,
    remoteStatusText: 'Available for remote work',
    experienceYears: '+2 yrs',
    githubUrl: 'https://github.com',
    linkedinUrl: 'https://linkedin.com',
    resumeUrl: '',
    resumeFileName: '',
    avatarUrl: '',
    monogram: 'AG',
    tools: [
      'React',
      'Next.js',
      'Node.js',
      'Express',
      'MySQL',
      'PostgreSQL',
      'MongoDB',
      'Prisma',
      'Mongoose',
      'Docker',
      'Nginx',
      'Git',
      'GitHub',
      'AWS',
      'Linux',
      'CI/CD',
      'Codex',
      'Claude Code',
      'Antigravity',
      'OpenCode',
    ],
  };

  if (aboutCount === 0) {
    await About.create(defaultAboutPayload);
    console.log('[seed] Created default About');
  } else {
    // Migrate legacy About documents and remove bio/legacy fields from DB
    const existingAbout = await About.findOne().lean() as Record<string, unknown> | null;
    if (existingAbout && (!existingAbout.fullName || 'bio' in existingAbout)) {
      await About.collection.updateOne(
        { _id: existingAbout._id as never },
        {
          $set: {
            fullName: existingAbout.fullName || defaultAboutPayload.fullName,
            jobTitle: existingAbout.jobTitle || defaultAboutPayload.jobTitle,
            focusOn: existingAbout.focusOn || defaultAboutPayload.focusOn,
            stack: existingAbout.stack || defaultAboutPayload.stack,
            location: existingAbout.location || defaultAboutPayload.location,
            availableForRemote:
              typeof existingAbout.availableForRemote === 'boolean'
                ? existingAbout.availableForRemote
                : true,
            remoteStatusText:
              existingAbout.remoteStatusText || defaultAboutPayload.remoteStatusText,
            experienceYears:
              existingAbout.experienceYears || defaultAboutPayload.experienceYears,
            githubUrl: existingAbout.githubUrl ?? defaultAboutPayload.githubUrl,
            linkedinUrl: existingAbout.linkedinUrl ?? defaultAboutPayload.linkedinUrl,
            resumeUrl: existingAbout.resumeUrl ?? '',
            resumeFileName: existingAbout.resumeFileName ?? '',
            avatarUrl: existingAbout.avatarUrl ?? '',
            monogram: existingAbout.monogram || defaultAboutPayload.monogram,
            tools:
              Array.isArray(existingAbout.tools) && existingAbout.tools.length > 0
                ? existingAbout.tools
                : defaultAboutPayload.tools,
          },
          $unset: {
            bio: '',
            headline: '',
            subheadline: '',
            status: '',
            ctaLabel: '',
            ctaSection: '',
            currentlyBuildingTitle: '',
            currentlyBuildingDesc: '',
            currentlyBuildingUrl: '',
            metrics: '',
          },
        }
      );
      console.log('[seed] Migrated About document and removed legacy bio fields');
    }
  }

  // 4. Experience (MAIM Digital Solutions & GMind)
  const existingExperiences = await Experience.find({}, { company: 1 }).lean();
  const hasOnlyLegacyDemoExperiences =
    existingExperiences.length > 0 &&
    existingExperiences.every((e) =>
      (LEGACY_DEMO_EXPERIENCE_COMPANIES as readonly string[]).includes(e.company)
    );

  if (existingExperiences.length === 0) {
    await Experience.insertMany(EXPERIENCE_SEED);
    console.log(`[seed] Created ${EXPERIENCE_SEED.length} work experiences`);
  } else if (hasOnlyLegacyDemoExperiences) {
    await Experience.deleteMany({
      company: { $in: [...LEGACY_DEMO_EXPERIENCE_COMPANIES] },
    });
    await Experience.insertMany(EXPERIENCE_SEED);
    console.log(
      `[seed] Replaced legacy demo experiences with ${EXPERIENCE_SEED.length} real work experiences`
    );
  }

  // 5. Projects (scraped from https://ahmedg3far.online)
  const existingProjects = await Project.find({}, { slug: 1 }).lean();
  const hasOnlyLegacyDemoProjects =
    existingProjects.length > 0 &&
    existingProjects.every((p) =>
      (LEGACY_DEMO_PROJECT_SLUGS as readonly string[]).includes(p.slug)
    );

  if (existingProjects.length === 0) {
    await Project.insertMany(SCRAPED_PROJECTS_SEED);
    console.log(
      `[seed] Created ${SCRAPED_PROJECTS_SEED.length} scraped projects from ahmedg3far.online`
    );
  } else if (hasOnlyLegacyDemoProjects) {
    await Project.deleteMany({ slug: { $in: [...LEGACY_DEMO_PROJECT_SLUGS] } });
    await Project.insertMany(SCRAPED_PROJECTS_SEED);
    console.log(
      `[seed] Replaced legacy demo projects with ${SCRAPED_PROJECTS_SEED.length} scraped projects from ahmedg3far.online`
    );
  }

  // 6. Skills
  const skillCount = await SkillGroup.countDocuments();
  if (skillCount === 0) {
    await SkillGroup.insertMany([
      {
        category: 'Frontend & Craft',
        icon: 'Layout',
        skills: [
          { name: 'React 19', level: 'Core' },
          { name: 'TypeScript', level: 'Core' },
          { name: 'TailwindCSS v4', level: 'Core' },
          { name: 'Next.js', level: 'Advanced' },
          { name: 'TipTap / ProseMirror', level: 'Advanced' },
          { name: 'Web Animations', level: 'Proficient' },
        ],
        order: 0,
      },
      {
        category: 'Backend & Data',
        icon: 'Server',
        skills: [
          { name: 'Node.js & Express', level: 'Core' },
          { name: 'MongoDB & Mongoose', level: 'Core' },
          { name: 'Zod Validation', level: 'Core' },
          { name: 'JWT & OAuth2', level: 'Core' },
          { name: 'PostgreSQL', level: 'Advanced' },
          { name: 'Redis & Queues', level: 'Advanced' },
        ],
        order: 1,
      },
      {
        category: 'DevOps & Tooling',
        icon: 'Cpu',
        skills: [
          { name: 'Docker', level: 'Advanced' },
          { name: 'Cloudinary Media Pipelines', level: 'Advanced' },
          { name: 'GitHub Actions CI/CD', level: 'Core' },
          { name: 'OpenTelemetry', level: 'Proficient' },
          { name: 'Linux & Shell', level: 'Advanced' },
        ],
        order: 2,
      },
    ]);
    console.log('[seed] Created default SkillGroups');
  }

  // 7. Education
  const eduCount = await Education.countDocuments();
  if (eduCount === 0) {
    await Education.insertMany([
      {
        degree: 'B.S. in Computer Science',
        institution: 'University of California, Berkeley',
        location: 'Berkeley, CA',
        startDate: '2015',
        endDate: '2019',
        description:
          '<p>Focused on <strong>Distributed Systems</strong>, Human-Computer Interaction, and Compiler Design. Teaching Assistant for Data Structures &amp; Web Architecture.</p>',
        highlights: [
          'Dean’s Honors List (6 consecutive semesters)',
          'Capstone Award: Real-time collaborative code editor over CRDTs',
        ],
        order: 0,
      },
      {
        degree: 'AWS Certified Solutions Architect – Professional',
        institution: 'Amazon Web Services',
        location: 'Credential ID: AWS-PSA-98412',
        startDate: '2023',
        endDate: '2026',
        description:
          '<p>Validated expertise in designing resilient, cost-optimized, multi-region cloud architectures and zero-trust security boundaries.</p>',
        highlights: ['Multi-region failover & edge caching specialization'],
        order: 1,
      },
    ]);
    console.log('[seed] Created default Education');
  } else {
    // Clean up legacy gpa field on existing education records
    await Education.collection.updateMany({ gpa: { $exists: true } }, { $unset: { gpa: '' } });
  }

  // 8. Testimonials
  const testCount = await Testimonial.countDocuments();
  if (testCount === 0) {
    await Testimonial.insertMany([
      {
        name: 'Maya Chen',
        role: 'VP of Engineering',
        company: 'Vercelian Labs',
        quote:
          'Alex combines rare architectural depth with an extraordinary eye for interface craft. Every system he owns ships ahead of schedule and becomes the benchmark other teams copy.',
        type: 'recommendation',
        avatarUrl:
          'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=256&q=80',
        order: 0,
      },
      {
        name: 'Daniel Kowalski',
        role: 'Principal Product Designer',
        company: 'Linearity Cloud',
        quote:
          'Working with Alex feels like cheating. You hand him a nuanced interaction concept and he comes back with a buttery-smooth, accessible implementation plus edge cases you had not even considered.',
        type: 'recommendation',
        avatarUrl:
          'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80',
        order: 1,
      },
      {
        name: 'Sophia Al-Mansoor',
        role: 'CTO & Co-Founder',
        company: 'Northstar Studio',
        quote:
          'He rebuilt our entire authentication layer and CMS pipeline in two weeks with rock-solid Zod validation, JWT refresh rotation, and zero downtime. Truly top 1% talent.',
        type: 'feedback',
        avatarUrl:
          'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80',
        order: 2,
      },
    ]);
    console.log('[seed] Created default Testimonials');
  } else {
    // Strip legacy rating field from existing Testimonial documents
    await Testimonial.collection.updateMany(
      { rating: { $exists: true } },
      { $unset: { rating: '' } }
    );
  }

  // 9. Contact Info
  const contactCount = await ContactInfo.countDocuments();
  if (contactCount === 0) {
    await ContactInfo.create({
      email: 'alex@terminal.dev',
      phone: '+1 (415) 555-0192',
      location: 'San Francisco, CA · Open to Remote',
      availabilityText: 'Available for select Staff roles, consulting & product builds',
      available: true,
      responseTime: 'Usually replies within 12–24 hours',
      socials: [
        { platform: 'github', label: 'github.com/alexrivera', url: 'https://github.com' },
        { platform: 'linkedin', label: 'linkedin.com/in/alexrivera', url: 'https://linkedin.com' },
      ],
    });
    console.log('[seed] Created default ContactInfo');
  }

  // 10. Admin Dashboard UI Themes (stored in MongoDB, not localStorage)
  const adminThemeCount = await AdminTheme.countDocuments();
  if (adminThemeCount === 0) {
    await AdminTheme.insertMany([
      {
        name: 'Midnight Sky',
        isPreset: true,
        isActive: true,
        colors: {
          bgBase: '#020617',
          bgSidebar: '#020617',
          bgCard: '#0f172a',
          bgInput: '#020617',
          borderColor: '#1e293b',
          primaryColor: '#38bdf8',
          primaryText: '#020617',
          textPrimary: '#f1f5f9',
          textMuted: '#94a3b8',
        },
      },
      {
        name: 'Emerald Console',
        isPreset: true,
        isActive: false,
        colors: {
          bgBase: '#04110e',
          bgSidebar: '#030d0a',
          bgCard: '#081d18',
          bgInput: '#04110e',
          borderColor: '#13372d',
          primaryColor: '#10b981',
          primaryText: '#022c22',
          textPrimary: '#ecfdf5',
          textMuted: '#6ee7b7',
        },
      },
      {
        name: 'Amethyst Velvet',
        isPreset: true,
        isActive: false,
        colors: {
          bgBase: '#0d0917',
          bgSidebar: '#090611',
          bgCard: '#171128',
          bgInput: '#0c0816',
          borderColor: '#2d2148',
          primaryColor: '#a855f7',
          primaryText: '#ffffff',
          textPrimary: '#f5f3ff',
          textMuted: '#c4b5fd',
        },
      },
      {
        name: 'Amber Forge',
        isPreset: true,
        isActive: false,
        colors: {
          bgBase: '#120e09',
          bgSidebar: '#0c0906',
          bgCard: '#1e1710',
          bgInput: '#110d08',
          borderColor: '#3b2e1e',
          primaryColor: '#f59e0b',
          primaryText: '#1c1205',
          textPrimary: '#fef3c7',
          textMuted: '#d6b683',
        },
      },
      {
        name: 'Crimson Obsidian',
        isPreset: true,
        isActive: false,
        colors: {
          bgBase: '#12080d',
          bgSidebar: '#0b0508',
          bgCard: '#1f0e16',
          bgInput: '#12080d',
          borderColor: '#3d1c2b',
          primaryColor: '#fb7185',
          primaryText: '#1f0810',
          textPrimary: '#fff1f2',
          textMuted: '#fda4af',
        },
      },
      {
        name: 'Nordic Frost (Light)',
        isPreset: true,
        isActive: false,
        colors: {
          bgBase: '#f1f5f9',
          bgSidebar: '#ffffff',
          bgCard: '#ffffff',
          bgInput: '#f8fafc',
          borderColor: '#cbd5e1',
          primaryColor: '#2563eb',
          primaryText: '#ffffff',
          textPrimary: '#0f172a',
          textMuted: '#475569',
        },
      },
    ]);
    console.log('[seed] Created default Admin Dashboard themes');
  }

  // 11. Regional Pricing & Dynamic Hourly Rate Configuration (single global record)
  const existingPricing = await getOrCreatePricingConfig();
  console.log(
    `[seed] Global PricingConfig ready ($${existingPricing.baseHourlyRateUsd}/hr ${existingPricing.baseCurrency}, ${existingPricing.productiveHoursPerDay}h/day, ${existingPricing.workingDaysPerWeek}d/wk)`
  );

  // Record completion in MongoDB so subsequent container restarts skip initial seeding
  const seededAt = new Date();
  await SeedState.findOneAndUpdate(
    { key: INITIAL_SEED_KEY },
    { $set: { seededAt, version: 1 } },
    { upsert: true, new: true }
  );
  console.log(`[seed] Portfolio data seeding complete (${seededAt.toISOString()})`);

  return { seeded: true, seededAt };
}

async function runSeedCli(): Promise<void> {
  const force = process.argv.includes('--force');
  await connectDatabase();
  try {
    await seedDatabase({ force });
  } finally {
    await mongoose.disconnect();
  }
}

const isDirectCliExecution =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1] &&
  /(?:^|[\\/])seed(?:\.(?:ts|js))?$/.test(process.argv[1]);

if (isDirectCliExecution) {
  runSeedCli()
    .then(() => {
      process.exit(0);
    })
    .catch((err) => {
      console.error('[seed] Failed to seed portfolio data:', err);
      process.exit(1);
    });
}
