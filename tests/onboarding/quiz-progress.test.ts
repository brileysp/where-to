import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(p, 'utf8');

describe('P34: one progress marker before the list unlocks (both looks)', () => {
  // Owner, 14 Dec 2026: five progress markers were too many; "Go with Remove 3. make this change in both design versions of the app."
  it('his case: the pill, the % beside the bar and the "more to unlock" line are gone', () => {
    expect(read('src/components/onboarding-v2/live/BlurredPreview.tsx')).not.toMatch(/bp-pill|Your list unlocks at \{/);
    expect(read('src/components/onboarding-v2/live/QuestionBox.tsx')).not.toMatch(/<b>DNA \{f\.percent\}%<\/b>/);
    expect(read('src/components/onboarding-v2/screens/ShortlistScreen.tsx')).not.toMatch(/`Sharpening your list/);
  });
  it('the lock says how many answers are left, and the DNA % stays in the top corner', () => {
    const box = read('src/components/onboarding-v2/live/QuestionBox.tsx');
    expect(box).toMatch(/\{LOCK\}<span>\{f\.remaining\} more<\/span>/);
    expect(read('src/components/onboarding-v2/onboarding-v2.css')).toMatch(/\.lq-gate\.tag \{/);
    expect(read('src/components/onboarding-v2/screens/ShortlistScreen.tsx')).toMatch(/lq-prof/);
  });
});
