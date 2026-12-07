import { useUnitText } from '@/components/UnitsProvider';
import { useEffect, useRef, useState } from 'react';
import { MONTH_NAMES, MONTH_SHORT, SLIDERS } from '@/lib/scoring/constants';
import { matchLabel, barColor, smoothedMonthlyDisplay, adjustedScoreForMonth, styleAdjustedScore, effectiveWeights } from '@/lib/scoring/rank';
import type { InterestFactors, PlaceAdjust, SelectedBands, SelectedStyles } from '@/lib/scoring/rank';
import { CARE_NOTE_KEY } from '@/lib/onboarding/care-match';
import type { PlaceNote } from '@/lib/onboarding/live-factors';
import { topInterestChips } from '@/lib/scoring/breakdown';
import { tripPills } from '@/lib/scoring/matchExplainer';
import { personalScore } from '@/lib/scoring/personalMatch';
import { isSliderNA } from '@/lib/scoring/destinations';
import type { ScoredDestination } from '@/lib/scoring/types';
import { InterestChip, shortInterestLabel } from './InterestChip';
import { prefersReducedMotion } from './useResortDemo';
import { splitEmphasis } from '@/lib/text/emphasis';

// The place-card open sequence (plays every time, on every card — see the
// "Place Card Open, Two Ways" mockup, version B): interest pills arrive
// already visible but bare, the traveller's #1 interest pops itself open,
// then every chip's score lands together right as the content below
// appears. A real tap on any chip before it finishes takes over immediately
// rather than making the person wait out the rest of the script. "My
// Interests" is the one that opens by default now (see below), not the
// traveller's top interest.
const REVEAL_TOP_CHIP_MS = 500;
const REVEAL_SCORES_MS = 760;
const REVEAL_CONTENT_MS = 810;
type RevealStage = 0 | 1 | 2 | 3;

/**
 * "For You" tab. A chip per top interest, led by "My Interests" — selected by default, matching
 * the results-list header's own chip of the same name. Selecting "My Interests" shows a combined,
 * computed month-by-month score (see DnaDetail); selecting any other chip shows that interest's
 * own authored blurb and month chart (see InterestDetail), same as before.
 *
 * Everything here is computed for `previewIdx`, the month being previewed inside this card. That
 * is separate from the app's search month: changing it moves every score, every chip bubble, and
 * the month card, but never re-sorts the results list behind the sheet. Nothing here is a new
 * scoring concept: adjustedScoreForMonth (the list's own number) for the combined score, styleAdjustedScore for each interest.
 */
