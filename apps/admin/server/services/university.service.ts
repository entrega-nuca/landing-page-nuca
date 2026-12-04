import { badRequest, conflict, notFound } from '../http/errors.js';
import type { UniversityRow } from '../models/schema.js';
import type { AuditRepository } from '../repositories/audit.repository.js';
import type {
  UniversityCreateInput,
  UniversityRepository,
  UniversityUpdateInput,
} from '../repositories/university.repository.js';
import type { ActorContext } from './institutional.service.js';
import type { MediaService } from './media.service.js';

export interface UniversityServiceDeps {
  universityRepo: UniversityRepository;
  mediaService: MediaService;
  auditRepo: AuditRepository;
  now?: () => Date;
}

export class UniversityService {
  private readonly universityRepo: UniversityRepository;
  private readonly mediaService: MediaService;
  private readonly auditRepo: AuditRepository;
  private readonly now: () => Date;

  constructor(deps: UniversityServiceDeps) {
    this.universityRepo = deps.universityRepo;
    this.mediaService = deps.mediaService;
    this.auditRepo = deps.auditRepo;
    this.now = deps.now ?? (() => new Date());
  }

  async list(): Promise<{ items: UniversityRow[]; activeCount: number }> {
    const items = await this.universityRepo.listAll();
    const activeCount = items.filter((u) => u.isActive).length;
    return { items, activeCount };
  }

  async create(
    input: UniversityCreateInput,
    actor: ActorContext,
  ): Promise<{ item: UniversityRow; institutionsCount: number }> {
    const currentNow = this.now();
    const existing = await this.universityRepo.findBySlug(input.slug);
    if (existing) {
      throw conflict('Já existe uma faculdade cadastrada com este slug.');
    }

    const item = await this.universityRepo.create(input, currentNow);
    const institutionsCount = await this.universityRepo.countActive();

    await this.auditRepo.record({
      userId: actor.userId,
      action: 'CREATE',
      entity: 'universities',
      entityId: item.id,
      afterData: { ...item },
      ipAddress: actor.ipAddress,
      createdAt: currentNow,
    });

    return { item, institutionsCount };
  }

  async update(
    id: string,
    input: UniversityUpdateInput,
    actor: ActorContext,
  ): Promise<{ item: UniversityRow; institutionsCount: number }> {
    const currentNow = this.now();
    const before = await this.universityRepo.findById(id);
    if (!before) {
      throw notFound('Faculdade não encontrada.');
    }

    if (input.slug && input.slug !== before.slug) {
      const slugOwner = await this.universityRepo.findBySlug(input.slug);
      if (slugOwner && slugOwner.id !== id) {
        throw conflict('Já existe outra faculdade cadastrada com este slug.');
      }
    }

    const updated = await this.universityRepo.update(id, input, currentNow);
    if (!updated) {
      throw notFound('Faculdade não encontrada.');
    }

    if (input.logoUrl && input.logoUrl !== before.logoUrl) {
      await this.mediaService.deleteLogoIfBlob(before.logoUrl);
    }

    const institutionsCount = await this.universityRepo.countActive();

    await this.auditRepo.record({
      userId: actor.userId,
      action: 'UPDATE',
      entity: 'universities',
      entityId: updated.id,
      beforeData: { ...before },
      afterData: { ...updated },
      ipAddress: actor.ipAddress,
      createdAt: currentNow,
    });

    return { item: updated, institutionsCount };
  }

  async delete(id: string, actor: ActorContext): Promise<{ institutionsCount: number }> {
    const currentNow = this.now();
    const before = await this.universityRepo.findById(id);
    if (!before) {
      throw notFound('Faculdade não encontrada.');
    }

    const deleted = await this.universityRepo.delete(id);
    if (!deleted) {
      throw notFound('Faculdade não encontrada.');
    }

    await this.mediaService.deleteLogoIfBlob(before.logoUrl);
    const institutionsCount = await this.universityRepo.countActive();

    await this.auditRepo.record({
      userId: actor.userId,
      action: 'DELETE',
      entity: 'universities',
      entityId: id,
      beforeData: { ...before },
      ipAddress: actor.ipAddress,
      createdAt: currentNow,
    });

    return { institutionsCount };
  }

  async reorder(ids: string[], actor: ActorContext): Promise<{ items: UniversityRow[] }> {
    const currentNow = this.now();
    const uniqueIds = new Set(ids);
    if (uniqueIds.size !== ids.length) {
      throw badRequest('A lista de ordenação contém IDs duplicados.');
    }

    const existing = await this.universityRepo.listAll();
    const existingIds = new Set(existing.map((u) => u.id));
    for (const id of ids) {
      if (!existingIds.has(id)) {
        throw badRequest('Um ou mais IDs informados não existem.');
      }
    }

    const items = await this.universityRepo.reorder(ids, currentNow);

    await this.auditRepo.record({
      userId: actor.userId,
      action: 'REORDER',
      entity: 'universities',
      afterData: { ids },
      ipAddress: actor.ipAddress,
      createdAt: currentNow,
    });

    return { items };
  }
}
