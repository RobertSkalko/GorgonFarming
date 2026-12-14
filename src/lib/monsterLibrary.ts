import { monsterLibraryEntrySchema, type MonsterLibraryEntry } from "./schema";

const files = import.meta.glob("../data/monsters.json", {
  eager: true,
  import: "default"
}) as Record<string, unknown>;

const rawLibrary = Object.values(files)[0] ?? [];
export const monsterLibrary: MonsterLibraryEntry[] = monsterLibraryEntrySchema
  .array()
  .parse(rawLibrary);

export const monsterAreas: string[] = [...new Set(monsterLibrary.map((entry) => entry.area))].sort(
  (a, b) => a.localeCompare(b)
);
