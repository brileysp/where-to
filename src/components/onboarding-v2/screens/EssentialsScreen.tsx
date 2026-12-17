import { useState } from 'react';
import '@/components/results/results.css';
import { useUnitText } from '@/components/UnitsProvider';
import { SummaryRow } from '../SummaryRow';
import { bandText, continentsText } from '../live/TripSheet';
import { CareAccordion } from '../CareAccordion';
import { KIDS_ITEM, KidsAges } from '../KidsAges';
import { ContinentPicker } from '../live/ContinentPicker';
import { PeakScale } from '../live/PeakScale';
import { PlaceTypePicker } from '../live/PlaceTypePicker';
import { DEFAULT_PEAK, PEAK_NAMES, PEAK_TITLE } from '@/lib/onboarding/peak';
import { ALL_PLACE_TYPES, allPlaceTypes, placeTypesText } from '@/lib/onboarding/place-types';
import { COMPANIONS, bandDims, bandTitle, isNarrowed, type Bands, type CareItem, type CareState } from '@/lib/onboarding/care';
import { REGION_KEYS, allRegions, type RegionKey } from '@/lib/onboarding/regions';

export interface CareHandlers {
  scope: 'trip' | 'dna';
  care: CareState;
  bands: Bands;
  open: boolean;
  tiles: string[];
  bare?: boolean;
  onOpen: () => void;
  onTile: (key: string) => void;
  onBandChoice: (dim: string, band: string) => void;
  onBandReset: (dim: string) => void;
  onOption: (item: CareItem, option: string) => void;
  onFirm: (key: string, firm: boolean) => void;
  onClear: (key: string) => void;
}

/** The helper line under a Basics row. It said "Everything is on" even when some were off (owner saw it with Budget narrowed, 4 Dec 2026). */
export function basicsHint(narrowed: boolean, what: string, all = 'Everything'): string {
  return narrowed ? `Tap ${what} to turn it on or off.` : `${all} is on. Tap ${what} to leave it out.`;
}

/** Kinds of place only sink places now (S21), so the hint no longer says "leave it out" (owner, 17 Dec 2026: "keep it simple, Everything it on, tap to tighten your list"). */
export const KINDS_HINT = 'Everything is on. Tap to tighten your list.';

const WEATHER_HINT = 'Daily highs: Cold under 50°F · Cool 50 to 69 · Warm 70 to 84 · Hot 85 and up';

/**
 * "The basics" (spec 4.6), reworked on 23 Nov 2026 (owner picks): every setting is a quiet row that reads "Any" until something is left out and opens on tap (budget, climate, continents and place types start with everything on), so a
 * screen of filled pills no longer looks like a screen of choices. Budget and Climate start open because they change the list the most; the rest follow in order of
 * how much they change it. One button at the bottom.
 */
