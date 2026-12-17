import { OnboardingV2Flow } from '@/components/onboarding-v2/OnboardingV2Flow';
import { getLiveInterestChips, getPlaceCoords, getPlaceSettingTags } from '@/lib/db/queries/onboarding-chips';
import { getListScoredPlaces } from '@/lib/db/queries/places';
import { getAllDnaCards, getAllDomainDefs, getAllDimensionDefs } from '@/lib/db/queries/dna-content';
import { getInterestEmojiOverrides, getInterestShortNames } from '@/lib/scoring/interestMeta';
import { loadFirstName } from '@/app/actions';
import { loadTravelProfile } from './actions';
import { loadTrips } from './trip-actions';
import { loadMarks } from './marks-actions';
import { getMatchSetups } from '@/lib/db/queries/match-data';
import { regionsForPlaces } from '@/lib/onboarding/regions';
import { loadPlaceLocations } from '@/lib/places/locations-server';
import { loadMatchSettings } from '@/lib/scoring/matchSettingsServer';
import { getTravelFacts } from '@/lib/db/queries/travel-needs';

export const dynamic = 'force-dynamic';

/**
 * The onboarding and the traveler's list (docs/onboarding-v2/SPEC.md). The only version since 12 Dec 2026, when the old flow and old results
 * page were retired (owner, answer app-retire-old); their addresses (/ and /dna) send visitors here.
 *   ?fresh=1   ignores what the traveler saved, to see the first-time flow again. A preview: it saves no trips (only an explicit "Save my Travel DNA" saves).
 *   ?review=1  opens the Travel DNA page directly (the "Review Travel DNA" link).
 *   ?list=1    a returning traveler goes straight to their list instead of the welcome questions (where the home address sends them).
 */
export default async function OnboardingV2Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const fresh = params.fresh === '1';
  // Where each place is, from the database; loaded first because the regions below are worked out from it.
  const locations = await loadPlaceLocations();
  const [chips, destinations, cards, domains, dimensions, emojiOverrides, shortNames, coords, saved, name, setups, matchSettings, travelFacts, trips, settingTags, marks] = await Promise.all([
    // (the trips load last in the list below)
    getLiveInterestChips(),
    getListScoredPlaces(),
    getAllDnaCards(),
    getAllDomainDefs(),
    getAllDimensionDefs(),
    getInterestEmojiOverrides(),
    getInterestShortNames(),
    getPlaceCoords(),
    fresh ? Promise.resolve(null) : loadTravelProfile(),
    loadFirstName(),
    getMatchSetups(),
    loadMatchSettings().then((m) => m.settings),
    getTravelFacts(),
    fresh ? Promise.resolve([]) : loadTrips(),
    getPlaceSettingTags(),
    // Saved places and stamps belong to the traveler, across trips (a ?fresh=1 preview starts with none).
    fresh ? Promise.resolve({ saved: [], visited: [] }) : loadMarks(),
  ]);
  // The refresh guard that hides the screen until progress is restored is in the root layout (RESUME_GUARD in lib/onboarding/resume.ts).
  return (
    <>
      <OnboardingV2Flow data={{ travelFacts, chips, destinations, cards, domains, dimensions, emojiOverrides, shortNames, coords, setups, matchSettings, regions: regionsForPlaces(coords), settingTags, locations }} entry={{ saved, name, review: params.review === '1' && !!saved, list: params.list === '1' && !!saved, fresh, trips, marks }} />
    </>
  );
}
