import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { PLACE } from '@/lib/places/keys.generated';

type Ev = Record<string, { marinas: number; islands: number; sheltered: number; regattas: number; events: string[]; expedition: number | null; operators: Array<{ name: string; says: string; url: string }>; sea: string | null; median_wave_m: number | null; calm_share: number | null; bareboat_base: boolean }>;
const root = join(__dirname, '..', '..');
const ev = JSON.parse(readFileSync(join(root, 'docs/evidence/sailing-evidence.json'), 'utf8')) as Ev;
const draft = JSON.parse(readFileSync(join(root, 'scripts/data/sailing-facts-draft.json'), 'utf8')) as Record<string, Record<string, unknown>>;
const tier = (n: number) => (n === 0 ? 0 : n === 1 ? 2 : n <= 3 ? 3 : n <= 6 ? 4 : n <= 10 ? 6 : n <= 20 ? 8 : 10);
const presence = (n: number) => (n === 0 ? 0 : n === 1 ? 6 : n === 2 ? 8 : 10);
// Sheltered island hopping is hand-scored since 4 Dec 2026 (owner approved, review page PjK66cS45ggsUBMxCdG9q4): the marina count gave Northern Ireland and Greenland 10 and Seychelles 1.
const islandsHand = new Map(readFileSync(join(root, 'data/rescore-4dec/islands.tsv'), 'utf8').trim().split('\n').map((l) => { const [k, v] = l.split('\t'); return [k, Number(v)] as const; }));

describe('Sailing evidence', () => {
  it('covers all 146 places and every draft has an evidence line per rating', () => {
    expect(Object.keys(ev)).toHaveLength(146);
    for (const p of Object.keys(ev)) {
      const e = draft[p].evidence as string;
      expect(e, p).toContain('Sheltered island hopping:');
      expect(e, p).toContain('Racing and regattas:');
      expect(e, p).toContain('Expedition sailing:');
    }
  });
  it('the sheltered rating is the hand score for every place', () => {
    void tier;
    for (const p of Object.keys(ev)) expect(draft[p].shelteredIslandHopping, p).toBe(islandsHand.get(p));
  });
  it('regattas follow the presence-led scale and name their events', () => {
    for (const [p, r] of Object.entries(ev)) {
      expect(draft[p].racingRegattas, p).toBe(presence(r.events.length));
    }
  });
  it('expedition operators each name a page, and the rating follows the operator count', () => {
    for (const [p, r] of Object.entries(ev)) {
      if (r.expedition === null) { expect(draft[p].expeditionSailing, p).toBeUndefined(); continue; }
      for (const o of r.operators) { expect(o.url, p).toMatch(/^https:\/\//); expect(o.says.length, `${p} ${o.name}`).toBeGreaterThan(10); }
      if (r.operators.length > 0) expect(draft[p].evidence as string, p).toContain(r.operators[0].name);
      const n = r.operators.length;
      if (n > 0) expect(r.expedition, p).toBe(n === 1 ? 3 : n === 2 ? 6 : n === 3 ? 8 : 10);
      expect(draft[p].expeditionSailing, p).toBe(r.expedition);
    }
  });
  it('sea conditions use only legal values and follow the wave thresholds where measured', () => {
    for (const [p, r] of Object.entries(ev)) {
      if (r.median_wave_m !== null) expect(draft[p].seaConditions, p).toBe(r.median_wave_m < 0.5 ? 'flat' : r.median_wave_m <= 1.5 ? 'swell' : 'open');
      if (draft[p].seaConditions !== undefined) expect(['flat', 'swell', 'open'], p).toContain(draft[p].seaConditions);
    }
  });
  it('keeps the checked anchors', () => {
    expect(draft[PLACE['dalmatian-coast']].shelteredIslandHopping).toBe(10);
    expect(draft[PLACE['marrakech-and-atlas']].shelteredIslandHopping).toBe(0);
    expect(draft[PLACE.seychelles].shelteredIslandHopping).toBe(10);
    expect(draft[PLACE.palawan].shelteredIslandHopping).toBe(10);
    expect(draft[PLACE['northern-ireland']].shelteredIslandHopping).toBe(3);
    expect(draft[PLACE.greenland].shelteredIslandHopping).toBe(2);
    expect(draft[PLACE.sydney].racingRegattas).toBe(10);
    expect(draft[PLACE.barcelona].racingRegattas).toBe(10);
    expect(draft[PLACE['nice-and-the-french-riviera']].racingRegattas).toBe(10);
    expect(draft[PLACE['north-island']].racingRegattas).toBe(10);
    expect(draft[PLACE.greenland].expeditionSailing).toBe(10);
    expect(draft[PLACE['tierra-del-fuego']].expeditionSailing).toBe(10);
    expect(draft[PLACE.svalbard].expeditionSailing).toBe(10);
    expect(draft[PLACE['antarctic-peninsula']].expeditionSailing).toBe(10);
    expect(draft[PLACE['dalmatian-coast']].bareboatBase).toBe(true);
  });
});
