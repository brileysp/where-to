Recount of 7 Dec 2026 (standard D07): regions and coasts remeasured inside their official outlines. Python helpers run from a working
folder holding places.json and lat.json (from .claude/skills/research-a-column/scripts/dump-places-geo.ts), outlines.json (fetch_outlines.py
with scripts/data/region-outlines-spec.json), facts_live.json (all place_interest_facts rows), and the downloads named in each script
(OpenStreetMap exports from the qlever folder of that skill, Natural Earth 10 m coastline, GeoNames cities1000). Each recount runs on the old
circle and on the outline; assemble.py writes the change list, which scripts/apply-region-outlines-dec07.ts saves.
