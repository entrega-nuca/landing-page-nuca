import { and, asc, count, eq } from 'drizzle-orm';
import type { AdminDatabase } from '../config/db.js';
import { adminUsers, type AdminUserRow } from '../models/schema.js';

export interface CreateAdminUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role: 'super_admin' | 'editor';
}

export interface UpdateAdminUserInput {
  name?: string;
  role?: 'super_admin' | 'editor';
  isActive?: boolean;
}

export interface UserRepository {
  findByEmail(email: string): Promise<AdminUserRow | null>;
  findById(id: string): Promise<AdminUserRow | null>;
  listAll(): Promise<AdminUserRow[]>;
  create(data: CreateAdminUserInput): Promise<AdminUserRow>;
  update(id: string, data: UpdateAdminUserInput, now: Date): Promise<AdminUserRow | null>;
  recordLoginFailure(
    id: string,
    params: { failedAttempts: number; lockedUntil: Date | null; now: Date },
  ): Promise<void>;
  recordLoginSuccess(id: string, now: Date): Promise<AdminUserRow | null>;
  unlockAccount(id: string, now: Date): Promise<AdminUserRow | null>;
  updatePassword(id: string, passwordHash: string, now: Date): Promise<AdminUserRow | null>;
  countActiveSuperAdmins(): Promise<number>;
  delete(id: string): Promise<boolean>;
}

export class DrizzleUserRepository implements UserRepository {
  private readonly getDb: () => AdminDatabase;

  constructor(getDb: () => AdminDatabase) {
    this.getDb = getDb;
  }

  async findByEmail(email: string): Promise<AdminUserRow | null> {
    const rows = await this.getDb()
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.email, email))
      .limit(1);
    return rows[0] ?? null;
  }

  async findById(id: string): Promise<AdminUserRow | null> {
    const rows = await this.getDb()
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.id, id))
      .limit(1);
    return rows[0] ?? null;
  }

  async listAll(): Promise<AdminUserRow[]> {
    return this.getDb().select().from(adminUsers).orderBy(asc(adminUsers.createdAt));
  }

  async create(data: CreateAdminUserInput): Promise<AdminUserRow> {
    const rows = await this.getDb()
      .insert(adminUsers)
      .values({
        name: data.name,
        email: data.email,
        passwordHash: data.passwordHash,
        role: data.role,
        isActive: true,
      })
      .returning();
    return rows[0]!;
  }

  async update(id: string, data: UpdateAdminUserInput, now: Date): Promise<AdminUserRow | null> {
    const rows = await this.getDb()
      .update(adminUsers)
      .set({
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.role !== undefined ? { role: data.role } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        updatedAt: now,
      })
      .where(eq(adminUsers.id, id))
      .returning();
    return rows[0] ?? null;
  }

  async recordLoginFailure(
    id: string,
    params: { failedAttempts: number; lockedUntil: Date | null; now: Date },
  ): Promise<void> {
    await this.getDb()
      .update(adminUsers)
      .set({
        failedAttempts: params.failedAttempts,
        lockedUntil: params.lockedUntil,
        updatedAt: params.now,
      })
      .where(eq(adminUsers.id, id));
  }

  async recordLoginSuccess(id: string, now: Date): Promise<AdminUserRow | null> {
    const rows = await this.getDb()
      .update(adminUsers)
      .set({
        failedAttempts: 0,
        lockedUntil: null,
        lastLoginAt: now,
        updatedAt: now,
      })
      .where(eq(adminUsers.id, id))
      .returning();
    return rows[0] ?? null;
  }

  async unlockAccount(id: string, now: Date): Promise<AdminUserRow | null> {
    const rows = await this.getDb()
      .update(adminUsers)
      .set({
        failedAttempts: 0,
        lockedUntil: null,
        updatedAt: now,
      })
      .where(eq(adminUsers.id, id))
      .returning();
    return rows[0] ?? null;
  }

  async updatePassword(id: string, passwordHash: string, now: Date): Promise<AdminUserRow | null> {
    const rows = await this.getDb()
      .update(adminUsers)
      .set({
        passwordHash,
        updatedAt: now,
      })
      .where(eq(adminUsers.id, id))
      .returning();
    return rows[0] ?? null;
  }

  async countActiveSuperAdmins(): Promise<number> {
    const rows = await this.getDb()
      .select({ total: count() })
      .from(adminUsers)
      .where(and(eq(adminUsers.role, 'super_admin'), eq(adminUsers.isActive, true)));
    return Number(rows[0]?.total ?? 0);
  }

  async delete(id: string): Promise<boolean> {
    const rows = await this.getDb()
      .delete(adminUsers)
      .where(eq(adminUsers.id, id))
      .returning({ id: adminUsers.id });
    return rows.length > 0;
  }
}
