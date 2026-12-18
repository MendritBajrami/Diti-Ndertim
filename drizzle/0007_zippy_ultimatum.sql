CREATE TYPE "public"."project_calendar_action" AS ENUM('ADD', 'UPDATE', 'REMOVE');--> statement-breakpoint
CREATE TABLE "project_calendar_entries" (
	"id" serial PRIMARY KEY NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"created_by_id" integer,
	"updated_by_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "project_calendar_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"manager_id" integer NOT NULL,
	"action" "project_calendar_action" NOT NULL,
	"entry_id" integer,
	"start_date" date,
	"end_date" date,
	"status" "worker_request_status" DEFAULT 'PENDING' NOT NULL,
	"reviewed_by_id" integer,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "project_calendar_entries" ADD CONSTRAINT "project_calendar_entries_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_calendar_entries" ADD CONSTRAINT "project_calendar_entries_updated_by_id_users_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_calendar_requests" ADD CONSTRAINT "project_calendar_requests_manager_id_users_id_fk" FOREIGN KEY ("manager_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_calendar_requests" ADD CONSTRAINT "project_calendar_requests_entry_id_project_calendar_entries_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."project_calendar_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_calendar_requests" ADD CONSTRAINT "project_calendar_requests_reviewed_by_id_users_id_fk" FOREIGN KEY ("reviewed_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "project_calendar_dates_idx" ON "project_calendar_entries" USING btree ("start_date","end_date");--> statement-breakpoint
CREATE INDEX "project_calendar_requests_status_idx" ON "project_calendar_requests" USING btree ("status","created_at");