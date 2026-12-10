// 25 Nov 2026: the owner confirmed the scope of Marrakech & Atlas in chat ("city and Atlas mountains (of course it includes atlas, it's in the place name!) Ok to NOT include the coast for now").
// Saved through changeScope (the function the admin Names & scope screen uses) and confirmed. The scope version is not bumped, as in the 21 Nov confirmations: the place was never confirmed at a different scope.
// Note for later: the surfing facts for this place use breaks on the Atlantic coast (Taghazout, Imsouane), which this scope leaves out for now.
// Usage: npx tsx scripts/set-marrakech-scope-nov25.ts
import { readFileSync } from 'fs'; import { join } from 'path';
for (const line of readFileSync(join(__dirname, '..', '.env.local'), 'utf8').split('\n')) { const t = line.trim(); if (!t || t.startsWith('#')) continue; const i = t.indexOf('='); if (i === -1) continue; let v = t.slice(i + 1).trim(); if (/^["'].*["']$/.test(v)) v = v.slice(1, -1); if (process.env[t.slice(0, i).trim()] === undefined) process.env[t.slice(0, i).trim()] = v; }
(async () => {
  const { installLabelFilter } = await import('../src/lib/places/console-labels'); await installLabelFilter();
  const { changeScope } = await import('../src/lib/places/edit'); const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  const { db } = await import('../src/lib/db/client'); const { placeIdentity } = await import('../src/lib/db/schema'); const { eq } = await import('drizzle-orm');
  const KEY = 'p0105';
  const [b] = await db.select().from(placeIdentity).where(eq(placeIdentity.key, KEY));
  const res = await changeScope(CLAUDE_ACTOR, KEY, { level: 'region', anchorsText: 'Marrakech; Atlas Mountains', note: 'The city of Marrakech and the Atlas mountains: the medina and the city hotels, and the foothill and mountain villages such as Imlil, Asni, Ouirgane and the Ourika valley. The Atlantic coast (Essaouira, Taghazout, Imsouane) is not included for now.', changesCoverage: false, confirm: true });
  const [a] = await db.select().from(placeIdentity).where(eq(placeIdentity.key, KEY));
  console.log(b.label, '|', b.scopeStatus, 'v' + b.scopeVersion, '->', a.scopeStatus, 'v' + a.scopeVersion, '|', (res as any).ok ? 'saved' : (res as any).error, '|', a.scopeNote);
  process.exit(0);
})();
