import { db } from './client';
import { placeDownloadLog } from './schema';

/**
 * Records a download of many place rows (14 Dec 2026, owner's yes: "add the measurement"). See placeDownloadLog in schema.ts.
 * Never throws. In the app it never delays the caller (the insert runs in the background); in a script the returned promise waits for the
 * insert, so a script that exits straight after its work still gets recorded. A failure is ignored. Off in tests unless a test turns it on.
 */
export function where(): string {
  if (process.env.VERCEL) return `live site (${process.env.VERCEL_ENV ?? 'unknown'})`;
  const script = (process.argv[1] ?? '').match(/[\\/]scripts[\\/](.+)$/)?.[1];
  if (script) return `script ${script}`;
  return 'test server';
}

export function recordPlaceDownload(copy: 'full rows' | 'list rows', reason: string, rows: readonly unknown[]): Promise<void> {
  if ((process.env.VITEST && !process.env.PLACE_DOWNLOAD_LOG_IN_TESTS) || rows.length === 0) return Promise.resolve();
  let bytes = 0;
  try {
    bytes = JSON.stringify(rows).length;
  } catch {
    // Size is only an estimate.
  }
  const source = where();
  const insert = (async () => {
    try {
      await db.insert(placeDownloadLog).values({ copy, source, reason, rows: rows.length, bytes });
    } catch {
      // Measurement only: never fail a page or a script over it.
    }
  })();
  return source.startsWith('script ') ? insert : Promise.resolve();
}
