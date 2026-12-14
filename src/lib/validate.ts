import {
  elementById,
  inventoryById,
  mobTypeById,
  preparationById,
  rewardById,
  tagById
} from "./config";
import type { Spot } from "./schema";

export function referenceIssues(spot: Spot): string[] {
  const issues: string[] = [];

  const unknownIds = (ids: string[], known: Map<string, unknown>, label: string) => {
    ids
      .filter((id) => !known.has(id))
      .forEach((id) => issues.push(`${label}: unknown id "${id}"`));
  };

  unknownIds(spot.tags, tagById, "Tags");
  unknownIds(spot.mobTypes, mobTypeById, "Mob types");
  unknownIds(spot.rewards, rewardById, "Rewards");
  unknownIds(spot.weakness, elementById, "Weakness");
  unknownIds(spot.resistance, elementById, "Resistance");
  unknownIds(spot.incoming, elementById, "Incoming damage");

  if (!preparationById.has(spot.preparation)) {
    issues.push(`Preparation: unknown preset "${spot.preparation}"`);
  }

  if (!inventoryById.has(spot.inventory)) {
    issues.push(`Inventory: unknown preset "${spot.inventory}"`);
  }

  return issues;
}
