import {
  pgTable,
  pgEnum,
  serial,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  date,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", [
  "SUPERADMIN",
  "MENAGJERI",
  "PUNETORET",
]);

export type UserRole = (typeof userRoleEnum.enumValues)[number];

export const workerRequestActionEnum = pgEnum("worker_request_action", [
  "ADD",
  "REMOVE",
]);

export type WorkerRequestAction =
  (typeof workerRequestActionEnum.enumValues)[number];

export const workerRequestStatusEnum = pgEnum("worker_request_status", [
  "PENDING",
  "APPROVED",
  "REJECTED",
]);

export type WorkerRequestStatus =
  (typeof workerRequestStatusEnum.enumValues)[number];

export const quoteStatusEnum = pgEnum("quote_status", [
  "NEW",
  "CONTACTED",
  "QUOTED",
  "COMPLETED",
  "APPROVED",
  "REJECTED",
]);

export type QuoteStatus = (typeof quoteStatusEnum.enumValues)[number];

export const projectOperationalStatusEnum = pgEnum(
  "project_operational_status",
  ["PLANNED", "ACTIVE", "ON_HOLD", "READY_FOR_REVIEW", "COMPLETED"]
);

export type ProjectOperationalStatus =
  (typeof projectOperationalStatusEnum.enumValues)[number];

export const projectPublicationStatusEnum = pgEnum(
  "project_publication_status",
  ["DRAFT", "PENDING_REVIEW", "PUBLISHED", "ARCHIVED"]
);

export type ProjectPublicationStatus =
  (typeof projectPublicationStatusEnum.enumValues)[number];

export const taskStatusEnum = pgEnum("task_status", [
  "TODO",
  "IN_PROGRESS",
  "READY_FOR_REVIEW",
  "DONE",
]);

export type TaskStatus = (typeof taskStatusEnum.enumValues)[number];

export const updateTypeEnum = pgEnum("update_type", [
  "DAILY_REPORT",
  "BLOCKER",
  "MATERIAL_REQUEST",
  "MANAGER_NOTE",
]);

export type UpdateType = (typeof updateTypeEnum.enumValues)[number];

export interface ProjectImage {
  url: string;
  alt: string;
  isIllustration?: boolean;
}

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    email: varchar("email", { length: 160 }).notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    role: userRoleEnum("role").notNull(),
    active: boolean("active").default(true).notNull(),
    sessionVersion: integer("session_version").default(1).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("users_role_idx").on(table.role),
    index("users_active_idx").on(table.active),
  ]
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("password_reset_tokens_user_idx").on(table.userId, table.createdAt)]
);

export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;

export const emailOutboxStatusEnum = pgEnum("email_outbox_status", [
  "PENDING",
  "PROCESSING",
  "SENT",
]);

export const emailOutbox = pgTable(
  "email_outbox",
  {
    id: serial("id").primaryKey(),
    encryptedPayload: text("encrypted_payload").notNull(),
    status: emailOutboxStatusEnum("status").default("PENDING").notNull(),
    attempts: integer("attempts").default(0).notNull(),
    nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true }).defaultNow().notNull(),
    lockedAt: timestamp("locked_at", { withTimezone: true }),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    lastError: varchar("last_error", { length: 200 }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("email_outbox_delivery_idx").on(table.status, table.nextAttemptAt)]
);

