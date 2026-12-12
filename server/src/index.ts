import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';
import { env } from './config/env';
import { connectDatabase } from './config/db';
import { seedDatabase } from './seed';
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

// Static uploads folder (ensure PDF resumes render inline when opened in new tab)
app.use(
  '/uploads',
  express.static(path.join(process.cwd(), 'uploads'), {
    setHeaders: (res, filePath) => {
      if (filePath.toLowerCase().endsWith('.pdf')) {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'inline');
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

async function bootstrap(): Promise<void> {
  try {
    await connectDatabase();
    await seedDatabase();
    app.listen(env.PORT, () => {
      console.log(`[server] Running on http://localhost:${env.PORT}`);
    });
  } catch (err) {
    console.error('[server] Failed to start:', err);
    process.exit(1);
  }
}

bootstrap();
