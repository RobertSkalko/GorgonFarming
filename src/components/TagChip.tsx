import { tagById, type Tone } from "../lib/config";

export function TagChip({ id, tone }: { id: string; tone?: Tone }) {
  const tag = tagById.get(id);
  const resolved: Tone = tone ?? tag?.tone ?? "slate";
  return <span className={`tag-chip tone-${resolved}`}>{tag?.label ?? id}</span>;
}
