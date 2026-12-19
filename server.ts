import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { pool } from './src/db/index.ts';
import { attachErrorHandlers, createApiApp } from './src/server/app.ts';

const PORT = Number(process.env['PORT'] || 3000);
const isProduction = process.env['NODE_ENV'] === 'production';

async function startServer() {
  const app = createApiApp({ runtime: 'node' });

  if (isProduction) {
    const distDir = path.resolve(process.cwd(), 'dist');
    const distAssetsDir = path.join(distDir, 'assets');
    if (fs.existsSync(distAssetsDir)) {
      app.use('/assets', express.static(distAssetsDir, { maxAge: '1y', immutable: true }));
    }
    app.use(express.static(distDir, { maxAge: '1d', index: false }));
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  attachErrorHandlers(app);

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `NVA Digital Health Solutions (${isProduction ? 'production' : 'development'}) listening on http://0.0.0.0:${PORT}`,
    );
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}; shutting down NVA server gracefully...`);
    server.close(async () => {
      try {
        await pool.end();
      } catch (err) {
        console.error('Error draining PostgreSQL pool:', err);
      }
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
