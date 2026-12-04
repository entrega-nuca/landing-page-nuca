import { desc, eq } from 'drizzle-orm';
import type { AdminDatabase } from '../config/db.js';
import { publishHistory, type PublishHistoryRow } from '../models/schema.js';

export interface CreatePublishRecordInput {
  triggeredBy: string;
  status: 'TRIGGERED' | 'FAILED';
  changesCount: number;
  createdAt: Date;
}

export interface PublishRepository {
  create(input: CreatePublishRecordInput): Promise<PublishHistoryRow>;
  findLatestTriggered(): Promise<PublishHistoryRow | null>;
  listRecent(limit: number): Promise<PublishHistoryRow[]>;
}

export class DrizzlePublishRepository implements PublishRepository {
  private readonly getDb: () => AdminDatabase;

  constructor(getDb: () => AdminDatabase) {
    this.getDb = getDb;
  }

  async create(input: CreatePublishRecordInput): Promise<PublishHistoryRow> {
    const rows = await this.getDb()
      .insert(publishHistory)
      .values({
        triggeredBy: input.triggeredBy,
        status: input.status,
        changesCount: input.changesCount,
        createdAt: input.createdAt,
      })
      .returning();
    return rows[0]!;
  }

  async findLatestTriggered(): Promise<PublishHistoryRow | null> {
    const rows = await this.getDb()
      .select()
      .from(publishHistory)
      .where(eq(publishHistory.status, 'TRIGGERED'))
      .orderBy(desc(publishHistory.createdAt))
      .limit(1);
    return rows[0] ?? null;
  }

  async listRecent(limit: number): Promise<PublishHistoryRow[]> {
    return this.getDb()
      .select()
      .from(publishHistory)
      .orderBy(desc(publishHistory.createdAt))
      .limit(limit);
  }
}
