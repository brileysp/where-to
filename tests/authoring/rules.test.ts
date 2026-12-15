import { describe, expect, it } from 'vitest';
import { scanText, TEXT_RULES, scanStructure, monthsNamed, isContiguous, scanSky, flatAllYear, zeroAllYear, offerAllowed, coreNotWelcome, goodBadApart, peakMonthsClearPct, editorialGlitches, driveTimeNeedsAnchor, aiTellPhrases, darkSkyUnnamed, vagueDriveTime, travelMeasure, cityOutsideSkyPeakTooHigh, travelHours, distanceScoreFactor, unexplainedAstroTerm } from '@/lib/authoring/rules';

describe('sunbathing texts are about daytime (24 Nov 2026, Lofoten)', () => {
  it("flags the owner's example and the other insect sentences that named evenings or dawn and dusk", () => {
    for (const t of ['Midges and mosquitoes can be a nuisance on warm, calm evenings.', 'Mosquitoes are still active at dawn and dusk, so repellent is needed.', 'Midges can bother visitors on still, damp evenings near the water.'])
      expect(scanText('Fine overview.', [t], { casual: true, sun: true }), t).toContain('daytimeOnly');
  });
  it('accepts a daytime insect sentence, and applies to sunbathing only', () => {
    expect(scanText('Fine overview.', ['Mosquitoes can be a nuisance on warm, still days.'], { casual: true, sun: true })).not.toContain('daytimeOnly');
    expect(scanText('Sunrise over the lake.', ['Best at dawn.'], { casual: true })).not.toContain('daytimeOnly');
  });
});

describe('sunbathing texts do not name a "best" beach (25 Nov 2026, Madagascar)', () => {
  it("flags the owner's Madagascar sentence and the others like it", () => {
    for (const t of ['The best spots are found on the beaches of Nosy Be and \u00cele Sainte-Marie, where warm sand meets the Indian Ocean.', 'The best spots are the beaches on the southern side of Hong Kong Island.', "Maui's resorts have some of the best resort pool days in the Pacific."])
      expect(scanText(t, [], { casual: true, sun: true }), t).toContain('bestPlace');
  });
  it('accepts best-known and weather superlatives, and applies to sunbathing only', () => {
    expect(scanText('The best-known beaches are Nosy Be and \u00cele Sainte-Marie.', [], { casual: true, sun: true })).not.toContain('bestPlace');
    expect(scanText('Fine overview.', ['Warm, sunny days make this the best weather of the year.'], { casual: true, sun: true })).not.toContain('bestPlace');
    expect(scanText('The best spots are the cliffs.', [], { casual: true })).not.toContain('bestPlace');
  });
});

describe('a place that scores 0.0 in every month is not applicable (25 Nov 2026, Svalbard)', () => {
  it("flags Svalbard's twelve zeros and the Antarctic Peninsula's, and not a place with one warm month", () => {
    expect(zeroAllYear(new Array(12).fill(0))).toBe(true);
    expect(zeroAllYear([0, 0, 0, 0, 0, 0, 0.2, 0, 0, 0, 0, 0])).toBe(false); // Greenland peaks at 0.2
    expect(zeroAllYear([0, 0, 0, 0, 0, 0.5, 0.9, 0.6, 0, 0, 0, 0])).toBe(false); // Churchill
  });
});

describe('authoring text rules', () => {
  it('flags filler, "offers" and promotional words', () => {
    expect(scanText('Museums are open year-round.', [])).toContain('filler');
    expect(scanText('The town offers great views.', [])).toContain('offers');
    expect(scanText('A stunning old town.', [])).toContain('promo');
    expect(scanText('It is more than just a market.', [])).toContain('contrast');
  });
  it('does not flag Paradise Island or the Financial Centre', () => {
    expect(scanText('Dining is concentrated on Paradise Island.', [])).not.toContain('promo');
    expect(scanText('Restaurants in the Dubai International Financial Centre.', [])).not.toContain('units');
  });
  it('checks blurbs as well as the overview', () => {
    expect(scanText('Fine overview.', ['Everything runs all year.'])).toContain('filler');
  });
  it('flags a drinks overview that opens with the whole range', () => {
    expect(scanText('The Algarve produces distinct regional wines and traditional spirits. The Algarve DOC covers Lagoa.', [], { drinks: true })).toContain('rangeOpener');
    expect(scanText('The Algarve DOC covers subregions like Lagoa and Tavira. Inland, the Monchique mountains make a strong brandy.', [], { drinks: true })).not.toContain('rangeOpener');
  });
  it('flags two drink families in one sentence joined by "or"', () => {
    expect(scanText('Visitors can tour wineries or taste local gin.', [], { drinks: true })).toContain('mixedSentence');
    expect(scanText('Visitors can tour the wineries.', [], { drinks: true })).not.toContain('mixedSentence');
  });
  it('applies the drinks heuristics only to drinks interests', () => {
    expect(scanText('The region produces wines and spirits.', [], {})).not.toContain('rangeOpener');
  });
  it('gives every fix rule an instruction for the copy-editing pass', () => {
    for (const r of TEXT_RULES.filter((x) => x.kind === 'fix')) expect(r.ask, r.id).toBeTruthy();
  });
});

describe('stargazing-only rules', () => {
  it('flag the moon, Bortle jargon and pasted figures only when sky is on', () => {
    expect(scanText('Dark skies with no moonlight.', [], { sky: true })).toContain('moon');
    expect(scanText('A Bortle class 2 sky.', [], { sky: true })).toContain('bortle');
    expect(scanText('Nights bring 9 to 11 hours of true darkness.', [], { sky: true })).toContain('figures');
    expect(scanText('Cloud cover is around 60 percent.', [], { sky: true })).toContain('figures');
    expect(scanText('Lauwersmeer is about 2 hours northeast, and Sutherland is 4 hours from Cape Town.', [], { sky: true })).not.toContain('figures'); // owner, 27 Nov 2026: a drive time is wanted, so hours of travel are not a pasted figure
    expect(scanText('The sky has 9 hours of true darkness.', [], { sky: true })).toContain('figures');
    expect(scanText('Dark skies with no moonlight, Bortle 2, 60 percent cloud.', [])).toEqual([]);
  });
});

