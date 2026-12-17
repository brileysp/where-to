'use client';

import { useEffect, useState } from 'react';
import { REGION_KEYS, REGION_LABELS, allRegions, type RegionKey } from '@/lib/onboarding/regions';
import type { MapShape } from '@/lib/onboarding/world-map-data';

const COLORS: Record<RegionKey, string> = {
  can: 'var(--rg-can)', us: 'var(--rg-us)', mca: 'var(--rg-mca)', sa: 'var(--rg-sa)', eu: 'var(--rg-eu)', af: 'var(--rg-af)', as: 'var(--rg-as)', oc: 'var(--rg-oc)', an: 'var(--rg-an)',
};

/** The map is 720 by 284, longitude -180 to 180 across, latitude 84 to -58 down (world-map-data.ts). */
const pt = ([lon, lat]: [number, number]) => `${((lon + 180) * 2).toFixed(1)},${((84 - lat) * 2).toFixed(1)}`;
const poly = (pts: [number, number][]) => pts.map(pt).join(' ');

/**
 * The nine parts are cut from the map's six shapes with these outlines, drawn roughly along the real borders (good enough at 2 px a degree):
 * Canada north of the US line (the 49th parallel, the Great Lakes, Maine, the Alaska panhandle), Mexico south of the Rio Grande line, and the
 * Caribbean side of Central America north of the Panama-Colombia line. Greenland is no part of any choice, so it is drawn grey (owner,
 * 16 Dec 2026: "make sure greenland gray. darker gray than the 'unpicked' color").
 */
const CUTS: { key: RegionKey | 'gl'; shape: MapShape; pts: [number, number][] }[] = [
  { key: 'can', shape: 'na', pts: [[-141, 84], [-5, 84], [-5, 40], [-66.9, 44.6], [-67.8, 45.6], [-67.8, 47.1], [-69.2, 47.4], [-70.6, 45.4], [-71.5, 45], [-74.7, 45], [-76.3, 44.1], [-79.1, 43.4], [-79, 42.6], [-82.4, 42], [-82.5, 43], [-82.4, 45.3], [-84.1, 46.5], [-88.4, 48.3], [-89.6, 48], [-90, 48.1], [-95.2, 49], [-123.3, 49], [-123.2, 48.2], [-130, 48], [-130, 54.7], [-130, 55.9], [-131.8, 56.6], [-135, 59.6], [-137.5, 59], [-139, 60.3], [-141, 60.3]] },
  { key: 'mca', shape: 'na', pts: [[-130, 32.5], [-117.1, 32.5], [-114.7, 32.7], [-111, 31.3], [-108.2, 31.3], [-108.2, 31.8], [-106.5, 31.8], [-104.5, 29.6], [-103, 29], [-101.4, 29.8], [-99.5, 27.5], [-97.1, 25.9], [-90, 24], [-60, 23], [-60, 0], [-130, 0]] },
  { key: 'gl', shape: 'na', pts: [[-62, 84], [-61.5, 82], [-68, 80], [-73.5, 78.3], [-70, 76.5], [-62, 75], [-58, 72], [-55, 68], [-50, 62], [-44, 59], [-10, 59], [-10, 84]] },
  { key: 'mca', shape: 'csa', pts: [[-120, 40], [-55, 40], [-55, 12.2], [-70.3, 12.2], [-71.3, 11], [-75.5, 10.5], [-77.4, 8.7], [-77.9, 7.2], [-80, 5], [-120, 5]] },
];
/** Each shape's own part where no cut covers it. */
const BASE: Record<MapShape, RegionKey> = { na: 'us', csa: 'sa', eu: 'eu', af: 'af', as: 'as', oc: 'oc' };
/** Left edge of the map: Alaska's west tip, so Russia's corner past the date line is trimmed (owner, 16 Dec 2026). */
const LEFT = 16;
const withoutChukotka = (d: string) => d.split('M').filter(Boolean).filter((sub) => sub.match(/-?[\d.]+(?=,)/g)!.some((x) => Number(x) > 25)).map((sub) => `M${sub}`).join('');

