import { PLACE } from '@/lib/places/keys.generated';

/**
 * Standard S13 (owner, 5 Dec 2026: "yes, rescore south luangwa"). Guided game walks (walking safaris, bush walks) are not hiking. A place
 * whose walking is walking safaris scores Hiking as incidental: a peak of 6.6 or less, the level of Kruger & Sabi Sands (5.8) and Victoria
 * Falls & Hwange (6.6). South Luangwa sat at 8 from June to September and came 8th when sorting by Hiking for July.
 */
export const WALKING_SAFARI_MAX = 6.6;
/** Places whose Hiking is walking safaris. */
export const WALKING_SAFARI_PLACES = new Set([PLACE['south-luangwa'], PLACE['kruger-and-sabi-sands'], PLACE['victoria-falls-and-hwange'], PLACE['okavango-delta']]);
/** Places that mention guided walks but also have real trekking (Kilimanjaro, Mount Kenya, the Rwenzoris, Fish River Canyon). */
export const REAL_TREKKING = new Set([PLACE['northern-tanzania'], PLACE['maasai-mara-and-amboseli'], PLACE.uganda, PLACE.namibia, PLACE.rwanda]);
const SAFARI = /walking safari|bush walk/i;

export interface HikingRow { id: string; label: string; monthly: number[]; texts: (string | null)[] }

/** Walking-safari places above the cap, and places not yet judged whose Hiking texts mention walking safaris and peak above it. */
export function walkingSafariHits(rows: HikingRow[]): { id: string; label: string; peak: number; why: string }[] {
  return rows.flatMap((r) => {
    const peak = Math.max(...r.monthly);
    if (peak <= WALKING_SAFARI_MAX || REAL_TREKKING.has(r.id)) return [];
    if (WALKING_SAFARI_PLACES.has(r.id)) return [{ id: r.id, label: r.label, peak, why: 'a walking-safari place' }];
    if (r.texts.some((t) => !!t && SAFARI.test(t))) return [{ id: r.id, label: r.label, peak, why: 'its Hiking texts mention walking safaris; judge it and add it to one of the two lists' }];
    return [];
  });
}
