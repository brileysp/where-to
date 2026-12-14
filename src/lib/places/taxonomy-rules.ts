/**
 * Place taxonomy: the levels (destination, zone, location, attraction) and the rules for how places are structured.
 * Shown on /admin/destinations/taxonomy. Edit here; the page reads this file.
 *
 * status:
 *   decided   — agreed; new work follows it
 *   direction — agreed shape, not built or not fully specified
 *   open      — still being decided
 */

export type TaxonomyStatus = 'decided' | 'direction' | 'open';

export type TaxonomyRule = {
  id: string;
  title: string;
  status: TaxonomyStatus;
  /** Date the rule was last decided or changed (YYYY-MM-DD). */
  date: string;
  rule: string;
  why?: string;
  examples?: string[];
};

/**
 * The levels a place can show at in the app, top to bottom.
 * "Place" is the generic back-end word for any row; these are what a place is shown as.
 */
export type TaxonomyLevel = {
  name: string;
  replaces?: string;
  scored: string;
  definition: string;
  rules: string[];
  examples: string[];
};

export const TAXONOMY_LEVELS: TaxonomyLevel[] = [
  {
    name: 'Destination',
    replaces: 'results list',
    scored: 'Yes',
    definition: 'The top level. The only thing travelers see in the results list after they enter where, what, time and interests.',
    rules: [
      'Can be a city, region, country or island (T03).',
      'A destination is a choice of grain, not a kind of land: Yosemite is a destination, Joshua Tree is not.',
      'One location can sit under several destinations (multi-homing).',
    ],
    examples: ['Vietnam', 'New York City', 'Yosemite', 'Northern Tanzania', 'Mallorca'],
  },
  {
    name: 'Zone',
    replaces: 'drawer',
    scored: 'No',
    definition: 'A part of a destination that groups its locations. Covers both regions (Northern Vietnam) and neighborhoods or groups of them (Lower Manhattan).',
    rules: [
      'The test: if most people spend more than a day there, it is a zone, not a location.',
      'A place is a zone through its link to a destination, not through a flag on the place (T18, answer pm-level). It is never scored itself; its locations carry the scores.',
      'A zone belongs to exactly one destination (T21, answer pm-zone). A location can sit in more than one zone.',
      'Big parks below destination level are zones: Joshua Tree, Kruger.',
      'A destination does not need zones. With none, its locations show directly.',
    ],
    examples: [
      'Vietnam: Northern, Central and Southern Vietnam',
      'Yosemite: Yosemite Valley, Tuolumne Meadows, Wawona',
      'New York City: Lower Manhattan, Midtown, Brooklyn',
      'Northern Tanzania: Serengeti, Ngorongoro, Tarangire',
      'Kruger & Sabi Sands: North, Central and South Kruger',
      'Palm Springs & Joshua Tree: Coachella Valley; Joshua Tree split into two or three zones (the Cottonwood area by the south entrance; the main park road from the north entrance; possibly a third for an oasis reached from its own entrance — not settled)',
    ],
  },
  {
    name: 'Location',
    replaces: 'sub-place, card',
    scored: 'Yes',
    definition: 'The main unit travelers compare and pick inside a destination. It gets content and interest scores.',
    rules: [
      'Usually a town, neighborhood, valley, island or smaller park: somewhere you could spend about a day or base yourself.',
      'Carries a role for each destination it is linked to: draw, base or both (T09). Its level sits on that link too, so it can be a location in one destination and a zone in another (answer pm-level).',
      'Stays light: name, coordinates, blurb, two to four interest scores (T12).',
      '"Card" is not used for this level because it is a UX design term.',
    ],
    examples: [
      'Vietnam: Hanoi, Sapa, Ha Giang Loop, Hoi An, Hue',
      'New York City: West Village, SoHo, Williamsburg, DUMBO, Central Park',
      'Palm Springs & Joshua Tree: Palm Springs, Pioneertown, Twentynine Palms',
      'Mallorca: Palma, Deià, Sóller, Cap de Formentor',
    ],
  },
  {
    name: 'Attraction',
    replaces: 'sight, detail only',
    scored: 'No',
    definition: 'The smallest unit: a specific sight, viewpoint, trailhead, rest camp, hotel or restaurant inside a location or zone. Name is provisional.',
    rules: [
      'Most people spend less than a day there.',
      'Never scored. It adds detail to the location or zone it sits in.',
      'A place to sleep can still be an attraction (a Kruger rest camp, a lodge).',
    ],
    examples: [
      'Joshua Tree: Hidden Valley, Keys View, Cholla Cactus Garden',
      'Kruger: Skukuza, Satara and Punda Maria rest camps',
      'Hoi An: Japanese Covered Bridge',
      'New York City: The Met, the High Line, Brooklyn Bridge',
    ],
  },
];

