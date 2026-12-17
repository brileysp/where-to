// D08 (owner, 17 Dec 2026): "uganda's place identifier should not be uganda, maybe east africa?" The line under a place's name says where it
// is; a line that only repeats the name says nothing. Use the wider area its neighbours use (Rwanda: East Africa; Vietnam: Southeast Asia).
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]+/g, ' ').trim();

/** Places whose region line is their own name again. */
export function regionLineProblems(rows: ReadonlyArray<{ name: string; region: string | null }>): string[] {
  return rows.filter((r) => r.region && norm(r.region) === norm(r.name)).map((r) => `${r.name}: the region line repeats the name ("${r.region}")`);
}
