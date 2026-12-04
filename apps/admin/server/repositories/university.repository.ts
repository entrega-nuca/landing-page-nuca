import { asc, count, eq } from 'drizzle-orm';
import type { AdminDatabase } from '../config/db.js';
import { universities, type UniversityRow } from '../models/schema.js';

export interface UniversityCreateInput {
  slug: string;
  shortName: string;
  fullName: string;
  logoUrl: string;
  logoAlt: string;
  displayOrder: number;
  isActive: boolean;
}

export type UniversityUpdateInput = Partial<UniversityCreateInput>;

export interface UniversityRepository {
  listAll(): Promise<UniversityRow[]>;
  countActive(): Promise<number>;
  findById(id: string): Promise<UniversityRow | null>;
  findBySlug(slug: string): Promise<UniversityRow | null>;
  create(data: UniversityCreateInput, now: Date): Promise<UniversityRow>;
  update(id: string, data: UniversityUpdateInput, now: Date): Promise<UniversityRow | null>;
  delete(id: string): Promise<boolean>;
  reorder(ids: string[], now: Date): Promise<UniversityRow[]>;
}

export class DrizzleUniversityRepository implements UniversityRepository {
  private readonly getDb: () => AdminDatabase;

  constructor(getDb: () => AdminDatabase) {
    this.getDb = getDb;
  }

  async listAll(): Promise<UniversityRow[]> {
    return this.getDb()
      .select()
      .from(universities)
      .orderBy(asc(universities.displayOrder), asc(universities.createdAt));
  }

  async countActive(): Promise<number> {
    const rows = await this.getDb()
      .select({ total: count() })
      .from(universities)
      .where(eq(universities.isActive, true));
    return Number(rows[0]?.total ?? 0);
  }

  async findById(id: string): Promise<UniversityRow | null> {
    const rows = await this.getDb()
      .select()
      .from(universities)
      .where(eq(universities.id, id))
      .limit(1);
    return rows[0] ?? null;
  }

  async findBySlug(slug: string): Promise<UniversityRow | null> {
    const rows = await this.getDb()
      .select()
      .from(universities)
      .where(eq(universities.slug, slug))
      .limit(1);
    return rows[0] ?? null;
  }

  async create(data: UniversityCreateInput, now: Date): Promise<UniversityRow> {
    const rows = await this.getDb()
      .insert(universities)
      .values({
        ...data,
        createdAt: now,
        updatedAt: now,
      })
      .returning();
    return rows[0]!;
  }

  async update(
    id: string,
    data: UniversityUpdateInput,
    now: Date,
  ): Promise<UniversityRow | null> {
    const rows = await this.getDb()
      .update(universities)
      .set({
        ...data,
        updatedAt: now,
      })
      .where(eq(universities.id, id))
      .returning();
    return rows[0] ?? null;
  }

  async delete(id: string): Promise<boolean> {
    const rows = await this.getDb()
      .delete(universities)
      .where(eq(universities.id, id))
      .returning({ id: universities.id });
    return rows.length > 0;
  }

  async reorder(ids: string[], now: Date): Promise<UniversityRow[]> {
    const db = this.getDb();
    await Promise.all(
      ids.map((id, index) =>
        db
          .update(universities)
          .set({ displayOrder: index + 1, updatedAt: now })
          .where(eq(universities.id, id)),
      ),
    );
    return this.listAll();
  }
}
