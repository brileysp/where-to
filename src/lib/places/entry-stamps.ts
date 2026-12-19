import { placeLocation } from './locations';
import { US_STATES } from '@/lib/onboarding/origin';

/**
 * Passport entry stamps on the Departures My stamps pages (owner, 15 Dec 2026, round 2: "make sure the passport stamps can overlap each
 * other, and overlap the section headers too, the way real passport stamps are a bit all over the place"; round 3: "ok i like it"; built
 * 16 Dec 2026 after "looks like you never implemented the country/state stamps at the top of each section"). One stamp per country you have
 * a stamped place in, and per state in the US; a place across a state line gives both (Great Smoky Mountains: Tennessee and North Carolina).
 */

/** Names for every country code the places use (place_countries, ISO alpha-3). A code missing here shows as itself. */
export const COUNTRY_NAMES: Record<string, string> = {
  ABW: 'Aruba', ARE: 'United Arab Emirates', ARG: 'Argentina', ATA: 'Antarctica', AUS: 'Australia', AUT: 'Austria', BHS: 'Bahamas', BLZ: 'Belize',
  BOL: 'Bolivia', BRA: 'Brazil', BRB: 'Barbados', BTN: 'Bhutan', BWA: 'Botswana', CAN: 'Canada', CHE: 'Switzerland', CHL: 'Chile', CHN: 'China',
  COL: 'Colombia', CRI: 'Costa Rica', CUB: 'Cuba', CZE: 'Czechia', DEU: 'Germany', DNK: 'Denmark', DOM: 'Dominican Republic', ECU: 'Ecuador',
  EGY: 'Egypt', ESP: 'Spain', ETH: 'Ethiopia', FIN: 'Finland', FJI: 'Fiji', FLK: 'Falkland Islands', FRA: 'France', GBR: 'United Kingdom',
  GEO: 'Georgia', GHA: 'Ghana', GRC: 'Greece', GTM: 'Guatemala', HRV: 'Croatia', HUN: 'Hungary', IDN: 'Indonesia', IND: 'India', IRL: 'Ireland',
  ISL: 'Iceland', ITA: 'Italy', JAM: 'Jamaica', JOR: 'Jordan', JPN: 'Japan', KEN: 'Kenya', KGZ: 'Kyrgyzstan', KHM: 'Cambodia', KOR: 'South Korea',
  LAO: 'Laos', LKA: 'Sri Lanka', MAR: 'Morocco', MDG: 'Madagascar', MDV: 'Maldives', MEX: 'Mexico', MMR: 'Myanmar', MNG: 'Mongolia',
  MUS: 'Mauritius', MYS: 'Malaysia', NAM: 'Namibia', NIC: 'Nicaragua', NLD: 'Netherlands', NOR: 'Norway', NPL: 'Nepal', NZL: 'New Zealand',
  PAK: 'Pakistan', PAN: 'Panama', PER: 'Peru', PHL: 'Philippines', PLW: 'Palau', PNG: 'Papua New Guinea', PRT: 'Portugal',
  PYF: 'French Polynesia', RWA: 'Rwanda', SGP: 'Singapore', SYC: 'Seychelles', TCA: 'Turks and Caicos', THA: 'Thailand', TUR: 'Türkiye',
  TWN: 'Taiwan', TZA: 'Tanzania', UGA: 'Uganda', USA: 'United States', UZB: 'Uzbekistan', VNM: 'Vietnam', ZAF: 'South Africa', ZMB: 'Zambia',
  ZWE: 'Zimbabwe',
};

const STATE_NAMES: Record<string, string> = { ...Object.fromEntries(US_STATES.map((s) => [s[0], s[1]])), PR: 'Puerto Rico' };

// No filled shapes with paper-coloured text: real entry stamps are outlines in ink (owner, 17 Dec 2026: "No colored solid triangles or
// other spaces with white text"). Each country's stamp follows the look of its real ones (owner, 17 Dec 2026: "let's use different fonts
// and different text styles and sizes and placements within them. look at real passport stamps for each country if you can. All EU or
// shengen stamps look similar"), studied from the passport stamp photos on Wikimedia Commons. Every shape is an ink outline. P77.
export type EntryShape = 'rect' | 'rrect' | 'framed' | 'oval' | 'round' | 'tri' | 'oct' | 'hex';
export type EntryFont = 'sans' | 'mono' | 'type' | 'serif' | 'cond' | 'script';
export type EntryInk = 'violet' | 'red' | 'green' | 'blue' | 'orange' | 'black' | 'magenta' | 'teal';
export type EntryDeco = 'schengen' | 'canada' | 'side';

