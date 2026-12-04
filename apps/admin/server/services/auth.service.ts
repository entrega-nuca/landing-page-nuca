import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { badRequest, tooManyRequests, unauthorized } from '../http/errors.js';
import type { AdminSessionRow, AdminUserRow } from '../models/schema.js';
import type { AuditRepository } from '../repositories/audit.repository.js';
import type { RateLimitRepository } from '../repositories/rateLimit.repository.js';
import type { SessionRepository } from '../repositories/session.repository.js';
import type { UserRepository } from '../repositories/user.repository.js';

export const BCRYPT_COST = 12;
export const SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 horas

// Hash bcrypt válido de custo 12 usado quando o usuário não existe para equalizar o tempo de resposta.
const DUMMY_BCRYPT_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKxGhu6Y2fZ7hB8f1x1b7yV5v6E7w1X9kQ7mW';

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function generateRandomHex(bytes = 32): string {
  return randomBytes(bytes).toString('hex');
}

export function timingSafeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}

export function computeLockoutUntil(failedAttempts: number, now: Date): Date | null {
  if (failedAttempts < 5) return null;
  if (failedAttempts < 10) {
    return new Date(now.getTime() + 15 * 60 * 1000);
  }
  if (failedAttempts < 15) {
    return new Date(now.getTime() + 60 * 60 * 1000);
  }
  // 15+ falhas: bloqueio efetivamente permanente até desbloqueio manual por super_admin.
  return new Date(now.getTime() + 10 * 365 * 24 * 60 * 60 * 1000);
}

export interface AuthServiceDeps {
  userRepo: UserRepository;
  sessionRepo: SessionRepository;
  auditRepo: AuditRepository;
  rateLimitRepo: RateLimitRepository;
  now?: () => Date;
}

export interface LoginResult {
  sessionToken: string;
  csrfToken: string;
  expiresAt: Date;
  user: AdminUserRow;
}

export interface AuthenticatedContext {
  user: AdminUserRow;
  session: AdminSessionRow;
}

export class AuthService {
  private readonly userRepo: UserRepository;
  private readonly sessionRepo: SessionRepository;
  private readonly auditRepo: AuditRepository;
  private readonly rateLimitRepo: RateLimitRepository;
  private readonly now: () => Date;

  constructor(deps: AuthServiceDeps) {
    this.userRepo = deps.userRepo;
    this.sessionRepo = deps.sessionRepo;
    this.auditRepo = deps.auditRepo;
    this.rateLimitRepo = deps.rateLimitRepo;
    this.now = deps.now ?? (() => new Date());
  }

