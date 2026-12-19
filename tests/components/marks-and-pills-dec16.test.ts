import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

/**
 * P60-P62 (owner, 16 Dec 2026): "the new way we do saves and been to stamps was not propagated everywhere it needs to be in the app";
 * "I want the emoji filter pills to be truly round ... as small as possible without shrinking the emojis too much ... the selected pill
 * could look better"; "The search bar says 'search destinations' ... Call it places".
 */
const read = (p: string) => readFileSync(p, 'utf8');

/** Every place that marks saves or stamps in the Departures look must use the ticket's way: tap the postage stamp, tap the bookmark. */
export function marksProblems(detail: string, card: string): string[] {
  const out: string[] = [];
  for (const [name, src] of [['the ticket', card], ['the place page', detail]] as const) {
    if (!/className=\{`dp-pstamp-btn/.test(src)) out.push(`${name} has no tappable postage stamp`);
    if (!/className="dp-save"/.test(src)) out.push(`${name} has no one-tap bookmark`);
  }
  if (!/actionOpen && !departures/.test(detail)) out.push('the place page still opens the Visited / Save pop-up in the Departures look');
  if (!/onClick=\{onToggleFavorited\}/.test(detail)) out.push('the place page bookmark does not save at once');
  return out;
}

/** The unpicked filter pill is a true circle with the emoji at 17px or more. Size: 30px from 16 Dec, 32px and shared with the place card
 *  since P88 (17 Dec 2026). Either selector form is read: the list's own, or the one shared with the place card. */
export function pillProblems(css: string): string[] {
  const out: string[] = [];
  const shared = ':is(.lq-chipstick, .lq-how-stage, .interest-chip-row)';
  const pre = css.includes(`${shared} .ichip {`) ? shared : ':is(.lq-chipstick, .lq-how-stage)';
  const i = css.indexOf(`${pre} .ichip {`);
  if (i < 0) return ['the filter pills have no Departures size'];
  const block = css.slice(i, css.indexOf('}', i)) + (css.includes(`${pre} .ichip:not(.active) {`) ? css.slice(css.indexOf(`${pre} .ichip:not(.active) {`), css.indexOf('}', css.indexOf(`${pre} .ichip:not(.active) {`))) : '');
  const w = Number(block.match(/(?:^|[^-])width: (\d+)px/)?.[1]);
  const h = Number(block.match(/(?:^|[^-])height: (\d+)px/)?.[1]);
  if (!(w === h)) out.push('the unpicked pill is not a circle (width and height differ)');
  if (w > 36) out.push(`the pill is ${w}px, larger than 36px (P99 raised it from 32px)`);
  if (!/padding: 0;/.test(block)) out.push('padding stretches the circle');
  const em = css.slice(css.indexOf(`${pre} .ichip-emoji {`));
  const size = Number(em.match(/font-size: (\d+)px/)?.[1]);
  if (!(size >= 17)) out.push('the emoji shrank below 17px');
  // Owner, 17 Dec 2026: "The new round emoji pills with the borders look bad. Go back to how they were before, except make them round."
  if (/\.ichip\.active \.ichip-emoji \{[^}]*(background|box-shadow)/.test(css)) out.push('the picked pill puts a ringed disc behind its emoji');
  const act = css.slice(css.indexOf(`${pre} .ichip.active {`));
  if (/^[^}]*(box-shadow: 0 \d|background: var\(--dp-mustard\);)/.test(act)) out.push('the picked pill has the 16 Dec lift or full yellow');
  return out;
}

export function searchWordProblems(box: string): string[] {
  return /destinations/i.test(box.replace(/searchDestinations|destinations[,:)\s]|ScoredDestination/g, '')) ? ['the search box still says "destinations"'] : [];
}

describe('P60 saves and stamps work the same everywhere', () => {
  it('ticket and place page both use the stamp and bookmark', () => {
    expect(marksProblems(read('src/components/results/DestinationDetailSheet.tsx'), read('src/components/results/DestinationCard.tsx'))).toEqual([]);
  });
  it('catches his example: the place page with the old pop-up', () => {
    const old = '<button className="card-bookmark-btn" onClick={() => setActionOpen(true)} />{actionOpen && (';
    expect(marksProblems(old, read('src/components/results/DestinationCard.tsx')).length).toBeGreaterThan(0);
  });
});

describe('P61 round filter pills', () => {
  const css = read('src/app/departures-screens.css');
  it('passes now', () => expect(pillProblems(css)).toEqual([]));
  it('catches his 17 Dec example: a ringed paper disc and a lifted full-yellow pill', () => {
    const bad = ':is(.lq-chipstick, .lq-how-stage) .ichip { width: 30px; height: 30px; padding: 0; } :is(.lq-chipstick, .lq-how-stage) .ichip-emoji { font-size: 17px; } :is(.lq-chipstick, .lq-how-stage) .ichip.active { background: var(--dp-mustard); box-shadow: 0 4px 10px; } :is(.lq-chipstick, .lq-how-stage) .ichip.active .ichip-emoji { background: #fffdf8; box-shadow: inset 0 0 0 1px; }';
    expect(pillProblems(bad)).toEqual(['the picked pill puts a ringed disc behind its emoji', 'the picked pill has the 16 Dec lift or full yellow']);
  });
  it('catches his example: the old 34px-tall pill with side padding', () => {
    expect(pillProblems(':is(.lq-chipstick, .lq-how-stage) .ichip { height: 34px; min-width: 34px; padding: 0 9px; }').length).toBeGreaterThan(0);
  });
});

describe('P62 search says places', () => {
  it('passes now', () => expect(searchWordProblems(read('src/components/results/SearchBox.tsx'))).toEqual([]));
  it('catches his example', () => expect(searchWordProblems('placeholder="Search destinations…"')).toEqual(['the search box still says "destinations"']));
});
