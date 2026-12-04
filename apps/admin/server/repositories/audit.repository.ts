import { and, count, desc, eq, gt, inArray } from 'drizzle-orm';
import type { AdminDatabase } from '../config/db.js';
import { auditLogs, type AuditLogRow, type NewAuditLogRow } from '../models/schema.js';

export const CONTENT_AUDIT_ENTITIES = [
  'institutional_config',
  'universities',
  'partners',
  'faq_items',
] as const;

export const CONTENT_MUTATION_ACTIONS = ['CREATE', 'UPDATE', 'DELETE', 'REORDER'] as const;

const SENSITIVE_KEYS = new Set([
  'password',
  'passwordhash',
  'password_hash',
  'currentpassword',
  'newpassword',
  'token',
  'tokenhash',
  'token_hash',
  'csrftoken',
  'csrf_token',
  'sessiontoken',
  'secret',
]);

function sanitizeValue(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map((item) => sanitizeValue(item));
  if (value instanceof Date) return value.toISOString();

  if (typeof value === 'object') {
    const cleaned: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) continue;
      cleaned[key] = sanitizeValue(nested);
    }
    return cleaned;
  }
  return value;
}

export function sanitizeAuditPayload(
  data: Record<string, unknown> | null | undefined,
): Record<string, unknown> | null {
  if (!data) return null;
  return sanitizeValue(data) as Record<string, unknown>;
}

export interface RecordAuditInput {
  userId?: string | null;
  action: NewAuditLogRow['action'];
  entity: string;
  entityId?: string | null;
  beforeData?: Record<string, unknown> | null;
  afterData?: Record<string, unknown> | null;
  ipAddress: string;
  createdAt?: Date;
}

export interface AuditRepository {
  record(entry: RecordAuditInput): Promise<void>;
  listRecent(params: { limit: number; offset: number; entity?: string }): Promise<AuditLogRow[]>;
  countContentChangesSince(since: Date | null): Promise<number>;
}

export class DrizzleAuditRepository implements AuditRepository {
  private readonly getDb: () => AdminDatabase;

  constructor(getDb: () => AdminDatabase) {
    this.getDb = getDb;
  }

  async record(entry: RecordAuditInput): Promise<void> {
    await this.getDb().insert(auditLogs).values({
      userId: entry.userId ?? null,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId ?? null,
      beforeData: sanitizeAuditPayload(entry.beforeData),
      afterData: sanitizeAuditPayload(entry.afterData),
      ipAddress: entry.ipAddress,
      ...(entry.createdAt ? { createdAt: entry.createdAt } : {}),
    });
  }

  async listRecent(params: { limit: number; offset: number; entity?: string }): Promise<AuditLogRow[]> {
    const query = this.getDb().select().from(auditLogs);
    if (params.entity) {
      return query
        .where(eq(auditLogs.entity, params.entity))
        .orderBy(desc(auditLogs.createdAt))
        .limit(params.limit)
        .offset(params.offset);
    }
    return query
      .orderBy(desc(auditLogs.createdAt))
      .limit(params.limit)
      .offset(params.offset);
  }

  async countContentChangesSince(since: Date | null): Promise<number> {
    const conditions = [
      inArray(auditLogs.entity, [...CONTENT_AUDIT_ENTITIES]),
      inArray(auditLogs.action, [...CONTENT_MUTATION_ACTIONS]),
    ];
    if (since) {
      conditions.push(gt(auditLogs.createdAt, since));
    }
    const rows = await this.getDb()
      .select({ total: count() })
      .from(auditLogs)
      .where(and(...conditions));
    return Number(rows[0]?.total ?? 0);
  }
}