  async login(input: {
    email: string;
    password: string;
    ipAddress: string;
    userAgent: string;
  }): Promise<LoginResult> {
    const currentNow = this.now();
    const normalizedEmail = input.email.trim().toLowerCase();

    const rl = await this.rateLimitRepo.checkLoginLimit(input.ipAddress);
    if (!rl.allowed) {
      await this.auditRepo.record({
        action: 'LOGIN_FAILED',
        entity: 'auth',
        afterData: { email: normalizedEmail, reason: 'IP_RATE_LIMITED' },
        ipAddress: input.ipAddress,
      });
      throw tooManyRequests(
        'Muitas tentativas de login a partir deste IP. Aguarde alguns minutos.',
        rl.resetAt ? { resetAt: new Date(rl.resetAt).toISOString() } : undefined,
      );
    }

    const user = await this.userRepo.findByEmail(normalizedEmail);
    if (!user || !user.isActive) {
      await bcrypt.compare(input.password, DUMMY_BCRYPT_HASH);
      await this.auditRepo.record({
        userId: user?.id ?? null,
        action: 'LOGIN_FAILED',
        entity: 'auth',
        entityId: user?.id ?? null,
        afterData: {
          email: normalizedEmail,
          reason: !user ? 'USER_NOT_FOUND' : 'USER_INACTIVE',
        },
        ipAddress: input.ipAddress,
      });
      throw unauthorized('E-mail ou senha inválidos.');
    }

    if (user.lockedUntil && user.lockedUntil > currentNow) {
      await this.auditRepo.record({
        userId: user.id,
        action: 'LOGIN_FAILED',
        entity: 'auth',
        entityId: user.id,
        afterData: {
          email: normalizedEmail,
          reason: 'ACCOUNT_LOCKED',
          lockedUntil: user.lockedUntil.toISOString(),
        },
        ipAddress: input.ipAddress,
      });
      throw tooManyRequests(
        'Conta temporariamente bloqueada por excesso de tentativas. Aguarde ou contate um administrador.',
        { lockedUntil: user.lockedUntil.toISOString() },
      );
    }

    const passwordMatches = await bcrypt.compare(input.password, user.passwordHash);
    if (!passwordMatches) {
      const nextAttempts = user.failedAttempts + 1;
      const lockedUntil = computeLockoutUntil(nextAttempts, currentNow);
      await this.userRepo.recordLoginFailure(user.id, {
        failedAttempts: nextAttempts,
        lockedUntil,
        now: currentNow,
      });

      await this.auditRepo.record({
        userId: user.id,
        action: lockedUntil ? 'ACCOUNT_LOCKED' : 'LOGIN_FAILED',
        entity: 'auth',
        entityId: user.id,
        afterData: {
          email: normalizedEmail,
          failedAttempts: nextAttempts,
          ...(lockedUntil ? { lockedUntil: lockedUntil.toISOString() } : {}),
        },
        ipAddress: input.ipAddress,
      });

      if (lockedUntil) {
        throw tooManyRequests(
          'Conta bloqueada temporariamente após múltiplas tentativas inválidas.',
          { lockedUntil: lockedUntil.toISOString() },
        );
      }
      throw unauthorized('E-mail ou senha inválidos.');
    }

    const updatedUser = (await this.userRepo.recordLoginSuccess(user.id, currentNow)) ?? user;
    const sessionToken = generateRandomHex(32);
    const csrfToken = generateRandomHex(32);
    const expiresAt = new Date(currentNow.getTime() + SESSION_TTL_SECONDS * 1000);

    await this.sessionRepo.create({
      userId: updatedUser.id,
      tokenHash: hashToken(sessionToken),
      csrfToken,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
      expiresAt,
    });

    await this.auditRepo.record({
      userId: updatedUser.id,
      action: 'LOGIN_SUCCESS',
      entity: 'auth',
      entityId: updatedUser.id,
      afterData: { email: updatedUser.email },
      ipAddress: input.ipAddress,
    });

    return {
      sessionToken,
      csrfToken,
      expiresAt,
      user: updatedUser,
    };
  }

  async authenticate(sessionToken: string): Promise<AuthenticatedContext | null> {
    if (!sessionToken) return null;
    const currentNow = this.now();
    const session = await this.sessionRepo.findActiveByTokenHash(hashToken(sessionToken), currentNow);
    if (!session) return null;

    const user = await this.userRepo.findById(session.userId);
    if (!user || !user.isActive) return null;
    if (user.lockedUntil && user.lockedUntil > currentNow) return null;

    return { user, session };
  }

  async logout(input: { sessionId: string; userId: string; ipAddress: string }): Promise<void> {
    const currentNow = this.now();
    await this.sessionRepo.revokeById(input.sessionId, currentNow);
    await this.auditRepo.record({
      userId: input.userId,
      action: 'LOGOUT',
      entity: 'auth',
      entityId: input.userId,
      ipAddress: input.ipAddress,
    });
  }

  async changePassword(input: {
    userId: string;
    currentPassword: string;
    newPassword: string;
    ipAddress: string;
    userAgent: string;
  }): Promise<LoginResult> {
    const currentNow = this.now();
    const user = await this.userRepo.findById(input.userId);
    if (!user || !user.isActive) {
      throw unauthorized('Sessão inválida.');
    }

    const matchesCurrent = await bcrypt.compare(input.currentPassword, user.passwordHash);
    if (!matchesCurrent) {
      throw unauthorized('Senha atual incorreta.');
    }

    if (input.currentPassword === input.newPassword) {
      throw badRequest('A nova senha deve ser diferente da senha atual.');
    }

    const newHash = await bcrypt.hash(input.newPassword, BCRYPT_COST);
    const updatedUser = (await this.userRepo.updatePassword(user.id, newHash, currentNow)) ?? user;

    await this.sessionRepo.revokeAllForUser(user.id, currentNow);

    const sessionToken = generateRandomHex(32);
    const csrfToken = generateRandomHex(32);
    const expiresAt = new Date(currentNow.getTime() + SESSION_TTL_SECONDS * 1000);

    await this.sessionRepo.create({
      userId: updatedUser.id,
      tokenHash: hashToken(sessionToken),
      csrfToken,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
      expiresAt,
    });

    await this.auditRepo.record({
      userId: updatedUser.id,
      action: 'PASSWORD_CHANGED',
      entity: 'admin_users',
      entityId: updatedUser.id,
      ipAddress: input.ipAddress,
    });

    return {
      sessionToken,
      csrfToken,
      expiresAt,
      user: updatedUser,
    };
  }
}