/** How one country's (or state's) stamp is laid out: which lines it prints, in what face, at what size, inside what outline. */
export interface EntryDesign {
  family: string;
  shape: EntryShape;
  font: EntryFont;
  /** Outer size in px. Wider stamps are still under 90px, so neighbours only touch at the edges. */
  w: number;
  h: number;
  /** Ink for the outline and small lines; ink2 for the big line (Schengen and Canada print it in red, as their dates are). */
  ink: EntryInk;
  ink2?: EntryInk;
  top?: string;
  main: string;
  /** Size of the big line, px. */
  mainPx: number;
  /** Sizes of the top and foot lines when a long one needs smaller type (px; 6 if unset). */
  topPx?: number;
  footPx?: number;
  foot?: string;
  /** Text set sideways down the left edge (Vietnam's code, Kenya's name). */
  side?: string;
  /** A small officer or desk number in a corner, as real stamps carry. Decoration, not a record. */
  num?: string;
  /** Where the big line sits. */
  align: 'center' | 'left';
  deco?: EntryDeco;
  /** The code inside the Schengen ring of stars. */
  ring?: string;
}

export interface EntryStamp {
  /** A state's two letters, a country's three. */
  code: string;
  /** The full name. */
  name: string;
  design: EntryDesign;
  shape: EntryShape;
  ink: EntryInk;
  /** Degrees, -12 to 12. */
  tilt: number;
  /** Which way the stamp was rocked when it came down (degrees): the ink is heaviest on that side and fades across (owner, 17 Dec 2026:
   *  "the effect where it has been stamped at an angle so one side is darker than the other"). */
  heavy: number;
  /** How faint the light side gets, 0.35 to 0.6. */
  fade: number;
  /** The entry word the stamp prints. Never a date: we don't know when you went. */
  word: string;
}

function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return h >>> 0;
}
const num = (code: string, digits = 3) => String(hash(`${code}:desk`) % 10 ** digits).padStart(digits, '0');

/** Schengen countries: all one stamp (rounded box, ring of stars with the country letters, a plane, the entry arrow), as the real ones are. */
const SCHENGEN: Record<string, [ring: string, local: string]> = {
  AUT: ['A', 'ÖSTERREICH'], CHE: ['CH', 'SCHWEIZ'], CZE: ['CZ', 'ČESKO'], DEU: ['D', 'DEUTSCHLAND'], DNK: ['DK', 'DANMARK'], ESP: ['E', 'ESPAÑA'],
  FIN: ['FIN', 'SUOMI'], FRA: ['F', 'FRANCE'], GRC: ['GR', 'ΕΛΛΑΣ'], HRV: ['HR', 'HRVATSKA'], HUN: ['H', 'MAGYARORSZÁG'], ISL: ['IS', 'ÍSLAND'],
  ITA: ['I', 'ITALIA'], NLD: ['NL', 'NEDERLAND'], NOR: ['N', 'NORGE'], PRT: ['P', 'PORTUGAL'],
};

