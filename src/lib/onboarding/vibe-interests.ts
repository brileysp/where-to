import { VIBES } from './vibes';

/**
 * A traveler who skipped the interest picker and chose photos instead still gets the shortlist's own questions. The photos point to
 * interests; this works out which ones to ask about. Only interests the caller says are fine (an everyday audience, not the specialist tier,
 * and with questions to ask) count, so nobody is quizzed on something only experts would know. The first interests are shared out across the
 * photos in turn, so each photo is represented, and there are never more than `max` (the number the question shares are planned for).
 */
export function interestsFromVibes(vibes: readonly string[], allowed: (interest: string) => boolean, max = 5): string[] {
  const lists = vibes.flatMap((v) => {
    const found = VIBES.find((x) => x.key === v);
    return found ? [found.interests.filter(allowed)] : [];
  });
  const out: string[] = [];
  for (let round = 0; out.length < max; round++) {
    let any = false;
    for (const list of lists) {
      const k = list[round];
      if (k === undefined) continue;
      any = true;
      if (!out.includes(k) && out.length < max) out.push(k);
    }
    if (!any) break;
  }
  return out;
}

/** The Top interests the photos give (owner, 5 Dec 2026): each picked photo's own Top, when it made it into the starting interests. */
export function topsFromVibes(vibes: readonly string[], chosen: readonly string[]): string[] {
  return vibes.map((v) => VIBES.find((x) => x.key === v)?.top).filter((k): k is string => !!k && chosen.includes(k));
}

/** When there are no photo picks either ("surprise me"), the questions are about the interests most travelers share. */
export const DEFAULT_START_INTERESTS = ['scenicLandscapes', 'beachesSwimming', 'cityExploration', 'historyArchaeology', 'streetFood'];

/** The interests to start a traveler with who chose none: from the photos, or the common ones when there are no photos. */
export function startingInterests(vibes: readonly string[], allowed: (interest: string) => boolean, max = 5): string[] {
  const fromPhotos = interestsFromVibes(vibes, allowed, max);
  return fromPhotos.length ? fromPhotos : DEFAULT_START_INTERESTS.filter(allowed).slice(0, max);
}

/**
 * Equal say for every photo (owner, 2 Dec 2026). When a traveler's interests all came from photos (every one at Like, every one on a picked
 * photo), each photo pulls the ranking the same however many of its interests made the cut or where it was tapped. The ranking squares how much
 * each interest matters (see PRIORITY_FALLOFF in rank.ts), so a photo with k interests counted gives each one 1/sqrt(k): its interests together
 * then weigh what one interest of a single-interest photo weighs. An interest on two picked photos takes its share from both. The largest
 * weight is set to `top` (Like), so nothing drops under the ranking's floor. Returns null when the interests did not come from photos.
 */
export function photoWeights(vibes: readonly string[], levels: Readonly<Record<string, string>>, top: number): Record<string, number> | null {
  const keys = Object.keys(levels);
  const picked = vibes.map((v) => VIBES.find((x) => x.key === v)).filter((v): v is (typeof VIBES)[number] => !!v);
  if (!picked.length || !keys.length) return null;
  if (keys.some((k) => levels[k] !== 'like' || !picked.some((v) => v.interests.includes(k)))) return null;
  const sq: Record<string, number> = {};
  for (const v of picked) {
    const counted = v.interests.filter((k) => keys.includes(k));
    for (const k of counted) sq[k] = (sq[k] ?? 0) + 1 / counted.length;
  }
  const raw = Object.fromEntries(Object.entries(sq).map(([k, x]) => [k, Math.sqrt(x)]));
  const max = Math.max(...Object.values(raw));
  return Object.fromEntries(Object.entries(raw).map(([k, x]) => [k, Math.round((x / max) * top * 100) / 100]));
}
