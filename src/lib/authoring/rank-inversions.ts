// S11 (28 Nov 2026): a rank check compares each place with places of its own kind first (cities with cities, islands with islands), and when two places
// are out of order it asks which of the two is wrong before moving either. The owner caught a first pass that moved Dubai and the Azores below Joshua
// Tree when the real problem was Joshua Tree sitting below five weaker regions. This finds the pairs; a person still decides which side moves.

export interface RankRow { name: string; kind: string; peak: number; expected: number }
export interface RankInversion { name: string; kind: string; peak: number; expected: number; direction: 'low' | 'high'; against: string[] }

/** Pairs of the same kind where the place with clearly stronger evidence (expected peak at least `gap` higher) scores lower. Each place is reported once:
 * 'low' when it is more often the stronger place scoring lower, 'high' when it is more often the weaker place scoring higher. Worst first. */
export function rankInversions(rows: RankRow[], gap = 1.0): RankInversion[] {
  const low = new Map<string, string[]>(), high = new Map<string, string[]>();
  const push = (m: Map<string, string[]>, k: string, v: string) => m.set(k, [...(m.get(k) ?? []), v]);
  for (const a of rows) for (const b of rows) {
    if (a === b || a.kind !== b.kind) continue;
    if (a.expected - b.expected >= gap && a.peak < b.peak) { push(low, a.name, b.name); push(high, b.name, a.name); }
  }
  const out: RankInversion[] = [];
  for (const r of rows) {
    const l = low.get(r.name) ?? [], h = high.get(r.name) ?? [];
    if (!l.length && !h.length) continue;
    out.push({ ...r, direction: l.length >= h.length ? 'low' : 'high', against: l.length >= h.length ? l : h });
  }
  return out.sort((x, y) => y.against.length - x.against.length || Math.abs(y.peak - y.expected) - Math.abs(x.peak - x.expected));
}
