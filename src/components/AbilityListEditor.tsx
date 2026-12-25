import { useState } from "react";
import type { AbilityRef } from "../lib/schema";
import { slugify } from "../lib/utils";
import { ItemIcon } from "./ItemIcon";

export function AbilityListEditor({
  title,
  emptyText,
  hint,
  abilities,
  onAdd,
  onRemove,
  onBrowse
}: {
  title: string;
  emptyText: string;
  hint: string;
  abilities: AbilityRef[];
  onAdd: (ability: AbilityRef) => void;
  onRemove: (index: number) => void;
  onBrowse: () => void;
}) {
  const [customName, setCustomName] = useState("");

  function addCustomAbility() {
    const name = customName.trim();
    if (!name) return;
    const used = new Set(abilities.map((ability) => ability.id));
    const base = slugify(name) || "custom-ability";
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
            Browse abilities
          </button>
        </div>
      </div>
      <div className="panel form-panel">
        {abilities.length > 0 ? (
          <ul className="loot-editor-list">
            {abilities.map((ability, index) => (
              <li key={ability.id} className="loot-editor-row">
                <ItemIcon iconId={ability.iconId} name={ability.name} size={34} />
                <div className="loot-editor-info">
                  <strong>{ability.name}</strong>
                  <span>{ability.id}</span>
                </div>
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
                addCustomAbility();
              }
            }}
            placeholder="Add a custom ability by name"
            aria-label={`Custom ${title.toLowerCase()} ability name`}
          />
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={addCustomAbility}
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
