// 28 Nov 2026: to-do updates after the Stargazing fact check and rank-check page, and one "source-check the future places" item for each interest whose
// Future places list was first filled today (standard P08). Re-runnable: skips titles that already exist; the one update is pinned to its old detail.
// Usage: npx tsx scripts/seed-todos-nov28.ts [--apply]
import { readFileSync } from 'fs';
import { join } from 'path';
for (const l of readFileSync('.env.local', 'utf8').split('\n')) { const t = l.trim(); if (!t || t.startsWith('#')) continue; const i = t.indexOf('='); if (i < 0) continue; let v = t.slice(i + 1).trim(); if (/^["'].*["']$/.test(v)) v = v.slice(1, -1); if (process.env[t.slice(0, i).trim()] === undefined) process.env[t.slice(0, i).trim()] = v; }
const SRC = 'Claude, 28 Nov 2026 (after the Stargazing fact check)';
const NEW: { interestKey: string; title: string; detail: string; status: string; priority: number }[] = [
  { interestKey: 'stargazing', status: 'needs_you', priority: 1, title: 'Stargazing: mark the rank check',
    detail: 'Rank page https://claude.ai/artifact/TUjYGQK4x2TJXXpNzUus5V (199 places, by kind of place and all together). Four moves are suggested with reasons: North Cascades 4.9 to 7.6, Azores 8.7 to 7.3, Dubai 8.1 to 7.0, Lofoten Islands 5.7 to 4.4. Accept or decline each and note any other place out of order.' },
  { interestKey: 'stargazing', status: 'ready_for_claude', priority: 1, title: 'Stargazing: save to the app',
    detail: 'After the rank check: apply the accepted moves to scripts/data/stargazing-full-results-nov25.json, save texts and scores with apply-family-text (proposals file as for Sunbathing), then finish-interest with the fact-check note from scripts/data/stargazing-factcheck-nov28.json, the owner review and lessons; refresh the completeness tracker. Deploying needs the owner to push release-oct-14 and merge.' },
  { interestKey: 'stargazing', status: 'needs_you', priority: 2, title: 'Stargazing: expert review of the whole interest',
    detail: 'No review by a person other than the owner is recorded. A regional read of the scores and the named dark-sky spots by someone who knows the sky in each region.' },
  { interestKey: 'stargazing', status: 'idea', priority: 2, title: 'Stargazing: build the moon calculator for question 3',
    detail: 'The last open build item for Stargazing: new and full moon dates per month so the moon question can steer trips toward dark nights.' },
];
const FUTURE: Record<string, number> = {};
(async () => {
  const apply = process.argv.includes('--apply');
  const data = JSON.parse(readFileSync(join(__dirname, 'data', 'future-places-nov28.json'), 'utf8')) as Record<string, unknown[] | string>;
  for (const [k, v] of Object.entries(data)) if (!k.startsWith('_') && Array.isArray(v)) FUTURE[k] = v.length;
  const { db } = await import('../src/lib/db/client');
  const { interestTodos } = await import('../src/lib/db/schema');
  const { eq } = await import('drizzle-orm');
  const { withAdminAudit } = await import('../src/lib/admin/write');
  const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  const { getActiveInterests } = await import('../src/lib/scoring/active-interests');
  const label = new Map((await getActiveInterests()).map((i: { key: string; label: string }) => [i.key, i.label]));
  for (const [k, n] of Object.entries(FUTURE)) NEW.push({ interestKey: k, status: 'idea', priority: 2, title: `Source-check the ${label.get(k) ?? k} future places`,
    detail: `${n} places were added to the Future places list on 28 Nov 2026 from general knowledge (standard P08). Check each one's claim against a source, mark it researched, and confirm it does not already sit inside an existing place's scope (Florence, Taipei, Kona, Varadero, Phu Quoc and Zanzibar were dropped for that reason).` });
  const all = (await db.select().from(interestTodos)) as any[];
  for (const t of NEW) {
    if (all.some((x) => x.interestKey === t.interestKey && x.title === t.title)) { console.log('exists:', t.title); continue; }
    const values = { ...t, source: SRC } as any;
    console.log(`${apply ? 'adding' : 'would add'} [${t.interestKey}] ${t.title}`);
    if (apply) await withAdminAudit({ actor: CLAUDE_ACTOR, skipPlaceCache: true, entityType: 'interest_todo', entityId: `${t.interestKey}:new`, action: 'create', before: null, after: values, write: (tx: any) => tx.insert(interestTodos).values(values).returning() });
  }
  const col = all.find((x) => x.interestKey === 'stargazing' && x.title === 'Check the drafted Stargazing columns against real data');
  const detail = 'Sky darkness (Bortle) and the certified dark-sky tick were checked on 25 Nov 2026 against the DarkSky list and published site values; 36 named dark-sky places in the texts were checked on 28 Nov 2026. Still first drafts: clear high skies and night sky photography for every place, and Bortle for about 160 places (no per-place light map; the global atlas is a large download that needs your yes).';
  if (col && col.detail !== detail) {
    console.log(`${apply ? 'updating' : 'would update'} [stargazing] ${col.title}`);
    if (apply) await withAdminAudit({ actor: CLAUDE_ACTOR, skipPlaceCache: true, entityType: 'interest_todo', entityId: col.id, action: 'update', before: col, after: { ...col, detail }, write: (tx: any) => tx.update(interestTodos).set({ detail, updatedAt: new Date() }).where(eq(interestTodos.id, col.id)).returning() });
  }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
