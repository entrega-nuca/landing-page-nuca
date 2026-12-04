import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import { getServerEnv } from './env.js';

let cachedRedis: Redis | null = null;
let cachedLoginLimiter: Ratelimit | null = null;
let cachedApiLimiter: Ratelimit | null = null;

export function getRedis(): Redis {
  if (cachedRedis) return cachedRedis;
  const env = getServerEnv();
  cachedRedis = new Redis({
    url: env.UPSTASH_REDIS_REST_URL,
    token: env.UPSTASH_REDIS_REST_TOKEN,
  });
  return cachedRedis;
}

export function getLoginRateLimiter(): Ratelimit {
  if (cachedLoginLimiter) return cachedLoginLimiter;
  cachedLoginLimiter = new Ratelimit({
    redis: getRedis(),
    limiter: Ratelimit.slidingWindow(5, '15 m'),
    prefix: 'nuca:rl:login',
  });
  return cachedLoginLimiter;
}

export function getApiRateLimiter(): Ratelimit {
  if (cachedApiLimiter) return cachedApiLimiter;
  cachedApiLimiter = new Ratelimit({
    redis: getRedis(),
    limiter: Ratelimit.slidingWindow(120, '1 m'),
    prefix: 'nuca:rl:api',
  });
  return cachedApiLimiter;
}
