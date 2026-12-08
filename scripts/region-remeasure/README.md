Recount of 7 Dec 2026 (standard D07): regions and coasts remeasured inside their official outlines. Python helpers run from a working
folder holding places.json and lat.json (from .claude/skills/research-a-column/scripts/dump-places-geo.ts), outlines.json (fetch_outlines.py
with scripts/data/region-outlines-spec.json), facts_live.json (all place_interest_facts rows), and the downloads named in each script
(OpenStreetMap exports from the qlever folder of that skill, Natural Earth 10 m coastline, GeoNames cities1000). Each recount runs on the old
circle and on the outline; assemble.py writes the change list, which scripts/apply-region-outlines-dec07.ts saves.

Round 2, same day (the owner's folk-boundary answers): fetch_outline_additions.py adds the approved towns and areas to each outline
(parts listed in region-outlines-spec.json after the originals; "@osm R123" = an OpenStreetMap relation by id, "@circle lat lon km" = a
small circle round a town with no official outline). The recount scripts ran with "old" = the outline saved earlier that day and "new" =
the outline with the additions; assemble_round2.py wrote scripts/data/region-outline-remeasure-dec07-round2.json, saved with
scripts/apply-region-outlines-dec07.ts --plan=that file.
