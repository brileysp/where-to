/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: PLACE_ROWS_SNAPSHOT=1 npx tsx --env-file=.env.local scripts/check-ski-months.ts
// Standard S12 (owner, 4 Dec 2026: "what about cross country skiing? that doesnt feel like a zero!"): a skiing month is 0 only when no skiing
// of any kind can be done. Flags, from the place's own afternoon highs and its skiing chips:
//   - a 0 in a cold month (afternoon high 40 F or below; this catches the owner's own example, Finnish Lapland's April at 39 F) at a place with a skiing kind rated 5 or more: snow is likely, so some skiing is too;
//   - skiing in a warm month (afternoon high 70 F or above) except where summer glacier skiing is the known reason (SUMMER_GLACIER) or the
//     skiing is on mountains far above the town the highs are for (HIGH_ABOVE_TOWN).
// Afternoon highs are for the place's main town, so a mountain can be colder than its town; read every hit before changing anything.
// Exit code 1 when anything is flagged.
export const SUMMER_GLACIER = new Set(['p0199', 'p0038', 'p0125']); // Zermatt, Chamonix & French Alps (Tignes, Les 2 Alpes), Norwegian Fjords (Stryn)
// Mendoza (Andes resorts in September), Sequoia (high Sierra cross-country in April), Zion & Bryce (Brian Head into April), Glacier (June
// touring in the high country), Big Island (Mauna Kea snow in winter).
export const HIGH_ABOVE_TOWN = new Set(['p0108', 'p0167', 'p0200', 'p0073', 'p0029']);
// Cold but snowless months: Svalbard's September (the snow comes in October).
export const NO_SNOW_YET = new Set(['p0175/8']);
const M = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
(async () => {
  const { getListScoredPlaces } = await import('../src/lib/db/queries/places');
  const { getMatchFits } = await import('../src/lib/db/queries/match-data');
  const { isSliderNA } = await import('../src/lib/scoring/destinations');
  const ds = await getListScoredPlaces();
  const fits = (await getMatchFits(['skiingSnowboarding'])).skiingSnowboarding;
  const hits: string[] = [];
  for (const d of ds as any[]) {
    const m: number[] | undefined = d.monthly.skiingSnowboarding;
    const h: number[] | undefined = d.highsF;
    if (!m || !h || h.length !== 12 || isSliderNA(d, 'skiingSnowboarding')) continue;
    const kinds = Object.values(fits[d.id]?.chips ?? {}).filter((v): v is number => typeof v === 'number');
    const skiable = kinds.some((v) => v >= 5);
    for (let i = 0; i < 12; i++) {
      if (m[i] === 0 && h[i] <= 40 && skiable && !NO_SNOW_YET.has(`${d.id}/${i}`)) hits.push(`${d.name} ${M[i]}: skiing 0 but the afternoon high is ${h[i]} F and a kind of skiing is rated 5+`);
      if (m[i] > 0 && h[i] >= 70 && !SUMMER_GLACIER.has(d.id) && !HIGH_ABOVE_TOWN.has(d.id)) hits.push(`${d.name} ${M[i]}: skiing ${m[i].toFixed(1)} but the afternoon high is ${h[i]} F`);
    }
  }
  console.log(hits.length ? hits.join('\n') : 'No skiing month looks wrong for its weather.');
  process.exit(hits.length ? 1 : 0);
})();
