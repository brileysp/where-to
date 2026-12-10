import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PLACE } from '@/lib/places/keys.generated';

// Owner, 7 Dec 2026: "Why would you be measuring from a Center point instead of a boundary?" Andalucía's golf was counted inside a
// 60 km circle around Seville and missed the Costa del Sol. Every place typed region or coastal area is measured inside its official
// outline (scripts/data/region-outlines.json), or is on the listed exceptions with a reason (standard D07).
const OUT: Record<string, { sure: boolean; parts: string[]; wkt: string; areaKm2: number }> = JSON.parse(readFileSync('scripts/data/region-outlines.json', 'utf8'));
const SPEC = JSON.parse(readFileSync('scripts/data/region-outlines-spec.json', 'utf8'));
const PLAN = JSON.parse(readFileSync('scripts/data/region-outline-remeasure-dec07.json', 'utf8'));
const PLAN2 = JSON.parse(readFileSync('scripts/data/region-outline-remeasure-dec07-round2.json', 'utf8'));
// The places typed region or coastal area on 7 Dec 2026.
const REGIONS = ['alaskas-inside-passage', 'algarve', 'amalfi-coast', 'andalucia', 'argentine-lake-district', 'atacama-desert', 'badlands-and-black-hills', 'basque-country', 'bavaria-and-munich', 'bend-and-crater-lake', 'black-forest', 'cape-cod-and-the-islands', 'chamonix-and-french-alps', 'champagne', 'charleston-and-savannah', 'chilean-lake-district', 'colombian-andes', 'colombian-caribbean', 'cornwall', 'cotswolds', 'cusco-and-sacred-valley', 'dalmatian-coast', 'denali-and-the-interior', 'dolomites', 'douro-valley-and-porto', 'ecuadorian-andes', 'el-chalten-and-el-calafate', 'finnish-lapland', 'glacier-and-waterton-lakes', 'great-barrier-reef', 'guilin-and-yangshuo', 'hudson-valley', 'los-cabos', 'marlborough-and-abel-tasman', 'marrakech-and-atlas', 'monterey-and-big-sur', 'napa-and-sonoma', 'nice-and-the-french-riviera', 'northern-tanzania', 'northern-thailand', 'norwegian-fjords', 'palm-springs-and-joshua-tree', 'peruvian-amazon', 'petra-and-wadi-rum', 'phuket-and-krabi', 'piedmont', 'provence', 'puglia', 'quebec-city-and-montreal', 'rajasthan-and-the-golden-triangle', 'red-sea-and-nile', 'rioja', 'riviera-maya', 'samarkand-and-bukhara', 'san-miguel-de-allende-and-guanajuato', 'scottish-highlands-and-isle-of-skye', 'st-andrews-and-fife', 'tbilisi-and-the-caucasus', 'texas-hill-country', 'tierra-del-fuego', 'tokyo-and-kyoto', 'tuscany', 'upper-peninsula', 'vancouver-and-whistler', 'victoria-falls-and-hwange', 'zermatt-and-the-swiss-alps'] as const;

