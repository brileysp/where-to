import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { PLACE } from '@/lib/places/keys.generated';

type Ev = Record<string, { values: Record<string, unknown> }>;
const root = join(__dirname, '..', '..');
const ev = JSON.parse(readFileSync(join(root, 'docs/evidence/fishing-evidence.json'), 'utf8')) as Ev;
const draft = JSON.parse(readFileSync(join(root, 'scripts/data/fishing-facts-draft.json'), 'utf8')) as Record<string, Record<string, unknown>>;
const KEY: Record<string, string> = { big: 'bigGameFish', flats: 'flatsFish', trout: 'troutChar', salmon: 'salmonSteelhead', pred: 'freshwaterPredators' };

describe('Fishing evidence', () => {
  it('covers all 198 places with an evidence line per column', () => {
    expect(Object.keys(ev)).toHaveLength(198);
    for (const p of Object.keys(ev)) for (const l of ['Big ocean game fish:', 'Flats fish:', 'Trout and char:', 'Salmon and steelhead:', 'Freshwater predators:']) expect(draft[p].evidence as string, p).toContain(l);
  });
  it('the evidence file matches the saved file', () => {
    for (const [p, r] of Object.entries(ev)) for (const [k, v] of Object.entries(r.values)) expect(draft[p][k], `${p} ${k}`).toEqual(v);
  });
  it('the five columns are the owner-approved hand scores (4 Dec 2026, review page PjK66cS45ggsUBMxCdG9q4)', () => {
    const rows = readFileSync(join(root, 'data/rescore-4dec/fishing.tsv'), 'utf8').trim().split('\n').map((l) => l.split('\t'));
    expect(rows).toHaveLength(198);
    const order = ['salmonSteelhead', 'bigGameFish', 'flatsFish', 'troutChar', 'freshwaterPredators'];
    for (const r of rows) order.forEach((k, i) => expect(draft[r[0]][k], `${r[0]} ${k}`).toBe(Number(r[i + 1])));
    for (const p of Object.keys(draft)) for (const l of ['Big ocean game fish:', 'Flats fish:', 'Trout and char:', 'Salmon and steelhead:', 'Freshwater predators:']) expect(draft[p].evidence as string, p).toContain(`${l} hand-scored 4 Dec 2026`);
  });
  it('keeps the checked anchors', () => {
    expect(draft[PLACE['los-cabos']].bigGameFish).toBe(10);
    expect(draft[PLACE['great-barrier-reef']].bigGameFish).toBe(10);
    expect(draft[PLACE.azores].bigGameFish).toBe(10);
    expect(draft[PLACE.belize].flatsFish).toBe(10);
    expect(draft[PLACE.bahamas].flatsFish).toBe(10);
    expect(draft[PLACE.seychelles].flatsFish).toBe(10);
    expect(draft[PLACE.cuba].flatsFish).toBe(10);
    expect(draft[PLACE.tasmania].troutChar).toBe(10);
    expect(draft[PLACE['tierra-del-fuego']].troutChar).toBe(10);
    expect(draft[PLACE['southeast-alaska-and-the-inside-passage']].salmonSteelhead).toBe(10);
    expect(draft[PLACE.iceland].salmonSteelhead).toBe(10);
    expect(draft[PLACE.mongolia].freshwaterPredators).toBe(10);
    expect(draft[PLACE.pantanal].freshwaterPredators).toBe(10);
    expect(draft[PLACE.hokkaido].salmonSteelhead).toBe(4);
    expect(draft[PLACE['galapagos-islands']].flatsFish).toBe(0);
    // Market and fish-farm records no longer count (owner review, 4 Dec 2026).
    for (const p of [PLACE.barcelona, PLACE.paris, PLACE.london]) expect(draft[p].salmonSteelhead, p).toBe(0);
  });
  it('landlocked places get no ocean fishing', () => {
    for (const p of [PLACE['bavaria-and-munich'], PLACE.prague, PLACE.vienna, PLACE.nepal, PLACE['zermatt-and-the-swiss-alps']]) if (draft[p]) expect(draft[p].bigGameFish, p).toBe(0);
  });
  it('hand-researched rules name a source and a quote, and salmon months only sit where salmon are rated', () => {
    for (const [p, d] of Object.entries(draft)) {
      if (d.catchRelease) expect(d.evidence as string, p).toMatch(/Catch-and-release rule: [a-z_]+\.[\s\S]+Source: https?:\/\//);
      if (d.guideRule) expect(d.catchRelease, p).toBeDefined();
      if (d.salmonRunMonths) expect(d.salmonSteelhead as number, p).toBeGreaterThan(0);
    }
    expect(Object.values(draft).filter((d) => d.catchRelease).length).toBe(26);
    expect(Object.values(draft).filter((d) => d.salmonRunMonths).length).toBe(6);
  });
  it('methods and access appear exactly where some group is rated 3 or more', () => {
    for (const [p, d] of Object.entries(draft)) {
      const any = Object.values(KEY).some((k) => ((d[k] as number | undefined) ?? 0) >= 3);
      expect(!!d.fishingMethods, p).toBe(any);
      expect(!!d.fishingAccess, p).toBe(any);
    }
  });
});
