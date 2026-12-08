import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Owner, 7 Dec 2026: "Why would you be measuring from a Center point instead of a boundary?" and "make sure the new boundaries are
// correctly reflected everywhere and there are no places the old boundaries can creep in accidentally". The 60 km region circle and the
// per-place extra bases (Bavaria's reached into Austria) must not come back in any research code. The only file allowed to draw the old
// circles is the remeasure helper, which needs them to compare old and new.
const ALLOWED = new Set(['scripts/region-remeasure/area.py']);
const ROOTS = ['.claude/skills', 'scripts'];
const CIRCLE = /['"]?region['"]?\s*:\s*60\b|['"]?coastal_area['"]?\s*:\s*60\b|'bavaria-munich'\s*:\s*\[\(48\.14/;

function files(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (name === 'node_modules' || name.startsWith('.git')) continue;
    if (statSync(p).isDirectory()) out.push(...files(p));
    else if (/\.(py|ts|js|md)$/.test(name)) out.push(p);
  }
  return out;
}

describe('No research code measures a place with a circle round its centre', () => {
  it('has no 60 km region or coast radius outside the remeasure helper', () => {
    const bad = ROOTS.flatMap(files).filter((f) => !ALLOWED.has(f) && CIRCLE.test(readFileSync(f, 'utf8')));
    expect(bad).toEqual([]);
  });
  it('the research helper reads the outlines and refuses a place without one', () => {
    const geo = readFileSync('.claude/skills/research-a-column/scripts/geo.py', 'utf8');
    expect(geo).toContain('region-outlines.json');
    expect(geo).toContain('park-outlines.json');
    expect(geo).toMatch(/raise ValueError/);
  });
  it('the list of outlined places used by the facts check matches the outlines file', () => {
    const outlines = Object.keys(JSON.parse(readFileSync('scripts/data/region-outlines.json', 'utf8'))).sort();
    const list = JSON.parse(readFileSync('src/lib/places/outlined-places.json', 'utf8'));
    expect(list).toEqual(outlines);
  });
});