describe('month-blurb structure rules', () => {
  it('reads month names, and May only when it is the month', () => {
    expect(monthsNamed('The tea harvest runs from April to September.')).toEqual([4, 9]);
    expect(monthsNamed('Rain may fall. May is the start.')).toEqual([]);
    expect(monthsNamed('Dry from May through August.').sort()).toEqual([5, 8]);
  });
  it('knows which month groups are neighbors, with December next to January', () => {
    expect(isContiguous([11, 12, 1, 2])).toBe(true); expect(isContiguous([5, 10])).toBe(false); expect(isContiguous([4, 9, 10])).toBe(false); expect(isContiguous([6])).toBe(true);
  });
  it('flags a blurb that names a month it does not cover, or only some of the months it covers (the one-month test)', () => {
    expect(scanStructure([{ months: [4, 5, 6, 7, 8], text: 'The harvest runs through October.' }])).toContain('otherMonth');
    expect(scanStructure([{ months: [4, 5, 6, 7, 8, 9, 10], text: 'From May to August the core is well placed.' }])).toContain('partialMonths');
    // Naming the group's own span is not a one-month-test failure, but since 14 Nov 2026 a grouped blurb may not name months at all (groupTalk, below).
    expect(scanStructure([{ months: [5, 6, 7, 8], text: 'From May to August the core is well placed.' }])).not.toContain('partialMonths');
    expect(scanStructure([{ months: [12, 1, 2], text: 'Snow from December to February.' }])).not.toContain('otherMonth');
  });
  it('flags months that are not neighbors being grouped while naming a month or season', () => {
    expect(scanStructure([{ months: [5, 10], text: 'Snow clears in May while October brings the first snows.' }])).toContain('disparateNamed');
    expect(scanStructure([{ months: [4, 9, 10], text: 'Skies are very clear and the core is up for only part of the night.' }])).not.toContain('disparateNamed');
    expect(scanStructure([{ months: [3, 9], text: 'Spring brings more cloud.' }])).toContain('disparateNamed');
    expect(scanStructure([{ months: [3, 9, 10], text: 'These transition months bring increasing clouds.' }])).toContain('disparateNamed');
    expect(scanStructure([{ months: [11, 12, 1, 2], text: 'Winter brings long nights.' }])).not.toContain('disparateNamed');
  });
  it('flags a group whose scores differ by more than 1.5', () => {
    const scores = [5.2, 5.1, 5.6, 6.9, 8.6, 8.4, 8.3, 8.2, 8.4, 8.7, 6.1, 5.4];
    expect(scanStructure([{ months: [11, 12, 1, 2, 3, 4], text: 'x' }], scores)).toContain('wideGroup');
    expect(scanStructure([{ months: [11, 12, 1, 2, 3], text: 'x' }], scores)).not.toContain('wideGroup');
    // 0.5 to 1.5: only unexpected curves are flagged
    const s2 = [7, 7.3, 7.7, 8, 8, 8, 8, 8, 8, 8, 7.8, 7.2]; // jan to mar a smooth climb of 0.7
    expect(scanStructure([{ months: [1, 2, 3], text: 'x' }], s2)).not.toContain('splitConsider');
    const s3 = [7.5, 7, 7.9, 8, 8, 8, 8, 8, 8, 8, 8, 8]; // a dip in the middle
    expect(scanStructure([{ months: [1, 2, 3], text: 'x' }], s3)).toContain('splitConsider');
    expect(scanStructure([{ months: [1, 2, 3], text: 'x' }], [6, 6.6, 7.2, 8, 8, 8, 8, 8, 8, 8, 8, 8])).toContain('splitConsider'); // smooth but 1.2 apart
  });
  it('flags a blurb that groups months that are not neighbors', () => {
    expect(scanStructure([{ months: [3, 4, 9], text: 'Clear nights.' }], undefined)).toContain('nonNeighbors');
    expect(scanStructure([{ months: [11, 12, 1, 2], text: 'Clear nights.' }], undefined)).not.toContain('nonNeighbors');
  });
  it('flags a blurb that talks about its group instead of speaking as if for one month', () => {
    expect(scanStructure([{ months: [11, 12, 1, 2], text: 'These are the wettest months, and the city often floods.' }], undefined)).toContain('groupTalk'); // the owner's Venice example, 14 Nov 2026 (wettest months)
    expect(scanStructure([{ months: [11, 12, 1, 2], text: 'From November to February the squares flood.' }], undefined)).toContain('groupTalk');
    expect(scanStructure([{ months: [3, 4], text: 'The cloud thins out compared with deep winter, a quiet stretch.' }], undefined)).not.toContain('groupTalk');
    expect(scanStructure([{ months: [12], text: 'December brings the first snow.' }], undefined)).not.toContain('groupTalk'); // a single month may be named
    expect(scanStructure([{ months: [11, 12, 1, 2], text: 'High water often floods low-lying areas and fog is common.' }], undefined)).not.toContain('groupTalk');
  });
  it('flags saying what a place is not', () => {
    const hits = (t: string) => scanText(t, []);
    expect(hits("Venice's scenery is entirely urban and aquatic, defined by its canals rather than natural landscapes.")).toContain('notKnownFor'); // rather than natural landscapes
    expect(hits('The city is not known for beaches.')).toContain('notKnownFor');
    expect(hits("Venice's scenery is defined by its canals, lagoons, and historic architecture.")).not.toContain('notKnownFor');
  });
  it('the new text rules catch the owner\'s examples', () => {
    expect(scanText('Pool decks remain fully accessible.', [])).toContain('accessibleFiller');
    expect(scanText('The region lacks natural beaches.', [])).toContain('lacks');
    expect(scanText('There is no true night in June.', [], { sky: true })).toContain('trueNight');
  });
});