export const workerRequests = pgTable(
  "worker_requests",
  {
    id: serial("id").primaryKey(),
    managerId: integer("manager_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    action: workerRequestActionEnum("action").notNull(),
    workerId: integer("worker_id").references(() => users.id, {
      onDelete: "restrict",
    }),
    requestedName: varchar("requested_name", { length: 120 }),
    requestedEmail: varchar("requested_email", { length: 160 }),
    passwordHash: text("password_hash"),
    status: workerRequestStatusEnum("status").default("PENDING").notNull(),
    reviewedById: integer("reviewed_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("worker_requests_status_idx").on(table.status, table.createdAt),
    index("worker_requests_manager_idx").on(table.managerId, table.createdAt),
  ]
);

export type WorkerRequest = typeof workerRequests.$inferSelect;
export type NewWorkerRequest = typeof workerRequests.$inferInsert;

export const siteSettings = pgTable("site_settings", {
  id: serial("id").primaryKey(),
  phone: varchar("phone", { length: 60 }),
  whatsapp: varchar("whatsapp", { length: 60 }),
  email: varchar("email", { length: 160 }),
  location: varchar("location", { length: 200 }),
  serviceAreas: varchar("service_areas", { length: 240 }),
  hours: varchar("hours", { length: 160 }),
  mapsUrl: varchar("maps_url", { length: 400 }),
  updatedById: integer("updated_by_id").references(() => users.id, {
    onDelete: "set null",
  }),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export type SiteSettings = typeof siteSettings.$inferSelect;

export const services = pgTable(
  "services",
  {
    id: serial("id").primaryKey(),
    code: varchar("code", { length: 10 }).notNull(),
    slug: varchar("slug", { length: 100 }).notNull().unique(),
    title: varchar("title", { length: 140 }).notNull(),
    shortDescription: text("short_description").notNull(),
    fullDescription: text("full_description").notNull(),
    scope: jsonb("scope").$type<string[]>().default([]).notNull(),
    suitableFor: text("suitable_for").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    active: boolean("active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("services_active_sort_idx").on(table.active, table.sortOrder)]
);

export type ServiceRecord = typeof services.$inferSelect;

export const quoteRequests = pgTable(
  "quote_requests",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    email: varchar("email", { length: 160 }),
    phone: varchar("phone", { length: 40 }).notNull(),
    location: varchar("location", { length: 140 }).notNull(),
    serviceType: varchar("service_type", { length: 80 }).notNull(),
    areaSqm: varchar("area_sqm", { length: 40 }),
    description: text("description").notNull(),
    status: quoteStatusEnum("status").default("NEW").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("quote_requests_status_idx").on(table.status),
    index("quote_requests_created_at_idx").on(table.createdAt),
  ]
);

export type QuoteRequest = typeof quoteRequests.$inferSelect;
export type NewQuoteRequest = typeof quoteRequests.$inferInsert;

export const projects = pgTable(
  "projects",
  {
    id: serial("id").primaryKey(),
    slug: varchar("slug", { length: 160 }).notNull().unique(),
    title: varchar("title", { length: 160 }).notNull(),
    category: varchar("category", { length: 80 }).notNull(),
    location: varchar("location", { length: 140 }),
    description: text("description").notNull(),
    completionYear: integer("completion_year").notNull(),
    images: jsonb("images").$type<ProjectImage[]>().default([]).notNull(),
    operationalStatus: projectOperationalStatusEnum("operational_status")
      .default("PLANNED")
      .notNull(),
    publicationStatus: projectPublicationStatusEnum("publication_status")
      .default("DRAFT")
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("projects_publication_idx").on(table.publicationStatus),
    index("projects_operational_idx").on(table.operationalStatus),
    index("projects_category_idx").on(table.category),
    index("projects_year_idx").on(table.completionYear),
  ]
);

export type Project = typeof projects.$inferSelect;
export type NewProject = typeof projects.$inferInsert;

export const projectCalendarEntries = pgTable(
  "project_calendar_entries",
  {
    id: serial("id").primaryKey(),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    createdById: integer("created_by_id").references(() => users.id, { onDelete: "set null" }),
    updatedById: integer("updated_by_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("project_calendar_dates_idx").on(table.startDate, table.endDate)]
);

export type ProjectCalendarEntry = typeof projectCalendarEntries.$inferSelect;

export const projectCalendarActionEnum = pgEnum("project_calendar_action", ["ADD", "UPDATE", "REMOVE"]);

export const projectCalendarRequests = pgTable(
  "project_calendar_requests",
  {
    id: serial("id").primaryKey(),
    managerId: integer("manager_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    action: projectCalendarActionEnum("action").notNull(),
    entryId: integer("entry_id").references(() => projectCalendarEntries.id, { onDelete: "set null" }),
    startDate: date("start_date"),
    endDate: date("end_date"),
    status: workerRequestStatusEnum("status").default("PENDING").notNull(),
    reviewedById: integer("reviewed_by_id").references(() => users.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("project_calendar_requests_status_idx").on(table.status, table.createdAt)]
);

export type ProjectCalendarRequest = typeof projectCalendarRequests.$inferSelect;

export const projectAssignments = pgTable(
  "project_assignments",
  {
    id: serial("id").primaryKey(),
    projectId: integer("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "restrict" }),
    workerId: integer("worker_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    assignedById: integer("assigned_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    active: boolean("active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("project_assignments_project_worker_idx").on(
      table.projectId,
      table.workerId
    ),
    index("project_assignments_worker_active_idx").on(
      table.workerId,
      table.active
    ),
  ]
);

export type ProjectAssignment = typeof projectAssignments.$inferSelect;

export const projectTasks = pgTable(
  "project_tasks",
  {
    id: serial("id").primaryKey(),
    projectId: integer("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "restrict" }),
    title: varchar("title", { length: 160 }).notNull(),
    description: text("description").notNull(),
    status: taskStatusEnum("status").default("TODO").notNull(),
    assignedToId: integer("assigned_to_id").references(() => users.id, {
      onDelete: "restrict",
    }),
    createdById: integer("created_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("project_tasks_project_idx").on(table.projectId),
    index("project_tasks_assigned_idx").on(table.assignedToId),
  ]
);

export type ProjectTask = typeof projectTasks.$inferSelect;

export const projectUpdates = pgTable(
  "project_updates",
  {
    id: serial("id").primaryKey(),
    projectId: integer("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "restrict" }),
    taskId: integer("task_id").references(() => projectTasks.id, {
      onDelete: "set null",
    }),
    authorId: integer("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    type: updateTypeEnum("type").notNull(),
    content: text("content").notNull(),
    images: jsonb("images").$type<string[]>().default([]).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("project_updates_project_idx").on(table.projectId),
    index("project_updates_created_idx").on(table.createdAt),
  ]
);

export type ProjectUpdate = typeof projectUpdates.$inferSelect;
