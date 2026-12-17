'use client';

import { MONTH_LABEL_POSITIONS, MONTH_LETTERS, type CostSeasonality } from '@/lib/cost-seasonality';

/**
 * The heading's second half, per level (owner, 14 Dec 2026: "'cost seasonality - high' change to 'hotel costs - high variation throughout
 * the year' ... if that doesn't fit ... find something similar that does fit"). The full phrase needs up to 397 px on a phone receipt and
 * there is about 299, so "throughout the year" is dropped: the month letters under the chart already say it is the year.
 */
export const HOTEL_COST_LEVEL: Record<string, string> = {
  Flat: 'steady all year',
  Mild: 'mild variation',
  Moderate: 'moderate variation',
  High: 'high variation',
  Extreme: 'extreme variation',
};

/** The hotel costs card: "Hotel costs" with how much they vary, the sentence, then 52 weekly bars with a dashed average-price line. */
export function CostSeasonalityCard({ card }: { card: CostSeasonality }) {
  const faded = new Set(card.p);
  return (
    <div className="detail-plain cost-season">
      <div className="cost-season-head">
        <div className="detail-section-title">Hotel costs</div>
        <span className="cost-season-badge">{HOTEL_COST_LEVEL[card.b] ?? card.b}</span>
      </div>
      <p className="cost-season-text">{card.s}</p>
      <div className="cost-season-bars" role="img" aria-label={`Hotel prices by week through the year. ${card.s}`}>
        <div className="cost-season-avg" style={{ bottom: `${card.a}%` }} />
        {card.w.map((h, i) =>
          h === null ? (
            <i key={i} className="closed" />
          ) : (
            <i key={i} className={faded.has(i) ? 'faded' : undefined} style={{ height: `${h}%` }} />
          ),
        )}
      </div>
      <div className="cost-season-axis" aria-hidden="true">
        {MONTH_LETTERS.map((m, i) => (
          <span key={i} style={{ left: `${MONTH_LABEL_POSITIONS[i]}%` }}>{m}</span>
        ))}
      </div>
      <div className="cost-season-legend"><i />average price</div>
    </div>
  );
}