export function ForYouTab({
  dest,
  weights,
  emojiOverrides,
  shortNames,
  bands,
  selectedStyles,
  previewIdx,
  onChangeMonth,
  selectedCategory,
  onSelectCategory,
  factors,
  adjust,
  searchIdx,
  notes,
  interestKeys,
}: {
  dest: ScoredDestination;
  weights: Record<string, number>;
  /** Admin-set emoji overrides, keyed by slider key — falls back to the slider's own code-defined icon. */
  emojiOverrides: Record<string, string>;
  /** Admin-set pill names, keyed by slider key — falls back to the automatic short name. */
  shortNames: Record<string, string>;
  bands: SelectedBands;
  selectedStyles?: SelectedStyles;
  previewIdx: number;
  onChangeMonth: (monthIdx: number) => void;
  /** null selects "My Interests" — the combined view, not "nothing chosen yet". */
  selectedCategory: string | null;
  onSelectCategory: (key: string | null) => void;
  /** What the traveler's chips and answers keep of this place's score, by interest (onboarding's live questions). Missing = nothing changes. */
  factors?: InterestFactors;
  /** What the list does to this place beyond the month's own score (season leaning, trip length, what else matters), so the numbers here match the list's. */
  adjust?: PlaceAdjust;
  /** The traveler's month (0 = January), for a trip over several months. */
  searchIdx?: number;
  /** This place's reasons and matches by interest, for the notes under the chips. */
  notes?: Record<string, PlaceNote>;
  /** Show exactly these interests as chips (the ones the traveler picked) instead of working them out from the weights. */
  interestKeys?: string[];
}) {
  // Runs once per place-card open: this component remounts fresh every time
  // (DestinationDetailSheet keys the whole sheet by destination id), so a
  // plain mount effect is enough — no dest-id bookkeeping needed here.
  const [stage, setStage] = useState<RevealStage>(prefersReducedMotion() ? 3 : 0);
  const revealTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    revealTimers.current = [
      setTimeout(() => setStage(1), REVEAL_TOP_CHIP_MS),
      setTimeout(() => setStage(2), REVEAL_SCORES_MS),
      setTimeout(() => setStage(3), REVEAL_CONTENT_MS),
    ];
    return () => revealTimers.current.forEach(clearTimeout);
  }, []);

  // Tapping a month while "My Interests" is selected contracts every chip
  // to bare icon+score (see the InterestChip `active` props below) so the
  // whole row reads as a comparable strip of numbers instead of one chip
  // sitting open with a label. Picking any chip — including tapping back to
  // "My Interests" itself — clears it, the same way a real tap always wins
  // over the open-sequence script below.
  const [comparing, setComparing] = useState(false);

  function handleSelectCategory(key: string | null) {
    if (stage < 3) {
      revealTimers.current.forEach(clearTimeout);
      setStage(3);
    }
    setComparing(false);
    onSelectCategory(key);
  }

  function handleChangeMonth(idx: number) {
    if (selectedCategory === null) setComparing(true);
    onChangeMonth(idx);
  }

  const score = adjustedScoreForMonth(dest, weights, previewIdx, bands, selectedStyles, factors, adjust, searchIdx);

  const chipSliders = interestKeys ? interestKeys.flatMap((k) => SLIDERS.filter((x) => x.key === k)) : topInterestChips(weights);
  const chips = chipSliders.map((slider) => ({
    slider,
    isNA: isSliderNA(dest, slider.key),
    score: personalScore(styleAdjustedScore(dest, slider.key, previewIdx, selectedStyles), factors?.[dest.id], slider.key, true, true, previewIdx),
  }));
  const isDnaSelected = selectedCategory === null;
  const selectedChip = isDnaSelected ? null : (chips.find((c) => c.slider.key === selectedCategory) ?? null);

  return (
    <div className="detail-tab-content">
      {chips.length > 0 && (
        <>
          <div className="interest-chip-row-wrap">
            <div className="interest-chip-row">
              <InterestChip
                emoji="🧬"
                label="My Interests"
                active={stage >= 1 && !comparing && isDnaSelected}
                score={stage >= 2 ? score : undefined}
                bubblePop
                onClick={() => handleSelectCategory(null)}
              />
              {chips.map((c) => (
                <InterestChip
                  key={c.slider.key}
                  emoji={emojiOverrides[c.slider.key] ?? c.slider.icon}
                  label={shortInterestLabel(c.slider.label, shortNames[c.slider.key])}
                  fullLabel={c.slider.label}
                  active={stage >= 1 && !comparing && c.slider.key === selectedCategory}
                  score={stage >= 2 ? (c.isNA ? null : c.score) : undefined}
                  bubblePop
                  onClick={() => handleSelectCategory(c.slider.key)}
                />
              ))}
            </div>
            <div className="interest-chip-row-fade" aria-hidden />
          </div>

          {stage >= 3 &&
            (isDnaSelected ? (
              <DnaDetail dest={dest} weights={weights} bands={bands} selectedStyles={selectedStyles} factors={factors} adjust={adjust} searchIdx={searchIdx} notes={notes} emojiOverrides={emojiOverrides} previewIdx={previewIdx} onChangeMonth={handleChangeMonth} />
            ) : (
              selectedChip && (
                <InterestDetail
                  dest={dest}
                  row={selectedChip}
                  icon={emojiOverrides[selectedChip.slider.key] ?? selectedChip.slider.icon}
                  shortName={shortInterestLabel(selectedChip.slider.label, shortNames[selectedChip.slider.key])}
                  previewIdx={previewIdx}
                  placeFactors={factors?.[dest.id]}
                  onChangeMonth={handleChangeMonth}
                />
              )
            ))}
        </>
      )}
    </div>
  );
}

/**
 * "My Interests" selected: a combined score for every month (scoreForMonth run 12 times, the same
 * function the match score and results list already use) instead of one interest's own chart. The
 * explanation is built from real numbers, never authored — it names the one real final score, then
 * says whether an Open To filter is actually pulling it down, reusing the exact reason text
 * matchAdjustments already builds for the filter chips so the wording can't drift between the two.
 */
