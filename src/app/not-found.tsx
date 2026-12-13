import Link from 'next/link';
import { ErrorScreen, errorButton } from '@/components/errors/ErrorScreen';

/** Shown for an address that doesn't exist (and for the new onboarding while it is switched off without a preview code). */
export default function NotFound() {
  return (
    <ErrorScreen title="Page not found" text="We couldn't find that page. It may have moved.">
      <Link href="/" style={errorButton}>Go to Where To?</Link>
    </ErrorScreen>
  );
}
