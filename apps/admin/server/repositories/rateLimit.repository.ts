import { getApiRateLimiter, getLoginRateLimiter } from '../config/redis.js';

export interface RateLimitResult {
  allowed: boolean;
  resetAt?: number;
}

export interface RateLimitRepository {
  checkLoginLimit(ip: string): Promise<RateLimitResult>;
  checkApiLimit(ip: string): Promise<RateLimitResult>;
}

export class UpstashRateLimitRepository implements RateLimitRepository {
  async checkLoginLimit(ip: string): Promise<RateLimitResult> {
    const result = await getLoginRateLimiter().limit(`ip:${ip}`);
    return { allowed: result.success, resetAt: result.reset };
  }

  async checkApiLimit(ip: string): Promise<RateLimitResult> {
    const result = await getApiRateLimiter().limit(`ip:${ip}`);
    return { allowed: result.success, resetAt: result.reset };
  }
}
