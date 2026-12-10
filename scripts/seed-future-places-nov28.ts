// 28 Nov 2026: first Future places lists for the nine Gemini-written interests that had none (standard P08). Data: scripts/data/future-places-nov28.json.
// Cross-list rule P07: a place on several lists keeps one name, and every entry says which other lists it is on. This script adds that note to the new
// entries and to existing entries of the same name (skips a note that is already there). Re-runnable: an idea already on its list is left alone.
// Usage: npx tsx scripts/seed-future-places-nov28.ts [--apply]
import { readFileSync } from 'fs';
import { join } from 'path';
for (const l of readFileSync('.env.local', 'utf8').split('\n')) { const t = l.trim(); if (!t || t.startsWith('#')) continue; const i = t.indexOf('='); if (i < 0) continue; let v = t.slice(i + 1).trim(); if (/^["'].*["']$/.test(v)) v = v.slice(1, -1); if (process.env[t.slice(0, i).trim()] === undefined) process.env[t.slice(0, i).trim()] = v; }
type Item = { name: string; region: string; nearestExisting: string; settingTags: string[]; why: string };
(async () => {
  const apply = process.argv.includes('--apply');
  const data = JSON.parse(readFileSync(join(__dirname, 'data', 'future-places-nov28.json'), 'utf8')) as Record<string, Item[] | string>;
  const { db } = await import('../src/lib/db/client');
  const { interestPlaceIdeas } = await import('../src/lib/db/schema');
  const { eq } = await import('drizzle-orm');
  const { withAdminAudit } = await import('../src/lib/admin/write');
  const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  const { getActiveInterests } = await import('../src/lib/scoring/active-interests');
  const label = new Map((await getActiveInterests()).map((i: { key: string; label: string }) => [i.key, i.label]));
  const lbl = (k: string) => label.get(k) ?? k;
  const existing = (await db.select().from(interestPlaceIdeas)) as any[];
  const batch = Object.entries(data).filter(([k]) => !k.startsWith('_')) as [string, Item[]][];
  // Every list each name is on, after this batch.
  const onLists = new Map<string, Set<string>>();
  const addTo = (name: string, k: string) => { const s = onLists.get(name.toLowerCase()) ?? new Set<string>(); s.add(k); onLists.set(name.toLowerCase(), s); };
  for (const e of existing) addTo(e.name, e.interestKey);
  for (const [k, items] of batch) for (const it of items) addTo(it.name, k);
  // An entry already names a list by its label, its first word ("the hiking list", "the theme parks list") or its key.
  const mentions = (why: string, k: string) => { const w = why.toLowerCase(), l = lbl(k).toLowerCase(); return [l, l.split(/[ &,]/)[0], l.split(' & ')[0], k.toLowerCase()].some((x) => w.includes(`${x} list`)) || (k === 'themeParks' && w.includes('theme parks list')) || (k === 'diving' && w.includes('diving list')); };
  const noteFor = (name: string, self: string, why: string) => {
    const others = [...(onLists.get(name.toLowerCase()) ?? [])].filter((k) => k !== self && !mentions(why, k));
    return others.length ? ` ↳ Also on the ${others.map(lbl).join(', ')} list${others.length > 1 ? 's' : ''} (same name).` : '';
  };
  let added = 0, noted = 0;
  for (const [k, items] of batch) {
    let order = Math.max(0, ...existing.filter((e) => e.interestKey === k).map((e) => e.sortOrder ?? 0));
    for (const it of items) {
      if (existing.some((e) => e.interestKey === k && e.name.toLowerCase() === it.name.toLowerCase())) { console.log(`${lbl(k)}: ${it.name} already there`); continue; }
      const why = `${it.why}${noteFor(it.name, k, it.why)} (Draft, not source-checked, 28 Nov 2026.)`;
      const values = { interestKey: k, name: it.name, region: it.region, nearestExisting: it.nearestExisting, settingTags: it.settingTags, why, stage: 'idea' as const, sortOrder: ++order };
      console.log(`${apply ? 'adding' : 'would add'} ${lbl(k)}: ${it.name}`); added++;
      if (apply) await withAdminAudit({ actor: CLAUDE_ACTOR, skipPlaceCache: true, entityType: 'interest_place_idea', entityId: `${k}:new`, action: 'create', before: null, after: values, write: (tx: any) => tx.insert(interestPlaceIdeas).values(values).returning() });
    }
  }
  // Existing entries that now share a name with a new one get the note too.
  for (const e of existing) {
    const extra = noteFor(e.name, e.interestKey, e.why);
    if (!extra || !batch.some(([, items]) => items.some((it) => it.name.toLowerCase() === e.name.toLowerCase()))) continue;
    console.log(`${apply ? 'noting' : 'would note'} ${lbl(e.interestKey)}: ${e.name}${extra}`); noted++;
    if (apply) { const w = `${e.why}${extra}`; await withAdminAudit({ actor: CLAUDE_ACTOR, skipPlaceCache: true, entityType: 'interest_place_idea', entityId: e.id, action: 'update', before: e, after: { ...e, why: w }, write: (tx: any) => tx.update(interestPlaceIdeas).set({ why: w, updatedAt: new Date() }).where(eq(interestPlaceIdeas.id, e.id)).returning() }); }
  }
  console.log(`\n${added} ${apply ? 'added' : 'to add'}, ${noted} existing entries ${apply ? 'noted' : 'to note'}.`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
