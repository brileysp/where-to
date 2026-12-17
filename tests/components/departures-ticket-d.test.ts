import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { handStampStyle } from '@/components/results/DestinationCard';

const read = (f: string) => readFileSync(f, 'utf8');
const S = "html[data-skin='departures']";
const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');
/** The body of every rule whose selector list includes exactly this selector. */
function rule(css: string, sel: string): string {
  const out: string[] = [];
  for (const m of strip(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (m[1].split(',').map((x) => x.replace(/\s+/g, ' ').trim()).includes(sel)) out.push(m[2]);
  }
  return out.join(';');
}
const px = (body: string, prop: string) => body.match(new RegExp(`(?:^|;|\\s)${prop}:\\s*(-?[\\d.]+)px`))?.[1];

/** P50: the Departures ticket, option D as laid out in mockup rounds 7-13 (owner, 15-16 Dec 2026). */
export function ticketDProblems(f: { card: string; css: string }, ids: string[] = []): string[] {
  const bad: string[] = [];
  const dp = f.card.slice(f.card.indexOf("skin === 'departures'"), f.card.indexOf('return (\n    <article', f.card.indexOf("skin === 'departures'")));
  if (/DpFlaps|staple/i.test(dp)) bad.push('the ticket still has flap tiles or a stapled receipt');
  if (!/dp-ticket__rank[\s\S]{0,200}>No\.<[\s\S]{0,120}dp-ticket__num/.test(dp)) bad.push('the rank is not printed with "No." above the number');
  if (!/>Score<[\s\S]{0,120}dp-ticket__score/.test(dp)) bad.push('the score is not printed under a SCORE label');
  const rank = rule(f.css, `${S} .dp-ticket__rank`), score = rule(f.css, `${S} .dp-ticket__stub .dp-score`);
  if (!px(rank, 'top') || px(rank, 'top') !== px(score, 'top')) bad.push('"No." and "SCORE" are not at the same height');
  const size = (sel: string) => rule(f.css, `${S} ${sel}`).match(/font:\s*\d+\s+([\d.]+)px/)?.[1];
  if (!size('.dp-ticket__num') || size('.dp-ticket__num') !== size('.dp-ticket__score')) bad.push('the rank and score are not the same size');
  const text = rule(f.css, `${S} .dp-ticket__text`);
  if (!/top:\s*50%/.test(text) || !/translateY\(-50%\)/.test(text)) bad.push('the place name is not on the ticket\'s middle line');
  if (!/position:\s*absolute/.test(rule(f.css, `${S} .dp-ticket__meta`))) bad.push('the region is part of the centred block, so the name is pushed above the middle');
  if (px(rank, 'left') !== px(text, 'left')) bad.push('rank and name do not share one left edge');
  if (!/--dp-paper-200:\s*#3b3b3c/.test(rule(f.css, `${S} .dp-ticket`))) bad.push('night tickets are not gray');
  if (!/dp-ticket__stampwrap[\s\S]{0,80}handStampStyle\(dest\.id\)/.test(dp) || !/dp-pstamp-cancel/.test(dp)) bad.push('the ticket has no hand-placed postage stamp and postmark');
  const save = rule(f.css, `${S} .dp-ticket__stub .dp-save`);
  if (px(save, 'right') !== '5' || px(save, 'bottom') !== '9') bad.push('the bookmark is not at the middle of the stub\'s bottom-right quarter');
  // Hand placement: fixed per place, varied across places, left-right within 5.5 px.
  if (ids.length) {
    const st = ids.map((id) => handStampStyle(id) as Record<string, string>);
    const n = (v: string) => parseFloat(v);
    const xs = st.map((x) => n(x['--dp-st-x']));
    if (Math.max(...xs) - Math.min(...xs) > 5.5 + 1e-9) bad.push('stamps wander more than 5.5 px left to right');
    for (const k of ['--dp-st-x', '--dp-st-y', '--dp-pm-r', '--dp-pm-ink', '--dp-pm-x', '--dp-pm-y', '--dp-pm-s', '--dp-pm-sx']) {
      if (new Set(st.map((x) => x[k])).size < Math.min(3, ids.length)) bad.push(`every stamp has the same ${k}`);
    }
    if (ids.length >= 12 && !st.some((x) => n(x['--dp-st-r']) === 0)) bad.push('no stamp is stuck on straight');
    if (JSON.stringify(handStampStyle(ids[0])) !== JSON.stringify(handStampStyle(ids[0]))) bad.push('a stamp moves between views');
  }
  return bad;
}

/** P54 (owner, 16 Dec 2026): "stamps do not get blurry. They get smudged ... extra thick edges on one side vs the other ... the orientation
 *  and placement for the sent stamps should all be slightly different". */
export function postmarkProblems(css: string, style: (id: string) => Record<string, string>, ids: string[]): string[] {
  const bad: string[] = [];
  const cancel = css.slice(css.indexOf(".dp-pstamp-cancel {"), css.indexOf('}', css.indexOf(".dp-pstamp-cancel {")));
  if (/blur\(/.test(cancel) || ids.some((id) => '--dp-pm-blur' in style(id))) bad.push('postmarks are blurred');
  if (!/drop-shadow\(var\(--dp-pm-sx/.test(cancel)) bad.push('postmarks have no one-sided smudge');
  const st = ids.map(style);
  const spread = (k: string) => { const v = st.map((x) => parseFloat(x[k])); return Math.max(...v) - Math.min(...v); };
  if (spread('--dp-pm-r') < 30) bad.push('postmark angles vary by less than 30 degrees');
  if (spread('--dp-pm-x') < 8 || spread('--dp-pm-y') < 8) bad.push('postmarks land in nearly the same spot');
  if (new Set(st.map((x) => `${x['--dp-pm-r']}|${x['--dp-pm-x']}|${x['--dp-pm-y']}`)).size < ids.length * 0.95) bad.push('many postmarks land identically');
  return bad;
}

/** P55: a moved place's rank never flashes red (it read as a warning). */
export function rankFlashProblems(css: string): string[] {
  const r = css.slice(css.indexOf(".dp-ticket.rank-flash .dp-ticket__num {"), css.indexOf('}', css.indexOf(".dp-ticket.rank-flash .dp-ticket__num {")));
  return /livery|#[ce][0-9a-f]{2}[0-9a-f]{0,3}\b|red/i.test(r) ? ['the rank flashes red when a place moves'] : [];
}

const ids = Array.from({ length: 200 }, (_, i) => `p${String(i + 1).padStart(4, '0')}`);
const css = read('src/app/departures.css');

/** P50: the list's helper tips on Departures tickets point at the stamp and the bookmark (the ticket has no Visited/Save pop-up). */
export function ticketTipProblems(shortlist: string): string[] {
  const bad: string[] = [];
  const dp = shortlist.slice(shortlist.indexOf('const DP_LIST_TIPS'), shortlist.indexOf('];', shortlist.indexOf('const DP_LIST_TIPS')));
  if (!dp) return ['no Departures list tips'];
  if (/card-bookmark-btn/.test(dp)) bad.push('a Departures tip points at the classic bookmark button, which tickets do not have');
  if (!/dp-pstamp-btn/.test(dp)) bad.push('no tip for the stamp');
  if (!/dp-save/.test(dp)) bad.push('no tip for the bookmark');
  if (!/departures \? DP_LIST_TIPS : LIST_TIPS/.test(shortlist)) bad.push('the Departures list does not use its own tips');
  return bad;
}

describe('P50: the Departures list tips', () => {
  it('his example fails: the old tip aimed at the classic bookmark, so it never showed on a ticket', () => {
    const old = `const DP_LIST_TIPS = [{ selector: '.card-bookmark-btn', text: 'Save a place, or mark where you’ve been' }];`;
    expect(ticketTipProblems(old)).toContain('a Departures tip points at the classic bookmark button, which tickets do not have');
  });
  it('the trial follows it', () => {
    expect(ticketTipProblems(read('src/components/onboarding-v2/screens/ShortlistScreen.tsx'))).toEqual([]);
  });
});

describe('P50: the Departures ticket prints rank and score, centres the name, hand-places the stamps', () => {
  it('his examples fail: the stapled receipt with flap tiles, and stamps all in one spot', () => {
    const old = `if (skin === 'departures') { <span className="dp-ticket__rank" style={stapleStyle(dest.id)}><DpFlaps value={score} /> }\n  return (\n    <article`;
    expect(ticketDProblems({ card: old, css: '' })).toContain('the ticket still has flap tiles or a stapled receipt');
    const sameSpot = `${S} .dp-ticket__stampwrap { left: -4px; bottom: 4px; }`;
    expect(ticketDProblems({ card: old, css: sameSpot })).toContain('the ticket has no hand-placed postage stamp and postmark');
  });
  it('round 12 wandered too far left to right (11 px); round 13 halved it', () => {
    const xs = [-7, 1, -10, -2];
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(5.5);
  });
  it('the trial follows it', () => {
    expect(ticketDProblems({ card: read('src/components/results/DestinationCard.tsx'), css }, ids)).toEqual([]);
  });
});

describe('P54/P55: smudged postmarks, calm rank flash', () => {
  it('his examples fail: a blurred postmark, a red rank flash', () => {
    expect(postmarkProblems('.dp-pstamp-cancel { filter: blur(0.4px); }', () => ({ '--dp-pm-blur': '0.4px', '--dp-pm-r': '-10deg', '--dp-pm-x': '-8px', '--dp-pm-y': '3px' }), ['a', 'b'])).toContain('postmarks are blurred');
    expect(rankFlashProblems(".dp-ticket.rank-flash .dp-ticket__num {\n  color: var(--dp-livery);\n}")).not.toEqual([]);
  });
  it('the app passes', () => {
    expect(postmarkProblems(css, (id) => handStampStyle(id) as Record<string, string>, ids)).toEqual([]);
    expect(rankFlashProblems(css)).toEqual([]);
  });
});

/**
 * P18 (extended 16 Dec 2026, owner: "The list should start with #1 below the quiz box, so you never get this weird effect"): the blurred
 * preview before the unlock draws tickets outside the results list. The ticket height was set only on the list, so those tickets had no
 * height and their stamps floated up over "Your places" and the quiz box. The height must be set for the whole Departures page.
 */
export function previewTicketHeightProblems(css: string): string[] {
  const out: string[] = [];
  if (!/html\[data-skin='departures'\] \{[^}]*--dp-ticket-h:\s*\d+px/.test(css)) out.push('the ticket height is not set for the whole Departures page');
  if (/\.results-list \{[^}]*--dp-ticket-h/.test(css)) out.push('the ticket height is still set only on the results list');
  return out;
}

describe('P18: blurred preview tickets keep the ticket height', () => {
  it("catches the owner's case: the height set only on the results list", () => {
    expect(previewTicketHeightProblems("html[data-skin='departures'] .results-list {\n  gap: 16px;\n  --dp-ticket-h: 120px;\n}")).toHaveLength(2);
  });
  it('the Departures styles set it for the whole page', () => {
    expect(previewTicketHeightProblems(readFileSync('src/app/departures.css', 'utf8'))).toEqual([]);
  });
});
