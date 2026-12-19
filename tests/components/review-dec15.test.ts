import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

// The owner's answers on the screen-by-screen review of the Departures and normal looks (15 Dec 2026), standards P39 to P42.
const read = (f: string) => readFileSync(f, 'utf8');
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const S = "html[data-skin='departures']";

/** All declarations of every rule whose selector list contains `selector` exactly, joined, in file order. */
function rules(sheet: string, selector: string): string {
  let out = '';
  for (const m of strip(sheet).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (m[1].split(',').map((s) => s.trim()).includes(selector)) out += m[2] + ';';
  }
  return out;
}
/** The last value a property gets in a run of declarations (later rules win). */
const last = (decls: string, prop: string): string | null => {
  const all = [...decls.matchAll(new RegExp(`(?:^|;|\\s|\\{)${prop}:\\s*([^;]+)`, 'g'))];
  return all.length ? all[all.length - 1][1].trim() : null;
};

/** P39: what is wrong with chosen / on / off / field states in the Departures look, as plain sentences. */
export function choiceStateProblems(css: string): string[] {
  const bad: string[] = [];
  if (!/mustard/.test(last(rules(css, `${S} .ob2-tile.on`), 'border') ?? '')) bad.push('a chosen answer card is not Hawaii Yellow');
  if (!/color-mix/.test(last(rules(css, `${S} .ob2-tile.on`), 'background') ?? '')) bad.push('a chosen answer card has no fill');
  if (!/mustard/.test(last(rules(css, `${S} .ob2 .ob2-lnt.on`), 'background') ?? '')) bad.push('the chosen trip length is not Hawaii Yellow');
  // Switches changed on 16 Dec 2026 (P70, owner: "yeah let's go with round"): on is solid navy, off is paper with a thin rule, both round.
  const off = rules(css, `${S} .ob2-opill.soft`);
  if (/clipper/.test(last(off, 'background') ?? '') || /clipper/.test(last(off, 'border') ?? '')) bad.push('a switched-off option looks switched on');
  const on = rules(css, `${S} .ob2-opill.soft.on`);
  if (!/clipper/.test(last(on, 'background') ?? '')) bad.push('a switched-on option is not solid navy');
  if (/clipper/.test(last(rules(css, `${S} .ob2 select`), 'border') ?? '')) bad.push('an empty drop-down has the same blue edge as a chosen option');
  return bad;
}

