// 25 Nov 2026: fills the Rules tab of Sunbathing and Scenic Landscapes (scope, writing rules, scoring notes; the lessons are already there from finish-interest.ts)
// from what the owner decided while the two interests were finished. Skips a section that already exists unless --force. Dry run unless --apply.
import { readFileSync } from 'fs'; import { join } from 'path';
for (const line of readFileSync(join(__dirname, '..', '.env.local'), 'utf8').split('\n')) { const t = line.trim(); if (!t || t.startsWith('#')) continue; const i = t.indexOf('='); if (i === -1) continue; let v = t.slice(i + 1).trim(); if (/^["'].*["']$/.test(v)) v = v.slice(1, -1); if (process.env[t.slice(0, i).trim()] === undefined) process.env[t.slice(0, i).trim()] = v; }
type Item = { title: string; body: string };
const LENGTH: Item = { title: 'Length', body: 'Overview and month blurbs stay inside the maximum for the place\'s final peak score: under 4.0, 280 and 180 characters; 4.0 to 5.9, 380 and 260; 6.0 to 8.4, 450 and 320; 8.5 and up, 550 and 326. Going over is flagged on the review page; the owner may approve an overage.' };
const COMMON: Item[] = [
  { title: 'Banned wording', body: '"Year-round", "all year", "every season", "for this interest", contrast framings ("more than just", "goes beyond"), promotional words (boasts, world-class, stunning, legendary, hidden gem), and non-US units or spelling. The word "offer" is allowed in this interest (standard W39, 25 Nov 2026).' },
  { title: 'Never an old name', body: 'A renamed or widened place is written under its current name and scope. The old name never appears, and a place is not sent to Gemini with facts written for its old scope until the owner has confirmed the scope (standard D05).' },
  { title: 'Only claims that can be checked', body: 'Named places, numbers, seasons, access and closures are checked against sources before the owner reads them. If unsure, say less. US units and spelling.' },
  LENGTH,
];
const SECTIONS: Record<string, Record<string, Item[]>> = {
  sunbathing: {
    'family.scope': [
      { title: 'What it covers', body: 'Lying in the sun as a reason to visit: sandy, pebble and rocky shores, lake and river banks, city beaches, hotel and resort pools, and beach clubs where they exist. Cold and mountain places count for their few warm weeks.' },
      { title: 'What does not count', body: 'Swimming, surfing and snorkeling (their own interests), spa and wellness, and hotel luxury as such. The text never names the interest itself: sunbathing is implied, not called out (standard W21).' },
      { title: 'When it applies to a place', body: 'Every place is applicable unless all twelve months score 0.0, in which case it is N/A and the blurb becomes the reason (standard W38). Today that is Svalbard and the Antarctic Peninsula; Greenland (0.2 at its peak) stays applicable. 198 of 200 places are applicable.' },
    ],
    'family.writing': [
      { title: 'Light interest, implied', body: 'Never write "sunbathing". Say what people do: lie out, sit in the sun, spend the day by the pool or on the sand (standard W21).' },
      { title: 'No "best" beach or spot', body: 'A beach or spot may be called best known, but never the best; a month can still have the best weather (standard W37).' },
      { title: 'The place is the subject', body: 'Write "Northern Ireland is known for ...", never "Northern Ireland\'s scenery is known for ...". One subject per sentence (standards W30 to W33).' },
      { title: 'Temperatures match the climate table', body: 'Say highs in tens ("mid-70s", "upper 80s", "near 90") that agree with the afternoon highs stored for the months of the blurb; the check runs by computer. Where a place spans a coast and the inland, or the highlands, say which each figure is for (Chiapas, Cambodia and Myanmar do).' },
      { title: 'Sunshine hours are not daylight hours', body: 'A figure for hours of sun a day comes from a sunshine table, not from day length. Five texts overstated it before the 25 Nov 2026 fact check.' },
      { title: 'Pools: say outdoor only where it is', body: 'Check that a pool is outdoors and heated or open in the season before naming it; hotel pools in cold cities and Paro are often indoors.' },
      { title: 'Smoke, haze, storms and biting insects', body: 'A month with heavy smoke or haze, a typhoon or hurricane peak, or biting insects is never called clear, sunny or peak, and its score is lowered for it. Say so in the text (standards W34, W35, W36).' },
      { title: 'Month groups', body: 'A blurb covers neighbouring months only, with scores within 0.5 of each other (within 1.0 if they only rise or only fall). Multi-month blurbs use no change-over-time words ("begins", "eases") and name no single month or date range; split the blurb instead.' },
      ...COMMON,
    ],
    'family.scoring': [
      { title: 'One smooth temperature scale', body: 'Every place uses the same scale for afternoon highs: zero at 50F, 0.5 at 55F, 1.25 at 60F, 5 at 68F (half of the best), full from 77F to 100F, then falling above 100F to a floor of 2.5 where resort pools are strong and 4.5 otherwise. A place\'s temperature score is that curve scaled to its own best month (standard W23).' },
      { title: 'Rain, storms, smoke and insects lower a month', body: 'Wet seasons, storm months, smoke or haze and biting insects take points off the temperature score, with the evidence stored. Seasonal hazard flags are a reference list and a warning badge only; they change no score for any interest (owner decision, 21 Nov 2026).' },
      { title: 'Swing', body: 'Swing is the best month minus the worst. It is checked by kind of place, latitude, season and hotel price agreement (25 Nov 2026). Algarve and Seychelles were corrected; the Canary Islands and Palm Springs winters stay above the scale on purpose, because hotel prices show winter is their sunbathing season.' },
      { title: 'Even tenths', body: 'No more than 13% of peaks on a whole number (standard S01), and the last digits are spread evenly across the interest.' },
      { title: 'Rank checks', body: 'Two checks, both done on 25 Nov 2026: places ranked within their kind of place, then all places in one list. A moved place keeps its curve shape and only the peak changes.' },
      { title: 'Ratings columns', body: 'Resort pool days, beach clubs, calm shores and the other columns feed the chips and questions. The owner changed 26 ratings in 24 places (24 and 25 Nov 2026); for example safari places with good pools score alike. Wet and dry months in each place record come from climate tables (rebuilt for five places on 25 Nov 2026).' },
    ],
  },
  scenicLandscapes: {
    'family.scope': [
      { title: 'What it covers', body: 'Landscape as a reason to visit: mountains, deserts, coasts, forests, lakes, ice, towns and cities with a view, and iconic sights, and how a place looks in each month.' },
      { title: 'What does not count', body: 'Hiking, wildlife and photography as activities (their own interests). Landscape Photography may exceed the Scenic peak: Salar de Uyuni and Namibia are better for photography than for just looking (owner decision, 21 Nov 2026). The text never names the interest itself (standard W21).' },
      { title: 'When it applies to a place', body: 'All 200 places are applicable. A dark or cold month is low, not zero: Greenland, Svalbard and Mongolia receive winter visitors, and only the Antarctic Peninsula is closed. Twenty renamed or widened places had their scope confirmed on 21 Nov 2026.' },
    ],
    'family.writing': [
      { title: 'Light interest, implied', body: 'Never write "scenic landscapes". Name the landscape itself (the fjords, the dunes, the glacier) and let the reader understand why it matters (standard W21).' },
      { title: 'The place is the subject', body: 'Write "Northern Ireland is known for ...", never "Northern Ireland\'s scenery is known for ...". One subject per sentence (standards W30 to W33).' },
      { title: 'Name a feature when it is the reason to go', body: 'Roads, passes and viewpoints are checked against the park or road authority and by their current name (the Denali park road closes past mile 43, Moraine Lake Road is closed to cars, Clingmans Dome is now Kuwohi). Lofoten may mention its hikes (owner, 17 Oct 2026).' },
      { title: 'A rainy season is not automatically lower', body: 'Say what the rain does: a green season with clear mornings (Oaxaca) is not described as poor, while a grey season, a hurricane month or a monsoon that hides the peaks is.' },
      ...COMMON,
    ],
    'family.scoring': [
      { title: 'Where the month scores come from', body: 'Month scores are the owner\'s, set through her three rank checks (by kind of landscape, all 200 together, and by the app\'s place-type tags) and the flatness check, then applied on 21 Nov 2026.' },
      { title: 'The top of the scale', body: 'Ten places sit at 10 (Zermatt, Chamonix, Iceland, Norwegian Fjords and Lofoten among them). Anchors held below 10 by decision: Milford Sound 9.9, Atacama and Salar de Uyuni 9.8, Guilin 9.7 and Greenland 9.6 (src/lib/scoring/anchors.ts). With forty places above 9, the crowd is broken by merit, never by shaving every score.' },
      { title: 'Flat curves need a reason; so do wild swings', body: 'Eight places came back flat and three polar or steppe places swung from 0 to the peak. A flatness check by comparable places (the Caribbean hurricane belt, the Alps, the Himalaya) rebuilt 16 curves, all approved. Smoke, haze, dust and a closing season are checked.' },
      { title: 'Seasonal flags change no score', body: 'Seasonal hazard flags are a reference list and a warning badge for every interest (owner decision, 21 Nov 2026). Zion & Bryce Canyon, the Scottish Highlands and Chiang Mai had Scenic removed from their flags for this reason.' },
      { title: 'Ratings columns', body: 'Mountains, deserts, coasts, forests, cities, lakes, ice, iconic and hidden-gem ratings, landscape photography, ways to reach views and signature views feed the chips. The ratings for 19 widened places and Piedmont were written for their old, narrower scope and still need rebuilding.' },
      { title: 'Fact check', body: 'All 1,015 risky sentences in the 198 texts were checked on 21 Nov 2026 against park, road, conservation and weather sources; 19 places were corrected.' },
    ],
  },
};
(async () => {
  const apply = process.argv.includes('--apply'); const force = process.argv.includes('--force');
  const { db } = await import('../src/lib/db/client'); const { interestRuleSections } = await import('../src/lib/db/schema'); const { and, eq } = await import('drizzle-orm');
  const { withAdminAudit } = await import('../src/lib/admin/write'); const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  let n = 0;
  for (const [k, sections] of Object.entries(SECTIONS)) for (const [sectionKey, items] of Object.entries(sections)) {
    const [before] = await db.select().from(interestRuleSections).where(and(eq(interestRuleSections.interestKey, k), eq(interestRuleSections.sectionKey, sectionKey)));
    if (before && !force) { console.log(`${k} ${sectionKey}: already there, left alone`); continue; }
    n++; console.log(`${apply ? 'saving' : 'would save'} ${k} ${sectionKey} (${items.length} items)`);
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
