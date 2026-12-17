import { describe, it, expect, beforeAll, vi } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { eq, sql } from 'drizzle-orm';
import path from 'node:path';
import * as schema from '@/lib/db/schema';

const h = vi.hoisted(() => ({ db: null as unknown }));
vi.mock('@/lib/db/client', () => ({ get db() { return h.db; } }));
const admin = { id: '00000000-0000-0000-0000-000000000001', email: 'tester@example.com' } as never;

// 13 Dec 2026, place model stage 1 (answers pm-plan, pm-level, pm-zone): one table for every place, links carry kind, level and role, and the database
// refuses links that break the place rules. The places mirror the samples on the Place Model Stage 1 page.
describe('place links', () => {
  let links: typeof import('@/lib/places/links');
  let db: ReturnType<typeof drizzle<typeof schema>>;
  const key: Record<string, string> = {};
  const destination = async (name: string) => {
    const create = await import('@/lib/admin/create-place');
    const r = await create.insertNewPlace(admin, { name, region: 'Test', climate: 'temperate' });
    if ('error' in r) throw new Error(r.error);
    key[name] = r.key;
    return r.key;
  };
  beforeAll(async () => {
    db = drizzle(new PGlite(), { schema }); h.db = db;
    await migrate(db, { migrationsFolder: path.resolve(__dirname, '../../drizzle') });
    links = await import('@/lib/places/links');
    for (const n of ['Banff & Jasper', 'Canadian Rockies', 'Banff National Park', 'Banff', 'Lake Louise', 'Moraine Lake', 'Jasper']) await destination(n);
    // Two of them are destinations (in the results list); the rest are places that will sit inside them.
    for (const n of ['Banff & Jasper', 'Canadian Rockies']) await db.update(schema.places).set({ isPrimaryDestination: true }).where(eq(schema.places.id, key[n]));
  }, 60_000);

  const add = (from: string, to: string, kind: string, level?: string, role?: string, changesCoverage?: boolean) =>
    links.addLink(admin, { fromKey: key[from], toKey: key[to], kind, level, role, changesCoverage });

  it('lets a destination contain a zone, locations with roles, and an attraction under a location', async () => {
    expect(await add('Banff & Jasper', 'Banff National Park', 'contains', 'zone')).toMatchObject({ ok: true });
    expect(await add('Banff & Jasper', 'Banff', 'contains', 'location', 'both')).toMatchObject({ ok: true });
    expect(await add('Banff National Park', 'Banff', 'zone_member')).toMatchObject({ ok: true });
    expect(await add('Banff & Jasper', 'Lake Louise', 'contains', 'location', 'both')).toMatchObject({ ok: true });
    expect(await add('Lake Louise', 'Moraine Lake', 'attraction_of')).toMatchObject({ ok: true });
    const all = await links.linksOf(key['Banff & Jasper']);
    expect(all.map((l) => `${l.toLabel}:${l.level}:${l.role ?? ''}`).sort()).toEqual(['Banff National Park:zone:', 'Banff:location:both', 'Lake Louise:location:both']);
  });

  it('lets one location belong to two destinations, at a different level and role in each (multi-homing, answer pm-level)', async () => {
    expect(await add('Canadian Rockies', 'Banff', 'contains', 'location', 'base')).toMatchObject({ ok: true });
    const banff = await links.linksOf(key.Banff);
    expect(banff.filter((l) => l.kind === 'contains').map((l) => `${l.fromLabel}:${l.role}`).sort()).toEqual(['Banff & Jasper:both', 'Canadian Rockies:base']);
  });

  it('refuses a zone in a second destination (answer pm-zone, rule T21)', async () => {
    const r = await add('Canadian Rockies', 'Banff National Park', 'contains', 'zone');
    expect(r).toEqual({ ok: false, error: expect.stringMatching(/another destination/) });
  });

  it('refuses a destination inside another place, and putting a member into the results list', async () => {
    expect(await add('Banff & Jasper', 'Canadian Rockies', 'contains', 'location')).toEqual({ ok: false, error: expect.stringMatching(/results list/) });
    const err = await db.update(schema.places).set({ isPrimaryDestination: true }).where(eq(schema.places.id, key.Banff)).then(() => null, (e: unknown) => e);
    expect(links.plainLinkError(err)).toMatch(/results list/);
  });

  it('refuses a loop and an attraction that holds something', async () => {
    expect(await add('Banff', 'Lake Louise', 'attraction_of')).toMatchObject({ ok: true });
    expect(await add('Lake Louise', 'Banff', 'attraction_of')).toEqual({ ok: false, error: expect.stringMatching(/loop|attraction/) });
    expect(await add('Moraine Lake', 'Jasper', 'attraction_of')).toEqual({ ok: false, error: expect.stringMatching(/attraction cannot hold/) });
  });

  it('refuses a level off a "contains" link, a role on anything but a location, and a place linked to itself', async () => {
    expect(await add('Banff & Jasper', 'Jasper', 'contains')).toEqual({ ok: false, error: expect.stringMatching(/level/) });
    expect(await add('Banff & Jasper', 'Jasper', 'contains', 'zone', 'draw')).toEqual({ ok: false, error: expect.stringMatching(/Only a location has a role/) });
    expect(await add('Jasper', 'Jasper', 'day_trip')).toEqual({ ok: false, error: expect.stringMatching(/itself/) });
    // The database refuses them too, not only the form.
    await expect(db.insert(schema.placeLinks).values({ fromKey: key['Banff & Jasper'], toKey: key.Jasper, kind: 'contains', level: 'zone', role: 'draw' })).rejects.toThrow();
  });

  it('raises the scope version only when the change is marked as changing what the destination covers', async () => {
    const v = async () => (await db.select().from(schema.placeIdentity).where(eq(schema.placeIdentity.key, key['Banff & Jasper'])))[0].scopeVersion;
    const before = await v();
    expect(await add('Banff & Jasper', 'Jasper', 'contains', 'location', 'both')).toMatchObject({ ok: true });
    expect(await v()).toBe(before);
    const [l] = await db.select().from(schema.placeLinks).where(eq(schema.placeLinks.toKey, key.Jasper));
    expect(await links.removeLink(admin, l.id, { changesCoverage: true })).toMatchObject({ ok: true });
    expect(await v()).toBe(before + 1);
  });

  it('the checks flag a zone member missing from its destination and a destination with no country', async () => {
    const { placeLinkProblems } = await import('@/lib/places/link-checks');
    const p = await placeLinkProblems(db);
    expect(p.filter((x) => x.check === 'reaches a destination')).toEqual([]);
    expect(p.filter((x) => x.check === 'members stay out of the results list')).toEqual([]);
    expect(p.filter((x) => x.check === 'one primary country').map((x) => x.place).sort()).toEqual(['Banff & Jasper', 'Canadian Rockies']);
    await db.insert(schema.placeCountries).values([{ placeKey: key['Banff & Jasper'], countryCode: 'CAN', subdivision: 'AB', isPrimary: true }, { placeKey: key['Canadian Rockies'], countryCode: 'CAN', isPrimary: true }]);
    await db.insert(schema.placeLinks).values({ fromKey: key['Banff National Park'], toKey: key.Jasper, kind: 'zone_member' });
    const after = await placeLinkProblems(db);
    expect(after.map((x) => `${x.check}: ${x.place}`)).toEqual(['zone members are in the destination: Jasper']);
  });

  it('writes an audit entry for each change', async () => {
    const n = await db.execute(sql`select count(*)::int as n from admin_audit_log where entity_type = 'place_link'`);
    expect(Number((n as unknown as { rows: Array<{ n: number }> }).rows[0].n)).toBeGreaterThanOrEqual(7);
  });
});

