import { elements } from "./config";
import type { Monster, MonsterLibraryEntry } from "./schema";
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
  resistance: string[];
  incoming: string[];
  weaknessCounts: ElementWeight[];
  resistanceCounts: ElementWeight[];
  incomingCounts: ElementWeight[];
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
    resists: [...entry.resists],
    weakness: [...entry.weakness],
    spells: entry.spells.map((spell) => ({ ...spell }))
  };
}

export function blankMonster(level: number | null): Monster {
  return {
    id: "monster",
    name: "New monster",
    level,
    count: 1,
    resists: [],
    weakness: [],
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

function addWeight(
  target: Map<string, ElementWeight>,
  id: string,
  weight: number
) {
  const current = target.get(id) ?? { id, weight: 0, monsters: 0 };
  current.weight += weight;
  current.monsters += 1;
  target.set(id, current);
}

function sortedWeights(target: Map<string, ElementWeight>): ElementWeight[] {
  return [...target.values()].sort(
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

export function suggestProfile(monsters: Monster[]): MonsterSuggestions {
  const weakness = new Map<string, ElementWeight>();
  const resistance = new Map<string, ElementWeight>();
  const incoming = new Map<string, ElementWeight>();
  let damageSpellCount = 0;
  let monsterCount = 0;

  for (const monster of monsters) {
    const weight = Math.max(1, monster.count);
    monsterCount += weight;

    for (const id of new Set(monster.weakness)) {
      addWeight(weakness, id, weight);
    }
    for (const id of new Set(monster.resists)) {
      addWeight(resistance, id, weight);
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

  const weaknessCounts = sortedWeights(weakness);
  const resistanceCounts = sortedWeights(resistance);
  const incomingCounts = sortedWeights(incoming);

  const suggestedWeakness = significantCounts(
    weaknessCounts.filter((entry) => entry.weight > (resistance.get(entry.id)?.weight ?? 0))
  ).map((entry) => entry.id);
  const suggestedResistance = significantCounts(
    resistanceCounts.filter((entry) => entry.weight > (weakness.get(entry.id)?.weight ?? 0))
  ).map((entry) => entry.id);
  const suggestedIncoming = significantCounts(incomingCounts).map((entry) => entry.id);

  const conflicts = elements
    .filter((element) => {
      const weak = weakness.get(element.id)?.weight ?? 0;
      const resist = resistance.get(element.id)?.weight ?? 0;
      return weak > 0 && resist > 0;
    })
    .map(
      (element) =>
        `${element.name}: weak for ${weakness.get(element.id)?.weight ?? 0} mobs, resisted by ${
          resistance.get(element.id)?.weight ?? 0
        }`
    );

  return {
    weakness: suggestedWeakness,
    resistance: suggestedResistance,
    incoming: suggestedIncoming,
    weaknessCounts,
    resistanceCounts,
    incomingCounts,
    monsterCount,
    damageSpellCount,
    conflicts
  };
}

export function dominantDamage(monsters: Monster[]): string | null {
  return suggestProfile(monsters).incoming[0] ?? null;
}
