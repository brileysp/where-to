// 13 Dec 2026 (place model stage 1, answers pm-plan and ps-code-to-db): fills place_countries from the hand-kept file it replaced (src/lib/scoring/destinationLocations.ts, frozen in the fixture)
// and adds the second country or state for the places that cross a border. Prints every place where the file and places.country_code disagree.
// Usage: npx tsx --env-file=.env.local scripts/seed-place-countries.ts [--apply]   (without --apply it only reports)
import { sql } from 'drizzle-orm';
import { db } from '@/lib/db/client';
import fixture from '../tests/fixtures/place-countries.json';
import { PLACE } from '@/lib/places/keys.generated';

type Row = { placeKey: string; countryCode: string; subdivision: string; isPrimary: boolean };

/** Second countries or states, beyond the primary one in the file. */
export const EXTRA: Array<Omit<Row, 'isPrimary'> & { why: string }> = [
  { placeKey: PLACE['glacier-and-waterton-lakes'], countryCode: 'CAN', subdivision: 'AB', why: 'Waterton Lakes National Park is in Alberta' },
  { placeKey: PLACE['great-smoky-mountains-national-park'], countryCode: 'USA', subdivision: 'NC', why: 'the park spans Tennessee and North Carolina' },
  { placeKey: PLACE['charleston-and-savannah'], countryCode: 'USA', subdivision: 'GA', why: 'Savannah is in Georgia' },
];

/** The rows: the retired file's 200 primary locations plus EXTRA, frozen in tests/fixtures/place-countries.json when the file was retired (13 Dec 2026). */
export function rowsFromFile(): Row[] {
  return (fixture as Array<[string, string, string, boolean]>).map(([placeKey, countryCode, subdivision, isPrimary]) => ({ placeKey, countryCode, subdivision, isPrimary }));
}

async function main() {
  const apply = process.argv.includes('--apply');
  const r = (await db.execute(sql`select i.key, i.label, p.country_code from place_identity i join places p on p.id = i.place_id where p.is_primary_destination`)) as unknown as { rows?: Array<{ key: string; label: string; country_code: string | null }> };
  const live = r.rows ?? (r as unknown as Array<{ key: string; label: string; country_code: string | null }>);
  const rows = rowsFromFile();
  const prim = new Map(rows.filter((x) => x.isPrimary).map((x) => [x.placeKey, x]));
  let missing = 0, differ = 0;
  for (const p of live) {
    const f = prim.get(p.key);
    if (!f) { missing++; console.log(`NOT IN FILE: ${p.label} (database says ${p.country_code})`); continue; }
    if (p.country_code && p.country_code !== f.countryCode) { differ++; console.log(`DIFFERS: ${p.label}: file ${f.countryCode}, database ${p.country_code}`); }
  }
  console.log(`${live.length} destinations, ${rows.length} country rows (${EXTRA.length} extra), ${missing} not in the file, ${differ} differ.`);
  if (!apply) return;
  if (missing) throw new Error('Every destination needs a row; fix the file first.');
  await db.transaction(async (tx) => {
    await tx.execute(sql`delete from place_countries`);
    for (const x of rows) await tx.execute(sql`insert into place_countries (place_key, country_code, subdivision, is_primary) values (${x.placeKey}, ${x.countryCode}, ${x.subdivision}, ${x.isPrimary})`);
  });
  console.log('Saved.');
}

if (process.argv[1]?.endsWith('seed-place-countries.ts')) main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
