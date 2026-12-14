import type { SpellKind } from "./schema";

export const spellKindLabels: Record<SpellKind, string> = {
  damage: "Damage",
  heal: "Heal",
  buff: "Buff",
  debuff: "Debuff",
  utility: "Utility"
};
