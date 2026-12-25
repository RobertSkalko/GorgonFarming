import { useEffect, useMemo, useRef, useState } from "react";
import { abilityCatalog } from "../lib/abilities";
import type { AbilityRef } from "../lib/schema";
import { ItemIcon } from "./ItemIcon";

const PAGE_SIZE = 60;
const skillOptions = Array.from(new Set(abilityCatalog.map((ability) => ability.skill))).sort(
  (a, b) => a.localeCompare(b)
);

export function AbilityPicker({
  open,
  title = "Add abilities",
  selected,
  onAdd,
  onClose
}: {
  open: boolean;
  title?: string;
  selected: AbilityRef[];
  onAdd: (ability: AbilityRef) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [skill, setSkill] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setSkill("");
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
  }, [query, skill]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return abilityCatalog.filter((ability) => {
      if (skill && ability.skill !== skill) return false;
      if (!needle) return true;
      return (
        ability.name.toLowerCase().includes(needle) ||
        ability.id.toLowerCase().includes(needle) ||
        ability.skill.toLowerCase().includes(needle) ||
        ability.description.toLowerCase().includes(needle)
      );
    });
  }, [query, skill]);

  if (!open) return null;

  const selectedIds = new Set(selected.map((ability) => ability.id));
  const visible = filtered.slice(0, limit);

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        className="modal item-picker ability-picker"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ability-picker-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <span className="eyebrow">Ability catalog</span>
            <h2 id="ability-picker-title">{title}</h2>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="library-filters item-picker-filters ability-picker-filters">
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search abilities by name, skill, description or id"
            aria-label="Search the ability catalog"
          />
          <select
            value={skill}
            onChange={(event) => setSkill(event.target.value)}
            aria-label="Filter abilities by skill"
          >
            <option value="">All skills</option>
            {skillOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <p className="library-summary">
          {filtered.length} {filtered.length === 1 ? "ability" : "abilities"} · {selected.length}{" "}
          selected
          {visible.length < filtered.length ? ` · showing ${visible.length}` : ""}
        </p>

        <div className="library-list">
          {visible.map((ability) => {
            const added = selectedIds.has(ability.id);
            return (
              <article key={ability.id} className="library-row ability-row">
                <ItemIcon iconId={ability.iconId} name={ability.name} size={40} />
                <div className="library-row-main">
                  <div className="library-row-title">
                    <h3>{ability.name}</h3>
                    <span className="library-level">
                      {ability.level > 0
                        ? `${ability.skill} · Level ${ability.level}`
                        : ability.skill}
                    </span>
                  </div>
                  {ability.description && (
                    <p className="library-desc">{ability.description}</p>
                  )}
                  <p className="library-meta">{ability.id}</p>
                </div>
                <button
                  type="button"
                  className={`btn btn-sm ${added ? "btn-ghost" : "btn-primary"}`}
                  disabled={added}
                  onClick={() =>
                    onAdd({
                      id: ability.id,
                      name: ability.name,
                      iconId: ability.iconId
                    })
                  }
                >
                  {added ? "Added" : "Add"}
                </button>
              </article>
            );
          })}
          {filtered.length === 0 && (
            <p className="muted-panel">
              No abilities match that search. Try a custom ability instead.
            </p>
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
