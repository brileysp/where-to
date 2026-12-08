import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PLACE } from '@/lib/places/keys.generated';

// Owner, 7 Dec 2026: "Why would you be measuring from a Center point instead of a boundary?" Andalucía's golf was counted inside a
// 60 km circle around Seville and missed the Costa del Sol. Every place typed region or coastal area is measured inside its official
// outline (scripts/data/region-outlines.json), or is on the listed exceptions with a reason (standard D07).
const OUT: Record<string, { sure: boolean; parts: string[]; wkt: string; areaKm2: number }> = JSON.parse(readFileSync('scripts/data/region-outlines.json', 'utf8'));
const SPEC = JSON.parse(readFileSync('scripts/data/region-outlines-spec.json', 'utf8'));
const PLAN = JSON.parse(readFileSync('scripts/data/region-outline-remeasure-dec07.json', 'utf8'));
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
});
