import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';
import { env } from './config/env';
import { errorHandler } from './middleware/validate';

import authRoutes from './routes/auth.routes';
import portfolioRoutes from './routes/portfolio.routes';
import configRoutes from './routes/config.routes';
import aboutRoutes from './routes/about.routes';
import projectsRoutes from './routes/projects.routes';
import experiencesRoutes from './routes/experiences.routes';
import skillsRoutes from './routes/skills.routes';
import educationRoutes from './routes/education.routes';
import testimonialsRoutes from './routes/testimonials.routes';
import contactRoutes from './routes/contact.routes';
import uploadsRoutes from './routes/uploads.routes';
import adminThemesRoutes from './routes/adminThemes.routes';
import pricingRoutes from './routes/pricing.routes';
import quotationsRoutes from './routes/quotations.routes';

export function createApp(): express.Express {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = env.CLIENT_URL.split(',').map((origin) => origin.trim());

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(null, true); // Allow localhost variants during dev
        }
      },
      credentials: true,
      exposedHeaders: ['Authorization', 'x-access-token'],
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Static uploads folder (ensure PDF renders inline and Word docs have proper MIME types)
  app.use(
    '/uploads',
    express.static(path.join(process.cwd(), 'uploads'), {
      setHeaders: (res, filePath) => {
        const lower = filePath.toLowerCase();
        if (lower.endsWith('.pdf')) {
          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', 'inline');
        } else if (lower.endsWith('.doc')) {
          res.setHeader('Content-Type', 'application/msword');
        } else if (lower.endsWith('.docx')) {
          res.setHeader(
            'Content-Type',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
          );
        }
      },
    })
  );

  // Unified API Router (mounted at both /api/v1 and /api for Docker Nginx + local Vite dev)
  const apiRouter = express.Router();

  apiRouter.get('/health', (_req, res) => {
    res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
  });

  apiRouter.use('/auth', authRoutes);
  apiRouter.use('/portfolio', portfolioRoutes);
  apiRouter.use('/config', configRoutes);
  apiRouter.use('/about', aboutRoutes);
  apiRouter.use('/projects', projectsRoutes);
  apiRouter.use('/experiences', experiencesRoutes);
  apiRouter.use('/skills', skillsRoutes);
  apiRouter.use('/education', educationRoutes);
  apiRouter.use('/testimonials', testimonialsRoutes);
  apiRouter.use('/contact', contactRoutes);
  apiRouter.use('/uploads', uploadsRoutes);
  apiRouter.use('/admin-themes', adminThemesRoutes);
  apiRouter.use('/pricing', pricingRoutes);
  apiRouter.use('/quotations', quotationsRoutes);

  app.use('/api/v1', apiRouter);
  app.use('/api', apiRouter);

  // 404 Handler
  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      code: 'NOT_FOUND',
      message: 'API endpoint not found.',
    });
  });

  // Central Error Handler
  app.use(errorHandler);

  return app;
}
