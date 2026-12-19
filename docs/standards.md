# Standards for content work

Generated from `src/lib/authoring/standards.ts` by `npx tsx scripts/build-standards-doc.ts`. Edit the registry, not this file (a test fails if they differ).

This is the one list of the owner's rules. Read it before authoring, reviewing or reporting on content. Each rule has his words and the date, the level he reads it at, and how it is enforced: named checks that exist in the repo, or JUDGEMENT, meaning no code can decide it and I must state evidence at every hand-off.

**Hand-off rule.** Before showing the owner anything, run `PLACE_ROWS_SNAPSHOT=1 npx tsx scripts/standards-report.ts --results=<file>`, paste what it finds worst-first, and answer every judgement standard it lists. Say what was not checked.

**Correction rule.** When the owner corrects something, in the same turn: add or change the standard here, add his example as a failing test, make a check fail on it, then fix it. If it cannot be a check, it is a judgement standard with the evidence I must give.

## A cell (one place, one interest)

Judged on each cell separately. A batch total can look fine while a single cell is wrong.

### S01. Last digits are used evenly, in each cell and in each batch on its own

Owner: "Each last digit should turn up about 10%... a string of .5s followed by a different string of .5s is what looks artificial" (3 Oct, 11 Oct 2026); "UGH why am I having to explain this over and over" (13 Nov 2026). A cell is clumped when more than 40% of its distinct runs end in .0 or .5 (confirmed 14 Nov 2026); a flat stretch is fine at any value; zeros and 10s do not count. Scope (14 Nov 2026): judge new Gemini batches; do not go repairing other live scores, especially for interests Gemini has not authored. Peaks (24 Nov 2026): "you cant figure out that i have told you dozens of times to stop giving me/allowing an excess of whole, round numbers, and then you go and turn a whole bunch of peaks into exclusively whole, round numbers?" A sweep had rescaled eight cells to a peak of exactly 6.0, 5.0 or 4.0, in a batch whose peaks were already one in five whole. Never set a peak, a target or a rating-driven score to a round number; the peaks of a batch are judged on their own (at most 13% whole, from 0.5 up to 10).

Enforced by checks: `src/lib/gemini/clump.ts::checkPeaks`, `tests/gemini/peak-digits.test.ts::peaks of a batch are not clumped on whole numbers`, `src/lib/gemini/clump.ts::checkBatch`, `src/lib/gemini/clump.ts::cellClump`, `scripts/apply-family-text.ts::assertBatchAcceptable`, `tests/gemini/clump.test.ts::DOLOMITES`.

Story and reasons: memory note `feedback_even_tenths_and_liveaboard`.

### S03. A blurb groups only neighboring months, and its scores stay close

Owner: "Above .5 consider splitting, above 1.5 must split; decide based on how expected/natural the curve is" (13 Nov 2026); groups are runs of neighboring months only.

Enforced by scanner rules: `nonNeighbors`, `wideGroup`, `splitConsider`; checks: `src/lib/authoring/groups.ts::groupMonths`, `tests/authoring/rules.test.ts::splitConsider`.

Story and reasons: memory note `feedback_month_blurb_rules`.

### S04. The one-month test: a blurb never names a month it does not cover or calls out something true of only some of its months

Owner: (13 Nov 2026) A reader going in one month of a group must find a blurb that is fully true for that month.

Enforced by scanner rules: `otherMonth`, `partialMonths`, `disparateNamed`.

Story and reasons: memory note `feedback_month_blurb_rules`.

### S05. Month scores follow what a visitor can do; only flat or trough stretches are flat; identical text does not mean identical score

Owner: (9 Oct 2026, 13 Nov 2026) A gradual change shows as a gradual change; indoor interests barely swing; closed months are 0. On Scenic Landscapes (16-18 Nov 2026) he challenged every all-year-flat cell where the look or the comfort of seeing it changes: Algarve ("I would expect a modest swing"), Death Valley ("the weather is extreme, so there should be some seasonal variation"), Dubai ("still too hot to enjoy the scenery or views for part of the year"), Kruger ("greener and prettier right after the rainy season"), London ("more brown and dull in winter") and Churchill ("there must be a bit more of a curve").

Enforced by scanner rules: `severeScore`; checks: `tests/authoring/rules.test.ts::flatAllYear`, `scripts/standards-report.ts::flatAllYear`.

Judgement: For any cell whose scores look odd, say what the text says drives each stretch and whether the scores follow it.

Story and reasons: memory note `feedback_dont_ban_unasked_and_flat_troughs`.

### S10. A score reads as the place's rank among comparable places (a city is judged against cities)

Owner: "If Paris is a 5.5 or whatever, I would think Chicago should be a bit lower... I read 4.6 as middle of the pack when in fact Chicago is more like middle of the pack for cities" (14 Nov 2026).

Judgement: For each new peak, name the nearest already-scored places of the same kind and say where it ranks among them.

Story and reasons: memory note `feedback_prompt_for_review_steps`.

### S06. Ocean surf or beach places are considered for diving; N/A only for murky water or no diving, never "too far"

Owner: "If a place is close enough to the ocean to have a beach or surf score, it is close enough to be considered for a diving score" (24 Oct 2026).

Enforced by checks: `src/lib/truths/truths.ts`.

Story and reasons: memory note `feedback_coast_rule_diving_na`.

### S07. When Gemini or data says N/A and the other says applicable, keep applicable

Owner: "If there is a conflict, always keep the one that isn't NA" (31 Oct 2026).

Judgement: List any cell where an N/A conflicted with applicable data and say I kept it applicable.

Story and reasons: memory note `feedback_na_conflict_keep_applicable`.

### S12. An interest's month is 0 only when none of its kinds can be done; one kind stopping (lifts closing) is not enough

Owner: "what about cross country skiing? that doesnt feel like a zero!" (4 Dec 2026). Skiing months follow every kind of skiing: lifts, cross-country and touring, including spring touring and summer glacier skiing.

Enforced by checks: `scripts/check-ski-months.ts::SUMMER_GLACIER`, `tests/data/ski-months.test.ts`.

Judgement: For any month set to 0, name the kinds of the interest and say why none can be done that month.

Story and reasons: memory note `feedback_zero_means_no_kind`.

### S13. Walking safaris are not hiking: a place whose walking is guided game walks scores Hiking 6.6 or less

Owner: "yes, rescore south luangwa" (5 Dec 2026). South Luangwa scored Hiking 8 from June to September for its walking safaris and came 8th when sorting by Hiking for July; now 6, in line with Kruger & Sabi Sands (5.8) and Victoria Falls & Hwange (6.6).

Enforced by checks: `src/lib/authoring/walking-safari.ts::walkingSafariHits`, `scripts/check-walking-safari-hiking.ts`, `tests/data/walking-safari-hiking.test.ts`.

Judgement: For a new place whose Hiking texts mention walking safaris, say whether it has real trekking too and put it on one of the two lists.

Story and reasons: memory note `feedback_walking_safari_not_hiking`.

### S14. A booking-ahead warning counts only in the months booking matters: the busy months of the interest

Owner: "do your rec" (5 Dec 2026), on Glacier showing "Needs booking ahead" in December. Busy months are the months whose Hiking score is at least 70% of the best month, stored per place as Months booking matters.

Enforced by checks: `src/lib/onboarding/booking-months.ts::bookingMonths`, `scripts/apply-booking-months-dec05.ts`, `tests/scoring/interestMatch.test.ts`.

Judgement: For a place whose permits sell out outside its busy months, say so and set its months by hand.

Story and reasons: memory note `feedback_booking_and_station_highs`.

### S15. The weather band reads afternoon highs from where most visitors are, not a station far below or outside the place

