import {
  elementById,
  inventoryById,
  mobTypeById,
  preparationById,
  rewardById,
  skillById,
  tagById
} from "./config";
import {
  elementTierLabels,
  monsterTierFields,
  spotTierFields
} from "./elementTiers";
import {
  elementTiers,
  type ElementTier,
  type Spot
} from "./schema";

function tierConflicts(
  lists: [ElementTier, string[]][],
  label: string,
  issues: string[]
) {
  const seen = new Map<string, ElementTier>();
  for (const [tier, ids] of lists) {
    const own = new Set<string>();
    for (const id of ids) {
      if (own.has(id)) {
        issues.push(
          `${label}: duplicate ${elementTierLabels[tier].toLowerCase()} element "${id}"`
        );
      }
      own.add(id);
      const previous = seen.get(id);
      if (previous && previous !== tier) {
        issues.push(
          `${label}: "${id}" is listed as both ${elementTierLabels[
            previous
          ].toLowerCase()} and ${elementTierLabels[tier].toLowerCase()}`
        );
      } else if (!previous) {
        seen.set(id, tier);
      }
    }
  }
}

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
  unknownIds(spot.incoming, elementById, "Incoming damage");

  const spotTierLists = elementTiers.map(
    (tier) => [tier, spot[spotTierFields[tier]]] as [ElementTier, string[]]
  );
  for (const [tier, ids] of spotTierLists) {
    unknownIds(ids, elementById, `Damage profile ${elementTierLabels[tier].toLowerCase()}`);
  }
  tierConflicts(spotTierLists, "Damage profile", issues);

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

  const abilityLists: [string, Spot["requiredAbilities"]][] = [
    ["Required abilities", spot.requiredAbilities],
    ["Recommended abilities", spot.recommendedAbilities]
  ];

  for (const [label, abilities] of abilityLists) {
    const abilityIds = new Set<string>();
    for (const ability of abilities) {
      if (abilityIds.has(ability.id)) {
        issues.push(`${label}: duplicate ability "${ability.id}"`);
      }
      abilityIds.add(ability.id);
    }
  }

  for (const ability of spot.requiredAbilities) {
    if (
      spot.recommendedAbilities.some((recommended) => recommended.id === ability.id)
    ) {
      issues.push(
        `Abilities to bring: "${ability.name}" is listed as both required and recommended`
      );
    }
  }

  const monsterIds = new Set<string>();
  for (const monster of spot.monsters) {
    const label = `Monster ${monster.name || monster.id}`;
    if (monsterIds.has(monster.id)) {
      issues.push(`Monsters: duplicate id "${monster.id}"`);
    }
    monsterIds.add(monster.id);
    const monsterTierLists = elementTiers.map(
      (tier) => [tier, monster[monsterTierFields[tier]]] as [ElementTier, string[]]
    );
    for (const [tier, ids] of monsterTierLists) {
      unknownIds(ids, elementById, `${label} ${elementTierLabels[tier].toLowerCase()}`);
    }
    tierConflicts(monsterTierLists, label, issues);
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