/**
 * "Where in the world": the map split into the same nine parts as "Where have you been?", with one pill for each (owner, 16 Dec 2026: "let's do
 * b"). All on to start. Tapping a shape or its pill turns that part off (grey) and hides its places; "All" turns everything back on. At least
 * one stays on. Antarctica has no shape, only its pill. `on` is the list of parts that are on; an empty list means all.
 */
export function ContinentPicker({ on, onChange, onKeepOne }: { on: readonly RegionKey[]; onChange: (next: RegionKey[]) => void; onKeepOne?: () => void }) {
  const [map, setMap] = useState<{ paths: Record<MapShape, string>; w: number; h: number } | null>(null);
  useEffect(() => {
    let live = true;
    import('@/lib/onboarding/world-map-data').then((m) => { if (live) setMap({ paths: { ...m.REGION_PATHS, as: withoutChukotka(m.REGION_PATHS.as) }, w: m.MAP_WIDTH, h: m.MAP_HEIGHT }); });
    return () => { live = false; };
  }, []);
  const all = allRegions(on);
  const current: RegionKey[] = all ? [...REGION_KEYS] : REGION_KEYS.filter((k) => on.includes(k));
  const isOn = (k: RegionKey) => current.includes(k);

  function toggle(k: RegionKey) {
    if (isOn(k)) {
      if (current.length === 1) { onKeepOne?.(); return; }
      onChange(current.filter((x) => x !== k));
    } else onChange(REGION_KEYS.filter((x) => isOn(x) || x === k));
  }
  const fill = (k: RegionKey) => (isOn(k) ? COLORS[k] : 'var(--rg-off)');
  const shape = (d: string, k: RegionKey, clip?: string) => (
    <path d={d} clipPath={clip ? `url(#${clip})` : undefined} fill={fill(k)} stroke={fill(k)} strokeWidth=".7" strokeLinejoin="round" onClick={() => toggle(k)}>
      <title>{REGION_LABELS[k]}</title>
    </path>
  );

  return (
    <div className="lq-cont">
      <div className="lq-mapbox">
        {map ? (
          <svg viewBox={`${LEFT} 0 ${map.w - LEFT} ${map.h}`} role="img" aria-label="World map of the parts of the world. Tap a part to turn it off or on.">
            <defs>
              {CUTS.map((c, i) => (
                <clipPath key={i} id={`rg-cut-${i}`}><polygon points={poly(c.pts)} /></clipPath>
              ))}
            </defs>
            {(Object.keys(BASE) as MapShape[]).map((s) => (
              <g key={s}>
                {shape(map.paths[s], BASE[s])}
                {CUTS.map((c, i) => (c.shape !== s ? null : c.key === 'gl' ? (
                  <path key={i} d={map.paths[s]} clipPath={`url(#rg-cut-${i})`} className="rg-gl" fill="var(--rg-gl)" stroke="var(--rg-gl)" strokeWidth=".7" strokeLinejoin="round"><title>Greenland</title></path>
                ) : (
                  <g key={i}>{shape(map.paths[s], c.key, `rg-cut-${i}`)}</g>
                )))}
              </g>
            ))}
          </svg>
        ) : (
          <div className="lq-mapph" aria-hidden="true" />
        )}
      </div>
      <div className="lq-seg" style={{ marginTop: 8 }}>
        <button type="button" className={`lq-tp sm${all ? ' on' : ''}`} aria-pressed={all} onClick={() => onChange([])}>All</button>
        {REGION_KEYS.map((k) => (
          <button key={k} type="button" className={`lq-tp reg${isOn(k) ? ' on' : ''}`} aria-pressed={isOn(k)} onClick={() => toggle(k)}>
            <i style={{ background: fill(k) }} />
            {REGION_LABELS[k]}
          </button>
        ))}
      </div>
      {/* No "7 of 9 on" count under the pills (owner, 17 Dec 2026: "Where in the world: remove the \u201c7 of 9 on\u201d", P95). */}
    </div>
  );
}
