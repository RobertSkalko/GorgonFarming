import { elements } from "./config";
import {
  elementTierWeights,
  monsterTierFields
} from "./elementTiers";
import {
  elementTiers,
  type ElementTier,
  type Monster,
  type MonsterLibraryEntry
} from "./schema";
import { slugify } from "./utils";

const elementOrder = new Map(elements.map((element, index) => [element.id, index]));

export const SIGNIFICANCE_FRACTION = 0.25;

export type ElementWeight = {
  id: string;
  weight: number;
  monsters: number;
};

export type MonsterSuggestions = {
  weakness: string[];
  veryWeakness: string[];
  resistance: string[];
  veryResistance: string[];
  immune: string[];
  incoming: string[];
  weaknessCounts: ElementWeight[];
  resistanceCounts: ElementWeight[];
  incomingCounts: ElementWeight[];
  elementTiers: Record<string, ElementTier>;
  monsterCount: number;
  damageSpellCount: number;
  conflicts: string[];
};

export function toSpotMonster(entry: MonsterLibraryEntry): Monster {
  return {
    id: entry.id,
    name: entry.name,
    level: entry.level,
    count: 1,
    weakness: [...entry.weakness],
    veryWeakness: [...entry.veryWeakness],
    resists: [...entry.resists],
    veryResists: [...entry.veryResists],
    immune: [...entry.immune],
    spells: entry.spells.map((spell) => ({ ...spell }))
  };
}

export function blankMonster(level: number | null): Monster {
  return {
    id: "monster",
    name: "New monster",
    level,
    count: 1,
    weakness: [],
    veryWeakness: [],
    resists: [],
    veryResists: [],
    immune: [],
    spells: []
  };
}

export function uniqueMonsterId(base: string, monsters: Monster[]): string {
  const used = new Set(monsters.map((monster) => monster.id));
  const root = slugify(base) || "monster";
  if (!used.has(root)) return root;
  let index = 2;
  while (used.has(`${root}-${index}`)) {
    index += 1;
  }
  return `${root}-${index}`;
}

function addWeight(target: Map<string, ElementWeight>, id: string, weight: number) {
  const current = target.get(id) ?? { id, weight: 0, monsters: 0 };
  current.weight += weight;
  current.monsters += 1;
  target.set(id, current);
}

function sortWeights(entries: ElementWeight[]): ElementWeight[] {
  return [...entries].sort(
    (a, b) =>
      b.weight - a.weight ||
      b.monsters - a.monsters ||
      (elementOrder.get(a.id) ?? 99) - (elementOrder.get(b.id) ?? 99)
  );
}

function significantCounts(counts: ElementWeight[]): ElementWeight[] {
  const top = counts[0]?.weight ?? 0;
  if (top <= 0) return [];
  return counts.filter((entry) => entry.weight >= top * SIGNIFICANCE_FRACTION);
}

type TierCounts = Record<ElementTier, number>;

type ElementScore = {
  id: string;
  tiers: TierCounts;
  monsters: number;
};

function emptyTierCounts(): TierCounts {
  return { weak: 0, veryWeak: 0, resist: 0, veryResist: 0, immune: 0 };
}

function weakSignal(score: ElementScore): number {
  return (
    score.tiers.weak * elementTierWeights.weak +
    score.tiers.veryWeak * elementTierWeights.veryWeak
  );
}

function resistSignal(score: ElementScore): number {
  return (
    score.tiers.resist * elementTierWeights.resist +
    score.tiers.veryResist * elementTierWeights.veryResist +
    score.tiers.immune * elementTierWeights.immune
  );
}

function pickTier(score: TierCounts, candidates: ElementTier[]): ElementTier {
  let best = candidates[0];
  let bestWeight = -1;
  for (const tier of candidates) {
    const weight = score[tier] * elementTierWeights[tier];
    if (weight > bestWeight) {
      best = tier;
      bestWeight = weight;
    }
  }
  return best;
}

