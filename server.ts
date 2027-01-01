import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { env, ensureRuntimeDirectories } from './server/config/env.ts';
import { getDb } from './server/config/database.ts';
import { apiRateLimiter } from './server/middleware/rateLimit.ts';
import authRoutes from './server/routes/authRoutes.ts';
import companyRoutes from './server/routes/companyRoutes.ts';
import reportRoutes from './server/routes/reportRoutes.ts';
import adminRoutes from './server/routes/adminRoutes.ts';

async function startServer(): Promise<void> {
  ensureRuntimeDirectories();
  getDb();

  const app = express();
  app.set('trust proxy', 1);

  // Restrict cross-origin requests to configured APP_URL or local preview origin.
  const allowedOrigins = new Set<string>(['http://localhost:3000', 'http://127.0.0.1:3000']);
  if (env.appUrl) {
    try {
      allowedOrigins.add(new URL(env.appUrl).origin);
    } catch {
      // Ignore malformed APP_URL.
    }
  }

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.has(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: false,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  // Baseline security headers without blocking AI Studio iframe embedding.
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  app.use('/api', apiRateLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'VeriHire API' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/companies', companyRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/admin', adminRoutes);

  // JSON error fallback for API routes.
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (env.nodeEnv !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use(
    (
      err: Error,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      console.error('Unhandled server error:', err);
      res.status(500).json({ error: 'An unexpected server error occurred.' });
    }
  );

  app.listen(env.port, '0.0.0.0', () => {
    console.log(`VeriHire server listening on http://localhost:${env.port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start VeriHire server:', err);
  process.exit(1);
});
