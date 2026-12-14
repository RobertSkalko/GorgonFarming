import { spotSchema, type Spot } from "./schema";

const files = import.meta.glob("../data/spots/*.json", {
  eager: true,
  import: "default"
}) as Record<string, unknown>;

export const bundledSpots: Spot[] = Object.values(files)
  .map((raw) => spotSchema.parse(raw))
  .sort((a, b) => a.name.localeCompare(b.name));
