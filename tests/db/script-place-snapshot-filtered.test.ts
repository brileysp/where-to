import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { eq, sql } from 'drizzle-orm';
import path from 'node:path';
import os from 'node:os';
import { mkdtempSync } from 'node:fs';
import * as schema from '@/lib/db/schema';

const h = vi.hoisted(() => ({ db: null as unknown }));
vi.mock('@/lib/db/client', () => ({ get db() { return h.db; } }));

// 13 Dec 2026 (owner's yes, Data Transfer Deep Check page): 43 scripts read all 200 places with
// `.where(eq(places.isPrimaryDestination, true))` (often `.orderBy(places.id)`) and downloaded about 18 MB every run. They must come from the disk copy.
describe('scripts reading all destinations use the saved copy', () => {
  const seen: string[] = [];
  let wrapped: ReturnType<typeof drizzle<typeof schema>>;
  let base: ReturnType<typeof drizzle<typeof schema>>;
  const argv1 = process.argv[1];
  const fullReads = () => seen.filter((q) => /^select "id", "name"/.test(q) && /from "places"/.test(q) && !/"places"\."id" in/.test(q));

  beforeAll(async () => {
    process.argv[1] = '/x/scripts/fake.ts';
    process.env.PLACE_ROWS_SNAPSHOT = path.join(mkdtempSync(path.join(os.tmpdir(), 'snap-')), 'rows.json');
    const pg = new PGlite();
    const orig = pg.query.bind(pg);
    (pg as unknown as { query: typeof pg.query }).query = ((q: string, ...rest: unknown[]) => { seen.push(q); return (orig as (...a: unknown[]) => unknown)(q, ...rest); }) as typeof pg.query;
    base = drizzle(pg, { schema }); h.db = base;
    await migrate(base, { migrationsFolder: path.resolve(__dirname, '../../drizzle') });
    for (const id of ['test-b', 'test-a']) await base.insert(schema.places).values({ id, name: id, region: 'r', emoji: 'x', climate: 'temperate', about: '', baseScores: {}, isPrimaryDestination: true } as never);
    const { withPlaceSnapshot } = await import('@/lib/db/script-place-snapshot');
    wrapped = withPlaceSnapshot(base);
  }, 60_000);
  afterAll(() => { process.argv[1] = argv1; delete process.env.PLACE_ROWS_SNAPSHOT; });

  it('downloads the destinations once, then answers the filtered, ordered read from the copy', async () => {
    const first = await wrapped.select().from(schema.places).where(eq(schema.places.isPrimaryDestination, true)).orderBy(schema.places.id);
    expect(first.map((r) => r.id)).toEqual(['test-a', 'test-b']);
    seen.length = 0;
    const again = await wrapped.select().from(schema.places).where(eq(schema.places.isPrimaryDestination, true));
    expect(again).toHaveLength(2);
    expect(fullReads()).toEqual([]);
  });

  it('still sends any other filter to the database', async () => {
    seen.length = 0;
    const one = await wrapped.select().from(schema.places).where(eq(schema.places.id, 'test-a'));
    expect(one).toHaveLength(1);
    expect(seen.some((q) => /where "places"\."id" = \$1/.test(q))).toBe(true);
  });

  it('answers a plain read from the database once the table holds more than destinations', async () => {
    await base.insert(schema.places).values({ id: 'test-c', name: 'test-c', region: 'r', emoji: 'x', climate: 'temperate', about: '', baseScores: {}, isPrimaryDestination: false } as never);
    const all = await wrapped.select().from(schema.places);
    expect(all).toHaveLength(3);
    await base.execute(sql`delete from places where id = 'test-c'`);
  });
});
