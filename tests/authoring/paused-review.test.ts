import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { PAUSED_REVIEW_MARK, isPausedReview } from '@/lib/todos/paused-review';

// 11 Dec 2026: review reminders for interests with no text are paused, and finishing the interest must bring them back.
describe('paused review reminders', () => {
  it('recognises only a waiting item carrying the mark', () => {
    expect(isPausedReview({ status: 'waiting', source: `Staleness setup ${PAUSED_REVIEW_MARK}` })).toBe(true);
    expect(isPausedReview({ status: 'needs_you', source: `x ${PAUSED_REVIEW_MARK}` })).toBe(false);
    expect(isPausedReview({ status: 'waiting', source: 'Staleness setup' })).toBe(false);
  });
  it('finish-interest reopens them', () => {
    const src = readFileSync(join(__dirname, '..', '..', 'scripts', 'finish-interest.ts'), 'utf8');
    expect(src).toContain('isPausedReview');
    expect(src).toMatch(/status: 'ready_for_claude'/);
  });
});
