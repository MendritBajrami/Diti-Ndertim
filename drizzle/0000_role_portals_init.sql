-- 0000_role_portals_init.sql
-- Migrim manual i versionuar për kalimin nga skema e vjetër (projects.published + quote_requests)
-- te skema me role/portale. I sigurt për DB ku ekzistojnë vetëm projects/quote_requests.
-- MOS e ekzekuto pa e rishikuar në Neon branch/test. Bëj backup/branch para prodhimit.

DO $$ BEGIN
  CREATE TYPE "public"."project_operational_status" AS ENUM('PLANNED', 'ACTIVE', 'ON_HOLD', 'READY_FOR_REVIEW', 'COMPLETED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."project_publication_status" AS ENUM('DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'ARCHIVED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."task_status" AS ENUM('TODO', 'IN_PROGRESS', 'READY_FOR_REVIEW', 'DONE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."update_type" AS ENUM('DAILY_REPORT', 'BLOCKER', 'MATERIAL_REQUEST', 'MANAGER_NOTE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."user_role" AS ENUM('SUPERADMIN', 'MENAGJERI', 'PUNETORET');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "users" (
  "id" serial PRIMARY KEY NOT NULL,
  "name" varchar(120) NOT NULL,
  "email" varchar(160) NOT NULL,
  "password_hash" text NOT NULL,
  "role" "user_role" NOT NULL,
  "active" boolean DEFAULT true NOT NULL,
  "session_version" integer DEFAULT 1 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "services" (
  "id" serial PRIMARY KEY NOT NULL,
  "code" varchar(10) NOT NULL,
  "slug" varchar(100) NOT NULL,
  "title" varchar(140) NOT NULL,
  "short_description" text NOT NULL,
  "full_description" text NOT NULL,
  "scope" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "suitable_for" text NOT NULL,
  "sort_order" integer DEFAULT 0 NOT NULL,
  "active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "services_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "site_settings" (
  "id" serial PRIMARY KEY NOT NULL,
  "phone" varchar(60),
  "whatsapp" varchar(60),
  "email" varchar(160),
  "location" varchar(200),
  "service_areas" varchar(240),
  "hours" varchar(160),
  "maps_url" varchar(400),
  "updated_by_id" integer,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "project_assignments" (
  "id" serial PRIMARY KEY NOT NULL,
  "project_id" integer NOT NULL,
  "worker_id" integer NOT NULL,
  "assigned_by_id" integer NOT NULL,
  "active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "project_tasks" (
  "id" serial PRIMARY KEY NOT NULL,
  "project_id" integer NOT NULL,
  "title" varchar(160) NOT NULL,
  "description" text NOT NULL,
  "status" "task_status" DEFAULT 'TODO' NOT NULL,
  "assigned_to_id" integer,
  "created_by_id" integer NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "project_updates" (
  "id" serial PRIMARY KEY NOT NULL,
  "project_id" integer NOT NULL,
  "task_id" integer,
  "author_id" integer NOT NULL,
  "type" "update_type" NOT NULL,
  "content" text NOT NULL,
  "images" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint

-- Projekte: shto statuset e reja dhe migro nga "published" (nëse ekziston).
ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "operational_status" "project_operational_status" DEFAULT 'PLANNED' NOT NULL;
--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "publication_status" "project_publication_status" DEFAULT 'DRAFT' NOT NULL;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='projects' AND column_name='published'
  ) THEN
    UPDATE "projects"
    SET
      "publication_status" = CASE WHEN "published" = true THEN 'PUBLISHED'::"project_publication_status" ELSE 'DRAFT'::"project_publication_status" END,
      "operational_status" = CASE WHEN "published" = true THEN 'COMPLETED'::"project_operational_status" ELSE 'PLANNED'::"project_operational_status" END;
    ALTER TABLE "projects" DROP COLUMN "published";
  END IF;
END $$;
--> statement-breakpoint

-- FK-t (idempotente)
DO $$ BEGIN
  ALTER TABLE "project_assignments" ADD CONSTRAINT "project_assignments_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE restrict ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "project_assignments" ADD CONSTRAINT "project_assignments_worker_id_users_id_fk" FOREIGN KEY ("worker_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "project_assignments" ADD CONSTRAINT "project_assignments_assigned_by_id_users_id_fk" FOREIGN KEY ("assigned_by_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "project_tasks" ADD CONSTRAINT "project_tasks_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE restrict ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "project_tasks" ADD CONSTRAINT "project_tasks_assigned_to_id_users_id_fk" FOREIGN KEY ("assigned_to_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "project_tasks" ADD CONSTRAINT "project_tasks_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "project_updates" ADD CONSTRAINT "project_updates_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE restrict ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "project_updates" ADD CONSTRAINT "project_updates_task_id_project_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."project_tasks"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "project_updates" ADD CONSTRAINT "project_updates_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_updated_by_id_users_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS "project_assignments_project_worker_idx" ON "project_assignments" USING btree ("project_id","worker_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "project_assignments_worker_active_idx" ON "project_assignments" USING btree ("worker_id","active");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "project_tasks_project_idx" ON "project_tasks" USING btree ("project_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "project_tasks_assigned_idx" ON "project_tasks" USING btree ("assigned_to_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "project_updates_project_idx" ON "project_updates" USING btree ("project_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "project_updates_created_idx" ON "project_updates" USING btree ("created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "projects_publication_idx" ON "projects" USING btree ("publication_status");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "projects_operational_idx" ON "projects" USING btree ("operational_status");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "projects_category_idx" ON "projects" USING btree ("category");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "projects_year_idx" ON "projects" USING btree ("completion_year");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "quote_requests_status_idx" ON "quote_requests" USING btree ("status");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "quote_requests_created_at_idx" ON "quote_requests" USING btree ("created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "services_active_sort_idx" ON "services" USING btree ("active","sort_order");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "users_role_idx" ON "users" USING btree ("role");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "users_active_idx" ON "users" USING btree ("active");