type Partial = Omit<EntryDesign, 'family' | 'align' | 'mainPx'> & { family?: string; align?: EntryDesign['align']; mainPx?: number };
/** Countries whose real stamps have a look of their own. */
const OWN: Record<string, (code: string) => Partial> = {
  GBR: (c) => ({ shape: 'rect', font: 'serif', w: 84, h: 46, ink: 'black', top: 'IMMIGRATION OFFICER', main: 'LEAVE TO ENTER', mainPx: 7.5, foot: 'UNITED KINGDOM', num: `(${num(c)})` }),
  IRL: () => ({ shape: 'oval', font: 'serif', w: 78, h: 46, ink: 'green', top: 'IMMIGRATION', main: 'ÉIRE', mainPx: 15, foot: 'IRELAND' }),
  CAN: (c) => ({ shape: 'rect', font: 'sans', topPx: 5.6, w: 86, h: 50, ink: 'violet', ink2: 'red', top: 'Immigration Canada', main: 'CANADA', mainPx: 13, foot: 'ENTRY', num: num(c, 4), deco: 'canada', family: 'canada' }),
  MEX: () => ({ shape: 'rect', font: 'sans', topPx: 6, w: 84, h: 44, ink: 'green', top: 'INM · MIGRACIÓN', main: 'ENTRADA', mainPx: 13, foot: 'MÉXICO' }),
  PER: () => ({ shape: 'rrect', font: 'mono', w: 80, h: 46, ink: 'magenta', top: 'Perú', main: 'ENTRADA', mainPx: 12, foot: 'MIGRACIONES', align: 'left' }),
  JPN: (c) => ({ shape: 'round', font: 'sans', w: 62, h: 62, ink: 'blue', top: '上陸許可', main: 'JAPAN', mainPx: 11, foot: '入国審査官', num: num(c, 4) }),
  KOR: () => ({ shape: 'rect', font: 'sans', w: 74, h: 44, ink: 'blue', top: '대한민국', main: 'ENTRY', mainPx: 13, foot: 'KOREA IMMIGRATION' }),
  CHN: (c) => ({ shape: 'rect', font: 'sans', w: 76, h: 46, ink: 'red', top: '中国边检', main: '入境', mainPx: 16, foot: 'ENTRY · CHINA', num: num(c, 4) }),
  TWN: () => ({ shape: 'round', font: 'sans', w: 58, h: 58, ink: 'blue', top: '入境', main: 'TAIWAN', mainPx: 10, foot: 'ARRIVAL' }),
  THA: () => ({ shape: 'framed', font: 'cond', w: 80, h: 48, ink: 'blue', top: 'ADMITTED', main: 'THAILAND', mainPx: 13, foot: 'IMMIGRATION' }),
  VNM: (c) => ({ shape: 'rect', font: 'sans', w: 86, h: 46, ink: 'blue', top: 'VIỆT NAM-IMMIGRATION', main: 'NHẬP CẢNH', mainPx: 9.5, foot: 'ENTRY', side: `${num(c)}A`, deco: 'side' }),
  IDN: () => ({ shape: 'tri', font: 'sans', w: 74, h: 60, ink: 'violet', top: 'IMIGRASI', main: 'INDONESIA', mainPx: 9 }),
  MYS: () => ({ shape: 'round', font: 'cond', w: 60, h: 60, ink: 'blue', top: 'MALAYSIA', main: 'MASUK', mainPx: 13, foot: 'IMIGRESEN' }),
  PHL: () => ({ shape: 'oval', font: 'serif', w: 82, h: 46, ink: 'blue', top: 'BUREAU OF IMMIGRATION', main: 'ADMITTED', mainPx: 12, foot: 'PHILIPPINES' }),
  KHM: () => ({ shape: 'rect', font: 'type', w: 80, h: 44, ink: 'blue', top: 'KINGDOM OF CAMBODIA', main: 'ARRIVAL', mainPx: 12, foot: 'IMMIGRATION' }),
  IND: () => ({ shape: 'oval', font: 'sans', w: 78, h: 50, ink: 'blue', top: 'IMMIGRATION', main: 'ARRIVAL', mainPx: 12, foot: 'INDIA' }),
  AUS: () => ({ shape: 'oval', font: 'cond', w: 86, h: 52, ink: 'black', top: 'IMMIGRATION', main: 'ARRIVED', mainPx: 14, foot: 'AUSTRALIA' }),
  NZL: () => ({ shape: 'rect', font: 'type', w: 84, h: 48, ink: 'black', top: 'NEW ZEALAND', main: "VISITOR'S PERMIT", mainPx: 7, foot: 'ARRIVED', align: 'left' }),
  ZAF: () => ({ shape: 'rect', font: 'sans', topPx: 5, w: 84, h: 48, ink: 'black', top: 'REP. OF SOUTH AFRICA', main: 'ENTRY', mainPx: 13, foot: 'VALID UNTIL ____' }),
  KEN: (c) => ({ shape: 'rect', font: 'cond', w: 80, h: 46, ink: 'violet', top: 'IMMIGRATION OFFICER', main: 'ENTRY', mainPx: 14, side: 'KENYA', deco: 'side', num: num(c) }),
  TZA: () => ({ shape: 'oct', font: 'sans', w: 74, h: 52, ink: 'violet', top: 'TANZANIA', main: 'ENTRY', mainPx: 13, foot: 'IMMIGRATION' }),
  UGA: (c) => ({ shape: 'round', font: 'cond', w: 60, h: 60, ink: 'red', top: 'UGANDA', main: 'ARRIVAL', mainPx: 11, foot: 'IMMIGRATION', num: num(c) }),
  ETH: () => ({ shape: 'round', font: 'serif', w: 60, h: 60, ink: 'green', top: 'ETHIOPIA', main: 'ENTRY', mainPx: 12, foot: 'IMMIGRATION' }),
  MUS: () => ({ shape: 'rrect', font: 'sans', w: 80, h: 44, ink: 'red', top: 'MAURITIUS', main: 'ARRIVED', mainPx: 12, foot: 'PASSPORT OFFICE', align: 'left' }),
  SYC: () => ({ shape: 'oval', font: 'type', w: 80, h: 46, ink: 'teal', top: 'SEYCHELLES', main: 'VISITOR', mainPx: 12, foot: 'ARRIVED' }),
  RWA: (c) => ({ shape: 'rect', font: 'cond', w: 78, h: 44, ink: 'blue', top: 'RWANDA', main: 'ENTRY', mainPx: 14, foot: 'IMMIGRATION', num: num(c) }),
  GHA: () => ({ shape: 'round', font: 'sans', w: 60, h: 60, ink: 'black', top: 'GHANA', main: 'ARRIVAL', mainPx: 10, foot: 'IMMIGRATION' }),
  NAM: () => ({ shape: 'rect', font: 'sans', w: 82, h: 46, ink: 'violet', top: 'IMMIGRATION', main: 'ADMITTED', mainPx: 11, foot: 'VISITOR', side: 'NAMIBIA', deco: 'side' }),
  BWA: () => ({ shape: 'oval', font: 'cond', w: 80, h: 46, ink: 'blue', top: 'BOTSWANA', main: 'ENTRY', mainPx: 14, foot: 'IMMIGRATION' }),
  ZMB: () => ({ shape: 'oct', font: 'type', w: 76, h: 50, ink: 'green', top: 'ZAMBIA', main: 'ENTRY', mainPx: 13, foot: 'IMMIGRATION' }),
  ZWE: () => ({ shape: 'rect', font: 'serif', w: 80, h: 44, ink: 'red', top: 'ZIMBABWE', main: 'ENTRY', mainPx: 14, foot: 'IMMIGRATION', align: 'left' }),
  EGY: () => ({ shape: 'hex', font: 'sans', w: 80, h: 50, ink: 'blue', top: 'دخول', main: 'EGYPT', mainPx: 12, foot: 'ARRIVAL' }),
  MAR: () => ({ shape: 'rrect', font: 'sans', w: 80, h: 46, ink: 'red', top: 'المملكة المغربية', main: 'ENTRÉE', mainPx: 12, foot: 'ROYAUME DU MAROC' }),
  JOR: () => ({ shape: 'hex', font: 'sans', w: 78, h: 48, ink: 'green', top: 'دخول', main: 'JORDAN', mainPx: 12, foot: 'ENTRY' }),
  ARE: () => ({ shape: 'oval', font: 'sans', w: 80, h: 46, ink: 'blue', top: 'دخول', main: 'U.A.E.', mainPx: 13, foot: 'ARRIVAL' }),
  TUR: () => ({ shape: 'rect', font: 'cond', w: 78, h: 44, ink: 'blue', top: 'TÜRKİYE', main: 'GİRİŞ', mainPx: 15, foot: 'ENTRY' }),
  ATA: () => ({ shape: 'round', font: 'type', w: 62, h: 62, ink: 'blue', top: '★ ★ ★', main: 'ANTARCTICA', mainPx: 8, foot: 'VISITED' }),
  FLK: () => ({ shape: 'oval', font: 'serif', w: 80, h: 46, ink: 'blue', top: 'FALKLAND ISLANDS', main: 'IMMIGRATION', mainPx: 9, foot: 'ARRIVED' }),
  PYF: () => ({ shape: 'rrect', font: 'sans', topPx: 5.2, w: 84, h: 44, ink: 'black', ink2: 'red', top: 'POLYNÉSIE FRANÇAISE', main: 'ENTRÉE', mainPx: 12, foot: 'TAHITI-FAAA' }),
  FJI: () => ({ shape: 'round', font: 'cond', w: 60, h: 60, ink: 'blue', top: 'FIJI', main: 'ARRIVED', mainPx: 11, foot: 'IMMIGRATION' }),
  BTN: () => ({ shape: 'rect', font: 'serif', w: 82, h: 46, ink: 'red', top: 'KINGDOM OF BHUTAN', main: 'ENTRY', mainPx: 14, foot: 'IMMIGRATION' }),
  NPL: (c) => ({ shape: 'round', font: 'sans', w: 60, h: 60, ink: 'red', top: 'NEPAL', main: 'ARRIVAL', mainPx: 10, foot: 'IMMIGRATION', num: num(c, 4) }),
  LKA: () => ({ shape: 'rect', font: 'serif', w: 78, h: 44, ink: 'violet', top: 'SRI LANKA', main: 'ARRIVED', mainPx: 13, foot: 'IMMIGRATION' }),
  MDV: (c) => ({ shape: 'round', font: 'mono', w: 60, h: 60, ink: 'teal', top: 'MALDIVES', main: 'ENTRY', mainPx: 12, foot: num(c, 4) }),
  PAK: () => ({ shape: 'rrect', font: 'sans', w: 80, h: 44, ink: 'green', top: 'PAKISTAN', main: 'ARRIVAL', mainPx: 12, foot: 'FIA IMMIGRATION' }),
  LAO: () => ({ shape: 'rect', font: 'type', w: 78, h: 44, ink: 'red', top: 'LAO P.D.R.', main: 'ARRIVAL', mainPx: 12, foot: 'IMMIGRATION' }),
  MMR: () => ({ shape: 'framed', font: 'cond', w: 78, h: 46, ink: 'violet', top: 'MYANMAR', main: 'ARRIVED', mainPx: 13, foot: 'IMMIGRATION' }),
  SGP: (c) => ({ shape: 'rect', font: 'sans', w: 78, h: 44, ink: 'red', top: 'SINGAPORE', main: 'ARRIVAL', mainPx: 12, foot: 'ICA', num: num(c) }),
  KGZ: () => ({ shape: 'oct', font: 'sans', w: 80, h: 50, ink: 'blue', top: 'КЫРГЫЗСТАН', main: 'ENTRY', mainPx: 13, foot: 'KYRGYZSTAN' }),
  UZB: () => ({ shape: 'rect', font: 'cond', w: 78, h: 44, ink: 'green', top: "O'ZBEKISTON", main: 'KIRISH', mainPx: 14, foot: 'ENTRY' }),
  MNG: () => ({ shape: 'oval', font: 'serif', w: 80, h: 48, ink: 'blue', top: 'МОНГОЛ УЛС', main: 'ENTRY', mainPx: 13, foot: 'MONGOLIA' }),
  GEO: () => ({ shape: 'rect', font: 'sans', w: 80, h: 46, ink: 'violet', top: 'საქართველო', main: 'ENTRY', mainPx: 13, foot: 'GEORGIA' }),
  CUB: () => ({ shape: 'rect', font: 'type', w: 78, h: 44, ink: 'black', top: 'REPÚBLICA DE CUBA', main: 'ENTRADA', mainPx: 12, foot: 'INMIGRACIÓN' }),
};

