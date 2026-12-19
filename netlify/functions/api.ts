import serverless from 'serverless-http';
import { attachErrorHandlers, createApiApp } from '../../src/server/app.ts';

if (!process.env['NODE_ENV']) {
  process.env['NODE_ENV'] = 'production';
}

const app = createApiApp({ runtime: 'netlify-functions' });
attachErrorHandlers(app);

export const handler = serverless(app, {
  binary: ['application/pdf', 'application/octet-stream', 'image/*'],
});
