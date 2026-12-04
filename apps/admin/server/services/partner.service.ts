import { badRequest, notFound } from '../http/errors.js';
import type { PartnerRow } from '../models/schema.js';
import type { AuditRepository } from '../repositories/audit.repository.js';
import type {
  PartnerCreateInput,
  PartnerRepository,
  PartnerUpdateInput,
} from '../repositories/partner.repository.js';
import type { ActorContext } from './institutional.service.js';
import type { MediaService } from './media.service.js';

export interface PartnerServiceDeps {
  partnerRepo: PartnerRepository;
  mediaService: MediaService;
  auditRepo: AuditRepository;
  now?: () => Date;
}

export class PartnerService {
  private readonly partnerRepo: PartnerRepository;
  private readonly mediaService: MediaService;
  private readonly auditRepo: AuditRepository;
  private readonly now: () => Date;

  constructor(deps: PartnerServiceDeps) {
    this.partnerRepo = deps.partnerRepo;
    this.mediaService = deps.mediaService;
    this.auditRepo = deps.auditRepo;
    this.now = deps.now ?? (() => new Date());
  }

  async list(): Promise<PartnerRow[]> {
    return this.partnerRepo.listAll();
  }

  async create(input: PartnerCreateInput, actor: ActorContext): Promise<PartnerRow> {
    const currentNow = this.now();
    const item = await this.partnerRepo.create(input, currentNow);

    await this.auditRepo.record({
      userId: actor.userId,
      action: 'CREATE',
      entity: 'partners',
      entityId: item.id,
      afterData: { ...item },
      ipAddress: actor.ipAddress,
      createdAt: currentNow,
    });

    return item;
  }

  async update(id: string, input: PartnerUpdateInput, actor: ActorContext): Promise<PartnerRow> {
    const currentNow = this.now();
    const before = await this.partnerRepo.findById(id);
    if (!before) {
      throw notFound('Parceiro não encontrado.');
    }

    const updated = await this.partnerRepo.update(id, input, currentNow);
    if (!updated) {
      throw notFound('Parceiro não encontrado.');
    }

    if (input.logoUrl && input.logoUrl !== before.logoUrl) {
      await this.mediaService.deleteLogoIfBlob(before.logoUrl);
    }

    await this.auditRepo.record({
      userId: actor.userId,
      action: 'UPDATE',
      entity: 'partners',
      entityId: updated.id,
      beforeData: { ...before },
      afterData: { ...updated },
      ipAddress: actor.ipAddress,
      createdAt: currentNow,
    });

    return updated;
  }

  async delete(id: string, actor: ActorContext): Promise<void> {
    const currentNow = this.now();
    const before = await this.partnerRepo.findById(id);
    if (!before) {
      throw notFound('Parceiro não encontrado.');
    }

    const deleted = await this.partnerRepo.delete(id);
    if (!deleted) {
      throw notFound('Parceiro não encontrado.');
    }

    await this.mediaService.deleteLogoIfBlob(before.logoUrl);

    await this.auditRepo.record({
      userId: actor.userId,
      action: 'DELETE',
      entity: 'partners',
      entityId: id,
      beforeData: { ...before },
      ipAddress: actor.ipAddress,
      createdAt: currentNow,
    });
  }

  async reorder(ids: string[], actor: ActorContext): Promise<PartnerRow[]> {
    const currentNow = this.now();
    const uniqueIds = new Set(ids);
    if (uniqueIds.size !== ids.length) {
      throw badRequest('A lista de ordenação contém IDs duplicados.');
    }

    const existing = await this.partnerRepo.listAll();
    const existingIds = new Set(existing.map((p) => p.id));
    for (const id of ids) {
      if (!existingIds.has(id)) {
        throw badRequest('Um ou mais IDs informados não existem.');
      }
    }

    const items = await this.partnerRepo.reorder(ids, currentNow);

    await this.auditRepo.record({
      userId: actor.userId,
      action: 'REORDER',
      entity: 'partners',
      afterData: { ids },
      ipAddress: actor.ipAddress,
      createdAt: currentNow,
    });

    return items;
  }
}