/** Spanish-speaking Latin America: the country name set in italic at the top left, ENTRADA, a desk letter. */
const LATIN: Record<string, string> = { ARG: 'Argentina', CHL: 'Chile', BOL: 'Bolivia', COL: 'Colombia', ECU: 'Ecuador', BRA: 'Brasil', GTM: 'Guatemala', NIC: 'Nicaragua', PAN: 'Panamá', CRI: 'Costa Rica', DOM: 'Rep. Dominicana' };
const LATIN_INKS: EntryInk[] = ['blue', 'violet', 'green', 'teal'];

/** Every other country: one of four common kinds of stamp, steady per country, worded in English. */
function generic(code: string, name: string): Partial {
  const h = hash(`${code}:kind`);
  const N = name.toUpperCase();
  const long = N.length > 11;
  const inks: EntryInk[] = ['blue', 'violet', 'green', 'red', 'black', 'teal'];
  const ink = inks[(h >>> 4) % inks.length];
  switch (h % 6) {
    case 0: return { shape: 'rect', font: 'sans', w: 82, h: 46, ink, top: N.length <= 7 ? `REPUBLIC OF ${N}` : N, main: 'ARRIVAL', mainPx: 12, foot: 'IMMIGRATION' };
    case 1: return { shape: 'oval', font: 'cond', w: 80, h: 48, ink, top: 'IMMIGRATION', main: long ? 'ARRIVED' : N, mainPx: long ? 13 : 12, foot: long ? N : 'ARRIVED' };
    case 2: return { shape: 'round', font: 'mono', w: 60, h: 60, ink, top: long ? 'ARRIVAL' : N, main: 'ENTRY', mainPx: 12, foot: num(code, 4) };
    case 3: return { shape: 'framed', font: 'type', w: 80, h: 46, ink, top: N.length > 16 ? 'IMMIGRATION' : N, main: 'ADMITTED', mainPx: 10.5, foot: 'VISITOR', num: num(code) };
    case 4: return { shape: 'rrect', font: 'serif', w: 80, h: 44, ink, top: N.length > 16 ? 'ARRIVAL' : N, main: 'ENTRY', mainPx: 14, foot: 'IMMIGRATION', align: 'left' };
    default: return { shape: 'oct', font: 'sans', w: 74, h: 50, ink, top: long ? 'IMMIGRATION' : N, main: 'ENTRY', mainPx: 13, foot: long ? N : 'ARRIVAL' };
  }
}

