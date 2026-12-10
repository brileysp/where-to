import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Standard H12 (was H11 until 10 Dec 2026): never tell the owner she decided something unless her recorded answer says so, and cite it.
// Her example (8 Dec 2026): the boundary audit page said Saint-Tropez stays out of the French Riviera "as you decided";
// she wrote "i dont think i ever decided to keep san tropez out of french riviera. why would i do that?"
const BUILDER = '.claude/skills/review-artifact/scripts/build_review_page.py';

function build(text: string): { ok: boolean; out: string } {
  const dir = mkdtempSync(join(tmpdir(), 'review-page-'));
  const spec = join(dir, 'spec.json');
  writeFileSync(spec, JSON.stringify({ title: 'Test Page', lead: 'x', sections: [{ id: 's', name: 'S', blocks: [{ type: 'text', text }] }] }));
  try {
    const out = execFileSync('python3', [BUILDER, spec, join(dir, 'page.html')], { encoding: 'utf8', stdio: 'pipe' });
    return { ok: true, out };
  } catch (e) {
    return { ok: false, out: String((e as { stderr?: string }).stderr ?? e) };
  }
}

describe('review pages never claim an owner decision without citing her answer', () => {
  it("fails on the owner's example", () => {
    const r = build('Saint-Tropez stays out of the French Riviera, as you decided.');
    expect(r.ok).toBe(false);
    expect(r.out).toMatch(/H12/);
  });
  it('fails on other wordings', () => {
    for (const s of ['You chose to keep Santa Cruz out.', 'Kept out (you agreed).', 'Per your decision, no Isère.']) expect(build(s).ok, s).toBe(false);
  });
  it('passes when the answer is cited', () => {
    expect(build('Santa Cruz stays out, as you decided (answer aud-mont).').ok).toBe(true);
  });
  it('passes plain text', () => {
    expect(build('Tell me if you want Saint-Tropez in.').ok).toBe(true);
  });
});