describe('light interests are implied, not named (owner, 15 Nov 2026)', () => {
  it('flags the word sunbathing (and verdicts built on it) and "scenic landscapes" only when casual is on', () => {
    expect(scanText('Sedona offers sunbathing primarily through its resort pools.', [], { casual: true })).toContain('interestNamed');
    expect(scanText('Winter is cold. Sunbathing is generally out of the question.', [], { casual: true })).toContain('interestNamed');
    expect(scanText('Aruba is a premier destination for sunbathing, known for its sunshine.', [], { casual: true })).toContain('interestNamed');
    expect(scanText('Fine overview.', ['Highs only reach the 50s, too cold for sunbathing, though the days are lengthening.'], { casual: true })).toContain('interestNamed');
    expect(scanText('June is marginal sunbathing weather.', [], { casual: true })).toContain('interestNamed');
    expect(scanText('Visitors come for the best scenic landscapes in the region.', [], { casual: true })).toContain('interestNamed');
  });
  it('lets plain descriptions through, and ignores other interests', () => {
    expect(scanText('Winter highs in the 50s and low 60s mean the air is too cold to lie out comfortably.', [], { casual: true })).not.toContain('interestNamed');
    expect(scanText('Sedona has numerous resort pools set against the red rocks.', [], { casual: true })).not.toContain('interestNamed');
    expect(scanText('Sunbathing is popular here.', [])).not.toContain('interestNamed');
  });
});

describe('an overview does not end with a recap sentence (owner, 16 Nov 2026)', () => {
  const badlands = 'The region contrasts the sharply eroded, banded buttes of the Badlands with the dark, pine-covered granite peaks of the Black Hills. Scenic drives such as the Needles Highway and Badlands Loop Road navigate narrow rock tunnels, steep canyons, and vast prairie overlooks. The landscapes range from dry, colorful desert pinnacles to dense mountain forests.';
  it('flags a closing sentence that only restates what the overview already said', () => {
    expect(scanText(badlands, [])).toContain('recap');
    expect(scanText('Fjords cut deep into the coast. Waterfalls drop from the cliffs. Overall, the scenery is a mix of water and rock.', [])).toContain('recap');
  });
  it('lets a closing sentence that adds a new fact through, and short overviews', () => {
    expect(scanText('The region has sharply eroded buttes. Scenic drives such as the Needles Highway pass through narrow rock tunnels. Mount Rushmore sits in the Black Hills.', [])).not.toContain('recap');
    expect(scanText('Granite cliffs rise above the valley. The landscapes range from dry to green.', [])).not.toContain('recap');
  });
});

describe('stargazing wording follows the sky, not a guess (owner, 16 Nov 2026, Practice Batch Three)', () => {
  const ladakh = 'The high passes open, allowing access to the darkest skies. The Milky Way\'s bright core is well placed, though nights are short and moderate cloud can occasionally obscure the view.';
  it('never talks about the length of the night closer to the equator than Seattle', () => {
    expect(scanSky('Fine overview.', [{ months: [5, 6, 7], text: ladakh }], 34.1)).toContain('nightLengthNearEquator');
    expect(scanSky('Fine overview.', [{ months: [5, 6, 7], text: ladakh }], 66.5)).not.toContain('nightLengthNearEquator');
    expect(scanSky('Long nights suit the high deserts.', [], -22)).toContain('nightLengthNearEquator');
  });
  it('does not say when in the evening the Milky Way can be seen', () => {
    expect(scanText('Fine.', ['The skies are very clear. The Milky Way is visible early in the evening.'], { sky: true })).toContain('milkyWayTime');
    expect(scanText('Fine.', ['The bright core of the Milky Way is up in the small hours.'], { sky: true })).toContain('milkyWayTime');
    expect(scanText('Fine.', ['The bright core of the Milky Way is well placed.'], { sky: true })).not.toContain('milkyWayTime');
  });
  it('keeps months with different skies in different blurbs and does not overstate a month where most stars still show', () => {
    const sval = 78.2;
    expect(scanSky('Fine.', [{ months: [4, 5, 6, 7, 8], text: 'The midnight sun and all-night twilight mean the sky never gets dark enough to see a star.' }], sval)).toContain('skyBandMix');
    expect(scanSky('Fine.', [{ months: [4], text: 'Twilight lasts all night, so no star shows.' }, { months: [5, 6, 7, 8], text: 'The sun stays up all night, so no star shows.' }], sval)).not.toContain('skyBandMix');
    expect(scanSky('Fine.', [{ months: [3], text: 'The sky never gets fully dark as the sun stays closer to the horizon, but most stars are still visible when the clouds break.' }], sval)).toContain('neverDarkOverstated');
    expect(scanSky('Fine.', [{ months: [3], text: 'Twilight lingers and the faintest stars are lost, but most stars still show when the clouds break.' }], sval)).not.toContain('neverDarkOverstated');
  });
});

