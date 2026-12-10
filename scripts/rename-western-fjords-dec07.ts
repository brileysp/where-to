/**
 * Owner, 7 Dec 2026: "Norwegian Fjords" claimed every fjord in Norway (Lofoten has fjords too). She approved the outline Vestland + Sunnmøre +
 * Rauma + Stavanger and Ryfylke (Lysefjord), with Molde, Kristiansund and the Atlantic Road left out, and named it "let's just do western fjords".
 * Label and web address change (old ones keep resolving); the scope gains the Lysefjord and loses northern Møre og Romsdal, so the scope version
 * goes up and data written for the old area is listed as made for a different scope.
 * Usage: npx tsx --env-file=.env.local scripts/rename-western-fjords-dec07.ts [--apply]
 */
import { eq } from 'drizzle-orm';
import { PLACE } from '../src/lib/places/keys.generated';
const KEY = PLACE['norwegian-fjords'];
const LABEL = 'Western Fjords';
const ALIASES = ['Norwegian Fjords', 'Fjord Norway', 'Bergen', 'Geirangerfjord', 'Sognefjord', 'Hardangerfjord', 'Lysefjord', 'Preikestolen', 'Ålesund', 'Flåm'];
const ANCHORS = 'Bergen; Voss; Hardangerfjord; Sognefjord and Flåm; Nærøyfjord; Nordfjord; Jostedal Glacier; Ålesund; Geirangerfjord; Hjørundfjord; Trollstigen and Åndalsnes; Stavanger; Lysefjord, Preikestolen and Kjerag';
const NOTE = 'Approved by the owner 7 Dec 2026: Vestland county, the Sunnmøre district of Møre og Romsdal (Ålesund, Geiranger), Rauma (Trollstigen, Åndalsnes), and Stavanger with the Ryfylke fjords (Lysefjord). Excludes Molde, Kristiansund, the Atlantic Road and northern Norway (Lofoten). Outline: scripts/data/region-outlines.json.';
(async () => {
  const apply = process.argv.includes('--apply');
  const { db } = await import('../src/lib/db/client');
  const { places } = await import('../src/lib/db/schema');
  const { changeLabel, changeScope } = await import('../src/lib/places/edit');
  const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  const { applyAdminEdits } = await import('../src/lib/admin/apply-edits');
  const [row] = await db.select({ name: places.name, aliases: places.searchAliases }).from(places).where(eq(places.id, KEY));
  const add = ALIASES.filter((a) => !(row.aliases ?? []).some((x: string) => x.toLowerCase() === a.toLowerCase()));
  console.log(`${row.name} -> ${LABEL}; +aliases ${add.join(', ')}`);
  if (!apply) { console.log('dry run; pass --apply'); process.exit(0); }
  console.log((await changeScope(CLAUDE_ACTOR, KEY, { level: 'area', anchorsText: ANCHORS, note: NOTE, changesCoverage: true, confirm: true })));
  console.log((await changeLabel(CLAUDE_ACTOR, KEY, LABEL, { reason: 'owner, 7 Dec 2026: "let\'s just do western fjords" (Lofoten has fjords too)', alsoSlug: true })));
  if (add.length) {
    const [fresh] = await db.select({ aliases: places.searchAliases, updatedAt: places.updatedAt }).from(places).where(eq(places.id, KEY));
    const out = await applyAdminEdits([{ entityType: 'destination', entityId: KEY, field: 'searchAliases', value: [...(fresh.aliases ?? []), ...add], loadedUpdatedAt: fresh.updatedAt.toISOString() }] as never, CLAUDE_ACTOR);
    console.log('aliases:', JSON.stringify(out).slice(0, 160));
  }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
