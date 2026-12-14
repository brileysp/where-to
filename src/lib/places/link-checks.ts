// 13 Dec 2026, place model stage 1 (answer pm-plan): the checks the place model must pass after any place or link change. Run with scripts/check-place-links.ts.
// The database triggers (migration 0066) stop most bad links as they are written; these catch what a single row cannot see.
import { sql } from 'drizzle-orm';
import { db } from '@/lib/db/client';

export type LinkProblem = { check: string; place: string; detail: string };

type Ex = Pick<typeof db, 'execute'>;
const rowsOf = <T,>(r: unknown): T[] => ((r as { rows?: T[] }).rows ?? (r as T[]));

export async function placeLinkProblems(ex: Ex = db): Promise<LinkProblem[]> {
  const out: LinkProblem[] = [];
  // 1. Every place that sits inside something reaches a destination by following the links upward.
  const orphan = rowsOf<{ label: string }>(await ex.execute(sql`
    with recursive up(start, k) as (
      select distinct to_key, to_key from place_links where kind in ('contains', 'zone_member', 'attraction_of')
      union
      select u.start, l.from_key from place_links l join up u on l.to_key = u.k where l.kind in ('contains', 'zone_member', 'attraction_of')
    )
    select i.label from place_identity i where i.key in (select start from up)
      and not exists (select 1 from up u join place_identity j on j.key = u.k join places p on p.id = j.place_id where u.start = i.key and p.is_primary_destination)
    order by 1`));
  for (const r of orphan) out.push({ check: 'reaches a destination', place: r.label, detail: 'sits inside places, but none of them leads up to a destination in the results list' });
  // 2. Nothing that sits inside a place is in the results list (the triggers stop it; this catches rows written before them).
  const ranked = rowsOf<{ label: string }>(await ex.execute(sql`
    select distinct i.label from place_links l join place_identity i on i.key = l.to_key join places p on p.id = i.place_id
    where l.kind in ('contains', 'zone_member', 'attraction_of') and p.is_primary_destination order by 1`));
  for (const r of ranked) out.push({ check: 'members stay out of the results list', place: r.label, detail: 'sits inside another place but is switched on for the results list (rule T01)' });
  // 3. A location in a zone is also linked straight to the zone's destination (rule T21).
  const zoneOnly = rowsOf<{ label: string; zone: string }>(await ex.execute(sql`
    select m.label, z.label as zone from place_links zm
      join place_links zd on zd.to_key = zm.from_key and zd.kind = 'contains' and zd.level = 'zone'
      join place_identity m on m.key = zm.to_key join place_identity z on z.key = zm.from_key
    where zm.kind = 'zone_member' and not exists (select 1 from place_links d where d.kind = 'contains' and d.from_key = zd.from_key and d.to_key = zm.to_key)
    order by 1`));
  for (const r of zoneOnly) out.push({ check: 'zone members are in the destination', place: r.label, detail: `is in the zone ${r.zone} but not linked to that zone's destination` });
  // 4. Every destination has exactly one primary country (rule T07).
  const noCountry = rowsOf<{ label: string; n: number }>(await ex.execute(sql`
    select i.label, (select count(*)::int from place_countries c where c.place_key = i.key and c.is_primary) as n
    from place_identity i join places p on p.id = i.place_id where p.is_primary_destination
      and (select count(*) from place_countries c where c.place_key = i.key and c.is_primary) <> 1 order by 1`));
  for (const r of noCountry) out.push({ check: 'one primary country', place: r.label, detail: `has ${r.n} primary country rows` });
  return out;
}
