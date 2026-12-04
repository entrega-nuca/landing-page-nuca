import { neon } from '@neondatabase/serverless';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-http';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { Pool } from 'pg';
import * as schema from '../models/schema.js';
import { getDatabaseUrl } from './env.js';

export type AdminDatabase = PgDatabase<PgQueryResultHKT, typeof schema>;

export function isNeonDatabaseUrl(databaseUrl: string): boolean {
  if (process.env.USE_NEON_DRIVER === 'true') {
    return true;
  }
  try {
    const parsed = new URL(databaseUrl);
    return parsed.hostname.toLowerCase().endsWith('.neon.tech');
  } catch {
    return false;
  }
}

let cachedDb: AdminDatabase | null = null;
let cachedPool: Pool | null = null;

/** Inicialização lazy sem Proxy: usa Neon HTTP em produção (.neon.tech) e pg Pool em PostgreSQL local. */
export function getDb(): AdminDatabase {
  if (cachedDb) return cachedDb;

  const url = getDatabaseUrl();
  if (isNeonDatabaseUrl(url)) {
    const sql = neon(url);
    cachedDb = drizzleNeon(sql, { schema });
    return cachedDb;
  }

  cachedPool = new Pool({ connectionString: url });
  cachedDb = drizzlePg(cachedPool, { schema });
  return cachedDb;
}

export async function closeDb(): Promise<void> {
  if (cachedPool) {
    await cachedPool.end();
    cachedPool = null;
    cachedDb = null;
  }
}