function DnaDetail({
  dest,
  weights,
  bands,
  selectedStyles,
  factors,
  adjust,
  searchIdx,
  notes,
  emojiOverrides,
  previewIdx,
  onChangeMonth,
}: {
  dest: ScoredDestination;
  weights: Record<string, number>;
  bands: SelectedBands;
  selectedStyles?: SelectedStyles;
  factors?: InterestFactors;
  adjust?: PlaceAdjust;
  searchIdx?: number;
  notes?: Record<string, PlaceNote>;
  emojiOverrides: Record<string, string>;
  previewIdx: number;
  onChangeMonth: (monthIdx: number) => void;
}) {
  const months = Array.from({ length: 12 }, (_, i) => adjustedScoreForMonth(dest, weights, i, bands, selectedStyles, factors, adjust, searchIdx));
  const score = months[previewIdx];
  const quality = matchLabel(score);
  // What this trip's picks did to the score: at most two short pills, biggest first, red down and green up, no heading (owner, 4 Dec 2026).
  // Here on the place page only, never on list cards (owner, 2 Dec 2026). Chips are not here: they show in their interest's bar.
  const pills = tripPills({ dest, monthIdx: previewIdx, monthName: MONTH_NAMES[previewIdx], bands, peakGain: adjust?.peakGain ?? 0, tripReasons: adjust?.tripReasons, careReasons: notes?.[CARE_NOTE_KEY]?.reasons });

  return (
    <div className="interest-detail">
      <div className="months-chart">
        {months.map((v, i) => (
          <button
            type="button"
            key={i}
            className={`months-chart-bar-wrap${i === previewIdx ? ' months-chart-bar-wrap-selected' : ''}`}
            aria-label={`${MONTH_NAMES[i]}, ${v.toFixed(1)}`}
            aria-pressed={i === previewIdx}
            onClick={() => onChangeMonth(i)}
          >
            <span className="months-chart-bar" style={{ height: `${Math.max(4, v * 10)}%`, background: barColor(v) }} />
          </button>
        ))}
      </div>
      <div className="months-chart-labels">
        {MONTH_SHORT.map((m, i) => (
          <span key={i} className={`months-chart-label${i === previewIdx ? ' months-chart-label-active' : ''}`} onClick={() => onChangeMonth(i)}>
            {m[0]}
          </span>
        ))}
      </div>
      <div className="dna-summary">
        <span className={`dna-summary-score score-${quality.cls}`}>{score.toFixed(1)}</span>
        <b className={`score-${quality.cls}`}>{quality.text}</b>
        <span className="dna-summary-month">{MONTH_NAMES[previewIdx]}</span>
      </div>
      {pills.length > 0 && (
        <div className="dna-lower">
          {pills.map((p) => (
            <span key={p.label} className={`dna-lower-chip${p.tone === 'good' ? ' good' : ''}`}>{p.label}</span>
          ))}
        </div>
      )}
      <MatchRows dest={dest} weights={weights} selectedStyles={selectedStyles} factors={factors} notes={notes} emojiOverrides={emojiOverrides} previewIdx={previewIdx} />
    </div>
  );
}

