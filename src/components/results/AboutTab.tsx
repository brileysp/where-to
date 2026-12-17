import { useUnitText } from '@/components/UnitsProvider';
import { MONTH_SHORT, MONTH_NAMES } from '@/lib/scoring/constants';
import { scoreLabel, timingScoreForMonth, barColor } from '@/lib/scoring/rank';
import { generateMonthlyBlurb } from '@/lib/scoring/blurb';
import type { ScoredDestination } from '@/lib/scoring/types';
import { SimilarPlaces } from './SimilarPlaces';

/**
 * "About" tab — general (not personalized) timing, reusing
 * timingScoreForMonth/scoreLabel/generateMonthlyBlurb exactly as the
 * results card already does. "Good to know" (visa/flight/language) is
 * deliberately omitted — no such fields exist in the schema yet, and
 * placeholder text would be worse than not showing the section.
 */
export function AboutTab({
  dest,
  generalMonthIdx,
  onSelectGeneralMonth,
  places,
  emojiOverrides,
  weights,
  onOpenPlace,
  similarTieGap,
  visitedIds,
}: {
  dest: ScoredDestination;
  generalMonthIdx: number;
  onSelectGeneralMonth: (i: number) => void;
  /** Every place, so Similar places can compare against its three picks. Leave out to hide that section. */
  places?: ScoredDestination[];
  emojiOverrides?: Record<string, string>;
  /** The traveler's weights, so Similar places compares only their interests. */
  weights?: Record<string, number>;
  /** Opens another place's sheet (tapping a Similar places card's name). */
  onOpenPlace?: (id: string, card?: HTMLElement) => void;
  /** The admin's Similar places tie gap (Matching tab). */
  similarTieGap?: number;
  /** Places the traveler has been to (postmarks on the Similar places postcards). */
  visitedIds?: Record<string, boolean>;
}) {
  // Badges must track whichever month is actually selected in this tab's
  // own chart below (generalMonthIdx, which is the sheet's preview month), not the app's search
  // month — otherwise tapping a different month here leaves a stale badge from
  // wherever the month picker happens to be pointed, showing
  // e.g. a "Rainy season" pill next to a description of a dry month.
  // Only the warning pills show (owner pick, 23 Nov 2026): the green "Dry season" and "Low season" ones just repeat the verdict.
  const badges = dest.badges[generalMonthIdx].filter((b) => b.tone !== 'good');
  const generalScores = Array.from({ length: 12 }, (_, i) => timingScoreForMonth(dest, i));
  const selectedLabel = scoreLabel(generalScores[generalMonthIdx]);
  const blurb = generateMonthlyBlurb(dest, generalMonthIdx + 1);
  const u = useUnitText();

  return (
    <div className="detail-tab-content">
      <div className="detail-plain">
        <p className="about-text">{u(dest.overview ?? dest.about)}</p>
      </div>

      {/* The season line gets its own heading (owner, 11 Dec 2026). */}
      {dest.overview && (
        <div className="detail-plain">
          <div className="detail-section-title">Year at a glance</div>
          <p className="season-line">{u(dest.about)}</p>
        </div>
      )}

      <div className="detail-plain">
        <div className="detail-section-title">Best months for a typical visitor</div>
        <div className="months-chart months-chart-compact">
          {generalScores.map((v, i) => (
            <div
              key={i}
              className={`months-chart-bar-wrap${i === generalMonthIdx ? ' months-chart-bar-wrap-selected' : ''}`}
              onClick={() => onSelectGeneralMonth(i)}
            >
              <div className="months-chart-bar" style={{ height: `${Math.max(4, v * 10)}%`, background: barColor(v) }} />
            </div>
          ))}
        </div>
        <div className="months-chart-labels">
          {MONTH_SHORT.map((m, i) => (
            <span
              key={i}
              className={`months-chart-label${i === generalMonthIdx ? ' months-chart-label-active' : ''}`}
              onClick={() => onSelectGeneralMonth(i)}
            >
              {m[0]}
            </span>
          ))}
        </div>

        <div className="month-detail-plain">
          <div className="month-detail-line">
            <b>{MONTH_NAMES[generalMonthIdx]}</b> · <span className={`score-${selectedLabel.cls}`}>{selectedLabel.text}</span>
          </div>
          {badges.length > 0 && (
            <div className="detail-badges">
              {badges.map((b, i) => (
                <span key={i} className={`badge badge-${b.tone}`}>
                  {b.label}
                </span>
              ))}
            </div>
          )}
          <div className="card-monthly-blurb" dangerouslySetInnerHTML={{ __html: blurb }} />
        </div>
      </div>

      {places && <SimilarPlaces dest={dest} monthIdx={generalMonthIdx} places={places} emojiOverrides={emojiOverrides ?? {}} onOpenPlace={onOpenPlace} weights={weights} tieGap={similarTieGap} visitedIds={visitedIds} />}
    </div>
  );
}
