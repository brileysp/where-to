import { describe, it, expect } from 'vitest';
import { packMonthStamps, unpackMonthStamps } from '@/lib/db/month-stamps';

// 13 Dec 2026 (owner's yes, Data Transfer Deep Check page): the twelve identical month stamps are stored once. Whatever goes in must come back exactly.
const g = { origin: 'gemini', lastEditedAt: '2026-10-11T20:31:54.775Z', lastEditedBy: 'gemini' };
const c = { origin: 'gemini', lastEditedAt: '2026-11-02T10:00:00.000Z', lastEditedBy: 'claude' };
const cases: Record<string, unknown[]> = {
  allSame: Array(12).fill(g),
  oneDiffers: [...Array(5).fill(g), c, ...Array(6).fill(g)],
  withNulls: [null, null, ...Array(10).fill(g)],
  allNull: Array(12).fill(null),
  short: [g, c],
  empty: [],
  single: [g],
};

describe('month stamps are stored once and read back unchanged', () => {
  it('round-trips every shape', () => {
    const packed = JSON.parse(JSON.stringify(packMonthStamps(cases as never)));
    expect(unpackMonthStamps(packed)).toEqual(cases);
  });
  it('stores twelve identical stamps as one', () => {
    const packed = packMonthStamps({ diving: Array(12).fill(g) });
    expect(JSON.stringify(packed).length).toBeLessThan(JSON.stringify(g).length + 40);
  });
  it('still reads values stored in the old list form', () => {
    expect(unpackMonthStamps({ diving: Array(12).fill(g) })).toEqual({ diving: Array(12).fill(g) });
  });
});

describe('the places column stores the packed form and the app reads the twelve-entry lists', () => {
  it('writes packed, reads lists, and leaves old-form values readable', async () => {
    const { PGlite } = await import('@electric-sql/pglite');
    const { drizzle } = await import('drizzle-orm/pglite');
    const { migrate } = await import('drizzle-orm/pglite/migrator');
    const { eq, sql } = await import('drizzle-orm');
    const path = await import('node:path');
    const schema = await import('@/lib/db/schema');
    const db = drizzle(new PGlite(), { schema });
    await migrate(db, { migrationsFolder: path.resolve(__dirname, '../../drizzle') });
    await db.execute(sql`insert into place_identity (key, label, slug) values ('test-a', 'Test A', 'test-a')`).catch(() => undefined);
    const meta = { diving: [...Array(5).fill(g), c, ...Array(6).fill(g)] };
    await db.insert(schema.places).values({ id: 'test-a', name: 'Test A', region: 'Nowhere', emoji: 'x', climate: 'temperate', baseScores: {} as never, about: '' as never, sliderMonthlyWeatherMeta: meta } as never);
    const raw = (await db.execute(sql`select slider_monthly_weather_meta m from places where id = 'test-a'`)).rows[0] as { m: unknown };
    expect(raw.m).toEqual({ diving: { n: 12, base: g, diff: { '5': c } } });
    const [row] = await db.select().from(schema.places).where(eq(schema.places.id, 'test-a'));
    expect(row.sliderMonthlyWeatherMeta).toEqual(meta);
    await db.execute(sql`update places set slider_monthly_weather_meta = ${JSON.stringify({ surfing: Array(12).fill(g) })}::jsonb where id = 'test-a'`);
    const [old] = await db.select().from(schema.places).where(eq(schema.places.id, 'test-a'));
    expect(old.sliderMonthlyWeatherMeta).toEqual({ surfing: Array(12).fill(g) });
  }, 60_000);
});