export function suggestProfile(monsters: Monster[]): MonsterSuggestions {
  const scores = new Map<string, ElementScore>();
  const incoming = new Map<string, ElementWeight>();
  let damageSpellCount = 0;
  let monsterCount = 0;

  for (const monster of monsters) {
    const weight = Math.max(1, monster.count);
    monsterCount += weight;

    const seen = new Set<string>();
    for (const tier of elementTiers) {
      for (const id of new Set(monster[monsterTierFields[tier]])) {
        let score = scores.get(id);
        if (!score) {
          score = { id, tiers: emptyTierCounts(), monsters: 0 };
          scores.set(id, score);
        }
        score.tiers[tier] += weight;
        if (!seen.has(id)) {
          score.monsters += 1;
          seen.add(id);
        }
      }
    }

    const monsterDamage = new Map<string, number>();
    for (const spell of monster.spells) {
      if (spell.kind !== "damage" || !spell.element) continue;
      damageSpellCount += weight;
      monsterDamage.set(spell.element, (monsterDamage.get(spell.element) ?? 0) + 1);
    }
    for (const id of monsterDamage.keys()) {
      addWeight(incoming, id, weight);
    }
  }

  const weaknessCounts: ElementWeight[] = [];
  const resistanceCounts: ElementWeight[] = [];
  const weakCandidates: ElementWeight[] = [];
  const resistCandidates: ElementWeight[] = [];
  const candidateTiers = new Map<string, ElementTier>();

  for (const score of scores.values()) {
    const weak = weakSignal(score);
    const resist = resistSignal(score);

    if (weak > 0) {
      weaknessCounts.push({ id: score.id, weight: weak, monsters: score.monsters });
    }
    if (resist > 0) {
      resistanceCounts.push({ id: score.id, weight: resist, monsters: score.monsters });
    }

    if (weak > resist) {
      weakCandidates.push({ id: score.id, weight: weak, monsters: score.monsters });
      candidateTiers.set(score.id, pickTier(score.tiers, ["veryWeak", "weak"]));
    } else if (resist > weak) {
      resistCandidates.push({ id: score.id, weight: resist, monsters: score.monsters });
      candidateTiers.set(score.id, pickTier(score.tiers, ["immune", "veryResist", "resist"]));
    }
  }

  const sortedWeaknessCounts = sortWeights(weaknessCounts);
  const sortedResistanceCounts = sortWeights(resistanceCounts);
  const incomingCounts = sortWeights([...incoming.values()]);

  const appliedWeak = significantCounts(sortWeights(weakCandidates));
  const appliedResist = significantCounts(sortWeights(resistCandidates));

  const weakness: string[] = [];
  const veryWeakness: string[] = [];
  const resistance: string[] = [];
  const veryResistance: string[] = [];
  const immune: string[] = [];
  const suggestedTiers: Record<string, ElementTier> = {};

  for (const entry of appliedWeak) {
    const tier = candidateTiers.get(entry.id) ?? "weak";
    suggestedTiers[entry.id] = tier;
    if (tier === "veryWeak") {
      veryWeakness.push(entry.id);
    } else {
      weakness.push(entry.id);
    }
  }

  for (const entry of appliedResist) {
    const tier = candidateTiers.get(entry.id) ?? "resist";
    suggestedTiers[entry.id] = tier;
    if (tier === "immune") {
      immune.push(entry.id);
    } else if (tier === "veryResist") {
      veryResistance.push(entry.id);
    } else {
      resistance.push(entry.id);
    }
  }

  const conflicts = elements.flatMap((element) => {
    const score = scores.get(element.id);
    if (!score) return [];
    const weak = weakSignal(score);
    const resist = resistSignal(score);
    return weak > 0 && resist > 0
      ? [`${element.name}: weak signal ${weak}, resistant signal ${resist}`]
      : [];
  });

  return {
    weakness,
    veryWeakness,
    resistance,
    veryResistance,
    immune,
    incoming: significantCounts(incomingCounts).map((entry) => entry.id),
    weaknessCounts: sortedWeaknessCounts,
    resistanceCounts: sortedResistanceCounts,
    incomingCounts,
    elementTiers: suggestedTiers,
    monsterCount,
    damageSpellCount,
    conflicts
  };
}

export function dominantDamage(monsters: Monster[]): string | null {
  return suggestProfile(monsters).incoming[0] ?? null;
}
