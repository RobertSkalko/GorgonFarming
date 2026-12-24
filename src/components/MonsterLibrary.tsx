import { useEffect, useMemo, useRef, useState } from "react";
import { elementById } from "../lib/config";
import {
  elementTierClassName,
  monsterTierElements,
  monsterTierFields
} from "../lib/elementTiers";
import { monsterAreas, monsterLibrary } from "../lib/monsterLibrary";
import type { ElementTier, Monster, MonsterLibraryEntry } from "../lib/schema";
import { ElementIcon } from "./ElementIcon";

const PAGE_SIZE = 80;

const libraryTierGroups: { tier: ElementTier; label: string }[] = [
  { tier: "veryWeak", label: "Very weak" },
  { tier: "weak", label: "Weak" },
  { tier: "resist", label: "Resistant" },
  { tier: "veryResist", label: "Very resistant" },
  { tier: "immune", label: "Immune" }
];

export function MonsterLibrary({
  open,
  monsters,
  onAdd,
  onAddMany,
  onClose
}: {
  open: boolean;
  monsters: Monster[];
  onAdd: (entry: MonsterLibraryEntry) => void;
  onAddMany: (entries: MonsterLibraryEntry[]) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [area, setArea] = useState("");
  const [mobType, setMobType] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setArea("");
    setMobType("");
    setLimit(PAGE_SIZE);
    const focusTimer = window.setTimeout(() => searchRef.current?.focus(), 60);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    setLimit(PAGE_SIZE);
  }, [query, area, mobType]);

  const mobTypes = useMemo(
    () =>
      [
        ...new Set(
          monsterLibrary
            .map((entry) => entry.mobType)
            .filter((type): type is string => Boolean(type))
        )
      ].sort((a, b) => a.localeCompare(b)),
    []
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return monsterLibrary.filter((entry) => {
      if (area && entry.area !== area) return false;
      if (mobType && entry.mobType !== mobType) return false;
      if (!needle) return true;
      const haystack = [
        entry.name,
        entry.area,
        entry.mobType ?? "",
        ...monsterTierElements(entry).map((id) => elementById.get(id)?.name ?? id),
        ...entry.spells.map((spell) => `${spell.name} ${spell.kind} ${spell.element ?? ""}`)
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [query, area, mobType]);

  if (!open) return null;

  const added = new Set(monsters.map((monster) => monster.id));
  const visible = filtered.slice(0, limit);
  const areaEntries = area ? monsterLibrary.filter((entry) => entry.area === area) : [];
  const areaPending = areaEntries.filter((entry) => !added.has(entry.id));

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        className="modal monster-library"
        role="dialog"
        aria-modal="true"
        aria-labelledby="monster-library-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <span className="eyebrow">Monster library</span>
            <h2 id="monster-library-title">Add monsters</h2>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="library-filters">
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search monsters, areas, spells or elements"
            aria-label="Search the monster library"
          />
          <select
            value={area}
            onChange={(event) => setArea(event.target.value)}
            aria-label="Filter by area"
          >
            <option value="">All areas</option>
            {monsterAreas.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <select
            value={mobType}
            onChange={(event) => setMobType(event.target.value)}
            aria-label="Filter by monster type"
          >
            <option value="">All types</option>
            {mobTypes.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <p className="library-summary">
          {filtered.length} {filtered.length === 1 ? "monster" : "monsters"}
          {visible.length < filtered.length ? ` · showing ${visible.length}` : ""}
        </p>

        {area && (
          <div className="library-bulk">
            <div className="library-bulk-text">
              <strong>{area}</strong>
              <span>
                {areaEntries.length} {areaEntries.length === 1 ? "monster" : "monsters"} in this
                area · {areaPending.length === 0 ? "all added" : `${areaPending.length} not added`} ·
                count 1 each
              </span>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={areaPending.length === 0}
              title="Adds every monster in this area at count 1"
              onClick={() => onAddMany(areaPending)}
            >
              {areaPending.length === 0
                ? "All added"
                : areaPending.length === areaEntries.length
                  ? `Add all ${areaPending.length}`
                  : `Add ${areaPending.length} remaining`}
            </button>
          </div>
        )}

        <div className="library-list">
          {visible.map((entry) => (
            <LibraryRow
              key={entry.id}
              entry={entry}
              added={added.has(entry.id)}
              onAdd={() => onAdd(entry)}
            />
          ))}
          {filtered.length === 0 && (
            <p className="muted-panel">No monsters match that search.</p>
          )}
        </div>

        {visible.length < filtered.length && (
          <div className="library-more">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setLimit((current) => current + PAGE_SIZE)}
            >
              Show more
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function LibraryRow({
  entry,
  added,
  onAdd
}: {
  entry: MonsterLibraryEntry;
  added: boolean;
  onAdd: () => void;
}) {
  return (
    <article className="library-row">
      <div className="library-row-main">
        <div className="library-row-title">
          <h3>{entry.name}</h3>
          <span className="library-level">
            {entry.levelMin != null
              ? `Lv ${entry.levelMin}${
                  entry.levelMax != null && entry.levelMax !== entry.levelMin
                    ? `\u2013${entry.levelMax}`
                    : ""
                }`
              : "Level ?"}
          </span>
        </div>
        <p className="library-meta">
          {entry.area}
          {entry.mobType ? ` · ${entry.mobType}` : ""} · {entry.spells.length}{" "}
          {entry.spells.length === 1 ? "spell" : "spells"}
        </p>
        <div className="library-elements">
          {libraryTierGroups.map(({ tier, label }) => {
            const ids = entry[monsterTierFields[tier]];
            if (ids.length === 0) return null;
            return (
              <span
                key={tier}
                className={`library-element-group ${elementTierClassName(tier)}`}
              >
                <span className="library-element-label">{label}</span>
                {ids.map((id) => (
                  <MiniElement key={id} id={id} />
                ))}
              </span>
            );
          })}
          {monsterTierElements(entry).length === 0 && (
            <span className="library-element-label">No elemental data</span>
          )}
        </div>
      </div>
      <button
        type="button"
        className={`btn btn-sm ${added ? "btn-ghost" : "btn-primary"}`}
        disabled={added}
        onClick={onAdd}
      >
        {added ? "Added" : "Add"}
      </button>
    </article>
  );
}

function MiniElement({ id }: { id: string }) {
  const element = elementById.get(id);
  return (
    <span className="library-element-icon" title={element?.name ?? id}>
      <ElementIcon id={id} size={18} />
    </span>
  );
}
