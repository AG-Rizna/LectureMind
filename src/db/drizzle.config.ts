import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

dotenv.config();

const connectionUrl = (
  process.env['DIRECT_URL'] ||
  process.env['DATABASE_URL'] ||
  ''
).trim();

function resolveDbCredentials() {
  if (connectionUrl) {
    const isLocal =
      connectionUrl.includes('localhost') || connectionUrl.includes('127.0.0.1');
    return {
      url: connectionUrl,
      ssl: isLocal ? false : { rejectUnauthorized: false },
    };
  }

  const sqlHost = process.env['SQL_HOST'];
  const sqlDbName = process.env['SQL_DB_NAME'];
  const user = process.env['SQL_ADMIN_USER'];
  const password = process.env['SQL_ADMIN_PASSWORD'];

  if (!sqlHost || !sqlDbName || !user || !password) {
    throw new Error(
      'Set DATABASE_URL (or DIRECT_URL) for Supabase, or SQL_HOST/SQL_DB_NAME/SQL_ADMIN_USER/SQL_ADMIN_PASSWORD for Cloud SQL.',
    );
  }

  return {
    host: sqlHost,
    user,
    password,
    database: sqlDbName,
    ssl: false,
  };
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials: resolveDbCredentials(),
  verbose: true,
});
