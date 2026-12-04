import { and, eq, gt, isNull } from 'drizzle-orm';
import type { AdminDatabase } from '../config/db.js';
import { adminSessions, type AdminSessionRow, type NewAdminSessionRow } from '../models/schema.js';

export interface SessionRepository {
  create(data: NewAdminSessionRow): Promise<AdminSessionRow>;
  findActiveByTokenHash(tokenHash: string, now: Date): Promise<AdminSessionRow | null>;
  revokeById(id: string, now: Date): Promise<void>;
  revokeAllForUser(userId: string, now: Date): Promise<void>;
}

export class DrizzleSessionRepository implements SessionRepository {
  private readonly getDb: () => AdminDatabase;

  constructor(getDb: () => AdminDatabase) {
    this.getDb = getDb;
  }

  async create(data: NewAdminSessionRow): Promise<AdminSessionRow> {
    const rows = await this.getDb().insert(adminSessions).values(data).returning();
    return rows[0]!;
  }

  async findActiveByTokenHash(tokenHash: string, now: Date): Promise<AdminSessionRow | null> {
    const rows = await this.getDb()
      .select()
      .from(adminSessions)
      .where(
        and(
          eq(adminSessions.tokenHash, tokenHash),
          isNull(adminSessions.revokedAt),
          gt(adminSessions.expiresAt, now),
        ),
      )
      .limit(1);
    return rows[0] ?? null;
  }

  async revokeById(id: string, now: Date): Promise<void> {
    await this.getDb()
      .update(adminSessions)
      .set({ revokedAt: now })
      .where(and(eq(adminSessions.id, id), isNull(adminSessions.revokedAt)));
  }

  async revokeAllForUser(userId: string, now: Date): Promise<void> {
    await this.getDb()
      .update(adminSessions)
      .set({ revokedAt: now })
      .where(and(eq(adminSessions.userId, userId), isNull(adminSessions.revokedAt)));
  }
}
