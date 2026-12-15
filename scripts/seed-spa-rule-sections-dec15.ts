// 15 Dec 2026: fills the Rules tab of Spa & Wellness (scope, writing rules, scoring; the lessons came from finish-interest.ts) from what the owner decided
// while the interest was reviewed and saved (30 Nov to 15 Dec 2026). Same shape as scripts/seed-stargazing-rule-sections-nov29.ts. The owner asked for it
// ("Fix the 2nd gap"). Skips a section that already exists unless --force. Dry run unless --apply.
import { readFileSync } from 'fs'; import { join } from 'path';
for (const line of readFileSync(join(__dirname, '..', '.env.local'), 'utf8').split('\n')) { const t = line.trim(); if (!t || t.startsWith('#')) continue; const i = t.indexOf('='); if (i === -1) continue; let v = t.slice(i + 1).trim(); if (/^["'].*["']$/.test(v)) v = v.slice(1, -1); if (process.env[t.slice(0, i).trim()] === undefined) process.env[t.slice(0, i).trim()] = v; }
type Item = { title: string; body: string };
const SECTIONS: Record<string, Item[]> = {
  'family.scope': [
    { title: 'What it covers', body: 'Spas and wellness as a reason to visit, in three kinds (W25): day spas and massage, bathing culture (thermal baths, hammams, onsen, saunas, jjimjilbangs, banyas), and wellness resorts with multi-day programs. Healers, energy and sound healing and healing ceremonies (temazcal, cacao) count too (S18, 15 Dec 2026).' },
    { title: 'What does not count', body: 'Yoga and meditation belong to the Yoga interest (owner, 15 Dec 2026). Hot springs are covered here as bathing; the separate Hot Springs interest is hidden. Plant-medicine (ayahuasca) retreats are not counted.' },
    { title: 'When it applies to a place', body: 'Applicable needs something real in the place or its gateway town; where a search finds nothing, mark it N/A and tell the owner (S07). Churchill is N/A (the nearest spas are in Winnipeg); 197 places are saved.' },
  ],
  'family.writing': [
    { title: 'Name the main kind of spa, and where it is', body: 'Say whether a place is known for day spas, hotel and resort spas, or a bathing culture, and put pools and saunas with the hotels that have them, not with day spas. Never "many" or "most" without a count behind it (W62). Count before writing a plural: one famous venue is not "jjimjilbangs" (fact check, 15 Dec 2026).' },
    { title: 'Business names', body: 'No spa or hotel names (W11), except where it is all there is (Death Valley, the Falklands) or where a venue is famous in its own right and defines the place (Esalen, Post Ranch Inn and Alila Ventana at Big Sur; owner, 15 Dec 2026).' },
    { title: 'Explain local terms', body: 'Any spa term a general traveler would not know is explained in a few words the first time (W63): banya, jjimjilbang, amchi, temazcal, black soap, sanatorium.' },
    { title: 'Customs worth knowing', body: 'Call out bathing customs that surprise visitors (W07): nude, mixed-gender saunas in Germany, Austria, Switzerland and the Dolomites; nude, single-sex onsen and visible-tattoo bans in Japan; showering without a swimsuit before Iceland\'s pools.' },
    { title: 'Seasons and month groups', body: 'A blurb covering summer and winter never names both seasons\' visitors ("hikers and skiers"); split by season (W60). No change words in shared blurbs, including "reopen" (W29). Southern-hemisphere places name months, not seasons.' },
    { title: 'Novelty treatments stay minor', body: 'Wine, grape and beer treatments are mentioned last or in passing, never as what a place is known for (W61). Keep each thing next to its own details (W64).' },
    { title: 'The word "offer"', body: 'Allowed in Spa texts (W39, owner, 15 Dec 2026).' },
  ],
  'family.scoring': [
    { title: 'Where the month scores come from', body: 'Gemini\'s month scores (gemini-3.1-pro-preview, 30 Nov 2026), changed by the owner\'s review notes (30 Nov to 15 Dec 2026), the N/A rerun of four places, the fact check and two rank-check rounds (15 Dec 2026).' },
    { title: 'Indoor interests barely swing', body: 'Spas carry on indoors in heat, rain and storms, so storm and heat months dip only a little; a place with mostly indoor spas scores the same all year (87 places).' },
    { title: 'Rank checks', body: 'Round 1, kind by kind (S11): 13 moves accepted, Sedona set to 9.6, Monterey & Big Sur kept at 7.3. Round 2: top band (Phuket 9.5, Maldives 9.6, Marrakech 9.6, Seoul 9.5) and four places raised for their healer and ceremony scenes (Riviera Maya, Palm Springs & Joshua Tree, Cusco & Sacred Valley, Guatemala).' },
    { title: 'Wellness beyond bathing', body: 'A rank check names which kinds of wellness a place is known for before moving it, and does not rank on bathing alone (S18; Sedona\'s vortexes, healers and sound baths).' },
    { title: 'Even tenths', body: 'The last digits spread evenly across the interest (S01). On the 15 Dec save, 45 places that score the same all year moved by 0.1 or 0.2 to pass; no score the owner set or approved moved.' },
    { title: 'Ratings columns', body: 'Four ratings feed the four chips: Day spas and massage, Thermal baths and hammams (built bathing: bathhouses, hammams, onsen towns, geothermal complexes, saunas, Nordic spas), Wellness resort stays, and Natural hot springs (added 15 Dec 2026, from the Hot Springs natural-pool ratings adjusted to each outline). Petra\'s Dead Sea ratings were replaced on 15 Dec 2026. None is source-checked yet (to-do: source-check the data columns).' },
  ],
};
(async () => {
  const apply = process.argv.includes('--apply'); const force = process.argv.includes('--force'); const k = 'spaWellness';
  const { db } = await import('../src/lib/db/client'); const { interestRuleSections } = await import('../src/lib/db/schema'); const { and, eq } = await import('drizzle-orm');
  const { withAdminAudit } = await import('../src/lib/admin/write'); const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  let n = 0;
  for (const [sectionKey, items] of Object.entries(SECTIONS)) {
    const [before] = await db.select().from(interestRuleSections).where(and(eq(interestRuleSections.interestKey, k), eq(interestRuleSections.sectionKey, sectionKey)));
    if (before && !force) { console.log(`${sectionKey}: already there, left alone`); continue; }
    n++; console.log(`${apply ? 'saving' : 'would save'} ${sectionKey} (${items.length} items)`);
    if (!apply) continue;
    await withAdminAudit({
      actor: CLAUDE_ACTOR, skipPlaceCache: true, entityType: 'interest_rule_section', entityId: `${k}:${sectionKey}`, action: before ? 'update' : 'create',
      before: before ?? null, after: { interestKey: k, sectionKey, items },
      write: (tx) => tx.insert(interestRuleSections).values({ interestKey: k, sectionKey, items, updatedBy: CLAUDE_ACTOR.email }).onConflictDoUpdate({ target: [interestRuleSections.interestKey, interestRuleSections.sectionKey], set: { items, updatedBy: CLAUDE_ACTOR.email, updatedAt: new Date() } }).returning(),
    });
  }
  console.log(`${apply ? 'saved' : 'would save'} ${n} sections`);
  process.exit(0);
})().catch((e) => { console.log('ERR', e.cause?.message ?? e.stack); process.exit(1); });
