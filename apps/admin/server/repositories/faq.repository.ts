import { asc, eq } from 'drizzle-orm';
import type { AdminDatabase } from '../config/db.js';
import { faqItems, type FaqItemRow } from '../models/schema.js';

export interface FaqCreateInput {
  question: string;
  answer: string;
  displayOrder: number;
  isActive: boolean;
}

export type FaqUpdateInput = Partial<FaqCreateInput>;

export interface FaqRepository {
  listAll(): Promise<FaqItemRow[]>;
  findById(id: string): Promise<FaqItemRow | null>;
  create(data: FaqCreateInput, now: Date): Promise<FaqItemRow>;
  update(id: string, data: FaqUpdateInput, now: Date): Promise<FaqItemRow | null>;
  delete(id: string): Promise<boolean>;
  reorder(ids: string[], now: Date): Promise<FaqItemRow[]>;
}

export class DrizzleFaqRepository implements FaqRepository {
  private readonly getDb: () => AdminDatabase;

  constructor(getDb: () => AdminDatabase) {
    this.getDb = getDb;
  }

  async listAll(): Promise<FaqItemRow[]> {
    return this.getDb()
      .select()
      .from(faqItems)
      .orderBy(asc(faqItems.displayOrder), asc(faqItems.createdAt));
  }

  async findById(id: string): Promise<FaqItemRow | null> {
    const rows = await this.getDb()
      .select()
      .from(faqItems)
      .where(eq(faqItems.id, id))
      .limit(1);
    return rows[0] ?? null;
  }

  async create(data: FaqCreateInput, now: Date): Promise<FaqItemRow> {
    const rows = await this.getDb()
      .insert(faqItems)
      .values({
        ...data,
        createdAt: now,
        updatedAt: now,
      })
      .returning();
    return rows[0]!;
  }

  async update(id: string, data: FaqUpdateInput, now: Date): Promise<FaqItemRow | null> {
    const rows = await this.getDb()
      .update(faqItems)
      .set({
        ...data,
        updatedAt: now,
      })
      .where(eq(faqItems.id, id))
      .returning();
    return rows[0] ?? null;
  }

  async delete(id: string): Promise<boolean> {
    const rows = await this.getDb()
      .delete(faqItems)
      .where(eq(faqItems.id, id))
      .returning({ id: faqItems.id });
    return rows.length > 0;
  }

  async reorder(ids: string[], now: Date): Promise<FaqItemRow[]> {
    const db = this.getDb();
    await Promise.all(
      ids.map((id, index) =>
        db
          .update(faqItems)
          .set({ displayOrder: index + 1, updatedAt: now })
          .where(eq(faqItems.id, id)),
      ),
    );
    return this.listAll();
  }
}
