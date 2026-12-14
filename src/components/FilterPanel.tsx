import { elementGroups, elements, tags } from "../lib/config";
import type { Filters } from "../lib/filter";
import { ElementIcon } from "./ElementIcon";

type FilterPanelProps = {
  filters: Filters;
  count: number;
  onChange: (filters: Filters) => void;
  onReset: () => void;
};

export function FilterPanel({ filters, count, onChange, onReset }: FilterPanelProps) {
  function update<K extends keyof Filters>(key: K, value: Filters[K]) {
    onChange({ ...filters, [key]: value });
  }

  function toggleTag(id: string) {
    update(
      "tags",
      filters.tags.includes(id) ? filters.tags.filter((tag) => tag !== id) : [...filters.tags, id]
    );
  }

  function toggleElement(id: string) {
    update("weakTo", filters.weakTo === id ? "" : id);
  }

  return (
    <aside className="filters panel">
      <div className="filters-head">
        <h2>Filters</h2>
        {count > 0 && <span className="filter-count">{count}</span>}
        <button type="button" className="btn btn-ghost btn-sm filters-reset" onClick={onReset} disabled={count === 0}>
          Reset
        </button>
      </div>

      <div className="filter-group">
        <h3>Tags</h3>
        <div className="chip-wrap">
          {tags.map((tag) => (
            <button
              key={tag.id}
              type="button"
              className="chip-toggle"
              aria-pressed={filters.tags.includes(tag.id)}
              onClick={() => toggleTag(tag.id)}
            >
              {tag.label}
            </button>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <h3>Solo</h3>
        <button
          type="button"
          className="chip-toggle solo-toggle"
          aria-pressed={filters.soloOnly}
          onClick={() => update("soloOnly", !filters.soloOnly)}
        >
          Soloable only
        </button>
        <label className="field">
          <span className="field-label">My level</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={100}
            placeholder="Any"
            value={filters.level}
            onChange={(event) => update("level", event.target.value)}
          />
        </label>
        <p className="field-hint">Shows spots with a solo recommendation at or below this level.</p>
      </div>

      <div className="filter-group">
        <h3>Mob level range</h3>
        <div className="field-pair">
          <label className="field">
            <span className="field-label">Min</span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={100}
              placeholder="1"
              value={filters.mobMin}
              onChange={(event) => update("mobMin", event.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Max</span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={100}
              placeholder="100"
              value={filters.mobMax}
              onChange={(event) => update("mobMax", event.target.value)}
            />
          </label>
        </div>
      </div>

      <div className="filter-group">
        <h3>Weak to damage</h3>
        <div className="filter-elements">
          {elementGroups.map((group) => (
            <div key={group} className="filter-element-group">
              <span className="filter-element-group-label">{group}</span>
              <div className="filter-element-grid">
                {elements
                  .filter((element) => element.group === group)
                  .map((element) => (
                    <button
                      key={element.id}
                      type="button"
                      className="chip-toggle element-toggle"
                      aria-pressed={filters.weakTo === element.id}
                      onClick={() => toggleElement(element.id)}
                    >
                      <ElementIcon id={element.id} size={18} />
                      {element.name}
                    </button>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
