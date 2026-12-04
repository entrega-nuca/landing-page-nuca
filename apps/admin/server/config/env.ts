import { z } from 'zod';

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL é obrigatória.'),
  UPSTASH_REDIS_REST_URL: z.string().url('UPSTASH_REDIS_REST_URL deve ser uma URL válida.'),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1, 'UPSTASH_REDIS_REST_TOKEN é obrigatório.'),
  BLOB_READ_WRITE_TOKEN: z.string().min(1).optional(),
  VERCEL_DEPLOY_HOOK_URL: z.string().url('VERCEL_DEPLOY_HOOK_URL deve ser uma URL válida.').optional(),
  ADMIN_ORIGIN: z.string().url('ADMIN_ORIGIN deve ser uma URL válida.'),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

/** Validação lazy das variáveis de ambiente para evitar falha durante builds ou scripts offline. */
export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;

  const normalizedEnv = {
    DATABASE_URL: process.env.DATABASE_URL,
    UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL,
    UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN,
    BLOB_READ_WRITE_TOKEN: process.env.BLOB_READ_WRITE_TOKEN || undefined,
    VERCEL_DEPLOY_HOOK_URL: process.env.VERCEL_DEPLOY_HOOK_URL || undefined,
    ADMIN_ORIGIN: process.env.ADMIN_ORIGIN,
  };

  const parsed = serverEnvSchema.safeParse(normalizedEnv);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Configuração de ambiente inválida em apps/admin: ${details}`);
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('Variável de ambiente DATABASE_URL não configurada.');
  }
  return url;
}
