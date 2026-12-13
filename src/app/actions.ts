'use server';

import { eq } from 'drizzle-orm';
import { db } from '@/lib/db/client';
import { profiles, userPreferences, userDnaState } from '@/lib/db/schema';
import { getCurrentUserId } from '@/lib/supabase/current-user';
import { convertTravelDNAToRecommendationWeights } from '@/lib/dna/weights';
import { resolveEarnedStyles } from '@/lib/dna/domains';
import { getAllDnaCards } from '@/lib/db/queries/dna-content';
import { allBandsSelected } from '@/lib/scoring/constants';
import type { DnaState } from '@/lib/dna/types';
import { getPlaceDetailText } from '@/lib/db/queries/place-detail';
import type { PlaceDetailText } from '@/lib/scoring/types';

/**
 * First word of profiles.displayName, or null when the visitor has no name
 * on file (every anonymous visitor today) — the results header falls back
 * to "you" for null.
 */
export async function loadFirstName(): Promise<string | null> {
  const userId = await getCurrentUserId();
  if (!userId) return null;
  const [row] = await db.select({ displayName: profiles.displayName }).from(profiles).where(eq(profiles.id, userId));
  return row?.displayName?.trim().split(/\s+/)[0] || null;
}

/**
 * Server-side equivalent of the legacy app's applyTravelDNAWeights(): reads
 * the user's Travel DNA state, converts it to slider weights, and applies
 * it as the active preference set (persona cleared, sliders expanded) —
 * without touching bands/month, which stay whatever they already were.
 * Returns false (no-op) if no real Travel DNA signal exists yet.
 */
export async function applyTravelDNAWeights(): Promise<{
  applied: boolean;
  weights?: Record<string, number>;
  earnedStyles?: Record<string, string[]>;
  selectedStyles?: Record<string, string[]>;
}> {
  const userId = await getCurrentUserId();
  if (!userId) return { applied: false };

  const [dnaRow] = await db.select().from(userDnaState).where(eq(userDnaState.userId, userId));
  const dnaState = dnaRow?.state as DnaState | undefined;
  if (!dnaState || dnaState.swipeCount === 0) return { applied: false };

  const weights = convertTravelDNAToRecommendationWeights(dnaState.profile);
  const allCards = await getAllDnaCards();
  const earnedStyles = resolveEarnedStyles(dnaState, allCards);
  const [existing] = await db.select().from(userPreferences).where(eq(userPreferences.userId, userId));

  // Newly-earned pills default to selected; previously-earned pills the
  // user deliberately deselected stay deselected rather than resetting on
  // every re-apply (e.g. after more swiping unlocks a new domain).
  const selectedStyles = { ...existing?.selectedStyles };
  Object.entries(earnedStyles).forEach(([sliderKey, styles]) => {
    if (!selectedStyles[sliderKey]) selectedStyles[sliderKey] = styles;
  });

  if (existing) {
    await db
      .update(userPreferences)
      .set({ weights, earnedStyles, selectedStyles, personaId: null, showAllSliders: true, updatedAt: new Date() })
      .where(eq(userPreferences.userId, userId));
  } else {
    await db.insert(userPreferences).values({
      userId,
      weights,
      earnedStyles,
      selectedStyles,
      personaId: null,
      showAllSliders: true,
      bands: allBandsSelected(),
      month: null,
      monthChosen: false,
    });
  }
  return { applied: true, weights, earnedStyles, selectedStyles };
}

/** The text of one place (overview, monthly blurbs, cost notes), fetched when a visitor opens it: the ranked list is built from scores only. */
export async function loadPlaceDetail(id: string): Promise<PlaceDetailText | null> {
  if (typeof id !== 'string' || id.length === 0 || id.length > 80) return null;
  return getPlaceDetailText(id);
}