/** Terms that are easy to mistake for levels but describe something else. */
export const NOT_LEVELS: Array<{ term: string; meaning: string }> = [
  { term: 'Place', meaning: 'The back-end word for any row, at any level. Travelers never see it.' },
  { term: 'Place type', meaning: 'What a place physically is: city, park, lake, peak. It never decides the level.' },
  { term: 'Role', meaning: 'Draw, base or both. It sits on the link between a location and a destination, so one location can be a draw for one destination and a base for another.' },
  { term: 'Link', meaning: 'A row that ties two places together (destination contains location, zone has member). Zooming in and out means following links.' },
];

export const TAXONOMY_RULES: TaxonomyRule[] = [
  {
    id: 'T01',
    title: 'Travelers see destinations only',
    status: 'decided',
    date: '2026-11-29',
    rule: 'The results grid shows destinations only (200 now, later 500 and 1,000). Zones, locations and attractions appear only inside a destination, on its Explore tab.',
    why: 'Keeps the matching screen simple. Everything below a destination works behind the scenes or on the destination page.',
  },
  {
    id: 'T02',
    title: 'Places are flat rows; nesting is links',
    status: 'decided',
    date: '2026-11-29',
    rule: 'Every place, at any size, is one row with a permanent key. "Sits inside" is a link to another place, not a column per level. A destination is a bundle of places, and one place can belong to several destinations.',
    why: 'Overlaps are normal (Lago di Braies for Venice and the Dolomites; Tuolumne Meadows for Yosemite and an Eastern Sierra trip). Links handle them without copying rows.',
    examples: ['Tuolumne Meadows → Yosemite and Eastern Sierra', 'Chobe → Okavango Delta and Victoria Falls'],
  },
  {
    id: 'T03',
    title: 'Four destination types',
    status: 'decided',
    date: '2026-11-29',
    rule: 'A destination-level place is one of: city or town, region, country, island or island group. "Area", "travel region", "natural region", "admin region" and "protected area" are not types.',
    why: 'Earlier lists mixed what a place is with how protected it is and how it was grouped, which made labels like "area" vs "region" meaningless.',
    examples: ['Rome: city', 'Tuscany, Rioja, the Serengeti, the Amalfi Coast: region', 'Uganda: country', 'Mallorca, the Galápagos: island'],
  },
  {
    id: 'T04',
    title: 'Bundle is not a type',
    status: 'decided',
    date: '2026-11-29',
    rule: 'Every destination is a bundle of places, so "bundle" describes destinations, not places. A destination such as Maasai Mara & Amboseli has no single place row of its own; its members carry the types.',
    examples: ['Kruger & Sabi Sands', 'Tokyo & Kyoto', 'Victoria Falls & Hwange'],
  },
  {
    id: 'T05',
    title: 'Protected is a flag, not a type',
    status: 'decided',
    date: '2026-11-29',
    rule: 'Protection sits on top of what a place is: none, national park, reserve or UNESCO.',
    examples: ['Galápagos: island group, protected', 'Serengeti: region, national park', 'Dolomites: region, partly UNESCO'],
  },
  {
    id: 'T06',
    title: 'Traveler sense beats official boundaries',
    status: 'decided',
    date: '2026-11-29',
    rule: 'A place covers what visitors mean by its name, not a legal line. There is no boundary flag.',
    examples: ['Connemara as travelers mean it, not a county line', 'Cape Town including the Cape Peninsula'],
  },
  {
    id: 'T07',
    title: 'Official levels: country, and state or province in three countries',
    status: 'decided',
    date: '2026-11-29',
    rule: 'Every place records its country. State, province or territory is tracked only in the US, Canada and Australia, where people use it as the main way to describe a place. Everywhere else, use the known traveler region, which may or may not match a state, county, province or territory.',
    why: 'Country drives visas, currency, advisories and filters. In those three large countries, people browse by state ("trips in California"); elsewhere they browse Andalucía, not the province of Granada.',
  },
  {
    id: 'T08',
    title: 'No counties',
    status: 'decided',
    date: '2026-11-29',
    rule: 'Counties are not tracked as places. Where travelers use a county name as the place, it becomes a region because of the name, not because it is a county. Other county names are search aliases only. Anything organized by county is looked up from coordinates when needed.',
    examples: ['Kerry, Donegal, Sonoma, Cornwall: regions', '"County Kerry" finds the Ring of Kerry and Killarney'],
  },
  {
    id: 'T09',
    title: 'Roles: draw, base, sight',
    status: 'decided',
    date: '2026-11-29',
    rule: 'Each location in a destination has a role: a draw is a reason to go, a base is where you sleep, and one location can be both. The role sits on the link, not the place, and so does the level (zone, location or attraction), so one place can sit at a different level in each destination it belongs to (changed 13 Dec 2026, answer pm-level). What used to be the sight role is now the attraction level.',
    examples: ['Pioneertown: draw; Twentynine Palms: base; Skull Rock: attraction', 'Palm Springs: draw and base'],
  },
  {
    id: 'T10',
    title: 'When to merge nearby places',
    status: 'decided',
    date: '2026-11-29',
    rule: 'Distance alone never decides. Test in order: (1) different roles → keep both and link them; (2) nobody sleeps there and it takes under half a day → it is a sight inside its parent; (3) different interests, different peak months, a border, or more than about 90 minutes apart → keep both; (4) otherwise merge, using the name travelers use and keeping the other as an alias.',
    examples: [
      'Puerto Viejo + Cahuita NP: keep, linked (base and draw)',
      'Quepos + Manuel Antonio NP: merge into Manuel Antonio; Quepos is an alias',
      'Sesriem + Sossusvlei + Deadvlei: merge into Sossusvlei',
      'Ndutu + Seronera + Kogatende: keep (different seasons)',
      'Victoria Falls + Livingstone: keep (border)',
      'Killarney town + Killarney NP: merge (the park starts at the town\'s edge)',
    ],
  },
  {
    id: 'T11',
    title: 'Each interest score has one owner',
    status: 'decided',
    date: '2026-12-13',
    rule: 'Among the locations of a destination, an interest score goes to the most specific place that exists; nothing is counted twice. This applies to the light location scores only. A destination keeps its own reviewed month-by-month scores and texts, which are the judgement of the whole trip and are never worked out from its locations (changed 13 Dec 2026, answer pm-scores).',
    examples: ['If Indian Canyons is its own place it gets the hiking score and Palm Springs does not; if not, Palm Springs gets it'],
  },
  {
    id: 'T12',
    title: 'Locations stay light',
    status: 'decided',
    date: '2026-11-29',
    rule: 'A location stores: name, coordinates, role, a one-line blurb, and two to four interest scores for what it is actually good for. A blank score means "not a reason to go here", not zero. Peak months are added only where they differ from the destination. No month-by-month curves or per-interest blurbs.',
    why: 'Keeps data volume near one existing interest × month grid even at 1,000 destinations.',
    examples: ['Serengeti: wildlife 10', 'Ndutu: wildlife 9, peak January–March'],
  },
  {
    id: 'T13',
    title: 'Long routes are not locations',
    status: 'decided',
    date: '2026-11-29',
    rule: 'A long route that strings many places together is not a location. It can become a destination or an itinerary of its own. A short route inside one destination can still be a location with the draw role.',
    examples: ['Wild Atlantic Way: not a location in Ireland', 'GR 221 in Mallorca, Chapman\'s Peak Drive in Cape Town: draws'],
  },
  {
    id: 'T14',
    title: 'Grain follows American travelers for now',
    status: 'decided',
    date: '2026-11-29',
    rule: 'Destination boundaries are drawn for US-based travelers first. Origin-based grain (Stellenbosch as its own trip for someone in Cape Town) is left for later.',
  },
  {
    id: 'T18',
    title: 'Zones group locations (replaces drawers)',
    status: 'decided',
    date: '2026-12-13',
    rule: 'A zone is a part of a destination that groups its locations. It is a place row like any other, made a zone by its link to the destination (changed 13 Dec 2026, answer pm-level), so it can be promoted or reshaped later without restructuring. A zone is never scored; its locations carry the scores. A location can sit in more than one zone. No minimum number of members has been agreed.',
    why: 'Names like Tramuntana, Wawona or Lower Manhattan are real to travelers but hold several places worth choosing. A score on the zone would force one number onto all of them (see T11). "Zone" replaced "drawer" because it fits both regions and city neighborhoods.',
    examples: [
      'Mallorca: Tramuntana zone holds Sóller, Deià, Valldemossa',
      'Yosemite: Yosemite Valley, Tuolumne Meadows, Wawona',
      'New York City: Lower Manhattan, Midtown, Brooklyn',
    ],
  },
  {
    id: 'T19',
    title: 'The one-day test: zone, location or attraction',
    status: 'decided',
    date: '2026-12-13',
    rule: 'If most people spend more than a day there, it is a zone. If it is somewhere you would spend about a day or base yourself, it is a location. If most people spend less than that, it is an attraction. Size of the area does not decide on its own; time spent does. A town people base themselves in is a location however many days they stay; a city big enough to have neighborhoods of its own is a zone, with its neighborhoods as locations (added 13 Dec 2026, answer s1-town-rule).',
    examples: [
      'Luang Prabang, Banff, Palm Springs: locations (draw and base), even for a stay of several days',
      'Tokyo and Kyoto in Tokyo & Kyoto: zones, with their neighborhoods as locations',
      'Joshua Tree NP: zone (two or three of them), not a location',
      'Kruger: North, Central and South Kruger zones; rest camps are attractions',
      'Pioneertown: location',
      'Hidden Valley, Keys View, Cholla Cactus Garden: attractions',
    ],
  },
  {
    id: 'T20',
    title: 'National parks sit at different levels',
    status: 'decided',
    date: '2026-11-29',
    rule: 'Being a national park does not set the level. A park can be a destination, a zone or a location, by T19 and by whether travelers plan a whole trip around it.',
    examples: ['Destinations: Yosemite, Yellowstone, Everglades', 'Zones: Joshua Tree, Kruger', 'Below destination: Redwood'],
  },
  {
    id: 'T21',
    title: 'A zone belongs to one destination',
    status: 'decided',
    date: '2026-12-13',
    rule: 'A zone belongs to exactly one destination. Locations are what belong to several destinations; a location in a zone is also linked straight to the destination. Can be relaxed later if a real case needs it (answer pm-zone).',
    examples: ['North Kruger is a zone of Kruger & Sabi Sands only; a location inside it can also belong to another destination'],
  },
  {
    id: 'T22',
    title: 'One table for every place',
    status: 'decided',
    date: '2026-12-13',
    rule: 'Destinations, zones, locations and attractions are all rows in one places table with permanent keys. A destination is a place switched on for the results list. Links carry kind, level and role. A place can have several countries. Keys, addresses, hearts and stamps do not move (answer pm-plan).',
  },
  {
    id: 'T15',
    title: 'Boundaries move with demand',
    status: 'direction',
    date: '2026-11-29',
    rule: 'Revisit where a destination ends, or whether to split it, when travel trends, flight numbers or new routes change how people get there.',
    examples: ['A new direct route to a location\'s airport is a cue to consider splitting it out'],
  },
  {
    id: 'T16',
    title: 'Drill down when a filter narrows the grid',
    status: 'direction',
    date: '2026-11-29',
    rule: 'When a traveler narrows to a small area (for example "only Spain"), the grid can show the next level down so the results are not thin.',
  },
  {
    id: 'T17',
    title: 'Compare similar places',
    status: 'direction',
    date: '2026-11-29',
    rule: 'Similar destinations come from their interest-score profiles, weighted by the traveler\'s interests. Geography and trip length decide which are eligible. Hand-picked alternative_to pairs override the maths for classic either-or choices.',
    examples: ['French Alps vs Italian Alps', 'Northern Tanzania vs Kenya vs Zambia'],
  },
  {
    id: 'O1',
    title: 'Place type list',
    status: 'open',
    date: '2026-11-29',
    rule: 'The sheet uses about 30 working place types (town, park, peak, lake, neighborhood, wine area…). They need tightening, in the same spirit as T03 and T05.',
  },
  {
    id: 'O2',
    title: 'When a location or zone becomes its own destination',
    status: 'open',
    date: '2026-11-29',
    rule: 'Proposed test: a place can stand alone once Americans can fly close to it without going through the parent\'s main airport. Not yet agreed.',
  },
  {
    id: 'O3',
    title: 'Splitting broad destinations',
    status: 'open',
    date: '2026-11-29',
    rule: 'Proposed: keep a broad destination and add overlapping regional ones, rather than replacing it (Vietnam plus north, central and south).',
  },
  {
    id: 'O4',
    title: 'Seasonal locations',
    status: 'open',
    date: '2026-11-29',
    rule: 'Which zone or location is best depends on the month (Ndutu for calving, Kogatende for river crossings). Parked as too deep for now.',
  },
  {
    id: 'O5',
    title: 'Tourism infrastructure level',
    status: 'open',
    date: '2026-11-29',
    rule: 'An attribute for how established a place is (established, developing, adventurous), separate from audienceTier. Possible measures: door-to-door access time from a major US airport, range of lodging, review counts.',
  },
  {
    id: 'O6',
    title: 'Recognized-name flag on bundles',
    status: 'open',
    date: '2026-11-29',
    rule: 'Optional yes/no on a destination: is its name one travelers already use (Northern Tanzania, the Dolomites) or a pairing the app made (Tokyo & Kyoto)?',
  },
  {
    id: 'O7',
    title: 'How a destination gets its interest scores',
    status: 'decided',
    date: '2026-12-13',
    rule: 'Closed: a destination keeps its own reviewed scores and texts; they are not the highest score among its locations. Locations get a separate light score layer for choosing inside a destination (answer pm-scores).',
  },
  {
    id: 'O8',
    title: 'Minimum size for a zone',
    status: 'open',
    date: '2026-11-29',
    rule: 'The earlier three-member minimum was a working convention, not a decision. Open: whether a zone can hold one or two locations (Petra and Wadi Rum as separate zones), and whether cities get a Day trips zone.',
  },
];
