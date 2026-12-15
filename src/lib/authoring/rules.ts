import { lowestSunAltitudeByMonth } from '../astro/darkness';

/**
 * 9 Nov 2026: the writing rules for Gemini-authored texts, as data, in one place. The cleanup script, the status report and the text scanner all read this list, so a new
 * rule is added here once and reaches every interest. The human-readable version lives in prompts/_shared/authoring-core.md (what Gemini is told) and in each interest's
 * "Writing rules" card on the admin page; keep the three in step.
 *
 * kind 'fix' rules are mechanical: a copy-editing pass can repair them without changing facts. kind 'review' rules are heuristics for structure or content that a person
 * (or Claude, with the owner) judges; the scanner lists candidates and never rewrites them.
 */
export type RuleKind = 'fix' | 'review';
export interface TextRule {
  id: string;
  label: string;
  kind: RuleKind;
  /** Where it applies: every interest, only the drinks interests (Wine, Beer & Spirits), only Stargazing ('sky'), or only the light interests that are implied rather than named (Sunbathing, Scenic Landscapes: 'casual'), or only Sunbathing ('sun'). */
  scope: 'all' | 'drinks' | 'sky' | 'casual' | 'sun';
  /** JavaScript pattern source, case-insensitive. */
  source: string;
  /** The instruction sent to the copy-editing model when the pattern is found. */
  ask?: string;
}

