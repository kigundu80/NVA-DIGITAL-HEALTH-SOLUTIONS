import { attachErrorHandlers, createApiApp } from '../src/server/app.ts';

if (!process.env['NODE_ENV']) {
  process.env['NODE_ENV'] = 'production';
}

const app = createApiApp({ runtime: 'vercel-serverless' });
attachErrorHandlers(app);

export default app;
