import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

/** The body of a function named `name` in `src` (to its closing brace at the same indent). */
function fnBody(src: string, name: string): string | null {
  const m = src.match(new RegExp(`\\n(\\s*)function ${name}\\([^)]*\\)[^{]*\\{([\\s\\S]*?)\\n\\1\\}`));
  return m ? m[2] : null;
}

/** What would make the quiz move on by itself (P101). Empty = a tap only picks. */
export function autoAdvanceProblems(src = readFileSync('src/components/onboarding-v2/live/QuestionBox.tsx', 'utf8')): string[] {
  const bad: string[] = [];
  const tap = fnBody(src, 'tap');
  if (tap === null) return ['the answer tap handler (function tap) was not found'];
  if (/\.(answer|skip|next|advance)\s*\(/.test(tap)) bad.push('tapping an answer moves the quiz on');
  if (/setTimeout/.test(tap)) bad.push('tapping an answer starts a timer (an auto-advance)');
  if (!/>Continue ›</.test(src)) bad.push('there is no Continue button');
  return bad;
}

describe('P101: the quiz never moves on by itself', () => {
  // Owner, 18 Dec 2026: "remember, the quiz does not/should not auto-advance as of now." (the quiz-box mockup moved on after a tap).
  it('his example (a tap that answers and moves on after a moment) fails', () => {
    const mock = `\n  function tap(i: number) {\n    setPicks([i]);\n    setTimeout(() => f.answer(item, [i]), 380);\n  }\n<button>Continue ›</button>`;
    expect(autoAdvanceProblems(mock)).toEqual(['tapping an answer moves the quiz on', 'tapping an answer starts a timer (an auto-advance)']);
  });
  it('the app: a tap only picks, Continue moves on', () => {
    expect(autoAdvanceProblems()).toEqual([]);
  });
});
