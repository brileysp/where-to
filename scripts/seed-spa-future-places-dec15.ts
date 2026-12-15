// 15 Dec 2026: Spa & Wellness had no future places list (standard P08). The owner said "do 1-3", which included adding this list.
// Drafts from general knowledge until source-checked (P08). Other lists checked first (P07): only Bath is on another list (Architecture).
// Usage: npx tsx --env-file=.env.local scripts/seed-spa-future-places-dec15.ts [--apply]
const D = ' (Draft, not yet source-checked.)';
const ITEMS = [
  { name: 'Bath', region: 'England', nearestExisting: 'Cotswolds', settingTags: ['city'], grain: 0, grainNote: 'One city, one trip.', sortOrder: 1,
    why: "Britain's only natural hot springs, used since Roman times: the Roman Baths to see, and the modern Thermae Bath Spa with a rooftop thermal pool to bathe in. Also on: Architecture." + D },
  { name: 'Karlovy Vary', region: 'Czech Republic', nearestExisting: 'Prague', settingTags: ['town-countryside'], grain: 0, grainNote: 'One spa town; about two hours from Prague, so too far to count inside it.', sortOrder: 2,
    why: 'The best-known of the Bohemian spa towns: hot mineral springs drunk from colonnades, and spa hotels running multi-day medical cure stays.' + D },
  { name: 'Hakone', region: 'Japan', nearestExisting: 'Tokyo & Kyoto', settingTags: ['mountains', 'town-countryside'], grain: 0, grainNote: 'A hot-spring resort area in the mountains; outside the Tokyo & Kyoto anchors.', sortOrder: 3,
    why: 'The classic onsen getaway from Tokyo: ryokan inns with their own hot-spring baths, many with views of Mount Fuji.' + D },
  { name: 'Pamukkale', region: 'Turkey', nearestExisting: 'Istanbul', settingTags: ['town-countryside'], grain: -1, grainNote: 'One site with spa hotels nearby; slightly specific.', sortOrder: 4,
    why: 'White travertine terraces of warm mineral water, the ancient thermal pool at Hierapolis, and thermal spa hotels in nearby Karahayıt.' + D },
  { name: 'Dead Sea', region: 'Jordan and Israel', nearestExisting: 'Petra & Wadi Rum', settingTags: ['desert', 'beach-coast'], grain: 0, grainNote: 'One shore with spa resorts on both sides.', sortOrder: 5,
    why: 'Floating in very salty water, mineral mud treatments, and a strip of large spa resorts on the Jordanian and Israeli shores.' + D },
  { name: 'Ojai', region: 'California, United States', nearestExisting: 'Monterey & Big Sur', settingTags: ['town-countryside', 'mountains'], grain: -1, grainNote: 'A small valley town; slightly specific.', sortOrder: 6,
    why: 'A small valley town known for a destination spa resort, holistic healers and a long-standing spiritual community.' + D },
  { name: 'Santa Fe', region: 'New Mexico, United States', nearestExisting: 'Sedona', settingTags: ['city', 'desert'], grain: 0, grainNote: 'One city, one trip.', sortOrder: 7,
    why: 'Japanese-style hot tubs and spa in the hills above town, hot springs at Ojo Caliente about an hour away, and a large community of healers and holistic practitioners.' + D },
];
(async () => {
  const apply = process.argv.includes('--apply');
  const { db } = await import('../src/lib/db/client');
  const { interestPlaceIdeas } = await import('../src/lib/db/schema');
  const { withAdminAudit } = await import('../src/lib/admin/write');
  const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  const all = (await db.select().from(interestPlaceIdeas)) as any[];
  for (const it of ITEMS) {
    if (all.some((i) => i.interestKey === 'spaWellness' && i.name === it.name)) { console.log(it.name, 'already there'); continue; }
    console.log(`${apply ? 'adding' : 'would add'} ${it.name}`);
    if (!apply) continue;
    const values = { interestKey: 'spaWellness', ...it, stage: 'idea' as const };
    await withAdminAudit({ actor: CLAUDE_ACTOR, skipPlaceCache: true, entityType: 'interest_place_idea', entityId: 'spaWellness:new', action: 'create', before: null, after: values, write: (tx: any) => tx.insert(interestPlaceIdeas).values(values).returning() });
  }
  process.exit(0);
})();
