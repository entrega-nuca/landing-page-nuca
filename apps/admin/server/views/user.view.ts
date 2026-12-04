import type { AdminUserRow } from '../models/schema.js';

export interface PublicAdminUser {
  id: string;
  name: string;
  email: string;
  role: 'super_admin' | 'editor';
  isActive: boolean;
  failedAttempts: number;
  lockedUntil: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSessionView {
  user: PublicAdminUser;
  csrfToken: string;
  expiresAt: string;
}

export function toPublicUser(user: AdminUserRow): PublicAdminUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    failedAttempts: user.failedAttempts,
    lockedUntil: user.lockedUntil ? user.lockedUntil.toISOString() : null,
    lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

export function toAuthSessionView(params: {
  user: AdminUserRow;
  csrfToken: string;
  expiresAt: Date;
}): AuthSessionView {
  return {
    user: toPublicUser(params.user),
    csrfToken: params.csrfToken,
    expiresAt: params.expiresAt.toISOString(),
  };
}