function InterestDetail({
  dest,
  row,
  icon,
  shortName,
  previewIdx,
  placeFactors,
  onChangeMonth,
}: {
  dest: ScoredDestination;
  row: { slider: { key: string; icon: string; label: string }; isNA: boolean; score: number };
  /** Resolved icon (admin override already applied) — don't read row.slider.icon directly here. */
  icon: string;
  /** The pill name for this interest (admin-set or automatic). */
  shortName: string;
  previewIdx: number;
  /** The traveler's chip and answer factors for this place, so the month chart agrees with the score beside it (4 Dec 2026: the chart showed the plain score). */
  placeFactors?: Readonly<Record<string, number>>;
  onChangeMonth: (monthIdx: number) => void;
}) {
  const { slider, isNA, score } = row;
  const heading = (
    <div className="interest-detail-heading">
      <span className="interest-detail-icon">{icon}</span>
      {slider.label} in {dest.name}
    </div>
  );
  if (isNA) {
    return (
      <div className="interest-detail">
        {heading}
        {/* The authored reason when there is one; otherwise the default (owner, 2 Dec 2026). */}
        <p className="interest-place-blurb">{dest.naReasonText?.[slider.key] || 'Not a reason people come here.'}</p>
      </div>
    );
  }

  const placeBlurb = dest.sliderOverview[slider.key];
  const monthBlurb = dest.sliderMonthlyWeather[slider.key]?.[previewIdx];
  const monthQuality = matchLabel(score);

  return (
    <div className="interest-detail">
      {heading}
      {placeBlurb && <p className="interest-place-blurb"><EmphasisText text={placeBlurb} /></p>}
      <div className="detail-section-title interest-detail-months-title">{shortName} by month</div>
      <div className="months-chart">
        {dest.monthly[slider.key].map((_, i) => {
          const v = personalScore(smoothedMonthlyDisplay(dest, slider.key, i), placeFactors, slider.key, true, true, i);
          return (
            <button
              type="button"
              key={i}
              className={`months-chart-bar-wrap${i === previewIdx ? ' months-chart-bar-wrap-selected' : ''}`}
              aria-label={`${MONTH_NAMES[i]}, ${v.toFixed(1)}`}
              aria-pressed={i === previewIdx}
              onClick={() => onChangeMonth(i)}
            >
              <span className="months-chart-bar" style={{ height: `${Math.max(4, v * 10)}%`, background: barColor(v) }} />
            </button>
          );
        })}
      </div>
      <div className="months-chart-labels">
        {MONTH_SHORT.map((m, i) => (
          <span
            key={i}
            className={`months-chart-label${i === previewIdx ? ' months-chart-label-active' : ''}`}
            onClick={() => onChangeMonth(i)}
          >
            {m[0]}
          </span>
        ))}
      </div>
      <div className="month-detail-card month-detail-card-scored">
        <div className="month-detail-top">
          <div className="month-detail-text">
            <div className="month-detail-name">In {MONTH_NAMES[previewIdx]}</div>
            <div className={`month-detail-quality score-${monthQuality.cls}`}>{monthQuality.text}</div>
          </div>
          <div className={`month-detail-score score-${monthQuality.cls}`}>{score.toFixed(1)}</div>
        </div>
        {monthBlurb && <p className="card-monthly-blurb"><EmphasisText text={monthBlurb} /></p>}
      </div>
    </div>
  );
}

/**
 * "My Interests": every interest the traveler has, one shaded row each, filled to how well this place suits it in the month shown. When the
 * traveler's chips or answers changed an interest, its row carries one short line under the name (owner, 4 Dec 2026: chips stay with their
 * interest; no numbers, nothing to tap), and a drop keeps the hatched end to where it was. Top interests first, then the rest.
 */
const TOP_WEIGHT = 9;

export interface BarLine {
  marks: { label: string; ok: boolean }[];
  text: string;
}

/**
 * What goes inside an interest's bar under its name (owner, 4 Dec 2026): the ticked chips as marks with their own names, "✓ Snorkeling
 * ✓ Wrecks" or "✗ Orcas". Defining chips get ✓ at 7+ (or "yes") and ✗ below; a bonus chip shows only when the place fully has it and it
 * added points this month. When any mark is ✓ only the ✓ marks show; ✗ marks show only when none match (P11). With no marks, the first answer that lowered the interest. The caller shows it only when the bar moved.
 * Exported for tests.
 */
export function barLine(note: PlaceNote | undefined, bonusPts: number): BarLine {
  if (!note) return { marks: [], text: '' };
  const all = (note.marks ?? []).filter((m) => m.role === 'defines' || bonusPts >= 1).map(({ label, ok }) => ({ label, ok }));
  // P11 (owner, 4 Dec 2026): "Nobody expects one place to be beaches AND desert AND forest AND city." A partial match shows only the chips the
  // place matches; the misses show only when none of the ticked chips match.
  const marks = all.some((m) => m.ok) ? all.filter((m) => m.ok) : all;
  return { marks, text: marks.length ? '' : (note.reasons.find((r) => r.source !== 'chip')?.message ?? '') };
}

/**
 * The line an interest's bar shows. When the bar moved, the full line. When it did not move (often a place already at 100%), only the chips
 * the place matches: owner, 6 Dec 2026 (bug check item 4), Namibia showed no "✓ Certified dark-sky places" while Grand Canyon did, which reads
 * as if Namibia were not certified. Misses and reasons still show only when the bar moved. Exported for tests.
 */
