import { randomUUID } from 'node:crypto';
import type {
  AdminSessionRow,
  AdminUserRow,
  AuditLogRow,
  FaqItemRow,
  InstitutionalConfigRow,
  NewAdminSessionRow,
  PartnerRow,
  PublishHistoryRow,
  UniversityRow,
} from '../../models/schema.js';
import {
  CONTENT_AUDIT_ENTITIES,
  CONTENT_MUTATION_ACTIONS,
  sanitizeAuditPayload,
  type AuditRepository,
  type RecordAuditInput,
} from '../../repositories/audit.repository.js';
import type { FaqCreateInput, FaqRepository, FaqUpdateInput } from '../../repositories/faq.repository.js';
import type {
  InstitutionalRepository,
  InstitutionalUpdateInput,
} from '../../repositories/institutional.repository.js';
import type { MediaRepository } from '../../repositories/media.repository.js';
import type {
  PartnerCreateInput,
  PartnerRepository,
  PartnerUpdateInput,
} from '../../repositories/partner.repository.js';
import type { CreatePublishRecordInput, PublishRepository } from '../../repositories/publish.repository.js';
import type { RateLimitRepository, RateLimitResult } from '../../repositories/rateLimit.repository.js';
import type { SessionRepository } from '../../repositories/session.repository.js';
import type {
  UniversityCreateInput,
  UniversityRepository,
  UniversityUpdateInput,
} from '../../repositories/university.repository.js';
import type {
  CreateAdminUserInput,
  UpdateAdminUserInput,
  UserRepository,
} from '../../repositories/user.repository.js';
import type { AdminHandlerDeps } from '../../router.js';
import type { FetchLike } from '../../services/publish.service.js';

export class InMemoryUserRepository implements UserRepository {
  readonly users = new Map<string, AdminUserRow>();

  seed(user: AdminUserRow): void {
    this.users.set(user.id, { ...user });
  }

  async findByEmail(email: string): Promise<AdminUserRow | null> {
    for (const u of this.users.values()) {
      if (u.email === email) return { ...u };
    }
    return null;
  }

  async findById(id: string): Promise<AdminUserRow | null> {
    const u = this.users.get(id);
    return u ? { ...u } : null;
  }

  async listAll(): Promise<AdminUserRow[]> {
    return Array.from(this.users.values())
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map((u) => ({ ...u }));
  }

  async create(data: CreateAdminUserInput): Promise<AdminUserRow> {
    const now = new Date();
    const row: AdminUserRow = {
      id: randomUUID(),
      name: data.name,
      email: data.email,
      passwordHash: data.passwordHash,
      role: data.role,
      isActive: true,
      failedAttempts: 0,
      lockedUntil: null,
      lastLoginAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.users.set(row.id, row);
    return { ...row };
  }

  async update(id: string, data: UpdateAdminUserInput, now: Date): Promise<AdminUserRow | null> {
    const existing = this.users.get(id);
    if (!existing) return null;
    const updated: AdminUserRow = {
      ...existing,
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.role !== undefined ? { role: data.role } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      updatedAt: now,
    };
    this.users.set(id, updated);
    return { ...updated };
  }

  async recordLoginFailure(
    id: string,
    params: { failedAttempts: number; lockedUntil: Date | null; now: Date },
  ): Promise<void> {
    const existing = this.users.get(id);
    if (!existing) return;
    this.users.set(id, {
      ...existing,
      failedAttempts: params.failedAttempts,
      lockedUntil: params.lockedUntil,
      updatedAt: params.now,
    });
  }

  async recordLoginSuccess(id: string, now: Date): Promise<AdminUserRow | null> {
    const existing = this.users.get(id);
    if (!existing) return null;
    const updated: AdminUserRow = {
      ...existing,
      failedAttempts: 0,
      lockedUntil: null,
      lastLoginAt: now,
      updatedAt: now,
    };
    this.users.set(id, updated);
    return { ...updated };
  }

  async unlockAccount(id: string, now: Date): Promise<AdminUserRow | null> {
    const existing = this.users.get(id);
    if (!existing) return null;
    const updated: AdminUserRow = {
      ...existing,
      failedAttempts: 0,
      lockedUntil: null,
      updatedAt: now,
    };
    this.users.set(id, updated);
    return { ...updated };
  }

  async updatePassword(id: string, passwordHash: string, now: Date): Promise<AdminUserRow | null> {
    const existing = this.users.get(id);
    if (!existing) return null;
    const updated: AdminUserRow = {
      ...existing,
      passwordHash,
      updatedAt: now,
    };
    this.users.set(id, updated);
    return { ...updated };
  }

  async countActiveSuperAdmins(): Promise<number> {
    let total = 0;
    for (const u of this.users.values()) {
      if (u.role === 'super_admin' && u.isActive) total += 1;
    }
    return total;
  }

  async delete(id: string): Promise<boolean> {
    return this.users.delete(id);
  }
}

export class InMemorySessionRepository implements SessionRepository {
  readonly sessions = new Map<string, AdminSessionRow>();

