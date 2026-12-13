'use client';

import Link from 'next/link';
import { ErrorScreen, errorButton, errorLink } from '@/components/errors/ErrorScreen';

/** Shown when a page fails while the app's frame still works. The server side of the error is logged by src/instrumentation.ts. */
export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <ErrorScreen title="Something went wrong" text="That page didn't load. Trying again usually fixes it.">
      <button type="button" style={errorButton} onClick={() => retry()}>Try again</button>
      <Link href="/" style={errorLink}>Start over</Link>
    </ErrorScreen>
  );
}
