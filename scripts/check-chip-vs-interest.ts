/* eslint-disable @typescript-eslint/no-explicit-any */
// usage: PLACE_ROWS_SNAPSHOT=1 npx tsx --env-file=.env.local scripts/check-chip-vs-interest.ts [--interest=skiingSnowboarding] [--all]
// Owner decision rs-ca-1 (4 Dec 2026, review page PjK66cS45ggsUBMxCdG9q4): a standing check that a place's chip ratings agree with its own interest
// score. A defining chip replaces the interest's level, so a chip far from the interest's best month makes the score jump when someone picks it
// (Bariloche downhill, Northern Thailand birds). Two cases are flagged, each with a gap of 3 or more:
//   - chip high, interest low: any defining chip rated 3+ above the interest's best month (the chip lifts a weak place);
//   - interest high, chips low: the place's best defining chip 3+ below the best month (every kind of the interest is weak, yet it scores high).
// A single kind being low is normal (Palau's snorkeling vs its diving), so the second case looks at the best chip only. Yes-or-no chips and
// places with no rating are skipped. --all lists every hit, not the top 15.
// It reports and exits 0: on 4 Dec 2026 it found about 800 gaps, most of them "chips low" where the interest's strength is a kind that has no chip
// (Athens architecture is ancient, and Architecture has no ancient chip). Read the "chip high" lines first; they are the ones that make scores jump.
const GAP = 3;
// Gaps the owner looked at and accepted: printed as accepted, not counted. Chilean Lake District, Spa (16 Dec 2026, owner: "accept the gap"): its natural
// springs are among the world's best (chip 10) while the rest of its spa scene is modest (score 6.8, which he set).
const ACCEPTED = new Set(['spaWellness|Chilean Lake District|Natural hot springs']);
(async () => {
  const only = process.argv.find((a) => a.startsWith('--interest='))?.split('=')[1];
  const all = process.argv.includes('--all');
  const { getMatchSetups, getMatchFits } = await import('../src/lib/db/queries/match-data');
  const { getActiveInterests } = await import('../src/lib/scoring/active-interests');
  const { getListScoredPlaces } = await import('../src/lib/db/queries/places');
  const active = await getActiveInterests();
  const labelOf = new Map(active.map((i) => [i.key, i.label]));
  const setups = await getMatchSetups();
  const keys = Object.keys(setups).filter((k) => labelOf.has(k) && (!only || k === only));
  const fits = await getMatchFits(keys);
  const placeLabel = new Map((await getListScoredPlaces()).map((d: any) => [d.id, d.name as string]));
  let total = 0, high = 0;
  for (const k of keys) {
    const defs = setups[k].content.chips.filter((c) => c.role === 'defines' && !c.yesNo);
    if (!defs.length) continue;
    const hits: Array<{ gap: number; line: string }> = [];
    for (const [placeId, f] of Object.entries(fits[k])) {
      const peak = f.peak;
      if (peak === null || peak === undefined) continue;
      const rated = defs.map((c) => ({ label: c.label, r: f.chips[c.key] })).filter((x): x is { label: string; r: number } => typeof x.r === 'number');
      if (!rated.length) continue;
      const name = placeLabel.get(placeId) ?? placeId;
      for (const x of rated) if (x.r - peak >= GAP) { if (ACCEPTED.has(`${k}|${name}|${x.label}`)) { console.log(`  accepted by the owner: ${name}: ${x.label} ${x.r}, ${labelOf.get(k)} peaks at ${peak.toFixed(1)}`); continue; } high++; hits.push({ gap: x.r - peak, line: `${name}: ${x.label} ${x.r} but ${labelOf.get(k)} peaks at ${peak.toFixed(1)} (chip high)` }); }
      const best = rated.reduce((a, b) => (b.r > a.r ? b : a));
      if (peak - best.r >= GAP) hits.push({ gap: peak - best.r, line: `${name}: ${labelOf.get(k)} peaks at ${peak.toFixed(1)} but its best kind, ${best.label}, is ${best.r} (chips low)` });
    }
    if (!hits.length) continue;
    total += hits.length;
    hits.sort((a, b) => b.gap - a.gap);
    console.log(`\n${labelOf.get(k)}: ${hits.length} place(s)`);
    for (const h of all ? hits : hits.slice(0, 15)) console.log(`  ${h.line}`);
    if (!all && hits.length > 15) console.log(`  ... ${hits.length - 15} more (--all)`);
  }
  console.log(`\n${total} chip/interest gap(s) of ${GAP} or more across ${keys.length} interests with chips: ${high} chip high, ${total - high} chips low.`);
  process.exit(0);
})();
