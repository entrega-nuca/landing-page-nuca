import { tooManyRequests } from '../http/errors.js';
import { getClientIp } from '../http/requestMeta.js';
import type { RateLimitRepository } from '../repositories/rateLimit.repository.js';

export async function enforceApiRateLimit(
  request: Request,
  rateLimitRepo: RateLimitRepository,
): Promise<void> {
  const ip = getClientIp(request);
  const result = await rateLimitRepo.checkApiLimit(ip);
  if (!result.allowed) {
    throw tooManyRequests(
      'Limite de requisições excedido. Aguarde um instante.',
      result.resetAt ? { resetAt: new Date(result.resetAt).toISOString() } : undefined,
    );
  }
}
