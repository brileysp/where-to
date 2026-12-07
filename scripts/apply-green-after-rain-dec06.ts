/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: PLACE_ROWS_SNAPSHOT=1 npx tsx --env-file=.env.local scripts/apply-green-after-rain-dec06.ts [--apply]
// Standard S16, approved by the owner 6 Dec 2026 ("Ok proceed"): a slight Scenic Landscapes boost in the dry months right after the
// rains for 8 places (scripts/data/scenic-green-after-rain.json), plus 4 month texts that now say the land is green
// (scripts/data/scenic-green-after-rain-texts.json). Saves through applyAdminEdits (audit rows), keeps
// scripts/data/finish/scenicLandscapes/results.json in step. Refuses any place whose live months are not the stored "before",
// or whose proposal breaks S16. Dry run unless --apply.
import { readFileSync, writeFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { places } from '../src/lib/db/schema';
import { scorePlace } from '../src/lib/db/queries/places';
import { getPrimaryPlaceRows } from '../src/lib/db/queries/primary-place-rows';
import { applyAdminEdits } from '../src/lib/admin/apply-edits';
import { SYSTEM_ACTOR } from '../src/lib/gemini/apply-actor';
import { parseSliderCurve } from '../src/lib/scoring/curve';
import { PLACE } from '../src/lib/places/keys.generated';
import { greenBoostProblems } from '../src/lib/authoring/green-after-rain';
import data from './data/scenic-green-after-rain.json';
import texts from './data/scenic-green-after-rain-texts.json';

const K = 'scenicLandscapes';
const APPLY = process.argv.includes('--apply');
const RESULTS = 'scripts/data/finish/scenicLandscapes/results.json';
const same = (a: number[], b: number[]) => a.every((x, i) => Math.abs(x - b[i]) < 0.05);

(async () => {
  const live = new Map((await getPrimaryPlaceRows()).map((r: any) => [r.id, r]));
  const results = JSON.parse(readFileSync(RESULTS, 'utf8')) as any[];
  let saved = 0;
  for (const e of data) {
    if (same(e.before, e.after)) continue;
    const id = (PLACE as any)[e.slug] as string;
    const now: number[] = scorePlace(live.get(id)).monthly[K];
    const probs = greenBoostProblems(e.rainMm, e.before, e.after);
    if (probs.length) throw new Error(`${e.label}: ${probs.join('; ')}`);
    if (same(now, e.after)) { console.log(`${e.label}: already saved`); continue; }
    if (!same(now, e.before)) throw new Error(`${e.label}: live months ${now.join(' ')} are not the stored before`);
    const [row] = await db.select().from(places).where(eq(places.id, id));
    const curve = parseSliderCurve({ anchors: e.after.map((v, i) => ({ month: i + 1, value: v })) });
    const t = texts.find((x) => x.slug === e.slug);
    const months: string[] = [...((row.sliderMonthlyWeather as any)?.[K] ?? [])];
    if (t) for (const m of t.months) months[m - 1] = t.text;
    console.log(`${e.label}: ${e.before.join(' ')} -> ${e.after.join(' ')}${t ? ` | text for months ${t.months.join(',')}` : ''}`);
    if (!APPLY) continue;
    const loaded = row.updatedAt.toISOString();
    const edits: any[] = [{ entityType: 'destination', entityId: id, field: 'sliderCurves', value: { ...(row.sliderCurves as any), [K]: curve }, loadedUpdatedAt: loaded }];
    if (t) edits.push({ entityType: 'destination', entityId: id, field: 'sliderMonthlyWeather', value: { ...(row.sliderMonthlyWeather as any), [K]: months }, loadedUpdatedAt: loaded });
    const res = await applyAdminEdits(edits as never, SYSTEM_ACTOR);
    if (res.errors.length || res.conflicts.length) { console.log('PROBLEM', e.label, JSON.stringify(res.errors), JSON.stringify(res.conflicts)); continue; }
    saved++;
    const c = results.find((x) => x.k === K && x.id === id);
    if (c?.gemini) {
      c.gemini.monthly_scores = e.after;
      if (t) {
        const level = c.gemini.blurbs.find((b: any) => b.months.includes(t.months[0]))?.level ?? 'good';
        c.gemini.blurbs = c.gemini.blurbs.map((b: any) => ({ ...b, months: b.months.filter((m: number) => !t.months.includes(m)) })).filter((b: any) => b.months.length);
        c.gemini.blurbs.push({ months: t.months, level, text: t.text });
      }
    }
  }
  if (APPLY) writeFileSync(RESULTS, JSON.stringify(results));
  console.log(APPLY ? `saved ${saved}` : 'dry run; pass --apply to write');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
