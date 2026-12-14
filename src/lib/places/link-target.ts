// 13 Dec 2026: finds the place the admin typed into the Links panel: a key, an address (current or old), an old id, or the place's name.
import { loadIdentityTables, resolvePlace } from './lookup';

export async function resolvePlaceKeyLoose(input: string): Promise<string | null> {
  const r = await resolvePlace(input);
  if (r) return r.key;
  const want = input.trim().toLowerCase();
  const hits = (await loadIdentityTables()).identity.filter((i) => i.label.toLowerCase() === want);
  return hits.length === 1 ? hits[0].key : null;
}