export const TEXT_RULES: TextRule[] = [
  { id: 'filler', label: 'year-round filler', kind: 'fix', scope: 'all', source: 'year[- ]round|all year|throughout the year|every season|all seasons|regardless of|\\bconsistent(ly)?\\b|the same in every|any (time|season) of the year|open all', ask: 'Remove any statement that something is open, running or available all year or in every season, or that the experience is the same in every season. Keep only what is closed, seasonal or reduced. If a whole sentence only said that, delete it.' },
  { id: 'offers', label: '"offer" for what a place has', kind: 'review', scope: 'all', source: '\\boffer(s|ing)?\\b', ask: 'An occasional "offer" is fine, depending on the interest, but do not lean on it to say what a place, town, region, market, restaurant or season has. Vary the verbs: specializes in, is known for, has, serves, shows, hosts, features.' },
  { id: 'promo', label: 'promotional words', kind: 'fix', scope: 'all', source: 'boasts?|world[- ]class|unparalleled|stunning|incredible|spectacular|breathtaking|paradise(?! island)|unforgettable|legendary|teeming|thriving|must-see|hidden gem|bucket[- ]list', ask: 'Remove promotional words such as boasts, world-class, unparalleled, stunning, incredible, spectacular, breathtaking, paradise, unforgettable, legendary, teeming, thriving, must-see, hidden gem and bucket-list; say plainly what is there.' },
  { id: 'contrast', label: 'contrast framings', kind: 'fix', scope: 'all', source: 'evolved (far )?beyond|more than just|not just|goes beyond|beyond just', ask: 'Remove contrast framings such as "evolved far beyond", "more than just", "not just", "goes beyond". Say plainly what is there.' },
  { id: 'units', label: 'non-US units or spelling', kind: 'fix', scope: 'all', source: '\\b\\d+\\s?(km|kilomet\\w+|meters?|°C|celsius)\\b|colour|(?<!financial )centre|neighbour|favour', ask: 'Use US units and American spelling only (miles, feet, degrees Fahrenheit; color, center, neighbor).' },
  { id: 'thisInterest', label: '"this interest" in the text', kind: 'fix', scope: 'all', source: 'for this interest|this interest', ask: 'Never write "for this interest" or "this interest". Name the thing itself.' },
  { id: 'marketing', label: 'marketing claims about why something is good', kind: 'review', scope: 'all', source: 'driven by (local )?\\w+ water|the perfect (pairing|match|spot)|like nowhere else|second to none', ask: 'State what is there instead of why it is good.' },
  // Stargazing only (9 Nov 2026): the moon is the same everywhere and changes yearly, so it is not a fact about a place; measured figures and jargon stay out of the text.
  { id: 'moon', label: 'the moon (not a fact about a place)', kind: 'fix', scope: 'sky', source: '\\bmoon(light|lit|s)?\\b|\\blunar\\b', ask: 'Remove every mention of the moon, moon phases and moonlight.' },
  { id: 'bortle', label: 'Bortle jargon', kind: 'fix', scope: 'sky', source: 'bortle', ask: 'Do not use the word Bortle; say how dark the sky is in plain words (very dark, dark, bright).' },
  { id: 'figures', label: 'measured figures pasted into the text (hours of darkness, percent cloud)', kind: 'fix', scope: 'sky', source: '\\d+(\\.\\d+)?\\s*(to|-|\u2013)\\s*\\d+(\\.\\d+)?\\s*(hours(?!\\s+(?:north|south|east|west|by car|by road|from|inland|up))|percent|%)|\\d+(\\.\\d+)?\\s*(percent|%)|\\d+(\\.\\d+)?\\s+hours of (true )?dark|\\b(\\d+|six|seven|eight|nine|ten|eleven|twelve|thirteen)\\s+hours\\b(?!\\s+(?:north|south|east|west|by car|by road|from|inland|up))', ask: 'Describe cloud and darkness in words (mostly clear, very short nights, the sky never gets fully dark); do not quote percentages or hours of darkness.' },
  // 13 Nov 2026, from the owner's notes on the practice batch of four (applies to every interest).
  { id: 'accessibleFiller', label: 'says something "remains accessible" or "fully accessible" when nothing could have closed it', kind: 'review', scope: 'all', source: '\\bfully accessible\\b|\\bremains? (fully )?(accessible|open)\\b', ask: 'Do not say something is accessible or open unless a closure or a closed route is the point. A hotel pool or a viewpoint does not need to be called accessible.' },
  { id: 'notKnownFor', label: 'says what the place is NOT ("rather than natural landscapes", "not known for", "entirely urban")', kind: 'fix', scope: 'all', source: '\\b(rather than|not known for|isn[\u2019\']t known|is not known|not defined by|no natural|entirely (urban|aquatic|artificial|man-made))\\b', ask: 'Say only what the place IS known for. Do not say what it is not or what kind of place it is not: readers understand that a city is not known for natural landscapes.' },
  { id: 'absentThings', label: 'says what the place does not have ("There are no thermal baths", "is not a local tradition", "less common here")', kind: 'fix', scope: 'all', source: '\\b(there (is|are) no|(is|are) not a (local )?tradition|(is|are) not part of the local|(is|are) (largely )?(less common|less prominent|rare|scarce|uncommon|absent|minimal)\\b|(is|are) not (common|found|available) here|while [^,.]{0,80}\\b(is|are) (modest|limited)\\b|not a (dedicated|traditional|primary) (wellness|spa)|not a primary reason)', ask: 'Delete what the place does not have and keep only what it does (owner, 2 Dec 2026, Bangkok, Badlands & Black Hills and Basque Country).' },
  { id: 'lacks', label: 'spells out what the place lacks', kind: 'review', scope: 'all', source: '\\b(lacks?|lacking|has no|does not have|without any)\\b', ask: 'Do not spell out what the place lacks when what it has already implies it (a desert resort town described by its pools does not need to say it has no beach).' },
  // 18 Nov 2026, Scenic Landscapes: the place's scenery treated as an entity with its own reputation. "Northern Ireland's scenery is known for its dramatic coastline" reads oddly; when we think of a place we already think of its scenery, so the place is the subject ("Northern Ireland is known for ...").
  { id: 'sceneryKnownFor', label: 'makes the scenery itself the subject with a reputation ("X\u2019s scenery is known for ...") instead of the place', kind: 'fix', scope: 'casual', source: '\\b(scenery|landscapes?|views?)\\b[^.]{0,50}?\\b(is|are)\\s+(known|famous|renowned|celebrated)\\b', ask: 'Make the place the subject, not its scenery. Write "Northern Ireland is known for its dramatic coastline", never "Northern Ireland\u2019s scenery is known for its dramatic coastline" or "The landscape is known for ...". When we think of a place we already think of its scenery.' },
  // 18 Nov 2026, Monterey & Big Sur: "Inland, the scenery shifts to dense groves of coastal redwoods and the rocky coves of Point Lobos" put a seaside cove inland.
  { id: 'inlandCoast', label: 'a sentence about the inland that also names coast features (coves, beaches, shore, surf)', kind: 'review', scope: 'all', source: '\\binland\\b[^.]{0,80}\\b(coves?|beach(es)?|shores?|seashores?|coastline|sea cliffs?|surf|harbou?rs?|lagoons?|tidal)\\b', ask: 'Read the sentence again: something on the coast cannot be inland. Put coastal features in their own clause and say where they are.' },
  { id: 'focusRestate', label: 'a closing "the focus is on relaxation" line that restates the text', kind: 'fix', scope: 'all', source: '(^|[.!?]\\s+)(the|its) (focus|emphasis|experience|region|area|island|scene|local [a-z]+ scene)( is| remains| focuses| centers| is geared)\\b(?! (best|most|worst|ideal))[^.]*\\b(relaxation|pampering|rejuvenation|resort-style|resort-based|wellness)\\b', ask: 'Delete a sentence that only restates what the text already said ("The focus is on relaxation alongside coastal getaways.", "The region focuses on resort-style pampering."). If two sentences say the same thing in different words, condense them into one.' },
  { id: 'wineGimmick', label: 'a novelty treatment (wine, beer, chocolate) given weight in a spa text', kind: 'fix', scope: 'all', source: '\\bvinotherap\\w*|\\b(wine|grape)[- ](based|infused) (treatments?|therap\\w*|scrubs?|wraps?)|\\bwork wine into\\b|\\bwine into (their )?treatments\\b|\\bknown for (its |their )?(beer|wine|chocolate) (spas?|baths?|treatments?)\\b', ask: 'Owner, 15 Dec 2026 (Bordeaux: "vinotherapy sounds like a gimmick. can you downplay that in the main blurb?"; Mendoza: "the wine thing again feels like a gimmick, minimize that a bit?"; Prague: "i would maybe mention the beer spas last, since they are likely kind of a tourist novelty vs the main wellness thing going on."). Wine, beer and similar novelty treatments are a minor extra: never the lead, never "known for", never "focus on". At most a passing mention: "some of which use grape extracts in their treatments".' },
  { id: 'retreatWord', label: '"retreat" used for a hotel, a place, an option or "a quiet retreat from X" (a retreat is a multi-day program)', kind: 'fix', scope: 'all', source: '(?<!multi-day\\s(?:[a-z-]+\\s)?)\\bretreat(s|ing)?\\b', ask: 'A retreat is an organized multi-day program. Hotels and resorts do not "offer retreats", a place is not "a retreat", and a spa is not "a quiet retreat from the busy streets". Say what is there: spa hotels, wellness resorts, day spas, treatments. Keep the word only for a multi-day program, written as such ("multi-day wellness retreats"). Example: "A few local hotels operate modest wellness retreats with standard treatments." becomes "A few local hotels offer massage and wellness treatments."' },
  // 9 Dec 2026, owner on Bavaria & Munich (Spa & Wellness): "way too long and full of filler words for saying not very much. 1st and 2nd line repeated the same
  // information. This is a big ai slop theme ... You should always proportion your words to how much there is to say." His fix: "Highs in the 30s and 40s add to
  // the draw of the outdoor heated thermal pools and traditional saunas." (standard W59)
  { id: 'paddingPhrase', label: 'padding that inflates a small point ("especially appealing", "providing a sharp, refreshing contrast", "renewing the appeal")', kind: 'fix', scope: 'all', source: '\\b(especially|particularly) (appealing|inviting|pleasant|popular|attractive|enjoyable|welcome|rewarding)\\b|\\b(providing|offering|creating|giving|making for)\\b[^.]{0,30}\\bcontrast\\b|\\brenew(s|ing|ed)? the appeal\\b|\\b(an ideal|a (great|perfect|wonderful)) time (to|for)\\b|\\bperfect (time|conditions|weather) for\\b|\\bideal (conditions|weather|time) for\\b', ask: 'Cut padding that inflates a small point. Say the condition once, plainly, in as few words as it needs: "Highs in the 30s and 40s add to the draw of the outdoor heated thermal pools and traditional saunas."' },
  { id: 'weatherTwice', label: 'a month blurb states the weather in two sentences (the second usually restates the first)', kind: 'review', scope: 'all', source: '', ask: 'Say the weather once. If two sentences of a blurb both describe the temperature or weather, merge them into one sentence that gives the figure and its effect, and drop the restatement.' },
  { id: 'longBlurb', label: 'a month blurb over 30 words', kind: 'review', scope: 'all', source: '', ask: 'Proportion words to what there is to say. A month blurb usually has one condition and its effect; most need one sentence, and two only when the second adds a new fact.' },
  { id: 'fluffFiller', label: 'flowery filler that says nothing ("providing relaxation after hiking", "in urban settings", "a relaxing backdrop", "While X is limited, ...")', kind: 'fix', scope: 'all', source: '(providing|offering|creating|giving|adding|allowing|catering to|making it)[^.;]*\\b(unwind\\w*|escape|break from|backdrop|atmosphere|tranquil\\w*|serene)\\b|\\b(providing|offering|giving) (an? )?(relaxing|quiet|simple|modest) (option|way|break|place|escape)|\\bproviding relaxation after\\b|\\b(looking|way|place|chance|ways) to unwind\\b|\\bto (help (guests|visitors) )?unwind\\b|\\bin (an? )?(urban|tranquil|serene|peaceful|relaxing|scenic) (settings?|surroundings)\\b|\\b(setting|scenery|backdrop|atmosphere)\\b[^.]*\\b(provides?|creates?|adds?|enhances?|makes?)\\b[^.]*\\b(relax\\w*|backdrop|atmosphere|escape|retreat)\\b|(^|[.]\\s+)(While|Though|Although)\\s[^,]*\\b(limited|less prominent|minimal|rare|absent|not a major)\\b', ask: 'Cut words that only say a place is relaxing, peaceful or a nice setting, and cut lead-ins about what the place does not have. Keep the facts: what can be booked, where, and what is special. Example: "Visitors can find day spas and massage studios in Bar Harbor, providing relaxation after hiking or exploring the coast." becomes "Visitors can find day spas and massage studios in Bar Harbor." Delete a sentence like "The coastal setting provides a relaxing backdrop for treatments." entirely.' },
  { id: 'interestNamed', label: 'names a light interest outright ("sunbathing", "scenic landscapes") instead of letting it be implied', kind: 'fix', scope: 'casual', source: '\\bsunbath\\w*|\\bscenic landscapes?\\b', ask: 'Sunbathing and scenery are light, casual pleasures, not sports or serious pursuits. Never write sunbathing, sunbathe or sunbather (or "scenic landscapes"), and never build a verdict on the name ("too cold for sunbathing", "marginal sunbathing weather", "a premier destination for sunbathing"). Describe the sun, the heat, the pools, the beaches or the view directly and let the reader infer the rest. Example: "Highs only reach the 50s and low 60s, though the days are lengthening."' },
  { id: 'trueNight', label: '"true night" or "true darkness" (not a defined term)', kind: 'review', scope: 'sky', source: '\\btrue (night|darkness)\\b', ask: '"True night" is not a defined term. Prefer plain words ("fully dark", "the sky never gets fully dark"); "astronomical darkness" (sun more than 18 degrees below the horizon) is fine once, glossed in plain words.' },
  // 16 Nov 2026, owner's Badlands note: a closing sentence that only restates the overview. Heuristic, so it lists candidates for a person to judge.
  { id: 'recap', label: 'overview ends with a sentence that only recaps what it already said (3+ sentences)', kind: 'review', scope: 'all', source: '', ask: 'Remove a final sentence that only summarizes or restates the sentences before it ("The landscapes range from X to Y"). End on the last new fact.' },
  // 16 Nov 2026, owner's notes on Ladakh: say nothing about when in the evening the Milky Way can be seen (the band is up all night; only the bright core comes and goes). Stargazing only.
  { id: 'milkyWayTime', label: 'says when in the evening or night the Milky Way is visible', kind: 'fix', scope: 'sky', source: 'milky way[^.]{0,80}\\b(evening|small hours|midnight|dawn|early (in the )?night)\\b|\\b(early (in the )?(evening|night)|evening|small hours|midnight|dawn)\\b[^.]{0,60}milky way', ask: 'Mention the Milky Way only as its bright core being well placed that month or not up at night. Never say when in the evening or night it can be seen.' },
  // 24 Nov 2026, owner's note on Lofoten: "dont mention evenings if we're talking about sunbathing, silly! any other bug mentions need this note?" Lying out is a daytime activity.
  { id: 'daytimeOnly', label: 'mentions evenings, dusk, dawn or nights in a sunbathing text (lying out is a daytime activity)', kind: 'review', scope: 'sun', source: '\\b(evenings?|dusk|dawn|nights?|nightfall|twilight)\\b', ask: 'Lying out is a daytime activity: do not mention evenings, dusk, dawn or nights, including for insects (say how they bother visitors by day, near water, in shade or on still overcast days). Keep it only when a closure or safety fact is the point.' },
  // 25 Nov 2026, owner's note on Madagascar: "I doubt the 2 spots you mention are the best for sunbathing, maybe best known? Ok to mention them, but hard to ever have a best in this interest."
  { id: 'bestPlace', label: 'calls a place, beach or spot "the best" in a sunbathing text (say best known, or just name them)', kind: 'review', scope: 'sun', source: '\\b(best|finest|prime|top)\\s+(spots?|beach(es)?|places?|coves?|bays?|shores?|stretches)\\b|\\b(spots|beaches|places)\\b[^.]{0,40}\\b(are|is)\\s+(often |usually )?(the )?best\\b|\\bbest resort pool days\\b', ask: 'Nobody can say which beach or spot is the best for lying out: it is a matter of taste. Say what the places are known for, or just name them. "The best-known beaches are ..." is fine; "the best spots are ..." is not. Weather superlatives about a month are fine.' },
  // Heuristics for the drinks interests: they list candidates for a person to read.
  { id: 'rangeOpener', label: 'first sentence surveys the whole range (two or more drink families)', kind: 'review', scope: 'drinks', source: '' },
  { id: 'mixedSentence', label: 'two drink families in one sentence joined by or / while / alongside', kind: 'review', scope: 'drinks', source: '' },
];