/** US states: no real state stamps exist, so three kinds of home-made one, steady per state, so the US page isn't one stamp 35 times. */
const STATE_ORDER = Object.keys(STATE_NAMES).sort();
function stateDesign(code: string, name: string): Partial {
  const h = hash(`${code}:state`);
  const N = name.toUpperCase();
  const inks: EntryInk[] = ['blue', 'red', 'violet', 'green', 'black'];
  const ink = inks[(h >>> 3) % inks.length];
  // Four kinds taken in turn down the alphabet, so neighbouring states on the page differ.
  let kind = Math.max(0, STATE_ORDER.indexOf(code)) % 4;
  if (kind === 1 && N.length > 10) kind = 0;
  const fit = (n: number, big: number) => (N.length > 11 ? 8.5 : N.length > 8 ? n : big);
  switch (kind) {
    case 0: return { family: 'state-admitted', shape: 'framed', font: 'mono', w: 80, h: 46, ink, ink2: ink === 'blue' ? 'red' : undefined, top: 'ADMITTED', main: code, mainPx: 17, foot: N, footPx: N.length > 12 ? 5 : undefined };
    case 1: return { family: 'state-seal', shape: 'round', font: 'serif', w: 62, h: 62, ink, top: 'STATE OF', main: N.length > 6 ? code : N, mainPx: N.length > 6 ? 18 : 9.5, foot: N.length > 6 ? N : 'U.S.A.' };
    case 2: return { family: 'state-welcome', shape: 'oval', font: 'cond', w: 84, h: 46, ink, top: 'WELCOME TO', main: N, mainPx: fit(10, 13), foot: 'ARRIVED' };
    default: return { family: 'state-arrival', shape: 'rect', font: 'type', w: 82, h: 44, ink, top: 'ARRIVAL', main: N, mainPx: fit(8, 11), foot: 'U.S.A.', side: code, deco: 'side' };
  }
}

