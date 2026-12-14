import { Router, Request, Response, NextFunction } from 'express';
import { SiteConfig } from '../models/SiteConfig';
import { About } from '../models/About';
import { Experience } from '../models/Experience';
import { Project } from '../models/Project';
import { SkillGroup } from '../models/SkillGroup';
import { Education } from '../models/Education';
import { Testimonial } from '../models/Testimonial';
import { ContactInfo } from '../models/Contact';
import { ensureUniqueWallpaperIds } from './config.routes';

const router = Router();

// GET /api/portfolio — Aggregated public bootstrap endpoint
router.get('/', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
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

    res.setHeader('Cache-Control', 'no-store');
    res.json({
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
    });
  } catch (err) {
    next(err);
  }
});

export default router;