/** P40: what takes the quality colours away on the Departures place page. */
export function placeColourProblems(css: string): string[] {
  const bad: string[] = [];
  const verdict = rules(css, `${S} .dna-summary b`);
  if (/font-script/.test(verdict)) bad.push('the verdict is in script');
  if (/color:/.test(verdict)) bad.push('the verdict has one fixed colour instead of the quality colour');
  const fill = rules(css, `${S} .mi-fill`);
  const op = Number(last(fill, 'opacity'));
  if (!(op >= 0.3)) bad.push(`the interest bars are faded to ${op}`);
  if (/background-image/.test(fill)) bad.push('the interest bars are a neutral wash with the colour only in a thin line');
  // In daylight the trial's own score green is near-black (#1d4a37), so the verdict read as black and the bars as grey (seen on screen).
  // In daylight the trial's own score green was near-black (#1d4a37): the verdict read as black, the bars grey, the chosen month a black
  // bar (seen on screen, 15 Dec 2026, L1). Daylight now takes the normal look's score colours for the whole look.
  if (!/--good: #4caf7d;/.test(read('src/app/departures.css'))) bad.push("in daylight the look does not use the normal look's score colours");
  return bad;
}

/** P41: the Departures changes he wanted in the normal look too. */
export function cascadeProblems(f: { stamps: string; resultsCss: string; similar: string; shortlist: string; obCss: string }): string[] {
  const bad: string[] = [];
  if (!/useState\(\(\) => post \|\| !destinations\.some\(\(d\) => visited\[d\.id\]\)\)/.test(f.stamps)) bad.push('My Stamps does not open on every place when none are marked');
  if (/\.sim-detail-month\s*[,{][^}]*display:\s*none/.test(strip(f.resultsCss))) bad.push('the normal look hides "in <month>" on the Similar places detail line');
  if (!/been && \(\s*<span className="sim-been"[\s\S]{0,120}<StampBadge/.test(f.similar)) bad.push('a similar place you have been to shows no stamp');
  if (/places`/.test(f.shortlist) && /monthShort\(p\.month\)/.test(f.shortlist)) bad.push('the list still has its month-and-count line');
  if (/\.ob2-btn\[disabled\]\s*\{[^}]*opacity:\s*0\.4/.test(f.obCss)) bad.push('the disabled button is faded to 40% and hard to read');
  return bad;
}

/** P42: the Departures fixes from the review. */
export function departuresReviewProblems(f: { blurred: string; card: string; intro: string; base: string; screens: string }): string[] {
  const bad: string[] = [];
  if (!/className="card card-row dp-ticket bp-card"/.test(f.blurred)) bad.push('the blurred list during the quiz is not tickets');
  // Since 16 Dec 2026 the stamp box is the place's postage stamp (rounds 12-13); tapping it still marks the place visited.
  if (!/<button[\s\S]{0,60}className=\{`dp-pstamp-btn[\s\S]{0,500}onToggleVisited\(\)/.test(f.card)) bad.push('the stamp box on a ticket cannot be tapped');
  if (!f.intro.includes('gm-dp-steps') || !/We&apos;ll store it for the future/.test(f.intro.slice(f.intro.indexOf('gm-dp-steps')))) bad.push('the Departures intro does not keep both steps and that interests are stored');
  if (/uppercase/.test(rules(f.base, `${S} .dp-ticket__meta`))) bad.push('ticket regions are in capitals');
  if (/uppercase/.test(rules(f.screens, `${S} .detail-sheet-region`))) bad.push('the place page region is in capitals');
  for (const sel of ['.search-dropdown-region', '.sim-head-text small', '.dp-album__region']) {
    if (/uppercase/.test(rules(f.screens, `${S} ${sel}`))) bad.push(`regions in capitals at ${sel}`);
  }
  if (/uppercase/.test(last(rules(f.screens, `${S} .detail-section-title`), 'text-transform') ?? '')) bad.push('section headings inside a page are small capitals');
  const m = last(rules(f.screens, `${S} .cost-receipt`), 'margin') ?? '';
  if (!/^\d+px 0 /.test(m)) bad.push(`the receipt keeps side margins (${m})`);
  return bad;
}

const screens = read('src/app/departures-screens.css');
const base = read('src/app/departures.css');

describe('P39: chosen is yellow, on is blue, off is dim, fields are grey (review A3, A4, A5)', () => {
  it('his example: the old styles (off brighter than on, blue for everything) fail', () => {
    const old = `${S} .ob2-tile.on { border: 2px solid var(--dp-clipper); background: var(--dp-paper-200); }
      ${S} .ob2-opill.soft { background: var(--dp-clipper); color: var(--dp-ink); }
      ${S} .ob2 select { border: 1.5px solid var(--dp-clipper); }`;
    expect(choiceStateProblems(old)).toEqual(expect.arrayContaining(['a chosen answer card is not Hawaii Yellow', 'a switched-off option looks switched on', 'an empty drop-down has the same blue edge as a chosen option']));
  });
  it('the trial styles follow it', () => {
    expect(choiceStateProblems(screens)).toEqual([]);
  });
});

describe('P40: the place page keeps quality colours (review A2, A6)', () => {
  it('his example: red script verdict and thin neutral bars fail', () => {
    const old = `${S} .dna-summary b { font: 400 23px/28px var(--dp-font-script), cursive; color: var(--dp-maroon); } ${S} .mi-fill { opacity: 0.16; }`;
    expect(placeColourProblems(old)).toEqual(['the verdict is in script', 'the verdict has one fixed colour instead of the quality colour', 'the interest bars are faded to 0.16']);
  });
  it('the trial styles follow it', () => {
    expect(placeColourProblems(screens)).toEqual([]);
  });
});

describe('P41: Departures changes carried to the normal look (review B1, B2, B3, B6, B8)', () => {
  const now = {
    stamps: read('src/components/results/StampsSheet.tsx'),
    resultsCss: read('src/components/results/results.css'),
    similar: read('src/components/results/SimilarPlaces.tsx'),
    shortlist: read('src/components/onboarding-v2/screens/ShortlistScreen.tsx'),
    obCss: read('src/components/onboarding-v2/onboarding-v2.css'),
  };
  it('his example: the old normal look (empty stamps page, hidden month, no stamp, count line, faint button) fails', () => {
    const old = {
      stamps: 'const showAll = showAllPick ?? post;',
      resultsCss: '.sim-month,\n.sim-detail-month {\n  display: none;\n}',
      similar: '<button type="button" className="sim-head">',
      shortlist: '<span>{`${monthShort(p.month)} · ${limited.kept.length} places`}</span>',
      obCss: '.ob2-btn[disabled] { opacity: 0.4; cursor: default; }',
    };
    expect(cascadeProblems(old)).toHaveLength(5);
  });
  it('both looks have them now', () => {
    expect(cascadeProblems(now)).toEqual([]);
  });
});

describe('P42: the Departures fixes from the review (A7, A9, A10, A11, A12, A13)', () => {
  it('the trial follows them', () => {
    expect(
      departuresReviewProblems({
        blurred: read('src/components/onboarding-v2/live/BlurredPreview.tsx'),
        card: read('src/components/results/DestinationCard.tsx'),
        intro: read('src/components/onboarding-v2/screens/IntroScreen.tsx'),
        base,
        screens,
      }),
    ).toEqual([]);
  });
  it('his example: capital regions and a receipt with side margins fail', () => {
    const p = departuresReviewProblems({ blurred: '', card: '', intro: '', base: `${S} .dp-ticket__meta { text-transform: uppercase; }`, screens: `${S} .cost-receipt { margin: 18px 6px 22px; }` });
    expect(p).toContain('ticket regions are in capitals');
    expect(p).toContain('the receipt keeps side margins (18px 6px 22px)');
  });
});

/** P43: what keeps the score board from showing quality colour. */
export function flapColourProblems(f: { flaps: string; base: string }): string[] {
  const bad: string[] = [];
  if (!/dp-flaps--\$\{matchLabel\(value\)\.cls\}/.test(f.flaps)) bad.push('the board does not know the score quality');
  for (const cls of ['excellent', 'good', 'okay', 'poor', 'bad']) {
    if (!new RegExp(`\\.dp-flaps--${cls} \\.dp-flap \\{ color: #`).test(f.base)) bad.push(`no digit colour for ${cls}`);
  }
  return bad;
}

/** P44: bright paper at night. */
export function nightPaperProblems(screens: string): string[] {
  const dark = [...strip(screens).matchAll(/@media \(prefers-color-scheme: dark\)\s*\{([\s\S]*?)\n\}/g)].map((m) => m[1]).join('\n');
  const bad: string[] = [];
  if (!/\.cost-receipt\s*\{[^}]*background:\s*var\(--dp-paper-night\)/.test(dark)) bad.push('the receipt is bright cream at night');
  if (!/\.sim-card\s*\{[^}]*background:\s*#d6cfbe/.test(dark)) bad.push('the postcards are bright cream at night');
  return bad;
}

describe('P43: score digits tinted by quality (mockup A1, "yes, A")', () => {
  it('his example: the plain white board fails', () => {
    expect(flapColourProblems({ flaps: '<span className={`dp-flaps${size ? ` dp-flaps--${size}` : \'\'}`}>', base: '' })).toHaveLength(6);
  });
  it('the trial follows it', () => {
    expect(flapColourProblems({ flaps: read('src/components/results/DpFlaps.tsx'), base })).toEqual([]);
  });
});

describe('P44: dimmed cream paper at night (mockup A10)', () => {
  it('his example: cream paper with no night rule fails', () => {
    expect(nightPaperProblems(`${S} .cost-receipt { background: #f3eee2; }`)).toHaveLength(2);
  });
  it('the trial follows it', () => {
    expect(nightPaperProblems(screens)).toEqual([]);
  });
});

describe('P39: the map\'s "All" pill is a switch like the continents beside it, not a yellow choice', () => {
  // Seen on screen in light mode (15 Dec 2026): "All" turned yellow beside blue continents, because the trip editor's month rule caught it.
  it('the yellow rule for trip-editor months leaves the continent row alone', () => {
    expect(screens).not.toMatch(/html\[data-skin='departures'\] \.lq-tp\.sm\.on\s*\{/);
    expect(screens).toMatch(/\.lq-seg:not\(:has\(\.reg\)\) \.lq-tp\.sm\.on/);
  });
});

/** P45: percents on interest rows, or score text too faint in daylight. */
export function scoreTextProblems(f: { forYou: string; globals: string; results: string }): string[] {
  const bad: string[] = [];
  if (/\$\{r\.pct\}%/.test(f.forYou) || /\{r\.pct\}%/.test(f.forYou)) bad.push('interest rows show a percent');
  if (!/const num = \(p: number\) => \(p \/ 10\)\.toFixed\(1\)/.test(f.forYou)) bad.push('interest rows are not a score out of 10');
  if (!/--good-ink: #2e7d52/.test(f.globals)) bad.push('no darker daylight shade for score text');
  if (!/\.score-excellent \{\n  color: var\(--good-ink/.test(f.results)) bad.push('the verdict and card scores do not use the text shade');
  return bad;
}

/** P46: the 10.0 board, daylight colours, outlines. */
export function lightModeProblems(f: { base: string; screens: string }): string[] {
  const bad: string[] = [];
  const four = [...strip(f.base).matchAll(/:has\(> :nth-child\(4\)\) \.dp-flap(?::not\(\.dp-flap--dot\))?\s*\{([^}]*)\}/g)].map((m) => m[1]).join(';');
  const dot = [...strip(f.base).matchAll(/:has\(> :nth-child\(4\)\) \.dp-flap--dot\s*\{([^}]*)\}/g)].map((m) => m[1]).join(';');
  const tile = Number(four.match(/width:\s*(\d+)px/)?.[1] ?? 99);
  const dotW = Number(dot.match(/width:\s*(\d+)px/)?.[1] ?? 10);
  const total = 3 * tile + dotW + 3 * 2;
  if (total > 74) bad.push(`a 10.0 board is ${total} px wide, too wide for the 76 px stub`);
  if (!/--good: #4caf7d;/.test(f.base)) bad.push("daylight does not use the normal look's score colours");
  if (!/prefers-color-scheme: light\)\s*\{\s*html\[data-skin='departures'\] \.ob2-tile:not\(\.on\)[\s\S]{0,300}border-color: var\(--dp-rule\)/.test(f.screens)) bad.push('unchosen tiles keep the dark outline in daylight');
  return bad;
}

/** P47: nothing final on the blurred list; receipt emoji spacing. */
export function blurredAndReceiptProblems(f: { blurred: string; screens: string }): string[] {
  const bad: string[] = [];
  if (/DpFlaps/.test(f.blurred)) bad.push('the blurred tickets show score boards');
  if (/dp-ticket__rank/.test(f.blurred)) bad.push('the blurred tickets show rank receipts');
  if (!/\.cost-receipt \.price-icon\s*\{[^}]*width:\s*20px/.test(strip(f.screens))) bad.push('receipt emojis run into their items');
  return bad;
}

describe('P45: interest scores out of 10, readable score text (L6)', () => {
  it('his example: "92%" in #4caf7d fails', () => {
    expect(scoreTextProblems({ forYou: "{r.na ? 'Not here' : `${r.pct}%`}", globals: '', results: '.score-excellent {\n  color: var(--good);\n}' })).toHaveLength(4);
  });
  it('both looks follow it', () => {
    expect(scoreTextProblems({ forYou: read('src/components/results/ForYouTab.tsx'), globals: read('src/app/globals.css'), results: read('src/components/results/results.css') })).toEqual([]);
  });
});

describe('P46: 10.0 fits, daylight colours, light outlines (L1, L2)', () => {
  it('his example: the 21 px tiles with a 10 px dot (79 px) fail', () => {
    const old = `${S} .dp-flaps:has(> :nth-child(4)) .dp-flap:not(.dp-flap--dot) { width: 21px; }`;
    expect(lightModeProblems({ base: old, screens: '' })[0]).toBe('a 10.0 board is 79 px wide, too wide for the 76 px stub');
  });
  it('the trial follows it', () => {
    expect(lightModeProblems({ base, screens })).toEqual([]);
  });
});

describe('P47: blurred list has no scores or ranks; receipt emoji spacing (L3, L5)', () => {
  it('his example: the blurred ticket with a board and a receipt fails', () => {
    expect(blurredAndReceiptProblems({ blurred: '<span className="dp-ticket__rank"/><DpFlaps value={1} />', screens: '' })).toHaveLength(3);
  });
  it('the trial follows it', () => {
    expect(blurredAndReceiptProblems({ blurred: read('src/components/onboarding-v2/live/BlurredPreview.tsx'), screens })).toEqual([]);
  });
});

/** P48: one job per typeface, sizes from one scale. Reads every rule in the given stylesheet text that names a Departures font. */
export function fontRoleProblems(css: string): string[] {
  const bad: string[] = [];
  // The ticket's printed rank and score are sized by eye to mirror each other (owner, 16 Dec 2026, rounds 9-11: "nudge the score/rank
  // down a hair and bigger by a hair"), so they sit outside the scale like the board's tiles.
  const graphic = /dp-flap|dp-ft-tile|dp-pstamp|dp-entry|dp-ef--|sim-month|dp-ticket__label|dp-ticket__num|dp-ticket__score/;
  const scale = new Set(['11', '13', '15', '17', '20', '26']);
  const display = /name|h2|gname|lq-lh b|ob2-btn|gm-next b|gm-label|gm-dp-foot b|ob2-vt b|continent-header|sim-head-text b|stamps-collection-title/; // stamps-collection-title: the album's title (P133)
  const read = /region|input|select|opill|tab-btn|badge|sim-label|sim-tag|mi-info|sim-detail|month-chip|dna-summary-month|stamps-map-sel|lq-tp/;
  const caps = /dp-dnaboard|name|h2|gname|lq-lh b|ob2-btn|gm-next b|gm-dp-foot|gm-dp-dna|ob2-vt b|continent-header|sim-head-text b|ob2-chap|price-list::before|cost-season|placeholder|dp-pstamp|dq-t small/; // dq-t small: the interest's name on the quiz box's slate board sign (P108)
  for (const m of strip(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].replace(/html\[data-skin='departures'\]/g, '').replace(/\s+/g, ' ').trim();
    const body = m[2];
    const font = body.match(/var\(--dp-font-(\w+)\)/)?.[1];
    if (!font || graphic.test(sel)) continue;
    if (font === 'mono' && read.test(sel) && !/rank|cost-receipt/.test(sel)) bad.push(`${sel}: typewriter on text you read`);
    if (font === 'display' && !display.test(sel)) bad.push(`${sel}: poster capitals on something that is not a title`);
    const size = body.match(/font:\s*\d*\s*([\d.]+)px/)?.[1];
    if (size && !scale.has(size) && !(size === '16' && /input/.test(sel))) bad.push(`${sel}: ${size} px is off the scale`);
    if (/text-transform:\s*uppercase/.test(body) && font !== 'display' && !caps.test(sel)) bad.push(`${sel}: spaced capitals outside a title, the board or the receipt`);
  }
  return bad;
}

describe('P48: one job per typeface, one size scale (L4)', () => {
  it('his example: the typewriter region and the poster-capital tabs fail', () => {
    const old = `${S} .detail-sheet-region { font: 400 12.5px/18px var(--dp-font-mono), monospace; }
${S} .detail-tab-btn { font: 500 15px/20px var(--dp-font-display), sans-serif; text-transform: uppercase; }`;
    expect(fontRoleProblems(old)).toEqual([
      '.detail-sheet-region: typewriter on text you read',
      '.detail-sheet-region: 12.5 px is off the scale',
      '.detail-tab-btn: poster capitals on something that is not a title',
    ]);
  });
  it('the trial follows it', () => {
    expect(fontRoleProblems(base + screens)).toEqual([]);
  });
});
