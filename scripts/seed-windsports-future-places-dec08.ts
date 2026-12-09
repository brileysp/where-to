// 8 Dec 2026: the owner kept La Ventana out of Los Cabos (boundary audit, answer aud-cabos) and asked: "add la paz and la ventana to the
// windsports page future places list". Wind Sports had no future places list yet (standard P08); this is its first entry. Draft until
// source-checked against an official or weather source (the wind figures below are from kite-school and travel pages).
// Usage: npx tsx --env-file=.env.local scripts/seed-windsports-future-places-dec08.ts [--apply]
const ITEMS = [
  { name: 'La Paz & La Ventana', region: 'Baja California Sur, Mexico', nearestExisting: 'Los Cabos', placeType: 'North America', settingTags: ['beach-coast', 'town-countryside'],
    grain: 1, grainNote: 'La Ventana is the kite base, about an hour from La Paz; one winter trip.', sortOrder: 1,
    why: "La Ventana, on the Sea of Cortez south-east of La Paz, is one of North America's main winter kite and windsurf spots: the northerly El Norte wind, helped by a sea breeze funnelled between the mountains, blows most days from about November to March, with warm, mostly flat water. Kiters stay in La Ventana and El Sargento, not in Cabo; La Paz is the airport and the city. Best: Nov-Mar. (Draft, not yet source-checked: wind figures from kite-school and travel pages such as https://www.ikointl.com/destinations/kitesurfing-mexico and https://www.golapaz.com/things-to-do/water-activities/kiteboarding-windsurfing/.)" },
];
(async () => {
  const apply = process.argv.includes('--apply');
  const { db } = await import('../src/lib/db/client');
  const { interestPlaceIdeas } = await import('../src/lib/db/schema');
  const { withAdminAudit } = await import('../src/lib/admin/write');
  const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  const all = (await db.select().from(interestPlaceIdeas)) as any[];
  for (const it of ITEMS) {
    if (all.some((i) => i.interestKey === 'windSports' && i.name === it.name)) { console.log(it.name, 'already there'); continue; }
    console.log(`${apply ? 'adding' : 'would add'} ${it.name}`);
    if (!apply) continue;
    const values = { interestKey: 'windSports', ...it, stage: 'idea' as const };
    await withAdminAudit({ actor: CLAUDE_ACTOR, skipPlaceCache: true, entityType: 'interest_place_idea', entityId: 'windSports:new', action: 'create', before: null, after: values, write: (tx: any) => tx.insert(interestPlaceIdeas).values(values).returning() });
  }
  process.exit(0);
})();
