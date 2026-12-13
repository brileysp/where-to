'use client';

import { ErrorScreen, errorButton } from '@/components/errors/ErrorScreen';

/** Shown when even the app's frame (the root layout) fails. It replaces that layout, so it brings its own page tags. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>
        <ErrorScreen title="Something went wrong" text="Where To? didn't load. Please try again in a moment.">
          <button type="button" style={errorButton} onClick={() => retry()}>Try again</button>
        </ErrorScreen>
      </body>
    </html>
  );
}
