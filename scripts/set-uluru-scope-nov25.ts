// 25 Nov 2026: the owner rejected a rename and asked for Uluru & the Outback to cover the whole Outback; then approved this exact scope note in chat ("yes, good scope for uluru").
// Saved through changeScope (the function the admin Names & scope screen uses) and confirmed. The scope WIDENS the place (data so far was written for the Uluru area and Yulara), so the version goes up by one and data made for version 1 is listed as made for a different scope; she was told this before approving.
// Note for later: the surfing facts for this place use breaks on the Atlantic coast (Taghazout, Imsouane), which this scope leaves out for now.
// Usage: npx tsx scripts/set-uluru-scope-nov25.ts
import { readFileSync } from 'fs'; import { join } from 'path';
for (const line of readFileSync(join(__dirname, '..', '.env.local'), 'utf8').split('\n')) { const t = line.trim(); if (!t || t.startsWith('#')) continue; const i = t.indexOf('='); if (i === -1) continue; let v = t.slice(i + 1).trim(); if (/^["'].*["']$/.test(v)) v = v.slice(1, -1); if (process.env[t.slice(0, i).trim()] === undefined) process.env[t.slice(0, i).trim()] = v; }
(async () => {
  const { installLabelFilter } = await import('../src/lib/places/console-labels'); await installLabelFilter();
  const { changeScope } = await import('../src/lib/places/edit'); const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  const { db } = await import('../src/lib/db/client'); const { placeIdentity } = await import('../src/lib/db/schema'); const { eq } = await import('drizzle-orm');
  const KEY = 'p0187';
  const [b] = await db.select().from(placeIdentity).where(eq(placeIdentity.key, KEY));
  const res = await changeScope(CLAUDE_ACTOR, KEY, { level: 'region', anchorsText: 'Uluru; Alice Springs; Coober Pedy; the Outback', note: 'The whole Australian Outback: Uluru-Kata Tjuta and Yulara, Kings Canyon, Alice Springs, Coober Pedy and the other arid interior towns.', changesCoverage: true, confirm: true });
  const [a] = await db.select().from(placeIdentity).where(eq(placeIdentity.key, KEY));
  console.log(b.label, '|', b.scopeStatus, 'v' + b.scopeVersion, '->', a.scopeStatus, 'v' + a.scopeVersion, '|', (res as any).ok ? 'saved' : (res as any).error, '|', a.scopeNote);
  process.exit(0);
})();
