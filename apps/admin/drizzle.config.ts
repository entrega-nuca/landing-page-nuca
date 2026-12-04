import dotenv from 'dotenv';
import { defineConfig } from 'drizzle-kit';

dotenv.config({ path: '.env.local' });
dotenv.config();

export default defineConfig({
  dialect: 'postgresql',
  schema: './server/models/schema.ts',
  out: './drizzle',
  dbCredentials: {
    // Fallback permite gerar migrações SQL offline via `drizzle-kit generate` sem DATABASE_URL ativa.
    url: process.env.DATABASE_URL ?? 'postgresql://placeholder:placeholder@localhost:5432/placeholder',
  },
});