describe('a shared blurb describes one condition, not a change (owner, 17 Nov 2026, Bordeaux)', () => {
  it('flags sequence wording inside a blurb that covers several months', () => {
    const bordeaux = 'The vineyards of the Médoc fill in with green foliage, eventually turning gold and red by early autumn. The water mirror at the Place de la Bourse is active, reflecting the grand architecture along the Garonne river.';
    expect(scanStructure([{ months: [4, 5, 6, 7, 8, 9, 10], text: bordeaux }])).toContain('sequenceWords');
    expect(scanStructure([{ months: [3, 4], text: 'The high trails gradually clear of snow.' }])).toContain('sequenceWords');
    expect(scanStructure([{ months: [6, 7, 8, 9], text: 'The hills turn green and purple with heather by late summer.' }])).toContain('sequenceWords');
  });
  it('lets a single month describe its own change, and ordinary times of day through', () => {
    expect(scanStructure([{ months: [10], text: 'The vine leaves turn gold and red, and the grapes are gradually picked.' }])).not.toContain('sequenceWords');
    expect(scanStructure([{ months: [4, 5, 6], text: 'Coastal fog is common in the mornings, often burning off by midday.' }])).not.toContain('sequenceWords');
  });
});

describe('season activities in one blurb (Bend & Crater Lake, 15 Dec 2026)', () => {
  const all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  it('flags "hikers and skiers" in a blurb that covers the whole year', () => {
    expect(scanStructure([{ months: all, text: 'Day spas in Bend focus on sports massages and facials for hikers and skiers, and resort spas have relaxation lounges.' }])).toContain('mixedSeasonActivities');
  });
  it('lets a winter blurb name skiers and a summer blurb name hikers', () => {
    expect(scanStructure([{ months: [12, 1, 2, 3, 4, 5], text: 'Day spas focus on sports massages for skiers.' }, { months: [6, 7, 8, 9, 10, 11], text: 'Day spas focus on sports massages for hikers.' }])).not.toContain('mixedSeasonActivities');
  });
});

describe('"reopen" in a shared blurb (Dolomites, 15 Dec 2026)', () => {
  it('flags resorts that "reopen" across June to September', () => {
    expect(scanStructure([{ months: [6, 7, 8, 9], text: 'Wellness resorts reopen; warm weather makes saunas less inviting, but the outdoor pools are pleasant.' }])).toContain('sequenceWords');
  });
  it('lets his rewrite and a single month through', () => {
    expect(scanStructure([{ months: [6, 7, 8, 9], text: 'Wellness resorts are open, and outdoor pools are pleasant.' }])).not.toContain('sequenceWords');
    expect(scanStructure([{ months: [6], text: 'Wellness resorts reopen for the summer.' }])).not.toContain('sequenceWords');
  });
});

describe('wine treatments played down (Bordeaux and Mendoza, 15 Dec 2026)', () => {
  it('flags vinotherapy and spas that work wine into their treatments', () => {
    expect(scanText('Bordeaux is known for vinotherapy, grape-based treatments at day spas and vineyard resorts.', [])).toContain('wineGimmick');
    expect(scanText('Mendoza is known for wellness resorts and day spas that work wine into their treatments, at vineyard lodges and in the city.', [])).toContain('wineGimmick');
  });
  it('flags Prague led by its beer spas', () => {
    expect(scanText('Prague is known for its beer spas, where visitors soak in wooden tubs with hops and malt.', [])).toContain('wineGimmick');
  });
  it('lets a passing mention through', () => {
    expect(scanText('Prague has day spas and clinical wellness facilities. The city also has beer spas, where visitors soak in wooden tubs with hops and malt.', [])).not.toContain('wineGimmick');
    expect(scanText('Bordeaux has day spas for massage, a few hammams, and spa hotels in the vineyards, some of which use grape extracts in their treatments.', [])).not.toContain('wineGimmick');
  });
});

describe('flat all year (Scenic Landscapes, 18 Nov 2026)', () => {
  it('flags Death Valley, Dubai, Kruger and London as scored flat in all twelve months', () => {
    expect(flatAllYear(Array(12).fill(9.5))).toBe(true); // Death Valley before the fix
    expect(flatAllYear(Array(12).fill(8.2))).toBe(true); // Dubai before the fix
    expect(flatAllYear(Array(12).fill(4.8))).toBe(true); // Kruger before the fix
    expect(flatAllYear(Array(12).fill(6))).toBe(true); // London before the fix
  });
  it('does not flag a curve or a closed place', () => {
    expect(flatAllYear([9.4, 9.5, 9.5, 9.1, 8.4, 7.6, 7.1, 7.3, 8.0, 8.9, 9.3, 9.4])).toBe(false);
    expect(flatAllYear(Array(12).fill(0))).toBe(false);
  });
});

describe('place is the subject, and sentences make sense (Scenic Landscapes, 18 Nov 2026)', () => {
  it('flags "Northern Ireland\u2019s scenery is known for" and the same with landscape or views', () => {
    expect(scanText('Northern Ireland\u2019s scenery is known for its dramatic coastline, anchored by the Giant\u2019s Causeway.', [], { casual: true })).toContain('sceneryKnownFor');
    expect(scanText('The landscape is known for towering sandstone cliffs.', [], { casual: true })).toContain('sceneryKnownFor');
    expect(scanText('The coastal scenery of Fife is known for rugged shorelines.', [], { casual: true })).toContain('sceneryKnownFor');
  });
  it('does not flag the place as the subject, or a scenery sentence about timing', () => {
    expect(scanText('Northern Ireland is known for its dramatic coastline, anchored by the Giant\u2019s Causeway.', [], { casual: true })).not.toContain('sceneryKnownFor');
    expect(scanText('The scenery is best viewed during the drier months.', [], { casual: true })).not.toContain('sceneryKnownFor');
  });
  it('flags the rocky coves of Point Lobos put inland, and not a correct sentence', () => {
    expect(scanText('Inland, the scenery shifts to dense groves of coastal redwoods and the rocky coves of Point Lobos.', [])).toContain('inlandCoast');
    expect(scanText('Point Lobos adds rocky coves near Monterey, and inland, dense groves of coastal redwoods fill the canyons.', [])).not.toContain('inlandCoast');
  });
});