const FAMILIES: Record<string, RegExp> = {
  wine: /\b(wines?|vineyards?|wineries|winery|cellar doors?|grapes?|cava|sherry|port|champagne|prosecco|malbec|sake|vermouth|rosé|bodegas?|vendimia)\b/i,
  beer: /\b(beers?|brew\w*|ales?|lagers?|stouts?|pilsners?|taprooms?|ipas?|cider\w*|bocks?)\b/i,
  spirits: /\b(whisk(e)?y|whiskies|rum|gin|vodka|spirits?|distill\w*|liqueurs?|brandy|mezcal|tequila|baijiu|aquavit|grappa|pisco|cachaça|jenever|absinthe|sotol|kirsch\w*)\b/i,
};
const families = (s: string) => Object.entries(FAMILIES).filter(([, rx]) => rx.test(s)).map(([k]) => k);
const WEATHER = /\b(highs?|lows|cold|chill\w*|crisp|freezing|frost\w*|snow\w*|rain\w*|monsoon|humid\w*|temperatures?|heat)\b|\bcool(ing|er)? (air|weather|days|temperatures|evenings|nights)\b|\bwarm(er|th)? (weather|days|air|temperatures)\b|\bhot (weather|days)\b|\b(dry|wet) season\b/i;
const sentences = (t: string) => t.split(/(?<=[.!?])\s+/).filter(Boolean);

