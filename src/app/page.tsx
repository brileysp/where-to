import { redirect } from 'next/navigation';
import { loadTravelProfile } from '@/app/onboarding-v2/actions';

// The home address. The older results page was retired for good on 12 Dec 2026 (owner, answer app-retire-old on the Whole App Code
// Review page): everyone goes to the onboarding, and a traveler with a saved profile lands straight on their list.
// The look switch (?skin=classic or ?skin=departures, see lib/skin-script.ts) is passed on, so it works from this address too.
export default async function Home({ searchParams }: PageProps<'/'>) {
  const skin = (await searchParams).skin;
  const keep = skin === 'departures' || skin === 'normal' || skin === 'classic' ? `skin=${skin}` : '';
  const target = (await loadTravelProfile()) ? '/onboarding-v2?list=1' : '/onboarding-v2';
  redirect(keep ? `${target}${target.includes('?') ? '&' : '?'}${keep}` : target);
}
