import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';
import { assertBatchAcceptable, checkPeaks } from '@/lib/gemini/clump';

// 24 Nov 2026 (owner: "you cant figure out that i have told you dozens of times to stop giving me/allowing an excess of whole, round numbers, and then you go and turn a whole bunch of peaks
// into exclusively whole, round numbers?"). A heat-and-pools sweep rescaled eight cells to peaks of exactly 6.0, 5.0 and 4.0 inside a batch whose peaks were already one in five whole.
const cell = (peak: number) => [0, 0, peak * 0.4, peak * 0.7, peak, peak * 0.9, peak * 0.8, peak * 0.7, peak * 0.5, peak * 0.3, 0, 0];

describe('peaks of a batch are not clumped on whole numbers', () => {
  const evenPeaks = Array.from({ length: 60 }, (_, i) => 3 + (i % 10) / 10 + Math.floor(i / 10) * 0.6); // each last digit about equally
  it('passes peaks whose last digits are even', () => {
    const c = checkPeaks(Object.fromEntries(evenPeaks.map((p, i) => [`p${i}`, cell(p)])));
    expect(c.ok).toBe(true);
  });
  it('fails a batch where one peak in five is a whole number, and where a sweep sets the target to 6, 5 or 4', () => {
    const round = [6, 6, 5, 5, 5, 4, 4, 4, 4, 5, 6, 6];
    const peaks = [...evenPeaks.slice(0, 48), ...round];
    const c = checkPeaks(Object.fromEntries(peaks.map((p, i) => [`p${i}`, cell(p)])));
    expect(c.whole / c.n).toBeGreaterThan(0.13);
    expect(c.ok).toBe(false);
    expect(() => assertBatchAcceptable('sweep', Object.fromEntries(peaks.map((p, i) => [`p${i}`, cell(p)])))).toThrow();
  });
  it('exempts a tiny batch', () => {
    expect(checkPeaks({ a: cell(5), b: cell(6), c: cell(4) }).ok).toBe(true);
  });
  it('the Sunbathing Full Batch on this machine is within the limit', () => {
    const file = join(__dirname, '..', '..', 'scripts', 'data', 'sunbathing-full-results-nov16.json');
    if (!existsSync(file)) return;
    const rows = JSON.parse(readFileSync(file, 'utf8')) as { id: string; gemini: { applicable?: boolean; monthly_scores: number[] } }[];
    const c = checkPeaks(Object.fromEntries(rows.filter((r) => r.gemini.applicable).map((r) => [r.id, r.gemini.monthly_scores])));
    expect(c.whole / c.n, `whole-number peaks ${c.whole} of ${c.n}`).toBeLessThanOrEqual(0.13 + 1e-9);
  });
});
