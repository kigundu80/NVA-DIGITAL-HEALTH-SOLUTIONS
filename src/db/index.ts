import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export const createPool = () => {
  if (!global._postgresPool) {
    const connectionString = process.env['DATABASE_URL']?.trim() || undefined;
    const dbSslEnv = process.env['DB_SSL']?.trim().toLowerCase();
    const isServerless = Boolean(process.env['NETLIFY'] || process.env['VERCEL']);
    const useSsl =
      dbSslEnv === 'true' ||
      (dbSslEnv !== 'false' &&
        Boolean(
          connectionString &&
            (/sslmode=(require|verify-ca|verify-full|prefer)/i.test(connectionString) ||
              !/localhost|127\.0\.0\.1/i.test(connectionString)),
        ));

    global._postgresPool = new Pool({
      ...(connectionString
        ? { connectionString }
        : {
            host: process.env['SQL_HOST'],
            port: process.env['SQL_PORT'] ? Number(process.env['SQL_PORT']) : undefined,
            user: process.env['SQL_USER'],
            password: process.env['SQL_PASSWORD'],
            database: process.env['SQL_DB_NAME'],
          }),
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
      max: Number(process.env['DB_POOL_MAX'] || (isServerless ? 5 : 15)),
      idleTimeoutMillis: isServerless ? 10000 : 30000,
      connectionTimeoutMillis: 15000,
    });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

export const pool = createPool();
export const db = drizzle(pool, { schema });
