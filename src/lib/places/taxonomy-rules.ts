/**
 * Place taxonomy: the decisions and rules for how places are structured.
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

export const TAXONOMY_RULES: TaxonomyRule[] = [
  {
    id: 'T01',
    title: 'Travelers see destinations only',
    status: 'decided',
    date: '2026-11-29',
    rule: 'The results grid shows destinations only (200 now, later 500 and 1,000). Sub-places appear only inside a destination, on its Explore tab.',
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
    rule: 'Each place in a destination has a role. A draw is a reason to go, a base is where you sleep, a sight is something you do while there. One place can be both draw and base. Explore shows draws and bases; sights are lines inside their parent\'s card.',
    examples: ['Joshua Tree NP: draw; Twentynine Palms: base; Skull Rock: sight', 'Palm Springs: draw and base'],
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
    date: '2026-11-29',
    rule: 'An interest score goes to the most specific place that exists in the destination; the parent keeps only what is left. Nothing is counted twice.',
    examples: ['If Indian Canyons is its own place it gets the hiking score and Palm Springs does not; if not, Palm Springs gets it'],
  },
  {
    id: 'T12',
    title: 'Sub-places stay light',
    status: 'decided',
    date: '2026-11-29',
    rule: 'A sub-place stores: name, coordinates, role, a one-line blurb, and two to four interest scores for what it is actually good for. A blank score means "not a reason to go here", not zero. Peak months are added only where they differ from the destination. No month-by-month curves or per-interest blurbs.',
    why: 'Keeps data volume near one existing interest × month grid even at 1,000 destinations.',
    examples: ['Serengeti: wildlife 10', 'Ndutu: wildlife 9, peak January–March'],
  },
  {
    id: 'T13',
    title: 'Long routes are not sub-places',
    status: 'decided',
    date: '2026-11-29',
    rule: 'A long route that strings many places together is not a sub-place. It can become a destination or an itinerary of its own. A short route inside one destination can still be a draw.',
    examples: ['Wild Atlantic Way: not a sub-place of Ireland', 'GR 221 in Mallorca, Chapman\'s Peak Drive in Cape Town: draws'],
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
    title: 'Drawers group sub-places; they are not places',
    status: 'decided',
    date: '2026-11-29',
    rule: 'A drawer is a label that groups sub-places inside a destination, such as Tramuntana in Mallorca or Napa Valley in Napa & Sonoma. It has no key, role, coordinates or scores, and cannot be picked as a destination. Each sub-place sits in at most one drawer, the one travelers most associate it with. Use a drawer when the name only groups places that are each worth choosing; if travelers would pick the group itself as their trip, it is a place. Scores live on places only. A strength shared across a drawer (hiking in Tramuntana) is scored on each member that really delivers it.',
    why: 'Names like Tramuntana or the Great Escarpment are real to travelers but contain several separate places worth choosing. A place row would force one score onto all of them. A drawer keeps the name and the grouping without a second hierarchy or double counting (see T11).',
    examples: [
      'Mallorca: Tramuntana drawer holds Sóller, Deià, Valldemossa and the other mountain places',
      'Napa & Sonoma: Napa Valley drawer holds the valley towns',
      'Kruger: a Kruger drawer for its regions; a Great Escarpment drawer for Blyde River Canyon and Graskop',
    ],
  },
  {
    id: 'T15',
    title: 'Boundaries move with demand',
    status: 'direction',
    date: '2026-11-29',
    rule: 'Revisit where a destination ends, or whether to split it, when travel trends, flight numbers or new routes change how people get there.',
    examples: ['A new direct route to a sub-place\'s airport is a cue to consider splitting it out'],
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
    title: 'Sub-place type list',
    status: 'open',
    date: '2026-11-29',
    rule: 'The sub-places sheet uses about 30 working types (town, park, peak, lake, neighborhood, wine area…). They need tightening, in the same spirit as T03 and T05.',
  },
  {
    id: 'O2',
    title: 'When a sub-place becomes its own destination',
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
    title: 'Seasonal sub-places',
    status: 'open',
    date: '2026-11-29',
    rule: 'Which part of a destination is best depends on the month (Ndutu for calving, Kogatende for river crossings). Parked as too deep for now.',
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
    status: 'open',
    date: '2026-11-29',
    rule: 'Travelers see only destinations, but scores live on places (T11, T18). Proposed: each interest on a destination is the highest score among its places. Not yet agreed or built.',
  },
  {
    id: 'O8',
    title: 'Minimum size for a drawer',
    status: 'open',
    date: '2026-11-29',
    rule: 'Proposed: a drawer needs at least three members; with fewer it is clutter. Not yet agreed.',
  },
];
