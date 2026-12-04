import { eq } from 'drizzle-orm';
import type { AdminDatabase } from '../config/db.js';
import { institutionalConfig, type InstitutionalConfigRow } from '../models/schema.js';

export interface InstitutionalUpdateInput {
  mission: string;
  vision: string;
  values: string[];
  contactEmail: string;
  citiesCount: number;
  ejsCount: number;
  juniorEntrepreneursLabel: string;
  federatedEjsLabel: string;
  revenueValue: string;
  revenueUnit: string;
  revenueShortLabel: string;
  impactYearsLabel: string;
  impactProjectsLabel: string;
}

export interface InstitutionalRepository {
  get(): Promise<InstitutionalConfigRow | null>;
  upsert(data: InstitutionalUpdateInput, updatedBy: string, now: Date): Promise<InstitutionalConfigRow>;
}

export class DrizzleInstitutionalRepository implements InstitutionalRepository {
  private readonly getDb: () => AdminDatabase;

  constructor(getDb: () => AdminDatabase) {
    this.getDb = getDb;
  }

  async get(): Promise<InstitutionalConfigRow | null> {
    const rows = await this.getDb()
      .select()
      .from(institutionalConfig)
      .where(eq(institutionalConfig.id, 1))
      .limit(1);
    return rows[0] ?? null;
  }

  async upsert(
    data: InstitutionalUpdateInput,
    updatedBy: string,
    now: Date,
  ): Promise<InstitutionalConfigRow> {
    const rows = await this.getDb()
      .insert(institutionalConfig)
      .values({
        id: 1,
        ...data,
        updatedBy,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: institutionalConfig.id,
        set: {
          ...data,
          updatedBy,
          updatedAt: now,
        },
      })
      .returning();
    return rows[0]!;
  }
}
