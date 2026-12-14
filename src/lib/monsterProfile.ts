import { elements } from "./config";
import type { Monster, MonsterLibraryEntry } from "./schema";
import { slugify } from "./utils";

const elementOrder = new Map(elements.map((element, index) => [element.id, index]));

export type ElementCount = {
  id: string;
  monsters: number;
  spells: number;
};

export type MonsterSuggestions = {
  weakness: string[];
  resistance: string[];
  incoming: string[];
  weaknessCounts: ElementCount[];
  resistanceCounts: ElementCount[];
  incomingCounts: ElementCount[];
  monsterCount: number;
  damageSpellCount: number;
  conflicts: string[];
};

export function toSpotMonster(entry: MonsterLibraryEntry): Monster {
  return {
    id: entry.id,
    name: entry.name,
    level: entry.level,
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

function count(
  target: Map<string, ElementCount>,
  id: string,
  monsters: number,
  spells: number
) {
  const current = target.get(id) ?? { id, monsters: 0, spells: 0 };
  current.monsters += monsters;
  current.spells += spells;
  target.set(id, current);
}

function sortedCounts(target: Map<string, ElementCount>): ElementCount[] {
  return [...target.values()].sort(
    (a, b) =>
      b.monsters - a.monsters ||
      b.spells - a.spells ||
      (elementOrder.get(a.id) ?? 99) - (elementOrder.get(b.id) ?? 99)
  );
}

export function suggestProfile(monsters: Monster[]): MonsterSuggestions {
  const weakness = new Map<string, ElementCount>();
  const resistance = new Map<string, ElementCount>();
  const incoming = new Map<string, ElementCount>();
  let damageSpellCount = 0;

  for (const monster of monsters) {
    for (const id of new Set(monster.weakness)) {
      count(weakness, id, 1, 0);
    }
    for (const id of new Set(monster.resists)) {
      count(resistance, id, 1, 0);
    }
    const monsterDamage = new Set<string>();
    for (const spell of monster.spells) {
      if (spell.kind !== "damage" || !spell.element) continue;
      damageSpellCount += 1;
      monsterDamage.add(spell.element);
      count(incoming, spell.element, 0, 1);
    }
    for (const id of monsterDamage) {
      count(incoming, id, 1, 0);
    }
  }

  const weaknessCounts = sortedCounts(weakness);
  const resistanceCounts = sortedCounts(resistance);
  const incomingCounts = sortedCounts(incoming);

  const suggestedWeakness = weaknessCounts
    .filter((entry) => entry.monsters > (resistance.get(entry.id)?.monsters ?? 0))
    .map((entry) => entry.id);
  const suggestedResistance = resistanceCounts
    .filter((entry) => entry.monsters > (weakness.get(entry.id)?.monsters ?? 0))
    .map((entry) => entry.id);

  const conflicts = elements
    .filter((element) => {
      const weak = weakness.get(element.id)?.monsters ?? 0;
      const resist = resistance.get(element.id)?.monsters ?? 0;
      return weak > 0 && resist > 0;
    })
    .map(
      (element) =>
        `${element.name}: weak for ${weakness.get(element.id)?.monsters ?? 0}, resisted by ${
          resistance.get(element.id)?.monsters ?? 0
        }`
    );

  return {
    weakness: suggestedWeakness,
    resistance: suggestedResistance,
    incoming: incomingCounts.map((entry) => entry.id),
    weaknessCounts,
    resistanceCounts,
    incomingCounts,
    monsterCount: monsters.length,
    damageSpellCount,
    conflicts
  };
}

export function dominantDamage(monsters: Monster[]): string | null {
  return suggestProfile(monsters).incoming[0] ?? null;
}
