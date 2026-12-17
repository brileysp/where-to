'use server';

import { and, asc, eq, inArray } from 'drizzle-orm';
import { db } from '@/lib/db/client';
import { places, userHearts, userStamps } from '@/lib/db/schema';
import { getCurrentUserId } from '@/lib/supabase/current-user';

/**
 * A traveler's saved places (bookmarks) and stamps (been here) belong to the traveler, not to a trip: one list that follows them from trip to
 * trip, each trip showing those places scored for itself (owner, 16 Dec 2026: "Yes, across trips"). Kept in user_hearts and user_stamps against
 * the traveler's account (every visitor has one, anonymous until they sign in; see src/proxy.ts). Nothing here trusts the browser: a place must
 * exist, and a traveler only ever reads or changes their own marks.
 */

export interface Marks {
  saved: string[];
  visited: string[];
}

export type MarkKind = 'saved' | 'visited';

export async function loadMarks(): Promise<Marks> {
  const userId = await getCurrentUserId();
  if (!userId) return { saved: [], visited: [] };
  const [hearts, stamps] = await Promise.all([
    db.select({ id: userHearts.itemId }).from(userHearts).where(and(eq(userHearts.userId, userId), eq(userHearts.itemType, 'place'))),
    db.select({ id: userStamps.placeId }).from(userStamps).where(eq(userStamps.userId, userId)).orderBy(asc(userStamps.visitedAt), asc(userStamps.id)),
  ]);
  return { saved: [...new Set(hearts.map((h) => h.id))].sort(), visited: [...new Set(stamps.map((s) => s.id))] };
  // ^ visited stays in the order the places were stamped: the passport's entry stamps are laid in that order (P91).
}

/** Marks or unmarks one place. Returns false when nothing could be saved (not signed in, or no such place). */
export async function setMark(kind: unknown, placeId: unknown, on: unknown): Promise<boolean> {
  if ((kind !== 'saved' && kind !== 'visited') || typeof placeId !== 'string' || typeof on !== 'boolean') return false;
  if (!/^[a-z0-9-]{1,80}$/.test(placeId)) return false;
  const userId = await getCurrentUserId();
  if (!userId) return false;
  const [place] = await db.select({ id: places.id }).from(places).where(eq(places.id, placeId));
  if (!place) return false;
  if (kind === 'saved') {
    if (on) await db.insert(userHearts).values({ userId, itemType: 'place', itemId: placeId }).onConflictDoNothing();
    else await db.delete(userHearts).where(and(eq(userHearts.userId, userId), eq(userHearts.itemType, 'place'), eq(userHearts.itemId, placeId)));
  } else {
    // One stamp per place today (the table allows more later): add only when there is none.
    const have = await db.select({ id: userStamps.id }).from(userStamps).where(and(eq(userStamps.userId, userId), eq(userStamps.placeId, placeId)));
    if (on && have.length === 0) await db.insert(userStamps).values({ userId, placeId });
    if (!on && have.length) await db.delete(userStamps).where(and(eq(userStamps.userId, userId), inArray(userStamps.id, have.map((h) => h.id))));
  }
  return true;
}
