/* eslint-disable @typescript-eslint/no-explicit-any -- a Proxy around Drizzle's query builders, whose types change with every call in the chain; scripts only. */
import { asc, eq, sql } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import { places } from './schema';

/**
 * 4 Nov 2026: one-off scripts (not the running app) read the whole places table dozens of times a day with
 * `db.select().from(places)`: about 13 MB each over the wire. About 290 scripts do it, and it used up the free plan's
 * 5 GB of egress. When PLACE_ROWS_SNAPSHOT is set (scripts only; the app never sets it) a plain, unfiltered
 * `db.select().from(places)` is answered from the disk copy instead, after the cheap updatedAt check that downloads
 * only rows that changed (see primary-place-rows.ts). Anything with a column list, where, limit, order or join goes to
 * the database as before. Set PLACE_ROWS_FRESH=1 to skip this and read the table directly.
 *
 * 13 Dec 2026 (Data Transfer Deep Check, owner's yes): 43 scripts read all 200 places as `.where(eq(places.isPrimaryDestination, true))`, often
 * with `.orderBy(places.id)`, and those still downloaded about 18 MB every run. They are now answered from the disk copy too. Any other
 * condition, column list, limit or join still goes to the database. The copy holds only the ranked destinations, so a plain unfiltered read is
 * answered from it only while the table holds nothing else (checked once per script with a one-number query).
 */
/** True only in a one-off script started as `tsx scripts/<name>.ts` with PLACE_ROWS_SNAPSHOT set. `npm run dev` sets the same flag (for its place-row disk copy), so the flag alone must not switch this on in the dev server. */
export function isSnapshotScript(): boolean {
  return Boolean(process.env.PLACE_ROWS_SNAPSHOT) && !process.env.PLACE_ROWS_FRESH && /(^|[\\/])scripts[\\/]/.test(process.argv[1] ?? '');
}

export function withPlaceSnapshot<T extends object>(base: T): T {
  if (!isSnapshotScript()) return base;
  const load = async () => {
    const { getPrimaryPlaceRows } = await import('./queries/primary-place-rows');
    return [...(await getPrimaryPlaceRows())]; // a copy, so a script that sorts or edits its array cannot change the cache (already sorted by id)
  };
  let onlyDestinations: Promise<boolean> | null = null;
  const tableIsOnlyDestinations = () =>
    (onlyDestinations ??= (base as any).execute(sql`select count(*)::int as n from places where not is_primary_destination`).then((r: any) => Number((r.rows ?? r)[0]?.n) === 0));
  // state: 'all' = nothing added yet; 'primary' = only the destinations filter (and/or order by id) added; 'db' = anything else.
  const fromProxy = (fb: any, state: 'all' | 'primary' | 'db'): any =>
    new Proxy(fb, {
      get(t, p, r) {
        const v = Reflect.get(t, p, r);
        if (p === 'then' || p === 'catch' || p === 'finally') {
          if (state === 'db') return v.bind(t);
          const run = (): Promise<any> => (state === 'primary' ? load() : tableIsOnlyDestinations().then((ok: boolean) => (ok ? load() : new Promise((res, rej) => v.call(t, res, rej)))));
          if (p === 'then') return (res: any, rej: any) => run().then(res, rej);
          if (p === 'catch') return (rej: any) => run().catch(rej);
          return (fn: any) => run().finally(fn);
        }
        if (typeof v !== 'function') return v;
        return (...a: any[]) => {
          const out = v.apply(t, a);
          const next = state !== 'db' && ((p === 'where' && a.length === 1 && isDestinationsOnly(a[0])) || (p === 'orderBy' && a.length === 1 && isOrderById(a[0]))) ? 'primary' : 'db';
          return out === t || (out && typeof out === 'object' && typeof out.then === 'function') ? fromProxy(out, next) : out;
        };
      },
    });
  const selectProxy = (sb: any): any =>
    new Proxy(sb, {
      get(t, p, r) {
        const v = Reflect.get(t, p, r);
        if (p !== 'from' || typeof v !== 'function') return v;
        return (table: unknown, ...rest: unknown[]) => {
          const fb = v.call(t, table, ...rest);
          return table === places ? fromProxy(fb, 'all') : fb;
        };
      },
    });
  return new Proxy(base, {
    get(t, p, r) {
      const v = Reflect.get(t, p, r);
      if (p !== 'select' || typeof v !== 'function') return v;
      return (...args: unknown[]) => {
        const sb = v.apply(t, args);
        return args.length ? sb : selectProxy(sb);
      };
    },
  });
}

const dialect = new PgDialect();
const render = (x: any) => { try { return JSON.stringify(dialect.sqlToQuery(x)); } catch { return null; } };
const destinationsOnly = render(eq(places.isPrimaryDestination, true));
const byIdAsc = render(asc(places.id));
/** The exact filter `eq(places.isPrimaryDestination, true)`, nothing more. */
function isDestinationsOnly(cond: unknown): boolean {
  return cond != null && render(cond) === destinationsOnly;
}
/** `orderBy(places.id)` or `orderBy(asc(places.id))`: the copy is already in that order. */
function isOrderById(arg: unknown): boolean {
  return arg === places.id || (arg != null && render(arg) === byIdAsc);
}
