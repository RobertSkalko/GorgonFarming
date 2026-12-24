import {
  elementById,
  inventoryById,
  mobTypeById,
  preparationById,
  rewardById,
  skillById,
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

  const skillIds = new Set<string>();
  for (const requirement of spot.skillRequirements) {
    if (!skillById.has(requirement.skill)) {
      issues.push(`Skill requirements: unknown skill "${requirement.skill}"`);
    }
    if (skillIds.has(requirement.skill)) {
      issues.push(`Skill requirements: duplicate skill "${requirement.skill}"`);
    }
    skillIds.add(requirement.skill);
  }

  const itemLists: [string, Spot["importantLoot"]][] = [
    ["Required items", spot.requiredItems],
    ["Suggested items", spot.suggestedItems],
    ["Important loot", spot.importantLoot]
  ];

  for (const [label, items] of itemLists) {
    const itemIds = new Set<string>();
    for (const item of items) {
      if (itemIds.has(item.id)) {
        issues.push(`${label}: duplicate item "${item.id}"`);
      }
      itemIds.add(item.id);
    }
  }

  for (const item of spot.requiredItems) {
    if (spot.suggestedItems.some((suggested) => suggested.id === item.id)) {
      issues.push(`Items to bring: "${item.name}" is listed as both required and suggested`);
    }
  }

  const monsterIds = new Set<string>();
  for (const monster of spot.monsters) {
    const label = `Monster ${monster.name || monster.id}`;
    if (monsterIds.has(monster.id)) {
      issues.push(`Monsters: duplicate id "${monster.id}"`);
    }
    monsterIds.add(monster.id);
    unknownIds(monster.weakness, elementById, `${label} weakness`);
    unknownIds(monster.resists, elementById, `${label} resists`);
    for (const spell of monster.spells) {
      if (spell.element && !elementById.has(spell.element)) {
        issues.push(`${label} spell "${spell.name}": unknown element "${spell.element}"`);
      }
    }
  }

  if (!preparationById.has(spot.preparation)) {
    issues.push(`Preparation: unknown preset "${spot.preparation}"`);
  }

  if (!inventoryById.has(spot.inventory)) {
    issues.push(`Inventory: unknown preset "${spot.inventory}"`);
  }

  return issues;
}