export function entryDesign(code: string, name: string): EntryDesign {
  const isState = code.length === 2;
  let d: Partial;
  if (isState) d = stateDesign(code, name);
  else if (SCHENGEN[code]) {
    const [ring, local] = SCHENGEN[code];
    d = { family: 'schengen', shape: 'rrect', font: 'sans', w: 80, h: 50, ink: 'black', ink2: 'red', ring, main: local, mainPx: local.length > 10 ? 7.5 : 9.5, foot: 'ENTRY', deco: 'schengen' };
  } else if (OWN[code]) d = OWN[code](code);
  else if (LATIN[code]) {
    const h = hash(`${code}:latin`);
    d = { family: 'latin', shape: 'rrect', font: 'mono', w: 82, h: 46, ink: LATIN_INKS[h % LATIN_INKS.length], top: LATIN[code], topPx: LATIN[code].length > 11 ? 7 : undefined, main: 'ENTRADA', mainPx: 12, foot: 'MIGRACIÓN', num: 'ABCDE'[(h >>> 4) % 5] + num(code, 2), align: 'left' };
  } else d = generic(code, name);
  return { family: d.family ?? (isState ? 'state' : `own:${code}`), align: 'center', mainPx: 12, ...d } as EntryDesign;
}

const WORD_OF = (d: EntryDesign) => (/ENTRADA|ENTRÉE|ENTRY|ARRIV|ADMITTED|MASUK|GİRİŞ|入境|NHẬP|VISIT/i.exec([d.main, d.foot, d.top].join(' '))?.[0] ?? 'ENTRY').toUpperCase();

