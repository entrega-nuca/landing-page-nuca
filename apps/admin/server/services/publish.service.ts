import { AppError, tooManyRequests } from '../http/errors.js';
import type { PublishHistoryRow } from '../models/schema.js';
import type { AuditRepository } from '../repositories/audit.repository.js';
import type { PublishRepository } from '../repositories/publish.repository.js';
import type { ActorContext } from './institutional.service.js';

export const PUBLISH_COOLDOWN_SECONDS = 60;

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface PublishServiceDeps {
  publishRepo: PublishRepository;
  auditRepo: AuditRepository;
  deployHookUrl: string;
  fetchFn?: FetchLike;
  now?: () => Date;
}

export interface PublishStatusResult {
  hasPendingChanges: boolean;
  pendingChangesCount: number;
  lastPublishedAt: string | null;
  cooldownRemainingSeconds: number;
  recentHistory: PublishHistoryRow[];
}

export class PublishService {
  private readonly publishRepo: PublishRepository;
  private readonly auditRepo: AuditRepository;
  private readonly deployHookUrl: string;
  private readonly fetchFn: FetchLike;
  private readonly now: () => Date;

  constructor(deps: PublishServiceDeps) {
    this.publishRepo = deps.publishRepo;
    this.auditRepo = deps.auditRepo;
    this.deployHookUrl = deps.deployHookUrl;
    this.fetchFn = deps.fetchFn ?? ((url, init) => globalThis.fetch(url, init));
    this.now = deps.now ?? (() => new Date());
  }

  private computeCooldownRemaining(latestTriggered: PublishHistoryRow | null, now: Date): number {
    if (!latestTriggered) return 0;
    const elapsedSeconds = Math.floor((now.getTime() - latestTriggered.createdAt.getTime()) / 1000);
    return Math.max(0, PUBLISH_COOLDOWN_SECONDS - elapsedSeconds);
  }

  async getStatus(): Promise<PublishStatusResult> {
    const currentNow = this.now();
    const [latestTriggered, recentHistory] = await Promise.all([
      this.publishRepo.findLatestTriggered(),
      this.publishRepo.listRecent(10),
    ]);

    const pendingChangesCount = await this.auditRepo.countContentChangesSince(
      latestTriggered?.createdAt ?? null,
    );

    return {
      hasPendingChanges: pendingChangesCount > 0,
      pendingChangesCount,
      lastPublishedAt: latestTriggered ? latestTriggered.createdAt.toISOString() : null,
      cooldownRemainingSeconds: this.computeCooldownRemaining(latestTriggered, currentNow),
      recentHistory,
    };
  }

  async trigger(actor: ActorContext): Promise<{ record: PublishHistoryRow; changesCount: number }> {
    if (!this.deployHookUrl) {
      throw new AppError(
        503,
        'DEPLOY_HOOK_NOT_CONFIGURED',
        'Publicação automática ainda não está configurada neste ambiente.',
      );
    }

    const currentNow = this.now();
    const latestTriggered = await this.publishRepo.findLatestTriggered();
    const cooldownRemainingSeconds = this.computeCooldownRemaining(latestTriggered, currentNow);

    if (cooldownRemainingSeconds > 0) {
      throw tooManyRequests(
        `Aguarde ${cooldownRemainingSeconds}s antes de disparar uma nova publicação.`,
        { cooldownRemainingSeconds },
      );
    }

    const changesCount = await this.auditRepo.countContentChangesSince(
      latestTriggered?.createdAt ?? null,
    );

    let hookOk = false;
    try {
      const response = await this.fetchFn(this.deployHookUrl, { method: 'POST' });
      hookOk = response.ok;
    } catch {
      hookOk = false;
    }

    if (!hookOk) {
      await this.publishRepo.create({
        triggeredBy: actor.userId,
        status: 'FAILED',
        changesCount,
        createdAt: currentNow,
      });
      throw new AppError(
        502,
        'DEPLOY_HOOK_FAILED',
        'Falha ao acionar o Deploy Hook na Vercel.',
      );
    }

    const record = await this.publishRepo.create({
      triggeredBy: actor.userId,
      status: 'TRIGGERED',
      changesCount,
      createdAt: currentNow,
    });

    await this.auditRepo.record({
      userId: actor.userId,
      action: 'PUBLISH',
      entity: 'site',
      entityId: record.id,
      afterData: { changesCount, publishId: record.id },
      ipAddress: actor.ipAddress,
      createdAt: currentNow,
    });

    return { record, changesCount };
  }
}