  async create(data: NewAdminSessionRow): Promise<AdminSessionRow> {
    const row: AdminSessionRow = {
      id: randomUUID(),
      userId: data.userId,
      tokenHash: data.tokenHash,
      csrfToken: data.csrfToken,
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
      expiresAt: data.expiresAt,
      revokedAt: data.revokedAt ?? null,
      createdAt: new Date(),
    };
    this.sessions.set(row.id, row);
    return { ...row };
  }

  async findActiveByTokenHash(tokenHash: string, now: Date): Promise<AdminSessionRow | null> {
    for (const s of this.sessions.values()) {
      if (s.tokenHash === tokenHash && s.revokedAt === null && s.expiresAt > now) {
        return { ...s };
      }
    }
    return null;
  }

  async revokeById(id: string, now: Date): Promise<void> {
    const existing = this.sessions.get(id);
    if (existing && existing.revokedAt === null) {
      this.sessions.set(id, { ...existing, revokedAt: now });
    }
  }

  async revokeAllForUser(userId: string, now: Date): Promise<void> {
    for (const [id, session] of this.sessions.entries()) {
      if (session.userId === userId && session.revokedAt === null) {
        this.sessions.set(id, { ...session, revokedAt: now });
      }
    }
  }
}

export class InMemoryAuditRepository implements AuditRepository {
  readonly logs: AuditLogRow[] = [];
  private readonly now: () => Date;

  constructor(now?: () => Date) {
    this.now = now ?? (() => new Date());
  }

  async record(entry: RecordAuditInput): Promise<void> {
    this.logs.unshift({
      id: randomUUID(),
      userId: entry.userId ?? null,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId ?? null,
      beforeData: sanitizeAuditPayload(entry.beforeData),
      afterData: sanitizeAuditPayload(entry.afterData),
      ipAddress: entry.ipAddress,
      createdAt: entry.createdAt ?? this.now(),
    });
  }

  async listRecent(params: { limit: number; offset: number; entity?: string }): Promise<AuditLogRow[]> {
    const filtered = params.entity
      ? this.logs.filter((l) => l.entity === params.entity)
      : this.logs;
    return filtered.slice(params.offset, params.offset + params.limit);
  }

  async countContentChangesSince(since: Date | null): Promise<number> {
    const entities = new Set<string>(CONTENT_AUDIT_ENTITIES);
    const actions = new Set<string>(CONTENT_MUTATION_ACTIONS);
    return this.logs.filter(
      (log) =>
        entities.has(log.entity) &&
        actions.has(log.action) &&
        (since === null || log.createdAt > since),
    ).length;
  }
}

export class InMemoryRateLimitRepository implements RateLimitRepository {
  private readonly loginCounts = new Map<string, number>();
  private readonly apiCounts = new Map<string, number>();
  private readonly maxLoginAttempts: number;
  private readonly maxApiRequests: number;

  constructor(options?: { maxLoginAttempts?: number; maxApiRequests?: number }) {
    this.maxLoginAttempts = options?.maxLoginAttempts ?? 5;
    this.maxApiRequests = options?.maxApiRequests ?? 500;
  }

  async checkLoginLimit(ip: string): Promise<RateLimitResult> {
    const count = (this.loginCounts.get(ip) ?? 0) + 1;
    this.loginCounts.set(ip, count);
    if (count > this.maxLoginAttempts) {
      return { allowed: false, resetAt: Date.now() + 15 * 60 * 1000 };
    }
    return { allowed: true };
  }

  async checkApiLimit(ip: string): Promise<RateLimitResult> {
    const count = (this.apiCounts.get(ip) ?? 0) + 1;
    this.apiCounts.set(ip, count);
    if (count > this.maxApiRequests) {
      return { allowed: false, resetAt: Date.now() + 60 * 1000 };
    }
    return { allowed: true };
  }
}

export class InMemoryMediaRepository implements MediaRepository {
  readonly files = new Map<string, Buffer>();
  readonly deletedUrls: string[] = [];

  async uploadWebp(pathname: string, buffer: Buffer): Promise<{ url: string; pathname: string }> {
    const url = `https://test-store.public.blob.vercel-storage.com/${pathname}`;
    this.files.set(url, Buffer.from(buffer));
    return { url, pathname };
  }

  async deleteByUrl(url: string): Promise<void> {
    this.deletedUrls.push(url);
    this.files.delete(url);
  }
}

export class InMemoryInstitutionalRepository implements InstitutionalRepository {
  config: InstitutionalConfigRow | null;

