import { useEffect, useMemo, useRef, useState } from "react";
import { itemCatalog } from "../lib/items";
import type { ItemRef } from "../lib/schema";
import { ItemIcon } from "./ItemIcon";
import { ItemTip } from "./ItemTip";

const PAGE_SIZE = 60;

export function ItemPicker({
  open,
  title = "Add items",
  selected,
  onAdd,
  onClose
}: {
  open: boolean;
  title?: string;
  selected: ItemRef[];
  onAdd: (item: ItemRef) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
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
  }, [query]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return itemCatalog;
    return itemCatalog.filter(
      (item) =>
        item.name.toLowerCase().includes(needle) || item.id.toLowerCase().includes(needle)
    );
  }, [query]);

  if (!open) return null;

  const selectedIds = new Set(selected.map((item) => item.id));
  const visible = filtered.slice(0, limit);

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        className="modal item-picker"
        role="dialog"
        aria-modal="true"
        aria-labelledby="item-picker-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <span className="eyebrow">Item catalog</span>
            <h2 id="item-picker-title">{title}</h2>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="library-filters item-picker-filters">
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search items by name or id"
            aria-label="Search the item catalog"
          />
        </div>

        <p className="library-summary">
          {filtered.length} {filtered.length === 1 ? "item" : "items"} · {selected.length} selected
          {visible.length < filtered.length ? ` · showing ${visible.length}` : ""}
        </p>

        <div className="library-list">
          {visible.map((item) => {
            const added = selectedIds.has(item.id);
            return (
              <article key={item.id} className="library-row">
                <ItemTip item={item}>
                  <ItemIcon iconId={item.iconId} name={item.name} size={36} />
                  <div className="library-row-main">
                    <div className="library-row-title">
                      <h3>{item.name}</h3>
                    </div>
                    <p className="library-meta">{item.id}</p>
                  </div>
                </ItemTip>
                <button
                  type="button"
                  className={`btn btn-sm ${added ? "btn-ghost" : "btn-primary"}`}
                  disabled={added}
                  onClick={() => onAdd({ id: item.id, name: item.name, iconId: item.iconId })}
                >
                  {added ? "Added" : "Add"}
                </button>
              </article>
            );
          })}
          {filtered.length === 0 && (
            <p className="muted-panel">No items match that search. Try a custom item instead.</p>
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
