DO $$ BEGIN
  CREATE TYPE "public"."worker_request_action" AS ENUM('ADD', 'REMOVE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."worker_request_status" AS ENUM('PENDING', 'APPROVED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "worker_requests" (
  "id" serial PRIMARY KEY NOT NULL,
  "manager_id" integer NOT NULL,
  "action" "worker_request_action" NOT NULL,
  "worker_id" integer,
  "requested_name" varchar(120),
  "requested_email" varchar(160),
  "status" "worker_request_status" DEFAULT 'PENDING' NOT NULL,
  "reviewed_by_id" integer,
  "reviewed_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "worker_requests_manager_id_users_id_fk" FOREIGN KEY ("manager_id") REFERENCES "public"."users"("id") ON DELETE RESTRICT,
  CONSTRAINT "worker_requests_worker_id_users_id_fk" FOREIGN KEY ("worker_id") REFERENCES "public"."users"("id") ON DELETE RESTRICT,
  CONSTRAINT "worker_requests_reviewed_by_id_users_id_fk" FOREIGN KEY ("reviewed_by_id") REFERENCES "public"."users"("id") ON DELETE SET NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "worker_requests_status_idx" ON "worker_requests" USING btree ("status", "created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "worker_requests_manager_idx" ON "worker_requests" USING btree ("manager_id", "created_at");
--> statement-breakpoint
INSERT INTO "services" ("code", "slug", "title", "short_description", "full_description", "scope", "suitable_for", "sort_order", "active")
VALUES (
  '07',
  'pune-dhe-rregullime-te-vogla',
  'Punë dhe rregullime të vogla',
  'Ndërhyrje të shpejta dhe mirëmbajtje të përditshme për shtëpi, banesa dhe lokale.',
  'Realizojmë ndërhyrje të shpejta dhe mirëmbajtje të përditshme në shtëpi, banesa dhe lokale. Nuk nevojitet një projekt i madh për të na kontaktuar — merremi me po të njëjtin kujdes edhe me riparime të vogla dhe korrigjime teknike.',
  '["Riparim i çarjeve, suvatimeve të dëmtuara dhe mbyllje e hapjeve pas punimeve teknike", "Zëvendësim i pllakave të thyera, ri-fugim dhe silikonim i banjove e kuzhinave", "Ndërrim i rubinetave, sifoneve, mekanizmave të WC-së dhe eliminim i rrjedhjeve të vogla", "Rregullime të vogla murature, gletimi dhe lyerje lokale e mureve ose tavaneve", "Punime të tjera të vogla dhe rregullime të ndryshme sipas nevojave konkrete të objektit"]'::jsonb,
  'Riparime të shpejta shtëpiake, mirëmbajtje të banesave, dëmtime pas instalimeve dhe punë të vogla ditore.',
  7,
  true
)
ON CONFLICT ("slug") DO NOTHING;
