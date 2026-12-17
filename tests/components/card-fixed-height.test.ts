import { readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';

// Standard P18 (owner, 13 Dec 2026): "please note all cards must always stay the same fixed height." Said of the trial Departures tickets, where long
// names had wrapped onto two lines and made some tickets taller than others. A result card has one fixed height in every look: the name stays on one line
// (cut with an ellipsis), the region line too, and the ticket's height is set, not left to its content.
const ROOT = join(__dirname, '..', '..');
const css = (f: string) => readFileSync(join(ROOT, f), 'utf8');

/** The declarations of the first rule whose selector list contains `selector` exactly (as written in the stylesheet). */
function rule(sheet: string, selector: string): string | null {
  for (const m of sheet.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sels = m[1].split(',').map((s) => s.trim());
    if (sels.includes(selector)) return m[2];
  }
  return null;
}

/** What breaks the fixed height, as plain sentences; empty when nothing does. Exported for reuse. */
export function cardHeightProblems(departures: string, results: string): string[] {
  const bad: string[] = [];
  const ticket = rule(departures, "html[data-skin='departures'] .dp-ticket") ?? '';
  if (!/(^|;|\s)height:\s*var\(--dp-ticket-h\)|(^|;|\s)height:\s*\d+px/.test(ticket)) bad.push('the Departures ticket has no fixed height');
  // The Departures ticket lets a long name take two lines at full size, never more (owner, 13 Dec 2026: "i like the wrapped version").
  const name = rule(departures, "html[data-skin='departures'] .dp-ticket__name") ?? '';
  const oneLine = /white-space:\s*nowrap/.test(name) && /text-overflow:\s*ellipsis/.test(name);
  const twoLines = /(-webkit-)?line-clamp:\s*2\b/.test(name) && /overflow:\s*hidden/.test(name);
  if (!oneLine && !twoLines) bad.push('a long place name can grow past two lines on the ticket');
  const meta = rule(departures, "html[data-skin='departures'] .dp-ticket__meta") ?? '';
  if (!/(white-space:\s*nowrap|overflow:\s*hidden)/.test(meta + (rule(departures, "html[data-skin='departures'] .dp-ticket__region") ?? ''))) bad.push('the region line can wrap on the ticket');
  const normalName = rule(results, '.card-name') ?? '';
  if (!/white-space:\s*nowrap/.test(normalName)) bad.push('a long place name can wrap on the normal card');
  return bad;
}

describe('P18: every result card keeps one fixed height', () => {
  it('long names never make a card taller, in the normal look or the Departures trial', () => {
    expect(cardHeightProblems(css('src/app/departures.css'), css('src/components/results/results.css'))).toEqual([]);
  });

  it('catches a ticket that grows with its name', () => {
    const wraps = "html[data-skin='departures'] .dp-ticket { display: grid; }\nhtml[data-skin='departures'] .dp-ticket__name { overflow-wrap: anywhere; }";
    expect(cardHeightProblems(wraps, '.card-name { white-space: nowrap; }')).toContain('the Departures ticket has no fixed height');
    expect(cardHeightProblems(wraps, '.card-name { white-space: nowrap; }')).toContain('a long place name can grow past two lines on the ticket');
  });
});