Owner: "do your rec" (5 Dec 2026). Petra & Wadi Rum used Aqaba (July 106 F against Wadi Musa's 86 F); Kruger & Sabi Sands used Mbombela, 3 to 9 F cooler than Skukuza, so January showed "Colder than you want" to someone who wanted Hot.

Enforced by checks: `src/lib/places/climate-highs.ts::bandHighs`, `scripts/data/climate-highs-overrides.json`, `tests/data/climate-highs.test.ts`.

Judgement: For a new place, name the station its highs come from and say whether most visitors stay near it.

Story and reasons: memory note `feedback_booking_and_station_highs`.

### S16. Lush green earns a slight Scenic boost only in the dry months right after the rains, never in the rainy season itself

Owner: "i dont want the actual rainy season to score higher if its considered a worse time to be there. def no monsoons. im really talking about right after the rainy season ... when the landscape is lush but its not very rainy ... would be only a slight score boost" (6 Dec 2026). The first proposal raised Myanmar in August (182 mm at Bagan) by a full point.

Enforced by checks: `src/lib/authoring/green-after-rain.ts::greenBoostProblems`, `scripts/check-green-after-rain.ts`, `tests/data/green-after-rain.test.ts`.

Judgement: For a boosted month, name the climate table and its rainfall, and say why the landscape is green that month. Dry and dusty months are not cut for being brown unless something else makes them worse.

Story and reasons: memory note `feedback_green_after_rain`.

### S17. A count column is 0 when a search confirms none exist, even where the map is thin: thin mapping alone means blank, a confirmed none means 0

Owner: "what if there are no bike shops period? new guinea might have no bike shops and no bike rentals, so rental can be zero, even if new guinea isnt technically NA because you could bring your own bike." (10 Dec 2026, answer mtb-zero). My rule gave rental 0 only where at least 5 bike businesses were mapped, so Papua New Guinea and the Falkland Islands stayed blank although no rental exists there.

Enforced by checks: `tests/data/cycling-mtb-blanks-evidence.test.ts`, `scripts/mtb-blanks-dec10/second_sources.json`.

Judgement: For each place the map left thin, say what was searched (operator, tourism board and travel-guide pages) and either name the businesses found or quote the source that says none exist. Keep the cell blank only when neither is found.

Story and reasons: memory note `feedback_confirmed_none_is_zero`.

### S23. Months that share one month text score alike: at most 0.3 apart. A bigger gap means the text or the scores are wrong; split the text or level the scores

Owner: "OK the blurbs are good but the scores are really bad. See if you can spot all the things wrong with the scores you propose." (17 Dec 2026, Skiing pilot). Vermont: January to March under one "peak" text at 7.9, 7.8 and 7.2; Seoul: January and February under one text at 3.8 and 3.1.

Enforced by checks: `src/lib/authoring/shared-blurb-scores.ts::sharedBlurbSpreadProblems`, `tests/authoring/shared-blurb-scores.test.ts::S23`.

### S22. An interest that follows a park's season (Camping & backcountry, National parks, Landscape photography) has its own shoulder months: it is not scored as high summer through months when camps and refuges are shut or it is cold

Owner: "Look into why TdP looks so good in May and Sept. on about tab." Then: "yes, fix TDP score data" (17 Dec 2026). Torres del Paine sat at a flat 10 from September to May in all three.

Enforced by checks: `src/lib/authoring/flat-shoulders.ts::flatShoulderProblems`, `scripts/check-flat-shoulders.ts::flatShoulderProblems`, `tests/components/pills-lift-dec17.test.ts::S22`.

Judgement: scripts/check-flat-shoulders.ts lists cells at their peak in 8+ months at a place with a low season. Many are right (the Canary Islands are good all year). For each, say whether camps, refuges, roads or daylight change through the year, with a source, before changing anything.

### W01. No filler about the year being even ("year-round", "all year", "every season")

Owner: (31 Oct 2026) Readers assume it; say only what is closed, seasonal or reduced.

Enforced by scanner rules: `filler`.

### W02. "Offers" is allowed occasionally but not leaned on; vary the verbs; "premier" is fine

Owner: "I'm ok with premiere, and even occasional offer depending on the interest" (13 Nov 2026).

Enforced by scanner rules: `offers`, `selfRating`.

Story and reasons: memory note `feedback_hiking_blurb_style`.

### W03. No promotional language, marketing claims or contrast framings

Owner: (Oct to Nov 2026) No "boasts", "stunning", "more than just".

Enforced by scanner rules: `promo`, `marketing`, `contrast`.

### W04. US units and spelling only

Owner: (Oct 2026) Miles, feet, degrees Fahrenheit; home country decides what the app shows.

Enforced by scanner rules: `units`.

Story and reasons: memory note `wheretoapp_units_setting`.

### W19. A blurb speaks as if written for the one month the visitor picked: no group talk

Owner: "Each blurb must stand alone, so when you say 'these are the wettest months' in a blurb, you immediately ruin the illusion that the text is tailored exactly to and only for the month that the user has picked" (14 Nov 2026). No plural "months", no month lists or names inside a grouped blurb, no "this stretch"; describe the conditions directly.

Enforced by scanner rules: `groupTalk`; checks: `tests/authoring/rules.test.ts::wettest months`.

Story and reasons: memory note `feedback_month_blurb_rules`.

### W20. Say only what a place IS known for, never what it is not

Owner: "You usually should not mention what a place ISN'T. Humans understand that Venice, like any city, is not known for natural landscapes. I keep what it IS known for only." (14 Nov 2026)

Enforced by scanner rules: `notKnownFor`; checks: `tests/authoring/rules.test.ts::rather than natural landscapes`.

Story and reasons: memory note `feedback_month_blurb_rules`.

### W21. Light interests are implied, never named: no "sunbathing" or "scenic landscapes" in the text

Owner: "In general, sunbathing is not a sport and barely even an interest. So let's not call it out so explicitly as if it's a serious thing. Sort of like scenic landscapes, let it be implied what we're talking about a bit more." (15 Nov 2026). His Sedona, Aruba and Cape Cod edits cut "offers sunbathing primarily through", "Sunbathing is generally out of the question", "a premier destination for sunbathing", "too cold for sunbathing" and "marginal sunbathing weather".

Enforced by scanner rules: `interestNamed`; checks: `tests/authoring/rules.test.ts::light interests are implied`.

Story and reasons: memory note `feedback_light_interests_implied`.

### W22. Stargazing: a month with no star at all scores exactly 0 and is never grouped with a month where a few stars show

Owner: "If it NEVER gets dark and you cannot see a single star, I would think that would earn a zero. Isn't that true of some months in Finnish Lapland? You have April to August lumped together, but I would think June would actually be more like zero while April and August would just be low. There is a difference between 'you can only see a few stars' and 'you can not see a single star'." (15 Nov 2026)

Enforced by checks: `tests/astro/darkness.test.ts::no stars is not the same as a few stars`, `tests/authoring/scope-sheets.test.ts::no star shows at all`.

Judgement: For each stargazing cell at high latitude, list the months scored 0.0 and the months scored low, and say what the lowest point of the sun was in each (from the facts).

Story and reasons: memory note `feedback_no_stars_and_smooth_temperature`.

### W23. Sunbathing temperature is one smooth scale for every place, zero at 50 degrees, no cliff

Owner: "Is March in Algarve really a .9 for sunbathing? I would have thought higher... compare March in Algarve to September in Iceland. Weird that this place did not hit zero even in December." (15 Nov 2026). Sedona in November (highs in the 60s) scored 3.0 while Algarve in March (about 65 degrees) scored 0.9.

Enforced by checks: `tests/authoring/scope-sheets.test.ts::at or below 50 the month is 0`.

Judgement: For each sunbathing cell, name the coldest month that scores above 0 and the warmest that scores 0, with their afternoon highs, and check that a warmer month never scores below a colder one in another place.

Story and reasons: memory note `feedback_no_stars_and_smooth_temperature`.

### W24. An overview never ends with a recap: no closing sentence that only restates what the overview already said

Owner: On Badlands & Black Hills: "The landscapes range from dry, colorful desert pinnacles to dense mountain forests. That last sentence is real garbage, just repeating what was already said. We don't need a recap after just a couple sentences. Remove that sentence, and look for others like it to remove as well." (16 Nov 2026)

Enforced by scanner rules: `recap`; checks: `tests/authoring/rules.test.ts::does not end with a recap sentence`.

Judgement: List every overview whose last sentence the scanner flags and say, per place, whether it was removed or why it adds a new fact. Also read the last sentence of every overview in the batch: the scanner only catches summary openers and heavy word overlap, not a recap in other words.

### W25. Spa and wellness texts cover day spas and massage, bathing culture and wellness retreats, not only hot-spring style bathing

Owner: "These spa and wellness blurbs lean pretty hot-spring heavy. I want to make sure we are also covering a nice day spa for a massage, and really nice spa retreats which are technically hotels but ok to have a bit of overlap." (15 Nov 2026)

Enforced by checks: `tests/authoring/scope-sheets.test.ts::cover all three kinds`.

Judgement: For each spa overview, name which of the three kinds it covers and which it leaves out because the place has none.

Story and reasons: memory note `feedback_no_stars_and_smooth_temperature`.

### W26. Stargazing: never talk about the length of the night for a place closer to the equator than Seattle

Owner: On Ladakh: "May-July since 'though nights are short' which feels like a weird thing to say for a place like India that isn't super high or low latitude. Can we just say any place that is further from a pole than, say, Seattle, does not need any callout about length of night?" (16 Nov 2026)

Enforced by scanner rules: `nightLengthNearEquator`; checks: `tests/authoring/rules.test.ts::closer to the equator than Seattle`, `tests/authoring/scope-sheets.test.ts::closer to the equator than Seattle`.

Story and reasons: memory note `feedback_stargazing_sky_wording`.

### W27. Stargazing: months with different skies get their own blurbs, and "never gets fully dark" is not said of a month where most stars still show

Owner: On Svalbard: "I feel like we need more broken out blurbs here. Feb sounds like peak polar night, then suddenly in March it says 'the sky never gets fully dark' - really? That's a dramatic shift. Plus, Apr and Aug (all night twilight?) MUST be different from June (all night sunshine?)" (16 Nov 2026)

Enforced by scanner rules: `skyBandMix`, `neverDarkOverstated`; checks: `tests/authoring/rules.test.ts::different skies in different blurbs`, `tests/authoring/scope-sheets.test.ts::its own blurb`.

Story and reasons: memory note `feedback_stargazing_sky_wording`.

### W28. Stargazing: the Milky Way is mentioned only as its bright core being well placed or not up, never when in the evening it can be seen

Owner: On Ladakh: "What does it mean to say the Milky Way is visible early in the evening?" (16 Nov 2026). He also found my five-phrase fix too much ("it will confuse Gemini"), so the instruction is the simple one: no times at all.

Enforced by scanner rules: `milkyWayTime`; checks: `tests/authoring/rules.test.ts::does not say when in the evening the Milky Way`, `tests/authoring/scope-sheets.test.ts::never say when in the evening`.

Story and reasons: memory note `feedback_stargazing_sky_wording`.

### W29. A blurb shared by several months states one condition that holds in every one of them: no words that describe a change across the months

Owner: On Bordeaux (April to October in one blurb: "fill in with green foliage, eventually turning gold and red by early autumn"): "Can you find what's wrong here? How did you miss it?" (17 Nov 2026). A visitor in April reads about autumn, and a visitor in October reads about the foliage filling in.

Enforced by scanner rules: `sequenceWords`; checks: `tests/authoring/rules.test.ts::eventually turning gold and red`.

Story and reasons: memory note `feedback_shared_blurbs_one_condition`.

### W30. The place is the subject, not its scenery: "Northern Ireland is known for its coastline", never "Northern Ireland's scenery is known for ..."

Owner: "It is so weird how gemini keeps saying 'northern ireland's scenery is known for its...' as if 'northern ireland scenery' were an entity with its own reputation. But in reality, when we think of a place, we think of its scenery, hence the edits I have been making" (18 Nov 2026). His edits for Lisbon, Mallorca, Ghana and Hong Kong all dropped the word "scenery" and made the place the subject.

Enforced by scanner rules: `sceneryKnownFor`; checks: `tests/authoring/rules.test.ts::Northern Ireland`, `tests/authoring/scope-sheets.test.ts::the place is the subject`.

Story and reasons: memory note `feedback_place_is_the_subject`.

### W31. Read each sentence back for sense: nothing on the coast is inland, nothing is described with a feature it does not have

Owner: On Monterey & Big Sur ("Inland, the scenery shifts to dense groves of coastal redwoods and the rocky coves of Point Lobos"): "what's wrong with the last sentence? did you read it before?" (18 Nov 2026). Point Lobos is on the shore, so it cannot be inland; the same cell also put McWay Falls, which drops onto a beach, in the redwood canyons.

Enforced by scanner rules: `inlandCoast`; checks: `tests/authoring/rules.test.ts::rocky coves of Point Lobos`.

Judgement: For every overview I touch, read each sentence as a visitor would and say what I checked: that places named together are really in the place the sentence says, and that a feature is not given to the wrong spot.

Story and reasons: memory note `feedback_place_is_the_subject`.

### W32. Each overview sentence covers one subject; do not make every sentence try to cover the full range

Owner: On the North Island: "this is one of those ones where each line tries to cover the full range, instead of just talking about one thing and then talking about the other thing. it's annoying, please rewrite." (18 Nov 2026)

Judgement: For each overview I write or fix, say what each sentence is about, and that no sentence lists both ends of the place (for example forests and coast and volcanoes) at once.

Story and reasons: memory note `feedback_place_is_the_subject`.

### W33. Name ancient monuments and ruins that are part of a place's signature view (Bagan, Angkor, Tikal, Teotihuacan), not only the natural landscape

Owner: On Myanmar: "ok great, you called out the temples here (and for Angkor Wat). So why not Tikal, Aztec pyramids of mexico city, etc?" and on Mexico City: "weird to not mention the pyramids, or seeing them from a balloon?" (18 Nov 2026). Teotihuacan is older than the Aztecs; the Aztec temple in the city is the Templo Mayor.

Judgement: For each overview, say whether a famous ancient site is part of the view and, if it is, whether it is named. List any place where one exists and I left it out.

Story and reasons: memory note `feedback_place_is_the_subject`.

### W34. A month with real typhoon or hurricane risk is not described as a clear-sky peak month, and a text never claims something the place does not do (the Amazon flood does not reach the canopy)

Owner: On Okinawa: "Typhoon season is still pretty high, still a pretty good Time to enjoy the landscapes?" and on the Peruvian Amazon: "Reword Dec - Apr - it doesn't flood to the canopy lol. But it allows easier navigation by boat on channels through the flooded forest." (19 Nov 2026). The Japan Meteorological Agency's 1991 to 2020 averages for typhoons within 300 km of Okinawa are 2.2 in August, 1.9 in September, 1.1 in October and 0.3 in November, so October is not a clear-sky month. On Charleston in the Sunbathing batch: "what about hurricane season? do we not need to worry about that here?" (24 Nov 2026): September and October were a peak group with no storm wording. Applied to every storm place in the batch: a month with more than half the worst month's storm frequency scores at most 92 percent of the best month without a storm, is not in a group that reads as peak, and its blurb names the storm season (weights are stored on each place as hazard.weights).

Enforced by checks: `tests/authoring/storm-months.test.ts::storm months are not clear peak months (W34)`.

Judgement: For every place with a storm season (typhoon, hurricane, cyclone, monsoon), give the agency's monthly frequency, say which months the text groups as clear or peak, and list any month in a peak group that has more than half the frequency of the worst month. For any physical claim about water, ice or weather, say what the source says. Say which monthly figures were estimated because the agency table could not be retrieved.

Story and reasons: memory note `feedback_storm_months_not_clear`.

### W35. A month with heavy smoke, haze or dust is not described as a clear, sunny or peak month, and its score is lowered for it (sunbathing and any other outdoor interest)

Owner: On the B places of the Sunbathing batch he asked about Beijing and its smog, and whether haze should count (24 Nov 2026). Chiang Mai was the clear case: the text called February clear and sunny and said rain showers arrive in March and April, but the burning season runs from about February to April and peaks in March (IQAir: February averaged 47.7 and March 83.3 micrograms of fine particles per cubic metre, against a World Health Organization daily guideline of 15). Hazy months are stored in scripts/data/sunbathing-haze-nov24.json with the evidence, and the score is lowered by a stated amount.

Judgement: For every place with a smoke, haze or dust season (crop or forest burning, winter inversion smog, peat fires, Saharan dust), name the hazy months and the measured monthly average that shows it, say which months the text groups as clear or peak, and list any hazy month in a clear or peak group. Say how much the score was lowered and why that amount.

Story and reasons: memory note `feedback_haze_months`.

### W36. A month of heavy mosquitoes, midges or black flies is not described as pleasant for lying still outdoors, and its score is lowered for it

Owner: On Finnish Lapland in the Sunbathing batch: "is it buggy in summer? too buggy for sunbathing? might also be true in alaska, everglades or scotland?" (24 Nov 2026). It was, and in all four places: Lapland mosquitoes from about midsummer to the end of July, Denali mosquitoes from June to the end of July, the Everglades wet season (May to November, NPS), Scottish midges from late May to early September, worst in July and August. Biting-insect months are stored in scripts/data/sunbathing-biting-insects-nov24.json with the evidence. Lofoten (24 Nov 2026): "dont mention evenings if we're talking about sunbathing, silly! any other bug mentions need this note?" Lying out is a daytime activity, so only insects that bite by day count, and no sunbathing text mentions evenings, dusk, dawn or nights; seven of my own insect sentences had.

Enforced by scanner rules: `daytimeOnly`; checks: `tests/authoring/rules.test.ts::sunbathing texts are about daytime`.

Judgement: For every place with a biting-insect season (northern summers, wetlands, wet seasons, the Scottish west), name the months and the source that shows them, say which months the text groups as pleasant, and say how much the score was cut and why that amount. Say what is unchecked.

Story and reasons: memory note `feedback_biting_insects`.

### W37. A sunbathing text never calls a beach or spot "the best"; best known is fine, and a month can still have the best weather

Owner: On Madagascar: "I doubt the 2 spots you mention are the best for sunbathing, maybe best known? Ok to mention them, but hard to ever have a best in this interest" (25 Nov 2026). Found six: Madagascar, Hong Kong, Guatemala, Maui and Santorini said the best spots or best pool days; all reworded.

Enforced by scanner rules: `bestPlace`; checks: `tests/authoring/rules.test.ts::sunbathing texts do not name a "best" beach`.

Story and reasons: memory note `feedback_no_best_beach`.

### W38. A place that scores 0.0 in every month for an interest is not applicable to it; the blurb becomes the N/A reason

Owner: On Svalbard: "0.0 all year would be NA. ok to make this NA, and save the current blurb as the NA reason." (25 Nov 2026). Svalbard and the Antarctic Peninsula both scored zero in all twelve months of the Sunbathing batch; both are now N/A with their blurb as the reason. Greenland (0.2 at its peak) stays applicable.

Enforced by checks: `src/lib/authoring/rules.ts::zeroAllYear`, `tests/authoring/rules.test.ts::a place that scores 0.0 in every month is not applicable`.

Story and reasons: memory note `feedback_zero_all_year_is_na`.

### W39. The word "offer" is allowed in Sunbathing and Scenic Landscapes texts; it is not counted as a wording problem for them

Owner: On the completeness page, where 68 Sunbathing and 77 Scenic places were listed as using "offer": "mark offer as ok everywhere it's used for this interest" (25 Nov 2026). The general rule (an occasional "offer" is fine, but do not lean on it) stays for every other interest.

Enforced by checks: `src/lib/authoring/rules.ts::OFFER_ALLOWED_INTERESTS`, `tests/authoring/rules.test.ts::offer is allowed in sunbathing and scenic texts`, `scripts/interest-status.ts::OFFER_ALLOWED_INTERESTS`.

Story and reasons: memory note `feedback_offer_ok_sunbathing_scenic`.

### W40. A Stargazing text mentions the bright core of the Milky Way only for a real stargazing place: best month 6 or higher, and not called modest when under 6.5

Owner: On Amsterdam: "if the score is below a 6, it's not really a big stargazing place. so don't mention the milky way's bright core. this blurb feels too long for a peak of 3.1. fix this on any other place that mentions the milky way's bright core but scores below a 6." On Aruba: "'A fair number of stars' and 'the milky way's bright core' don't really go well together... mentioning the bright core suggests you are getting mind blowing amazing stargazing. if not, weird to mention it at all." (26 Nov 2026). Found 52 places under 6, and 5 more just over it that Gemini itself calls modest (Amalfi Coast, Aruba, Barbados, Charleston & Savannah, Colombian Caribbean); every core sentence came out of the overview and the blurbs.

Enforced by checks: `src/lib/authoring/rules.ts::coreNotWelcome`, `tests/authoring/rules.test.ts::does not mention the bright core of the Milky Way for a place whose best month scores under 6`, `tests/authoring/rules.test.ts::also leaves the core out where the overview itself calls the stargazing modest and the best month is under 6.5`, `scripts/standards-report.ts::scanSky`.

Story and reasons: memory note `feedback_stargazing_core_and_connectors`.

### W41. A good thing and a bad thing about the sky are said in one sentence, joined naturally ("..., but ..."), never as two separate sentences

Owner: On the Argentine Lake District: "When you say a good thing and a bad thing together, find a way to connect them naturally. For example: The Milky Way's bright core is well placed in the night sky, but clear nights are uncommon." (26 Nov 2026). The cleaned blurbs now join the core sentence and the cloud sentence when they point opposite ways (79 blurbs); two good or two bad sentences stay separate.

Enforced by checks: `src/lib/authoring/rules.ts::goodBadApart`, `tests/authoring/rules.test.ts::says a good and a bad thing about the sky in one sentence, never as two`.

Story and reasons: memory note `feedback_stargazing_core_and_connectors`.

### W42. A Stargazing overview never claims clear skies where fewer than 55 percent of the nights in the best months are clear; it agrees with the month blurbs

Owner: On Acadia: "the overview blurb suggests fall skies are mostly clear, but the fall blurb says clouds hide the stars half of the nights." (26 Nov 2026). Found 14 overviews with that claim over cloudier best months; 13 were reworded (London's "mostly clear views" is about open sky, reworded too).

Enforced by checks: `src/lib/authoring/rules.ts::peakMonthsClearPct`, `tests/authoring/rules.test.ts::never lets an overview claim clear skies where fewer than 55 percent of the nights in the best months are clear`.

Story and reasons: memory note `feedback_stargazing_core_and_connectors`.

### W43. When the overview says when the Milky Way's bright core is well placed, the month blurbs say it too, and a month where it is well placed is not grouped with months where it is not

Owner: On the Atacama Desert: "weird that you mentioned the seasonality of the milky way in the overview blurb but not in the month blurbs. why did you make that change from gemini? redo." (26 Nov 2026). The first cleaning wrote core sentences only for months that were uniformly well placed or not up, so months with the core partly up lost the detail Gemini had given.

Enforced by checks: `src/lib/authoring/rules.ts::coreOnlyInOverview`, `tests/authoring/rules.test.ts::mentions the core in the month blurbs when the overview says when it is well placed (owner, Atacama)`.

Story and reasons: memory note `feedback_stargazing_core_and_connectors`.

### W44. The bright core is never claimed for months when the sky stays in twilight all night

Owner: On Banff & Jasper: "summer months: when it's all-night twilight, can you really see the 'bright core of the milky way'? my guess is no." (26 Nov 2026). Right: the core is washed out when the sun is less than 18 degrees below the horizon at its lowest, so only fully dark months can carry a core sentence.

Enforced by checks: `src/lib/authoring/rules.ts::coreInTwilight`, `tests/authoring/rules.test.ts::does not claim the bright core for months when the sky stays in twilight all night (owner, Banff)`.

Story and reasons: memory note `feedback_stargazing_core_and_connectors`.

### W47. A change word such as "begin to increase" or "start to clear" is fine in a month that stands alone in Gemini's draft and is kept as Gemini wrote it; it is not allowed only where several months share one text, and a bare comparison ("Clouds are heavier") is never used

Owner: On the Chilean Lake District: "March: gemini said 'clouds begin to increase' but you said 'clouds are heavier' - yours is worse. heavier than what? 'clouds begin to increase' is a perfectly great thing to say. My rule was just that we should not say the same 'clouds begin to increase' blurb across multiple months, because 'begin' is a finite thing that happens at a specific moment... you did the same thing in oct. gemini said 'skies start to clear' - great, since it's just 1 month. but you changed it to 'skies are clearer' which is worse. ... applies to all." (27 Nov 2026). Gemini wording put back for 35 single months; about 150 shared blurbs lost their bare comparisons for a plain statement of the sky, written by hand (an automatic rewrite was tried and was worse).

Enforced by checks: `src/lib/authoring/rules.ts::bareComparative`, `tests/authoring/rules.test.ts::catches broken wording a word-matching scanner cannot see, each one taken from a draft that shipped`, `tests/authoring/rules.test.ts::leaves well written blurbs alone`.

Story and reasons: memory note `feedback_stargazing_core_and_connectors`.

### W48. For a place that is not a single city, a drive time starts from a named place, or the text says where the dark skies are

Owner: On the Colombian Andes: "don't say 'within a few hours drive' if we're talking about a REGION. within a few hours drive from what? a few hours drive away from the colombian andes? only makes sense when the place is one single city eg paris." On the Colombian Caribbean: "say WHERE the good dark skies are. within a couple hours drive of the coast is confusing and too broad. is it the santa marta mountains, around minca or higher? somewhere else? what about tayrona NP?" (27 Nov 2026). Found four unanchored in the batch (Colombian Andes, Colombian Caribbean, Basque Country, Vancouver & Whistler); the Basque Country now names Izki and Valderejo (Euskadi tourism page), the Colombian Caribbean names Tayrona and Cabo de la Vela (colombia.travel and El Espectador; Minca and the Sierra Nevada as a place were not found in any source and are not named), Vancouver & Whistler names the mountains around Whistler.

Enforced by checks: `src/lib/authoring/rules.ts::driveTimeNeedsAnchor`, `tests/authoring/rules.test.ts::flags a drive time with no starting point for a region, country or coast`, `tests/authoring/rules.test.ts::accepts a named starting point, and any drive time for a single city`, `scripts/standards-report.ts::driveTimeNeedsAnchor`.

Judgement: When a text names where the dark skies are, say what source shows it and say plainly when a place the owner asked about was not found in any source. Tourism pages are promotional and give no measured darkness: say so.

Story and reasons: memory note `feedback_stargazing_core_and_connectors`.

### W49. No text reads as machine-written: no brochure verbs (provides, offering), "reveals", "look up", "window of full darkness", "a clear night is a bonus", "hit and miss", "gets in the way", "dominates", hype words, "a strong destination", "when the weather cooperates", "excellent conditions for"; no sentence repeated across many places

Owner: After the Chiapas and Cusco reads: "your 'would a human with a brain find this odd or confusing' test did not catch that, so it seems it was not as thorough as I would like. Do another test and read it as a skeptical human snooping for signs of ai writing. see how many odd phrases you can find and fix." (27 Nov 2026). Found in the Stargazing batch: 13 families of phrase across 177 overviews and 1315 blurbs (provide/offer/offering 130+, "a clear night is a bonus" 30, "dominates" 36, "gets in the way" 27, "hit and miss"/"patchy" 29, "look up" 12, "window of full darkness" 10, "making it a strong destination" 12, hype words, "visitors can"), and stock sentences repeated 10 to 17 times. All were rewritten by hand into plain wording with the same facts; the repeated stock sentences now rotate through 2 or 3 wordings.

Enforced by checks: `src/lib/authoring/rules.ts::aiTellPhrases`, `tests/authoring/rules.test.ts::catches the phrases that make a text read as machine-written`, `tests/authoring/rules.test.ts::leaves plain wording alone`, `scripts/standards-report.ts::aiTellPhrases`.

Judgement: Before showing any text, read it as a skeptical stranger looking for machine-written phrasing. Say how many odd phrases you found and of what kinds, how many you fixed, and which you left (his own pasted wording is never changed). Name any context hole: a word like "the region" or "the resorts" with nothing before it, or an overview that names no place where the dark skies are, and say what source would fix it.

Story and reasons: memory note `feedback_stargazing_core_and_connectors`.

### W50. A text that says a place has "a certified dark-sky place, park or reserve" names it; a sky is never called rural ("dark rural skies", "the sky is dark and rural")

Owner: On the Dalmatian Coast: "what is the dark sky place? if there is just 1, but you don't name it, that leaves me wanting." On the Dolomites: "'dark rural skies' is an odd phrase for the dolomites since 'rural' implies 'not urban' but nobody thinks of the dolomites as urban in the first place."  Then, on Puerto Rico: "'where the sky is dark and rural' is a WILD phrase, please find and fix if there are any more of those" (27 Nov 2026). A sky is not rural; the land under it is. Found: 5 texts (Puerto Rico, Guilin & Yangshuo, and his own pasted Cambodia, Colombian Andes and Chiapas).

Enforced by checks: `src/lib/authoring/rules.ts::darkSkyUnnamed`, `tests/authoring/rules.test.ts::catches "dark rural skies" and a certified dark-sky place that is not named`, `scripts/standards-report.ts::darkSkyUnnamed`.

Judgement: When the report lists a text that names no dark-sky place, name it only from a source I have read (say which); if I cannot find one, leave the claim in the fact-check list (F01) and say so. His own pasted wording is never changed.

Story and reasons: memory note `feedback_stargazing_core_and_connectors`.

### W51. A drive time names the real spot and gives its real driving time; never "within two hours", "a short drive" or "a few hours' drive"

Owner: "you always just say there are dark skies 'within 2 hours away' - so unhelpful vs saying how far away the spots really are. figure out why that happened and then for each, fix it by figuring out how far the nearby places mentioned actually are." (27 Nov 2026). Cause: all 200 Stargazing fact sheets said "sky darkness Bortle class N for the best sky within about two hours' drive" (our rating's definition) and Gemini repeated it: 52 of 200 raw overviews carried a vague drive time.

Enforced by checks: `src/lib/authoring/rules.ts::vagueDriveTime`, `tests/authoring/rules.test.ts::catches a drive time that gives no real distance`, `scripts/standards-report.ts::vagueDriveTime`, `scripts/build-stargazing-facts-nov25.ts::never write`, `prompts/_shared/authoring-core.md::Drive times`.

Judgement: For each text I fix, say which spot I named, the driving time I gave, and the source I read for it (a search result or map page, not memory). Say when the real distance is longer than the two hours our rating assumes, because then the score may be too high for that place.

Story and reasons: memory note `feedback_real_distances_not_stock_phrases`.

### W52. A travel time or distance is given only for a city, or another place whose dark skies are clearly outside it (the French Riviera); a region or country never gives one for a spot inside it

Owner: "jaisalmer is IN rajasthan so it is NOT one of these places. if the region is a REGION and the place mentioned in IN that region, there is no reason to ever say how far that place is away from anything else. cambodia, for example would never have any reason to give a drive time. this drive times check only applies where the place is a city or some other defined geography where the stargazing is clearly outside that (french riviera for example)." (27 Nov 2026). Follows W51.

Enforced by checks: `src/lib/authoring/rules.ts::travelMeasure`, `tests/authoring/rules.test.ts::finds a measured travel time or distance, and not the length of the dark`, `scripts/standards-report.ts::travelMeasure`, `scripts/data/stargazing-drive-time-outside-nov27.json::Mercantour`.

Judgement: Before adding a travel time, check the place's scope: if the named spot is inside it (Mont-Mégantic is in the Quebec scope, the Atlas is in Marrakech & Atlas, the Sierra Norte is in Oaxaca), give no time. A place that is not a city goes on the exception list only with the owner's agreement and a reason.

Story and reasons: memory note `feedback_real_distances_not_stock_phrases`.

### W53. A city whose own sky is washed out scores lower the farther its dark skies are: two hours or more never above 5.0, an hour and a half a bit lower, an hour a hair lower, thirty minutes unchanged

Owner: On Rome: "lower the peak. any time the answer is "sky is washed out in this city, but 2 hours away you can get to dark skies" the peak score should not be above 5." (28 Nov 2026). Applies to cities and to the places on the drive-time exception list (the French Riviera, Tokyo & Kyoto). Earlier the ceiling covered only Bortle 4 and 5 cities and excluded ten places. Then on Cape Town: "does it take 2 hours to get to a place you can see stars, from cape town? if so, you did good. if not, you misinterpreted my instructions." The line is about two hours (a place the text puts under two hours away, such as Athens or Dubai, is not capped); the Cederberg is about 2.5 hours from Cape Town, so Cape Town is capped." Then: "if it's 1.5 hours, lower the score a bit. if it's 1 hours away, lower the score a hair. if it's 30 mins away, leave the score as is." Factors: 1.00 at 30 minutes, 0.97 at 1 hour, 0.90 at 1.5 hours (straight lines between), applied to every month on top of the current score. Travel times with their sources are in scripts/data/stargazing-dark-sky-travel-hours-nov28.json.

Enforced by checks: `src/lib/authoring/rules.ts::cityOutsideSkyPeakTooHigh`, `tests/authoring/rules.test.ts::flags a city whose dark skies are somewhere else when its peak is above 5`, `scripts/standards-report.ts::cityOutsideSkyPeakTooHigh`, `scripts/data/stargazing-cleaning-nov25/sg_round3_final.py::peak ceiling (W53)`.

Judgement: When a new city is added, or a text starts saying its own sky is washed out, its peak is scaled to 5.0 (every month by the same factor) and the id goes into scripts/data/stargazing-city-peak-cap-nov28.json. List every place lowered with its old and new peak, and say which drops are large so he can veto them.

Story and reasons: memory note `feedback_real_distances_not_stock_phrases`.

### W54. A sky term that reads as something else is explained: the Magellanic Clouds are named as two small neighboring galaxies, never left to read as weather

Owner: On Uluru: "magellanic clouds? is that a type of cloud? why would we want to see clouds?" (28 Nov 2026). Found in Uluru & the Outback and the Falkland Islands.

Enforced by checks: `src/lib/authoring/rules.ts::unexplainedAstroTerm`, `tests/authoring/rules.test.ts::asks for an explanation when the Magellanic Clouds are named`, `scripts/standards-report.ts::unexplainedAstroTerm`.

Judgement: When I read a text as the traveler, any name of a sky object or a place that could be taken for something else (a cloud, a bridge, a dark-sky park in another region) gets an explanation or is replaced. Say which terms I looked for and which texts had them.

Story and reasons: memory note `feedback_real_distances_not_stock_phrases`.

### W55. No flowery filler: cut words that only say a place is relaxing, peaceful or a nice setting, and lead-ins about what it lacks; keep what can be booked and where

Owner: "Ok, reviewed thru Amsterdam, and 4 of 4 had a fluff problem with too many words saying just flowery filler words. Review my edits and fix the whole set of place blurbs accordingly." (30 Nov 2026, Spa & Wellness). His edits cut "providing relaxation after hiking or exploring the coast" (Acadia), "While traditional thermal bathing culture is limited," (Algarve), "The coastal setting provides a relaxing backdrop for treatments." (Amalfi Coast) and "in urban settings" (Amsterdam). Fixed in 65 texts across 55 places.

Enforced by scanner rules: `fluffFiller`; checks: `tests/authoring/rules.test.ts::catches flowery filler`.

Judgement: Read every flagged sentence: cut the filler words, delete a sentence that was only filler, and keep any fact in it (a real treatment, place or season reason). Report flagged vs changed (H11).

Story and reasons: memory note `feedback_no_fluff`.

### W56. "Retreat" means an organized multi-day program: never a hotel, a place, an option or "a quiet retreat from X"

Owner: On Arches & Canyonlands: "what do you mean by 'A few local hotels operate modest wellness retreats'? I think you just mean a few local hotels offer massage and wellness treatments. retreats implies a multi-day thing, it's not a thing hotels 'offer'." On Aspen Snowmass: "same thing with the word 'retreat' - especially odd usage here: As the towns quiet down before winter, several spa hotels shut their doors, limiting the available retreat and massage options. Some hotels might host a wellness retreat / serve as base for a wellness retreat a few times a year. that's not the same as 'the hotel offers wellness retreats'" (1-2 Dec 2026, Spa & Wellness). Found 139 uses in the batch; 135 texts rewritten, 3 real multi-day programs kept (Algarve, Sedona).

Enforced by scanner rules: `retreatWord`; checks: `tests/authoring/rules.test.ts::catches retreat used for a hotel or a place`.

Judgement: For each hit, say what is really there (spa hotel, wellness resort, day spa, treatment); keep "retreat" only for a named multi-day program. Report flagged vs changed (H11).

Story and reasons: memory note `feedback_retreat_word`.

### W57. Every sentence adds something: no two sentences say the same thing in different words, and no closing line restates the text

Owner: On Athens: "lines 1 and 2 are just saying the same thing in 2 ways. condense into 1 sentence. then check all the other blurbs for similar paragraph structures and fix anywhere needed." (2 Dec 2026, Spa & Wellness). Athens said "a modest selection of spa and wellness options, primarily focused on day spas and massage therapies in the city center" and then "the capital's modern wellness scene is centered around hotel spas and independent wellness centers providing relaxation treatments". Found by reading all 194 overviews and 152 multi-sentence blurbs: 51 overviews and 11 blurbs fixed.

Enforced by scanner rules: `focusRestate`; checks: `tests/authoring/rules.test.ts::catches a closing line that restates the text`.

Judgement: Word overlap does not catch it (Athens repeats an idea in different words), so read every overview and multi-sentence blurb as a traveler and ask of each sentence: does it add a fact the others did not? Condense or delete the ones that do not; list each change.

Story and reasons: memory note `feedback_no_repeated_sentences`.

### W58. Read every text as a careful human editor: no broken grammar, no awkward or confusing phrasing

Owner: On Banff & Jasper (Spa & Wellness): "you used this line: "Outdoor hot pools in Banff and Jasper give soaking in mineral-rich water." this makes me think you haven't read and thought critically about what's written here. please do another pass and pretend you are a human looking for bad grammar or awkward, confusing phrasing." (2 Dec 2026). Also on Bangkok: "I thought you knew not to call out what a region does NOT have." (W06, now a must-fix rule, absentThings).

Judgement: No rule can catch a verb that does not fit ("give soaking"), especially in my own rewrites. Before showing a batch, read every overview and blurb aloud in your head as a stranger would, sentence by sentence; fix any sentence you would stumble on, and list each change.

Story and reasons: memory note `feedback_read_as_editor`.

### W59. Proportion words to what there is to say: state a condition once, plainly; no second sentence that restates the first, no padding

Owner: On Bavaria & Munich (Spa & Wellness): "the first month blurb was bad: way too long and full of filler words for saying not very much. 1st and 2nd line repeated the same information. This is a big ai slop theme that I want to you root out every time. ... You should always proportion your words to how much there is to say." (9 Dec 2026). The blurb was "Cold weather makes the outdoor heated thermal pools and traditional saunas especially appealing. Highs stay in the 30s and 40s, providing a sharp, refreshing contrast to the hot mineral water." His fix: "Highs in the 30s and 40s add to the draw of the outdoor heated thermal pools and traditional saunas."

Enforced by scanner rules: `paddingPhrase`, `weatherTwice`, `longBlurb`; checks: `src/lib/authoring/rules.ts::paddingPhrase`, `tests/authoring/rules.test.ts::catches a baggy blurb that says the weather twice and pads it`.

Judgement: The checks catch padding words, the weather said twice and blurbs over 30 words, but not every restatement. Read every blurb and overview and ask: how much is there to say here, and is this the fewest words that say it? One condition and its effect is one sentence. List each change, and report flagged vs changed (H11).

Story and reasons: memory note `feedback_proportion_words`.

### W05. Never write "this interest" in a text

Owner: (31 Oct 2026) Name the thing itself.

Enforced by scanner rules: `thisInterest`.

### W06. Do not state the obvious, do not spell out what a place lacks, never say something "remains accessible"

Owner: (13 Nov 2026) Say the one thing that changes.

Enforced by scanner rules: `lacks`, `absentThings`, `accessibleFiller`, `negativeFraming`; checks: `tests/authoring/rules.test.ts::catches what a place does not have (W06)`.

Story and reasons: memory note `feedback_month_blurb_rules`.

### W07. Call out what is unusual about doing the interest in that place (customs, rules)

Owner: (13 Nov 2026) Nude mixed saunas in Germany, the naked pre-shower in Icelandic pools, say it once near the top.

Judgement: For spa, bathing and similar cells, say which custom each overview calls out, or that none applies.

Story and reasons: memory note `feedback_month_blurb_rules`.

### W08. Keep a place's seasons consistent across texts; southern-hemisphere and equatorial places use months, not seasons

Owner: (13 Nov, 14 Oct 2026) Use the place's dry and wet months from the facts.

Enforced by scanner rules: `monthsNotSeasons`.

### W09. Stargazing wording: no moon, no figures for darkness or cloud, plain words first ("true night" is not a defined term)

Owner: (9 Nov, 13 Nov 2026) The moon is the same everywhere; plain words first, "astronomical darkness" once if needed.

Enforced by scanner rules: `moon`, `bortle`, `figures`, `trueNight`.

### W10. Drink overviews: biggest draw first, one topic per sentence, extras last, no season clause on the wrong topic

Owner: (6 Nov 2026) No range-summary opener.

Enforced by scanner rules: `rangeOpener`, `mixedSentence`.

Story and reasons: memory note `feedback_overview_structure`.

### W11. No company or venue names in texts (restaurants, hotels, clubs, spas, ranches, lodges, cafes, centres)

Owner: "We aren't really going to be naming restaurants/hotels/clubs here" (3 Nov, 14 Nov 2026). Keep and flag only where the name is the point (Guinness).

Judgement: List any business name left in a text and why, and check staleness reasons and how-to-check lines also stay at place and scene level.

Story and reasons: memory note `feedback_no_company_names`.

### W12. After a rename, the old name must not survive in texts, scope sheets or the place's own overview

Owner: (7 Oct 2026) The Punta Cana case.

Enforced by scanner rules: `oldName`.

Story and reasons: memory note `feedback_renamed_place_old_names`.

### W13. Shared blurbs describe stable conditions: no transitions, no visitor-only verbs for residents

Owner: (old pipeline rules, ported 13 Nov 2026)

Enforced by scanner rules: `transitionShared`, `residentVerb`.

### W14. Spell out acronyms on first use

Owner: (old pipeline rule, ported 13 Nov 2026)

Enforced by scanner rules: `acronym`.

### W15. Species names follow the eBird style, emphasis markers are balanced, bird names Title Case

Owner: (19 Oct 2026)

Enforced by checks: `src/lib/gemini/validate.ts::emphasisIsBalanced`.

Story and reasons: memory note `wheretoapp_species_name_review`.

### W16. Hiking: leave out the obvious season, vary the opening verb, hikers not walkers for rugged ground

Owner: (15 Oct 2026)

Enforced by checks: `src/lib/gemini/validate.ts::walkers`.

Story and reasons: memory note `feedback_hiking_blurb_style`.

### W18. Character limits are maximums: judge length against the max, not the soft target

Owner: (14 Oct 2026) A place like the Dolomites should be at or near the max.

Judgement: Show length as n / max only, and only flag exceeding the max or the too-short warning.

Story and reasons: memory note `feedback_max_not_target`.

## A batch

Judged on the new batch by itself, not inside the catalog.

### F01. Every risky claim in Gemini text is source-checked before it is shown or applied

Owner: (14 Oct 2026) After the Sedona hiking errors the owner caught: never present or apply Gemini text without a source-checked pass.

Enforced by checks: `docs/fact-check-process.md`, `scripts/fact-check.ts`.

Judgement: State which claims I checked, with what sources, and which I could not check.

Story and reasons: memory note `feedback_fact_check_gemini_text`.

### F02. When research disagrees with Gemini, search again with different wording (twice) before overruling it

Owner: (Oct 2026) Six of my first-pass whale corrections were wrong.

Judgement: For each text I changed against Gemini, say what the second and third searches found.

Story and reasons: memory note `feedback_triple_check_contradictions`.

### F03. Read rejected texts and judge each one; never present counts or trust a keyword check

Owner: (7 Oct 2026)

Judgement: For each rejection I report, say what the text actually says.

Story and reasons: memory note `feedback_read_rejections`.

## An interest

Judged across the places of one interest.

### S02. Every rating column has a handful of 10s for the few best places in the world, and only listed places may score 10

Owner: "There should be at least a handful of 'among the few best places in the world for x' that earn a 10" (28 Oct 2026).

Enforced by scanner rules: `tenOffAnchor`; checks: `scripts/audit-anchors.ts::INTEREST_ANCHORS`.

Judgement: Name any 10 outside the interest's anchor list and say whether I moved it or left it for the owner.

Story and reasons: memory note `feedback_tens_in_every_column`.

### S11. A rank check ranks each kind of place on its own first, and when two places are out of order it asks which one is wrong before moving either

Owner: "seems like the rank check was incomplete. isnt the problem joshua tree is too low? rank based on each place type (cities vs cities, tropical islands vs tropical islands etc) and see if anything else needs to move." (28 Nov 2026). My first Stargazing pass moved Dubai and the Azores down because they outranked Joshua Tree, when Joshua Tree itself sat below five weaker regions.

Enforced by checks: `src/lib/authoring/rank-inversions.ts::rankInversions`, `tests/authoring/rank-inversions.test.ts::finds Joshua Tree too low among the regions, not the places above it too high`.

Judgement: Go through every kind of place on the rank page, run rankInversions on the evidence, and for each flagged pair say which side I moved and why. Say which flags I left because an owner rule decides the score (the city distance and ceiling rules) and which evidence columns are still drafts.

Story and reasons: memory note `feedback_rank_within_kind`.

### S08. Places named for a whole country, island or state count their whole outline, not a 100 km circle

Owner: (28 Oct 2026) A 100 km circle makes sense for Paris, not for Costa Rica or Nepal.

Judgement: For any data column built from a place's area, say which outline was used.

Story and reasons: memory note `feedback_whole_outline_for_country_places`.

### S20. Quiz answers only lift: a matching answer adds up to 0.5 to the interest (all answers together at most 1.0), a miss costs nothing; only the cautious answers in answerLowers.ts (body, skill, safety, rules, impossible) can still lower

Owner: "let's go back to the quiz can help not detract theme"; "ok I agree with all your recs in the quiz answers doc"; "ok let's try the .5 boost. we may end up tweaking that or bringing back point reductions but for now let's try it." (16 Dec 2026).

Enforced by checks: `src/lib/truths/truths.ts::M18`, `tests/onboarding/board-clears-first.test.ts::S20 quiz answers lift`.

### W17. Mentioning something another interest also covers is fine and wanted; the scope boundaries stay

Owner: (17 Oct 2026) Lofoten scenic text may mention the hikes.

Judgement: When a text mentions another interest's topic, do not strip it; keep each interest's scope table in the prompt.

Story and reasons: memory note `feedback_overlap_is_good`.

### P08. Every interest Gemini wrote has a Future places list, and its to-do list is updated after each round of work

Owner: "every gemini-authored place should have a future places list and update to do list." (28 Nov 2026). Found: 9 of the 16 Gemini interests (Scenic, Museums, Architecture, Street Food, Fine Dining, Wine, Coffee & Tea, Sunbathing, Stargazing) had no future places at all.

Enforced by checks: `src/lib/interests/definition-of-done.ts::futurePlaces`, `tests/interests/definition-of-done.test.ts::needs a future places list for every interest written by Gemini`, `tests/interests/definition-of-done.test.ts::needs the to-do list updated after the last work on the interest`.

Judgement: At the end of each round of work on an interest (a fact check, a save, a rank check), say which to-dos I added, changed and closed. New future places are drafts from general knowledge until source-checked, and each list gets a to-do saying so.

Story and reasons: memory note `feedback_future_places_and_todos`.

### S21. A kind of place turned off marks a place down to 20% (keepIfKindOff), never hides it; a part of the world turned off still hides its places. The place page says so with a red pill, what the score would be, a link to turn it back on, and dashed outlines of the real month bars

Owner: "I dont want the place type to hide results. I just want them dinged in score so they sink to the bottom. propose how we would show/explain that in the for you tab of the place page." then "I think continent SHOULD turn off, just not place type. for place type, let's do 20% and use B." (16 Dec 2026).

Enforced by checks: `tests/onboarding/kinds-sink-dec16.test.ts::kindSinkProblems`.

## A review page

How a page for the owner is built.

### S18. Trip scores do not pile up on .0 and .5: a defining chip carries the place's own decimal, and the other interests add credit gradually (none at 6, all at 8)

Owner: "There are still too many .5s across different interest months it seems. See example. Do a check by interest to see if we need to do more nudging" (Big Island 7.5, Maui 6.5, Panama 5.5 on a snorkeling trip), then "yes, build both and show me the before and after" (15 Dec 2026).

Enforced by checks: `tests/scoring/score-decimals.test.ts::S18`.

Judgement: Judge it on whole trips, top 20: .0 and .5 together should be near 2 in 10 (10s, the cap, not counted). Chip ratings themselves are never changed.

### S19. A question that a chip opens only judges places that have that chip (7+ of 10, or "yes"), the same line that puts a ✓ on the bar; anywhere else it is no check

Owner: "the 'which animal would make the trip for you' is carried over from safari. Pantanal is not a safari place. Fix that dynamic first." (16 Dec 2026). Ticking Safari had let its animal, vehicle and camp questions mark down 188 places, the Galapagos and Yellowstone among them.

Enforced by checks: `tests/scoring/chip-gated-questions.test.ts::questionJudgesPlace`, `src/lib/truths/truths.ts::M17`.

Judgement: Whether a place has the chip is its chip rating, so a place wrongly rated 7+ for a chip still gets that chip's questions: fix the rating, not the rule.

### D02. In every report, name a place as the app names it today, and say where the hotels or other samples actually are when the place was widened

Owner: On my Agoda report, which called Myanmar "Bagan" and measured three Bagan hotels: "why do you keep calling it bagan? we really didnt fix that did we?" (17 Nov 2026). The id is still "bagan" and all three booking sites sampled only that town, although the place is now all of Myanmar.

Judgement: Use the current name from the place list (never the internal id or the old name). For any place in docs/renamed-places.json, say which town or hotels were sampled and whether they cover the widened scope, and flag the estimate as covering only that town when they do not. Of the 20 renamed places, the hotel samples are in a single town for Myanmar, Cambodia, Laos, Wales, Northern Ireland, French Polynesia, Aspen Snowmass, Banff and Jasper, Napa and Sonoma, Northern Tanzania, Komodo and Flores, Kruger and Sabi Sands, Vancouver and Whistler, and El Chaltén and El Calafate; not yet audited for the rest.

Story and reasons: memory note `feedback_report_current_place_names`.

### D08. A place's region line (under its name) says where it is: never just its own name again; use the wider area its neighbours use (Rwanda and Uganda: East Africa)

Owner: "uganda's place identifier should not be uganda, maybe east africa?" (17 Dec 2026). Eight more places repeated their name and were fixed alike.

Enforced by checks: `src/lib/places/region-line.ts::regionLineProblems`, `scripts/check-region-lines.ts::regionLineProblems`, `tests/components/stamps-dec17b.test.ts::D08`.

### D09. A place's emoji shows that place, not a famous other one: 🏞️ is drawn as a granite valley that reads as Yosemite, so it suits no place but Yosemite

Owner: "argentina lake district emoji seems to be yosemite, need to fix." (17 Dec 2026). Now 🍫: Bariloche is Argentina's chocolate capital.

Enforced by checks: `tests/components/stamps-dec17b.test.ts::D09`.

Judgement: When choosing or changing a place emoji, say what it shows on an iPhone and why it stands for this place and not a better-known one.

### D04. On the cost seasonality card the sentence and the chart say the same thing: the ratio is the named peak months against the named comparison months, every peak month the chart shows is named, nothing is named that the chart does not show

Owner: "ok i just looked at borneo and it mentions an april spike that does not appear on the chart. so please do a compare check of every blurb vs every chart, and where there is a discrepancy, do a fact check to find the truth." (18 Nov 2026); "ok, this is good enough for now. Please go ahead and build this into the cost tab in the live app, below the cost items." (19 Nov 2026). Found: old reviewed numbers were the peak month against the single cheapest month (Banff "3x" is 2x against the rest of the year), peaks that were only a plateau (Borneo April), a December peak hiding a separate holiday spike, and "winter months" used while a peak month sat in winter.

Enforced by checks: `scripts/cost-seasonality/check_cards.py::stated ratio differs from the chart`, `scripts/cost-seasonality/ratio_check.py::def group_ratio`, `tests/cost-seasonality/card.test.ts::every card is well formed`, `tests/cost-seasonality/card.test.ts::shows the card below the cost items`.

Judgement: Before showing the cost seasonality page, run scripts/cost-seasonality/check_cards.py and ratio_check.py and list what each still flags, with the reason it is acceptable (a plateau, a ramp into a peak) or the fix. Where chart and sentence disagree, say what the data or an outside source shows (Dubai: Wego puts December as the priciest month, our December point is a single mid-December date).

Story and reasons: memory note `feedback_blurb_matches_chart`.

### P01. Review material goes in a full artifact with every text and score, never a chat summary

Owner: "I am expecting an artifact with all authored content for me to review. Not summaries." (Oct 2026)

Judgement: The page lists every place and every month; the chat message only points to it.

Story and reasons: memory note `feedback_artifacts_not_summaries`.

### P02. A page covering several interests is grouped by interest, never mixed alphabetically

Owner: "I always want interests together." (9 to 10 Nov 2026)

Enforced by checks: `scripts/build-review-page.ts::grp`.

Story and reasons: memory note `feedback_group_by_interest`.

### P03. Changed words show in subtle blue only, no red strikeouts; the original sits beside

Owner: "Hard to look at" (14 Oct 2026)

Judgement: Use the soft blue mark for changes and keep the original in its own column.

Story and reasons: memory note `feedback_diff_style`.

### P04. Month-score curves use a fixed 0 to 10 axis

Owner: (11 Oct 2026) An auto-scaled chart made 1 to 3 look like 8 to 10.

Judgement: Any new chart uses 0 to 10 with ticks at 0, 2, 4, 6, 8, 10.

Story and reasons: memory note `feedback_fixed_chart_axis`.

### P06. Group or filter places by setting tags, never by the birding place types

Owner: (10 Nov 2026) Algarve is not first a "seabird coast".

Judgement: Use places.settingTags (first = primary).

Story and reasons: memory note `feedback_place_grouping_setting_tags`.

### P11. An interest bar shows only the chips a place matches; a miss shows only when none of the ticked chips match, and then only for the chips P37 lists

Owner: "When the subinterest chips partially match, just show the matches in the outside card, do not show the ones that don't match. Nobody expects one place to be beaches AND desert AND forest AND city. Only show a "miss" if none of the selected chips match." (4 Dec 2026, Uganda: Scenic Landscapes showed ✓ Mountains ✗ Deserts ✗ Coasts.)

Enforced by checks: `src/components/results/ForYouTab.tsx::barLine`, `tests/scoring/score-explanations.test.ts::Uganda`.

Story and reasons: memory note `feedback_chip_marks_matches_only`.

### P12. Each photo pick makes its own main interest a Top interest; "Total quiet" adds no interests and keeps Secluded and Easygoing places

Owner: "yes, let's go with your recs" (5 Dec 2026), on photo picks: Toes in the sand → Beaches & Swimming, Long lunches → Street Food & Markets, A hotel → Luxury Hotels, Trail dust → Hiking & Trekking, Old streets → History & Archaeology, Rooftops → Nightlife, Wild animals → Wildlife Viewing; Total quiet → none, acting only through Crowds & prices and Social Vibe; "Secluded + Easygoing" (5 Dec 2026): Total quiet keeps Secluded & Quiet and Easygoing & Low-Key, not Secluded only. Before, all photo interests were Like and a February beach list had Tuscany 5th.

Enforced by checks: `tests/onboarding/vibe-interests.test.ts::photo picks give Top interests`, `src/lib/onboarding/vibes.ts::top`.

Story and reasons: memory note `feedback_photo_picks_top`.

### P13. With no month picked, every label names the month the list is ranked for; never "Any month"

Owner: "we can't really rank across the whole year, so yes, let's just label it honestly ... just needs to be transparent about what month it has picked." (5 Dec 2026)

Enforced by checks: `src/lib/onboarding/trips.ts::rankedForLabel`, `tests/onboarding/trips.test.ts::no month picked`.

Story and reasons: memory note `feedback_photo_picks_top`.

### P14. Similar places cards compare the month the traveler picked, only on interests both places offer, and name the place that wins each row

Owner: "this has to be within the chosen month, right? if so, need to say that somewhere" and "yes, add that coffee rule" (Sydney's coffee was set against the Great Barrier Reef); "Mexico City, weaker, i am asking wait, mexico city is weaker? or compared to mexico city, buenos aires is weaker?" then "<place> wins for", "Tie for", "Prices are similar" / "Tbilisi is more expensive" (11 Dec 2026).

Enforced by checks: `src/lib/scoring/similar-places.ts::compareSimilar`, `tests/scoring/similar-places.test.ts::Sydney coffee`.

Story and reasons: memory note `feedback_similar_places_region_first`.

### P15. Compare and Similar places never appear in the results list, only inside a place's own page (About tab)

Owner: "I don't want the compare feature to show, ever, in the results list" (11 Dec 2026).

Enforced by checks: `src/components/results/AboutTab.tsx::SimilarPlaces`.

Story and reasons: memory note `feedback_similar_places_region_first`.

### P16. Similar places cards compare only the traveler's own interests, highest weight first in each row; none of their interests is ever left out

Owner: "It seems to be showing my interests but not only my interests, and not all of my interests." Then: "yes let's use your interests only, with your top interests showing first in the emoji rows where applicable" and, on the four left-out interests, "i'm not sure i agree with all of those exclusions" (12 Dec 2026).

Enforced by checks: `src/lib/scoring/similar-places.ts::myInterestKeys`, `tests/scoring/similar-places.test.ts::highest weight first`.

Story and reasons: memory note `feedback_similar_places_region_first`.

### P17. Similar places cards: an interest shows when either place scores 5+; a gap of the admin tie gap (0.7) or less is about even, bigger is a win, the same both ways; up to 6 icons a row; only the pricier place gets a price tag; Off season only when none of the traveler's interests reaches 5 there that month

Owner: "Why not lower the threshold from 7 to 5? ... no need to cap any row at 3 interests now. Let's up that to 6." On the old 1.5-point rule: "I didn't realize it ever did that 1.5 thing. Weird." Then: "Let's do .7 or less = tie, for now. Make this an adjustable value" and, on price, "just show a pill for more expensive or much more expensive on whichever one is more expensive. If prices are similar, we show nothing." (12 Dec 2026). Off season at 5 and only his interests: answer cr-offseason on the Whole App Code Review page (12 Dec 2026).

Enforced by checks: `src/lib/scoring/similar-places.ts::SIMILAR_SHOW_AT`, `src/lib/scoring/matchSettings.ts::similarTieGap`, `tests/scoring/similar-places.test.ts::a gap of 0.7 or less is about even`, `tests/scoring/similar-places.test.ts::goes only on the place that costs more`, `tests/scoring/similar-places.test.ts::uses the card bar of 5 and only the traveler`.

Story and reasons: memory note `feedback_similar_places_region_first`.

### P18. Every result card keeps one fixed height: a long name may wrap onto a second line at full size on the Departures ticket (never a third), and is cut with an ellipsis on the normal card; the region line is always one line

Owner: "please note all cards must always stay the same fixed height." (13 Dec 2026), on the trial Departures tickets, where long names such as Dominican Republic had wrapped onto two lines and made those tickets taller. Later the same day, comparing Rocky Mountain National Park wrapped and shrunk to fit: "i like the wrapped version" (two lines at the same size, inside the same fixed height).

Enforced by checks: `tests/components/card-fixed-height.test.ts::cardHeightProblems`, `tests/components/departures-ticket-d.test.ts::previewTicketHeightProblems`.

Judgement: The blurred list before the unlock uses the same height (16 Dec 2026: "The list should start with #1 below the quiz box"; its tickets had no height and their stamps rose over the heading). Any new look or variant of the result card sets its height and caps the name at two lines (or one) and the region at one; add its stylesheet to tests/components/card-fixed-height.test.ts.

### P19. The interest bars on a place's For You tab are all one fixed height, with or without a second line under the name; the name and that line never wrap

Owner: "make sure the interest bar charts on the "for you" tab are always all the same fixed height." (13 Dec 2026), on the trial Departures look, where bars with a second line under the name stood taller than the rest.

Enforced by checks: `tests/components/interest-bar-fixed-height.test.ts::barHeightProblems`.

Judgement: Any new look or variant of the For You bars keeps one row height for every bar; add its stylesheet to tests/components/interest-bar-fixed-height.test.ts.

### P20. The Departures score boards spin only when the lens changes (a different interest or month, so scores change); a filter such as Hide visited or Show saved moves the tickets but never spins a score

Owner: "when a user clicks "hide visited" or "show saved" the numbers should never spin. those are just filters, those don't change the lens by which we're evaluating a place." (13 Dec 2026).

Enforced by checks: `src/lib/results/lens.ts::lensChanged`, `tests/components/spin-only-on-lens-change.test.ts::Hide visited or Show saved`.

Judgement: Any new animation on a score (flip, count-up) runs only when the score itself changes, never because a filter took places in or out.

### P21. On the For You tab a bar never runs under its percentage, and the "Not here" row is the same box as every other row

Owner: Sending phone screenshots of Costa Rica's For You tab (a dashed bar end cutting through "51%"): "Little glitch in showing the numbers, see mockup. The NA bar is also a different size and shape, it should match." (14 Dec 2026).

Enforced by checks: `tests/components/interest-bar-number-column.test.ts::barNumberProblems`.

Judgement: Any new bar row keeps its number in a column the bar stops short of, and gives the "Not here" row no box of its own, so it looks like every other row. (The hairline outline over the bars went with review A6, 15 Dec 2026: rows are filled as in the normal look, P40.)

### P22. The last departures board in onboarding settles on the top 5 (then spins to empty, P30), says "Top 5 – Draft" in its top right corner, and is only as wide as all but the longest tenth of place names need

Owner: "top right corner at the end should say 'top 5 - draft' also we can make the width a bit narrower, maybe size it to all but the 10% longest place names can fit. does not need to be really accurate here, it's just for effect." (14 Dec 2026).

Enforced by checks: `tests/onboarding/final-board.test.ts::finalBoardCells`.

Judgement: The board shows short forms (the part before "&", without "National Park"), which put the longest tenth at 16 letters; a top name still longer gets initials for its first words (N. TANZANIA), never a wider board.

### P23. In the Departures look the chosen month keeps its score colour at full strength and the other months fade back: no box, no grey tracks, no narrower bar, no black label

Owner: Sending phone screenshots of Panama and Sri Lanka: "the highlighted month design looks bad". From the mockups he picked "4 · Keep the colours" (14 Dec 2026).

Enforced by checks: `tests/components/departures-place-tabs.test.ts::monthMarkProblems`.

Judgement: One mark for the chosen month, the same on the For You and About tabs, in light and dark.

### P24. The For You tab keeps its design but stays a notch quieter: thin chip outlines, a softer chosen yellow, smaller score bubbles (the script verdict and light row fills were replaced by P40)

Owner: On calmer For You mockups: "Neither of those. How about keep the same design but make it 10% quieter in subtle ways" (14 Dec 2026).

Enforced by checks: `tests/components/departures-place-tabs.test.ts::P24`.

Judgement: A new element on the For You tab does not add another strong colour or a heavier outline; the flip-tile score stays the one loud thing.

### P25. In the Departures look the Costs tab keeps the range and cost note on top, then a receipt with the prices and the hotel chart; hotel weeks print as black barcode bars that still read as a month chart

Owner: "I still want the overall blurb at the top. Try doing that above the receipt. So receipt is the cost items + hotel costs, and make the hotel costs look a bit more like a bar code. But still clearly a month chart." (14 Dec 2026).

Enforced by checks: `tests/components/departures-place-tabs.test.ts::P25`.

Judgement: The receipt never shows a total or anything not in the place's cost data; month letters and the average line stay under the barcode.

### P26. In the Departures look, helper tips are small cards in the page's paper and ink with a thin outline and a blue edge, and a thin blue ring; never solid red

Owner: "The helper tips are loud and jarring. Redesign those to be a little less loud and fit in with the page a little better" (14 Dec 2026).

Enforced by checks: `tests/components/departures-place-tabs.test.ts::loudTipProblems`.

Judgement: A tip is still easy to spot, by its position, outline and ring, without being the loudest thing on the screen.

### P27. The scrambled onboarding boards never end on anything: at the end they land, show a moment, then spin every letter away to a blank board; in light mode the boards are a lighter slate grey

Owner: "Now make it so the onboarding animations never end on words. They 'land' and show for a moment, then spin until all the letters are gone and it's blank again. Also, make the whole thing more gray/lighter for light mode." (14 Dec 2026).

Enforced by checks: `tests/onboarding/board-words.test.ts::spinOutFrame`.

Judgement: The last board (the top 5 before the list) still ends on the top 5, which he asked for separately (P22).

### P28. On the scrambled boards a real place name stays up at least 1.5 s, and the last landing holds before spinning away (hint words removed 18 Dec 2026, P120)

Owner: "I still couldn't really make out the real place names in the early onboarding animations. And I sure didn't see the vertical hint words. Maybe make the pauses a bit longer so those are more visible?" (14 Dec 2026).

Enforced by checks: `tests/onboarding/board-words.test.ts::P28`.

Judgement: Watch one moment on a phone: at least one name must be readable.

### P29. (Replaced by P120, 18 Dec 2026: no hint words at all) Hint words on the scrambled boards are read down one column of ordinary left-aligned rows, in the same tiles and letters as the place names; no blank board, no fragments, no highlight

Owner: "for the vertical words, i did not actually want it to look like scrabble. i wanted all the 'words' to still start from the left side, and the normal shape of the letters (same shape as will eventually spell out the place names) forms the vertical hint words." (14 Dec 2026).

Enforced by checks: `tests/onboarding/board-words.test.ts::hintWordProblems`.

Judgement: Watch a moment after interests are picked: the board should look like a list of names, and the word only appears to someone reading down.

### P30. The final onboarding board shows the draft top 5 for a moment, then spins to an empty board like the others

Owner: "even the final animation screen should spin to empty at the end, after showing the draft list" (14 Dec 2026).

Enforced by checks: `tests/onboarding/board-words.test.ts::P30`.

Judgement: The draft list must stay up long enough to read the five names (FINAL_HOLD).

### P31. In the Departures look the animation page shows only the board, one Travel DNA row with a hairline, and one sentence; Next up waits in a footer whose space is kept so nothing moves

Owner: "This is kind of a weird jumble of effects and information, some of it is always here, some appears, let's re-envision so the page is simpler and there aren't so many things competing for your eyes. Keep the basic place board animation, and work in into a new design that is better, simpler, cleaner." (14 Dec 2026).

Enforced by checks: `tests/onboarding/board-words.test.ts::P31`.

Judgement: Anything new on this page replaces something rather than adding to it.

### P32. Every onboarding page with the spinning place board, the intro included, uses the same simple layout: board, Travel DNA row, one sentence, footer

Owner: "simplify the intro page the same way if you mean a page with the spinning place boards animation. all those similar pages should look similar." (14 Dec 2026).

Enforced by checks: `tests/onboarding/board-words.test.ts::P32`.

Judgement: A new board page reuses gm-dp; it does not bring back the numbered steps or the separate meter.

### P33. In the Departures look, tips stand out clearly in dark mode, sit close to what they point at (over the visited / saved row rather than below it), and mark their target with a light running round a thin outline, not radiating rings

Owner: "The new helper bubbles are too subtle, at least on dark mode plus they're weirdly low. The row that says 'places visited, hide visited, show saved' is probably the best thing to hide." and "The animation on the pill you are supposed to tap, with the circles radiating out of it, looks cheap and basic." (14 Dec 2026).

Enforced by checks: `tests/components/departures-place-tabs.test.ts::P33`, `tests/components/place-card-tips.test.ts::list tips`.

Judgement: Look at a tip in dark mode on a phone: it must be the first thing the eye finds, without going back to solid red (P26).

### P34. Before the list unlocks, progress shows once: the bar with a lock that says how many answers are left, plus the DNA % in the top corner. No % beside the bar, no "more to unlock" line, no pill on the list (both looks)

Owner: On five progress markers in the final quiz: "We must remove at least 1, and up to 3, of these repetitive components." Then: "Go with Remove 3. make this change in both design versions of the app." (14 Dec 2026).

Enforced by checks: `tests/onboarding/quiz-progress.test.ts::P34`.

Judgement: A new progress cue on this screen replaces one, never adds a sixth.

### P35. The Cost tab names the hotel chart "Hotel costs" with how much prices vary (steady all year, mild, moderate, high or extreme variation), short enough to fit one line on a phone

Owner: "Cost tab: 'cost seasonality - high' change to 'hotel costs - high variation throughout the year' if that doesn't fit, with each high/moderate/low etc option, then find something similar that does fit." (14 Dec 2026).

Enforced by checks: `tests/cost-seasonality/card.test.ts::HOTEL_COST_LEVEL`.

Judgement: Measured on a 375 px phone: the full phrase needed up to 397 px against about 299, so "throughout the year" was dropped; the month letters under the chart say it.

### P36. In the Departures look each similar-place postcard has a thin printed frame inside its edge and the month written in script at the top; tapping an emoji slides the details out from under the card like a manila airmail envelope, and the card never grows

Owner: "put a little postcardish border around them, just inside the edge. We need to make it somehow more obvious this is for the chosen month ... Maybe show the month in the cursive font at the top?" and "postcards don't expand. Maybe that shows up from underneath, like an envelope of a different color being slid below the postcard?" (14 Dec 2026).

Enforced by checks: `tests/components/departures-place-tabs.test.ts::P36`.

Judgement: The envelope text says the month too ("in May"); room for a two-line envelope is kept below the cards so nothing moves when it opens.

### P37. An interest bar never says what a place lacks: no reason lines from answers, and no ✗ except for a short list of chips where the miss is the whole story: whale species, big-wave or longboard surf, the kind of fish, the kind of skiing, Southern sky and Southern lights

Owner: Monterey & Big Sur: "Wildlife viewing Xs are weird and bad. X snorkeling for Big Sur is bad and probably bad everywhere. im back to leaning towards saying 'no showing the lack of something, only matches'" then, on my short list of exceptions, "Sure, let's try it." On the answer-based lines ("Not your kind of boat"): "yes, remove those too" (15 Dec 2026).

Enforced by checks: `tests/scoring/score-explanations.test.ts::MISS_SHOWN`.

Judgement: A chip joins the list only when a place famous for the interest would read as a mistake without the ✗. Amends P11.

### P38. Every interest bar that chips or answers moved has a small ⓘ by its percent; tapping it says "Scores a base X in <month>, adjusted higher/lower based on your specific selections." (both looks)

Owner: "I still think we want a little i sign for every place that would have been high (or low) but adjusted based on chips and answers. It can just say 'scores a base 7.4, adjusted higher based on your specific selections' so it's a bit generic." (15 Dec 2026).

Enforced by checks: `tests/scoring/score-explanations.test.ts::adjustNote`.

Judgement: The month is added so the base cannot be read as a yearly score (his Yosemite/Monterey confusion).

### P39. In the Departures look, one thing chosen from a set (a month, a week, a trip length, an answer card) is Hawaii Yellow with a fill; a switch that can be on or off follows P70 (round, solid navy on, paper with a thin rule off); an empty field has a plain grey edge

Owner: On my screen-by-screen review (15 Dec 2026): on The basics, where switched-off options looked brighter than switched-on ones, "ok"; on one blue outline meaning chosen, on and an empty field, "let's keep yellow for chosen"; on the thin outline of a chosen answer card, "ok".

Enforced by checks: `tests/components/review-dec15.test.ts::choiceStateProblems`.

Judgement: Any new picker in the Departures look uses one of these two states, never a third colour for chosen; an off switch is never brighter than an on one.

### P40. The Departures place page keeps the normal look's quality colours: the verdict ("Excellent match") is plain text coloured by quality, and each interest row is a full coloured bar, not a thin line, with clear colours at night

Owner: On "Excellent match" written in red script: "Let's just revert back to the classic: colored and normal writing. we'll find other places to the script". On the thin bars: "let's just revert to the classic version of this feature. i never wanted to remove the color bards, I just said the colors looked muddy." (15 Dec 2026).

Enforced by checks: `tests/components/review-dec15.test.ts::placeColourProblems`.

Judgement: When a colour looks muddy, fix the colour; never take the colour away. Script is kept for places where it carries no meaning (the postcard month).

### P41. In both looks: My Stamps opens on every place when none are marked yet; the Similar places detail line ends "in <month>"; a similar place you have been to shows its stamp (a postmark in Departures); no "Aug · 200 places" line above the list; a disabled button stays readable

Owner: Review items B1, B2, B6: "ok"; B3: "should be a stamp, to match the other stamp styling, but yes"; B8: "yes" (15 Dec 2026). Not taken: B4 "skip for now", B5 "no", B7 "does not bother me in classic, leave as is".

Enforced by checks: `tests/components/review-dec15.test.ts::cascadeProblems`.

Judgement: A Departures change that alters what a person learns or can do goes to the normal look too, after his yes; styling alone stays in Departures.

### P42. In the Departures look: the blurred list during the quiz is tickets; the empty stamp box on a ticket marks the place visited; the intro keeps both steps and says interests are stored; regions are in sentence case; inside a page there is one bold heading style; the receipt has thin margins so items fit on one line

Owner: Review items A9 "yes agree", A13 "let's make it tappable for now", A7 "revert to closer to the old text", A11 "let's try it", A12 "sounds good", A10 "The wrapping is mostly due to the receipt styling and its margins, can we make the margins thinner first?" (15 Dec 2026).

Enforced by checks: `tests/components/review-dec15.test.ts::departuresReviewProblems`.

Judgement: Read a long receipt item on a 375 px phone: it fits on one line, or the receipt is too narrow.

### P43. In the Departures look the score digits on the split-flap tiles are tinted by quality (green, light green, amber, orange, red, on the normal look's cut-offs); the tiles stay black

Owner: On the mockup of two ways to bring back score colour (coloured digits or a coloured bar under the board): "yes, A" (15 Dec 2026).

Enforced by checks: `tests/components/review-dec15.test.ts::flapColourProblems`.

Judgement: Every new place a score board appears uses DpFlaps, so it gets the colour; never a plain white board.

### P44. In dark mode the Departures receipt and postcards are a dimmed cream, not bright paper; they keep the dark inks

Owner: On the mockup of today's cream, a dimmed cream and a dark night paper, where I picked the dimmed cream: "ok, let's do that" (15 Dec 2026).

Enforced by checks: `tests/components/review-dec15.test.ts::nightPaperProblems`.

Judgement: Any new paper object in this look (a ticket stub, a tag) follows the same rule at night.

### P45. Every interest row on a place's For You tab shows a score out of 10 with one decimal (9.2), like the place score and the chips, never a percent; in daylight score text uses a darker shade of its colour so it reads at 4.5 to 1 or better (both looks)

Owner: On score text reading at 2 to 2.7 to 1 on white: "ok, but should these even be percents in the first place? I was thinking they should just be numbers too." (15 Dec 2026, light-mode review L6).

Enforced by checks: `tests/components/review-dec15.test.ts::scoreTextProblems`.

Judgement: Bars and charts keep the bright score colours; only text (a verdict, a number, a rank) takes the -ink shades.

### P46. In the Departures look a 10.0 fits inside the ticket stub with room to spare (narrower tiles and decimal column); in daylight the look uses the normal look's score colours everywhere; unchosen tiles, cards and chips have the light outline

Owner: Light-mode review, 15 Dec 2026: L1 "that 10.0 sure doesnt fit the space well ... maybe just give less space for the decimal point column"; L2 "agree".

Enforced by checks: `tests/components/review-dec15.test.ts::lightModeProblems`.

Judgement: Look at a 10.0 ticket on a 375 px phone: the board must not touch the stub's edges.

### P47. In the Departures look the blurred list during the questions shows ticket shapes only: no score boards and no rank receipts; receipt emojis have a clear space before their item

Owner: L3: "let's leave them out, the scores are the final verdict, not rendered yet. similarly, leave the rank receipt out of this phase as well". L5: "yes let's add a space back in between the emojis and the item descriptions on the receipt" (15 Dec 2026).

Enforced by checks: `tests/components/review-dec15.test.ts::blurredAndReceiptProblems`.

Judgement: Nothing that looks like a final result appears before the list unlocks.

### P48. In the Departures look each typeface has one job: Oswald capitals for titles and place names, Libre Franklin for everything you read (headings, labels, badges, tabs, fields, regions), IBM Plex Mono only for what a machine prints (board, scores, numbers, rank slips, receipt, step counters), Yellowtail only for the postcard month; sizes come from 11, 13, 15, 17, 20, 26 px (16 px for inputs); spaced capitals only on titles, the board and the receipt headings

Owner: L4: "we should probably do a bigger review to see how many fonts we have going on now ... where we should be changing fonts to not have too much of a chaotic jumble." Then: "go ahead and make the font changes you proposed." (15 Dec 2026)

Enforced by checks: `tests/components/review-dec15.test.ts::fontRoleProblems`.

Judgement: Drawn graphics (flap tiles, passport stamp lettering, the postcard script) keep their own sizes.

### P49. "Where have you been?" ends the You part of onboarding in both looks: nine region buttons in an even 3 by 3 (Europe in the middle, Africa middle right, Oceania bottom middle, Antarctica bottom right), none double width, no checkmarks, nothing pre-picked (not even the home region); My stamps opens only the pages picked there or holding a stamp and folds the rest to one line

Owner: r4-been: "we don't use checkmarks anywhere so let's not use checkmarks ... Come up with a fun design for this that doesn't force one to be double width." r5-been: "yes, let's do #1. put europe in the middle, then africa middle right, oceania bottom middle, antarctica bottom right ... pick a new emoji for africa (elephant?)". r6-been: "good except i don't want the home stamp. build this in to the onboarding flow! Build it into both styles, departures and classic." (15 Dec 2026)

Enforced by checks: `tests/onboarding/been.test.ts::beenScreenProblems`.

Judgement: A trip begun before the question existed (never asked) opens every page, as before.

### P50. Departures tickets print the rank and the score (no stapled receipt, no flap tiles on a ticket): "No." on its own row with the number under it, top-left, and "SCORE" at the same height on the stub, the two numbers the same size; the place name's own line on the ticket's middle line with the region below, all on one left edge; gray night tickets with notches; every ticket carries its place's postage stamp, stuck on and postmarked as if by hand (each place its own spot, a little left or right, higher or lower, some straight, and its own postmark angle, ink and blur, fixed per place), and the bookmark at the middle of the stub's bottom-right quarter; the list's tips point at the stamp and the bookmark

Owner: r5-numbers: "option D, we print both the score and the rank on the ticket? and just get rid of the whole "receipt stapled to the front" idea". r4-shade: night tickets "all the way to gray". 16 Dec 2026: "the place name (not the whole place name/locator place combo) is vertically centered. and the No. 03 is directly above it, with the No on its own row. All things left justified on the same column edge"; "nudge the score/rank down a hair and bigger by a hair"; "make it look like real stamps added imperfectly by a human. same for the "sent" stamp, they should have slightly different angles, intensity, blur etc."; "move 50% back toward keeping them centered horizontally".

Enforced by checks: `tests/components/departures-ticket-d.test.ts::ticketDProblems`, `tests/components/departures-ticket-d.test.ts::ticketTipProblems`.

Judgement: Look at a list on a phone in light and at night: a two-line name may sit close under the rank (he accepted that, round 10) but must not touch it; no two neighbouring stamps should look placed by a machine.

### P51. Saved places and stamps belong to the traveler, not to a trip: one list kept across trips and visits (each trip shows those places scored for itself); every tap on a bookmark or stamp is stored at once, except in a ?fresh=1 preview

Owner: "When you save, should you be saving for you in general or for your specific trip?" ... "Yes, across trips." (16 Dec 2026). Until then both were kept only in memory and vanished on refresh.

Enforced by checks: `tests/onboarding/marks.test.ts::marksProblems`.

Judgement: If testers ask to keep different picks for different trips, that is a new feature (named lists), not a change to this rule.

### P52. The list's filter row is design B2 in both looks: All and Saved as underlined tabs with counts, Hide visited as a switch, greyed out (not hidden) while there is nothing to filter; My stamps is a globe beside the DNA meter; everything on the top row centres on the trip name's line; the globe is 25px and the % beside the DNA tiles is no bigger than the tiles; Hide visited greys out when no place in this trip's list is stamped; the row is tight (32px tabs); the trip name is 14px

Owner: "I'm interested in b, let's try 3 versions of that" ... "Change the month to September and the passport icon to a globe or map. Use the middle option." ... "Ok align all the stuff on the top row, then build it. In both versions." ... "the globe looks a tad small, and the % next to the dna ticker looks too big/ takes up too much horizontal space" ... "hide visited should similarly gray out if nothing is marked as visited" ... "My July 2027 trip in top left corner, make it a hair smaller?" ... "The all/saved/hide visited bar takes up way more vertical space than it needs to, tighten that up" (16 Dec 2026).

Enforced by checks: `tests/components/list-row-b2.test.ts::rowB2Problems`, `tests/components/list-row-b2.test.ts::pctProblems`.

### P53. The line under the trip name shows only when it adds something: it is left out when the name already says the month and year and the trip has no length, region limit or other settings

Owner: "What's the point of that 'Aug 2027' under the my trip row?" ... asked whether to hide it when the trip name already says the month: "Yes" (16 Dec 2026).

Enforced by checks: `tests/onboarding/trip-line.test.ts::tripLineProblems`.

### P54. Postmarks are smudged, never blurred: crisp lines with one side printed thicker, as if rocked onto that side; each place's postmark lands at its own angle, spot and size

Owner: "the stamps on the stamps are all too blurry ... stamps do not get blurry. They get smudged. Come up with a new styling that remove the blur and adds just a bit of smudge, eg extra thick edges on one side vs the other due to the way someone stamped it. Also, the orientation and placement for the sent stamps should all be slightly different" (16 Dec 2026).

Enforced by checks: `tests/components/departures-ticket-d.test.ts::postmarkProblems`.

### P55. When a place moves in a re-sort, its printed rank goes heavier for a beat; nothing on a ticket flashes red

Owner: "The score is showing up as red for a second, for some. Is that a bug?" (16 Dec 2026). The red was the rank number's moved-place cue.

Enforced by checks: `tests/components/departures-ticket-d.test.ts::rankFlashProblems`.

### P57. Departures My stamps: each open page carries passport entry stamps, one per US state or country you have a stamped place in (both states for a place across a state line), overlapping each other and the page title

Owner: "let's make sure the passport stamps can overlap each other, and overlap the section headers too, the way real passport stamps are a bit all over the place" (15 Dec 2026, round 2), "ok i like it" (round 3), then "My stamps: looks like you never implemented the country/state stamps at the top of each section?" (16 Dec 2026).

Enforced by checks: `tests/components/stamps-page-dec16.test.ts::entryStampProblems`.

### P58. Every slide-up comes up to the same height, 16px from the top of the screen

Owner: "Also this slideup should come higher, almost to the top. Every slide up actually." (16 Dec 2026). They stopped 52px short (place and stamps sheets) or at 88% and 94% (onboarding sheets).

Enforced by checks: `tests/components/stamps-page-dec16.test.ts::sheetHeightProblems`.

### P59. The My stamps band (Departures) is one thin line: title and count side by side, 20px title, 5px padding

Owner: "Make the my stamps sticky header bar substantially thinner (less tall)" (16 Dec 2026).

Enforced by checks: `tests/components/stamps-page-dec16.test.ts::stampsHeaderProblems`.

### P60. In the Departures look, every place that can be saved or stamped works like the ticket: tap the postage stamp to postmark it (been here), tap the bookmark to save; no Visited / Save pop-up

Owner: "the new way we do saves and been to stamps was not propagated everywhere it needs to be in the app. where else needs an update? find all the places and then make the update" (16 Dec 2026).

Enforced by checks: `tests/components/marks-and-pills-dec16.test.ts::marksProblems`.

### P61. Departures filter pills are true circles (30px then; 32px with no outline since P88), emoji 17px or more; the picked pill is the earlier soft Hawaii Yellow with emoji and name side by side: no disc behind the emoji, no lift

Owner: "I want the emoji filter pills to be truly round ... make the circles as small as possible without shrinking the emojis too much ... the selected pill could look better" (16 Dec 2026). Then: "The new round emoji pills with the borders look bad. Go back to how they were before, except make them round." (17 Dec 2026).

Enforced by checks: `tests/components/marks-and-pills-dec16.test.ts::pillProblems`.

### P62. The search box says places, never destinations

Owner: "The search bar says search destinations but I think that is the only time we use the word destinations. Call it places for now?" (16 Dec 2026).

Enforced by checks: `tests/components/marks-and-pills-dec16.test.ts::searchWordProblems`.

### P63. Welcome back has no "no need to answer all that again" line; a Show all link expands the Travel DNA to every interest and preference, with an edit pencil for the whole Travel DNA and one for the interests

Owner: "Welcome back screen - get rid of the no need to answer all that again and replace with a way to expand to show all. In the expanded view, there should be an edit pencil. In the expanded view of interests there should also be an edit pencil." (16 Dec 2026).

Enforced by checks: `tests/onboarding/welcome-show-all.test.ts::welcomeProblems`.

### P64. Picking a pill, chip or answer card never changes its size: the picked border is the same width as the unpicked one, any extra weight drawn inside

Owner: "Top interests: picking chips still forces a wrap. There was supposed to be a rule that all pills have a fixed width regardless of whether they are picked/bolded or whatever." (16 Dec 2026).

Enforced by checks: `tests/components/picked-same-size.test.ts::pickedGrowthProblems`, `tests/components/no-bold-on-select.test.ts::no selected-state rule`.

### P65. In the Departures look a chosen chip is a solid blue fill with page-coloured letters; an unchosen one is paper with a light outline

Owner: "the chosen chips and unchosen are hard to tell apart / white with no border vs gray with a border look about equally chosen - fix this" (16 Dec 2026).

Enforced by checks: `tests/components/picked-same-size.test.ts::chosenChipProblems`.

### P66. The departures board says Sorting only while it has letters; Continue (or moving on) waits until every letter has cleared

Owner: "Destination board: sorting should go away when the letters clear out. Also, the continue button should activate right when the letters clear out, right now it activates before." (16 Dec 2026).

Enforced by checks: `tests/onboarding/board-clears-first.test.ts::boardTimingProblems`.

### P67. Trip-setup wording says only what the app does: short trips favour short travel, no helper under Flying from, no "we estimate flights" once an airport is picked, "selections" not "trip constraints"

Owner: "How Long: Places far from home rank lower… change to 'Shorter trips will prioritize places with shorter travel times'. Remove helper text on 'flying from' ... Remove 'we estimate flights from your airport' since we don't do that yet, exactly. ... this is the only time we say 'trip constraints' maybe just selections?" (16 Dec 2026).

Enforced by checks: `tests/onboarding/trip-setup-dec16.test.ts::tripWordProblems`.

### P68. A picked airport shows the airport-sign plane, never a map pin; a finished chapter is the app's score green; only board rows that land on a place light green; the go-lamp on Continue sits on board pages only

Owner: "use an airplane symbol instead of a red pin symbol, try to stick close to the universal airport symbol" / "the 'you' turns green with a check mark, but the green is too dark, doesn't look green. Use the real green" / "at right there are 6 dots that turn green but only 5 places" / go-lamp: "let's try your proposal. add it to the real app." (16 Dec 2026).

Enforced by checks: `tests/onboarding/trip-setup-dec16.test.ts::signProblems`.

### P69. Search says when a trip hides a place (a part of the world or kind turned off, a long flight), with the reason, instead of calling it a specialist place

Owner: "I just unticked 'city' - I assume it will dock score for Paris etc. where and how is that shown when I'm on the Paris chip? Same for continents I turn off? Or are those fully hidden?" (16 Dec 2026). They are fully hidden; search used to label them "Specialist".

Enforced by checks: `tests/onboarding/trip-setup-dec16.test.ts::searchHiddenProblems`.

### P70. Every Departures picker that switches things on and off uses one chip: round, solid navy with page-coloured letters when on, paper with a thin rule when off, the same 1px border both ways

Owner: "The basics: wait now the chip styling for chosen/not chosen is different? Propose one unified style." / "What kind of place: why are some chips squared and some rounded? Propose one unified style for everywhere" / on the mockups: "yeah let's go with round. it matches the emoji filters and round pills in the main app." (16 Dec 2026).

Enforced by checks: `tests/onboarding/kinds-sink-dec16.test.ts::chipStyleProblems`.

Judgement: A new on/off picker in the Departures look uses these classes or the same values; picking ONE thing from a set (month, week, trip length) keeps its Hawaii Yellow tile (P39).

### P71. The Travel DNA figure on the board pages lives in the board: once the letters leave, the bottom row prints last time's figure right-aligned in yellow, then spins slow-fast-slow up to this time's; Continue and its lamp switch on when it locks

Owner: On the DNA mockups: "i was picturing using the exisitng grid spaces, just using the bottom row/right justified. And when all the letters leave, the text appears (in yellow) and does a quick spin from the last % complete up to the new % complete ... increasing velocity, fast spin up toward the new normal, then decrease velocity and lock in the new number. like a parabola." then "I like this. let's do it." (16 Dec 2026).

Enforced by checks: `tests/onboarding/kinds-sink-dec16.test.ts::dnaBoardProblems`.

### P72. Where in the world uses the same nine parts as Where have you been? (Canada, US, Mexico Central America & Caribbean, South America, Europe, Africa, Asia, Australia & the Pacific, Antarctica) on the one map with a pill each; Greenland is grey, darker than an off part; the map starts at Alaska; old six-part choices carry over

Owner: "Where in the world. These do not match the regions we picked earlier. Propose a new design that matches that a little better. I like Australia & the pacific better than oceania." then on the mockups: "let's do b. make sure greenland gray. darker gray than the 'unpicked' color. also tripm that bit of russia from the far left so that alaska reches all the way to the left side of the map." (16 Dec 2026).

Enforced by checks: `tests/onboarding/kinds-sink-dec16.test.ts::P72`.

### P73. Fixes from the 16 Dec pass: search uses the list order on screen; the trip line never lists regions; the region setting is called Regions everywhere; the kinds hint reads "Everything is on. Tap to tighten your list."; Mexico/Central America and South America clearly different colours; Greenland keeps an edge in dark mode; small buttons get a ~44px tap area; the board line says the DNA is updated once the count locks; All comes first in both lists

Owner: On the findings page (17 Dec 2026): search "yes, for sure!"; trip line "better yet, dont even include the places here. it will never fit well."; "how about regions?"; "How about keep it simple, Everything it on, tap to tighten your list"; "bigger problem to me is that central and south america look too similar in color."; Greenland, tap sizes and the small leftovers "ok".

Enforced by checks: `tests/onboarding/pass-dec17.test.ts::P73`.

### P74. My stamps: pages are the nine Regions in the map order with the been-page names (Antarctica included); entry stamps are ink outlines only (no filled shapes), speckled, heaviest on the side they were rocked onto, never dated, and only nick the title at the edges (they overlap each other: P83); album stamps and postmarks are placed per place like the tickets; "Only visited" is the Hide visited switch

Owner: "Stamps page does not match the “been to” page and place picker map. Oceania for example. Also Antarctica is missing. And all stamps should look like actual passport stamps, make them much more realistic. add a little texture, add some of the effect where it has been stamped at an angle so one side is darker than the other. No colored solid triangles or other spaces with white text. Same for the sent stamp on the postage stamp ... Overlaps of passport stamps with other text should not be so extreme. Just some overlap at the edges. ... Make the show visited only match the styling of the “hide visited” on the main results page. Call it “only visited”" (17 Dec 2026).

Enforced by checks: `tests/onboarding/pass-dec17.test.ts::P74`.

### P75. In the Departures look a ticket is never see-through: tickets that move slide at full ink; one leaving slides down behind the others and is hidden once covered; one arriving comes up from behind; the list's first rise is a slide with no fade, and tickets that join later do not replay it

Owner: "The tickets moving animation is a little weird. Some of them seem to “fade out” as they slide, which is weird. They should slide if we want a ticket to fade out, it should just disappear behind another ticket halfway down the screen. Tickets should never show up as half transparent. Do a couple mockups of alt animations." (17 Dec 2026).

Enforced by checks: `tests/components/motion-pin-stamps-dec17.test.ts::ticketFadeProblems`.

### P76. In the Departures look the red pushpin leads every place line: tickets, the blurred preview, the place page header, the My stamps rows and albums, the Compare cards

Owner: "Can we bring the red pushpin back to the locator place, on the results and the place cards and everywhere it appears?" (17 Dec 2026).

Enforced by checks: `tests/components/motion-pin-stamps-dec17.test.ts::pinProblems`.

### P77. Each country's entry stamp follows the look of its real ones (studied from passport stamp photos): Schengen countries share one stamp (rounded box, ring of stars with the country letters, plane, entry arrow, the country in red); others have their own outline, face, sizes and placement (Japan round, Indonesia a drawn triangle, Australia an oval, Canada its flag band); US states mix four kinds; outlines only, never a date

Owner: "new passport stamps look better, except they are all int he same font. let's use different fonts and different text styles and sizes and placements within them. look at real passport stamps for each country if you can. All EU or shengen stamps look similar, for example." (17 Dec 2026).

Enforced by checks: `tests/components/motion-pin-stamps-dec17.test.ts::stampVarietyProblems`.

Judgement: A new country gets its own design in entry-stamps.ts after looking at photos of its real stamps; one with none to go on uses a generic kind, never a copy of another country's.

### P78. (Replaced by P113, 18 Dec 2026) Departures ticket re-sort is "tuck under": a ticket leaving tucks under the one just below it and is gone; a newcomer slides out from under the ticket above its slot; tickets that move slide at full ink

Owner: "sure, let's try ticket animation B" (17 Dec 2026, picking from the artifact "Ticket motion: three ways to re-sort").

Enforced by checks: `tests/components/motion-pin-stamps-dec17.test.ts::rideProblems`.

### P79. In the Departures look a tap on a month in an interest's chart first scrolls the month card fully into view (when it is below the fold), then changes the month, so the change is seen

Owner: "Place card intro animation: when it says “tap any month to see how it compares” you often can’t see the change since it happens below the jump. How do we fix this? ... tapping the month first scrolls down the page as needed and then the month change happens?" (17 Dec 2026).

Enforced by checks: `tests/components/place-card-dec17.test.ts::monthTapProblems`.

### P80. In the Departures look the month card under an interest's chart is one line, "In <month>" and the score, with no match words ("Poor match" and the like)

Owner: "Remove the words “poor match” from the month blurb at the bottom, and put the score and the month on the same line." (17 Dec 2026).

Enforced by checks: `tests/components/place-card-dec17.test.ts::monthLineProblems`.

### P81. While a place card is open in the Departures look, the page and the list behind it never scroll and the card never moves: the card's own scroll does not hand on, and swipes on its header and tabs do nothing

Owner: "Place card bug, sometimes, within a place card (I’m on the about tab) if I try to scroll the screen it moves the popup a little higher or lower not he page, and scrolls the main results screen instead, barely visible behind. Weird." (17 Dec 2026).

Enforced by checks: `tests/components/place-card-dec17.test.ts::sheetScrollProblems`.

### P82. In the Departures Costs help box the tier signs ($, $$ ...) are bold, apart from the dollar amounts, and each tier keeps its range on its line

Owner: "Costs tab: bold the $s in the gray tooltip help box that represent the ranges, to differentiate from he dollars that describe numbers." (17 Dec 2026).

Enforced by checks: `tests/components/place-card-dec17.test.ts::costKeyProblems`.

### P83. Entry stamps are laid like a real passport page: no even rows, each pressed partly over the one before by a different amount, lines of two to five that drift, tilts up to 16 degrees; each still shows at least two thirds of itself and stays inside its page

Owner: "Passport stamps still look too tidy. they should not all be one even rows etc. A bit more organic spacing and more overlap within the stamps themselves please. and more rotation." (17 Dec 2026).

Enforced by checks: `tests/components/motion-pin-stamps-dec17.test.ts::tidyStampProblems`.

### P84. In the Departures look the entry stamps land on a visa page: thin double rule, faint wave pattern, "VISAS" and a page number along the bottom edge, no seal; a region with no stamps draws no page, so it stays thin

Owner: "let's do A since we want the boxes to be pretty thin when they're empty" (17 Dec 2026, artifact "Passport area, list tips and the 10.0 lift").

Enforced by checks: `tests/components/pills-lift-dec17.test.ts::visaPageProblems`.

### P85. An answer lift (+0.5 a matched answer, at most 1.0) shrinks as a month nears 10: all of it up to 8.0, half at 9.0, a tenth at 9.8; chip bonus points are not shrunk

Owner: "sure!" (17 Dec 2026, to "+0.5, shrinks near the top" on the artifact "Passport area, list tips and the 10.0 lift"). Earlier: "how about stop at 9.9? and should we reduce the bump to .3 instead of .5?"

Enforced by checks: `src/lib/truths/truths.ts::M19`.

### P86. In the Departures look the Travel DNA page shows "How well we know you" on the black board with the figure on flip tiles, as on the results page; no colour bar

Owner: "Manage dna screen: that bar doesn't match anything else in the app now." Then, on the artifact "Manage DNA: meter, levels and interest boxes": "yes, A" (17 Dec 2026).

Enforced by checks: `tests/components/pills-lift-dec17.test.ts::dnaPageProblems`.

### P87. In the Departures look an interest's level on the Travel DNA page is set with four words (Curious, Like, Love, ★ Top), Top in the Top yellow; tapping the chosen one again turns it off; no dots

Owner: "And the 4 dots thing is confusing." Then: "yes, A" (17 Dec 2026). The interest boxes themselves: "none of these, hold for now".

Enforced by checks: `tests/components/pills-lift-dec17.test.ts::dnaPageProblems`.

### P88. In the Departures look the interest pills above the list and on the place card are one design: a 32px circle, emoji 18px, no outline when unpicked (a soft tint), the picked one soft yellow with its name; on the place card every score, the picked one's too, is a small tag on the pill's corner

Owner: "the emoji pills that filter the results list and the emoji pills that control the place cards for you tab are supposed to be the same feature. but they look way different ... come up with one final design that's consistent, closer to the small size than the bigger one, and without strong borders on the non-selected round emoji pills." Then: "yes, do this. the score for the selected interest should still sit on the pill border, like today" (17 Dec 2026).

Enforced by checks: `tests/components/pills-lift-dec17.test.ts::unifiedPillProblems`.

### P89. In the Departures look the first list tip (tap an interest to sort) sits above the interest pills, over the trip name, pointing down; a one-line tip needs only the room of one line

Owner: "i actually dont think it's terrible now, but try one where it's ABOVE the chips." Then, on the mockup: "yes, do this" (17 Dec 2026).

Enforced by checks: `tests/components/pills-lift-dec17.test.ts::tipAboveProblems`.

### P90. The Departures look is the app's default; the classic look is kept whole and comes back with ?skin=classic (DEFAULT_SKIN in skin-script.ts reverts it for everyone)

Owner: "i want to commit all this work, make the newer 'departures' version of the app the real version (save the classic view so we can revert if needed) and merge this all to be live" (17 Dec 2026).

Enforced by checks: `tests/components/pills-lift-dec17.test.ts::defaultLookProblems`.

### P91. The passport's entry stamps never cover each other's words (borders may overlap, tilts allowed for); they come in the order they were stamped and each is placed from the ones before it, so adding one moves none; they may hang up to 14px past the page's left and right edges

Owner: "stamps page: boxes should not hide text, existing country/state stamps should not move when new stamps are added. Let's have the stamps spill over the right and left border of the box a bit more." (17 Dec 2026).

Enforced by checks: `tests/components/stamps-dec17b.test.ts::stampPageProblems`, `src/lib/places/entry-stamps.ts::textClear`.

### P92. The passport's visa box has no paper of its own: the stamps page's own paper shows through it, darkened, inside the thin double rule; the heading's dashed rule does not cross it

Owner: "Stamps page, instead of a whole new background for the passport stamps section, how about we use the background that's already one the page (that is more passport-y) but just dark it inside the stamps box." (17 Dec 2026).

Enforced by checks: `tests/components/place-card-dec17b.test.ts::visaBackgroundProblems`.

### P93. A helper tip shows only once the button it points at has held still (STILL_MS); while the list re-sorts it hides instead of flashing at the wrong spot

Owner: "Changing sort pills in the results list, in dark mode, while the tip 2 of 3 is showing, gives a glitch" (17 Dec 2026). The ring and box jumped about 125px off their stamp twice during the re-sort.

Enforced by checks: `tests/components/place-card-dec17b.test.ts::tipStillProblems`.

### P94. Tapping months on a place card never moves the page: the line under the name stays one 22px line (the place gives way with "…"), each month text box is as tall as its longest month, and an open card never gets shorter

Owner: "on the place card, tapping different months on the for you tab is causing the page to jump up and down slightly" (17 Dec 2026). Causes found: the header line wrapped for long months; the For You and About month texts and the Similar places postcards changed height with the month.

Enforced by checks: `tests/components/place-card-dec17b.test.ts::monthJumpProblems`.

### P95. Basics: each row's hint ("Everything is on. Tap one to leave it out.") appears once, above its buttons; the climate rules sit behind an "i" like the cost tiers on the Costs tab; Where in the world shows no "x of 9 on" count

Owner: "Basics page: “everything is on, tap one to leave it out” appears both before and after the buttons. Let’s make it always before. The climate rules can be kept in a tooltip like the cost range rules on the costs tab. Where in the world: remove the “7 of 9 on”" (17 Dec 2026).

Enforced by checks: `tests/components/basics-dec17c.test.ts::basicsHintProblems`.

### P96. No ticket ever draws above the top of the results list: a ticket new to the list (the new No. 1 above all) slides out from under the list's top edge, never over the heading or the All / Saved / Hide visited row

Owner: "what i was seeing had the tickets themselves sometimes partially show above the show/hide/visited row" (17 Dec 2026).

Enforced by checks: `tests/components/basics-dec17c.test.ts::ticketAboveListProblems`.

### P97. Welcome back (Departures look): the Travel DNA box is built as in the welcome-dna mockup: Interests (one row of icons, Top ones ringed and first; one line naming the Top ones + how many more; "See all interests" opens one row each with a TOP tag and its picks), a thin rule, then Travel style as whole pills; no "no need to answer all that again" line; the P63 edit pencils stay in the open view

Owner: "yes, build it how it is in the mockup, except don't say “no need to answer all that again....” blurb. Remove that." (17 Dec 2026).

Enforced by checks: `tests/components/welcome-dna-dec17d.test.ts::welcomeBoxProblems`.

### P103. The scrambled onboarding boards land on real place names 10 points more often at every step than before (intro 0.2, interests 0.28, top interests and photos 0.38), and never end sitting still on random letters: when a board stops, random letters spin away at once, a real name still up stays until read, and a hint word's own letters stand alone a beat (WORD_ALONE_MS) before going

Owner: "onboarding screens: increase the frequency of real, legible words by another 10%, for each step. dont ever finish by sitting static on scrambled words. the idea is that words scramble, real place words pause long enough for you to clock them (but maybe not every time) and eventually the letters just scramble and dissappear. when it “finishes” on scrambled letters for a little bit before clearing, it gives a weird effect." (18 Dec 2026).

Enforced by checks: `tests/components/onboarding-dec18.test.ts::scrambleEndProblems`.

### P104. On the board pages "Your Travel DNA is updated" appears, pulses a moment and goes; its line keeps its room so nothing moves

Owner: "the little “your ravel DNA is updated” message at the end of the scrambling board should appear, kind of pulse for a moment, and then go away." (18 Dec 2026).

Enforced by checks: `tests/components/onboarding-dec18.test.ts::doneLineProblems`.

### P105. After "Where have you been?" a hand-off screen says "Saved to your Travel DNA" and how to change it, the DNA figure flies into the top-right corner (and stays there through the trip questions), then "You" turns green, This trip starts and "Now, let's talk about your trip" shows with Continue; nothing moves on by itself. The dot for the screen you are on pulses on question screens and is solid on the hand-off

Owner: "After the “where have you been” screen, we need a new screen to say “saved to your travel DNA, click the DNA icon to keep refining or to change your interests” then the x% DNA thing should snap into the top right corner. Then it should say “Now, let’s talk about your trip” and the “you” section at the top turns fully green and the this trip section starts. in that section at the top, let’s have the dot they are “on” always pulse. Should it pulse while you’re making selections, and then be solid int he animations? or visa versa? decide which you think is better." (18 Dec 2026). Decided: pulse while picking, solid in the animations.

Enforced by checks: `tests/components/onboarding-dec18.test.ts::handoffProblems`.

### P106. The intro's second step reads "Share what you want from your upcoming trip." and fits one line on a 375px phone

Owner: "#2 pront, first this trip, i dont want it to wrap on my phone. try changing to “share what you want from your upcoming trip”" (18 Dec 2026).

Enforced by checks: `tests/components/onboarding-dec18.test.ts::introLineProblems`.

### P100. Month bars are drawn in one piece on every phone: the faded months mix their colour toward see-through (color-mix on --bar), never opacity, and nothing animates opacity on a bar; every month chart gets its colour through barStyle

Owner: "Here's a glitch in the live app. I've seen similar glitches elsewhere." (18 Dec 2026, screenshot of Galapagos Islands, Wildlife by month: the July bar split into a cap and a lower bar).

Enforced by checks: `tests/components/month-bars-dec18.test.ts::monthBarProblems`.

### P101. The quiz never moves on by itself: tapping an answer only picks it; Continue (greyed until something is picked) or Skip moves on. Applies to the app and to every mockup of the quiz

Owner: "remember, the quiz does not/should not auto-advance as of now." (18 Dec 2026, after a quiz-box mockup moved on by itself; the app has worked this way since 29 Nov 2026: "stop moving people forward automatically in the quiz").

Enforced by checks: `tests/components/quiz-no-auto-advance.test.ts::autoAdvanceProblems`.

### P102. A slide-up never leaves its top off the screen: its height follows the visible screen (100dvh in the stylesheet) and is never fixed in pixels from code, so the name and the close button stay in reach when the browser toolbars come back

Owner: "it scrolled to a place I can't see the header or close the window!" (18 Dec 2026, screenshot of Wales on an iPhone: tabs at the top of the screen, name and close button gone).

Enforced by checks: `tests/components/sheet-height-dec18.test.ts::sheetHeightProblems`.

### P98. The Travel DNA saves itself while the traveler is on the list, a moment after anything in it changes (never on a ?fresh=1 test run); the list has no "Save to my Travel DNA" button, and the 🧬 button is where it is seen and edited

Owner: "Why is there a button here that says “save to my travel dna?” Does that make sense?" then "yes, auto-save it and remove the button." (17 Dec 2026).

Enforced by checks: `tests/components/dna-autosave-dec17e.test.ts::autosaveProblems`.

### P99. Round interest pills (results list and place card) are 36px circles with a 20px emoji, 12px apart, so each is easy to tap

Owner: "the new round interest emoji pills are a bit too small. make them a hair bigger/more spaced out. it a little hard to tap them right." (17 Dec 2026).

Enforced by checks: `tests/components/dna-autosave-dec17e.test.ts::pillSizeProblems`.

### P107. The place card's name is 20px and the bookmark and X sit at the card's right (since P126, centred on the name's first line); the name's first line steps round them and no place name wraps to three lines

Owner: "ok yes, move the place card header font to 20 and put the x and the flag in the corner where they belong." (18 Dec 2026).

Enforced by checks: `tests/components/dec19.test.ts::headerCornerProblems`.

### P108. The Departures quiz box is the combined mockup: a slate (#2d3139) sign in light and dark with the interest's pictogram, its name in amber, the question and a flip-tile count of questions to go; answers with lamps that light mustard; Skip and Back as quiet links; Continue moves on

Owner: "and yes make the change to the quiz section, with slate in both modes." (18 Dec 2026), after "header from C, options from A. But a hair tighter and a bit. smaller font" and "I like slate, but show me a version where we use the same slate in light mode".

Enforced by checks: `tests/components/dec19.test.ts::quizBoxProblems`.

### P109. An explanation "i" is small (16px), sits fixed beside its row's heading (Climate) and opens its text over the page, so tapping the buttons never moves it

Owner: "BASICS PAGE: climate, the tooltip i looks huge and ugly, and it looks janky that it moves as i tap “cold” - how do apps handle this? put the i next to the climate header? make it fixed on the page?" (18 Dec 2026).

Enforced by checks: `tests/components/dec19.test.ts::basicsProblems`.

### P110. Every multi-pick row with an All button shows All all the time, lit while everything is on, so the buttons never jump

Owner: "the regions buttons include all (always?) but the “what kinds of places” only include all when you have not selected all. i like the options that keeps the buttons from jumping around." (18 Dec 2026).

Enforced by checks: `tests/components/dec19.test.ts::basicsProblems`.

### P111. The middle, default step of Crowds & prices reads "No preference"

Owner: "crowds and prices: the default /middle option should be “no preference” vs “in between.”" (18 Dec 2026).

Enforced by checks: `tests/components/dec19.test.ts::basicsProblems`.

### P112. Every board animation reaches a working Continue in half the time it took on 18 Dec 2026 once its main part ends: the end holds, the spin to blank and the Travel DNA count are all halved

Owner: "All animations are taking a bit too long - the first part is good, but then it keeps going and it takes to long to re-scrable and then clear everything out. Speed up the last part of the animation so it takes half as long as now to get to where the continue button is clickable." (18 Dec 2026).

Enforced by checks: `tests/components/dec19.test.ts::endSpeedProblems`.

### P113. Departures ticket re-sort is the original ride (a newcomer rises from below the list, a ticket leaving drops off it, the rest slide with a small overshoot), refined: arriving and leaving tickets stay at full ink and travel behind the tickets that stay, and a leaving ticket is hidden once its drop ends

Owner: "im not loving the new ticket sliding animation we implemented recently. i want to go back to what we had before. can you figure out what was causing me to think they were kind of transparently sliding over each other, and do a more minor refinement to that original animation vs the very different effect we have now?" (18 Dec 2026). Cause found: arriving and leaving tickets faded while sliding over the others.

Enforced by checks: `tests/components/motion-pin-stamps-dec17.test.ts::rideProblems`.

### P114. The step marker's current dot blinks slowly from its colour to the empty dot's and back; it never grows

Owner: "pulsing dots at the top: i wanted it to pulse from color to clear/no color. instead it's pulsing from color to bigger color. maybe a slow blink on and off is more what i mean vs a pulse?" (18 Dec 2026).

Enforced by checks: `tests/components/dec19.test.ts::dotBlinkProblems`.

### P115. "Your Travel DNA is updated" is typed like the board's "Destination" heading (same typeface, capitals) in the board's colours (its yellow in dark mode, its slate in light), never green; it lights up, glows a moment, then goes dark

Owner: "your travel DNA is updated message: let's try using the same font as the word "destinations" at the top of the board, everywhere it appears, otherwise it's too many fonts on one screen. And not that green, something that matches what's on the screen already. And I didnt mean pulse I guess, I more meant it should get brighter and then go dark." (18 Dec 2026).

Enforced by checks: `tests/components/dec19.test.ts::doneLampProblems`.

### P116. One Travel DNA badge wherever it sits top right (intro corner, last board, results): the 🧬 right against the % on flip tiles, compact; in the intro, once it has appeared, a tap opens the full Travel DNA page

Owner: "does that DNA in the top right in the intro match the DNA in the top right later when we're in results? i don't think it does. I want the same icon design whenever that appears at the top right, and I think we should remove a bit of space between the DNA emoji and the numbers, otherwise it kind of looks like 2 separate ideas. Make one final unified version for everywhere, that doesn't take up too much space, but keeps the styling of the original one as much as makes sense. it should be tappable in the intro as well (on the screens where it has appeared) and tapping it should open the full "manage my DNA" screen." (18 Dec 2026).

Enforced by checks: `tests/components/dec19.test.ts::badgeProblems`.

### P117. The hand-off screen shows the Travel DNA on flip tiles at 35% and counts up to 40% before it flies to the corner; the corner and the last board carry on from 40%

Owner: "ok the new saved to your travel dna screen: pretty good, but the 35% should show up looking like the flap board numbers, and then spin up to 40% before the icon travels to the corner. that means the next time we show DNA % it needs to start from 40% and tick up from there." (18 Dec 2026).

Enforced by checks: `tests/components/dec19.test.ts::handoffCountProblems`.

### P118. On the last board before the list the Travel DNA badge stays in the top-right corner and changes with the board's count, number for number

Owner: "final animation, let's keep that top right DNA icon and be sure to update it as the flap board updates (they should be in sync). we're trying to train them on what that icon means." (18 Dec 2026).

Enforced by checks: `tests/components/dec19.test.ts::cornerSyncProblems`.

### P119. Every step of the quiz box (chips, add interests, new chips, all set) opens with the same slate sign as the questions

Owner: "Also when i tapped the dna icon after i got my results, the thing that opened looked like the old quiz. update that as needed to have it match the quiz we just did (the header at least?) Any other screens need the same?" (18 Dec 2026).

Enforced by checks: `tests/components/dec19.test.ts::boxStepsProblems`.

### P120. No vertical hint words on any onboarding board: the boards show only place names appearing, holding a moment and flickering away among random letters

Owner: "onboarding: the vertical hint words are not working for me. let's ditch those entirely in all the animations and just focus on the place names appearing/disappearing/flickering." (18 Dec 2026).

Enforced by checks: `tests/onboarding/board-words.test.ts::hintWordProblems`.

### P121. The Basics page's button (Show my places / Continue) sits at the end of the page and scrolls with it; it is not stuck to the bottom of the screen

Owner: "the basics page: dont make show my interests sticky. make them scroll to the bottom and find it." (18 Dec 2026).

Enforced by checks: `tests/components/dec19.test.ts::basicsFootProblems`.

### P122. A flip tile that changes falls once onto its new character (one quick flip, no flutter through other characters); a figure that climbs several points steps one point per flip

Owner: "speaking of that top right ticker, when you answer quiz questions it changes just by 1%, but it sure does a lot of flickering for that 1%. shouldn't it just be one card falling to go from 51% to 52%? like one quick flip, not a big flutter. right? fix if you agree." (18 Dec 2026).

Enforced by checks: `tests/components/dec19.test.ts::oneFlipProblems`.

### P123. Closing the Travel DNA page after changing things spins the corner figure up right away, about 2 points for one change, 3 for two, 4 for three, 5 at most; nothing moves while the page is open; every Travel DNA figure shown includes the added points

Owner: "if a user goes in and plays around in their dna and adds more interests, when they close it out, the dna ticker in the top right should quickly spin up a few more % points. this should not happen in real time but immediatley after you close the dna page so you can see the top right corner ticker move. maybe 2% for one change, 3% for 2 changes, 4% for 3 changes, 5%. does not have to be exact. it's for effect." (18 Dec 2026).

Enforced by checks: `tests/components/dec19.test.ts::dnaSpinUpProblems`.

### P124. In the Departures look the list unlock is a slate strip that says LIST UNLOCKED: its lamp turns from dark to green, the words light up and go dark like "Your Travel DNA is updated", then the strip fades away

Owner: "results unlock: let's do a slate strip, but it just says "list unlocked" with a similar effect as the "dna logged" or whatever from the intro animation. and the lamp turns green, and it disappears." (18 Dec 2026, from the artifact "Full list unlocked: round 2").

Enforced by checks: `tests/components/dec19.test.ts::unlockStripProblems`.

### P125. Saving or stamping a place while the list tips are showing never ends the tips; they end only after the last tip or with Skip tips, so tip 3 (the bookmark) always plays

Owner: "when i get to the results list, seems like half the time the tip 3 (bookmark flag) tip does not play." (18 Dec 2026). Cause: stamping a place (tip 2's tap) closed the tips whenever they came with the unlock.

Enforced by checks: `tests/components/dec19.test.ts::tipThreeProblems`.

### P126. The place card's bookmark and X are centred on the first line of the place name (the top line when it wraps), not up in the corner above it

Owner: "in the place card, boomark flag and x are now too high, really jammed up in the top right there. just line it up with the top row of trip name. so if the name is wrapped, line it up with the top row." (18 Dec 2026).

Enforced by checks: `tests/components/dec19.test.ts::cardIconsProblems`.

### P127. The quiz box keeps a Manage DNA link (under the slate box in the Departures look) that opens the full Travel DNA page

Owner: "DNA button: you removed the "manage dna" button on the quiz, but that's wrong, how else can we get there now, to the full page? please restore it." (18 Dec 2026).

Enforced by checks: `tests/components/dec19c.test.ts::manageLinkProblems`.

### P128. Every Travel DNA figure ticks the same way, like a split-flap departures board: one flap per point, in order, at one shared speed (DNA_STEP_MS), on the hand-off, the top corner, the last board, the results page and the Travel DNA page

Owner: "the saved to your travel dna page: pretty sure the way the numbers tick there in that animation does not match the way they tick elsewhere. or did you change it everywhere? look at what real world thing we're trying to evoke, and then make sure the DNA-number-ticking effect is the same everywhere it comes up in the app." (18 Dec 2026).

Enforced by checks: `tests/components/dec19c.test.ts::dnaTickProblems`.

### P129. Passport entry stamps are laid with more randomness: tilt up to 19 degrees either way, from a small gap to a deeper overlap with the one before, never over another stamp's words

Owner: "the stamps are looking great, good job. but they are all just BARELY overlapping with each other so it looks a bit clean still. let's up the randomness by 15%, some can overlap a bit more, some not at all, some a bit more rotated." (18 Dec 2026).

Enforced by checks: `tests/components/dec19c.test.ts::stampSpreadProblems`.

### P130. The My Stamps map stops just under the Antarctic Peninsula pin, with no empty Antarctica below it

Owner: "let's also shave some dead space off the bottom of the map to tighten that up a bit. maybe bring it up to antarctic peninsula pin, so that still shows, but nothing more." (18 Dec 2026).

Enforced by checks: `tests/components/dec19c.test.ts::mapCropProblems`.

### P131. The My Stamps page's passport texture (wavy security lines) runs the whole length of the page; the visa box is light and shows the lines more strongly inside it

Owner: "stamps page: the box for passport stamps is a little too dark. and i was wanting the box to really show/emphasize the exisiting passport texture /wavy lines, but it's not really doing that. in fact, they seem to entirely go away after canada. continue that effect all the way down the page, with more visible texture lines inside the stamps zone." (18 Dec 2026).

Enforced by checks: `tests/components/dec19c.test.ts::passportTextureProblems`.

### P132. The My Stamps header (MY STAMPS and the collected count) is left-aligned on one line; the place card's corner-button room does not apply to it

Owner: "the MY STAMPS header words are weirdly not centered (with the 97 of 200 collected text), let's just make it left justified." (18 Dec 2026).

Enforced by checks: `tests/components/dec19c.test.ts::stampsHeaderProblems`.

### P133. The My Stamps "Collection" heading is in Oswald poster capitals (the face of MY STAMPS), not the plain section-heading face

Owner: "word "collection" feels like a boring font, pick a better font for that (from within the fonts we use already, that makes sense)" (18 Dec 2026).

Enforced by checks: `tests/components/dec19c.test.ts::collectionFontProblems`.

### P134. The trip page has a close X top right, the rename pencil right beside the trip name, and moves only up and down (no sideways drag)

Owner: "My [x date] trip - you need to add an x in the top right so people can x out of it. move the edit pencil to next to the trip name. that screen still allows the user to accidentally drag the screen so that the text hangs off the side." (18 Dec 2026).

Enforced by checks: `tests/components/dec19c.test.ts::tripHeaderProblems`.

### P135. The LIST UNLOCKED strip is about 20% more prominent than first built: bigger box, lamp and words (13px), on screen 3.6 s

Owner: "list unlocked effect: i didn't really notice it. maybe the box was too small or the font too small or something? make it 20% more prominent." (18 Dec 2026).

Enforced by checks: `tests/components/dec19c.test.ts::unlockProminenceProblems`.

### P136. The first onboarding page's "Something I love to do" example line reads "Hiking, skiing, fishing, golf, surfing…"

Owner: "onboarding first page, replace "hiking, birding, diving, food" with "hiking, skiing, fishing, golf, surfing..."" (18 Dec 2026).

Enforced by checks: `tests/components/dec19c.test.ts::doorExamplesProblems`.

### P137. Every quiz answer (and every other point the quiz counts: a chip, an added interest, a stamp or save) adds exactly 1% to the Travel DNA figure; a finished quiz still reaches 100%, never more

Owner: "Quiz: each answer should give 1%. Feels like right now it's 1% every 2 questions or so." (18 Dec 2026).

Enforced by checks: `tests/components/dec19c.test.ts::onePercentProblems`.

### P138. A long amber label on the quiz box's slate sign ends in "…" inside the box; it never widens the box past the screen

Owner: "long "because you liked" header text is dragging the quiz box off the screen. See screenshot." (18 Dec 2026, phone screenshot: "BECAUSE YOU PICKED LANDSCAPE PHOTOGRAPHY" pushed Continue off the right edge).

Enforced by checks: `tests/components/dec19c.test.ts::quizBoxWidthProblems`.

### P09. Note and edit boxes on review pages start three times taller (6 lines), so nothing has to be stretched by hand

Owner: "Redo the spa artifact with triple height for the edits/comment boxes. For every authoring artifact going forward, do this. Otherwise I have to manually expand every one and it's a pain." (30 Nov 2026).

Enforced by checks: `tests/authoring/note-box-height.test.ts::shortNoteBoxes`, `scripts/data/review-page-compare-template.html::rows="6"`.

Judgement: Any new page builder or hand-written review page gives its note boxes at least 6 rows (or 3 where the old box was one line, 162px where it was 54px); add the builder to tests/authoring/note-box-height.test.ts.

### P10. Month bars on review pages line up with their numbers: each month's value sits in the same column as its bar, under it

Owner: Sending a screenshot of the Spa & Wellness review page (twelve 1.7 bars over a looser row of "1.7 1.7 …"): "fix the spa batch review artifact so that the month bars line up with the numbers. save this as a rule in the template for all future review artifacts." (1 Dec 2026). Cause: the bars were 12.5 px apart in the chart while the numbers were plain text underneath, so they drifted apart.

Enforced by checks: `tests/authoring/month-bars-aligned.test.ts::misalignedMonthValues`, `scripts/data/review-page-compare-template.html::P10`.

Judgement: Any new page that draws month bars puts each value inside the same chart, centred on its bar, never as a separate line of text; add the template to tests/authoring/month-bars-aligned.test.ts.

## How we work

Not about any one cell: the habits that stop the same mistakes coming back.

### S09. Retired interests never appear in any list, count or report; the active list comes from getActiveInterests()

Owner: "I will keep adding or removing interests from the list, so a note about these 6 in particular will go stale" (13 Nov 2026).

Enforced by checks: `src/lib/scoring/active-interests.ts::getActiveInterests`, `tests/scripts/no-raw-interest-list.test.ts`.

Story and reasons: memory note `feedback_retired_interests`.

### W45. A cleaned Gemini text keeps everything that passes the rules: nothing is reworded or removed unless a rule says so, a bad clause is removed and not the whole sentence, and a place's blurbs never all sound the same

Owner: Azores, picking Gemini's overview over one where every "offer" had become "give". Buenos Aires: "WHY did you remove all the good monthly detail in the gemini batch and reduce it down to this one sad blurb?" Bali, Budapest and Barbados: the cleaned months said cloud hides the stars on half the nights where Gemini described the clearest months. Canary Islands: "every single month blurb in the cleaned text sounds the same, cloudy nights outnumber clear, basically. what a depressing and unhelpful way to frame that. the gemini blurb said it much better... why did you rewrite it the way you did? Im not going any further until you figure out what's going on and what went wrong" (26-27 Nov 2026). What went wrong: round 3 threw away Gemini's blurbs and wrote every month from templates and one measured number, the share of clear nights at a single point, which is the wrong evidence for a place whose best sites sit above the clouds and is gloomy as an absolute count. Round 4 starts from Gemini's own blurbs again and removes only the clause that breaks a rule.

Enforced by checks: `scripts/standards-report.ts::Sameness`.

Judgement: For every cleaned place, say what changed from Gemini's draft and which rule required each change (share of Gemini sentences kept as written, edited, and written by me). Never replace Gemini's month text with a template or a statistic. Read the batch's most repeated sentences from the report and say why each one is needed.

Story and reasons: memory note `feedback_stargazing_core_and_connectors`.

### D06. A check never asks the owner about a case any reader can judge: the old-name check decides from the sentence whether an old name stands for the whole place, and only reports when it does

Owner: After four old-name questions on Stargazing (Bora Bora in "islands like Moorea and Bora Bora", Luang Prabang in "centers like Vientiane or Luang Prabang", and two places whose new name contains the old one): "of course they are fine. can you make a new, smarter checker that stops wasting my time with silly questions? any model should be able to identify that 'islands like tahiti and bora bora' is in no way problematic or suggestive of a wrong scope. please use your reasoning more to stop wasting my time." (26 Nov 2026). The check now passes an old name that sits in a list of places, is given as an example, or is part of the current name, and still reports one that is the only place its sentence names.

Enforced by checks: `src/lib/gemini/renamed-places.ts::oldNameStandsAlone`, `tests/gemini/renamed-places.test.ts::does not flag an old name that is one item among other places, as in "islands like Moorea and Bora Bora"`, `tests/gemini/renamed-places.test.ts::still flags an old name that stands alone for the place`.

Judgement: Before putting any flag in front of the owner, read the flagged sentence and decide it yourself; list only what you could not decide, with the sentence and why. A scanner hit is a candidate for me, not a question for him.

Story and reasons: memory note `feedback_dont_waste_my_time`.

### W46. Every blurb and overview is read as a human editor would read it (logic, awkward wording, odd pairings, excess words) before the owner sees it; no draft reaches him with broken grammar, fragments or contradictions

Owner: After Chiapas: "i want you to pretend that you are a human editor looking for logical fallacies, awkward wording, weird juxtapositions, excess words, and just generally any poor writing in any of the blurbs. See every blurb that I changed and see if you can understand why i changed it. Then apply that same lens to every place, and clean up all the other blurbs until none are as bad as chiapas just was. tell me when you feel confident every single blurb reads well. dont cut corners, check every one." (27 Nov 2026). What his Chiapas and Chiang Mai edits taught: a core-of-the-Milky-Way line is dropped when cloud is the story (a well-placed core under overcast skies, a "not up" line in anything but a best month); a clarity superlative never sits next to haze; a sentence that repeats the one before it is cut ("obscure the stars" then "difficult to see clearly"); fluff goes ("The stars are brilliant"); typos are fixed.

Enforced by checks: `src/lib/authoring/rules.ts::editorialGlitches`, `tests/authoring/rules.test.ts::catches broken wording a word-matching scanner cannot see, each one taken from a draft that shipped`, `tests/authoring/rules.test.ts::leaves well written blurbs alone`, `scripts/standards-report.ts::editorialGlitches`.

Judgement: Before showing any text, read every blurb and overview in full, one place at a time. Say how many were changed and what kinds of problem you found (list the kinds, with one example each), what you could not judge, and that you read every one. A clean scanner run is not a read.

Story and reasons: memory note `feedback_stargazing_core_and_connectors`.

### D05. A renamed or widened place is never sent to Gemini with ratings, signature views or facts written for its old name or narrower scope; its scope is confirmed first

Owner: "you repeatedly used the old names, then told me you'd solved the problem, and then made the same mistake again. Over and over. So you once again using the old names, this time to draft the signature views, is yet another example of this." (20 Nov 2026). Found: all 20 renames were already in docs/renamed-places.json on 14 Oct 2026, the Scenic ratings and signature views were written for the old names on 23 Oct, and the 16 Nov Scenic batch went through gemini-batch.ts, which had no check for renamed places (only gemini-author-batch.ts did). Quebec City & Montreal was sent facts that named only Old Quebec; Piedmont was sent mountains 2 and no Alps.

Enforced by checks: `tests/places/gemini-scope-guard.test.ts::renamed and widened places are not sent to Gemini until the owner has confirmed their scope`, `src/lib/places/gemini-scope-guard.ts::renamedWithoutConfirmedScope`, `scripts/gemini-batch.ts::renamedWithoutConfirmedScope`, `scripts/gemini-author-batch.ts::scopeConfirmed`.

Judgement: Before any Gemini batch or any facts, ratings or signature views are written, list every place in it that was renamed or widened, say whether its scope is confirmed, and say what name and scope each fact was written for. Never say the old-name problem is solved; say which checks ran and on what.

Story and reasons: memory note `feedback_old_names_again`.

### D07. A place is measured inside its official boundary, never a circle around its centre point; a circle only where no official area exists, with the reason listed

Owner: "Why would you be measuring from a Center point instead of a boundary? ??????!" (7 Dec 2026). Found: since 28 Oct countries, islands and states used their outlines, but the 53 regions and 13 coastal areas kept a 60 km circle round one point; Andalucía's golf counted 9 courses near Seville and missed the Costa del Sol. Remeasured inside 44 official outlines the same day (216 cells in golf, camping, mountain biking, sea kayaking, wine and geology). Then the folk boundary (same day): "gateway cities should still count. st george is not IN zion but its where people stay ... if the place is excluded on a border technically, keep it in, but if it's excluded because it really doesn't belong or belongs to a different place, take it out." Added back on his answers: Pucón and Villarrica (Chilean Lake District), Freiburg, Kaiserstuhl and Markgräflerland (Black Forest), Rioja Alavesa, Carnoustie and Dundee, Matera, Cozumel, Sorrento and Capri, and others; Edinburgh, Salzburg, Aosta and Sanremo stay out.

Enforced by checks: `tests/data/no-circle-areas.test.ts::has no 60 km region or coast radius outside the remeasure helper`, `src/lib/truths/truths.ts::id: 'FA05'`, `.claude/skills/research-a-column/scripts/geo.py::raise ValueError`, `tests/data/region-outlines.test.ts::every region or coastal place has an outline or a listed reason for a circle`, `src/lib/truths/truths.ts::id: 'PS14'`, `scripts/data/region-outlines.json::MULTIPOLYGON`, `tests/data/region-outlines.test.ts::gateway towns people treat as part of the place are inside`, `tests/data/region-outlines.test.ts::towns that belong to another place stay outside`.

Judgement: When an outline changes, every score and text for the place is checked against it (geology features, named towns and sights in texts, event venues, theme parks, operators): the 7 Dec 2026 audit found Austrian gorges, caves and salt mines in Bavaria and Procida e-bike shops in the Amalfi Coast. Before counting anything inside a place, say which area was used (outline, park outline plus gateway towns, or a circle and why). Use scripts/data/region-outlines.json for regions and coasts. Where a place has no single official area, name the official areas chosen and put them to the owner. Folk boundary: list the towns an outline leaves out that were counted before, and propose adding back each one people treat as part of the place (a gateway town where visitors stay, a wine village cut off by a county line, a stop on the standard route); towns that belong to another region, another country or another place in the app stay out.

Story and reasons: memory note `feedback_measure_inside_boundary`.

### D03. A place has an unchanging key, an editable label and a tracked scope; nothing is identified by a word that can go out of date

Owner: "I think your solutions to the naming issue are bullshit. they have failed over and over again" and "what if each place only has a numerical string as primary key, and then we have an editable place label field that we can change as many times as we want to without creating trouble?" (18 Nov 2026). Decided: p0012 format, alphabetical, steps 1 and 2 of docs/place-naming-plan.md first.

Enforced by checks: `scripts/check-place-identity.ts::Place identity is complete and consistent`, `tests/places/identity.test.ts::never change once assigned`, `tests/places/resolve.test.ts::finds Myanmar by key, slug, old slug and old id`, `tests/places/no-typed-keys.test.ts::no source or test file types a place key`, `tests/admin/create-place.test.ts::gives the first new place the next key`, `tests/admin/identity-edit.test.ts::renames a place`, `tests/admin/identity-pages.test.ts::lists every place`, `tests/places/resolve.test.ts::replaces keys with labels and leaves everything else alone`, `tests/places/label-filter-installed.test.ts::installs the label filter`, `tests/places/resolve.test.ts::lists the latest retired label as "was"`, `tests/admin/scope-version.test.ts::lists nothing while the scope is unchanged`, `src/lib/places/scope-stale.ts::staleScopeRows`, `scripts/check-place-keys-in-files.ts::Every checked data file uses place keys only`.

Judgement: Use the label from place_identity (never the old id, a slug or a key) in anything shown to the owner: reports, review pages, chat. Code refers to a place as PLACE.name (src/lib/places/keys.generated.ts), scripts take a slug, an old id or a key (--only=myanmar), and a new place gets the next key automatically. Say which places a report covered by label, and list any script I ran that still prints keys.

Story and reasons: memory note `feedback_report_current_place_names`.

### D01. Hotel price seasonality is stored as a small summary plus admin-only evidence; thin data is flagged and the sample is counted; nothing the traveler sees reads it yet

Owner: "Capture as many as you can and say in the data how many you were able to sample or how else you got the data." (14 Nov 2026); "For places with thin data, say the data is thin, and always show both [the app's label and the measured number] regardless." (14 Nov 2026); "Do not build any of the user-viewed stuff yet. I'm not sure how I will want to do that. For now, build just the storage and the back-end part of this." (15 Nov 2026)

Enforced by checks: `tests/hotel-season/summary.test.ts::recomputes from its raw quotes`, `tests/hotel-season/storage.test.ts::the traveler screens never read the hotel season tables`, `scripts/check-hotel-season.ts::All summaries match their current runs`.

Judgement: Before the scoring reads hotel season data, show the owner a before-and-after report, with the old label beside the measured numbers and each thin-data flag worded in plain words. (19 Nov 2026: he approved the Cost tab card, which reads its own generated file from the reviewed drafts, not these tables.)

Story and reasons: memory note `wheretoapp_hotel_season_prices`.

### F04. A fact-check log is one dated note with sources plus corrected results, not a source per sentence

Owner: "I only need to see the corrected results of the fact checks, and one place that says fact check done on this date, these sources used" (31 Oct 2026).

Judgement: Log exactly one dated whole-interest note and a short note per corrected text.

Story and reasons: memory note `feedback_factcheck_record_light`.

### F05. Never quote a progress or status figure from notes without checking the live database first

Owner: (Oct 2026) The 144-places birding mistake.

Judgement: Any figure I quote about what is done or remaining comes from a query run in the same turn.

Story and reasons: memory note `feedback_verify_status_before_quoting`.

### P05. Anything the owner did not select stays out of every database, script, doc and page

Owner: "Fix this for good, I already asked you once" (21 Oct 2026)

Judgement: Build pages from the database only; say where I checked for leftovers.

Story and reasons: memory note `feedback_unselected_stays_gone`.

### P07. Before proposing future places, check the old wishlist and every other list; duplicates share one name and an "Also on" note

Owner: (9 Oct 2026)

Judgement: Say which lists I checked before proposing places.

Story and reasons: memory note `feedback_future_places_cross_lists`.

### P56. One class name, one kind of thing: a new style name is never one an existing part of the app already uses, so restyling one never breaks the other

Owner: "check out this page, what is that in the top left? And why can I drag the text off the screen?" (16 Dec 2026). The new Hide visited switch reused lq-switch, the trip picker's name, which squashed the picker into a tiny toggle and let the trip sheet scroll sideways.

Enforced by checks: `tests/components/onboarding-class-clash.test.ts::classClashes`.

### H01. Every Gemini call caps hidden thinking

Owner: (7 Oct 2026) Thinking tokens were 70 to 85% of each call's cost.

Enforced by checks: `tests/gemini/thinking.test.ts`.

Story and reasons: memory note `feedback_gemini_thinking_capped`.

### H02. Never run Gemini unasked; show the places and a measured cost first

Owner: "I didn't ask you to use Gemini for that, how much did we pay?" (23 Oct 2026); "I didn't give you permission to do something that would double my cost" (13 Nov 2026).

Enforced by checks: `scripts/gemini-batch.ts::ESTIMATED COST`.

Judgement: Put any change in cost on its own line, measured, and wait for an explicit yes.

Story and reasons: memory note `feedback_ask_before_gemini`.

### H03. After saving, I raise the review steps myself: reviewed mark, rank checks, authoring pass, fact-check note

Owner: (2 Nov 2026) He should never have to look at the tracker to find out what is missing.

Judgement: End every save with the list of steps raised and done.

Story and reasons: memory note `feedback_prompt_for_review_steps`.

### H04. A pass going live is logged on the to-do list and the to-dos it fixed are closed

Owner: (11 Oct 2026)

Enforced by checks: `src/lib/gemini/todo-sync.ts::closeTodosForApplied`.

Story and reasons: memory note `feedback_todos_follow_passes`.

### H05. A review to-do cannot be ticked done until every staleness reason has a result

Owner: (13 Nov 2026) Hardwire the checking process.

Enforced by checks: `src/lib/admin/stale-checks.ts::reviewGateMessage`.

Story and reasons: memory note `wheretoapp_staleness_checks`.

### H06. Plain language: the owner is not a developer; run commands myself and report in plain terms

Owner: "Please never talk to me like I'm a developer... so lame!"

Judgement: No command lines, flags or code in what I tell him unless he asks.

Story and reasons: memory note `feedback_plain_language`.

### H07. Give a real assessment and a position; "good as is" is allowed; no padded lists; change an answer only for a reason

Owner: (28 Oct 2026)

Judgement: Lead with the recommendation.

Story and reasons: memory note `feedback_real_assessment`.

### H08. New tables enable row-level security; scripts do not read whole tables

Owner: (13 Oct, 9 Nov 2026)

Enforced by checks: `scripts/check-rls.ts`, `tests/scripts/no-full-table-reads.test.ts`.

Story and reasons: memory note `wheretoapp_rls_every_table`.

### H09. Hand-offs report at the level the owner reads: each cell, each batch on its own, worst cells first, and what was not checked

Owner: "I measured the wrong thing, and then reported even without looking at the cell you read" (14 Nov 2026).

Enforced by checks: `scripts/standards-report.ts::worst`.

Judgement: Paste the acceptance report and answer each judgement standard it lists, with evidence.

### H10. A correction becomes a standard, a failing test and a check in the same turn

Owner: "We should start over in how we work together because these things keep happening over and over" (14 Nov 2026).

Judgement: Show the standard, the test that fails on the owner's example, and the fix.

### H11. A bulk pass changes only the texts a named rule flags; text the owner has already read and not changed is left alone; the report says how many were flagged and how many were changed

Owner: "you changed 175? what did you do in the last overview that missed 175 problems? Or are you now just changing things for the sake of changing them to appease me?" (27 Nov 2026). Found: the skeptical read rewrote all 175 overviews, but only 113 had a phrase the new check flags; 62 were churn, some in places he had already read and accepted.

Enforced by checks: `scripts/data/stargazing-cleaning-nov25/sg_freeze.py::frozen`.

Judgement: Before any bulk rewrite, write the test that decides what counts as a problem, run it on the old text and say how many texts it flags. Change only those. After, report flagged against changed (they must match, or each extra change is listed with its reason). Since 27 Nov 2026 the Stargazing pipeline ends with sg_freeze.py, which puts back the month blurbs and scores of every place not named in that pass (stock-sentence rotation had shifted blurbs of places he had finished). Texts he has read and left unchanged, and his own pasted wording, are never touched unless a rule flags them, and then he is told which. His pasted wording is used exactly except for plain typos and grammar slips (a missing word, a wrong verb ending), which are fixed and listed in the report: "why would you leave in an obvious typo?" (27 Nov 2026).

### H12. Never say the owner decided something unless his recorded answer says so; cite the answer

Owner: "i dont think i ever decided to keep san tropez out of french riviera. why would i do that?" (8 Dec 2026, after a page said "as you decided").

Enforced by checks: `.claude/skills/review-artifact/scripts/build_review_page.py::owner_claims`, `tests/scripts/review-page-owner-decisions.test.ts`.

Judgement: Before writing that he decided, chose or agreed, find the recorded answer (review-page decisions or his chat words) and cite it; an open question stays an open question.

### H13. Every example on a mockup or review page that depends on a traveler shows, next to it, the interests and month it uses

Owner: "What interest profile yielded only 2 shown interests for Fiji vs French Polynesia in the mockup?" then "Be sure to show me the interest profile you are using for each example" (12 Dec 2026).

Judgement: Before publishing a mockup or review page, check that each example whose result depends on the traveler (cards, scores, rankings) has its own visible line or box naming the open place, the month and every interest used; a profile shared by several examples is still repeated beside each one.

### H14. One chat per task; the home folder matches the live version; a task copy is removed once its work is live

Owner: "the folder structure confuses me, and as you can see from this example, could lead to some messiness. what is the solution?" and then "go ahead carefully" (13 Dec 2026). Found: the home folder sat 47 commits behind the live version on an old branch, so an old chat reported 154 unsaved files that were almost all live, and seven task copies had piled up.

Judgement: At the start of a task, check the home folder against origin/main (git fetch) before quoting anything about unsaved or unpushed work. When he says "wrap up": confirm the work is on origin/main, check the task copy for anything unsaved, check no other chat or running program is using it, remove the copy (the branch stays), and tell him the chat can be archived.