/** A steady look for one country or state: the same design, tilt and rocking every visit. */
export function entryLook(code: string, name = COUNTRY_NAMES[code] ?? STATE_NAMES[code] ?? code): Pick<EntryStamp, 'design' | 'shape' | 'ink' | 'tilt' | 'heavy' | 'fade' | 'word'> {
  const h = hash(code);
  const g = hash(`${code}:rock`);
  const design = entryDesign(code, name);
  // Tilt ±19°, was ±16° (P129: 15% more randomness).
  return { design, shape: design.shape, ink: design.ink, tilt: ((h >>> 7) % 39) - 19, heavy: g % 360, fade: Math.round((0.35 + ((g >>> 9) % 26) / 100) * 100) / 100, word: WORD_OF(design) };
}

/** The entry stamps for the places you have stamped on one page: one per US state, or per country elsewhere, in a steady order. */
export function entryStampsFor(placeIds: readonly string[]): EntryStamp[] {
  const seen = new Map<string, string>();
  for (const id of placeIds) {
    const loc = placeLocation(id);
    if (loc.type === 'us-state') {
      for (const st of loc.states ?? [loc.code]) seen.set(st, STATE_NAMES[st] ?? st);
    } else {
      for (const c of loc.countries.length ? loc.countries : [loc.code]) if (c !== '???') seen.set(c, COUNTRY_NAMES[c] ?? c);
    }
  }
  // In the order they were first stamped, not by name (owner, 17 Dec 2026: "existing country/state stamps should not move when new stamps
  // are added"): a new country lands after the ones already there, and the layout places each stamp from the ones before it only. P91.
  return [...seen].map(([code, name]) => ({ code, name, ...entryLook(code, name) }));
}

/**
 * Where each stamp lands in the band across the top of the page: four to a row, each pushed a little off its spot so they overlap their
 * neighbours and the page title, as stamped by hand. Steady for each stamp. `width` is the page's inner width in pixels.
 */
/** Height of one row of entry stamps: tall enough that a row only nicks the one above. */
export const ENTRY_ROW = 66;

export function entryLayout(stamps: readonly EntryStamp[], width = 320): { stamps: Array<EntryStamp & { x: number; y: number }>; height: number } {
  // Laid like a real passport page, not a grid (P83: "more organic spacing and more overlap ... and more rotation"). Each stamp follows the
  // one before it; a line holds as many as fit, starts at its own indent and drifts up or down; the next line tucks up under the one before.
  // Owner, 17 Dec 2026: "boxes should not hide text, existing country/state stamps should not move when new stamps are added. Let's have
  // the stamps spill over the right and left border of the box a bit more." So (P91):
  //  - a stamp may press over another's border but never over its words, either way round, allowing for both tilts (textClear);
  //  - each stamp is placed from the stamps before it only, and they come in the order they were stamped, so adding one moves none;
  //  - a stamp may run up to SPILL px past the page's left and right edges.
  const out: Array<EntryStamp & { x: number; y: number }> = [];
  const lo = -SPILL;
  let x = 0, lineTop = 0, lineBottom = 0, first = true;
  stamps.forEach((s) => {
    const h = hash(`${s.code}:spot`);
    const w = s.design?.w ?? 64;
    const hh = s.design?.h ?? 50;
    const hi = width - w + SPILL;
    const newLine = () => { lineTop = Math.max(lineTop + 26, lineBottom - 16 - ((h >>> 3) % 10)); x = lo + 2 + (h % 30); };
    if (first) { x = lo + 6 + (h % 22); first = false; }
    // A stamp that nearly fits ends the line hanging past the right edge, as the first of a line hangs past the left.
    else if (x > hi + w * 0.4) newLine();
    let y = lineTop + ((h >>> 5) % 20);
    let px = Math.min(Math.max(lo, x), hi);
    const me = { w, h: hh, tilt: s.tilt };
    // Slide right along the line, then on to a new line, until no words are covered.
    for (let k = 0; k < 400 && !out.every((o) => textClear(o, { ...me, x: px, y })); k++) {
      px += 4;
      if (px > hi) { lineBottom = Math.max(lineBottom, y + 18); newLine(); px = Math.min(Math.max(lo, x), hi); y = lineTop + ((h >>> 5) % 20); }
      else if (k % 6 === 5) y += 3;
    }
    // The last stamp that fits on a line hangs past the right edge, as the first hangs past the left (decided from this stamp and the ones
    // before it only, so it stays put when more are added).
    if (px + w + 70 > width + SPILL) {
      const r = hi - (h % 5);
      if (r > px && out.every((o) => textClear(o, { ...me, x: r, y }))) px = r;
    }
    out.push({ ...s, x: Math.round(px), y: Math.round(y) });
    lineBottom = Math.max(lineBottom, y + hh);
    // The next one lands anywhere from a 6px gap to 30px over this one's edge (textClear moves it on if that would cover words). Owner,
    // 18 Dec 2026: "they are all just BARELY overlapping with each other so it looks a bit clean still. let's up the randomness by 15%, some
    // can overlap a bit more, some not at all, some a bit more rotated" (P129). Was 6 to 24px over, every time.
    x = px + w - (((h >>> 9) % 37) - 6);
  });
  const bottom = out.reduce((m, o) => Math.max(m, o.y + (o.design?.h ?? 50)), 0);
  return { stamps: out, height: out.length ? bottom + 24 : 0 };
}

