import { and, eq, sql } from 'drizzle-orm';
import { db } from '@/lib/db/client';
import { places } from '@/lib/db/schema';
import { getPrimaryPlaceRows } from './primary-place-rows';

/**
 * Place migration, Phase 4 completed: admin now reads/writes `places`
 * directly, same as the public page — `destinations` is retired from every
 * live path (frozen, kept only until Phase 6 drops the table). Function
 * names are unchanged from the `destinations`-table era on purpose: every
 * caller already asks for "the admin view of a destination," which hasn't
 * changed meaning, only which table answers it.
 *
 * Scoped to isPrimaryDestination — the same filter getAllScoredPlaces()
 * uses — so the main admin grids keep showing exactly today's 200 real
 * destinations, not any future Phase 5 related places.
 */
export async function listDestinationsForAdmin() {
  return getPrimaryPlaceRows();
}

export async function getDestinationForAdmin(id: string) {
  // Not limited to ranked places, so a retired place can still be opened and brought back.
  const [row] = await db.select().from(places).where(eq(places.id, id));
  return row ?? null;
}

/**
 * Places taken out of the rankings (isPrimaryDestination = false). They never appear in the cached primary rows, so they are read straight from the table.
 * A place that sits inside a destination (a zone, location or attraction, linked in place_links) is never in the rankings either, but it is not retired: it is
 * left out here and shown on its destination's Names & scope page instead (13 Dec 2026, place model stage 1).
 */
export async function listRetiredPlacesForAdmin() {
  return db.select().from(places).where(and(eq(places.isPrimaryDestination, false), sql`not exists (select 1 from place_links l join place_identity i on i.key = l.to_key where i.place_id = ${places.id} and l.kind in ('contains', 'zone_member', 'attraction_of'))`));
}