const STOP = new Set('the a an and or of in on at to for with from by is are was were be been this that these those its their it as into over under than then there here have has had can may will which while where when also such more most some many each both between across through along around above below near'.split(' '));
const stem = (w: string) => w.toLowerCase().replace(/[^a-z]/g, '').slice(0, 5);
const contentStems = (t: string) => t.split(/\s+/).map(stem).filter((w) => w.length >= 4 && !STOP.has(w));
const RECAP_OPENER = /^(overall|together|in short|all told|in sum|in all|taken together|altogether)\b|^(the )?(landscapes?|scenery|scenes?|terrain|views?|region|area|settings?|park|country(side)?)\b[^.]{0,40}\b(range[sd]?|vary|varies|varied|span[s]?|mix(es)?|blend[s]?|combine[s]?|contrast[s]?|alternate[s]?)\b/i;
/** True when the last of three or more sentences only summarizes: it opens like a summary ("The landscapes range from...", "Overall,...") or mostly repeats earlier words. */
/** 18 Nov 2026 (W/S05): a Scenic cell that scores the same in all twelve months claims neither the look of the place nor the comfort of seeing it ever changes. He challenged Death Valley, Dubai, Kruger, London and Churchill, all flat, each of which changes with heat, green season or snow. */
export function flatAllYear(scores: number[]): boolean {
  return scores.length === 12 && scores[0] > 0 && scores.every((v) => v === scores[0]);
}

/** 25 Nov 2026 (owner, on Svalbard): "0.0 all year would be NA. ok to make this NA, and save the current blurb as the NA reason." A place that scores 0 in every month for an interest is not applicable to it. */
export function zeroAllYear(scores: number[]): boolean {
  return scores.length === 12 && scores.every((v) => v < 0.05);
}

export function endsWithRecap(overview: string): boolean {
  const ss = sentences(overview); if (ss.length < 3) return false;
  const last = ss[ss.length - 1]; if (RECAP_OPENER.test(last.trim())) return true;
  const earlier = new Set(ss.slice(0, -1).flatMap(contentStems)); const mine = contentStems(last);
  return mine.length >= 4 && mine.filter((w) => earlier.has(w)).length / mine.length >= 0.6;
}

/** Rule ids broken by one overview (and blurbs). Heuristic review rules look at the overview only. */
/** Interests where the owner allows the word "offer" in any text (25 Nov 2026, standard W39). The scanner, the review pages and the interest status skip the rule for them. */
export const OFFER_ALLOWED_INTERESTS = ['sunbathing', 'scenicLandscapes', 'spaWellness']; // spaWellness: owner, 15 Dec 2026 (W39)
export const offerAllowed = (interestKey: string): boolean => OFFER_ALLOWED_INTERESTS.includes(interestKey);

export function scanText(overview: string, blurbs: string[], opts: { drinks?: boolean; sky?: boolean; casual?: boolean; sun?: boolean; offerOk?: boolean } = {}): string[] {
  const hits: string[] = []; const all = [overview, ...blurbs];
  for (const r of TEXT_RULES) {
    if (!r.source) continue; if (r.id === 'offers' && opts.offerOk) continue; if ((r.scope === 'drinks' && !opts.drinks) || (r.scope === 'sky' && !opts.sky) || (r.scope === 'casual' && !opts.casual) || (r.scope === 'sun' && !opts.sun)) continue;
    const rx = new RegExp(r.source, 'i'); if (all.some((t) => rx.test(t))) hits.push(r.id);
  }
  if (endsWithRecap(overview)) hits.push('recap');
  // W59: the weather said twice, and baggy blurbs.
  if (blurbs.some((b) => sentences(b).filter((s) => WEATHER.test(s)).length >= 2)) hits.push('weatherTwice');
  if (blurbs.some((b) => b.split(/\s+/).filter(Boolean).length > 30)) hits.push('longBlurb');
  if (opts.drinks) {
    const ss = sentences(overview);
    if (ss[0] && families(ss[0]).length >= 2) hits.push('rangeOpener');
    if (ss.some((s) => families(s).length >= 2 && /\b(or|while|alongside|whereas)\b/i.test(s))) hits.push('mixedSentence');
  }
  return hits;
}

// ---- Month-blurb structure (13 Nov 2026) ----------------------------------------------------------------------------------------------------------
// Rules from the owner's review of the practice batch of four, checked on the months a blurb covers and the scores of those months.
export interface BlurbInput { months: number[]; text: string }
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SEASON_WORDS = /\b(spring|summer|autumn|fall|winter|dry season|wet season|rainy season|monsoon|shoulder|months?)\b/i;

/** The month numbers (1 to 12) a text names. "May" counts only when it reads as the month (after in, from, through, until, during, by, to, and, or, of, early, late, mid-). */
export function monthsNamed(text: string): number[] {
  const out = new Set<number>();
  MONTH_NAMES.forEach((m, i) => { if (m !== 'May' && new RegExp(`\\b${m}\\b`).test(text)) out.add(i + 1); });
  MONTH_ABBR.forEach((m, i) => { if (m !== 'May' && new RegExp(`\\b${m}\\.?(?=[\\s,;)]|$)`).test(text)) out.add(i + 1); });
  if (/\b(?:in|from|through|until|during|by|to|and|or|of|early|late|mid-)\s+May\b|\bMay\s+(?:through|to|and|or|until)\b/i.test(text) && /May/.test(text)) out.add(5);
  return [...out];
}

/** True when the months run in one unbroken stretch of the calendar (December and January count as neighbors). */
export function isContiguous(months: number[]): boolean {
  const set = new Set(months); if (set.size <= 1 || set.size >= 12) return true;
  const starts = months.filter((m) => !set.has(((m + 10) % 12) + 1));
  return starts.length === 1;
}

/** The months in calendar order starting from the first month of the stretch (December before January). */
function orderedMonths(months: number[]): number[] {
  const set = new Set(months); const start = months.find((m) => !set.has(((m + 10) % 12) + 1)) ?? Math.min(...months);
  return Array.from({ length: months.length }, (_, i) => ((start - 1 + i) % 12) + 1).filter((m) => set.has(m));
}

/** True when the values only climb or only fall (ties allowed) in calendar order: a curve a reader would expect. */
function isSmooth(v: number[]): boolean {
  const up = v.every((x, i) => i === 0 || x >= v[i - 1] - 0.05), down = v.every((x, i) => i === 0 || x <= v[i - 1] + 0.05);
  return up || down;
}

/**
 * Which structure rules a set of month blurbs breaks (ids):
 *  otherMonth     a blurb names a month it does not cover ("one-month test": someone going in one month of the group must not be made to read about another)
 *  partialMonths a blurb names some of its own months but not the whole stretch ("from May to August" inside an April to October blurb): the detail belongs to a blurb of its own
 *  disparateNamed months that are not neighbors are grouped, but the blurb names a month or a season (only one simple blurb true of both, naming neither, works)
 *  groupTalk      a blurb talks about its group instead of speaking as if for one month: plural "months" ("these are the wettest months"), a month named inside a multi-month blurb, "this stretch"
 *                 (owner, 14 Nov 2026: it ruins the illusion that the text is written for exactly the month the visitor picked)
 *  nonNeighbors   a blurb groups months that are not neighbors (owner, 13 Nov 2026: groups are runs of neighboring months only)
 *  wideGroup      the scores inside one blurb differ by more than 1.5 points: the group MUST be split
 *  splitConsider  they differ by more than 0.5 (owner, 13 Nov 2026: 'above .5 consider splitting, above 1.5 must split'). Judge by how expected the curve is: a smooth climb or fall of up to 1.0
 *                 across the group reads as natural and is not flagged; a bump, a dip or a swing past 1.0 could confuse a reader, so split it
 *  (Last digits are NOT a per-place rule: the owner's rule is an even spread across the batch and the catalog, tested by digitReport in src/lib/gemini/even-tenths.ts.)
 */
