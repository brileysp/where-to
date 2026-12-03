ALTER TABLE "interest_chips" ADD COLUMN "role" text DEFAULT 'bonus' NOT NULL;--> statement-breakpoint
ALTER TABLE "interest_chips" ADD CONSTRAINT "interest_chips_role_check" CHECK ("role" IN ('bonus', 'defines'));
