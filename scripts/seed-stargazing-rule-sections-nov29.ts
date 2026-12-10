// 29 Nov 2026: fills the Rules tab of Stargazing (scope, writing rules, scoring; the lessons came from finish-interest.ts) from what the owner decided while
// the interest was finished (25 to 29 Nov 2026). Same shape as scripts/seed-sunbathing-scenic-rule-sections-nov25.ts. Skips a section that already exists
// unless --force. Dry run unless --apply.
import { readFileSync } from 'fs'; import { join } from 'path';
for (const line of readFileSync(join(__dirname, '..', '.env.local'), 'utf8').split('\n')) { const t = line.trim(); if (!t || t.startsWith('#')) continue; const i = t.indexOf('='); if (i === -1) continue; let v = t.slice(i + 1).trim(); if (/^["'].*["']$/.test(v)) v = v.slice(1, -1); if (process.env[t.slice(0, i).trim()] === undefined) process.env[t.slice(0, i).trim()] = v; }
type Item = { title: string; body: string };
const SECTIONS: Record<string, Item[]> = {
  'family.scope': [
    { title: 'What it covers', body: 'Looking at the night sky as a reason to visit: how dark the sky gets, how often the nights are clear, whether the Milky Way\'s bright core is up, and the named dark-sky places, observatories and viewpoints a visitor can reach.' },
    { title: 'What does not count', body: 'The aurora (its own interest), astronomy museums as such, and nightlife. The text never names the interest itself.' },
    { title: 'When it applies to a place', body: 'Every place is applicable unless all twelve months score 0.0 (standard W38). The Antarctic Peninsula is held out: the owner asked whether tourists can see stars there at all, and it waits for her N/A ruling (29 Nov 2026). 199 places are saved.' },
    { title: 'Cities with dark skies elsewhere', body: 'A city whose own sky is washed out names the real dark-sky spot outside it with its real drive time from a source (standard W51). A region or country never gives a drive time to a spot inside it (W52); the exceptions (the French Riviera and Mercantour) are listed in scripts/data/stargazing-drive-time-outside-nov27.json.' },
  ],
  'family.writing': [
    { title: 'Sky wording comes from the data', body: 'Cloud, darkness and Milky Way sentences follow the stored night-cloud figures and the sun\'s height at night. No talk of night length for places closer to the equator than Seattle (W26); "never fully dark" only where the sky really stays in twilight (W27); the Milky Way only as its bright core being well placed or not up, never at what hour (W28, W44).' },
    { title: 'Bright core only for real stargazing places', body: 'The Milky Way\'s bright core is mentioned only where the best month scores 6 or more (W40). Months with different skies get their own blurbs (W27), and a month with no star at all scores exactly 0 (W22).' },
    { title: 'Good and bad together', body: 'A good thing and a bad thing about the sky are said in one sentence joined naturally ("..., but ..."), never as two sentences (W41). The overview never claims clear skies where fewer than 55 percent of the best months\' nights are clear (W42).' },
    { title: 'Name the dark-sky place', body: 'A text that says a place has a certified dark-sky park or reserve names it (W50), and every certification is checked against DarkSky International at the time of the fact check (Fiordland was certified on 11 Nov 2026; Crater Lake is not certified).' },
    { title: 'Nothing that reads as machine-written', body: 'No brochure verbs (provides, offering), "reveals", "look up", "a strong destination", "when the weather cooperates", and no stock sentence repeated across many places (W49). Shared blurbs state one condition with no change words (W29, W47).' },
    { title: 'The owner\'s own wording', body: 'Her pasted overviews (72 places) are used exactly, except plain typos; problems the fact check finds in them are put to her, never fixed silently (fact check of 28 Nov 2026: Bend, Cusco, Panama, Vienna and Queenstown, all fixed on her ruling).' },
    { title: 'Safe places only', body: 'A remote dark spot is checked against government travel advice before a text recommends it; the Darién Gap was removed for that reason.' },
  ],
  'family.scoring': [
    { title: 'Where the month scores come from', body: 'Gemini\'s month scores (gemini-3.1-pro-preview, 25 Nov 2026), changed only by the owner\'s review notes (26 to 28 Nov 2026), the sky caps, the city ceiling and distance rules, and the 30 rank moves she accepted on 29 Nov 2026. Okavango Delta\'s 10s were capped to 9.7 to 9.9 because 10 is for the anchor list.' },
    { title: 'City ceiling by distance', body: 'A city whose own sky is washed out scores lower the farther its dark skies are: two hours or more never above 5.0, an hour and a half a bit lower, an hour a hair lower, thirty minutes unchanged (W53). An accepted rank move sets the peak instead (Istanbul, 29 Nov 2026).' },
    { title: 'Smoke, haze, dust and storm months', body: 'Months with smoke, haze or dust (32 places, with stated cuts) and typhoon or hurricane months are never called clear or peak (W34, W35). Seasonal hazard flags are a reference list and change no score.' },
    { title: 'Rank checks', body: 'Done 29 Nov 2026 kind by kind (cities with cities, islands with islands, then all together) with rankInversions (standard S11). 30 of 31 moves accepted; Kerala 7.1 to 6.4 is left for her.' },
    { title: 'Ratings columns', body: 'Sky darkness (Bortle) and the certified tick were checked on 25 Nov 2026 against the DarkSky list and published values. Clear high skies and night sky photography are still drafts, and Bortle for about 160 places is not measured.' },
    { title: 'Even tenths', body: 'No more than 13% of peaks on a whole number and the last digits spread evenly across the interest (standard S01); the 29 Nov save passed both.' },
  ],
};
(async () => {
  const apply = process.argv.includes('--apply'); const force = process.argv.includes('--force'); const k = 'stargazing';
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
