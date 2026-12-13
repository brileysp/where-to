CREATE TABLE "place_countries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"place_key" text NOT NULL,
	"country_code" text NOT NULL,
	"subdivision" text DEFAULT '' NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	CONSTRAINT "place_countries_code" CHECK ("place_countries"."country_code" ~ '^[A-Z]{3}$'),
	CONSTRAINT "place_countries_subdivision" CHECK ("place_countries"."subdivision" = '' or "place_countries"."country_code" in ('USA', 'CAN', 'AUS'))
);
--> statement-breakpoint
CREATE TABLE "place_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"from_key" text NOT NULL,
	"to_key" text NOT NULL,
	"kind" text NOT NULL,
	"level" text,
	"role" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "place_links_not_self" CHECK ("place_links"."from_key" <> "place_links"."to_key"),
	CONSTRAINT "place_links_kind" CHECK ("place_links"."kind" in ('contains', 'zone_member', 'attraction_of', 'day_trip', 'alternative_to')),
	CONSTRAINT "place_links_level" CHECK (("place_links"."kind" = 'contains') = ("place_links"."level" is not null) and ("place_links"."level" is null or "place_links"."level" in ('zone', 'location', 'attraction'))),
	CONSTRAINT "place_links_role" CHECK (("place_links"."role" is null or "place_links"."role" in ('draw', 'base', 'both')) and ("place_links"."role" is null or "place_links"."level" = 'location'))
);
--> statement-breakpoint
ALTER TABLE "place_countries" ADD CONSTRAINT "place_countries_place_key_place_identity_key_fk" FOREIGN KEY ("place_key") REFERENCES "public"."place_identity"("key") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "place_links" ADD CONSTRAINT "place_links_from_key_place_identity_key_fk" FOREIGN KEY ("from_key") REFERENCES "public"."place_identity"("key") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "place_links" ADD CONSTRAINT "place_links_to_key_place_identity_key_fk" FOREIGN KEY ("to_key") REFERENCES "public"."place_identity"("key") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX "place_countries_unique" ON "place_countries" USING btree ("place_key","country_code","subdivision");--> statement-breakpoint
CREATE UNIQUE INDEX "place_countries_one_primary" ON "place_countries" USING btree ("place_key") WHERE "place_countries"."is_primary";--> statement-breakpoint
CREATE UNIQUE INDEX "place_links_unique" ON "place_links" USING btree ("from_key","to_key","kind");--> statement-breakpoint
CREATE INDEX "place_links_to_idx" ON "place_links" USING btree ("to_key");--> statement-breakpoint
CREATE UNIQUE INDEX "place_links_zone_one_destination" ON "place_links" USING btree ("to_key") WHERE "place_links"."kind" = 'contains' and "place_links"."level" = 'zone';
--> statement-breakpoint
ALTER TABLE "place_links" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "place_countries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
-- 13 Dec 2026 (answers pm-plan, pm-level, pm-zone): the guards the place rules need, which a CHECK cannot express because they look at other rows.
CREATE OR REPLACE FUNCTION place_in_rankings(k text) RETURNS boolean AS $$
  SELECT coalesce((SELECT p.is_primary_destination FROM place_identity i JOIN places p ON p.id = i.place_id WHERE i.key = k), false);
$$ LANGUAGE sql STABLE;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION place_is_attraction(k text) RETURNS boolean AS $$
  SELECT EXISTS (SELECT 1 FROM place_links WHERE to_key = k AND (kind = 'attraction_of' OR (kind = 'contains' AND level = 'attraction')));
$$ LANGUAGE sql STABLE;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION check_place_link() RETURNS trigger AS $$
BEGIN
  IF NEW.kind NOT IN ('contains', 'zone_member', 'attraction_of') THEN RETURN NEW; END IF;
  IF place_in_rankings(NEW.to_key) THEN
    RAISE EXCEPTION 'place_links: % is in the results list, so it cannot sit inside another place (rule T01)', NEW.to_key;
  END IF;
  IF NEW.kind = 'contains' AND NOT place_in_rankings(NEW.from_key) THEN
    RAISE EXCEPTION 'place_links: only a destination can contain places; % is not in the results list', NEW.from_key;
  END IF;
  IF NEW.kind = 'zone_member' AND NOT EXISTS (SELECT 1 FROM place_links WHERE to_key = NEW.from_key AND kind = 'contains' AND level = 'zone') THEN
    RAISE EXCEPTION 'place_links: % is not a zone of any destination, so it cannot have zone members', NEW.from_key;
  END IF;
  IF NEW.kind <> 'contains' AND place_is_attraction(NEW.from_key) THEN
    RAISE EXCEPTION 'place_links: % is an attraction, and an attraction cannot hold other places', NEW.from_key;
  END IF;
  IF NEW.kind = 'attraction_of' AND place_in_rankings(NEW.from_key) THEN
    RAISE EXCEPTION 'place_links: attach an attraction to a location or zone, or contain it in the destination with level attraction';
  END IF;
  IF EXISTS (
    WITH RECURSIVE down(k) AS (
      SELECT NEW.to_key
      UNION
      SELECT l.to_key FROM place_links l JOIN down d ON l.from_key = d.k WHERE l.kind IN ('contains', 'zone_member', 'attraction_of') AND l.id IS DISTINCT FROM NEW.id
    ) SELECT 1 FROM down WHERE k = NEW.from_key
  ) THEN
    RAISE EXCEPTION 'place_links: linking % inside % would make a loop', NEW.to_key, NEW.from_key;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER place_links_check BEFORE INSERT OR UPDATE ON place_links FOR EACH ROW EXECUTE FUNCTION check_place_link();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION check_place_rankings_switch() RETURNS trigger AS $$
BEGIN
  IF NEW.is_primary_destination AND NOT OLD.is_primary_destination AND EXISTS (
    SELECT 1 FROM place_links l JOIN place_identity i ON i.key = l.to_key WHERE i.place_id = NEW.id AND l.kind IN ('contains', 'zone_member', 'attraction_of')
  ) THEN
    RAISE EXCEPTION 'places: % sits inside another place, so it cannot be put in the results list (rule T01). Remove its links first.', NEW.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER places_rankings_switch_check BEFORE UPDATE OF is_primary_destination ON places FOR EACH ROW EXECUTE FUNCTION check_place_rankings_switch();
