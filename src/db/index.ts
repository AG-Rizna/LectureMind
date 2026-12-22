import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool, type PoolConfig } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

function buildPoolConfig(): PoolConfig {
  const databaseUrl = (process.env['DATABASE_URL'] || '')
    .trim()
    .replace(/^['"]|['"]$/g, '');
  const isServerless = Boolean(process.env['VERCEL']);

  if (databaseUrl) {
    const isLocal =
      databaseUrl.includes('localhost') || databaseUrl.includes('127.0.0.1');
    const disableSsl = process.env['PGSSLMODE'] === 'disable' || isLocal;
    const sslCa = (process.env['DATABASE_SSL_CA'] || '').trim();

    return {
      connectionString: databaseUrl,
      ssl: disableSsl
        ? false
        : sslCa
          ? { ca: sslCa, rejectUnauthorized: true }
          : { rejectUnauthorized: false },
      max: isServerless ? 5 : 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 15000,
    };
  }

  return {
    host: process.env['SQL_HOST'],
    user: process.env['SQL_USER'],
    password: process.env['SQL_PASSWORD'],
    database: process.env['SQL_DB_NAME'],
    max: isServerless ? 5 : 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000,
  };
}

export const createPool = () => {
  if (!global._postgresPool) {
    global._postgresPool = new Pool(buildPoolConfig());

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();
export const db = drizzle(pool, { schema });
