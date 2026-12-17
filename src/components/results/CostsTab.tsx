'use client';

import { useUnitText } from '@/components/UnitsProvider';
import { useState } from 'react';
import { costItemIcon, formatPrice } from '@/lib/scoring/costIcons';
import type { ScoredDestination } from '@/lib/scoring/types';
import { CostSeasonalityCard } from './CostSeasonalityCard';

const COST_TIER_KEY = '$ under $100/day · $$ $100–200 · $$$ $200–400 · $$$$ $400–800 · $$$$$ $800+';
/** The key, each tier's $ signs marked apart from the dollar amounts after them; the trial Departures look sets them in bold (owner, 17 Dec
 * 2026: "bold the $s in the gray tooltip help box that represent the ranges, to differentiate from the dollars that describe numbers"). P82. */
export const COST_TIER_PARTS = COST_TIER_KEY.split(' · ').map((part) => {
  const [tier, ...rest] = part.split(' ');
  return { tier, range: rest.join(' ') };
});

export function CostsTab({ dest }: { dest: ScoredDestination }) {
  const [showKey, setShowKey] = useState(false);
  const u = useUnitText();

  if (!dest.costRange) {
    return (
      <div className="detail-tab-content">
        <p className="about-text">Cost details aren&apos;t available for {dest.name} yet.</p>
      </div>
    );
  }

  return (
    <div className="detail-tab-content">
      <div className="detail-plain">
        <div className="cost-range-header">
          <div className="cost-range-label">
            {dest.costRange.min}
            {dest.costRange.max !== dest.costRange.min ? ` – ${dest.costRange.max}` : ''}
          </div>
          <div className="cost-range-hint">daily cost range</div>
          <button
            type="button"
            className={`cost-key-toggle${showKey ? ' active' : ''}`}
            onClick={() => setShowKey((v) => !v)}
            aria-label="What do the $ tiers mean?"
          >
            i
          </button>
        </div>
        {showKey && (
          <div className="cost-key-text">
            {COST_TIER_PARTS.map((p, i) => (
              <span key={p.tier}>{i > 0 && ' · '}<span className="cost-key-pair"><span className="cost-key-tier">{p.tier}</span> {p.range}</span></span>
            ))}
          </div>
        )}

        {dest.costOverview && <p className="cost-overview-text">{u(dest.costOverview)}</p>}
      </div>

      {/* The prices and the hotel chart together; a receipt in the Departures trial (owner, 14 Dec 2026), no box in the normal look. */}
      <div className="cost-receipt">
      <div className="detail-plain">
        <div className="price-list">
          {[...dest.costItems].sort((a, b) => a.price - b.price).map((item, i) => (
            <div className="price-row" key={i}>
              <span className="price-item">
                <span className="price-icon">{item.emoji || costItemIcon(item.label)}</span>
                {item.label}
                {item.unit ? `, ${item.unit}` : ''}
              </span>
              <span className="price-val">${formatPrice(item.price)}</span>
            </div>
          ))}
        </div>
      </div>

      {dest.costSeasonality && <CostSeasonalityCard card={dest.costSeasonality} />}
      </div>
    </div>
  );
}
