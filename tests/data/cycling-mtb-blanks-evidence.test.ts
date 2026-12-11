import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { PLACE } from '@/lib/places/keys.generated';

// Research of 10 Dec 2026 (decision bug7-mtb-research, Bug Check Three): the five Cycling columns that came from Mountain Biking, filled only where
// they were blank, with the 28 Oct Mountain Biking method counted inside each place's outline (standard D07). Draft only: nothing is saved until the
// owner approves on the review page.
type Row = Record<string, unknown> & { place: string; area: string; evidence: Record<string, string>; counts: Record<string, unknown> };
const root = join(__dirname, '..', '..');
const evidence = JSON.parse(readFileSync(join(root, 'docs/evidence/cycling-mtb-blanks-evidence-dec10.json'), 'utf8')) as Record<string, Row>;
const draft = JSON.parse(readFileSync(join(root, 'scripts/data/cycling-mtb-blanks-draft-dec10.json'), 'utf8')) as Record<string, Record<string, number>>;
const COLUMNS = ['easyFlowTrails', 'liftServedParks', 'bikepackingRoutes', 'mtbBikeRental', 'mtbEBikeRental'];
const countTier = (n: number) => (n === 0 ? 0 : n === 1 ? 2 : n <= 3 ? 3 : n <= 6 ? 4 : n <= 10 ? 6 : n <= 20 ? 8 : 10);
const kmTier = (k: number) => (k <= 0 ? 0 : k < 20 ? 2 : k < 50 ? 4 : k < 150 ? 6 : k <= 400 ? 8 : 10);
const routeTier = (n: number) => (n === 0 ? 0 : n === 1 ? 7 : n <= 3 ? 8 : n <= 6 ? 9 : 10);
const liftTier = (n: number) => (n === 0 ? 0 : n === 1 ? 4 : n <= 3 ? 6 : n <= 6 ? 8 : n <= 10 ? 9 : 10);
const ebikeTier = (n: number) => (n === 0 ? 0 : n === 1 ? 2 : n <= 3 ? 4 : n <= 6 ? 6 : n <= 10 ? 8 : 10);
const num = (text: string, re: RegExp) => Number(re.exec(text)?.[1]);
const rows = Object.entries(evidence);

