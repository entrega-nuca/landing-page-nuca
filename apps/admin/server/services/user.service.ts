import bcrypt from 'bcryptjs';
import { badRequest, conflict, notFound } from '../http/errors.js';
import type { AdminUserRow } from '../models/schema.js';
import type { AuditRepository } from '../repositories/audit.repository.js';
import type { SessionRepository } from '../repositories/session.repository.js';
import type {
  UpdateAdminUserInput,
  UserRepository,
} from '../repositories/user.repository.js';
import { BCRYPT_COST } from './auth.service.js';
import type { ActorContext } from './institutional.service.js';

export interface UserServiceDeps {
  userRepo: UserRepository;
  sessionRepo: SessionRepository;
  auditRepo: AuditRepository;
  now?: () => Date;
}

export class UserService {
  private readonly userRepo: UserRepository;
  private readonly sessionRepo: SessionRepository;
  private readonly auditRepo: AuditRepository;
  private readonly now: () => Date;

  constructor(deps: UserServiceDeps) {
    this.userRepo = deps.userRepo;
    this.sessionRepo = deps.sessionRepo;
    this.auditRepo = deps.auditRepo;
    this.now = deps.now ?? (() => new Date());
  }

  async list(): Promise<AdminUserRow[]> {
    return this.userRepo.listAll();
  }

  async create(
    input: {
      name: string;
      email: string;
      password: string;
      role: 'super_admin' | 'editor';
    },
    actor: ActorContext,
  ): Promise<AdminUserRow> {
    const currentNow = this.now();
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await this.userRepo.findByEmail(normalizedEmail);
    if (existing) {
      throw conflict('Já existe um usuário cadastrado com este e-mail.');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_COST);
    const created = await this.userRepo.create({
      name: input.name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: input.role,
    });

    await this.auditRepo.record({
      userId: actor.userId,
      action: 'CREATE',
      entity: 'admin_users',
      entityId: created.id,
      afterData: {
        id: created.id,
        name: created.name,
        email: created.email,
        role: created.role,
        isActive: created.isActive,
      },
      ipAddress: actor.ipAddress,
      createdAt: currentNow,
    });

    return created;
  }

  async update(
    id: string,
    input: UpdateAdminUserInput,
    actor: ActorContext,
  ): Promise<AdminUserRow> {
    const currentNow = this.now();
    const before = await this.userRepo.findById(id);
    if (!before) {
      throw notFound('Usuário não encontrado.');
    }

    if (id === actor.userId && (input.isActive === false || input.role === 'editor')) {
      throw badRequest('Você não pode desativar ou rebaixar sua própria conta.');
    }

    const removesSuperAdminPower =
      before.role === 'super_admin' &&
      before.isActive &&
      (input.isActive === false || input.role === 'editor');

    if (removesSuperAdminPower) {
      const superAdminsCount = await this.userRepo.countActiveSuperAdmins();
      if (superAdminsCount <= 1) {
        throw badRequest('Não é possível desativar ou rebaixar o último super_admin ativo.');
      }
    }

    const updated = await this.userRepo.update(id, input, currentNow);
    if (!updated) {
      throw notFound('Usuário não encontrado.');
    }

    if (input.isActive === false) {
      await this.sessionRepo.revokeAllForUser(id, currentNow);
    }

    await this.auditRepo.record({
      userId: actor.userId,
      action: 'UPDATE',
      entity: 'admin_users',
      entityId: id,
      beforeData: {
        name: before.name,
        role: before.role,
        isActive: before.isActive,
      },
      afterData: {
        name: updated.name,
        role: updated.role,
        isActive: updated.isActive,
      },
      ipAddress: actor.ipAddress,
      createdAt: currentNow,
    });

    return updated;
  }

  async unlock(id: string, actor: ActorContext): Promise<AdminUserRow> {
    const currentNow = this.now();
    const before = await this.userRepo.findById(id);
    if (!before) {
      throw notFound('Usuário não encontrado.');
    }

    const updated = await this.userRepo.unlockAccount(id, currentNow);
    if (!updated) {
      throw notFound('Usuário não encontrado.');
    }

    await this.auditRepo.record({
      userId: actor.userId,
      action: 'ACCOUNT_UNLOCKED',
      entity: 'admin_users',
      entityId: id,
      beforeData: {
        failedAttempts: before.failedAttempts,
        lockedUntil: before.lockedUntil ? before.lockedUntil.toISOString() : null,
      },
      afterData: {
        failedAttempts: 0,
        lockedUntil: null,
      },
      ipAddress: actor.ipAddress,
      createdAt: currentNow,
    });

    return updated;
  }

  async delete(id: string, actor: ActorContext): Promise<void> {
    const currentNow = this.now();
    if (id === actor.userId) {
      throw badRequest('Você não pode excluir sua própria conta.');
    }

    const before = await this.userRepo.findById(id);
    if (!before) {
      throw notFound('Usuário não encontrado.');
    }

    if (before.role === 'super_admin' && before.isActive) {
      const superAdminsCount = await this.userRepo.countActiveSuperAdmins();
      if (superAdminsCount <= 1) {
        throw badRequest('Não é possível excluir o último super_admin ativo.');
      }
    }

    await this.sessionRepo.revokeAllForUser(id, currentNow);
    const deleted = await this.userRepo.delete(id);
    if (!deleted) {
      throw notFound('Usuário não encontrado.');
    }

    await this.auditRepo.record({
      userId: actor.userId,
      action: 'DELETE',
      entity: 'admin_users',
      entityId: id,
      beforeData: {
        name: before.name,
        email: before.email,
        role: before.role,
      },
      ipAddress: actor.ipAddress,
      createdAt: currentNow,
    });
  }
}
