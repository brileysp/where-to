import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';
import { levelFor } from '@/lib/authoring/groups';

// W34, 24 Nov 2026. On Charleston she asked "what about hurricane season?": September and October were a peak group with no storm wording.
// The rule, applied by hand to every storm place in the Sunbathing batch: a month with more than half the worst month's storm frequency
// scores at most 92 percent of the best month without a storm, is never in a group labelled peak, and its blurb says there is a storm season.
// Each place's weights are stored on the place in the results file (`hazard.weights`), so this test reads them from there.

const file = join(__dirname, '..', '..', 'scripts', 'data', 'sunbathing-full-results-nov16.json');
type Entry = { name: string; hazard?: { weights: Record<string, number>; cap: number }; gemini: { monthly_scores: number[]; blurbs: { months: number[]; level: string; text: string }[] } };
const entries: Entry[] = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
const stormPlaces = entries.filter((e) => e.hazard?.weights);
const STORM_WORDS = /hurricane|typhoon|cyclone|tropical storm/i;

describe('storm months are not clear peak months (W34)', () => {
  it('the batch has storm places recorded, Charleston among them', () => {
    if (!entries.length) return; // results file not present on this machine
    expect(stormPlaces.map((e) => e.name)).toContain('Charleston & Savannah');
  });
  it('no month with more than half the worst storm frequency scores above the cap or sits in a peak group', () => {
    for (const e of stormPlaces) {
      const sc = e.gemini.monthly_scores, best = Math.max(...sc);
      for (const [m, w] of Object.entries(e.hazard!.weights)) {
        if (w <= 0.5) continue;
        const i = Number(m) - 1;
        expect(sc[i], `${e.name} month ${m} scores ${sc[i]} but the cap is ${e.hazard!.cap}`).toBeLessThanOrEqual(e.hazard!.cap + 1e-9);
        const group = e.gemini.blurbs.find((b) => b.months.includes(Number(m)));
        expect(group, `${e.name} month ${m} has no blurb`).toBeTruthy();
        expect(levelFor(Math.max(...group!.months.map((k) => sc[k - 1])), best), `${e.name} month ${m} is in a group that reads as peak`).not.toBe('peak');
      }
    }
  });
  it("Charleston's September and August blurbs say there is a hurricane season", () => {
    const c = stormPlaces.find((e) => e.name === 'Charleston & Savannah');
    if (!c) return;
    for (const m of [8, 9, 10]) {
      const g = c.gemini.blurbs.find((b) => b.months.includes(m))!;
      expect(STORM_WORDS.test(g.text), `month ${m}: ${g.text}`).toBe(true);
    }
  });
});
