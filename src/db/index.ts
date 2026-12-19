import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

const TRANSIENT_PG_CODES = new Set([
  '57P01', // admin_shutdown (e.g. scale-to-zero / restart)
  '57P02', // crash_shutdown
  '57P03', // cannot_connect_now
  '08000', // connection_exception
  '08003', // connection_does_not_exist
  '08006', // connection_failure
  'ECONNRESET',
  'EPIPE',
  'ETIMEDOUT',
]);

export function isTransientPgError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; message?: string; cause?: unknown };
  if (e.code && TRANSIENT_PG_CODES.has(e.code)) return true;
  const msg = typeof e.message === 'string' ? e.message : '';
  if (
    /connection terminated unexpectedly|connection terminated due to connection timeout|server closed the connection unexpectedly|socket hang up|econnreset|epipe/i.test(
      msg,
    )
  ) {
    return true;
  }
  return e.cause ? isTransientPgError(e.cause) : false;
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
      idleTimeoutMillis: isServerless ? 10000 : 15000,
      connectionTimeoutMillis: 20000,
      keepAlive: true,
      keepAliveInitialDelayMillis: 10000,
      allowExitOnIdle: isServerless,
    });

    global._postgresPool.on('error', (err) => {
      // pg.Pool automatically evicts disconnected idle clients and reconnects on the next query.
      if (isTransientPgError(err)) {
        console.warn(`SQL idle client disconnected (${err.message}); pool will reconnect on next query.`);
        return;
      }
      console.error('Unexpected SQL pool error:', err instanceof Error ? err.message : String(err));
    });
  }
  return global._postgresPool;
};

export const pool = createPool();
export const db = drizzle(pool, { schema });
