/**
 * Owner, 15 Dec 2026 (round 3 note r3-passport): "if glacier & waterton is the only 2-country place, i think we should change it to just
 * glacier national park. please change the name, update the scope ,and add a to do to revisit all its authored interest content."
 * Name and web address change (the old ones keep resolving); the scope narrows to the US park, so the scope version goes up and data written
 * for the two-park area is listed as made for a different scope. The Canada row in place_countries is removed; region text becomes Montana only.
 * Usage: npx tsx --env-file=.env.local scripts/rename-glacier-dec15.ts [--apply]
 */
import { and, eq } from 'drizzle-orm';
import { PLACE } from '../src/lib/places/keys.generated';
const KEY = PLACE['glacier-and-waterton-lakes'];
const LABEL = 'Glacier National Park';
const REGION = 'Montana, USA';
const DROP_ALIASES = ['Waterton Lakes National Park'];
const ANCHORS = 'Glacier National Park; Going-to-the-Sun Road; Logan Pass; Lake McDonald; Many Glacier; Two Medicine; St. Mary; West Glacier; Whitefish';
const NOTE = 'Owner, 15 Dec 2026: the US park only (Glacier National Park, Montana) with its gateway towns West Glacier, St. Mary and Whitefish. Waterton Lakes National Park in Alberta, Canada, is no longer covered.';
const REASON = 'owner, 15 Dec 2026 (note r3-passport): "change it to just glacier national park" so no place crosses two countries';
(async () => {
  const apply = process.argv.includes('--apply');
  const { db } = await import('../src/lib/db/client');
  const { places, placeCountries, interestTodos } = await import('../src/lib/db/schema');
  const { changeLabel, changeScope } = await import('../src/lib/places/edit');
  const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  const { applyAdminEdits } = await import('../src/lib/admin/apply-edits');
  const { withAdminAudit } = await import('../src/lib/admin/write');
  // raw-sliders-ok: only turns stored interest keys (retired ones included) into labels for the to-do text.
  const { SLIDERS } = await import('../src/lib/scoring/constants');
  const name = (k: string) => SLIDERS.find((s) => s.key === k)?.label ?? k;
  const [row] = await db.select().from(places).where(eq(places.id, KEY));
  const rows = await db.select().from(placeCountries).where(eq(placeCountries.placeKey, KEY));
  const written = Object.entries((row.sliderOverview ?? {}) as Record<string, string>).filter(([, v]) => v).map(([k]) => k);
  const curves = ((Array.isArray(row.authoredCurves) ? row.authoredCurves : []) as string[]).filter((k) => !written.includes(k));
  const mentions = (JSON.stringify(row).match(/Waterton/g) ?? []).length;
  const aliases = (row.searchAliases ?? []).filter((a: string) => !DROP_ALIASES.includes(a));
  console.log(`${row.name} -> ${LABEL}; region "${row.region}" -> "${REGION}"; countries ${rows.map((r) => r.countryCode + ':' + r.subdivision).join(', ')} -> USA:MT`);
  console.log(`aliases ${JSON.stringify(row.searchAliases)} -> ${JSON.stringify(aliases)}`);
  console.log(`interests with written text: ${written.length}; score-only: ${curves.length}; "Waterton" appears ${mentions} times in the place's text`);
  const title = `Revisit all of Glacier National Park's interest content (was Glacier & Waterton Lakes)`;
  const detail = [
    `On 15 Dec 2026 the place was narrowed from Glacier & Waterton Lakes (Montana and Alberta) to Glacier National Park (Montana only). Its text and scores were written for both parks; "Waterton" appears ${mentions} times in its text today.`,
    `Interests with written text to rewrite (overview, 12 monthly blurbs, 12 monthly scores): ${written.map(name).join(', ')}.`,
    `Interests with scores only, to re-check: ${curves.map(name).join(', ')}.`,
    `Also: the measuring outline in scripts/data/whole-outlines-dec10.json still includes Waterton Lakes National Park, so counts measured inside the boundary (hotels, trails and so on) need measuring again inside Glacier alone.`,
  ].join('\n\n');
  if (!apply) { console.log('\nto-do:\n' + title + '\n' + detail + '\n\ndry run; pass --apply'); process.exit(0); }
  console.log(await changeScope(CLAUDE_ACTOR, KEY, { level: 'area', anchorsText: ANCHORS, note: NOTE, changesCoverage: true, confirm: false }));
  console.log(await changeLabel(CLAUDE_ACTOR, KEY, LABEL, { reason: REASON, alsoSlug: true }));
  const [fresh] = await db.select({ updatedAt: places.updatedAt }).from(places).where(eq(places.id, KEY));
  const out = await applyAdminEdits([
    { entityType: 'destination', entityId: KEY, field: 'region', value: REGION, loadedUpdatedAt: fresh.updatedAt.toISOString() },
    { entityType: 'destination', entityId: KEY, field: 'searchAliases', value: aliases, loadedUpdatedAt: fresh.updatedAt.toISOString() },
  ] as never, CLAUDE_ACTOR);
  console.log('region and aliases:', JSON.stringify(out).slice(0, 200));
  const can = rows.filter((r) => r.countryCode === 'CAN');
  for (const r of can) {
    await withAdminAudit({ actor: CLAUDE_ACTOR, skipPlaceCache: true, entityType: 'place_countries', entityId: r.id, action: 'delete', before: r, after: null,
      write: (tx) => tx.delete(placeCountries).where(and(eq(placeCountries.id, r.id), eq(placeCountries.placeKey, KEY))) });
  }
  console.log(`removed ${can.length} Canada row(s)`);
  const have = await db.select({ id: interestTodos.id }).from(interestTodos).where(and(eq(interestTodos.interestKey, '_site'), eq(interestTodos.title, title)));
  if (!have.length) {
    const values = { interestKey: '_site', title, detail, status: 'ready_for_claude' as const, source: 'Owner note r3-passport, 15 Dec 2026', placeId: KEY, priority: 2 };
    await withAdminAudit({ actor: CLAUDE_ACTOR, skipPlaceCache: true, entityType: 'interest_todo', entityId: '_site:new', action: 'create', before: null, after: values, write: (tx) => tx.insert(interestTodos).values(values).returning() });
    console.log('to-do added');
  } else console.log('to-do already there');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
