import bcrypt from 'bcryptjs';
import { env } from './config/env';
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

export async function seedDatabase(): Promise<void> {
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
    // Ensure existing SiteConfig documents have dock, topBar & seo defaults
    const existing = await SiteConfig.findOne();
    if (existing && (!existing.dock || !existing.topBar || !existing.seo)) {
      await SiteConfig.updateOne(
        { _id: existing._id },
        {
          $set: {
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

  // 4. Experience
  const expCount = await Experience.countDocuments();
  if (expCount === 0) {
    await Experience.insertMany([
      {
        role: 'Staff Software Engineer',
        company: 'Vercelian Labs',
        location: 'San Francisco, CA (Hybrid)',
        startDate: 'Jan 2024',
        endDate: 'Present',
        current: true,
        description:
          '<p>Leading the developer experience and real-time deployment observability platform across 4 product squads.</p><ul><li>Redesigned the log streaming pipeline with WebSockets &amp; virtualized rendering, cutting p95 browser frame time by <strong>68%</strong>.</li><li>Authored the company-wide TypeScript + Zod API contract toolkit adopted by 18 microservices.</li></ul>',
        highlights: [
          'Reduced dashboard bundle size by 42% through modular code-splitting',
          'Mentored 6 senior engineers on system design and frontend performance',
        ],
        techStack: ['React 19', 'TypeScript', 'Node.js', 'MongoDB', 'Redis', 'Tailwind CSS'],
        order: 0,
      },
      {
        role: 'Senior Full-Stack Engineer',
        company: 'Linearity Cloud',
        location: 'Remote',
        startDate: 'Mar 2021',
        endDate: 'Dec 2023',
        current: false,
        description:
          '<p>Core engineer on the collaborative workspace engine and headless CMS API.</p><ul><li>Engineered JWT cookie-based multi-tenant auth with seamless refresh token rotation.</li><li>Shipped a block-based rich-text collaboration engine handling 12k concurrent editors.</li></ul>',
        highlights: [
          '99.98% uptime across EU and US production clusters',
          'Built zero-downtime schema migration runner for MongoDB & PostgreSQL',
        ],
        techStack: ['TypeScript', 'Express', 'React', 'GraphQL', 'Docker', 'AWS'],
        order: 1,
      },
      {
        role: 'Full-Stack Developer',
        company: 'Northstar Studio',
        location: 'Austin, TX',
        startDate: 'Jun 2019',
        endDate: 'Feb 2021',
        current: false,
        description:
          '<p>Delivered interactive web applications, custom CMS platforms, and design systems for B2B SaaS startups.</p>',
        highlights: [
          'Shipped 11 production web platforms from architecture to launch',
          'Created an accessible UI component library reused across all client apps',
        ],
        techStack: ['React', 'Node.js', 'Express', 'MongoDB', 'SCSS'],
        order: 2,
      },
    ]);
    console.log('[seed] Created default Experiences');
  }

  // 5. Projects
  const projCount = await Project.countDocuments();
  if (projCount === 0) {
    await Project.insertMany([
      {
        title: 'Nebula Trace Studio',
        slug: 'nebula-trace-studio',
        summary:
          'Real-time distributed tracing and flamegraph debugger built for high-throughput Node.js and Rust microservices.',
        content:
          '<h2>Architecture Overview</h2><p>Nebula Trace Studio ingests OpenTelemetry spans at up to <strong>120,000 events/sec</strong> and renders interactive flamegraphs directly in the browser without lag.</p><h3>Key Engineering Highlights</h3><ul><li>Custom canvas flamegraph renderer supporting smooth 60fps pan &amp; zoom</li><li>Zero-copy binary ingestion gateway written in TypeScript &amp; Rust</li><li>Role-based workspace sharing with instant permalink snapshots</li></ul><table><tbody><tr><th>Metric</th><th>Before</th><th>After</th></tr><tr><td>Query Latency (p95)</td><td>1,420ms</td><td>48ms</td></tr><tr><td>Memory Footprint</td><td>940MB</td><td>210MB</td></tr></tbody></table><blockquote><p>Adopted by 14 engineering teams to debug production latency regressions in minutes instead of hours.</p></blockquote>',
        thumbnailUrl:
          'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1400&q=85',
        videoUrl: '',
        gallery: [
          {
            url: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1400&q=85',
            caption: 'Live latency telemetry & anomaly detection panel',
          },
          {
            url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1400&q=85',
            caption: 'Distributed ingestion pipeline topology',
          },
        ],
        techTags: ['React 19', 'TypeScript', 'Node.js', 'Canvas API', 'WebSockets', 'Tailwind v4'],
        liveUrl: 'https://nebula-trace.example.com',
        repoUrl: 'https://github.com/example/nebula-trace',
        featured: true,
        year: '2026',
        order: 0,
      },
      {
        title: 'Aether Design OS',
        slug: 'aether-design-os',
        summary:
          'A multi-theme glassmorphic design token compiler and interactive component workbench for product teams.',
        content:
          '<h2>Design Tokens Meets Code</h2><p>Aether compiles Figma variables directly into CSS <code>@theme</code> tokens, React primitives, and accessibility audit reports.</p><h3>Features</h3><ol><li>Live visual token playground with WCAG contrast verification</li><li>Automated PR previews with visual diff snapshots</li><li>Zero-runtime Tailwind v4 CSS variable output</li></ol>',
        thumbnailUrl:
          'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1400&q=85',
        videoUrl: '',
        gallery: [
          {
            url: 'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=1400&q=85',
            caption: 'Token preview matrix & glass material inspector',
          },
        ],
        techTags: ['TailwindCSS v4', 'React', 'Zod', 'Express', 'Cloudinary'],
        liveUrl: 'https://aether-os.example.com',
        repoUrl: 'https://github.com/example/aether-os',
        featured: true,
        year: '2025',
        order: 1,
      },
      {
        title: 'Sentinel Auth Gateway',
        slug: 'sentinel-auth-gateway',
        summary:
          'Drop-in JWT access & rotating refresh-token authentication gateway with cookie hardening and RBAC middleware.',
        content:
          '<h2>Security First, Zero Boilerplate</h2><p>Built to eliminate fragile hand-rolled auth across Express microservices. Includes automatic refresh-token reuse detection, Zod schema validation, and audit trails.</p><pre><code>app.use("/api/admin", authenticate, authorize("admin"));</code></pre>',
        thumbnailUrl:
          'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1400&q=85',
        videoUrl: '',
        gallery: [],
        techTags: ['Express', 'TypeScript', 'JWT', 'Mongoose', 'Zod', 'Security'],
        liveUrl: 'https://sentinel-auth.example.com',
        repoUrl: 'https://github.com/example/sentinel-auth',
        featured: false,
        year: '2025',
        order: 2,
      },
    ]);
    console.log('[seed] Created default Projects');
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
}