describe('the word "offer" (W39)', () => {
  it('offer is allowed in sunbathing and scenic texts and still flagged for other interests', () => {
    expect(offerAllowed('sunbathing')).toBe(true);
    expect(offerAllowed('scenicLandscapes')).toBe(true);
    expect(offerAllowed('spaWellness')).toBe(true); // 15 Dec 2026: "I'm ok with offers for this one."
    expect(offerAllowed('fineDining')).toBe(false);
    expect(scanText('The island offers quiet shores.', [], { offerOk: true })).not.toContain('offers');
    expect(scanText('The island offers quiet shores.', [], { offerOk: false })).toContain('offers');
  });
});

describe('stargazing texts: the core, good-with-bad, and clear-sky claims (owner, 26 Nov 2026, Amsterdam, Aruba, Argentine Lake District, Acadia)', () => {
  const scoresAmsterdam = [2.5, 2.6, 2.8, 2.3, 1.4, 2, 1.9, 2.6, 3.1, 2.7, 2.5, 2.4];
  const scoresAruba = [5.8, 6.2, 5.5, 4.5, 4.2, 4.3, 5.4, 5.5, 4.8, 4.6, 4, 5.3];
  it('does not mention the bright core of the Milky Way for a place whose best month scores under 6', () => {
    expect(scanSky('The Milky Way\'s bright core is well placed from March to October.', [], 52.4, { scores: scoresAmsterdam })).toContain('coreWeakPlace');
    expect(scanSky('Fine.', [{ months: [6, 7], text: 'Twilight lingers all night, but most stars still show. The Milky Way\'s bright core is well placed.' }], 52.4, { scores: scoresAmsterdam })).toContain('coreWeakPlace');
    expect(scanSky('Fine.', [{ months: [6, 7], text: 'Clear nights are the norm.' }], 52.4, { scores: scoresAmsterdam })).not.toContain('coreWeakPlace');
    expect(scanSky('The Milky Way\'s bright core is well placed from May to August.', [], 40, { scores: [3, 5, 6.5, 7, 8, 8.4, 8, 7, 6, 5, 4, 3] })).not.toContain('coreWeakPlace');
  });
  it('also leaves the core out where the overview itself calls the stargazing modest and the best month is under 6.5', () => {
    expect(coreNotWelcome('Aruba has modest stargazing opportunities away from the bright resort areas.', scoresAruba)).toBe(true);
    expect(coreNotWelcome('Aruba has dark skies away from the bright resort areas.', scoresAruba)).toBe(false);
    expect(coreNotWelcome('Kerala has modest stargazing opportunities.', [3, 5, 7.1, 6, 5, 4, 3, 3, 3, 4, 5, 6])).toBe(false);
  });
  it('says a good and a bad thing about the sky in one sentence, never as two', () => {
    expect(goodBadApart('Clear nights are uncommon. The Milky Way\'s bright core is well placed.')).toBe(true); // the owner\'s Argentine Lake District example
    expect(goodBadApart('The Milky Way\'s bright core is well placed, but clear nights are uncommon.')).toBe(false);
    expect(goodBadApart('Clear nights outnumber cloudy ones. The Milky Way\'s bright core is not up at night.')).toBe(true);
    expect(goodBadApart('Clear nights outnumber cloudy ones, but the Milky Way\'s bright core is not up at night.')).toBe(false);
    expect(goodBadApart('Cloud covers the sky on most nights, and clear spells are brief. The Milky Way\'s bright core is not up at night.')).toBe(false); // both bad: two plain sentences are fine
    expect(scanSky('Fine.', [{ months: [5, 6, 7], text: 'Clear nights are uncommon. The Milky Way\'s bright core is well placed.' }], 40)).toContain('goodBadApart');
    expect(goodBadApart('Skies are mostly clear, though some clouds may appear. The Milky Way\'s bright core is not up at night.')).toBe(false); // the sentence already says both
    expect(goodBadApart('Skies are at their clearest. The Milky Way\'s bright core is well placed, but cloud gets in the way on many nights.')).toBe(false); // joined already
    expect(goodBadApart('The air is mostly clear. Temperatures at the summit are cold. The Milky Way\'s bright core is not up at night.')).toBe(false); // not next to each other
    expect(scanText('Fine.', ['Clear views remain inconsistent.'])).not.toContain('filler'); // "inconsistent" is not "consistent" filler
  });
  it('never lets an overview claim clear skies where fewer than 55 percent of the nights in the best months are clear', () => {
    const acadia = 'The best conditions are in the fall when the skies are darkest and mostly clear.';
    expect(scanSky(acadia, [], 44.3, { peakClearPct: 31 })).toContain('overviewClearClaim');
    expect(scanSky(acadia, [], 44.3, { peakClearPct: 70 })).not.toContain('overviewClearClaim');
    expect(scanSky('The best conditions are in the fall, when the skies are darkest.', [], 44.3, { peakClearPct: 31 })).not.toContain('overviewClearClaim');
    expect(peakMonthsClearPct([10, 10, 10, 10, 10, 10, 10, 10, 30, 32, 31, 10], [1, 1, 1, 1, 1, 1, 1, 1, 7.1, 7.3, 7, 1])).toBeCloseTo(31);
  });
  it('mentions the core in the month blurbs when the overview says when it is well placed (owner, Atacama)', () => {
    const ov = 'The best conditions run from May to August, when the bright core of the galaxy is well placed.';
    expect(scanSky(ov, [{ months: [5, 6, 7, 8], text: 'Clear nights are the norm.' }], -23.5)).toContain('coreOnlyInOverview');
    expect(scanSky(ov, [{ months: [5, 6, 7, 8], text: 'Clear nights are the norm, and the Milky Way\'s bright core is well placed.' }], -23.5)).not.toContain('coreOnlyInOverview');
  });
  it('does not claim the bright core for months when the sky stays in twilight all night (owner, Banff)', () => {
    expect(scanSky('Fine.', [{ months: [6, 7], text: 'Twilight lingers all night, but most stars still show. The Milky Way\'s bright core is well placed.' }], 51.2)).toContain('coreInTwilight');
    expect(scanSky('Fine.', [{ months: [9], text: 'Clear nights are the norm. The Milky Way\'s bright core is well placed.' }], 51.2)).not.toContain('coreInTwilight');
  });
});