export function EssentialsScreen({ who, bands, continents, placeTypes, peak, last, onBand, onPeak, onWho, onContinents, onPlaceTypes, careProps, onContinue }: { who: string[]; bands: Bands; continents: RegionKey[]; placeTypes: string[]; peak: number; last: boolean; onBand: (dim: string, band: string) => void; onPeak: (step: number) => void; onWho: (k: string) => void; onContinents: (next: RegionKey[]) => void; onPlaceTypes: (next: string[]) => void; careProps: CareHandlers; onContinue: () => void }) {
  const unitText = useUnitText();
  // Where in the world and What kind of place also start open (owner, 30 Nov 2026).
  const [open, setOpen] = useState<string[]>(['budget', 'weather', 'where', 'kind']);
  const [rulesOpen, setRulesOpen] = useState(false);
  const toggle = (k: string) => setOpen((o) => (o.includes(k) ? o.filter((x) => x !== k) : [...o, k]));
  const bandRow = (dim: 'budget' | 'weather') => {
    const d = bandDims().find((x) => x.key === dim)!;
    const set = bands[dim] ?? [];
    return (
      <SummaryRow key={dim} title={bandTitle(d)} value={bandText(bands, dim, 'Any')} short={isNarrowed(bands, dim) ? `${set.length} of ${d.bands.length}` : undefined} set={isNarrowed(bands, dim)} open={open.includes(dim)} onToggle={() => toggle(dim)}>
        {/* P95 (owner, 17 Dec 2026: "\u201ceverything is on, tap one to leave it out\u201d appears both before and after the buttons. Let's make it always
            before. The climate rules can be kept in a tooltip like the cost range rules on the costs tab."). */}
        <div className="ob2-hintrow">
          <p className="ob2-sub small" style={{ margin: 0 }}>{basicsHint(isNarrowed(bands, dim), 'one')}</p>
          {dim === 'weather' && (
            <button type="button" className={`cost-key-toggle${rulesOpen ? ' active' : ''}`} aria-expanded={rulesOpen} aria-label="What do Cold, Cool, Warm and Hot mean?" onClick={() => setRulesOpen((v) => !v)}>
              i
            </button>
          )}
        </div>
        {dim === 'weather' && rulesOpen && <div className="cost-key-text" style={{ margin: '0 0 6px' }}>{unitText(WEATHER_HINT)}</div>}
        <div className="ob2-otp">
          {d.bands.map((b) => (
            <button key={b.key} type="button" className={`ob2-opill soft ${set.includes(b.key) ? 'on' : ''}`} aria-pressed={set.includes(b.key)} onClick={() => onBand(dim, b.key)}>
              {b.label}
            </button>
          ))}
        </div>
      </SummaryRow>
    );
  };
  const typesOn = !allPlaceTypes(placeTypes);
  return (
    <>
      <div className="ob2-scr">
        <h2>The basics</h2>
        {bandRow('budget')}
        {bandRow('weather')}
        <SummaryRow title="Regions" value={continentsText(continents)} short={allRegions(continents) ? undefined : `${continents.length} of ${REGION_KEYS.length}`} set={!allRegions(continents)} open={open.includes('where')} onToggle={() => toggle('where')}>
          <p className="ob2-sub small" style={{ margin: '0 0 6px' }}>{basicsHint(!allRegions(continents), 'a region', 'Everywhere')}</p>
          <ContinentPicker on={continents} onChange={onContinents} />
        </SummaryRow>
        <SummaryRow title="What kind of place" value={placeTypesText(placeTypes)} short={typesOn ? `${placeTypes.length} of ${ALL_PLACE_TYPES.length}` : undefined} set={typesOn} open={open.includes('kind')} onToggle={() => toggle('kind')}>
          <p className="ob2-sub small" style={{ margin: '0 0 6px' }}>{typesOn ? basicsHint(true, 'a kind') : KINDS_HINT}</p>
          <PlaceTypePicker on={placeTypes} onChange={onPlaceTypes} />
        </SummaryRow>
        <SummaryRow title={PEAK_TITLE} value={PEAK_NAMES[peak] ?? PEAK_NAMES[DEFAULT_PEAK]} set={peak !== DEFAULT_PEAK} open={open.includes('peak')} onToggle={() => toggle('peak')}>
          <PeakScale value={peak} onChange={onPeak} />
        </SummaryRow>
        <SummaryRow title="Who’s going" value={who.length ? who.map((k) => COMPANIONS.find((c) => c.key === k)?.label ?? k).join(', ') : 'Anyone'} short={who.length > 1 ? `${who.length} picked` : undefined} set={who.length > 0} open={open.includes('who')} onToggle={() => toggle('who')}>
          <div className="ob2-otp">
            {COMPANIONS.map((c) => (
              <button key={c.key} type="button" className={`ob2-opill soft ${who.includes(c.key) ? 'on' : ''}`} aria-pressed={who.includes(c.key)} onClick={() => onWho(c.key)}>
                {c.label}
              </button>
            ))}
          </div>
          {who.includes('kids') && <KidsAges ages={careProps.care.kids?.o ?? []} onToggle={(o) => careProps.onOption(KIDS_ITEM, o)} />}
          <div className="ob2-fine" style={{ margin: '6px 0 0' }}>Select all that apply.</div>
        </SummaryRow>
        <CareAccordion {...careProps} />
      </div>
      <div className="ob2-foot">
        <button type="button" className="ob2-btn" onClick={onContinue}>
          {last ? 'Show my places' : 'Continue'}
        </button>
      </div>
    </>
  );
}
