import { neon } from '@neondatabase/serverless';
import { contactMessageSchema, renderContactEmailHtml } from '@nuca/shared';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import pg from 'pg';
import { Resend } from 'resend';

function isNeonDatabaseUrl(databaseUrl: string): boolean {
  try {
    return new URL(databaseUrl).hostname.toLowerCase().endsWith('.neon.tech');
  } catch {
    return false;
  }
}

const DEFAULT_FALLBACK_EMAIL = 'henry.honda@nucleocampinas.org';

export interface ContactRateLimiter {
  limit(ip: string): Promise<{ allowed: boolean }>;
}

export interface ContactEmailLookup {
  getContactEmail(): Promise<string>;
}

export interface SendContactEmailParams {
  from: string;
  to: string;
  replyTo: string;
  subject: string;
  html: string;
}

export interface EmailSender {
  send(params: SendContactEmailParams): Promise<{ ok: boolean; errorMessage?: string }>;
}

export interface ContactHandlerDeps {
  rateLimiter: ContactRateLimiter;
  emailLookup: ContactEmailLookup;
  emailSender: EmailSender;
  fromEmail: string;
}

function getClientIp(request: Request): string {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp.slice(0, 64);
  return '127.0.0.1';
}

function jsonResponse(payload: unknown, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export function createContactHandler(deps: ContactHandlerDeps): (request: Request) => Promise<Response> {
  return async (request: Request): Promise<Response> => {
    if (request.method.toUpperCase() !== 'POST') {
      return jsonResponse({ error: { message: 'Método HTTP não permitido.' } }, 405);
    }

    const ip = getClientIp(request);
    try {
      const rl = await deps.rateLimiter.limit(ip);
      if (!rl.allowed) {
        return jsonResponse(
          {
            error: {
              message: 'Muitas mensagens enviadas em sequência. Aguarde alguns minutos e tente novamente.',
            },
          },
          429,
        );
      }
    } catch (error) {
      console.error('[contact-api] rate limiter error:', error);
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return jsonResponse({ error: { message: 'Corpo da requisição inválido.' } }, 400);
    }

    const parsed = contactMessageSchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstMessage = parsed.error.issues[0]?.message ?? 'Dados inválidos.';
      return jsonResponse({ error: { message: firstMessage } }, 400);
    }

    const input = parsed.data;

    let targetEmail = DEFAULT_FALLBACK_EMAIL;
    try {
      targetEmail = (await deps.emailLookup.getContactEmail()) || DEFAULT_FALLBACK_EMAIL;
    } catch (error) {
      console.error('[contact-api] falha ao ler e-mail de destino do banco:', error);
    }

    const html = renderContactEmailHtml({
      name: input.name,
      email: input.email,
      phone: input.phone,
      subject: input.subject,
      message: input.message,
    });

    const sendResult = await deps.emailSender.send({
      from: deps.fromEmail,
      to: targetEmail,
      replyTo: input.email,
      subject: `[Site NuCa] ${input.subject}`,
      html,
    });

    if (!sendResult.ok) {
      console.error('[contact-api] Resend error:', sendResult.errorMessage ?? 'unknown');
      return jsonResponse(
        {
          error: {
            message: 'Não foi possível enviar sua mensagem no momento. Tente novamente mais tarde.',
          },
        },
        502,
      );
    }

    return jsonResponse({ ok: true }, 200);
  };
}

let cachedDefaultHandler: ((request: Request) => Promise<Response>) | null = null;

export function getDefaultContactHandler(): (request: Request) => Promise<Response> {
  if (cachedDefaultHandler) return cachedDefaultHandler;

  const redisUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  const databaseUrl = process.env.DATABASE_URL;
  const resendApiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'Site NuCa <contato@nucleocampinas.org>';

  const rateLimiter: ContactRateLimiter =
    redisUrl && redisToken
      ? (() => {
          const ratelimit = new Ratelimit({
            redis: new Redis({ url: redisUrl, token: redisToken }),
            limiter: Ratelimit.slidingWindow(3, '15 m'),
            prefix: 'nuca:rl:contact',
          });
          return {
            limit: async (ip: string) => {
              const res = await ratelimit.limit(`ip:${ip}`);
              return { allowed: res.success };
            },
          };
        })()
      : {
          limit: async () => ({ allowed: true }),
        };

  const emailLookup: ContactEmailLookup = databaseUrl
    ? isNeonDatabaseUrl(databaseUrl)
      ? (() => {
          const sql = neon(databaseUrl);
          return {
            getContactEmail: async () => {
              const rows = await sql`
                SELECT contact_email
                FROM institutional_config
                WHERE id = 1
                LIMIT 1
              `;
              const value = rows[0]?.contact_email;
              return typeof value === 'string' && value.includes('@') ? value : DEFAULT_FALLBACK_EMAIL;
            },
          };
        })()
      : (() => {
          const pool = new pg.Pool({ connectionString: databaseUrl });
          return {
            getContactEmail: async () => {
              const result = await pool.query<{ contact_email: string }>(
                'SELECT contact_email FROM institutional_config WHERE id = 1 LIMIT 1',
              );
              const value = result.rows[0]?.contact_email;
              return typeof value === 'string' && value.includes('@') ? value : DEFAULT_FALLBACK_EMAIL;
            },
          };
        })()
    : {
        getContactEmail: async () => DEFAULT_FALLBACK_EMAIL,
      };

  const emailSender: EmailSender = resendApiKey
    ? (() => {
        const resend = new Resend(resendApiKey);
        return {
          send: async (params) => {
            const { error } = await resend.emails.send({
              from: params.from,
              to: params.to,
              replyTo: params.replyTo,
              subject: params.subject,
              html: params.html,
            });
            if (error) {
              return { ok: false, errorMessage: error.message };
            }
            return { ok: true };
          },
        };
      })()
    : {
        send: async () => ({
          ok: false,
          errorMessage: 'RESEND_API_KEY não configurada.',
        }),
      };

  cachedDefaultHandler = createContactHandler({
    rateLimiter,
    emailLookup,
    emailSender,
    fromEmail,
  });

  return cachedDefaultHandler;
}
