import type { InstitutionalData } from '@nuca/shared';

export type { InstitutionalData };

export type AdminRole = 'super_admin' | 'editor';

export interface PublicAdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
  failedAttempts: number;
  lockedUntil: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSession {
  user: PublicAdminUser;
  csrfToken: string;
  expiresAt: string;
}

export interface UniversityItemAdmin {
  id: string;
  slug: string;
  shortName: string;
  fullName: string;
  logoUrl: string;
  logoAlt: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PartnerItemAdmin {
  id: string;
  name: string;
  logoUrl: string;
  logoAlt: string;
  websiteUrl: string | null;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FaqItemAdmin {
  id: string;
  question: string;
  answer: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  userId: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  beforeData: Record<string, unknown> | null;
  afterData: Record<string, unknown> | null;
  ipAddress: string;
  createdAt: string;
}

export interface PublishHistoryEntry {
  id: string;
  triggeredBy: string | null;
  status: 'TRIGGERED' | 'FAILED';
  changesCount: number;
  createdAt: string;
}

export interface PublishStatusResponse {
  hasPendingChanges: boolean;
  pendingChangesCount: number;
  lastPublishedAt: string | null;
  cooldownRemainingSeconds: number;
  recentHistory: PublishHistoryEntry[];
}

export interface MediaUploadResult {
  url: string;
  pathname: string;
  sizeBytes: number;
  contentType: 'image/webp';
}

export type InstitutionalPayload = Omit<InstitutionalData, 'institutionsCount' | 'updatedAt'>;
