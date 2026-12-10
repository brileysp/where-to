Research of 10 Dec 2026 (decision bug7-mtb-research): the five Cycling columns that came from Mountain Biking, for the cells that were blank.
Working folder (outside the repo) held places.json and lat.json (.claude/skills/research-a-column/scripts/dump-places-geo.ts), live.json (cyclingRoad
facts and places), targets.json (places with a blank cell, Mountain Biking not N/A), the QLever exports from the skill's qlever folder (osm_mtb.tsv,
osm_imba.tsv, osm_lifts.tsv, osm_routes.tsv, osm_rent.tsv) and overture_bikes.json (Overture 2026-11-18 places with taxonomy bike_rental, bike_store,
bike_repair_maintenance, scooter_rental). Whole-place outlines: fetch_whole.py whole_spec.json -> scripts/data/whole-outlines-dec10.json (Nominatim).
compute.py counts inside each outline (geo.py place_area); hand_lifts.json holds the bike parks checked on resort pages; build.py writes
scripts/data/cycling-mtb-blanks-draft-dec10.json and docs/evidence/cycling-mtb-blanks-evidence-dec10.json; spec.py builds the review page spec
(https://claude.ai/artifact/X99ynBxAfdoMwrGdaWtJNf). Save with scripts/apply-mtb-blanks-dec10.ts --apply only after the owner approves there.
