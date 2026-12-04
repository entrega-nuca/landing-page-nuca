import { badRequest, notFound } from '../http/errors.js';
import type { FaqItemRow } from '../models/schema.js';
import type { AuditRepository } from '../repositories/audit.repository.js';
import type {
  FaqCreateInput,
  FaqRepository,
  FaqUpdateInput,
} from '../repositories/faq.repository.js';
import type { ActorContext } from './institutional.service.js';

export interface FaqServiceDeps {
  faqRepo: FaqRepository;
  auditRepo: AuditRepository;
  now?: () => Date;
}

export class FaqService {
  private readonly faqRepo: FaqRepository;
  private readonly auditRepo: AuditRepository;
  private readonly now: () => Date;

  constructor(deps: FaqServiceDeps) {
    this.faqRepo = deps.faqRepo;
    this.auditRepo = deps.auditRepo;
    this.now = deps.now ?? (() => new Date());
  }

  async list(): Promise<FaqItemRow[]> {
    return this.faqRepo.listAll();
  }

  async create(input: FaqCreateInput, actor: ActorContext): Promise<FaqItemRow> {
    const currentNow = this.now();
    const item = await this.faqRepo.create(input, currentNow);

    await this.auditRepo.record({
      userId: actor.userId,
      action: 'CREATE',
      entity: 'faq_items',
      entityId: item.id,
      afterData: { ...item },
      ipAddress: actor.ipAddress,
      createdAt: currentNow,
    });

    return item;
  }

  async update(id: string, input: FaqUpdateInput, actor: ActorContext): Promise<FaqItemRow> {
    const currentNow = this.now();
    const before = await this.faqRepo.findById(id);
    if (!before) {
      throw notFound('Pergunta não encontrada.');
    }

    const updated = await this.faqRepo.update(id, input, currentNow);
    if (!updated) {
      throw notFound('Pergunta não encontrada.');
    }

    await this.auditRepo.record({
      userId: actor.userId,
      action: 'UPDATE',
      entity: 'faq_items',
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
    const before = await this.faqRepo.findById(id);
    if (!before) {
      throw notFound('Pergunta não encontrada.');
    }

    const deleted = await this.faqRepo.delete(id);
    if (!deleted) {
      throw notFound('Pergunta não encontrada.');
    }

    await this.auditRepo.record({
      userId: actor.userId,
      action: 'DELETE',
      entity: 'faq_items',
      entityId: id,
      beforeData: { ...before },
      ipAddress: actor.ipAddress,
      createdAt: currentNow,
    });
  }

  async reorder(ids: string[], actor: ActorContext): Promise<FaqItemRow[]> {
    const currentNow = this.now();
    const uniqueIds = new Set(ids);
    if (uniqueIds.size !== ids.length) {
      throw badRequest('A lista de ordenação contém IDs duplicados.');
    }

    const existing = await this.faqRepo.listAll();
    const existingIds = new Set(existing.map((f) => f.id));
    for (const id of ids) {
      if (!existingIds.has(id)) {
        throw badRequest('Um ou mais IDs informados não existem.');
      }
    }

    const items = await this.faqRepo.reorder(ids, currentNow);

    await this.auditRepo.record({
      userId: actor.userId,
      action: 'REORDER',
      entity: 'faq_items',
      afterData: { ids },
      ipAddress: actor.ipAddress,
      createdAt: currentNow,
    });

    return items;
  }
}
