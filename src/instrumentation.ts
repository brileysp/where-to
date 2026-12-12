import type { Instrumentation } from 'next';

/**
 * Every server error (page, server action, route or the request guard) is written to the server log as one line that is easy to search
 * for in the hosting logs ("[server-error]"), with where it happened. No outside service: the hosting logs keep it (whole-app review,
 * 12 Dec 2026). Nothing about the visitor is logged beyond the path.
 */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  const message = err instanceof Error ? err.message : String(err);
  const digest = typeof err === 'object' && err !== null && 'digest' in err ? String((err as { digest: unknown }).digest) : undefined;
  console.error('[server-error]', JSON.stringify({ path: request.path.split('?')[0], method: request.method, route: context.routePath, kind: context.routeType, digest, message }));
};