describe('regions and coasts are measured inside their official outline (D07)', () => {
  it('every region or coastal place has an outline or a listed reason for a circle', () => {
    const circles = new Set(Object.keys(SPEC._circles).map((s) => PLACE[s as keyof typeof PLACE]));
    const missing = REGIONS.filter((s) => !OUT[PLACE[s]] && !circles.has(PLACE[s]));
    expect(missing).toEqual([]);
  });
  it('every outline is a real shape with an area and names its sources', () => {
    for (const [k, o] of Object.entries(OUT)) {
      expect(o.wkt.startsWith('POLYGON') || o.wkt.startsWith('MULTIPOLYGON'), k).toBe(true);
      expect(o.areaKm2, k).toBeGreaterThan(50);
      expect(o.parts.length, k).toBeGreaterThan(0);
    }
  });
  it('Andalucía is Andalucía, not a circle round Seville: its golf now counts the Costa del Sol', () => {
    expect(OUT[PLACE.andalucia].areaKm2).toBeGreaterThan(80000);
    const golf = PLAN.changes.find((c: { pid: string; col: string }) => c.pid === PLACE.andalucia && c.col === 'golfCourses');
    expect(golf.before).toBe(9);
    expect(golf.after).toBeGreaterThanOrEqual(50);
    expect(PLAN.changes.some((c: { pid: string; col: string; after: number }) => c.pid === PLACE.andalucia && c.col === 'bucketListCourses' && c.after === 9)).toBe(true);
  });
  it('a small place loses what was only inside the old circle (Cotswolds no longer counts Bath, Cheltenham and Oxford)', () => {
    const golf = PLAN.changes.find((c: { pid: string; col: string }) => c.pid === PLACE.cotswolds && c.col === 'golfCourses');
    expect(golf.after).toBeLessThan(40);
  });
  // Owner, 7 Dec 2026, the folk boundary: "gateway cities should still count. st george is not IN zion but its where people stay ... if the
  // place is excluded on a border technically, keep it in, but if it's excluded because it really doesn't belong or belongs to a different
  // place, take it out." Her answers on the review page decided each town below.
  it('gateway towns people treat as part of the place are inside', () => {
    const inside: Array<[string, string, number, number]> = [
      [PLACE['chilean-lake-district'], 'Pucón', -39.282, -71.954], [PLACE['rajasthan-and-the-golden-triangle'], 'New Delhi', 28.6139, 77.209],
      [PLACE['zermatt-and-the-swiss-alps'], 'Interlaken', 46.686, 7.863], [PLACE['amalfi-coast'], 'Sorrento', 40.626, 14.376],
      [PLACE['amalfi-coast'], 'Capri', 40.551, 14.243], [PLACE['black-forest'], 'Freiburg', 47.995, 7.85], [PLACE.rioja, 'Laguardia', 42.553, -2.585],
      [PLACE['st-andrews-and-fife'], 'Carnoustie', 56.501, -2.715], [PLACE.puglia, 'Matera', 40.666, 16.604], [PLACE['riviera-maya'], 'Cozumel', 20.51, -86.95],
      [PLACE.cotswolds, 'Stratford-upon-Avon', 52.192, -1.708], [PLACE.provence, 'Nîmes', 43.837, 4.36], [PLACE['nice-and-the-french-riviera'], 'Saint-Raphaël', 43.425, 6.768],
      [PLACE['chamonix-and-french-alps'], 'Courmayeur', 45.791, 6.972], [PLACE['san-miguel-de-allende-and-guanajuato'], 'Dolores Hidalgo', 21.156, -100.933],
      [PLACE['western-fjords'], 'Preikestolen', 58.986, 6.19], [PLACE['western-fjords'], 'Geiranger', 62.101, 7.206], [PLACE['western-fjords'], 'Bergen', 60.39, 5.32],
    ];
    expect(inside.filter(([k, , la, lo]) => !inOutline(OUT[k].wkt, la, lo)).map(([, n]) => n)).toEqual([]);
  });
  it('the recount with her answers: Carnoustie makes Fife a two-venue place, Vesuvius leaves the Amalfi Coast, whisky as she decided', () => {
    const after = (pid: string, col: string) => PLAN2.changes.find((c: { pid: string; col: string }) => c.pid === pid && c.col === col)?.after;
    expect(after(PLACE['st-andrews-and-fife'], 'bucketListCourses')).toBe(10);
    expect(after(PLACE['amalfi-coast'], 'volcanicLandscapes')).toBe(0);
    expect(after(PLACE['scottish-highlands-and-isle-of-skye'], 'whiskyCulture')).toBe(10);
    expect(after(PLACE['st-andrews-and-fife'], 'whiskyCulture')).toBe(6);
    expect(PLAN2.holds).toEqual([]);
  });
  // Round 5, her boundary-audit answers (8 Dec 2026): aud-bf, aud-rm, aud-tdf, aud-kaik, aud-cusco, aud-chiloe, aud-hl, aud-swiss,
  // aud-basque, aud-nice ("i dont think i ever decided to keep san tropez out of french riviera"), and the Quebec scope she confirmed.
  it('the places she added back after the boundary audit are inside', () => {
    const inside: Array<[string, string, number, number]> = [
      [PLACE['black-forest'], 'Europa-Park', 48.266, 7.722], [PLACE['riviera-maya'], 'Cancún', 21.161, -86.851], [PLACE['riviera-maya'], 'Isla Mujeres', 21.232, -86.731],
      [PLACE['riviera-maya'], 'Holbox', 21.522, -87.379], [PLACE['tierra-del-fuego'], 'Puerto Williams', -54.934, -67.606], [PLACE['marlborough-and-abel-tasman'], 'Kaikōura', -42.4, 173.68],
      [PLACE['cusco-and-sacred-valley'], 'Vinicunca', -13.869, -71.303], [PLACE['chilean-lake-district'], 'Castro', -42.48, -73.762], [PLACE['scottish-highlands-and-isle-of-skye'], 'Aviemore', 57.195, -3.825],
      [PLACE['scottish-highlands-and-isle-of-skye'], 'Pitlochry', 56.703, -3.735], [PLACE['scottish-highlands-and-isle-of-skye'], 'Oban', 56.415, -5.472], [PLACE['zermatt-and-the-swiss-alps'], 'St. Moritz', 46.498, 9.839],
      [PLACE['zermatt-and-the-swiss-alps'], 'Andermatt', 46.636, 8.594], [PLACE['basque-country'], 'Biarritz', 43.483, -1.559], [PLACE['nice-and-the-french-riviera'], 'Saint-Tropez', 43.27, 6.64],
      [PLACE['quebec-city-and-montreal'], 'Tadoussac', 48.146, -69.716],
      // Round 6 (9 Dec 2026, answers aud-cots and aud-cabos-barriles, given in chat: "yes to all 3 of your recs").
      [PLACE.cotswolds, 'Cirencester', 51.718, -1.968], [PLACE.cotswolds, 'Stroud', 51.745, -2.218],
      [PLACE['los-cabos'], 'Los Barriles', 23.682, -109.699], [PLACE['los-cabos'], 'Buena Vista', 23.656, -109.703],
    ];
    expect(inside.filter(([k, , la, lo]) => !inOutline(OUT[k].wkt, la, lo)).map(([, n]) => n)).toEqual([]);
  });
  it('what she kept out after the boundary audit stays outside', () => {
    const outside: Array<[string, string, number, number]> = [
      [PLACE['monterey-and-big-sur'], 'Santa Cruz (Steamer Lane)', 36.951, -122.026], [PLACE['los-cabos'], 'La Ventana', 24.05, -109.99],
      [PLACE['chamonix-and-french-alps'], 'Grenoble', 45.188, 5.724], [PLACE['nice-and-the-french-riviera'], 'Hyères', 43.12, 6.13],
      [PLACE.tuscany, 'Cinque Terre (Vernazza)', 44.135, 9.684], [PLACE.dolomites, 'Bormio', 46.467, 10.371],
    ];
    expect(outside.filter(([k, , la, lo]) => inOutline(OUT[k].wkt, la, lo)).map(([, n]) => n)).toEqual([]);
  });
  it('towns that belong to another place stay outside', () => {
    const outside: Array<[string, string, number, number]> = [
      [PLACE['amalfi-coast'], 'Vesuvius', 40.821, 14.426], [PLACE['amalfi-coast'], 'Pompeii', 40.749, 14.485], [PLACE['st-andrews-and-fife'], 'Edinburgh', 55.953, -3.189],
      [PLACE['bavaria-and-munich'], 'Salzburg', 47.8, 13.04], [PLACE['chamonix-and-french-alps'], 'Aosta', 45.737, 7.317], [PLACE['zermatt-and-the-swiss-alps'], 'Aosta', 45.737, 7.317],
      [PLACE['nice-and-the-french-riviera'], 'Sanremo', 43.817, 7.776], [PLACE.cotswolds, 'Oxford', 51.752, -1.258], [PLACE.rioja, 'Vitoria', 42.847, -2.672],
      [PLACE['western-fjords'], 'Molde', 62.737, 7.16], [PLACE['western-fjords'], 'Kristiansund', 63.11, 7.73], [PLACE['western-fjords'], 'Lofoten (Svolvær)', 68.234, 14.568],
    ];
    expect(outside.filter(([k, , la, lo]) => inOutline(OUT[k].wkt, la, lo)).map(([, n]) => n)).toEqual([]);
  });
});

/** Point in a WKT polygon or multipolygon (even-odd rule over every ring, so holes count as outside). */
function inOutline(wkt: string, lat: number, lon: number): boolean {
  let inside = false;
  for (const ring of wkt.match(/\(([-\d. ,]+)\)/g) ?? []) {
    const pts = ring.slice(1, -1).split(',').map((p) => p.trim().split(/\s+/).map(Number));
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i]; const [xj, yj] = pts[j];
      if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}
