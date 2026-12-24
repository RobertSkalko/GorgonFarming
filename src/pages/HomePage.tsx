import { useMemo, useState } from "react";
import { FilterPanel } from "../components/FilterPanel";
import { SpotCard } from "../components/SpotCard";
import { elements } from "../lib/config";
import { useCatalog } from "../lib/drafts";
import {
  activeFilterCount,
  applyFilters,
  emptyFilters,
  sortSpots,
  type Filters,
  type SortKey
} from "../lib/filter";

export function HomePage() {
  const { spots, draftIds } = useCatalog();
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [sort, setSort] = useState<SortKey>("name");

  const count = activeFilterCount(filters);
  const results = useMemo(
    () => sortSpots(applyFilters(spots, filters), sort),
    [spots, filters, sort]
  );

  const soloCount = spots.filter((spot) => spot.recommendedLevels.solo != null).length;
  const dungeonCount = spots.filter((spot) => spot.tags.includes("dungeon")).length;

  function reset() {
    setFilters(emptyFilters);
  }

  return (
    <div className="page">
      <section className="hero">
        <span className="eyebrow">Project: Gorgon grindspot guide</span>
        <h1>Find your next grind.</h1>
        <p>
          Browse farming spots by level, group size, daily quests and the damage types each place
          rewards. Every entry carries a preparation list you can hand straight to your group.
        </p>

        <label className="search-field">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m16.5 16.5 4 4" />
          </svg>
          <input
            type="search"
            placeholder="Search spots, locations, skills, loot, damage types"
            value={filters.query}
            onChange={(event) => setFilters({ ...filters, query: event.target.value })}
          />
        </label>

        <div className="hero-stats">
          <span>
            <strong>{spots.length}</strong> spots
          </span>
          <span>
            <strong>{soloCount}</strong> solo friendly
          </span>
          <span>
            <strong>{dungeonCount}</strong> dungeons
          </span>
          <span>
            <strong>{elements.length}</strong> damage types
          </span>
        </div>
      </section>

      <div className="browse">
        <FilterPanel filters={filters} count={count} onChange={setFilters} onReset={reset} />

        <section className="results">
          <div className="results-head">
            <div className="results-title">
              <h2>
                {results.length} {results.length === 1 ? "spot" : "spots"}
              </h2>
              {count > 0 && (
                <button type="button" className="link-btn" onClick={reset}>
                  Clear filters
                </button>
              )}
            </div>
            <label className="sort-field">
              <span>Sort</span>
              <select value={sort} onChange={(event) => setSort(event.target.value as SortKey)}>
                <option value="name">Name</option>
                <option value="mobs">Mob level</option>
                <option value="solo">Solo level</option>
              </select>
            </label>
          </div>

          {results.length > 0 ? (
            <div className="spot-grid">
              {results.map((spot) => (
                <SpotCard key={spot.id} spot={spot} draft={draftIds.has(spot.id)} />
              ))}
            </div>
          ) : (
            <div className="empty-state panel">
              <h3>No spots match those filters</h3>
              <p>Try widening the level range or clearing a tag or two.</p>
              <button type="button" className="btn btn-primary" onClick={reset}>
                Clear filters
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
