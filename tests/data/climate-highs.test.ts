import { describe, expect, it } from 'vitest';
import { PLACE } from '@/lib/places/keys.generated';
import { bandHighs } from '@/lib/places/climate-highs';
import { bandFromHighF } from '@/lib/scoring/destinations';

/** Standard S15 (owner, 5 Dec 2026, "do your rec"): the weather band reads highs from where most visitors are. */
describe('weather-band highs come from where visitors are (S15)', () => {
  const aqaba = [70, 73, 80, 89, 98, 104, 106, 106, 102, 93, 82, 72];
  const mbombela = [84, 84, 82, 81, 77, 73, 73, 77, 81, 81, 81, 82];
  it('Petra & Wadi Rum uses Wadi Musa, not Aqaba: July 86, not 106', () => {
    expect(bandHighs(PLACE['petra-and-wadi-rum'], aqaba)![6]).toBe(86);
  });
  it('Kruger uses Skukuza, not Mbombela: January is Hot', () => {
    const h = bandHighs(PLACE['kruger-and-sabi-sands'], mbombela)!;
    expect(bandFromHighF(h[0])).toBe('hot');
    expect(bandFromHighF(mbombela[0])).toBe('warm');
  });
  it('every other place keeps its climate-table highs', () => {
    const t = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    expect(bandHighs(PLACE['south-luangwa'], t)).toBe(t);
  });
});
