CREATE TABLE "place_download_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"copy" text NOT NULL,
	"source" text NOT NULL,
	"reason" text NOT NULL,
	"rows" integer NOT NULL,
	"bytes" integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX "place_download_log_at_idx" ON "place_download_log" USING btree ("at");
--> statement-breakpoint
ALTER TABLE "place_download_log" ENABLE ROW LEVEL SECURITY;
