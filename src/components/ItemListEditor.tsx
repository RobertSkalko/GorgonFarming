import { useState } from "react";
import type { ItemRef } from "../lib/schema";
import { slugify } from "../lib/utils";
import { ItemIcon } from "./ItemIcon";
import { ItemTip } from "./ItemTip";

export function ItemListEditor({
  title,
  emptyText,
  hint,
  items,
  onAdd,
  onRemove,
  onBrowse
}: {
  title: string;
  emptyText: string;
  hint: string;
  items: ItemRef[];
  onAdd: (item: ItemRef) => void;
  onRemove: (index: number) => void;
  onBrowse: () => void;
}) {
  const [customName, setCustomName] = useState("");

  function addCustomItem() {
    const name = customName.trim();
    if (!name) return;
    const used = new Set(items.map((item) => item.id));
    const base = slugify(name) || "custom-item";
    let id = base;
    let suffix = 2;
    while (used.has(id)) {
      id = `${base}-${suffix}`;
      suffix += 1;
    }
    onAdd({ id, name, iconId: null });
    setCustomName("");
  }

  return (
    <section className="section form-section">
      <div className="section-head">
        <h2>{title}</h2>
        <div className="section-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onBrowse}>
            Browse items
          </button>
        </div>
      </div>
      <div className="panel form-panel">
        {items.length > 0 ? (
          <ul className="loot-editor-list">
            {items.map((item, index) => (
              <li key={item.id} className="loot-editor-row">
                <ItemTip item={item}>
                  <ItemIcon iconId={item.iconId} name={item.name} size={34} />
                  <div className="loot-editor-info">
                    <strong>{item.name}</strong>
                    <span>{item.id}</span>
                  </div>
                </ItemTip>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onRemove(index)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{emptyText}</p>
        )}
        <div className="loot-custom-row">
          <input
            value={customName}
            onChange={(event) => setCustomName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                addCustomItem();
              }
            }}
            placeholder="Add a custom item by name"
            aria-label={`Custom ${title.toLowerCase()} item name`}
          />
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={addCustomItem}
            disabled={!customName.trim()}
          >
            Add custom
          </button>
        </div>
        <p className="field-hint">{hint}</p>
      </div>
    </section>
  );
}