/** The ids scanStructure can return, listed once so the standards registry can be checked against them. */
// ---- Stargazing: wording that must follow the sky (16 Nov 2026, owner's notes on Ladakh and Svalbard in Practice Batch Three) --------------------------
export const SKY_RULE_IDS = ['nightLengthNearEquator', 'skyBandMix', 'neverDarkOverstated'] as const;
const NIGHT_LENGTH = /\b(nights?|darkness)\b[^.]{0,30}\b(short|shorter|shorten\w*|long|longer|lengthen\w*)\b|\b(short|shorter|long|longer)\s+nights?\b|\blength of the night\b/i;
const SEATTLE_LATITUDE = 47.5;
/** The sky a month has, from the sun's lowest height at night: 0 fully dark, 1 most stars show, 2 a few stars show, 3 twilight all night (no star), 4 sun up all night (no star). */
export function skyBand(lowestSunDegrees: number): number {
  return lowestSunDegrees < -18 ? 0 : lowestSunDegrees < -12 ? 1 : lowestSunDegrees < -6 ? 2 : lowestSunDegrees < 0 ? 3 : 4;
}
/**
 * Stargazing checks that need the place's latitude:
 *  nightLengthNearEquator  talks about long or short nights for a place closer to the equator than Seattle (about 47.5 degrees)
 *  skyBandMix              a blurb covers months with different skies (fully dark, most stars, a few stars, twilight all night, sun up all night)
 *  neverDarkOverstated     says the sky "never gets fully dark" for months where it is fully dark or most stars still show
 *  coreWeakPlace           (needs scores) mentions the bright core of the Milky Way for a place that is not a real stargazing place
 *  goodBadApart            says a good and a bad thing about the sky in two separate sentences (cloud and the core)
 *  overviewClearClaim      (needs peakClearPct) the overview claims clear skies where fewer than 55 percent of the nights in the best months are clear
 *  coreOnlyInOverview      the overview says when the core is well placed but no month blurb mentions it
 *  coreInTwilight          a blurb mentions the core for months when the sky is in twilight all night (the core is washed out)
 */
export function scanSky(overview: string, blurbs: BlurbInput[], latitude: number, extra: { scores?: number[]; peakClearPct?: number } = {}): string[] {
  const hits = new Set<string>();
  const all = [overview, ...blurbs.map((b) => b.text)];
  if (extra.scores && coreNotWelcome(overview, extra.scores) && all.some((t) => CORE_MENTION.test(t))) hits.add('coreWeakPlace');
  if (blurbs.some((b) => goodBadApart(b.text))) hits.add('goodBadApart');
  if (typeof extra.peakClearPct === 'number' && extra.peakClearPct < 55 && CLEAR_CLAIM.test(overview)) hits.add('overviewClearClaim');
  if (CORE_SEASON.test(overview) && !blurbs.some((b) => CORE_MENTION.test(b.text)) && blurbs.length) hits.add('coreOnlyInOverview');
  if (Math.abs(latitude) < SEATTLE_LATITUDE && [overview, ...blurbs.map((b) => b.text)].some((t) => NIGHT_LENGTH.test(t))) hits.add('nightLengthNearEquator');
  const bands = lowestSunAltitudeByMonth(latitude).map(skyBand);
  for (const b of blurbs) {
    const mine = new Set(b.months.map((m) => bands[m - 1]));
    if (CORE_MENTION.test(b.text) && [...mine].some((x) => x >= 1)) hits.add('coreInTwilight');
    if (mine.size > 1) hits.add('skyBandMix');
    if ([...mine].every((x) => x <= 1) && /never (gets? |get )?(fully |completely )?dark|never fully dark/i.test(b.text)) hits.add('neverDarkOverstated');
  }
  return [...hits];
}

