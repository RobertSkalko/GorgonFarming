import { elementById } from "../lib/config";
import { ElementIcon } from "./ElementIcon";

export type ElementState = "weak" | "resist" | "neutral" | "incoming" | "plain";

export function ElementChip({
  id,
  state = "plain"
}: {
  id: string;
  state?: ElementState;
}) {
  const element = elementById.get(id);
  if (!element) return null;

  return (
    <span className={`element-chip is-${state}`} title={`${element.name} \u2014 ${element.note}`}>
      <ElementIcon id={id} size={26} />
      <span className="element-chip-name">{element.name}</span>
      {state === "weak" && (
        <span className="element-chip-mark" aria-label="weak to this damage">
          +
        </span>
      )}
      {state === "resist" && (
        <span className="element-chip-mark" aria-label="resists this damage">
          &#8722;
        </span>
      )}
    </span>
  );
}
