/**
 * Owner, 2 Dec 2026: shorter names so they fit on a phone card. Label and web address change (old addresses keep redirecting, old names stay in
 * the label history); the scope does not change. Each old name, and the well-known parts it named, stay searchable as aliases.
 * Usage: npx tsx --env-file=<.env.local> scripts/rename-seven-dec02.ts [--apply]
 */
import { eq } from 'drizzle-orm';
import { PLACE } from '../src/lib/places/keys.generated';
// Already applied on 2 Dec 2026; the keys are written by their old addresses, which keep resolving.
const RENAMES: Array<{ key: string; label: string; aliases: string[] }> = [
  { key: PLACE['southeast-alaska-and-the-inside-passage'], label: "Alaska's Inside Passage", aliases: ['Southeast Alaska & the Inside Passage', 'Southeast Alaska', 'Inside Passage'] },
  { key: PLACE['great-smoky-mountains-national-park'], label: 'Great Smoky Mountains', aliases: ['Great Smoky Mountains National Park'] },
  { key: PLACE['redwood-national-and-state-parks'], label: 'Redwood National Park', aliases: ['Redwood National and State Parks'] },
  { key: PLACE['chiang-mai-and-northern-thailand'], label: 'Northern Thailand', aliases: ['Chiang Mai & Northern Thailand', 'Chiang Mai'] },
  { key: PLACE['banff-and-jasper-national-parks'], label: 'Banff & Jasper', aliases: ['Banff & Jasper National Parks', 'Banff National Park', 'Jasper National Park'] },
  { key: PLACE['phuket-and-the-andaman-coast'], label: 'Phuket & Krabi', aliases: ['Phuket & the Andaman Coast', 'Andaman Coast', 'Phuket', 'Krabi'] },
  { key: PLACE['chamonix-and-the-french-alps'], label: 'Chamonix & French Alps', aliases: ['Chamonix & the French Alps', 'Chamonix', 'French Alps'] },
];
(async () => {
  const apply = process.argv.includes('--apply');
  const { db } = await import('../src/lib/db/client');
  const { places } = await import('../src/lib/db/schema');
  const { changeLabel } = await import('../src/lib/places/edit');
  const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  const { applyAdminEdits } = await import('../src/lib/admin/apply-edits');
  for (const r of RENAMES) {
    const [row] = await db.select({ name: places.name, aliases: places.searchAliases, updatedAt: places.updatedAt }).from(places).where(eq(places.id, r.key));
    const add = r.aliases.filter((a) => !(row.aliases ?? []).some((x: string) => x.toLowerCase() === a.toLowerCase()));
    console.log(`${row.name}  ->  ${r.label}   (+aliases: ${add.join(', ') || 'none'})`);
    if (!apply) continue;
    const res = await changeLabel(CLAUDE_ACTOR, r.key, r.label, { reason: 'owner, 2 Dec 2026: shorter name that fits a phone card', alsoSlug: true });
    if (!res.ok) { console.log('  FAILED:', res.error); continue; }
    console.log('  ', res.message);
    if (add.length) {
      const [fresh] = await db.select({ aliases: places.searchAliases, updatedAt: places.updatedAt }).from(places).where(eq(places.id, r.key));
      const out = await applyAdminEdits([{ entityType: 'destination', entityId: r.key, field: 'searchAliases', value: [...(fresh.aliases ?? []), ...add], loadedUpdatedAt: fresh.updatedAt.toISOString() }] as never, CLAUDE_ACTOR);
      console.log('   aliases:', JSON.stringify(out).slice(0, 120));
    }
  }
  if (!apply) console.log('\nDry run: add --apply to write.');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
