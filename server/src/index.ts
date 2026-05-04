import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import testRoutes from './routes/test.routes';
import meRoutes from './routes/me.routes';
import usersRoutes from './routes/users.routes';
import projectsRoutes from './routes/projects.routes';
import inspectionsRoutes from './routes/inspections.routes';
import analyticsRoutes from './routes/analytics.routes';
import reportsRoutes from './routes/reports.routes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

/**
 * ✅ CORS CONFIG (DEV + PROD SAFE)
 */
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  process.env.FRONTEND_URL, // will be set in Render later
];

app.use(
  cors({
    origin: function (origin, callback) {
      // allow tools like Postman / curl (no origin)
      if (!origin) return callback(null, true);

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      } else {
        console.error('❌ Blocked by CORS:', origin);
        return callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  })
);

app.use(express.json());

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'inspectpro-admin-api',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/test', testRoutes);
app.use('/api/me', meRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/projects', projectsRoutes);
app.use('/api/inspections', inspectionsRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/reports', reportsRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
  console.log(`   Health: /api/health`);
  console.log(`   Me: /api/me`);
  console.log(`   Users: /api/users`);
  console.log(`   Projects: /api/projects`);
  console.log(`   Inspections: /api/inspections`);
  console.log(`   Analytics: /api/analytics`);
  console.log(`   Reports: /api/reports`);
});