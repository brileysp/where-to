# How a traveler's picks change a place's score

Decided with the owner on 21 Oct 2026. Proposal page with the worked examples: claude.ai/artifact/UaYfuVPE7y1vh8nUQ8sbeZ.

## The rule

**Chips (changed 3 Dec 2026, owner: "if i only road bike, dont show me moab high"; roles page claude.ai/artifact/KYSFAgHCiZsWQWwS1ShXoo).** Every chip has a role, stored in `interest_chips.role` and switched on the interest's Chips tab, which also explains all of this:

- **Defines the activity** (`defines`): a different way of doing the interest (road riding, snorkeling, safari). When a traveler ticks some but not all of an interest's defining chips, or the only one it has, the interest is scored at the place's rating for the best one ticked: the monthly curve is scaled so its peak equals that rating, up or down. Only snorkeling at a place rated 8 for snorkeling & diving and 4 for snorkeling scores 4; only safari at a place rated 6 for wildlife and 9 for safari scores 9. Ticking every one of several asks for nothing.
- **Yes-or-no defining chips** (every column a tick, choice or list): a "yes" keeps the place's own level (a tick cannot say how good); a "no" is scored at `chipYesNoMissLevel` (3), except southern sky and southern lights, which use 1 (`HARD_MISS_CHIPS` in `chips.ts`).
- **Adds points** (`bonus`): a flavour (colourful reefs, wrecks). Adds up to `chipBonusPoints` (1) to the interest, times the share of ticked bonus chips the place has (each counts `min(1, rating / 7)`), added month by month (`personalScore`): in full where the month scores 6+, half at 4 to 5.9, none below 4 (owner, 3 Dec 2026). A miss costs nothing.
- **Empty cells** (`FactDef.blank`, `blankMeaning`): animal text and tick columns mean "none found" (0); ratings, numbers and choices mean "not researched" (left alone). A place with no facts for the interest is never changed. To do: rating columns with unresearched blanks.
- The peak comes from the place's scored monthly curve (`getMatchFits`, `PlaceMatchFits.peak`); an interest is never pushed above 10.

**Answers** still only lower a place. Whatever lowers it gets a reason chip, two at most per card, biggest first. Matches get a green "Matches" chip.

For every answer check, what survives is `1 - (1 - keep) * (1 - fit)`: `keep` is what a complete miss leaves (a setting), `fit` is how well the place matches, 0 to 1.

- ~~**Chips** are one check: the best 0 to 10 rating among the chips the traveler ticked (`fit = rating / 7`, capped at 1).~~ Replaced 3 Dec 2026 by the roles above.
- **Questions**: each answered question that is currently asked is one check, a **Limit** (wall) or a **Lean** (wish).
  Limit = a miss would make the trip unsafe, impossible or against the rules (skill, health, rules, weather you cannot stand). Everything else is Lean.
- **No data is a pass.** A place with nothing recorded for a chip or question is never marked down for it.
- The checks multiply, and answers never take the interest below the floor (a share of the level the chips set).
- The result replaces that interest's score **before** the existing blend across interests, so an interest the traveler cares little about barely moves the match. The weather, budget and other bands apply afterwards, unchanged.

## Top interests decide, the others only add (3 Dec 2026)

Owner: "other interests can help but not hurt". When a traveler has top interests (weight 9 or more; a starred interest is 9.5, a Love 7, a Like 5) and other interests too, the place's score is built from the top interests alone (the usual blend, over them only). The other interests then add up to `OTHER_INTERESTS_MAX_BONUS` (1 point), in proportion to how many of them the place scores 7 or more on that month; they never subtract. Each counts by how much the traveler cares (4 Dec 2026, owner: "love is higher than the others"): its weight against 9.5, squared, so a Love counts .54, a Like .28 and a Curious .10 (about twice and five times). Curious counts here even though it is too light for the usual blend, since it can only add. A place where every top interest is not applicable scores 0 from them, plus that bonus. Travelers with no top interests keep the usual blend. (4 Dec 2026, from the interest combo test, claude.ai/artifact/E2wBqBtNhQTxKU33arTRGE:) A place where none of the traveler's weighted interests applies scores 0, not the general appeal score an empty profile gets; before, Tokyo & Kyoto ranked #10 for northern lights in February. Places tied at the 10 cap are ordered by the top-interest score without bonus points, then by the score before the cap (`ScoreMode` in rank.ts), not alphabetically. Code: `topInterestSplit` and the top of `scoreForMonth` in `src/lib/scoring/rank.ts`.

