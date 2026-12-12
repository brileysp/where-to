import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { riseFromCard, RISE_MS } from '@/components/results/riseFromCard';

// Owner, 12 Dec 2026: going to a similar place, the tapped card rises into the new place and the old sheet visibly drops away,
// so one sheet replaces the other (not a deck of sheets piling up, and no sideways slide any more).

type Anim = { keyframes: Keyframe[]; opts: KeyframeAnimationOptions; onfinish: (() => void) | null };
function fakeEl(rect?: { left: number; top: number; width: number; height: number }) {
  const anims: Anim[] = [];
  const children: unknown[] = [];
  const el = {
    style: {} as Record<string, string>,
    attrs: {} as Record<string, string>,
    anims,
    children,
    parentElement: null as unknown,
    removed: false,
    getBoundingClientRect: () => rect,
    cloneNode: () => fakeEl(rect),
    setAttribute(k: string, v: string) { this.attrs[k] = v; },
    removeAttribute(k: string) { delete this.attrs[k]; },
    appendChild(c: unknown) { children.push(c); return c; },
    remove() { this.removed = true; },
    animate(keyframes: Keyframe[], opts: KeyframeAnimationOptions) { const a: Anim = { keyframes, opts, onfinish: null }; anims.push(a); return a; },
    className: '',
  };
  return el;
}

afterEach(() => vi.unstubAllGlobals());

function setup() {
  const host = fakeEl();
  const card = fakeEl({ left: 20, top: 600, width: 300, height: 180 });
  const sheet = fakeEl({ left: 0, top: 52, width: 390, height: 790 });
  sheet.parentElement = host;
  const made: ReturnType<typeof fakeEl>[] = [];
  vi.stubGlobal('document', { body: host, createElement: () => { const e = fakeEl(); made.push(e); return e; } });
  vi.stubGlobal('getComputedStyle', (e: unknown) => ({ borderRadius: e === sheet ? '20px 20px 0px 0px' : '12px' }));
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => { f(); return 0; });
  return { host, card, sheet, made };
}

describe('similar place: rise from the card', () => {
  it('grows the card from where it sits to exactly where the open sheet is', () => {
    const { host, card, sheet, made } = setup();
    riseFromCard(card as unknown as HTMLElement, sheet as unknown as HTMLElement);
    const fly = made[0];
    expect(host.children).toContain(fly);
    expect(card.style.visibility).toBe('hidden');
    const grow = fly.anims[0];
    expect(grow.opts.duration).toBe(RISE_MS);
    expect(grow.keyframes[0]).toMatchObject({ left: '20px', top: '600px', width: '300px', height: '180px' });
    expect(grow.keyframes[1]).toMatchObject({ left: '0px', top: '52px', width: '390px', height: '790px', borderRadius: '20px 20px 0px 0px' });
  });

  it('fades the card off once the new place is under it, and puts the card back if the place cannot open', () => {
    const { card, sheet, made } = setup();
    const r = riseFromCard(card as unknown as HTMLElement, sheet as unknown as HTMLElement);
    r.land();
    const fly = made[0];
    const fade = fly.anims[fly.anims.length - 1];
    expect(fade.keyframes).toEqual([{ opacity: 1 }, { opacity: 0 }]);
    fade.onfinish?.();
    expect(fly.removed).toBe(true);

    const s2 = setup();
    const r2 = riseFromCard(s2.card as unknown as HTMLElement, s2.sheet as unknown as HTMLElement);
    r2.cancel();
    expect(s2.card.style.visibility).toBe('');
    expect(s2.made[0].removed).toBe(true);
  });

  it('drops the old sheet down while the new one lands in place with no slide', () => {
    const css = readFileSync(path.resolve(__dirname, '../../src/components/results/results.css'), 'utf8');
    expect(css).toMatch(/\.detail-sheet\.detail-sheet-drop\s*{\s*animation: detailDrop/);
    expect(css).toMatch(/@keyframes detailDrop\s*{[^}]*}\s*to { translate: 0 100vh; }/);
    expect(css).toMatch(/\.detail-sheet\.detail-sheet-arrive\s*{\s*animation: none;/);
    expect(css).not.toMatch(/detailArrive|detailLeave/);
    // A place opened from a similar card must still drop away when the traveler hops again (found testing, 12 Dec 2026).
    expect(css.indexOf('.detail-sheet.detail-sheet-drop {')).toBeGreaterThan(css.indexOf('.detail-sheet.detail-sheet-arrive {'));
    const sheet = readFileSync(path.resolve(__dirname, '../../src/components/results/DestinationDetailSheet.tsx'), 'utf8');
    expect(sheet).toContain("leaving ? ' detail-sheet-drop' : arrived ? ' detail-sheet-arrive'");
    expect(sheet).toContain('riseFromCard(card, sheet)');
  });
});

describe('whole-app review fixes (12 Dec 2026)', () => {
  it('closing the sheet mid-animation cancels the switch and the flying card', () => {
    const sheet = readFileSync(path.resolve(__dirname, '../../src/components/results/DestinationDetailSheet.tsx'), 'utf8');
    expect(sheet).toMatch(/useEffect\(\(\) => \(\) => \{\s*if \(pendingOpen\.current\) \{ clearTimeout\(pendingOpen\.current\.timer\); pendingOpen\.current\.fly\?\.cancel\(\)/);
    expect(sheet).toContain('pendingOpen.current = { timer, fly }');
  });
});
