'use server';

import { eq } from 'drizzle-orm';
import { db } from '@/lib/db/client';
import { userDnaState, userSwipes } from '@/lib/db/schema';
import { getCurrentUserId } from '@/lib/supabase/current-user';
import type { DnaState, Swipe } from '@/lib/dna/types';

const DNA_STATE_VERSION = '1';

export async function saveDnaState(state: DnaState, lastSwipe?: Swipe): Promise<void> {
  const userId = await getCurrentUserId();
  if (!userId) return;

  await db
    .insert(userDnaState)
    .values({ userId, state, version: DNA_STATE_VERSION })
    .onConflictDoUpdate({
      target: userDnaState.userId,
      set: { state, version: DNA_STATE_VERSION, updatedAt: new Date() },
    });

  if (lastSwipe) {
    await db.insert(userSwipes).values({
      userId,
      cardId: lastSwipe.cardId,
      swipeType: lastSwipe.type,
    });
  }
}