Measured before the change (hiking, wildlife and scenery starred, ten unrelated likes, July): Northern Tanzania fell from 9.3 (#1) to 6.5, Glacier & Waterton from #3 to #57, and Bali (#59 on the top interests) became #1. After it: the top seven are the same as the top interests alone, a few nudged up by the likes they also do well.

## The numbers (admin: Matching tab, saved in `app_settings`, code in `src/lib/scoring/matchSettings.ts`)

| Setting | Default |
|---|---|
| Bonus chips: most points added | 1 (new 3 Dec 2026; replaces "a place with none of the chips you ticked keeps 85%") |
| Defining yes-or-no chip the place lacks: score it at | 3 (southern sky and southern lights: 1) |
| A chip rating that counts as a full match (full bonus) | 7 of 10 |
| A missed Limit answer keeps | 65% (weakened from 50% on 22 Oct 2026: the first shadow run showed stacked Limits pushing most places to the floor) |
| A missed Lean answer keeps | 85% |
| An interest never keeps less than | 30% |
| Show a reason chip when a miss takes off at least | 15% |
| Most reason chips on a card | 2 |

## The code

- `matchInterest()` in `src/lib/scoring/personalMatch.ts` does it for one interest and place (and month). Tested in `tests/scoring/personalMatch.test.ts`.
- Which questions are asked comes from `src/lib/onboarding/question-rules.ts`; only asked questions are checks.
- Each question has a "reason chip" message (`interest_questions.miss_message`), edited in the question editor. Blank = no chip.

## Not built yet

1. Every chip needs its own trustworthy measure, written and checked. One column can serve many chips when it tells them apart (the wave-type options, one odds column per animal), so it is not one new column per chip. What is not allowed is a measure of something else: a chip must not reuse a field like "main draw" (the Red Sea reads as having no wrecks). A tick or option gives 10 or 0, which is right for "is it offered?" chips; add a 0-10 rating only where how good it is matters.
2. ~~A fit for each question from its columns~~ **Done for the seven interests with data (21 Oct 2026, owner-reviewed):** `src/lib/onboarding/question-fit.ts` (checks) and `question-fit-rules.ts` (the 28 rules), saved in `interest_questions.fit_rule` and shown read-only in the question editor. Other interests wait on their columns.
3. ~~Storing the traveler's answers~~ **Saved in the travel profile as `qa` (21 Oct 2026); `interestMatchFor` joins chips, questions and fits.** **Asked in the live flow and applied to the ranking (22 Oct 2026, behind the onboarding switch):** the server works out per-place tables (`src/lib/scoring/matchTable.ts`, checked equal to `interestMatchFor` on 22,548 real combinations), the browser combines a traveler's picks with them, and the ranking takes the result as `InterestFactors` (`scoreForMonth`, before the blend across interests). The old "styles" multiplier is untouched and still used by the old flow.
4. Shadow mode first: calculate it, record what would change, show nothing until the biggest drops have been read. **First offline run done:** `docs/shadow-match-report-2026-10-21.md`.
5. The reason chips and green match chips, **in the place's detail sheet only** (owner decision 21 Oct 2026; the card stays as it is today). The sheet's "adjusted lower because..." sentence gains the chips, the original and for-you scores, and a per-interest breakdown. Mockup: claude.ai/artifact/C8YqFKXEck6DufewouZyYt.
6. Reason-chip messages (`interest_questions.miss_message`): written for the 28 mapped questions (21 Oct 2026); the rest are written as their columns land.

A `range` check reads a number (a rating, a count, or the traveler's month in a 12-number series) with soft edges: a full fit between two values that fades in a straight line to nothing at two outer values (City size, Biggest museum in hours, Sunbathing's afternoon highs, 25 Oct 2026).

A question rule can be marked `bonusOnly` (`QuestionFitRule.bonusOnly`): the answer only ever adds a green match; a place that does not fully match is left alone, never marked down. Used for Luxury Hotels' dream stay (24 Oct 2026).

## Trip settings (22 Oct 2026)

Separate from interests, chips and answers. **How long** (long weekend, 1 week, 2 weeks, 3+ weeks) counts the flights against the trip: round-trip flying hours plus `tripAirportHours` as a share of the trip's days. Up to `tripStretchShare` is fine; up to `tripFarShare` the place keeps `keepIfTripStretch` of its final score; above that it keeps `keepIfTripFar`. It needs the traveler's home (country, US state or Canadian province, or an airport). **Continents** leave out places in regions turned off (six regions; Russia and Turkey split by location, see `src/lib/onboarding/regions.ts`). Both live in `src/lib/onboarding/trip-adjust.ts` and feed `computeRankedDestinations` through `placeFactors`.

**Kinds of place** (22 Nov 2026): the traveler can turn off kinds of place (the places' own setting tags: city, town and countryside, island, beach and coast, mountains, desert, jungle and forest, savanna and wetlands, polar and ice). A place is left out only when none of its tags is still on; a place with no tags is never left out. It lives in `trip-adjust.ts` next to continents and is saved with the trip like peak and bands.

**Budget, Climate, Social vibe, Physical demand** (all levels on to start): a place with none of the levels still on for a group keeps `keepIfBandMissed` of its score (50% unless changed on the Matching tab), once for each group it misses. It never hides a place.

**The place card shows the list's score** (22 Nov 2026): the My Interests score and month chart use `adjustedScoreForMonth` in `rank.ts`, which applies the same season leaning, trip-length and care factor, band number and (for the search month of a multi-month trip) day-weighted average as the list.

### Saved trips (22 Oct 2026)

A traveler can keep up to 20 trips (`user_trips` table, `src/lib/onboarding/trips.ts`, `src/app/onboarding-v2/trip-actions.ts`). **Per trip, always set for that trip:** month, week, year, trip length, continents, and the trip's name. **Inherited from the traveler's defaults but changeable for one trip** (only what differs is stored, in `overrides`): who is going, budget and climate bands, what else matters (dietary and so on), and the longest flight. **Never per trip, always shared:** interests, Travel DNA, and where you live. The year is the next time the chosen month comes round, and can be edited (it then stops following the month). The name starts as "[first name]'s [month] [year] trip" and follows the month and year until the traveler renames it. The most recently saved trip is the active one: saving it also copies its month and bands into the saved preferences, and the full results page (`/`) takes length, continents and longest flight from it (`tripEffectForProfile`). Travelers with no saved trips are unchanged (the profile's own values apply).

### Crowds & prices, the peak or off peak scale (22 Oct 2026, reworked the same day)

Replaces the old "Deals" tick. A five-step scale, from **Peak times** ("Go at the most popular time, even if busy and pricey.") to **Off peak** ("Less perfect weather in exchange for fewer crowds & off-season deals."); the middle step, **In between**, is where it starts and **changes nothing**. It is a trip setting with a default, like budget: stored in the profile (`peak`, 0 to 4) and overridable per trip (`overrides.peak`). The first version mixed a place's off-peak value into every score at the default, which lowered every busy place by about a point; the owner asked for a neutral middle and for the effect to follow how much a place's season really matters.

How it works now (`src/lib/scoring/seasonCrowds.ts`, `shiftForSeason` in `rank.ts`): every place has two separate columns, **peak crowd intensity** (`peakIntensity`: how extreme the crowds are in the peak months) and **seasonal price swing** (`priceSwing`: how much prices move between peak and low season), each mild, moderate, high or extreme (the fourth level, high, was added on 23 Oct 2026; the price tiers use it too: high is about 45 to 60% cheaper in the low season, extreme about 60% or more), both following the place's authored peak and low months; a third, `crowdBaseline`, marks chronically busy or quiet places. A month's **offset** from typical is: peak month -5 (extreme), -4 (high), -3 (moderate), -1 (mild); low-season month +3, +2.4, +1.8, +0.6; typical month 0; a month nobody can visit 0. The crowds part and the prices part are worked out separately; in a peak month the worse of the two counts (a quiet safari camp with wildly seasonal rates is still an expensive month), in other months they are averaged. The score moves by `step gain x offset`, with gains -0.25 / -0.125 / 0 / +0.125 / +0.25 per step (settings `peakStepPeak`, `peakStepLeanPeak`, `peakStepLeanOff`, `peakStepOff` on the Matching tab). So at Off peak an Amalfi, Mallorca or Okavango July drops about 1.25 points and the Galapagos or Amazon about 0.25. It needs a month; with no month chosen it does nothing; it never hides a place. All 200 places have both tiers (known truth P10); the first drafts of the price swing and of the 67 blank crowd tiers are for the owner to review in the places grid (artifact C2hV8gSfNuardWKfhFhoyb).

### Which interests count in a score (22 Oct 2026)

Owner decision: **nothing is inferred when the traveler has picked interests.** Two or more picked: only the picked interests count, at their levels (top, love, like, curious), then the bands and trip settings adjust. Exactly one picked: it counts at its level and the profile's suggestions count a little, capped at weight 4 (`SINGLE_PICK_INFERRED_CAP` in `bridge.ts`). None picked (photos, swipes): the profile decides everything, as before. Before this, an interest the traveler never picked could count at a weight as high as their own picks (camping at 10 for a hiking, safari and birding traveler).


### Answers that read the trip month (23 Oct 2026)

A question's answer can ask about the month the traveler is going (a `month` check: Hot Springs "Winter, in the snow" and "Cool weather only" read the place's cold or snowy and cool months). The per-place table then holds 12 fits for that option, January first, and `matchFromFits` / `liveMatch` take the trip month (0 = January); `liveMatchForProfile` uses the active trip's month, else the profile's. With no month chosen such an answer asks for nothing. A place with data on file and nothing ticked in the list has no such months, so it does not fit. Only Hot Springs uses it so far.

### What else matters when you choose (10 Nov 2026)

Kids (with ages), dietary needs, languages, mobility and how you travel now change a place's score, from the place's traveler-needs ratings (admin: Traveler needs tab; 15 columns, 0 to 10, `src/lib/admin/travel-needs/config.ts`). Unlike chips and answers, which work inside one interest, these apply to the **whole place score** at the end, alongside the trip-length factor (`src/lib/onboarding/care-match.ts`, `live-match-server.ts`, the shortlist screen).

- `fit` = the rating as a share of a full match (7 of 10), capped at 1. Several picks the traveler **needs** (children of three ages, three dietary needs): the weakest decides. Several picks they would be **happy with** (languages, ways to travel): the best decides. English uses the English rating; any other language is a yes or no from the place's list. Mobility has two levels with their own ratings ("Few steps and short walks" and "Wheelchair or walker"); the stricter level wins when both are picked.
- A nice-to-have keeps `1 - (1 - 0.85) * (1 - fit)` (the Lean number, so a complete miss costs 15%); a firm item uses the Limit number, 65%. Items multiply, never below the interest floor (30%). The numbers are the Matching tab's, so no new setting.
- **A firm item also sets places aside** when the weakest pick rates under 4 (the same bar for every item). They appear in the shortlist's "set aside by your limits" list with the reason. "How you travel" is a wish only (no firm option).
- **Reasons and matches** show in the place sheet under "From your picks and answers" (key `_care`): a reason when the weakest pick rates under half a full match, a match when it rates 7 or more.
- **No data is a pass:** a place with no traveler-needs row, or a missing rating, is left alone. A place with a row and no other language listed counts as English-speaking.
- The ratings are drafts (kids, how you travel and mobility are judgments; English and dietary come from the EF index and map listings): check the Traveler needs review page before leaning on them. Offline check on the real data: `scripts/shadow-care-match.ts`.
