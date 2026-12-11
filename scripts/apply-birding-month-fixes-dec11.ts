// 11 Dec 2026: saves the birding month texts in scripts/data/birding-month-fixes-dec11.json (only the texts a rule flagged in the six places whose
// overviews were trimmed; standard H11). A key is the month group as it stands live ("5,6"); the script refuses if the live group differs. Dry run unless --apply.
import { readFileSync } from 'fs'; import { join } from 'path';
for (const line of readFileSync(join(__dirname, '..', '.env.local'), 'utf8').split('\n')) { const t = line.trim(); if (!t || t.startsWith('#')) continue; const i = t.indexOf('='); if (i === -1) continue; let v = t.slice(i + 1).trim(); if (/^["'].*["']$/.test(v)) v = v.slice(1, -1); if (process.env[t.slice(0, i).trim()] === undefined) process.env[t.slice(0, i).trim()] = v; }
const apply = process.argv.includes('--apply'); const k = 'birding';
const fixes = JSON.parse(readFileSync(join(__dirname, 'data', 'birding-month-fixes-dec11.json'), 'utf8')) as Record<string, Record<string, string>>; delete (fixes as any)._note;
(async () => {
  const { installLabelFilter } = await import('../src/lib/places/console-labels'); await installLabelFilter(); // standard D03
  const { db } = await import('../src/lib/db/client'); const { places } = await import('../src/lib/db/schema'); const { inArray } = await import('drizzle-orm');
  const { applyAdminEdits } = await import('../src/lib/admin/apply-edits'); const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  const rows = await db.select().from(places).where(inArray(places.name, Object.keys(fixes)));
  const stamp = { origin: 'claude', lastEditedBy: 'claude', lastEditorName: 'claude-opus-5.5', lastEditedAt: new Date().toISOString(), lastChange: 'Flagged month text rewritten to the writing rules (owner: "Yes, fix them", 11 Dec 2026)' };
  for (const [name, f] of Object.entries(fixes)) {
    const p = rows.find((r) => r.name === name); if (!p) throw new Error(`no place ${name}`);
    const mw = p.sliderMonthlyWeather as Record<string, string[]>; const mm = (p.sliderMonthlyWeatherMeta ?? {}) as Record<string, unknown[]>;
    const texts = [...mw[k]]; const metas = [...(mm[k] ?? new Array(12).fill(null))];
    for (const [key, text] of Object.entries(f)) { const ms = key.split(',').map(Number); const old = texts[ms[0] - 1];
      const live = texts.map((t, i) => (t === old ? i + 1 : 0)).filter(Boolean).join(','); if (live !== key) throw new Error(`${name}: live group for "${old.slice(0, 40)}" is ${live}, not ${key}`);
      for (const m of ms) { texts[m - 1] = text; metas[m - 1] = stamp; } }
    console.log(`${name}: ${apply ? 'saving' : 'would save'} ${Object.keys(f).length} month texts`);
    if (!apply) continue;
    const res = await applyAdminEdits([
      { entityType: 'destination', entityId: p.id, field: 'sliderMonthlyWeather', value: { ...mw, [k]: texts }, loadedUpdatedAt: p.updatedAt.toISOString() },
      { entityType: 'destination', entityId: p.id, field: 'sliderMonthlyWeatherMeta', value: { ...mm, [k]: metas }, loadedUpdatedAt: p.updatedAt.toISOString() },
    ] as never, CLAUDE_ACTOR);
    if (res.errors.length || res.conflicts.length) throw new Error(`${name}: ${JSON.stringify(res.errors)} ${JSON.stringify(res.conflicts)}`);
  }
  console.log(apply ? 'saved' : 'dry run'); process.exit(0);
})().catch((e) => { console.log('ERR', e.message); process.exit(1); });