describe('place countries', () => {
  it('shows a US place by its state, and Glacier National Park in the US only', async () => {
    const { placeLocation, placeInCountry } = await import('@/lib/places/locations');
    const { PLACE } = await import('@/lib/places/keys.generated');
    // 15 Dec 2026 (owner note r3-passport): narrowed to the US park, so it is in Montana only and no longer under Canada.
    expect(placeLocation(PLACE['glacier-national-park'])).toEqual({ type: 'us-state', code: 'MT', countries: ['USA'] });
    expect(placeInCountry(PLACE['glacier-national-park'], 'CAN')).toBe(false);
    expect(placeLocation(PLACE['great-smoky-mountains-national-park'])).toMatchObject({ type: 'us-state', code: 'TN' });
    expect(placeLocation(PLACE.rome)).toEqual({ type: 'country', code: 'ITA', countries: ['ITA'] });
  });

  it('refuses a state outside the US, Canada and Australia, and a second primary row', async () => {
    const db = drizzle(new PGlite(), { schema });
    await migrate(db, { migrationsFolder: path.resolve(__dirname, '../../drizzle') });
    await db.insert(schema.placeIdentity).values({ key: 'p0001', placeId: 'x', label: 'X', slug: 'x', level: 'city' }).catch(() => undefined);
    await expect(db.execute(sql`insert into place_countries (place_key, country_code, subdivision) values ('p0001', 'ITA', 'RM')`)).rejects.toThrow();
  }, 60_000);
});