describe('an editor reads every blurb (owner, 27 Nov 2026, after Chiapas)', () => {
  it('catches broken wording a word-matching scanner cannot see, each one taken from a draft that shipped', () => {
    expect(editorialGlitches('Cloud cover is heavier significantly as the wet season approaches.')).toContain('doubledComparative'); // Assam, Great Barrier Reef, Costa Rica
    expect(editorialGlitches('The skies are clearer slightly, providing better conditions.')).toContain('doubledComparative'); // Sardinia
    expect(editorialGlitches('Finding a clear night to see it is difficult.')).toContain('clausePointsNowhere'); // Sri Lanka
    expect(editorialGlitches('Clear skies. It is not up at night during the winter.')).toContain('clausePointsNowhere'); // Seoul
    expect(editorialGlitches('This is the good stargazing of the year, though not every night is clear.')).toContain('brokenPhrase'); // Charleston and nine more
    expect(editorialGlitches('Late skies are often clear, though wildfire smoke can drift in.')).toContain('brokenPhrase'); // Banff
    expect(editorialGlitches('However, the skies are clearing up for summer.')).toContain('danglingConnector'); // Amalfi Coast
    expect(editorialGlitches('Clouds are common, clear nights provide excellent conditions for stargazing.')).toContain('commaSplice'); // Tasmania
    expect(editorialGlitches('Heavy clouds are lighter, offering better chances to see the stars.')).toContain('oxymoron'); // Hong Kong
    expect(editorialGlitches('Clouds are heavier.')).toContain('bareComparative'); // Chilean Lake District, March: "heavier than what?"
    expect(editorialGlitches('The skies are clearer.')).toContain('bareComparative'); // Chilean Lake District, October
  });
  it('leaves well written blurbs alone', () => {
    expect(editorialGlitches('Heavy cloud makes finding a clear sky hard.')).toEqual([]);
    expect(editorialGlitches('Clouds begin to increase.')).toEqual([]); // a change word in a month that stands alone is fine (owner, 27 Nov 2026)
    expect(editorialGlitches('Skies start to clear.')).toEqual([]);
    expect(editorialGlitches('Skies are clearer than in the wet season.')).toEqual([]);
    expect(editorialGlitches('Skies are fairly clear, though high passes may still be blocked by snow.')).toEqual([]);
    expect(editorialGlitches('The Milky Way core is well placed, but clouds are common.')).toEqual([]);
    expect(editorialGlitches('Clouds are common, but clear nights provide excellent conditions for stargazing.')).toEqual([]);
    expect(editorialGlitches('Skies are clear enough to see the Milky Way against the dark sky.')).toEqual([]);
  });
});