/** How far a stamp may run past the page's left and right edges (P91). */
export const SPILL = 14;
/** The share of a stamp's width and height, on each side, that is border with no words on it. */
export const TEXT_INSET = { x: 0.12, y: 0.16 }; // was 0.1 / 0.14: a little more border may be pressed over (P129)

type Box = { x: number; y: number; w: number; h: number; tilt: number };
type Pt = [number, number];
/** The four corners of a stamp turned by its tilt about its centre (as CSS rotates it), inset by (ix, iy) on each side first. */
function corners(b: Box, ix: number, iy: number): Pt[] {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, a = (b.tilt * Math.PI) / 180, c = Math.cos(a), sn = Math.sin(a);
  const hw = b.w / 2 - ix, hh = b.h / 2 - iy;
  return ([[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]] as Pt[]).map(([dx, dy]) => [cx + dx * c - dy * sn, cy + dx * sn + dy * c]);
}
/** Whether two turned rectangles overlap (separating axis test). */
function overlaps(p: Pt[], q: Pt[]): boolean {
  for (const poly of [p, q]) {
    for (let i = 0; i < 4; i++) {
      const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % 4];
      const nx = y2 - y1, ny = x1 - x2;
      const proj = (pts: Pt[]) => pts.map(([x, y]) => x * nx + y * ny);
      const a = proj(p), b = proj(q);
      if (Math.max(...a) <= Math.min(...b) || Math.max(...b) <= Math.min(...a)) return false;
    }
  }
  return true;
}
const asBox = (o: { x: number; y: number; tilt: number; design?: { w: number; h: number }; w?: number; h?: number }): Box => ({ x: o.x, y: o.y, w: o.design?.w ?? o.w ?? 64, h: o.design?.h ?? o.h ?? 50, tilt: o.tilt });
const words = (b: Box) => corners(b, b.w * TEXT_INSET.x, b.h * TEXT_INSET.y);
/** Whether two stamps leave each other's words uncovered: each one's outline misses the other's lettering, both turned by their tilt (P91). */
export function textClear(o: { x: number; y: number; tilt: number; design?: { w: number; h: number }; w?: number; h?: number }, n: Box): boolean {
  const ob = asBox(o);
  return !overlaps(corners(n, 0, 0), words(ob)) && !overlaps(corners(ob, 0, 0), words(n));
}
/** Whether two placed stamps overlap at all (their borders may: P83). */
export function stampsTouch(o: { x: number; y: number; tilt: number; design?: { w: number; h: number } }, n: { x: number; y: number; tilt: number; design?: { w: number; h: number } }): boolean {
  return overlaps(corners(asBox(o), 0, 0), corners(asBox(n), 0, 0));
}

/** The most of any stamp another may cover (share of its area). */
export const STAMP_COVER = 0.32;
/** How much of stamp `o` a stamp at (x, y, w, h) would cover, as a share of the smaller one's area. */
export function coverShare(o: { x: number; y: number; design?: { w: number; h: number } }, x: number, y: number, w: number, h: number): number {
  const ow = o.design?.w ?? 64, oh = o.design?.h ?? 50;
  const ix = Math.max(0, Math.min(o.x + ow, x + w) - Math.max(o.x, x));
  const iy = Math.max(0, Math.min(o.y + oh, y + h) - Math.max(o.y, y));
  return (ix * iy) / Math.min(ow * oh, w * h);
}
