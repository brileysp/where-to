import { readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';

// Standard P09 (owner, 30 Nov 2026): "Redo the spa artifact with triple height for the edits/comment boxes. For every authoring artifact going forward,
// do this. Otherwise I have to manually expand every one and it's a pain." Every review-page builder's note box starts at least three times the old height:
// 6 rows where it was 2, 3 where it was 1, 162px where it was 54px.
const ROOT = join(__dirname, '..', '..');
const BUILDERS = [
  'scripts/data/review-page-template.html',
  'scripts/data/review-page-compare-template.html',
  'scripts/data/rank-page-template.html',
  'scripts/data/screens-review-template.html',
  'scripts/data/build-scenic-facts-page-nov21.py',
  'scripts/cost-seasonality/page_widgets.py',
  'scripts/data/build_sweep_page.py',
  'scripts/data/wine_page.py',
  'scripts/data/wine_rank.py',
  '.claude/skills/review-artifact/assets/decision-cards.js',
];
const MIN_ROWS = 3;
const MIN_PX = 162;

export function shortNoteBoxes(html: string): string[] {
  const bad: string[] = [];
  for (const m of html.matchAll(/<textarea\b[^>]*>/g)) {
    const rows = /rows="(\d+)"/.exec(m[0]);
    if (rows && Number(rows[1]) < MIN_ROWS) bad.push(m[0].slice(0, 80));
  }
  // Boxes made in script, as the review-artifact skill's decision cards do: el("textarea",{rows:"1"}).
  for (const m of html.matchAll(/["']textarea["'][^;\n]*?rows\s*:\s*["'](\d+)["']/g)) if (Number(m[1]) < MIN_ROWS) bad.push(m[0].slice(0, 80));
  for (const m of html.matchAll(/\.note\{[^}]*min-height:(\d+)px/g)) if (Number(m[1]) < MIN_PX) bad.push(m[0].slice(0, 80));
  return bad;
}

describe('note boxes on review pages are tall enough to write in (P09)', () => {
  it('flags the old two-line box (the owner\'s example)', () => {
    expect(shortNoteBoxes('<textarea data-n="x" rows="2" placeholder="Your note on this one"></textarea>')).toHaveLength(1);
    expect(shortNoteBoxes('.note{width:100%;margin-top:10px;min-height:54px;}')).toHaveLength(1);
    expect(shortNoteBoxes('<textarea data-n="x" rows="6"></textarea>')).toHaveLength(0);
    expect(shortNoteBoxes('el("textarea",{placeholder:"Note (optional)",rows:"1"})')).toHaveLength(1);
  });
  for (const f of BUILDERS) {
    it(`${f} has no short note box`, () => {
      expect(shortNoteBoxes(readFileSync(join(ROOT, f), 'utf8'))).toEqual([]);
    });
  }
});
