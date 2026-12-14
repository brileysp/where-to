/**
 * How places.slider_monthly_weather_meta is stored (13 Dec 2026, Supabase data-transfer fix, owner's yes on the Data Transfer Deep Check page).
 *
 * The app works with one "who wrote this" stamp per month: { interest: [stamp Jan, ..., stamp Dec] }. The twelve are almost always the same
 * object, so storing them twelve times made this column 7.3 MB of every 18 MB download of all places. The database now keeps a repeated stamp
 * once: { interest: { n: 12, base: stamp, diff: { "3": other stamp or null } } }. Only the column's own reader and writer (schema.ts) know
 * this; everything else still sees the twelve-entry list, and a stored value in the old list form is still read as it is.
 */
export type MonthStamps<T> = Record<string, (T | null)[]>;
interface Packed<T> { n: number; base: T | null; diff?: Record<string, T | null> }

const key = (v: unknown) => JSON.stringify(v ?? null);

function packOne<T>(list: (T | null)[]): Packed<T> | (T | null)[] {
  if (list.length < 2) return list;
  const counts = new Map<string, number>();
  for (const v of list) counts.set(key(v), (counts.get(key(v)) ?? 0) + 1);
  const [baseKey] = [...counts].sort((a, b) => b[1] - a[1])[0];
  const out: Packed<T> = { n: list.length, base: JSON.parse(baseKey) as T | null };
  const diff: Record<string, T | null> = {};
  list.forEach((v, i) => { if (key(v) !== baseKey) diff[String(i)] = v ?? null; });
  if (Object.keys(diff).length) out.diff = diff;
  return out;
}

function unpackOne<T>(v: unknown): (T | null)[] {
  if (Array.isArray(v)) return v as (T | null)[];
  if (!v || typeof v !== 'object' || typeof (v as Packed<T>).n !== 'number') return [];
  const p = v as Packed<T>;
  return Array.from({ length: p.n }, (_, i) => (p.diff && String(i) in p.diff ? p.diff[String(i)] : p.base));
}

export function packMonthStamps<T>(value: MonthStamps<T> | null | undefined): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, list] of Object.entries(value ?? {})) out[k] = Array.isArray(list) ? packOne(list) : list;
  return out;
}

export function unpackMonthStamps<T>(value: unknown): MonthStamps<T> {
  const out: MonthStamps<T> = {};
  if (!value || typeof value !== 'object') return out;
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) out[k] = unpackOne<T>(v);
  return out;
}
