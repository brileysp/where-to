import { readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';

// Standard P10 (owner, 1 Dec 2026): "fix the spa batch review artifact so that the month bars line up with the numbers. save this as a rule in the
// template for all future review artifacts." Each month's number sits in the same column as its bar, centred under it.
const ROOT = join(__dirname, '..', '..');
const TEMPLATES = ['scripts/data/review-page-compare-template.html'];
const MI = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

/** Runs a template's bars() on twelve values and returns the months whose number is missing or not centred on its bar. */
export function misalignedMonthValues(barsSource: string): number[] {
  const bars = new Function('MI', `${barsSource}; return bars;`)(MI) as (v: number[], ref: number[] | null, cls: string) => string;
  const svg = bars(Array(12).fill(1.7), null, 'green');
  const rects = [...svg.matchAll(/<rect x="([\d.]+)"[^>]*width="([\d.]+)"/g)].map((m) => Number(m[1]) + Number(m[2]) / 2);
  const values = [...svg.matchAll(/<text[^>]*x="([\d.]+)"[^>]*>(\d+\.\d)<\/text>/g)].map((m) => Number(m[1]));
  return rects.map((cx, i) => i).filter((i) => values[i] === undefined || Math.abs(values[i] - rects[i]) > 0.5);
}
const barsOf = (html: string) => html.slice(html.indexOf('function bars('), html.indexOf('\n', html.indexOf('function bars(')));

describe('month bars line up with their numbers (P10)', () => {
  it('flags the old chart, whose numbers were a separate line of text (the owner\'s example)', () => {
    const old = "function bars(v,ref,cls){const W=10,G=2.5,H=44,n=v.length; return `<svg>${v.map((x,i)=>{const h=Math.max(1,x/10*H); return `<rect x=\"${i*(W+G)}\" y=\"${H-h}\" width=\"${W}\" height=\"${h}\"></rect><text x=\"${i*(W+G)+W/2}\" y=\"${H+10}\">${MI[i]}</text>`;}).join('')}</svg>`;}";
    expect(misalignedMonthValues(old)).toHaveLength(12);
  });
  for (const f of TEMPLATES) {
    it(`${f} puts every month's number under its bar`, () => {
      expect(misalignedMonthValues(barsOf(readFileSync(join(ROOT, f), 'utf8')))).toEqual([]);
    });
  }
});
