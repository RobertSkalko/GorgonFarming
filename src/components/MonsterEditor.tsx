import { elements } from "../lib/config";
import type { Monster, MonsterSpell, SpellKind } from "../lib/schema";
import { spellKindLabels } from "../lib/spellKinds";
import { ElementIcon } from "./ElementIcon";

function toggleElement(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export function MonsterEditor({
  monster,
  index,
  onChange,
  onRemove
}: {
  monster: Monster;
  index: number;
  onChange: (monster: Monster) => void;
  onRemove: () => void;
}) {
  function update<K extends keyof Monster>(key: K, value: Monster[K]) {
    onChange({ ...monster, [key]: value });
  }

  function updateSpell(spellIndex: number, patch: Partial<MonsterSpell>) {
    onChange({
      ...monster,
      spells: monster.spells.map((spell, current) =>
        current === spellIndex ? { ...spell, ...patch } : spell
      )
    });
  }

  function setKind(spellIndex: number, kind: SpellKind) {
    const spell = monster.spells[spellIndex];
    const fallback = elements.some((element) => element.id === "fire")
      ? "fire"
      : (elements[0]?.id ?? null);
    updateSpell(spellIndex, {
      kind,
      element: kind === "damage" ? (spell.element ?? fallback) : null
    });
  }

  function addSpell() {
    const fallback = elements.some((element) => element.id === "fire")
      ? "fire"
      : (elements[0]?.id ?? null);
    onChange({
      ...monster,
      spells: [...monster.spells, { name: "New spell", kind: "damage", element: fallback }]
    });
  }

  function removeSpell(spellIndex: number) {
    onChange({
      ...monster,
      spells: monster.spells.filter((_, current) => current !== spellIndex)
    });
  }

  const damageElements = [
    ...new Set(
      monster.spells
        .filter((spell) => spell.kind === "damage" && spell.element)
        .map((spell) => spell.element as string)
    )
  ];

  return (
    <article className="monster-editor">
      <div className="monster-editor-head">
        <span className="monster-index">{index + 1}</span>
        <input
          className="monster-name-input"
          value={monster.name}
          onChange={(event) => update("name", event.target.value)}
          placeholder="Monster name"
          aria-label="Monster name"
        />
        <label className="monster-level-field">
          <span>Level</span>
          <input
            type="number"
            min={1}
            max={100}
            value={monster.level ?? ""}
            onChange={(event) =>
              update("level", event.target.value.trim() ? Number(event.target.value) : null)
            }
            placeholder="?"
          />
        </label>
        <label className="monster-level-field monster-count-field">
          <span>Count</span>
          <input
            type="number"
            min={1}
            max={9999}
            value={monster.count}
            onChange={(event) =>
              update(
                "count",
                Math.max(1, Math.min(9999, Math.trunc(Number(event.target.value) || 1)))
              )
            }
          />
        </label>
        <button
          type="button"
          className="btn btn-danger btn-sm"
          onClick={onRemove}
          aria-label={`Remove ${monster.name}`}
        >
          Remove
        </button>
      </div>

      <div className="monster-editor-elements">
        <MonsterElementRow
          label="Weak to"
          tone="weak"
          selected={monster.weakness}
          onToggle={(id) => update("weakness", toggleElement(monster.weakness, id))}
        />
        <MonsterElementRow
          label="Resists"
          tone="resist"
          selected={monster.resists}
          onToggle={(id) => update("resists", toggleElement(monster.resists, id))}
        />
      </div>

      <details className="monster-spells">
        <summary>
          <span>Spells</span>
          <span className="count-badge">{monster.spells.length}</span>
          {damageElements.length > 0 && (
            <span className="monster-damage-mini">
              {damageElements.map((id) => (
                <ElementIcon key={id} id={id} size={17} />
              ))}
            </span>
          )}
        </summary>
        <div className="spell-editor-list">
          {monster.spells.map((spell, spellIndex) => (
            <div className="spell-editor-row" key={`${spell.name}-${spellIndex}`}>
              <input
                className="spell-editor-name"
                value={spell.name}
                onChange={(event) => updateSpell(spellIndex, { name: event.target.value })}
                placeholder="Spell name"
                aria-label="Spell name"
              />
              <select
                value={spell.kind}
                onChange={(event) => setKind(spellIndex, event.target.value as SpellKind)}
                aria-label="Spell kind"
              >
                {Object.entries(spellKindLabels).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
              <select
                value={spell.element ?? ""}
                onChange={(event) =>
                  updateSpell(spellIndex, { element: event.target.value || null })
                }
                aria-label="Spell element"
                disabled={spell.kind !== "damage"}
              >
                <option value="">No element</option>
                {elements.map((element) => (
                  <option key={element.id} value={element.id}>
                    {element.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => removeSpell(spellIndex)}
                aria-label={`Remove ${spell.name}`}
              >
                Remove
              </button>
            </div>
          ))}
          <button type="button" className="btn btn-ghost btn-sm" onClick={addSpell}>
            Add spell
          </button>
        </div>
      </details>
    </article>
  );
}

function MonsterElementRow({
  label,
  tone,
  selected,
  onToggle
}: {
  label: string;
  tone: "weak" | "resist";
  selected: string[];
  onToggle: (id: string) => void;
}) {
  return (
    <div className={`monster-element-row is-${tone}`}>
      <span className="monster-element-label">{label}</span>
      <div className="element-mini-grid">
        {elements.map((element) => (
          <button
            key={element.id}
            type="button"
            className="element-mini-toggle"
            aria-pressed={selected.includes(element.id)}
            aria-label={`${label}: ${element.name}`}
            title={element.name}
            onClick={() => onToggle(element.id)}
          >
            <ElementIcon id={element.id} size={18} />
          </button>
        ))}
      </div>
    </div>
  );
}
