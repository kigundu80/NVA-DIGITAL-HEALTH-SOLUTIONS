import express, { type NextFunction, type Request, type Response } from 'express';
import { pool } from '../db/index.ts';
import { apiGeneralLimiter, apiMutationLimiter } from '../middleware/rateLimit.ts';
import { platformRouter } from './routes/platform.ts';
import { hmsRouter } from './routes/hms.ts';
import { clinicalRouter } from './routes/clinical.ts';
import { pharmacyBillingRouter } from './routes/pharmacyBilling.ts';
import { ecosystemRouter } from './routes/ecosystem.ts';

function getAllowedOrigins(): Set<string> {
  const origins = new Set<string>();
  const add = (raw?: string) => {
    if (!raw) return;
    for (const part of raw.split(',')) {
      const cleaned = part.trim().replace(/\/+$/, '');
      if (!cleaned) continue;
      try {
        origins.add(new URL(cleaned).origin);
      } catch {
        origins.add(cleaned);
      }
    }
  };
  add(process.env['APP_URL']);
  add(process.env['URL']);
  add(process.env['DEPLOY_PRIME_URL']);
  if (process.env['VERCEL_URL']) {
    add(`https://${process.env['VERCEL_URL']}`);
  }
  add(process.env['ALLOWED_ORIGINS']);
  add('https://kigundu80.github.io');
  return origins;
}

export function createApiApp(options?: { runtime?: string }) {
  const isProduction = process.env['NODE_ENV'] === 'production';
  const runtime =
    options?.runtime ||
    (process.env['NETLIFY'] ? 'netlify-functions' : process.env['VERCEL'] ? 'vercel-serverless' : 'node');

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Normalize serverless function mount paths (e.g. /.netlify/functions/api/health -> /api/health)
  app.use((req, _res, next) => {
    if (req.url.startsWith('/.netlify/functions/api')) {
      const stripped = req.url.slice('/.netlify/functions/api'.length);
      req.url = stripped.startsWith('/') || stripped.startsWith('?') ? `/api${stripped}` : `/api/${stripped}`;
    }
    next();
  });

  // Security headers compatible with embedded, CDN, and standalone HTTPS deployments
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(self), geolocation=()');
    if (isProduction) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  // Configurable strict CORS (supports split static frontend + hosted backend API without wildcard '*')
  const allowedOrigins = getAllowedOrigins();
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin) {
      const host = req.headers['x-forwarded-host'] || req.headers.host;
      const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
      const selfOrigin = host ? `${proto.split(',')[0].trim()}://${String(host).split(',')[0].trim()}` : '';

      if (origin === selfOrigin || allowedOrigins.has(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
        res.setHeader(
          'Access-Control-Allow-Headers',
          'Authorization, Content-Type, X-NVA-Preview-Role, X-NVA-Preview-Facility, X-Requested-With',
        );
        res.setHeader('Access-Control-Max-Age', '86400');
      }
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', async (_req, res) => {
    const hasDbConfig = Boolean(process.env['DATABASE_URL']?.trim() || process.env['SQL_HOST']?.trim());
    if (!hasDbConfig) {
      res.status(503).json({
        status: 'degraded',
        service: 'NVA Digital Health Solutions',
        database: 'unconfigured',
        mode: isProduction ? 'production' : 'development',
        runtime,
      });
      return;
    }
    try {
      await pool.query('SELECT 1');
      res.json({
        status: 'ok',
        service: 'NVA Digital Health Solutions',
        database: 'connected',
        mode: isProduction ? 'production' : 'development',
        runtime,
        uptimeSec: Math.round(process.uptime()),
      });
    } catch (err) {
      console.error('Health check DB probe failed:', err);
      res.status(503).json({
        status: 'degraded',
        service: 'NVA Digital Health Solutions',
        database: 'unavailable',
        mode: isProduction ? 'production' : 'development',
        runtime,
      });
    }
  });

  app.use('/api', apiGeneralLimiter);
  app.use('/api', (req, res, next) => {
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      apiMutationLimiter(req, res, next);
      return;
    }
    next();
  });

  app.use('/api', platformRouter);
  app.use('/api', hmsRouter);
  app.use('/api', clinicalRouter);
  app.use('/api', pharmacyBillingRouter);
  app.use('/api', ecosystemRouter);

  // Unknown API endpoints return JSON 404 instead of SPA HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Requested API endpoint does not exist.' });
  });

  return app;
}

export function attachErrorHandlers(app: express.Express) {
  const isProduction = process.env['NODE_ENV'] === 'production';

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Invalid JSON request payload.' });
      return;
    }
    console.error('Unhandled Express error:', err);
    if (!res.headersSent) {
      res.status(err?.status || 500).json({
        error: isProduction ? 'Internal server error.' : err?.message || 'Internal server error.',
      });
    }
  });
}
