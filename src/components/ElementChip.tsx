import { elementById } from "../lib/config";
import {
  elementTierClassName,
  elementTierLabels,
  elementTierMarks
} from "../lib/elementTiers";
import { elementTiers, type ElementTier } from "../lib/schema";
import { ElementIcon } from "./ElementIcon";

export type ElementState = ElementTier | "neutral" | "incoming" | "plain";

function isTier(state: ElementState): state is ElementTier {
  return (elementTiers as readonly string[]).includes(state);
}

function stateClass(state: ElementState): string {
  if (isTier(state)) return elementTierClassName(state);
  return `is-${state}`;
}

export function ElementChip({
  id,
  state = "plain"
}: {
  id: string;
  state?: ElementState;
}) {
  const element = elementById.get(id);
  if (!element) return null;

  const tier = isTier(state) ? state : null;
  const title = tier
    ? `${element.name} \u2014 ${elementTierLabels[tier]}`
    : state === "incoming"
      ? `${element.name} \u2014 Incoming damage`
      : `${element.name} \u2014 ${element.note}`;

  return (
    <span className={`element-chip ${stateClass(state)}`} title={title}>
      <ElementIcon id={id} size={26} />
      <span className="element-chip-name">{element.name}</span>
      {tier && (
        <span
          className="element-chip-mark"
          aria-label={`${elementTierLabels[tier]} to this damage`}
        >
          {elementTierMarks[tier]}
        </span>
      )}
    </span>
  );
}
