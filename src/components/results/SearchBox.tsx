'use client';

import { useEffect, useRef, useState } from 'react';
import { searchDestinations } from '@/lib/scoring/search';
import { scoreLabel } from '@/lib/scoring/rank';
import type { RankedDestination } from '@/lib/scoring/rank';
import type { ScoredDestination } from '@/lib/scoring/types';

const SEARCH_RESULTS_CAP = 6;

export function SearchBox({
  destinations,
  ranked,
  rankedAll,
  onSelectResult,
  expanded,
  hiddenWhy,
}: {
  destinations: ScoredDestination[];
  /** The list the traveller sees (specialist places they have not unlocked are left out). */
  ranked: RankedDestination[];
  /** Every place, scored — search finds a specialist place even when the list leaves it out. */
  rankedAll: RankedDestination[];
  onSelectResult: (destId: string) => void;
  /** Whether the bar is revealed — toggled by the header's search icon. */
  expanded: boolean;
  /** Places this trip hides (a part of the world or a kind of place turned off, a flight over the limit), with why. */
  hiddenWhy?: Readonly<Record<string, string>>;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  // Once fully expanded the wrapper stops clipping, so the results dropdown
  // (in flow, below the input) can show; while animating it must clip.
  const [settled, setSettled] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Collapsing resets the bar right away (adjusting state during render is
  // React's sanctioned way to react to a prop change without an effect).
  const [prevExpanded, setPrevExpanded] = useState(expanded);
  if (expanded !== prevExpanded) {
    setPrevExpanded(expanded);
    setSettled(false);
    if (!expanded) setOpen(false);
  }

  useEffect(() => {
    if (expanded) inputRef.current?.focus();
    else inputRef.current?.blur();
  }, [expanded]);

  const results = searchDestinations(destinations, query).slice(0, SEARCH_RESULTS_CAP);
  const rankOf = (id: string) => ranked.findIndex((r) => r.d.id === id);

  function select(destId: string) {
    setQuery('');
    setOpen(false);
    onSelectResult(destId);
  }

  return (
    <div className={`results-search-wrap${expanded ? (settled ? ' is-open' : ' is-opening') : ' is-collapsed'}`} aria-hidden={!expanded}
      onTransitionEnd={(e) => {
        if (expanded && e.target === e.currentTarget && e.propertyName === 'max-height') setSettled(true);
      }}
    >
      <div className="results-search-box">
        <span>🔍</span>
        <input
          ref={inputRef}
          value={query}
          placeholder="Search places…"
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setQuery('');
              inputRef.current?.blur();
            }
          }}
        />
        {query && (
          <button type="button" className="results-search-clear" onClick={() => setQuery('')}>
            ✕
          </button>
        )}
      </div>
      {open && query.trim() && (
        <div className="results-search-dropdown">
          {results.length === 0 ? (
            <div className="search-dropdown-empty">No places match.</div>
          ) : (
            results.map((d) => {
              const idx = rankOf(d.id);
              const r = idx >= 0 ? ranked[idx] : null;
              const label = r ? scoreLabel(r.s) : null;
              // Not in the list: a specialist place this traveller has not unlocked. Still shown, with its score.
              const why = !r ? hiddenWhy?.[d.id] ?? null : null;
              const hidden = !r ? rankedAll.find((x) => x.d.id === d.id) ?? null : null;
              return (
                <div
                  key={d.id}
                  className="search-dropdown-row"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    select(d.id);
                  }}
                >
                  <span>{d.emoji}</span>
                  <div>
                    <div className="search-dropdown-name">{d.name}</div>
                    {/* A place the trip hides says so, instead of passing for a specialist place (owner, 16 Dec 2026: "I just unticked city
                        ... where and how is that shown"). */}
                    <div className="search-dropdown-region">{why ? `Hidden: ${why.charAt(0).toLowerCase()}${why.slice(1)}` : d.region}</div>
                  </div>
                  {r && label && (
                    <span className={`search-dropdown-rank score-${label.cls}`}>
                      #{idx + 1} · {r.s.toFixed(1)}
                    </span>
                  )}
                  {hidden && (
                    <span className={`search-dropdown-rank score-${scoreLabel(hidden.s).cls}`} title={why ?? 'A specialist place: it appears in your list when you raise one of its interests'}>
                      {why ? 'Hidden' : 'Specialist'} · {hidden.s.toFixed(1)}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
