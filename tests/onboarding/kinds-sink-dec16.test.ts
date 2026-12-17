import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { tripAdjust } from '@/lib/onboarding/trip-adjust';
import { DEFAULT_MATCH_SETTINGS } from '@/lib/scoring/matchSettings';
import { kindOffLabel, withoutKindOff } from '@/lib/scoring/rank';
import { dnaRowText, easeInOut } from '@/components/onboarding-v2/DpBoard';

const read = (f: string) => readFileSync(f, 'utf8');

/** S21 (owner, 16 Dec 2026): a kind turned off sinks a place to 20%, a part of the world turned off hides it; the place page explains it. */
type Adjust = (a: Parameters<typeof tripAdjust>[0]) => { leftOut: Set<string>; kindFactors?: Record<string, number> };
export function kindSinkProblems(
  adjust: Adjust = tripAdjust,
  keep: number = DEFAULT_MATCH_SETTINGS.keepIfKindOff,
  tab: string = read('src/components/results/ForYouTab.tsx'),
  list: string = read('src/components/onboarding-v2/screens/ShortlistScreen.tsx'),
): string[] {
  const out: string[] = [];
  if (keep !== 0.2) out.push(`a kind turned off keeps ${keep}, not 20%`);
  const a = adjust({ coords: {}, regions: { paris: 'eu', kyoto: 'as' }, origin: null, length: null, continents: ['as'], settingTags: { paris: ['city'], kyoto: ['city', 'town-countryside'] }, placeTypes: ['town-countryside'] });
  if (!a.leftOut.has('paris')) out.push('a part of the world turned off no longer hides its places');
  if (a.leftOut.has('kyoto')) out.push('a place in a part still on is hidden');
  const b = adjust({ coords: {}, regions: {}, origin: null, length: null, continents: [], settingTags: { paris: ['city'] }, placeTypes: ['island'] });
  if (b.leftOut.has('paris')) out.push('Paris with City off is hidden');
  if (b.kindFactors?.paris !== 0.2) out.push('Paris with City off is not marked down to 20%');
  if (!/months-chart-ghost/.test(tab)) out.push('no dashed outline of the real month bars');
  if (!/Without that, \{dest\.name\} would be/.test(tab) || !/back on<\/button>/.test(tab)) out.push('no would-be line or no link to turn it back on');
  if (!/kindOffLabel\(kindOff\.labels\)/.test(tab)) out.push('no red pill for the kind');
  if (!/kindOff: kindOffFor\(/.test(list)) out.push('the list does not tell the place page');
  return out;
}

/** P70 (owner, 16 Dec 2026): one round chip for every on/off picker in the Departures look. */
export function chipStyleProblems(css: string): string[] {
  const out: string[] = [];
  const block = css.slice(css.lastIndexOf('One chip for every picker'));
  if (!/border-radius: 999px/.test(block)) out.push('the chips are not round');
  for (const sel of ['.ob2-opill.soft.on', '.ob2-chip.on', '.lq-tp.on:not(.sm)', '.lq-seg:has(.reg) .lq-tp.on']) if (!block.includes(sel)) out.push(`${sel} does not use the one chip`);
  if (!/\.lq-tp\.on[\s\S]*?background: var\(--dp-clipper\)/.test(block)) out.push('an on chip is not solid navy');
  if (/border: 1\.5px|border: 2px/.test(block)) out.push('a chip border grows');
  return out;
}

describe('S21 kinds sink, parts of the world hide', () => {
  it('passes now', () => expect(kindSinkProblems()).toEqual([]));
  it('the would-be score undoes only the kind mark-down', () => {
    expect(withoutKindOff({ peakGain: 0, placeFactor: 0.2 * 0.85, kindOff: { labels: ['City'], keep: 0.2 } }).placeFactor).toBeCloseTo(0.85);
    expect(kindOffLabel(['City'])).toBe('City turned off');
  });
  it('catches his example: Paris hidden when City is off, nothing on the place page', () => {
    // The old rule: any place none of whose kinds is on is left out.
    const old: Adjust = (a) => ({ leftOut: new Set([...Object.keys(a.regions).filter((id) => a.continents.length && !a.continents.includes(a.regions[id]!)), ...Object.entries(a.settingTags ?? {}).filter(([, t]) => !t.some((k) => a.placeTypes?.includes(k))).map(([id]) => id)]) });
    expect(kindSinkProblems(old, 0.5, '', '')).toEqual(expect.arrayContaining(['a kind turned off keeps 0.5, not 20%', 'Paris with City off is hidden', 'Paris with City off is not marked down to 20%', 'no would-be line or no link to turn it back on']));
  });
});

describe('P70 one round chip', () => {
  it('passes now', () => expect(chipStyleProblems(read('src/app/departures-screens.css'))).toEqual([]));
  it('catches his example: squared pale-blue on, grey off', () => {
    expect(chipStyleProblems(".ob2-opill.soft.on { border-radius: 6px; border: 1.5px solid var(--dp-clipper); }").length).toBeGreaterThan(2);
  });
});

/** P71 (owner, 16 Dec 2026): the DNA figure is counted in the board's bottom row after the letters leave, slow-fast-slow. */
export function dnaBoardProblems(board: string, moment: string, intro: string): string[] {
  const out: string[] = [];
  if (dnaRowText(20, 16) !== '         DNA 20%') out.push('the figure is not right-aligned in the bottom row');
  if (!(easeInOut(0.1) < 0.1 && easeInOut(0.5) === 0.5 && easeInOut(0.9) > 0.9)) out.push('the spin is not slow, fast, slow');
  if ((board.match(/useDnaCount\(dna, blank/g) ?? []).length < 2) out.push('a board does not count the DNA once blank');
  if (/clearedRef\.current\?\.\(\);\s*\}\s*\n\s*\}, 60\)/.test(board)) out.push('a board calls Continue before the count locks');
  for (const [n, f] of [['moment', moment], ['intro', intro]] as const) {
    if (/className="gm-dp-dna"/.test(f)) out.push(`the ${n} keeps the bar under the board`);
    if (!/dna=\{\{/.test(f)) out.push(`the ${n} does not give the board its figures`);
  }
  return out;
}

describe('P71 the DNA count is in the board', () => {
  const board = read('src/components/onboarding-v2/DpBoard.tsx');
  it('passes now', () => expect(dnaBoardProblems(board, read('src/components/onboarding-v2/GlobeMoment.tsx'), read('src/components/onboarding-v2/screens/IntroScreen.tsx'))).toEqual([]));
  it('catches his example: the hairline bar under the board', () => {
    expect(dnaBoardProblems('', '<div className="gm-dp-dna">', '<div className="gm-dp-dna">')).toEqual(expect.arrayContaining(['a board does not count the DNA once blank', 'the moment keeps the bar under the board', 'the intro keeps the bar under the board']));
  });
});

describe('P72 nine parts of the world', () => {
  it('match the nine of "Where have you been?" and carry old saved choices over', async () => {
    const { REGION_KEYS, REGION_LABELS, cleanContinents } = await import('@/lib/onboarding/regions');
    const { BEEN_REGIONS } = await import('@/lib/onboarding/been');
    expect(REGION_KEYS.length).toBe(BEEN_REGIONS.length);
    expect(REGION_LABELS.oc).toBe('Australia & the Pacific');
    expect(cleanContinents(['na', 'eu'])).toEqual(['can', 'us', 'mca', 'eu']);
    expect(cleanContinents(['csa'])).toEqual(['mca', 'sa']);
  });
  it('his example: Greenland grey, darker than an off part; Russia trimmed so Alaska is the left edge', () => {
    const css = read('src/components/onboarding-v2/onboarding-v2.css');
    const hex = (v: string) => parseInt(css.match(new RegExp(`--rg-${v}: #([0-9a-f]{6})`))![1].slice(0, 2), 16);
    expect(hex('gl')).toBeLessThan(hex('off'));
    const pick = read('src/components/onboarding-v2/live/ContinentPicker.tsx');
    expect(pick).toMatch(/key: 'gl'/);
    expect(pick).toMatch(/withoutChukotka/);
    expect(pick).toMatch(/viewBox=\{`\$\{LEFT\} 0/);
  });
});