/** Owner, 26 Nov 2026 (Amsterdam, Aruba): the Milky Way's bright core is mentioned only for a real stargazing place. A place whose best month scores under 6 is not one, and neither is one under 6.5 that its own overview calls modest. */
export const CORE_MENTION = /\bbright core\b|\bMilky Way'?s? core\b|\bcore of the Milky Way\b|\bMilky Way core\b/i;
export function coreNotWelcome(overview: string, scores: number[]): boolean {
  const peak = Math.max(...scores.filter((x) => typeof x === 'number'));
  return peak < 6 || (peak < 6.5 && /\bmodest\b/i.test(overview));
}
/** Owner, 26 Nov 2026 (Argentine Lake District: "Clear nights are uncommon. The Milky Way's bright core is well placed."): a good thing and a bad thing about the sky are said in one sentence, joined naturally, never as two separate sentences. */
const CORE_STATE = /\bwell placed\b|\bnot up\b|\bbelow the horizon\b/i;
const CLOUD_GOOD = /clear nights are the norm|clear nights outnumber|mostly clear|clear on most nights|skies are often clear|most nights are clear|nights are mostly clear|at their clearest|almost entirely clear|very little cloud|good for stargazing|stargazing is good|at their best|best skies|clearest skies/i;
const CLOUD_BAD = /most nights are cloudy|clear spells are brief|clear nights are uncommon|rarely clear|every night is cloudy|on about half the nights|cloud spoils many|heavy cloud hides|clouds? often|cloud covers the sky|cloudy nights outnumber|clear nights are less common|some clouds?|clouds? (may|can) \w+|cloud (blocks|obscures|hides)|obscur\w*|persistent cloud|cloud (gets )?in the way|many nights remain overcast|stargazing is difficult/i;
const CLOUD_EVEN = /about equally common|about as often as cloudy|about as many nights are clear/i;
const CORE_SEASON = /\b(bright core|Milky Way'?s? core|core of the Milky Way|Milky Way core|core of the galaxy)\b[^.]*\b(well placed|visible|above the horizon|best placed|not up)\b|\bwhen the (bright )?core\b/i;
export function goodBadApart(text: string): boolean {
  const ss = text.split(/(?<=[.!?])\s+/).filter(Boolean);
  for (let i = 0; i < ss.length; i++) {
    const c = ss[i]; if (!(CORE_MENTION.test(c) && CORE_STATE.test(c))) continue;
    const good = /\bwell placed\b/i.test(c);
    if (CLOUD_GOOD.test(c) || CLOUD_BAD.test(c)) continue; // the core sentence already joins a cloud remark to the core
    for (const o of [ss[i - 1], ss[i + 1]]) {   // the sentence right before or right after the core sentence
      if (!o || CORE_MENTION.test(o)) continue;
      const og = CLOUD_GOOD.test(o), ob = CLOUD_BAD.test(o), oe = CLOUD_EVEN.test(o);
      if (og && ob) continue; // a sentence that already says both is balanced
      if ((good && ob) || (!good && (og || oe))) return true;
    }
  }
  return false;
}
/** Owner, 26 Nov 2026 (Acadia: overview said the fall skies are mostly clear, the fall blurb said cloud hides the stars on half the nights): an overview never claims clear skies where fewer than 55 percent of the nights in the best months are clear. */
const CLEAR_CLAIM = /mostly clear|clear skies|skies are (often |generally |usually )?clear\b|generally clear|reliably clear/i;
/** Share of clear nights (percent; a clear night averages under 30 percent cloud between 10 pm and 4 am, 2021 to 2023) averaged over the best months of a Stargazing place; null when missing. */
export function peakMonthsClearPct(clearByMonth: number[] | undefined, scores: number[]): number | null {
  if (!clearByMonth || clearByMonth.length !== 12 || clearByMonth.some((x) => typeof x !== 'number')) return null;
  const top = Math.max(...scores); const best = scores.map((x, i) => (x >= top - 0.5 ? i : -1)).filter((i) => i >= 0);
  return best.reduce((a, i) => a + clearByMonth[i], 0) / best.length;
}

/**
 * Editor pass (owner, 27 Nov 2026, after Chiapas: "pretend you are a human editor looking for logical fallacies, awkward wording, weird juxtapositions, excess words"):
 * broken or awkward wording that a word-matching scanner cannot see but any reader can. Each id is something that actually shipped in a draft and was fixed by hand.
 *  bareComparative      "Clouds are heavier.", "Skies are clearer.": a comparison with nothing to compare to (owner, Chilean Lake District: "heavier than what?"). A change word such as "begin to increase" is fine in a month that stands alone, so the fix is Gemini's own wording there and a plain statement of the sky in shared text
 *  doubledComparative   "Cloud cover is heavier significantly", "Clouds are heavier heavily", "clearer slightly": a comparative with its adverb left dangling
 *  clausePointsNowhere  "enough to see it", "It is not up at night": a pronoun whose noun was removed
 *  brokenPhrase         "the good stargazing of the year", "Late skies", "These are the good nights": a superlative deflated or a season word removed without repairing the sentence
 *  danglingConnector    a blurb that opens with "However," or "But" with nothing before it
 *  commaSplice          "Clouds are common, clear nights provide ...": two clauses joined by a comma alone
 *  oxymoron             "Heavy clouds are lighter"
 */
export const EDITORIAL_RULE_IDS = ['bareComparative', 'doubledComparative', 'clausePointsNowhere', 'brokenPhrase', 'danglingConnector', 'commaSplice', 'oxymoron'] as const;
export function editorialGlitches(text: string): string[] {
  const hits: string[] = [];
  for (const sen of text.split(/(?<=[.!?])\s+/)) if (/^(?:The )?(?:night )?(?:cloud cover|clouds?|skies|sky|rains?)(?: (?:is|are))? (?:(?:slightly|somewhat|much|steadily|a little) )?(?:heavier|lighter|clearer|cloudier)(?: again)?[.,]/i.test(sen.trim()) && !/\bthan\b/i.test(sen)) { hits.push('bareComparative'); break; }
  if (/\b(heavier|lighter|clearer|cloudier) (significantly|moderately|heavily|slightly|more often|more clearer)\b|\bheavily heavier\b|\b(more|most) (clearer|clearest)\b/i.test(text)) hits.push('doubledComparative');
  if (/\benough to see it\b|\bto see it\b(?! (clearly|against))|(^|\. )It is not up\b/i.test(text)) hits.push('clausePointsNowhere');
  if (/\bthe good (stargazing|nights|skies) of the year\b|\bThese are the good (nights|skies)\b|\b(Late|Early) (skies|clouds)\b|\bsome of clear\b/i.test(text)) hits.push('brokenPhrase');
  if (/^(However|But|Yet|Also|And),? /.test(text.trim())) hits.push('danglingConnector');
  if (/\b(are|is) (common|frequent|heavy|moderate|light), (clear|skies|stargazing|the)\b(?! and)/i.test(text)) hits.push('commaSplice');
  if (/\bheavy (clouds?|cloud cover) (is|are) lighter\b/i.test(text)) hits.push('oxymoron');
  return hits;
}

/**
 * Owner, 27 Nov 2026 ("your 'would a human find this odd' test did not catch that ... read it as a skeptical human snooping for signs of ai writing"):
 * brochure and filler phrasing that reads as machine-written. Each id is a family of phrases found in the Stargazing batch, in Gemini's drafts and in the
 * engine's own stock sentences. "offers" stays allowed occasionally (W02), "premier" is fine; his own pasted overviews are never scanned.
 *  brochureVerb       "provides excellent conditions", "offering good views"
 *  reveals            "clear nights reveal a very dark sky"
 *  lookUp             "the best time to look up"
 *  darkWindow         "the window of full darkness"
 *  clearBonus         "a clear night is a bonus"
 *  patchy             "results are patchy", "stargazing is hit and miss"
 *  inTheWay           "cloud gets in the way"
 *  dominates          "cloud dominates the night sky"
 *  hype               "brilliant", "countless stars", "breathtaking", "stunning"
 *  strongDestination  "making it a strong destination for stargazing", "a strong base"
 *  weatherCooperates  "when the weather cooperates", "when conditions are right"
 *  conditionsFor      "excellent conditions for stargazing", "good stargazing conditions"
 *  visitorsCan        a sentence that opens "Visitors can ..."
 */
export const AI_TELL_IDS = ['brochureVerb', 'reveals', 'lookUp', 'darkWindow', 'clearBonus', 'patchy', 'inTheWay', 'dominates', 'hype', 'strongDestination', 'weatherCooperates', 'conditionsFor', 'visitorsCan', 'darkRural'] as const;
export function aiTellPhrases(text: string): string[] {
  const hits: string[] = [];
  const t = text;
  if (/\b(?:provides?|providing|offering)\b/i.test(t)) hits.push('brochureVerb');
  if (/\breveal(?:s|ing|ed)?\b/i.test(t)) hits.push('reveals');
  if (/\blook up\b/i.test(t)) hits.push('lookUp');
  if (/\bwindow of (?:full|fully)\b|\bviewing window\b/i.test(t)) hits.push('darkWindow');
  if (/\b(?:is|are) a bonus\b/i.test(t)) hits.push('clearBonus');
  if (/\bhit and miss\b|\bpatchy\b/i.test(t)) hits.push('patchy');
  if (/\bgets? in the way\b/i.test(t)) hits.push('inTheWay');
  if (/\bdominat(?:e|es|ing)\b/i.test(t)) hits.push('dominates');
  if (/\b(?:brilliant|countless|breathtaking|stunning|dazzling|spectacular|unforgettable|magical|world-class)\b/i.test(t)) hits.push('hype');
  if (/\b(?:strong|top|prime|ideal|perfect) (?:destination|base|spot)\b|\bmaking it a\b/i.test(t)) hits.push('strongDestination');
  if (/\bweather (?:cooperates|permits)\b|\bwhen conditions are right\b/i.test(t)) hits.push('weatherCooperates');
  if (/\b(?:excellent|good|best) (?:stargazing )?conditions\b|\b(?:excellent|good|best) conditions for\b/i.test(t)) hits.push('conditionsFor');
  if (/(?:^|[.!?]\s+)Visitors (?:can|will)\b/.test(t)) hits.push('visitorsCan');
  if (/\brural skies?\b|\bdark and rural\b|\bsky (?:is|gets|are) (?:very |quite )?rural\b/i.test(t)) hits.push('darkRural'); // owner, Puerto Rico, 27 Nov 2026: "where the sky is dark and rural" is a WILD phrase; a sky is not rural, the land under it is // owner, Dolomites, 27 Nov 2026: "rural" means not urban, and nobody thinks of the Dolomites as urban
  return hits;
}

/**
 * Owner, 28 Nov 2026 (Uluru): "magellanic clouds? is that a type of cloud? why would we want to see clouds?"
 * A name that reads as weather to a traveler must say what it is. Returns the unexplained terms: "Magellanic Clouds" without the word "galaxies" (or "galaxy") in the same text.
 */
export function unexplainedAstroTerm(text: string): string[] {
  return /\bMagellanic Clouds?\b/.test(text) && !/\bgalax/i.test(text) ? ['Magellanic Clouds'] : [];
}

/**
 * Owner, 28 Nov 2026 (Rome): "lower the peak. any time the answer is 'sky is washed out in this city, but 2 hours away you can get to dark skies' the peak score should not be above 5."
 * True when a city (or a place on the drive-time exception list, such as the French Riviera) is described as too bright or washed out, so its dark skies are somewhere else,
 * and its peak is above 5.0.
 */
export function travelHours(text: string): number {
  const words: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 };
  let max = 0;
  for (const m of travelMeasure(text)) {
    const nums = [...m.matchAll(/\d+(?:\.\d+)?|\b(?:an?|one|two|three|four|five|six|seven|eight)\b/gi)].map((n) => (/\d/.test(n[0]) ? parseFloat(n[0]) : words[n[0].toLowerCase()]));
    if (!nums.length) continue;
    const n = Math.max(...nums);
    max = Math.max(max, /mile/i.test(m) ? n / 45 : /minute/i.test(m) ? n / 60 : n);
  }
  return max;
}

