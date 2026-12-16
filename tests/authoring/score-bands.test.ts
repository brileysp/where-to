// Standard S20 (16 Dec 2026). The owner, on the Skiing ruleset ("10 is only for the six... 8 to 9: a major ski destination"): "you give rules for a 10 and then
// 8-9, so what fits into 9-9.9? Maybe revisit that wording." Every ruleset's score bands (scripts/data/score-bands.json) cover the whole scale from 0 to 10 in
// tenths with no gap and no overlap, so every score a place can get has a written meaning.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
type Band = { from: number; to: number; means: string };
const file = JSON.parse(readFileSync(join(__dirname, '..', '..', 'scripts', 'data', 'score-bands.json'), 'utf8')) as Record<string, Band[] | string>;
export function bandGaps(bands: Band[]): string[] {
  const s = [...bands].sort((a, b) => a.from - b.from); const out: string[] = [];
  if (s[0]?.from !== 0) out.push(`starts at ${s[0]?.from}, not 0`);
  for (let i = 1; i < s.length; i++) { const want = Math.round((s[i - 1].to + 0.1) * 10) / 10; if (s[i].from !== want) out.push(`${s[i - 1].to} then ${s[i].from}`); }
  if (s[s.length - 1]?.to !== 10) out.push(`ends at ${s[s.length - 1]?.to}, not 10`);
  return out;
}
describe('score bands (S20)', () => {
  it('his example fails: a 10 band then an 8 to 9 band leaves 9.1 to 9.9 without a meaning', () => {
    expect(bandGaps([{ from: 0, to: 7.9, means: '' }, { from: 8, to: 9, means: '' }, { from: 10, to: 10, means: '' }])).toEqual(['9 then 10']);
  });
  for (const [k, bands] of Object.entries(file).filter(([k]) => !k.startsWith('_')))
    it(`${k} bands cover 0 to 10 with no gap`, () => { expect(bandGaps(bands as Band[])).toEqual([]); expect((bands as Band[]).filter((b) => !b.means.trim())).toEqual([]); });
});
