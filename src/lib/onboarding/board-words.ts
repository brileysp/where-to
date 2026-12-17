/**
 * Words the trial Departures board spells down a column, like a crossword in the tiles (owner, 14 Dec 2026: "occasionally stop at places
 * that make words vertically like scrabble. The vertical words should only appear after the user has picked interests, and all those words
 * should relate to the users interests"). Each pickable interest has its own words, 3 to 6 letters so a word fits down a six-row board.
 * Plain capitals only: the board has no lowercase or accented tiles.
 */
export const BOARD_WORDS: Record<string, readonly string[]> = {
  wildlifeViewing: ['WILD', 'LIONS', 'BEARS', 'TIGER', 'ZEBRA', 'SAFARI'],
  birding: ['BIRDS', 'OWLS', 'HERON', 'EGRET', 'PARROT', 'WINGS'],
  whaleWatching: ['WHALE', 'ORCA', 'FLUKE', 'PODS', 'BREACH'],
  scenicLandscapes: ['VISTA', 'VIEWS', 'CLIFFS', 'FJORD', 'VALLEY'],
  campingBackcountry: ['CAMP', 'TENT', 'EMBERS', 'CANOE', 'WOODS'],
  stargazing: ['STARS', 'COMET', 'ORBIT', 'NEBULA', 'GALAXY'],
  auroraChasing: ['AURORA', 'GLOW', 'ARCTIC', 'POLAR'],
  geologyVolcanoes: ['LAVA', 'ROCKS', 'MAGMA', 'CRATER', 'GEYSER'],
  wildflowerBlooms: ['BLOOM', 'PETAL', 'TULIP', 'MAPLE', 'LEAVES'],
  hiking: ['HIKE', 'TRAIL', 'SUMMIT', 'RIDGE', 'BOOTS'],
  mountaineering: ['PEAKS', 'CLIMB', 'ROPE', 'SUMMIT', 'ALPINE'],
  cyclingRoad: ['BIKE', 'CYCLE', 'PEDAL', 'SPOKE', 'TOUR'],
  skiingSnowboarding: ['SKI', 'SNOW', 'POWDER', 'SLOPE', 'PISTE'],
  surfing: ['SURF', 'WAVES', 'SWELL', 'BARREL', 'BOARD'],
  diving: ['DIVE', 'REEF', 'CORAL', 'SCUBA', 'FINS'],
  windSports: ['WIND', 'KITE', 'GUSTS', 'BREEZE'],
  sailing: ['SAIL', 'BOAT', 'YACHT', 'HELM', 'ANCHOR'],
  kayakingRafting: ['KAYAK', 'RAFT', 'RAPIDS', 'PADDLE'],
  adventureSports: ['BUNGEE', 'LEAP', 'THRILL', 'ZIP'],
  golf: ['GOLF', 'PUTT', 'BIRDIE', 'GREEN', 'TEE'],
  fishing: ['FISH', 'CAST', 'TROUT', 'MARLIN', 'BAIT'],
  historyArchaeology: ['RUINS', 'TOMB', 'RELIC', 'TEMPLE', 'FORUM'],
  museumsArt: ['ART', 'MUSEUM', 'PAINT', 'MUSE', 'CANVAS'],
  architecture: ['DOMES', 'ARCH', 'TOWERS', 'SPIRE', 'FACADE'],
  indigenousCultures: ['CRAFT', 'LOOM', 'FOLK', 'DANCE', 'CUSTOM'],
  religiousSites: ['TEMPLE', 'SHRINE', 'ABBEY', 'MOSQUE', 'CHAPEL'],
  festivals: ['FIESTA', 'PARADE', 'MUSIC', 'DANCE', 'GIGS'],
  streetFood: ['TACOS', 'NOODLE', 'STALLS', 'MARKET', 'SATAY'],
  fineDining: ['CHEF', 'TASTE', 'SAVOR', 'FEAST', 'DINE'],
  wineSpirits: ['WINE', 'VINES', 'BEER', 'RUM', 'GRAPE', 'MALT'],
  coffeeTea: ['COFFEE', 'BREW', 'BEANS', 'CHAI', 'LATTE'],
  beachesSwimming: ['BEACH', 'SWIM', 'SAND', 'SHORE', 'LAGOON'],
  sunbathing: ['SUN', 'TAN', 'SUNNY', 'RAYS', 'LOUNGE'],
  luxuryHotels: ['SUITE', 'LUXE', 'VILLA', 'BUTLER'],
  allInclusive: ['RESORT', 'POOL', 'BUFFET'],
  spaWellness: ['SPA', 'SAUNA', 'RELAX', 'BALM', 'SOAK'],
  yogaRetreats: ['YOGA', 'LOTUS', 'ZEN', 'CALM', 'MANTRA'],
  themeParks: ['RIDES', 'LOOPS', 'THRILL', 'PARKS'],
  nightlife: ['CLUB', 'BAR', 'DANCE', 'NIGHT', 'DISCO', 'NEON'],
  shopping: ['SHOP', 'BAZAAR', 'MALL', 'MARKET', 'BAGS'],
};

/** Every word for the traveler's picked interests, no repeats; empty until they have picked any. */
export function boardWordsFor(interestKeys: readonly string[]): string[] {
  return [...new Set(interestKeys.flatMap((k) => BOARD_WORDS[k] ?? []))];
}
