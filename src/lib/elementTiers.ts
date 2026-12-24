import {
  elementTiers,
  type ElementTier,
  type Monster,
  type Spot
} from "./schema";

export const elementTierLabels: Record<ElementTier, string> = {
  weak: "Weak",
  veryWeak: "Very weak",
  resist: "Resistant",
  veryResist: "Very resistant",
  immune: "Immune"
};

export const elementTierMarks: Record<ElementTier, string> = {
  weak: "+",
  veryWeak: "++",
  resist: "\u2212",
  veryResist: "\u2212\u2212",
  immune: "\u2715"
};

export const elementTierWeights: Record<ElementTier, number> = {
  weak: 1,
  veryWeak: 2,
  resist: 1,
  veryResist: 2,
  immune: 3
};

export const elementTierClassNames: Record<ElementTier, string> = {
  weak: "weak",
  veryWeak: "very-weak",
  resist: "resist",
  veryResist: "very-resist",
  immune: "immune"
};

export function elementTierClassName(tier: ElementTier): string {
  return `is-${elementTierClassNames[tier]}`;
}

export const monsterTierFields: Record<
  ElementTier,
  "weakness" | "veryWeakness" | "resists" | "veryResists" | "immune"
> = {
  weak: "weakness",
  veryWeak: "veryWeakness",
  resist: "resists",
  veryResist: "veryResists",
  immune: "immune"
};

export const spotTierFields: Record<
  ElementTier,
  "weakness" | "veryWeakness" | "resistance" | "veryResistance" | "immune"
> = {
  weak: "weakness",
  veryWeak: "veryWeakness",
  resist: "resistance",
  veryResist: "veryResistance",
  immune: "immune"
};

export function getMonsterTier(monster: Monster, id: string): ElementTier | null {
  for (const tier of elementTiers) {
    if (monster[monsterTierFields[tier]].includes(id)) return tier;
  }
  return null;
}

export function withMonsterTier(
  monster: Monster,
  id: string,
  tier: ElementTier | null
): Monster {
  const next: Monster = {
    ...monster,
    weakness: monster.weakness.filter((item) => item !== id),
    veryWeakness: monster.veryWeakness.filter((item) => item !== id),
    resists: monster.resists.filter((item) => item !== id),
    veryResists: monster.veryResists.filter((item) => item !== id),
    immune: monster.immune.filter((item) => item !== id)
  };
  if (tier) {
    const field = monsterTierFields[tier];
    next[field] = [...next[field], id];
  }
  return next;
}

export function monsterTierElements(
  monster: Pick<
    Monster,
    "weakness" | "veryWeakness" | "resists" | "veryResists" | "immune"
  >
): string[] {
  return elementTiers.flatMap((tier) => monster[monsterTierFields[tier]]);
}

export function getSpotTier(spot: Spot, id: string): ElementTier | null {
  for (const tier of elementTiers) {
    if (spot[spotTierFields[tier]].includes(id)) return tier;
  }
  return null;
}

export function withSpotTier(spot: Spot, id: string, tier: ElementTier | null): Spot {
  const next: Spot = {
    ...spot,
    weakness: spot.weakness.filter((item) => item !== id),
    veryWeakness: spot.veryWeakness.filter((item) => item !== id),
    resistance: spot.resistance.filter((item) => item !== id),
    veryResistance: spot.veryResistance.filter((item) => item !== id),
    immune: spot.immune.filter((item) => item !== id)
  };
  if (tier) {
    const field = spotTierFields[tier];
    next[field] = [...next[field], id];
  }
  return next;
}

export function spotTierElements(spot: Spot): string[] {
  return elementTiers.flatMap((tier) => spot[spotTierFields[tier]]);
}

export function spotIsWeakTo(spot: Spot, id: string): boolean {
  return spot.weakness.includes(id) || spot.veryWeakness.includes(id);
}
