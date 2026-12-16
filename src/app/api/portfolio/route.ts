import { NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { SiteConfig } from '@/models/SiteConfig';
import { About } from '@/models/About';
import { Experience } from '@/models/Experience';
import { Project } from '@/models/Project';
import { SkillGroup } from '@/models/SkillGroup';
import { Education } from '@/models/Education';
import { Testimonial } from '@/models/Testimonial';
import { ContactInfo } from '@/models/Contact';
import { ensureUniqueWallpaperIds } from '@/lib/wallpaper';
import { handleApiError } from '@/lib/api';

// GET /api/portfolio — Aggregated public bootstrap endpoint
export async function GET() {
  try {
    await ensureDatabaseReady();

    const [configDoc, about, experiences, projects, skills, education, testimonials, contact] =
      await Promise.all([
        SiteConfig.findOne(),
        About.findOne().lean(),
        Experience.find().sort({ order: 1, createdAt: -1 }).lean(),
        Project.find().sort({ order: 1, createdAt: -1 }).lean(),
        SkillGroup.find().sort({ order: 1, createdAt: 1 }).lean(),
        Education.find().sort({ order: 1, createdAt: -1 }).lean(),
        Testimonial.find().sort({ order: 1, createdAt: -1 }).lean(),
        ContactInfo.findOne().lean(),
      ]);

    await ensureUniqueWallpaperIds(configDoc);
    const config = configDoc ? configDoc.toObject() : null;

    return NextResponse.json(
      {
        success: true,
        data: {
          config,
          about,
          experiences,
          projects,
          skills,
          education,
          testimonials,
          contact,
        },
      },
      {
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
