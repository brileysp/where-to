import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

export interface RenamedPlace { newName: string; oldNames: string[] }

/** Places renamed or re-scoped in Oct 2026 (docs/renamed-places.json: { ids: { id: "New name (was Old name)" } }). */
export function loadRenamedPlaces(root: string = join(__dirname, '..', '..', '..')): Map<string, RenamedPlace> {
  const file = join(root, 'docs', 'renamed-places.json');
  if (!existsSync(file)) return new Map();
  const doc = JSON.parse(readFileSync(file, 'utf8')) as { ids?: Record<string, string>; earlier?: Record<string, string[]>; allow?: Record<string, Record<string, string> | string> };
  const out = new Map<string, RenamedPlace>();
  for (const [id, text] of Object.entries(doc.ids ?? {})) {
    const m = /^(.*) \(was (.*)\)$/.exec(text);
    if (!m) continue;
    // "Angkor Wat & Siem Reap" and "Thailand - Phuket & Islands": check the distinctive parts, not generic words.
    const allowed = new Set(Object.keys((typeof doc.allow?.[id] === 'object' ? doc.allow[id] : {}) as Record<string, string>).map((x) => x.toLowerCase())); // parts the owner chose to keep in the text
    // A part the new name keeps is not an old name (bug check three, 10 Dec 2026: "Chamonix & the French Alps" made "Chamonix" an old name of
    // "Chamonix & French Alps"). The whole old name and the parts the new name dropped are still checked.
    const keptParts = new Set(m[1].split(/\s*(?:&|-|,)\s*/).map((x) => x.trim().toLowerCase().replace(/^the\s+/, '')));
    const parts = m[2].split(/\s*(?:&|-|,)\s*/).map((x) => x.trim()).filter((x) => x.length >= 4 && !/^(thailand|national park|islands?|valley)$/i.test(x) && !allowed.has(x.toLowerCase()) && !keptParts.has(x.toLowerCase().replace(/^the\s+/, '')));
    const earlier = (doc.earlier?.[id] ?? []).filter((x) => !allowed.has(x.toLowerCase())); // older retired labels, from the label history
    out.set(id, { newName: m[1], oldNames: [...new Set([m[2], ...parts, ...earlier])].filter((x) => !allowed.has(x.toLowerCase())) }); // 21 Nov 2026: an allowed old name may be the whole old name too (Aspen, Havana, Bagan)
  }
  return out;
}

const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const norm = (x: string) => x.toLowerCase().replace(/&/g, ' and ').replace(/\s+/g, ' ').trim();
const LIST_AFTER = /^\s*(?:\([^)]*\)\s*)?(?:,|&|\band\b|\bor\b|\bplus\b|\bas well as\b)\s*(?:the\s+)?\p{Lu}/u;
const LIST_BEFORE = /\p{Lu}[\p{L}'’-]*(?:\s+\p{Lu}[\p{L}'’-]*)*\s*(?:,|&|\band\b|\bor\b|\()\s*(?:the\s+)?$/u;
const EXAMPLE_BEFORE = /\b(?:like|such as|including|e\.g\.|for example|for instance)\s+(?:the\s+)?$/i;

/**
 * Where an old narrower name appears in a sentence, is it standing for the whole place? 26 Nov 2026 (owner): "any model should be able to identify that
 * 'islands like Tahiti and Bora Bora' is in no way problematic". The old name is fine when
 *  - the sentence also says the place's current name, or the old name sits inside it ("Phuket and the Andaman Coast", "Quebec City & Montreal"),
 *  - it is one item in a list of places ("Moorea and Bora Bora", "Vientiane or Luang Prabang", "Eryri (Snowdonia)"),
 *  - it is given as one example ("islands like Bora Bora").
 * It is a problem when it is the only place the sentence names ("Bora Bora has very dark skies", "Beaches on Phuket").
 */
export function oldNameStandsAlone(sentence: string, oldName: string, newName: string): boolean {
  const core = oldName.replace(/\s+national park$/i, '');
  const re = new RegExp(`(?<![\\p{L}])${esc(core)}(?![\\p{L}])`, 'giu');
  const hasNew = norm(sentence).includes(norm(newName));
  let m: RegExpExecArray | null;
  while ((m = re.exec(sentence))) {
    if (hasNew) continue;
    const before = sentence.slice(0, m.index); const after = sentence.slice(m.index + m[0].length);
    if (LIST_AFTER.test(after) || LIST_BEFORE.test(before) || EXAMPLE_BEFORE.test(before)) continue;
    return true;
  }
  return false;
}

/** Old narrower names that survive in generated text, as a warning only when the old name stands alone for the place (see oldNameStandsAlone). */
export function oldNameIssues(placeId: string, texts: string[], renamed: Map<string, RenamedPlace> = loadRenamedPlaces()): string[] {
  const r = renamed.get(placeId);
  if (!r) return [];
  const sentences = texts.flatMap((t) => t.split(/(?<=[.!?])\s+/)).filter(Boolean);
  const hits: Array<{ name: string; sentence: string }> = [];
  for (const n of r.oldNames) for (const s of sentences) if (oldNameStandsAlone(s, n, r.newName)) hits.push({ name: n, sentence: s });
  if (!hits.length) return [];
  const names = [...new Set(hits.map((h) => h.name))];
  return [`The old name ${names.map((h) => `"${h}"`).join(', ')} appears in the text on its own, not as one item among other places or inside the new name: "${hits[0].sentence}". This place is now "${r.newName}", so the sentence must describe the whole place.`];
}
