import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';

const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
import { describe, expect, it } from 'vitest';

/**
 * Owner, 2 Dec 2026: "clicking a cell still forces a new text wrap, I guess because it makes the text bold and thus takes up more space. i dont
 * want it to do that anywhere." A selected state may look heavier (use -webkit-text-stroke) but must never change font-weight, which widens the
 * text and can push it onto a new line. Admin screens are left out.
 */
const SELECTED = /\.on\b|\.active\b|\.sel\b|selected|aria-pressed|aria-checked|:checked|\.picked|\.chosen/;

describe('selecting something never changes its font weight', () => {
  it('no selected-state rule in a traveler-facing stylesheet sets font-weight', () => {
    const files = walk('src').filter((f) => f.endsWith('.css')).filter((f) => !f.includes('/admin/'));
    const bad: string[] = [];
    for (const f of files) {
      const css = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        if (SELECTED.test(m[1]) && /font-weight/.test(m[2])) bad.push(`${f}: ${m[1].trim().slice(0, 80)}`);
      }
    }
    expect(bad).toEqual([]);
  });
});
