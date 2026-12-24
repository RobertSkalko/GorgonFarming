import { elements } from "../lib/config";
import {
  elementTierClassName,
  elementTierLabels
} from "../lib/elementTiers";
import { elementTiers, type ElementTier } from "../lib/schema";
import { ElementIcon } from "./ElementIcon";

export function ElementTierSelector({
  getTier,
  onChange
}: {
  getTier: (id: string) => ElementTier | null;
  onChange: (id: string, tier: ElementTier | null) => void;
}) {
  return (
    <div className="element-tier-grid">
      {elements.map((element) => {
        const tier = getTier(element.id);
        return (
          <label
            key={element.id}
            className={`element-tier-row ${tier ? elementTierClassName(tier) : "is-neutral"}`}
          >
            <span className="element-tier-name">
              <ElementIcon id={element.id} size={20} />
              <span>{element.name}</span>
            </span>
            <select
              aria-label={`${element.name} damage type effectiveness`}
              value={tier ?? ""}
              onChange={(event) =>
                onChange(
                  element.id,
                  (event.target.value || null) as ElementTier | null
                )
              }
            >
              <option value="">Neutral</option>
              {elementTiers.map((option) => (
                <option key={option} value={option}>
                  {elementTierLabels[option]}
                </option>
              ))}
            </select>
          </label>
        );
      })}
    </div>
  );
}
