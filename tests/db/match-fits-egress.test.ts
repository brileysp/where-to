import { describe, it, expect, beforeAll, vi, afterAll } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { sql } from 'drizzle-orm';
import path from 'node:path';
import * as schema from '@/lib/db/schema';

const h = vi.hoisted(() => ({ db: null as unknown }));
vi.mock('@/lib/db/client', () => ({ get db() { return h.db; } }));

// 13 Dec 2026 (Supabase egress over quota, owner's yes to fix 1): the traveler's match used to download every interest fact whenever someone picked an
// interest and keep it a minute. It must read only the interests asked for, reuse them while nothing changed, and rebuild after an edit.
describe('match fits read only what is asked, and only when it changed', () => {
  const seen: string[] = [];
  let m: typeof import('@/lib/db/queries/match-data');
  let db: ReturnType<typeof drizzle<typeof schema>>;
  beforeAll(async () => {
    const pg = new PGlite();
    const orig = pg.query.bind(pg);
    (pg as unknown as { query: typeof pg.query }).query = ((q: string, ...rest: unknown[]) => { seen.push(q); return (orig as (...a: unknown[]) => unknown)(q, ...rest); }) as typeof pg.query;
    db = drizzle(pg, { schema }); h.db = db;
    await migrate(db, { migrationsFolder: path.resolve(__dirname, '../../drizzle') });
    await db.execute(sql`insert into place_interest_facts (place_id, interest_key, facts) values ('test-a', 'hiking', '{"trail_count": 3}'), ('test-b', 'hiking', '{"trail_count": 5}'), ('test-a', 'diving', '{"reef": true}')`);
    m = await import('@/lib/db/queries/match-data');
    vi.useFakeTimers({ toFake: ['Date'] });
  }, 60_000);
  afterAll(() => { vi.useRealTimers(); });

  const factReads = () => seen.filter((q) => /from "place_interest_facts"/.test(q));

  it('reads only the asked interest', async () => {
    seen.length = 0;
    const fits = await m.getMatchFits(['hiking']);
    expect(Object.keys(fits.hiking).sort()).toEqual(['test-a', 'test-b']);
    expect(factReads()).toHaveLength(1);
    expect(factReads()[0]).toMatch(/"interest_key" in/);
  });

  it('reuses it on the next call, even after the minute, while nothing changed', async () => {
    seen.length = 0;
    vi.setSystemTime(Date.now() + 61_000);
    await m.getMatchFits(['hiking']);
    expect(factReads()).toEqual([]);
  });

  it('rebuilds it after a fact changes, even when the script did not touch updated_at', async () => {
    await db.execute(sql`update place_interest_facts set facts = '{"trail_count": 9}' where place_id = 'test-b' and interest_key = 'hiking'`);
    vi.setSystemTime(Date.now() + 61_000);
    seen.length = 0;
    await m.getMatchFits(['hiking']);
    expect(factReads()).toHaveLength(1);
    expect((await m.getMatchFits(['hiking'])).hiking).toBeDefined();
  });

  it('does not rebuild hiking when only diving changed', async () => {
    await db.execute(sql`update place_interest_facts set facts = '{"reef": false}' where interest_key = 'diving'`);
    vi.setSystemTime(Date.now() + 61_000);
    seen.length = 0;
    await m.getMatchFits(['hiking']);
    expect(factReads()).toEqual([]);
  });
});