describe('a drive time needs a starting point unless the place is one city (owner, 27 Nov 2026, Colombian Andes and Caribbean)', () => {
  it('flags a drive time with no starting point for a region, country or coast', () => {
    expect(driveTimeNeedsAnchor('The Colombian Andes have dark rural skies away from the cities, in the best spots within a couple of hours\' drive.', 'region')).toBe(true);
    expect(driveTimeNeedsAnchor('The best skies within a couple of hours\' drive reach a moderate darkness.', 'coastal_area')).toBe(true);
    expect(driveTimeNeedsAnchor('The best skies within a couple of hours\' drive reach a very dark level.', 'region')).toBe(true);
  });
  it('accepts a named starting point, and any drive time for a single city', () => {
    expect(driveTimeNeedsAnchor('The Caucasus Mountains offer very dark skies within a couple of hours\' drive from Tbilisi.', 'region')).toBe(false);
    expect(driveTimeNeedsAnchor('Cambodia has rural skies that get quite dark away from the cities, within a couple of hours\' drive.', 'country')).toBe(false);
    expect(driveTimeNeedsAnchor('Darker skies can be found within a two-hour drive.', 'city')).toBe(false);
    expect(driveTimeNeedsAnchor('The sky is fully dark for a couple of hours each night.', 'region')).toBe(false);
  });
  it('catches the phrases that make a text read as machine-written', () => {
    expect(aiTellPhrases('Mostly clear skies provide excellent stargazing conditions.')).toContain('brochureVerb');
    expect(aiTellPhrases('Heavy clouds often block the view, but clear nights reveal a very dark sky.')).toContain('reveals');
    expect(aiTellPhrases('Mostly clear skies make this the best time to look up.')).toContain('lookUp');
    expect(aiTellPhrases('The window of full darkness is very brief.')).toContain('darkWindow');
    expect(aiTellPhrases('Cloud covers most nights, so a clear night is a bonus.')).toContain('clearBonus');
    expect(aiTellPhrases('Cloud is common, so stargazing is hit and miss.')).toContain('patchy');
    expect(aiTellPhrases('Cloud gets in the way on many nights.')).toContain('inTheWay');
    expect(aiTellPhrases('Heavy cloud cover dominates the night sky.')).toContain('dominates');
    expect(aiTellPhrases('The sky is dark enough to see countless stars.')).toContain('hype');
    expect(aiTellPhrases('Fiji offers very dark skies, making it a strong destination for stargazing.')).toContain('strongDestination');
    expect(aiTellPhrases('Churchill has very dark skies, good when the weather cooperates.')).toContain('weatherCooperates');
    expect(aiTellPhrases('Clear nights provide excellent conditions for stargazing.')).toEqual(expect.arrayContaining(['brochureVerb', 'conditionsFor']));
    expect(aiTellPhrases('Visitors can see the Milky Way from the dunes.')).toContain('visitorsCan');
  });
  it('catches "dark rural skies" and a certified dark-sky place that is not named', () => {
    expect(aiTellPhrases("The region's best skies are dark rural skies, good for the Milky Way.")).toContain('darkRural');
    expect(aiTellPhrases('The best stargazing is at the Cabo Rojo salt flats, where the sky is dark and rural.')).toContain('darkRural');
    expect(aiTellPhrases('Guilin and Yangshuo offer rural skies where the karst peaks frame the stars.')).toContain('darkRural');
    expect(aiTellPhrases('The best stargazing is found in the rural hills, where the sky is dark enough to see the Milky Way.')).not.toContain('darkRural');
    expect(darkSkyUnnamed('The area includes a certified dark-sky place.')).toHaveLength(1);
    expect(darkSkyUnnamed('Texas Hill Country has very dark skies, with several certified dark-sky parks.')).toHaveLength(1);
    expect(darkSkyUnnamed('Cornwall is home to certified dark-sky areas like Bodmin Moor.')).toEqual([]);
    expect(darkSkyUnnamed('Davagh Forest has a certified dark-sky park and observatory.')).toEqual([]);
    expect(darkSkyUnnamed('Jelsa, on the island of Hvar, is a certified International Dark Sky Community.')).toEqual([]);
  });
  it('catches a drive time that gives no real distance', () => {
    expect(vagueDriveTime("Amsterdam's city sky is washed out, but darker areas can be reached within a couple of hours' drive.")).not.toEqual([]);
    expect(vagueDriveTime('Darker skies can be found within a two-hour drive.')).not.toEqual([]);
    expect(vagueDriveTime('Skies are very dark a short drive from the resorts.')).not.toEqual([]);
    expect(vagueDriveTime('Darker skies can be reached about two hours away by car.')).not.toEqual([]);
    expect(vagueDriveTime('The Cederberg is a few hours\' drive inland.')).not.toEqual([]);
    expect(vagueDriveTime('Westhavelland Dark Sky Reserve is about 75 minutes west of Berlin by car.')).toEqual([]);
    expect(vagueDriveTime('Mont-Mégantic is about 2.5 hours from Montreal.')).toEqual([]);
    expect(vagueDriveTime('The sky is fully dark for a couple of hours each night.')).toEqual([]);
  });
  it('finds a measured travel time or distance, and not the length of the dark', () => {
    expect(travelMeasure('Lauwersmeer National Park is about 2 hours northeast.')).not.toEqual([]);
    expect(travelMeasure('Montauk is about 120 miles east of the city.')).not.toEqual([]);
    expect(travelMeasure('Kozushima is reached by a 4-hour boat ride or a 30-minute flight.')).toHaveLength(2);
    expect(travelMeasure('Sian Ka\'an is about 30 minutes from Tulum and 1 to 1.5 hours from Playa del Carmen.')).toHaveLength(2);
    expect(travelMeasure('The sky is fully dark for nine hours each night, and 9 hours of true darkness.')).toEqual([]);
    expect(travelMeasure('Cambodia has rural skies that get quite dark away from the cities.')).toEqual([]);
  });
  it('flags a city whose dark skies are somewhere else when its peak is above 5', () => {
    expect(cityOutsideSkyPeakTooHigh("Rome's city lights wash out the night sky. Campo Imperatore, about 2 hours east, has much darker skies.", 'city', false, 5.5)).toBe(true);
    expect(cityOutsideSkyPeakTooHigh("Rome's city lights wash out the night sky. Campo Imperatore, about 2 hours east, has much darker skies.", 'city', false, 5.0)).toBe(false);
    expect(cityOutsideSkyPeakTooHigh('The coast around Nice is too bright, but the Mercantour reserve is nearby and much darker.', 'coastal_area', true, 6.5)).toBe(false);
    expect(cityOutsideSkyPeakTooHigh('The city is too bright for stargazing, but the Cederberg, about 2.5 hours north, is dark enough to see the Milky Way.', 'city', false, 8.5)).toBe(true);
    expect(cityOutsideSkyPeakTooHigh('Athens is washed out by city lights, but darker skies start at Cape Sounion, about an hour southeast.', 'city', false, 5.6)).toBe(false);
    expect(travelHours('Montsec is about 95 miles northwest and Montseny just over an hour north.')).toBeGreaterThan(2);
    expect(cityOutsideSkyPeakTooHigh('The Okavango Delta has some of the darkest skies in the world.', 'region', false, 9.8)).toBe(false);
    expect(cityOutsideSkyPeakTooHigh("Mendoza's high altitude and dry climate suit stargazing just outside the city.", 'city', false, 8.9)).toBe(false);
  });
  it('lowers the score a hair at one hour, a bit at an hour and a half, and not at all at thirty minutes', () => {
    expect(distanceScoreFactor(0.5)).toBe(1);
    expect(distanceScoreFactor(0.25)).toBe(1);
    expect(distanceScoreFactor(1)).toBeCloseTo(0.97, 5);
    expect(distanceScoreFactor(1.5)).toBeCloseTo(0.9, 5);
    expect(distanceScoreFactor(1.25)).toBeLessThan(0.97);
    expect(distanceScoreFactor(1.25)).toBeGreaterThan(0.9);
  });
  it('asks for an explanation when the Magellanic Clouds are named', () => {
    expect(unexplainedAstroTerm('Dense star fields and the Magellanic Clouds show.')).toEqual(['Magellanic Clouds']);
    expect(unexplainedAstroTerm('The Magellanic Clouds, two small neighboring galaxies, show.')).toEqual([]);
    expect(unexplainedAstroTerm('Cloud cover is moderate and the Milky Way shows.')).toEqual([]);
  });
  it('leaves plain wording alone', () => {
    expect(aiTellPhrases('Cloud covers most nights, so a clear one is worth waiting for.')).toEqual([]);
    expect(aiTellPhrases('The nights are long and dark, but heavy cloud often hides the stars.')).toEqual([]);
    expect(aiTellPhrases('The Kyzylkum Desert around Samarkand and Bukhara has very dark skies within a couple of hours\' drive.')).toEqual([]);
    expect(aiTellPhrases('Skies are fairly clear, with good chances to see the stars.')).toEqual([]);
  });

  it('catches a baggy blurb that says the weather twice and pads it (W59, Bavaria & Munich)', () => {
    const bad = 'Cold weather makes the outdoor heated thermal pools and traditional saunas especially appealing. Highs stay in the 30s and 40s, providing a sharp, refreshing contrast to the hot mineral water.';
    const hers = 'Highs in the 30s and 40s add to the draw of the outdoor heated thermal pools and traditional saunas.';
    const hits = scanText('', [bad]);
    expect(hits).toContain('paddingPhrase');
    expect(hits).toContain('weatherTwice');
    expect(scanText('', [hers])).not.toContain('paddingPhrase');
    expect(scanText('', [hers])).not.toContain('weatherTwice');
    expect(scanText('', ['Cooling autumn air brings highs back down to the 50s and 60s, renewing the appeal of hot mineral soaking.'])).toContain('paddingPhrase');
    expect(scanText('', ['Monsoon rain closes the open-air pavilions. Hotel spas move treatments indoors.'])).not.toContain('weatherTwice');
  });

  it('catches flowery filler (W55)', () => {
    expect(scanText('Visitors can find day spas and massage studios in Bar Harbor, providing relaxation after hiking or exploring the coast.', [])).toContain('fluffFiller');
    expect(scanText('While traditional thermal bathing culture is limited, the region excels in multi-day wellness retreats.', [])).toContain('fluffFiller');
    expect(scanText('The coastal setting provides a relaxing backdrop for treatments.', [])).toContain('fluffFiller');
    expect(scanText('Visitors book treatments ranging from traditional massages to modern therapies in urban settings.', [])).toContain('fluffFiller');
    expect(scanText('Visitors can find day spas and massage studios in Bar Harbor, and a few local hotels also feature small spa facilities.', [])).not.toContain('fluffFiller');
    expect(scanText('A few modest wellness hotels and small-scale bathhouses provide indoor relaxation spaces.', [])).not.toContain('fluffFiller');
  });

  it('catches retreat used for a hotel or a place (W56)', () => {
    expect(scanText('A few local hotels operate modest wellness retreats with standard treatments.', [])).toContain('retreatWord');
    expect(scanText('As the towns quiet down before winter, several spa hotels shut their doors, limiting the available retreat and massage options.', [])).toContain('retreatWord');
    expect(scanText('Day spas provide a quiet retreat from the busy streets.', [])).toContain('retreatWord');
    expect(scanText('Visitors can retreat to countryside spa hotels.', [])).toContain('retreatWord');
    expect(scanText('The region excels in multi-day wellness retreats focused on fitness, detox, and relaxation by the ocean.', [])).not.toContain('retreatWord');
    expect(scanText('A few local hotels offer massage and wellness treatments.', [])).not.toContain('retreatWord');
  });

  it('catches a closing line that restates the text (W57)', () => {
    expect(scanText('Day spas operate in the towns. The focus is on relaxation alongside coastal getaways.', [])).toContain('focusRestate');
    expect(scanText('Masserie house spa resorts. The region focuses on resort-style pampering.', [])).toContain('focusRestate');
    expect(scanText('Athens has a modest spa scene of day spas, hotel spas and independent wellness centers in the city center, offering massages and relaxation treatments.', [])).not.toContain('focusRestate');
  });

  it('catches what a place does not have (W06)', () => {
    expect(scanText('While thermal bathing is not a local tradition, the sheer volume of massage therapies makes it a global standout.', [])).toContain('absentThings');
    expect(scanText('There are no thermal bathing traditions or dedicated wellness resorts here, though a few hotels provide basic spa services.', [])).toContain('absentThings');
    expect(scanText('A handful of coastal wellness resorts offer dedicated spa stays, while traditional thermal baths and clinical cure facilities are less common here.', [])).toContain('absentThings');
    expect(scanText('While thermal baths and dedicated wellness resorts are less common, the city\'s clinical approach offers a focused path to rejuvenation.', [])).toContain('absentThings');
    expect(scanText('While natural hot springs exist on the island, built thermal bathing culture is minimal.', [])).toContain('absentThings');
    expect(scanText('Traditional thermal bathing and clinical wellness are not part of the local culture.', [])).toContain('absentThings');
    expect(scanText('While traditional thermal bathing is modest, many resorts feature extensive hydrotherapy circuits.', [])).toContain('absentThings');
    expect(scanText('A few eco-lodges offer simple relaxation treatments, but wellness is not a primary reason to visit.', [])).toContain('absentThings');
    expect(scanText('Bangkok is a major destination for day spas and traditional Thai massage.', [])).not.toContain('absentThings');
    expect(scanText('Ladakh has a modest wellness scene, primarily focused on basic massage services.', [])).not.toContain('absentThings');
  });
});
