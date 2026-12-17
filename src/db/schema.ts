import {
  pgTable,
  pgEnum,
  serial,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  index,
} from "drizzle-orm/pg-core";

export const quoteStatusEnum = pgEnum("quote_status", [
  "NEW",
  "CONTACTED",
  "QUOTED",
  "COMPLETED",
]);

export type QuoteStatus = (typeof quoteStatusEnum.enumValues)[number];

export interface ProjectImage {
  url: string;
  alt: string;
  isIllustration?: boolean;
}

export const quoteRequests = pgTable(
  "quote_requests",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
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
    published: boolean("published").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("projects_published_idx").on(table.published),
    index("projects_category_idx").on(table.category),
    index("projects_year_idx").on(table.completionYear),
  ]
);

export type Project = typeof projects.$inferSelect;
export type NewProject = typeof projects.$inferInsert;
