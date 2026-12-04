import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const adminRoleEnum = pgEnum('admin_role', ['super_admin', 'editor']);

export const auditActionEnum = pgEnum('audit_action', [
  'LOGIN_SUCCESS',
  'LOGIN_FAILED',
  'ACCOUNT_LOCKED',
  'ACCOUNT_UNLOCKED',
  'LOGOUT',
  'PASSWORD_CHANGED',
  'CREATE',
  'UPDATE',
  'DELETE',
  'REORDER',
  'PUBLISH',
]);

export const publishStatusEnum = pgEnum('publish_status', ['TRIGGERED', 'FAILED']);

export const adminUsers = pgTable(
  'admin_users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: varchar('name', { length: 120 }).notNull(),
    email: varchar('email', { length: 255 }).notNull(),
    passwordHash: varchar('password_hash', { length: 255 }).notNull(),
    role: adminRoleEnum('role').notNull().default('editor'),
    isActive: boolean('is_active').notNull().default(true),
    failedAttempts: integer('failed_attempts').notNull().default(0),
    lockedUntil: timestamp('locked_until', { withTimezone: true }),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('admin_users_email_uk').on(table.email)],
);

export const adminSessions = pgTable(
  'admin_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => adminUsers.id, { onDelete: 'cascade' }),
    tokenHash: varchar('token_hash', { length: 64 }).notNull(),
    csrfToken: varchar('csrf_token', { length: 64 }).notNull(),
    ipAddress: varchar('ip_address', { length: 64 }).notNull(),
    userAgent: varchar('user_agent', { length: 255 }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('admin_sessions_token_hash_uk').on(table.tokenHash),
    index('admin_sessions_user_id_idx').on(table.userId),
    index('admin_sessions_expires_at_idx').on(table.expiresAt),
  ],
);

export const institutionalConfig = pgTable(
  'institutional_config',
  {
    id: smallint('id').primaryKey().default(1),
    mission: text('mission').notNull(),
    vision: text('vision').notNull(),
    values: jsonb('values').$type<string[]>().notNull(),
    contactEmail: varchar('contact_email', { length: 255 }).notNull(),
    citiesCount: integer('cities_count').notNull(),
    ejsCount: integer('ejs_count').notNull(),
    juniorEntrepreneursLabel: varchar('junior_entrepreneurs_label', { length: 30 }).notNull(),
    federatedEjsLabel: varchar('federated_ejs_label', { length: 30 }).notNull(),
    revenueValue: varchar('revenue_value', { length: 30 }).notNull(),
    revenueUnit: varchar('revenue_unit', { length: 60 }).notNull(),
    revenueShortLabel: varchar('revenue_short_label', { length: 40 }).notNull(),
    impactYearsLabel: varchar('impact_years_label', { length: 30 }).notNull(),
    impactProjectsLabel: varchar('impact_projects_label', { length: 30 }).notNull(),
    updatedBy: uuid('updated_by').references(() => adminUsers.id, { onDelete: 'set null' }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [check('institutional_config_singleton', sql`${table.id} = 1`)],
);

export const universities = pgTable(
  'universities',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: varchar('slug', { length: 60 }).notNull(),
    shortName: varchar('short_name', { length: 60 }).notNull(),
    fullName: varchar('full_name', { length: 180 }).notNull(),
    logoUrl: text('logo_url').notNull(),
    logoAlt: varchar('logo_alt', { length: 180 }).notNull(),
    displayOrder: integer('display_order').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('universities_slug_uk').on(table.slug),
    index('universities_active_order_idx').on(table.isActive, table.displayOrder),
  ],
);

export const partners = pgTable(
  'partners',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: varchar('name', { length: 120 }).notNull(),
    logoUrl: text('logo_url').notNull(),
    logoAlt: varchar('logo_alt', { length: 180 }).notNull(),
    websiteUrl: text('website_url'),
    displayOrder: integer('display_order').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('partners_active_order_idx').on(table.isActive, table.displayOrder)],
);

export const faqItems = pgTable(
  'faq_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    question: varchar('question', { length: 255 }).notNull(),
    answer: text('answer').notNull(),
    displayOrder: integer('display_order').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('faq_items_active_order_idx').on(table.isActive, table.displayOrder)],
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id').references(() => adminUsers.id, { onDelete: 'set null' }),
    action: auditActionEnum('action').notNull(),
    entity: varchar('entity', { length: 60 }).notNull(),
    entityId: varchar('entity_id', { length: 64 }),
    beforeData: jsonb('before_data').$type<Record<string, unknown> | null>(),
    afterData: jsonb('after_data').$type<Record<string, unknown> | null>(),
    ipAddress: varchar('ip_address', { length: 64 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('audit_logs_created_at_idx').on(table.createdAt),
    index('audit_logs_user_id_idx').on(table.userId),
    index('audit_logs_entity_idx').on(table.entity, table.entityId),
  ],
);

export const publishHistory = pgTable(
  'publish_history',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    triggeredBy: uuid('triggered_by').references(() => adminUsers.id, { onDelete: 'set null' }),
    status: publishStatusEnum('status').notNull(),
    changesCount: integer('changes_count').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('publish_history_created_at_idx').on(table.createdAt)],
);

export type AdminUserRow = typeof adminUsers.$inferSelect;
export type NewAdminUserRow = typeof adminUsers.$inferInsert;
export type AdminSessionRow = typeof adminSessions.$inferSelect;
export type NewAdminSessionRow = typeof adminSessions.$inferInsert;
export type InstitutionalConfigRow = typeof institutionalConfig.$inferSelect;
export type NewInstitutionalConfigRow = typeof institutionalConfig.$inferInsert;
export type UniversityRow = typeof universities.$inferSelect;
export type NewUniversityRow = typeof universities.$inferInsert;
export type PartnerRow = typeof partners.$inferSelect;
export type NewPartnerRow = typeof partners.$inferInsert;
export type FaqItemRow = typeof faqItems.$inferSelect;
export type NewFaqItemRow = typeof faqItems.$inferInsert;
export type AuditLogRow = typeof auditLogs.$inferSelect;
export type NewAuditLogRow = typeof auditLogs.$inferInsert;
export type PublishHistoryRow = typeof publishHistory.$inferSelect;
export type NewPublishHistoryRow = typeof publishHistory.$inferInsert;
