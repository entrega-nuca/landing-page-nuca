import type { InstitutionalData } from '@nuca/shared';
import type {
  AuditLogRow,
  FaqItemRow,
  InstitutionalConfigRow,
  PartnerRow,
  PublishHistoryRow,
  UniversityRow,
} from '../models/schema.js';

export interface UniversityView {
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

export interface PartnerView {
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

export interface FaqView {
  id: string;
  question: string;
  answer: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogView {
  id: string;
  userId: string | null;
  action: AuditLogRow['action'];
  entity: string;
  entityId: string | null;
  beforeData: Record<string, unknown> | null;
  afterData: Record<string, unknown> | null;
  ipAddress: string;
  createdAt: string;
}

export interface PublishHistoryView {
  id: string;
  triggeredBy: string | null;
  status: PublishHistoryRow['status'];
  changesCount: number;
  createdAt: string;
}

export function toInstitutionalView(
  row: InstitutionalConfigRow,
  institutionsCount: number,
): InstitutionalData {
  return {
    mission: row.mission,
    vision: row.vision,
    values: row.values,
    contactEmail: row.contactEmail,
    citiesCount: row.citiesCount,
    ejsCount: row.ejsCount,
    institutionsCount,
    juniorEntrepreneursLabel: row.juniorEntrepreneursLabel,
    federatedEjsLabel: row.federatedEjsLabel,
    revenueValue: row.revenueValue,
    revenueUnit: row.revenueUnit,
    revenueShortLabel: row.revenueShortLabel,
    impactYearsLabel: row.impactYearsLabel,
    impactProjectsLabel: row.impactProjectsLabel,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toUniversityView(row: UniversityRow): UniversityView {
  return {
    id: row.id,
    slug: row.slug,
    shortName: row.shortName,
    fullName: row.fullName,
    logoUrl: row.logoUrl,
    logoAlt: row.logoAlt,
    displayOrder: row.displayOrder,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toPartnerView(row: PartnerRow): PartnerView {
  return {
    id: row.id,
    name: row.name,
    logoUrl: row.logoUrl,
    logoAlt: row.logoAlt,
    websiteUrl: row.websiteUrl,
    displayOrder: row.displayOrder,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toFaqView(row: FaqItemRow): FaqView {
  return {
    id: row.id,
    question: row.question,
    answer: row.answer,
    displayOrder: row.displayOrder,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toAuditLogView(row: AuditLogRow): AuditLogView {
  return {
    id: row.id,
    userId: row.userId,
    action: row.action,
    entity: row.entity,
    entityId: row.entityId,
    beforeData: row.beforeData,
    afterData: row.afterData,
    ipAddress: row.ipAddress,
    createdAt: row.createdAt.toISOString(),
  };
}

export function toPublishHistoryView(row: PublishHistoryRow): PublishHistoryView {
  return {
    id: row.id,
    triggeredBy: row.triggeredBy,
    status: row.status,
    changesCount: row.changesCount,
    createdAt: row.createdAt.toISOString(),
  };
}