  constructor(initial?: InstitutionalConfigRow | null) {
    this.config = initial ?? {
      id: 1,
      mission:
        'Formar, por meio da vivência empresarial, líderes comprometidos e capazes de transformar o Brasil em um país empreendedor.',
      vision:
        'Consolidar-se como a conexão essencial entre o ambiente universitário e o mercado de trabalho, desenvolvendo as habilidades que o futuro exige.',
      values: ['Postura Empreendedora', 'Compromisso com Resultado', 'Educação', 'Juventude'],
      contactEmail: 'henry.honda@nucleocampinas.org',
      citiesCount: 11,
      ejsCount: 47,
      juniorEntrepreneursLabel: '1k+',
      federatedEjsLabel: '+45',
      revenueValue: '+2,2',
      revenueUnit: 'milhões de R$',
      revenueShortLabel: 'R$ +2,2M',
      impactYearsLabel: '+15',
      impactProjectsLabel: '+20',
      updatedBy: null,
      updatedAt: new Date('2026-12-04T12:00:00.000Z'),
    };
  }

  async get(): Promise<InstitutionalConfigRow | null> {
    return this.config ? { ...this.config, values: [...this.config.values] } : null;
  }

  async upsert(
    data: InstitutionalUpdateInput,
    updatedBy: string,
    now: Date,
  ): Promise<InstitutionalConfigRow> {
    this.config = {
      id: 1,
      ...data,
      values: [...data.values],
      updatedBy,
      updatedAt: now,
    };
    return { ...this.config, values: [...this.config.values] };
  }
}

export class InMemoryUniversityRepository implements UniversityRepository {
  readonly items = new Map<string, UniversityRow>();

  async listAll(): Promise<UniversityRow[]> {
    return Array.from(this.items.values())
      .sort((a, b) => a.displayOrder - b.displayOrder || a.createdAt.getTime() - b.createdAt.getTime())
      .map((u) => ({ ...u }));
  }

  async countActive(): Promise<number> {
    let total = 0;
    for (const u of this.items.values()) {
      if (u.isActive) total += 1;
    }
    return total;
  }

  async findById(id: string): Promise<UniversityRow | null> {
    const u = this.items.get(id);
    return u ? { ...u } : null;
  }

  async findBySlug(slug: string): Promise<UniversityRow | null> {
    for (const u of this.items.values()) {
      if (u.slug === slug) return { ...u };
    }
    return null;
  }

  async create(data: UniversityCreateInput, now: Date): Promise<UniversityRow> {
    const row: UniversityRow = {
      id: randomUUID(),
      ...data,
      createdAt: now,
      updatedAt: now,
    };
    this.items.set(row.id, row);
    return { ...row };
  }

  async update(
    id: string,
    data: UniversityUpdateInput,
    now: Date,
  ): Promise<UniversityRow | null> {
    const existing = this.items.get(id);
    if (!existing) return null;
    const updated: UniversityRow = { ...existing, ...data, updatedAt: now };
    this.items.set(id, updated);
    return { ...updated };
  }

  async delete(id: string): Promise<boolean> {
    return this.items.delete(id);
  }

  async reorder(ids: string[], now: Date): Promise<UniversityRow[]> {
    ids.forEach((id, index) => {
      const item = this.items.get(id);
      if (item) {
        this.items.set(id, { ...item, displayOrder: index + 1, updatedAt: now });
      }
    });
    return this.listAll();
  }
}

export class InMemoryPartnerRepository implements PartnerRepository {
  readonly items = new Map<string, PartnerRow>();

  async listAll(): Promise<PartnerRow[]> {
    return Array.from(this.items.values())
      .sort((a, b) => a.displayOrder - b.displayOrder || a.createdAt.getTime() - b.createdAt.getTime())
      .map((p) => ({ ...p }));
  }

  async findById(id: string): Promise<PartnerRow | null> {
    const p = this.items.get(id);
    return p ? { ...p } : null;
  }

  async create(data: PartnerCreateInput, now: Date): Promise<PartnerRow> {
    const row: PartnerRow = {
      id: randomUUID(),
      ...data,
      createdAt: now,
      updatedAt: now,
    };
    this.items.set(row.id, row);
    return { ...row };
  }

  async update(id: string, data: PartnerUpdateInput, now: Date): Promise<PartnerRow | null> {
    const existing = this.items.get(id);
    if (!existing) return null;
    const updated: PartnerRow = { ...existing, ...data, updatedAt: now };
    this.items.set(id, updated);
    return { ...updated };
  }

  async delete(id: string): Promise<boolean> {
    return this.items.delete(id);
  }