export function barLineFor(note: PlaceNote | undefined, bonusPts: number, moved: boolean): BarLine | null {
  const l = barLine(note, bonusPts);
  if (moved) return l;
  const ok = l.marks.filter((m) => m.ok);
  return ok.length ? { marks: ok, text: '' } : null;
}

/** The same line as plain text, for tests and screen readers. */
export const barLineText = (l: BarLine) => l.marks.map((m) => `${m.ok ? '✓' : '✗'} ${m.label}`).join(' ') || l.text;

function MatchRows({ dest, weights, selectedStyles, factors, notes, emojiOverrides, previewIdx }: { dest: ScoredDestination; weights: Record<string, number>; selectedStyles?: SelectedStyles; factors?: InterestFactors; notes?: Record<string, PlaceNote>; emojiOverrides: Record<string, string>; previewIdx: number }) {
  const eff = effectiveWeights(weights);
  const rows = SLIDERS.filter((s) => (eff[s.key] || 0) > 0).map((s) => {
    const na = isSliderNA(dest, s.key);
    const orig = na ? 0 : styleAdjustedScore(dest, s.key, previewIdx, selectedStyles);
    const pct = Math.round(personalScore(orig, factors?.[dest.id], s.key, true, true, previewIdx) * 10);
    const origPct = Math.round(orig * 10);
    // Points the bonus chips add in this month (none in a weak month).
    const bonusPts = na ? 0 : pct - Math.round(personalScore(orig, factors?.[dest.id], s.key, true, false, previewIdx) * 10);
    // The full line only when the bar visibly moved; an unmoved bar still shows the chips the place matches.
    const line = na ? null : barLineFor(notes?.[s.key], bonusPts, pct !== origPct);
    return { s, na, pct, origPct, cut: !na && origPct - pct >= 1, line, top: (weights[s.key] || 0) >= TOP_WEIGHT };
  });
  const has = (l: BarLine | null) => !!l && (l.marks.length > 0 || !!l.text);
  rows.sort((a, b) => Number(b.top) - Number(a.top) || Number(a.na) - Number(b.na) || b.pct - a.pct);
  if (!rows.length) return null;
  const hasLikes = rows.some((r) => !r.top) && rows.some((r) => r.top);
  const tone = (p: number) => (p >= 80 ? 'var(--good)' : p >= 50 ? 'var(--okay)' : 'var(--poor)');
  return (
    <div className="mi-rows">
      {rows.map((r, i) => {
        const key = r.s.key;
        const icon = emojiOverrides[key] ?? r.s.icon;
        return (
          <div key={key}>
            {hasLikes && i === 0 && <div className="mi-sep first">Top interests</div>}
            {hasLikes && !r.top && (i === 0 || rows[i - 1].top) && <div className="mi-sep">Also liked</div>}
            <div className={`mi-row${r.na ? ' na' : ''}${has(r.line) ? ' two' : ''}`}>
              {r.cut && <span className="mi-ghost" style={{ left: `${r.pct}%`, width: `${r.origPct - r.pct}%` }} />}
              {!r.na && <span className="mi-fill" style={{ width: `${r.pct}%`, background: tone(r.pct) }} />}
              <span className="mi-e" aria-hidden="true">{icon}</span>
              <span className="mi-nm">
                {r.s.label}
                {r.line && has(r.line) && (
                  <small aria-label={barLineText(r.line)}>
                    {r.line.marks.length
                      ? r.line.marks.map((m) => (
                          <span key={m.label} className={`mi-mark ${m.ok ? 'ok' : 'no'}`}>
                            {m.ok ? '✓' : '✗'} {m.label}
                          </span>
                        ))
                      : r.line.text}
                  </small>
                )}
              </span>
              <span className="mi-pc" style={r.na ? { color: 'var(--text-faint)' } : { color: tone(r.pct) }}>{r.na ? 'Not here' : `${r.pct}%`}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Blurb text with marked species names in a slightly heavier weight. */
function EmphasisText({ text }: { text: string }) {
  const u = useUnitText();
  return (
    <>
      {splitEmphasis(u(text)).map((p, i) =>
        p.emphasis ? (
          <span key={i} className="species-name">
            {p.text}
          </span>
        ) : (
          p.text
        ),
      )}
    </>
  );
}