/**
 * Owner, 28 Nov 2026: "if it's 1.5 hours, lower the score a bit. if it's 1 hour away, lower the score a hair. if it's 30 mins away, leave the score as is." (Two hours or more: the 5.0 ceiling.)
 * Factor applied to every month of a city whose own sky is washed out: 30 minutes or less 1.00, one hour 0.97, an hour and a half 0.90, two hours 0.80 (straight lines between).
 */
export function distanceScoreFactor(hours: number): number {
  if (hours <= 0.5) return 1;
  if (hours <= 1) return 1 - (0.03 * (hours - 0.5)) / 0.5;
  if (hours <= 1.5) return 0.97 - (0.07 * (hours - 1)) / 0.5;
  return Math.max(0.8, 0.9 - (0.1 * (hours - 1.5)) / 0.5);
}

/** The ceiling applies only when the text puts the dark skies about two hours away or more (owner, 28 Nov 2026, on Cape Town: "does it take 2 hours to get to a place you can see stars?"). */
export function cityOutsideSkyPeakTooHigh(overview: string, placeType: string | null | undefined, onOutsideList: boolean, peak: number): boolean {
  if (placeType !== 'city' && !onOutsideList) return false;
  const washed = /(?:city|cities'?|urban|metropol)[^.]{0,60}(?:washed|wash out|light pollution|bright)|washed[- ]out|bright city lights|too bright|heavily light-polluted/i;
  return washed.test(overview) && travelHours(overview) >= 2 && peak > 5.0;
}

/**
 * Owner, 27 Nov 2026: "if the region is a REGION and the place mentioned is IN that region, there is no reason to ever say how far that place is away from anything else.
 * cambodia, for example would never have any reason to give a drive time. this drive times check only applies where the place is a city or some other defined geography
 * where the stargazing is clearly outside that (french riviera for example)."
 * Returns every measured travel time or distance in the text ("about 2 hours northeast", "45 miles west of the city", "a 4-hour boat ride"). Darkness lengths
 * ("nine hours of darkness") are not travel and are not returned.
 */
export function travelMeasure(text: string): string[] {
  const num = "(?:\\d+(?:\\.\\d+)?|an?|one|two|three|four|five|six|seven|eight)";
  const unit = "(?:hours?|minutes?|miles?)";
  const after = "(?=\\s*(?:north|south|east|west|northeast|northwest|southeast|southwest|from|by car|by road|by boat|by air|away|boat|ride|flight|drive|inland|up)\\b)";
  const re = new RegExp(`\\b(?:(?:about|around|just over|a little over|over|roughly)\\s+)?${num}(?:\\s+(?:to|or)\\s+${num})?(?:\\s+and\\s+(?:a\\s+)?(?:half|quarter))?(?:\\s+|-)${unit}${after}`, 'gi');
  return [...text.matchAll(re)].map((m) => m[0]);
}

/**
 * Owner, 27 Nov 2026: "you always just say there are dark skies 'within 2 hours away' - so unhelpful vs saying how far away the spots really are."
 * Cause: all 200 fact sheets said "Bortle class N for the best sky within about two hours' drive", and Gemini repeated that stock phrase (52 of 200 raw overviews).
 * A drive time must name the spot and give its real time ("Westhavelland Dark Sky Reserve, about 75 minutes west of Berlin"). Returns the stock phrases found.
 */
export function vagueDriveTime(text: string): string[] {
  const out: string[] = [];
  const res = [
    /\bwithin (?:a |an )?(?:about )?(?:\w+[- ])?(?:two|2|couple|few|several)[- ]?(?:of )?hours?(?:'s?)?(?:'? drive| away|' drive)?/gi,
    /\b(?:a|an) (?:short|quick|easy) drive\b/gi,
    /\b(?:couple of|few|several) hours'?\s*(?:drive|driving|away|by car|from|out|inland|up|into|outside)/gi,
    /\bdrive of (?:about |around )?(?:two|2) hours\b/gi,
    /\b(?:about |around )?(?:two|2)[- ]hours?(?:'s?)?(?:'? drive| away| by car| out of)/gi,
    /\ba day trip away\b/gi,
  ];
  for (const re of res) for (const m of text.matchAll(re)) out.push(m[0]);
  return out;
}

/**
 * Owner, 27 Nov 2026 (Dalmatian Coast: "what is the dark sky place? if there is just 1, but you don't name it, that leaves me wanting"): a text that says a place has
 * "a certified dark-sky place / park / reserve / area" must name it. Returns the unnamed phrases. A sentence that already names one ("Davagh Forest has a certified
 * dark-sky park", "certified dark-sky areas like Bodmin Moor") is fine.
 */
export function darkSkyUnnamed(text: string): string[] {
  const out: string[] = [];
  for (const sentence of text.split(/(?<=[.!?])\s+/)) {
    const m = sentence.match(/\b(?:a|an|several|some|many|including|with)\s+(?:certified|designated|official)\s+(?:International\s+)?dark[- ]sky\s+(?:place|park|reserve|area|site)s?\b(?!\s+(?:like|such as|called|named)\b)/i);
    if (!m) continue;
    if (/\b[A-Z][\p{L}'-]+(?:\s+[A-Z][\p{L}'-]+)*\s+(?:Forest|Moor|Park|Island|Reserve|Observatory|Mountains|Desert|Rock|Ranch)\b/u.test(sentence)) continue;
    out.push(m[0]);
  }
  return out;
}

/**
 * Owner, 27 Nov 2026 (Colombian Andes: "don't say 'within a few hours drive' if we're talking about a REGION. within a few hours drive from what? ... only makes sense when the place is one single city
 * eg paris"; Colombian Caribbean: "say WHERE the good dark skies are"): for any place that is not a single city, a drive time must start from somewhere named
 * ("two hours from Tbilisi", "a short drive from the resorts"), or the text must say where the dark skies are.
 */
export function driveTimeNeedsAnchor(text: string, placeType: string | null | undefined): boolean {
  if (placeType === 'city') return false;
  const re = /\b(?:within |about |a |an )?(?:a )?(?:couple of hours|couple hours|two[- ]hours?|few hours|several hours)'?s?(?: drive| away|'? drive)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const before = text.slice(Math.max(0, m.index - 30), m.index); const after = text.slice(m.index + m[0].length, m.index + m[0].length + 30);
    const anchoredAfter = /^[^.]{0,6}\b(from|of|outside)\b/i.test(after);
    const anchoredBefore = /\b(away from|outside|beyond|from) (the )?(city|cities|town|towns|capital|resorts|coast|[A-Z][a-z]+)[^.]{0,8}$/i.test(before);
    const upTo = text.slice(0, m.index).split(/(?<=[.!?])\s+/).pop() ?? ''; const named = upTo.split(/\s+/).slice(4).some((w) => /^[A-Z]/.test(w)); // a place named earlier in the sentence, beyond its first few words (which are usually the subject)
    if (!anchoredAfter && !anchoredBefore && !named) return true;
  }
  return false;
}

