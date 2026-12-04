import { asc, eq } from 'drizzle-orm';
import type { AdminDatabase } from '../config/db.js';
import { partners, type PartnerRow } from '../models/schema.js';

export interface PartnerCreateInput {
  name: string;
  logoUrl: string;
  logoAlt: string;
  websiteUrl: string | null;
  displayOrder: number;
  isActive: boolean;
}

export type PartnerUpdateInput = Partial<PartnerCreateInput>;

export interface PartnerRepository {
  listAll(): Promise<PartnerRow[]>;
  findById(id: string): Promise<PartnerRow | null>;
  create(data: PartnerCreateInput, now: Date): Promise<PartnerRow>;
  update(id: string, data: PartnerUpdateInput, now: Date): Promise<PartnerRow | null>;
  delete(id: string): Promise<boolean>;
  reorder(ids: string[], now: Date): Promise<PartnerRow[]>;
}

export class DrizzlePartnerRepository implements PartnerRepository {
  private readonly getDb: () => AdminDatabase;

  constructor(getDb: () => AdminDatabase) {
    this.getDb = getDb;
  }

  async listAll(): Promise<PartnerRow[]> {
    return this.getDb()
      .select()
      .from(partners)
      .orderBy(asc(partners.displayOrder), asc(partners.createdAt));
  }

  async findById(id: string): Promise<PartnerRow | null> {
    const rows = await this.getDb()
      .select()
      .from(partners)
      .where(eq(partners.id, id))
      .limit(1);
    return rows[0] ?? null;
  }

  async create(data: PartnerCreateInput, now: Date): Promise<PartnerRow> {
    const rows = await this.getDb()
      .insert(partners)
      .values({
        ...data,
        createdAt: now,
        updatedAt: now,
      })
      .returning();
    return rows[0]!;
  }

  async update(id: string, data: PartnerUpdateInput, now: Date): Promise<PartnerRow | null> {
    const rows = await this.getDb()
      .update(partners)
      .set({
        ...data,
        updatedAt: now,
      })
      .where(eq(partners.id, id))
      .returning();
    return rows[0] ?? null;
  }

  async delete(id: string): Promise<boolean> {
    const rows = await this.getDb()
      .delete(partners)
      .where(eq(partners.id, id))
      .returning({ id: partners.id });
    return rows.length > 0;
  }

  async reorder(ids: string[], now: Date): Promise<PartnerRow[]> {
    const db = this.getDb();
    await Promise.all(
      ids.map((id, index) =>
        db
          .update(partners)
          .set({ displayOrder: index + 1, updatedAt: now })
          .where(eq(partners.id, id)),
      ),
    );
    return this.listAll();
  }
}