describe('Cycling mountain-bike columns, blanks researched 10 Dec 2026', () => {
  it('has an evidence line for every blank cell it covers, and left-blank cells say so', () => {
    expect(rows.length).toBeGreaterThan(100);
    for (const [place, row] of rows) {
      expect(Object.keys(row.evidence).length, place).toBeGreaterThan(0);
      for (const [col, line] of Object.entries(row.evidence)) {
        expect(COLUMNS, `${place} ${col}`).toContain(col);
        expect(line.length, `${place} ${col}`).toBeGreaterThan(40);
        if (row[col] === undefined) expect(line, `${place} ${col}`).toMatch(/^Left blank/);
        else expect(line, `${place} ${col}`).not.toMatch(/^Left blank/);
      }
    }
  });
  it('matches the draft values file exactly', () => {
    expect(Object.keys(draft).sort()).toEqual(Object.keys(evidence).sort());
    for (const [place, row] of rows) for (const col of COLUMNS) expect(draft[place][col] ?? null, `${place} ${col}`).toEqual(row[col] ?? null);
  });
  it('says which area was counted, and never uses a circle for a whole country, island or state (S08, D07)', () => {
    for (const [place, row] of rows) {
      for (const line of Object.values(row.evidence)) expect(line, place).toMatch(/inside (the place's|a 35 km circle)|No gondolas|lift\(s\) open to bikes/);
    }
    for (const p of [PLACE.iceland, PLACE['nova-scotia'], PLACE['vancouver-island'], PLACE.wales, PLACE.taiwan]) expect(evidence[p].area, p).toBe('whole outline');
  });
  it('ratings follow the stated tiers, read back from the evidence text', () => {
    for (const [place, row] of rows) {
      const e = row.evidence;
      if (row.easyFlowTrails !== undefined) expect(row.easyFlowTrails, `${place} flow`).toBe(kmTier(num(e.easyFlowTrails, /^(\d+) km of easy/)));
      if (row.bikepackingRoutes !== undefined) expect(row.bikepackingRoutes, `${place} routes`).toBe(routeTier(num(e.bikepackingRoutes, /^(\d+) mountain-bike route/)));
      if (row.liftServedParks !== undefined) expect(row.liftServedParks, `${place} lifts`).toBe(e.liftServedParks.startsWith('No gondolas') ? 0 : liftTier(num(e.liftServedParks, /^(\d+) lift\(s\)/)));
      if (row.mtbBikeRental !== undefined) expect(row.mtbBikeRental, `${place} rental`).toBe(countTier(num(e.mtbBikeRental, /^(\d+) bike rental/)));
      if (row.mtbEBikeRental !== undefined) expect(row.mtbEBikeRental, `${place} e-bike`).toBe(ebikeTier(num(e.mtbEBikeRental, /^(\d+) rental business/)));
    }
  });
  it('thin mapping stays blank: trail columns need 20 km of graded trail (a mapped long route still counts), rental needs a rental or 5 mapped bike businesses', () => {
    for (const [place, row] of rows) {
      const km = Object.values(row.counts.kmByGrade as Record<string, number>).reduce((a, b) => a + b, 0);
      const second = (row.counts.secondSource as string[] | undefined) ?? [];
      if (row.easyFlowTrails !== undefined && !second.includes('easyFlowTrails')) expect(km, place).toBeGreaterThanOrEqual(20);
      if (row.bikepackingRoutes !== undefined && !second.includes('bikepackingRoutes')) expect(km >= 20 || (row.counts.routes150km as number) > 0, place).toBe(true);
      // S17: a 0 needs either a map that is not empty, or a search that confirms no rental exists.
      if (row.mtbBikeRental === 0 && !((row.counts.secondSource as string[] | undefined) ?? []).includes('mtbBikeRental')) expect(row.counts.bikeBusinessesAll as number, place).toBeGreaterThanOrEqual(5);
    }
  });
  it('a second source fills only cells the map left thin, and quotes an official or route page with a confidence tag', () => {
    let used = 0;
    for (const [place, row] of rows) {
      const km = Object.values(row.counts.kmByGrade as Record<string, number>).reduce((a, b) => a + b, 0);
      for (const col of (row.counts.secondSource as string[] | undefined) ?? []) {
        used++;
        if (col === 'mtbBikeRental' || col === 'mtbEBikeRental') expect(row.counts.bikeBusinessesAll as number, `${place} ${col}`).toBeLessThan(5);
        else expect(km, `${place} ${col}`).toBeLessThan(20);
        expect(row.evidence[col], `${place} ${col}`).toMatch(/Source \((high|medium) confidence\): https?:\/\//);
      }
    }
    expect(used).toBeGreaterThanOrEqual(15);
    expect(evidence[PLACE['acadia-national-park']].easyFlowTrails).toBe(6);
    expect(evidence[PLACE.rwanda].bikepackingRoutes).toBe(7);
    expect(evidence[PLACE['death-valley-national-park']].bikepackingRoutes).toBe(8);
  });
  it('rental is 0 where a search confirms no bike rental exists, even with an empty map (S17: Papua New Guinea, answer mtb-zero)', () => {
    for (const p of [PLACE['papua-new-guinea'], PLACE['falkland-islands']]) {
      expect(evidence[p].mtbBikeRental, p).toBe(0);
      expect(evidence[p].evidence.mtbBikeRental, p).toMatch(/^0 bike rental.*Source \((high|medium) confidence\): https?:\/\//);
    }
  });
  it('a lift-served 0 comes only from no lifts mapped at all, or a named source saying bikes are not carried', () => {
    for (const [place, row] of rows) {
      if (row.liftServedParks !== 0) continue;
      const line = row.evidence.liftServedParks;
      if ((row.counts.mappedLifts as number) > 0) expect(line, place).toMatch(/Source \((high|medium) confidence\): https?:\/\//);
      else expect(line, place).toMatch(/No gondolas, chairlifts or cable cars are mapped/);
    }
  });
  it('leaves rental blank where a bike rental listing means a motorbike (Rajasthan, Phuket, Bangkok), never a count of motorbike shops', () => {
    for (const p of [PLACE['rajasthan-and-the-golden-triangle'], PLACE['phuket-and-krabi'], PLACE.bangkok]) {
      expect(evidence[p].mtbBikeRental, p).toBeUndefined();
      expect(evidence[p].evidence.mtbBikeRental, p).toMatch(/^Left blank: here a bike rental listing almost always means a motorbike/);
    }
  });
  it('keeps the hand-checked bike parks found on resort pages', () => {
    const want: Record<string, number> = { [PLACE['bend-and-crater-lake']]: 6, [PLACE['vancouver-island']]: 4, [PLACE.iceland]: 4, [PLACE['nova-scotia']]: 4, [PLACE['great-smoky-mountains']]: 4, [PLACE['chilean-lake-district']]: 4, [PLACE['palm-springs-and-joshua-tree']]: 0, [PLACE.budapest]: 0, [PLACE.madeira]: 4 };
    for (const [place, v] of Object.entries(want)) expect(evidence[place].liftServedParks, place).toBe(v);
  });
});