export const STRUCTURE_RULE_IDS = ['otherMonth', 'partialMonths', 'disparateNamed', 'nonNeighbors', 'groupTalk', 'wideGroup', 'splitConsider', 'sequenceWords', 'mixedSeasonActivities'] as const;
/** Words that describe something changing across the months of a shared blurb (owner, 17 Nov 2026, Bordeaux: "eventually turning gold and red by early autumn" inside an April to October blurb). */
const SEQUENCE_WORDS = /\b(re-?open(?:s|ing|ed)?|eventually|gradually|slowly|toward the end|towards the end|later in|by (?:early|mid|late)[- ]?(?:spring|summer|autumn|fall|winter|season|month|week)|as the (?:season|summer|spring|autumn|fall|winter|month|week)s? (?:progress|advance|go on|goes on|wear on|wears on|continue)\w*)\b/i;

/** Owner, 15 Dec 2026 (Bend & Crater Lake, Spa & Wellness, one blurb for all twelve months: "Day spas in Bend focus on sports massages and facials for hikers and skiers"): "let's split the months out by hiking months and skiing months (instead of "hikers and skiers" which covers the full year)". A blurb that runs through both summer and winter must not name activities of both seasons. */
const SUMMER_ACTIVITY = /\b(hik(e|es|ers?|ing)|trekk(ers?|ing)|mountain bik(ers?|ing)|climb(ers?|ing)|paddl(ers?|ing)|surf(ers?|ing)|golf(ers?|ing)?)\b/i;
const WINTER_ACTIVITY = /\b(ski(s|ers?|ing)?|snowboard(ers?|ing)?|snowshoe(rs?|ing)?|snowmobil(e|es|ers?|ing))\b/i;
export function mixedSeasonActivities(months: number[], text: string): boolean {
  const summer = months.some((m) => [6, 7, 8].includes(m)) && months.some((m) => [12, 1, 2].includes(m));
  return summer && SUMMER_ACTIVITY.test(text) && WINTER_ACTIVITY.test(text);
}

export function scanStructure(blurbs: BlurbInput[], scores?: number[]): string[] {
  const hits = new Set<string>();
  for (const b of blurbs) {
    const named = monthsNamed(b.text);
    if (named.some((m) => !b.months.includes(m))) hits.add('otherMonth');
    else if (named.length && b.months.length > 1) {
      const order = orderedMonths(b.months); const pos = named.map((m) => order.indexOf(m));
      if (Math.min(...pos) > 0 || Math.max(...pos) < order.length - 1) hits.add('partialMonths');
    }
    if (/\bmonths\b|\b(this|that|the same) (stretch|period|season|time of year)\b|\bthe (rest|remainder) of the (year|season)\b/i.test(b.text) || (b.months.length > 1 && named.length > 0)) hits.add('groupTalk');
    if (b.months.length > 1 && SEQUENCE_WORDS.test(b.text)) hits.add('sequenceWords');
    if (mixedSeasonActivities(b.months, b.text)) hits.add('mixedSeasonActivities');
    if (!isContiguous(b.months)) hits.add('nonNeighbors');
    if (!isContiguous(b.months) && (named.length > 0 || SEASON_WORDS.test(b.text))) hits.add('disparateNamed');
    if (scores && b.months.length > 1) { const v = b.months.map((m) => scores[m - 1]).filter((x) => typeof x === 'number'); if (v.length > 1) { const spread = Math.max(...v) - Math.min(...v); if (spread > 1.5 + 1e-9) hits.add('wideGroup'); else if (spread > 0.5 + 1e-9 && !(spread <= 1.0 + 1e-9 && isSmooth(orderedMonths(b.months).map((m) => scores[m - 1])))) hits.add('splitConsider'); } }
  }
  return [...hits];
}