  async reorder(ids: string[], now: Date): Promise<PartnerRow[]> {
    ids.forEach((id, index) => {
      const item = this.items.get(id);
      if (item) {
        this.items.set(id, { ...item, displayOrder: index + 1, updatedAt: now });
      }
    });
    return this.listAll();
  }
}

export class InMemoryFaqRepository implements FaqRepository {
  readonly items = new Map<string, FaqItemRow>();

  async listAll(): Promise<FaqItemRow[]> {
    return Array.from(this.items.values())
      .sort((a, b) => a.displayOrder - b.displayOrder || a.createdAt.getTime() - b.createdAt.getTime())
      .map((f) => ({ ...f }));
  }

  async findById(id: string): Promise<FaqItemRow | null> {
    const f = this.items.get(id);
    return f ? { ...f } : null;
  }

  async create(data: FaqCreateInput, now: Date): Promise<FaqItemRow> {
    const row: FaqItemRow = {
      id: randomUUID(),
      ...data,
      createdAt: now,
      updatedAt: now,
    };
    this.items.set(row.id, row);
    return { ...row };
  }

  async update(id: string, data: FaqUpdateInput, now: Date): Promise<FaqItemRow | null> {
    const existing = this.items.get(id);
    if (!existing) return null;
    const updated: FaqItemRow = { ...existing, ...data, updatedAt: now };
    this.items.set(id, updated);
    return { ...updated };
  }

  async delete(id: string): Promise<boolean> {
    return this.items.delete(id);
  }

  async reorder(ids: string[], now: Date): Promise<FaqItemRow[]> {
    ids.forEach((id, index) => {
      const item = this.items.get(id);
      if (item) {
        this.items.set(id, { ...item, displayOrder: index + 1, updatedAt: now });
      }
    });
    return this.listAll();
  }
}

export class InMemoryPublishRepository implements PublishRepository {
  readonly records: PublishHistoryRow[] = [];

  async create(input: CreatePublishRecordInput): Promise<PublishHistoryRow> {
    const row: PublishHistoryRow = {
      id: randomUUID(),
      triggeredBy: input.triggeredBy,
      status: input.status,
      changesCount: input.changesCount,
      createdAt: input.createdAt,
    };
    this.records.unshift(row);
    return { ...row };
  }

  async findLatestTriggered(): Promise<PublishHistoryRow | null> {
    const found = this.records.find((r) => r.status === 'TRIGGERED');
    return found ? { ...found } : null;
  }

  async listRecent(limit: number): Promise<PublishHistoryRow[]> {
    return this.records.slice(0, limit).map((r) => ({ ...r }));
  }
}

export function createInMemoryAdminDeps(options?: {
  maxLoginAttempts?: number;
  now?: () => Date;
  fetchFn?: FetchLike;
}): {
  deps: AdminHandlerDeps;
  userRepo: InMemoryUserRepository;
  sessionRepo: InMemorySessionRepository;
  auditRepo: InMemoryAuditRepository;
  rateLimitRepo: InMemoryRateLimitRepository;
  mediaRepo: InMemoryMediaRepository;
  institutionalRepo: InMemoryInstitutionalRepository;
  universityRepo: InMemoryUniversityRepository;
  partnerRepo: InMemoryPartnerRepository;
  faqRepo: InMemoryFaqRepository;
  publishRepo: InMemoryPublishRepository;
} {
  const userRepo = new InMemoryUserRepository();
  const sessionRepo = new InMemorySessionRepository();
  const auditRepo = new InMemoryAuditRepository(options?.now);
  const rateLimitRepo = new InMemoryRateLimitRepository({
    maxLoginAttempts: options?.maxLoginAttempts ?? 5,
  });
  const mediaRepo = new InMemoryMediaRepository();
  const institutionalRepo = new InMemoryInstitutionalRepository();
  const universityRepo = new InMemoryUniversityRepository();
  const partnerRepo = new InMemoryPartnerRepository();
  const faqRepo = new InMemoryFaqRepository();
  const publishRepo = new InMemoryPublishRepository();

  return {
    userRepo,
    sessionRepo,
    auditRepo,
    rateLimitRepo,
    mediaRepo,
    institutionalRepo,
    universityRepo,
    partnerRepo,
    faqRepo,
    publishRepo,
    deps: {
      userRepo,
      sessionRepo,
      auditRepo,
      rateLimitRepo,
      mediaRepo,
      institutionalRepo,
      universityRepo,
      partnerRepo,
      faqRepo,
      publishRepo,
      allowedOrigin: 'https://admin.nucleocampinas.org',
      deployHookUrl: 'https://api.vercel.com/v1/integrations/deploy/mock-hook',
      fetchFn: options?.fetchFn ?? (async () => new Response(JSON.stringify({ job: { id: 'ok' } }), { status: 201 })),
      now: options?.now,
    },
  };
}
