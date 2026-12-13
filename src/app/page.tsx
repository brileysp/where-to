import { redirect } from 'next/navigation';
import { loadTravelProfile } from '@/app/onboarding-v2/actions';

// The home address. The older results page was retired for good on 12 Dec 2026 (owner, answer app-retire-old on the Whole App Code
// Review page): everyone goes to the onboarding, and a traveler with a saved profile lands straight on their list.
export default async function Home() {
  redirect((await loadTravelProfile()) ? '/onboarding-v2?list=1' : '/onboarding-v2');
}
