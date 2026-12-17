import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'fs';
import { basename, join } from 'path';

/**
 * P56 (owner, 16 Dec 2026: "check out this page, what is that in the top left? And why can I drag the text off the screen?"): the Hide visited
 * switch was given the class name the trip picker in the trip sheet already used (lq-switch), so the picker was drawn as a tiny toggle with
 * its trip names crammed inside, and the sheet could be dragged sideways. One class name, one kind of thing: a class may not be put on two
 * different kinds of element (tag plus role) across the onboarding screens, except the older overlaps listed here, which style the same way.
 */
const KNOWN = new Set(['t', 'ob2-fine', 'gm-meter', 'ob2-hopt', 'ob2-sub', 'em', 'lq-hint', 'dhd']);

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? tsxFiles(p) : p.endsWith('.tsx') ? [p] : [];
  });
}

/** Every class name used on more than one kind of element (tag plus role), with where. Exported for the standards doc. */
export function classClashes(files: { name: string; src: string }[]): Record<string, string[]> {
  const use = new Map<string, Set<string>>();
  for (const f of files) {
    for (const m of f.src.matchAll(/<(\w+)([^>]*?)className="([^"{]+)"([^>]*)>/g)) {
      const role = (m[2] + m[4]).match(/role="(\w+)"/)?.[1];
      const kind = `${m[1]}${role ? `[${role}]` : ''}`;
      for (const c of m[3].split(/\s+/).filter(Boolean)) (use.get(c) ?? use.set(c, new Set()).get(c)!).add(`${kind} in ${f.name}`);
    }
  }
  const out: Record<string, string[]> = {};
  for (const [c, where] of use) {
    const kinds = new Set([...where].map((w) => w.split(' in ')[0]));
    if (kinds.size > 1 && !KNOWN.has(c)) out[c] = [...where];
  }
  return out;
}

describe('P56: one class name, one kind of thing', () => {
  it("catches the owner's case: the Hide visited switch and the trip picker both called lq-switch", () => {
    const clash = classClashes([
      { name: 'TripSheet.tsx', src: '<div className="lq-switch" role="group" aria-label="Your trips">' },
      { name: 'ShortlistScreen.tsx', src: '<button type="button" role="switch" className="lq-switch" aria-checked={x}>' },
    ]);
    expect(Object.keys(clash)).toEqual(['lq-switch']);
  });
  it('the onboarding screens have no new clash', () => {
    const files = tsxFiles('src/components/onboarding-v2').map((p) => ({ name: basename(p), src: readFileSync(p, 'utf8') }));
    expect(classClashes(files)).toEqual({});
  });
  it('the trip sheet scrolls up and down only', () => {
    const css = readFileSync('src/components/onboarding-v2/onboarding-v2.css', 'utf8');
    expect(css).toMatch(/\.ob2-sheet \{[^}]*overflow-x: hidden/);
  });
});
