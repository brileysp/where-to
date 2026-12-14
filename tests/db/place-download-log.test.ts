import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { sql } from 'drizzle-orm';
import path from 'node:path';
import * as schema from '@/lib/db/schema';

const h = vi.hoisted(() => ({ db: null as unknown }));
vi.mock('@/lib/db/client', () => ({ get db() { return h.db; } }));

// 14 Dec 2026 (owner's yes: "add the measurement"): every download of many place rows is recorded with where it came from and why.
describe('place downloads are recorded', () => {
  let db: ReturnType<typeof drizzle<typeof schema>>;
  const log = async () => (await db.select().from(schema.placeDownloadLog).orderBy(schema.placeDownloadLog.at)).map((r) => `${r.copy} | ${r.source} | ${r.reason} | ${r.rows}`);
  const settle = () => new Promise((r) => setTimeout(r, 50));
  beforeAll(async () => {
    process.env.PLACE_DOWNLOAD_LOG_IN_TESTS = '1';
    db = drizzle(new PGlite(), { schema }); h.db = db;
    await migrate(db, { migrationsFolder: path.resolve(__dirname, '../../drizzle') });
    for (const id of ['test-a', 'test-b']) await db.insert(schema.places).values({ id, name: id, region: 'r', emoji: 'x', climate: 'temperate', about: '', baseScores: {}, isPrimaryDestination: true } as never);
    vi.useFakeTimers({ toFake: ['Date'] });
  }, 60_000);
  afterAll(() => { vi.useRealTimers(); delete process.env.PLACE_DOWNLOAD_LOG_IN_TESTS; });

  it('records the first full download, then only the places that changed', async () => {
    const { getPrimaryPlaceRows } = await import('@/lib/db/queries/primary-place-rows');
    await getPrimaryPlaceRows(); await settle();
    expect(await log()).toEqual(['full rows | test server | started with no copy | 2']);
    await db.execute(sql`update places set updated_at = now() + interval '1 minute' where id = 'test-b'`);
    vi.setSystemTime(Date.now() + 61_000);
    await getPrimaryPlaceRows(); await settle();
    expect((await log())[1]).toBe('full rows | test server | places changed since the last check | 1');
  });

  it('records the traveler list copy too', async () => {
    const { getListPlaceRows } = await import('@/lib/db/queries/list-place-rows');
    await getListPlaceRows(); await settle();
    expect((await log()).at(-1)).toBe('list rows | test server | cold start or cache cleared | 2');
  });

  it('names the script a download came from', async () => {
    const { where } = await import('@/lib/db/place-download-log');
    const a = process.argv[1]; process.argv[1] = '/x/where-to-app/scripts/standards-report.ts';
    expect(where()).toBe('script standards-report.ts');
    process.argv[1] = a;
  });
});
