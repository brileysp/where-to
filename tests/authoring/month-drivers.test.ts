// Standard S19 (16 Dec 2026). The owner, on the pilot rulesets: "beaches and swimming should also be impacted by weather and water conditions. some people like
// cold-water swimming, but nobody prefers swimming in stormy weather, or big riptides, or stinging jellyfish or seaweed. cycling: car traffic should also be a
// driver for road cycling." Every interest's month rules (scripts/data/month-drivers.json) must cover weather, the state of what you do it on or in (water, snow,
// trail, road), hazards, and access or season, each with the data we have for it. His own examples must be there by name.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
export const REQUIRED_KINDS = ['weather', 'conditions', 'hazards', 'access'] as const;
const MUST_NAME: Record<string, string[]> = {
  beachesSwimming: ['storm', 'rip', 'jellyfish', 'seaweed', 'sea temperature'],
  cyclingRoad: ['traffic'],
};
type Driver = { name: string; kind: string; effect: string; data: string };
const file = JSON.parse(readFileSync(join(__dirname, '..', '..', 'scripts', 'data', 'month-drivers.json'), 'utf8')) as Record<string, { drivers: Driver[] }>;
describe('month drivers (S19)', () => {
  for (const [k, v] of Object.entries(file).filter(([k]) => !k.startsWith('_'))) {
    it(`${k} covers weather, conditions, hazards and access`, () => {
      const kinds = new Set(v.drivers.map((d) => d.kind));
      expect(REQUIRED_KINDS.filter((x) => !kinds.has(x))).toEqual([]);
      expect(v.drivers.filter((d) => !d.effect.trim() || !d.data.trim()).map((d) => d.name)).toEqual([]);
    });
  }
  for (const [k, words] of Object.entries(MUST_NAME)) {
    it(`${k} names the owner's examples`, () => {
      const text = (file[k]?.drivers ?? []).map((d) => `${d.name} ${d.effect}`).join(' ').toLowerCase();
      expect(words.filter((w) => !text.includes(w))).toEqual([]);
    });
  }
});
