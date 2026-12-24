import { elementById, rewardById, skillById, tagById } from "./config";
import { spotIsWeakTo, spotTierElements } from "./elementTiers";
import type { Spot } from "./schema";

export type Filters = {
  query: string;
  tags: string[];
  soloOnly: boolean;
  level: string;
  weakTo: string;
  mobMin: string;
  mobMax: string;
};

export type SortKey = "name" | "mobs" | "solo";

export const emptyFilters: Filters = {
  query: "",
  tags: [],
  soloOnly: false,
  level: "",
  weakTo: "",
  mobMin: "",
  mobMax: ""
};

function numeric(value: string): number | null {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function applyFilters(spots: Spot[], filters: Filters): Spot[] {
  const query = filters.query.trim().toLowerCase();
  const level = numeric(filters.level);
  const mobMin = numeric(filters.mobMin);
  const mobMax = numeric(filters.mobMax);

  return spots.filter((spot) => {
    if (query) {
      const haystack = [
        spot.name,
        spot.location ?? "",
        spot.description,
        ...spot.tags.map((id) => tagById.get(id)?.label ?? id),
        ...spot.rewards.map((id) => rewardById.get(id)?.label ?? id),
        ...spotTierElements(spot).map((id) => elementById.get(id)?.name ?? id),
        ...spot.incoming.map((id) => elementById.get(id)?.name ?? id),
        ...spot.skillRequirements.map(
          (requirement) => skillById.get(requirement.skill)?.name ?? requirement.skill
        ),
        ...spot.requiredItems.map((item) => item.name),
        ...spot.suggestedItems.map((item) => item.name),
        ...spot.importantLoot.map((item) => item.name)
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    if (filters.tags.length && !filters.tags.every((id) => spot.tags.includes(id))) {
      return false;
    }

    if (filters.soloOnly && spot.recommendedLevels.solo == null) {
      return false;
    }

    if (level != null) {
      const soloLevel = spot.recommendedLevels.solo;
      if (soloLevel == null || soloLevel > level) return false;
    }

    if (mobMin != null && spot.mobLevels.max < mobMin) return false;
    if (mobMax != null && spot.mobLevels.min > mobMax) return false;
    if (filters.weakTo && !spotIsWeakTo(spot, filters.weakTo)) return false;

    return true;
  });
}

export function sortSpots(spots: Spot[], key: SortKey): Spot[] {
  const sorted = [...spots];
  if (key === "mobs") {
    sorted.sort(
      (a, b) => a.mobLevels.min - b.mobLevels.min || a.name.localeCompare(b.name)
    );
  } else if (key === "solo") {
    sorted.sort(
      (a, b) =>
        (a.recommendedLevels.solo ?? Number.MAX_SAFE_INTEGER) -
          (b.recommendedLevels.solo ?? Number.MAX_SAFE_INTEGER) ||
        a.name.localeCompare(b.name)
    );
  } else {
    sorted.sort((a, b) => a.name.localeCompare(b.name));
  }
  return sorted;
}

export function activeFilterCount(filters: Filters): number {
  let count = 0;
  if (filters.query.trim()) count += 1;
  count += filters.tags.length;
  if (filters.soloOnly) count += 1;
  if (filters.level.trim()) count += 1;
  if (filters.weakTo) count += 1;
  if (filters.mobMin.trim()) count += 1;
  if (filters.mobMax.trim()) count += 1;
  return count;
}
