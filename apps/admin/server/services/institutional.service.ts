import { notFound } from '../http/errors.js';
import type { InstitutionalConfigRow } from '../models/schema.js';
import type { AuditRepository } from '../repositories/audit.repository.js';
import type {
  InstitutionalRepository,
  InstitutionalUpdateInput,
} from '../repositories/institutional.repository.js';
import type { UniversityRepository } from '../repositories/university.repository.js';

export interface ActorContext {
  userId: string;
  ipAddress: string;
}

export interface InstitutionalServiceDeps {
  institutionalRepo: InstitutionalRepository;
  universityRepo: UniversityRepository;
  auditRepo: AuditRepository;
  now?: () => Date;
}

export class InstitutionalService {
  private readonly institutionalRepo: InstitutionalRepository;
  private readonly universityRepo: UniversityRepository;
  private readonly auditRepo: AuditRepository;
  private readonly now: () => Date;

  constructor(deps: InstitutionalServiceDeps) {
    this.institutionalRepo = deps.institutionalRepo;
    this.universityRepo = deps.universityRepo;
    this.auditRepo = deps.auditRepo;
    this.now = deps.now ?? (() => new Date());
  }

  async get(): Promise<{ config: InstitutionalConfigRow; institutionsCount: number }> {
    const [config, institutionsCount] = await Promise.all([
      this.institutionalRepo.get(),
      this.universityRepo.countActive(),
    ]);
    if (!config) {
      throw notFound('Configuração institucional não encontrada.');
    }
    return { config, institutionsCount };
  }

  async update(
    input: InstitutionalUpdateInput,
    actor: ActorContext,
  ): Promise<{ config: InstitutionalConfigRow; institutionsCount: number }> {
    const currentNow = this.now();
    const before = await this.institutionalRepo.get();
    const after = await this.institutionalRepo.upsert(input, actor.userId, currentNow);
    const institutionsCount = await this.universityRepo.countActive();

    await this.auditRepo.record({
      userId: actor.userId,
      action: 'UPDATE',
      entity: 'institutional_config',
      entityId: '1',
      beforeData: before ? { ...before } : null,
      afterData: { ...after },
      ipAddress: actor.ipAddress,
      createdAt: currentNow,
    });

    return { config: after, institutionsCount };
  }
}
