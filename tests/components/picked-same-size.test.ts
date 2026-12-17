import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

/**
 * P64 (owner, 16 Dec 2026): "Top interests: picking chips still forces a wrap. There was supposed to be a rule that all pills have a fixed width
 * regardless of whether they are picked/bolded or whatever." The font-weight half was already checked (no-bold-on-select); the wrap came from the
 * border: the Departures chosen chip drew a 2px border round a 1px chip, 2px wider, enough to push the next chip onto a new line. A picked pill,
 * chip or card keeps the border width it had unpicked; any extra weight is drawn inside (an inset shadow).
 *
 * Also P65 (same day): "the chosen chips and unchosen are hard to tell apart / white with no border vs gray with a border look about equally
 * 'chosen'": a chosen chip is a solid fill.
 */
const FILES = ['src/components/onboarding-v2/onboarding-v2.css', 'src/app/departures.css', 'src/app/departures-screens.css'];
const PAIRS: Array<[string, string]> = [
  ['.ob2-chip', '.ob2-chip.on'],
  ['.ob2-tile', '.ob2-tile.on'],
  ['.ob2-opill', '.ob2-opill.on'],
  ['.ob2-opill.soft', '.ob2-opill.soft.on'],
  ['.lq-tp.sm', '.lq-seg:not(:has(.reg)) .lq-tp.sm.on'],
];

/** The border width the last rule (in load order) gives exactly this selector, with or without the Departures prefix. */
function widthOf(sheets: string[], sel: string, departures: boolean): number | null {
  let w: number | null = null;
  const want = new Set([sel, ...(departures ? [`html[data-skin='departures'] ${sel}`, `html[data-skin='departures'] .ob2 ${sel}`] : [])]);
  for (const css of sheets) {
    const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const sels = m[1].split(',').map((x) => x.trim());
      if (!sels.some((x) => want.has(x))) continue;
      const bw = m[2].match(/border-width:\s*([\d.]+)px/) ?? m[2].match(/border:\s*([\d.]+)px/);
      if (bw) w = Number(bw[1]);
    }
  }
  return w;
}

export function pickedGrowthProblems(sheets: string[]): string[] {
  const out: string[] = [];
  for (const departures of [false, true]) {
    const use = departures ? sheets : sheets.slice(0, 1);
    for (const [off, on] of PAIRS) {
      const a = widthOf(use, off, departures);
      const b = widthOf(use, on, departures) ?? a;
      if (a !== null && b !== null && a !== b) out.push(`${departures ? 'Departures' : 'normal'} ${on}: border ${b}px picked vs ${a}px unpicked`);
    }
  }
  return out;
}

export function chosenChipProblems(departuresCss: string): string[] {
  const m = departuresCss.match(/html\[data-skin='departures'\] \.ob2-chip\.on \{([^}]*)\}/);
  if (!m) return ['no Departures chosen-chip style'];
  return /background:\s*var\(--dp-clipper\)/.test(m[1]) && /color:\s*var\(--dp-paper-100\)/.test(m[1]) ? [] : ['a chosen chip is not a solid fill with page-coloured letters'];
}

describe('P64 picking never changes a pill, chip or card size', () => {
  const sheets = FILES.map((f) => readFileSync(f, 'utf8'));
  it('passes now', () => expect(pickedGrowthProblems(sheets)).toEqual([]));
  it("catches his example: the 2px chosen chip on a 1px chip", () => {
    const old = [sheets[0], sheets[1], `${sheets[2]}\nhtml[data-skin='departures'] .ob2-chip.on { border: 2px solid var(--dp-clipper); }`];
    expect(pickedGrowthProblems(old)).toContain("Departures .ob2-chip.on: border 2px picked vs 1px unpicked");
  });
});

describe('P65 a chosen chip is clearly chosen', () => {
  it('passes now', () => expect(chosenChipProblems(readFileSync('src/app/departures-screens.css', 'utf8'))).toEqual([]));
  it('catches his example: a pale fill with an outline', () => {
    expect(chosenChipProblems("html[data-skin='departures'] .ob2-chip.on { background: color-mix(in srgb, var(--dp-clipper) 18%, var(--dp-paper-200)); border: 2px solid var(--dp-clipper); color: var(--dp-clipper); }")).toHaveLength(1);
  });
});
