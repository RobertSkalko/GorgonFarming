import { z } from "zod";

const optionalText = z.string().optional();

export const levelRangeSchema = z
  .object({
    min: z.number().int().min(1).max(100),
    max: z.number().int().min(1).max(100)
  })
  .strict()
  .refine((range) => range.max >= range.min, {
    message: "Maximum level must be at least the minimum level",
    path: ["max"]
  });

export const spellKindSchema = z.enum(["damage", "heal", "buff", "debuff", "utility"]);

export const elementTiers = ["weak", "veryWeak", "resist", "veryResist", "immune"] as const;
export const elementTierSchema = z.enum(elementTiers);
export type ElementTier = (typeof elementTiers)[number];

export const monsterSpellSchema = z
  .object({
    name: z.string().min(1, "A spell name is required"),
    kind: spellKindSchema,
    element: z.string().nullable().optional()
  })
  .strict()
  .superRefine((spell, context) => {
    if (spell.kind === "damage" && !spell.element) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Damage spells need an element",
        path: ["element"]
      });
    }
  });

const monsterBaseSchema = z
  .object({
    id: z
      .string()
      .min(1, "A monster id is required")
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single dashes"),
    name: z.string().min(1, "A monster name is required"),
    level: z.number().int().min(1).max(100).nullable().default(null),
    weakness: z.array(z.string()).default([]),
    veryWeakness: z.array(z.string()).default([]),
    resists: z.array(z.string()).default([]),
    veryResists: z.array(z.string()).default([]),
    immune: z.array(z.string()).default([]),
    spells: z.array(monsterSpellSchema).default([])
  })
  .strict();

export const monsterSchema = monsterBaseSchema.extend({
  count: z.number().int().min(1, "Count must be at least 1").max(9999).default(1)
});

export const monsterLibraryEntrySchema = monsterBaseSchema.extend({
  area: z.string().min(1),
  levelMin: z.number().int().min(1).max(100).nullable(),
  levelMax: z.number().int().min(1).max(100).nullable(),
  mobType: z.string().nullable()
});

export type Monster = z.infer<typeof monsterSchema>;
export type MonsterLibraryEntry = z.infer<typeof monsterLibraryEntrySchema>;
export type MonsterSpell = z.infer<typeof monsterSpellSchema>;
export type SpellKind = z.infer<typeof spellKindSchema>;

export const availabilitySchema = z
  .object({
    always: z.boolean().default(true),
    restrictions: z.string().default("")
  })
  .strict()
  .superRefine((availability, context) => {
    if (!availability.always && !availability.restrictions.trim()) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Describe the availability restrictions",
        path: ["restrictions"]
      });
    }
  });

export const skillRequirementSchema = z
  .object({
    skill: z.string().min(1, "Choose a skill"),
    level: z.number().int().min(1, "Level must be at least 1").max(100, "Level cannot exceed 100")
  })
  .strict();

export const itemRefSchema = z
  .object({
    id: z
      .string()
      .min(1, "An item id is required")
      .regex(/^[a-z0-9]+(?:[_-][a-z0-9]+)*$/, "Use lowercase letters, numbers, underscores and dashes"),
    name: z.string().min(1, "An item name is required"),
    iconId: z.number().int().min(1).nullable().default(null)
  })
  .strict();

export const abilityRefSchema = z
  .object({
    id: z
      .string()
      .min(1, "An ability id is required")
      .regex(/^[a-z0-9]+(?:[_-][a-z0-9]+)*$/, "Use lowercase letters, numbers, underscores and dashes"),
    name: z.string().min(1, "An ability name is required"),
    iconId: z.number().int().min(1).nullable().default(null)
  })
  .strict();

export const spotSchema = z
  .object({
    id: z
      .string()
      .min(1, "An id is required")
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single dashes"),
    name: z.string().min(1, "A name is required"),
    icon: optionalText,
    location: optionalText,
    tags: z.array(z.string()).default([]),
    mobLevels: levelRangeSchema,
    recommendedLevels: z
      .object({
        solo: z.number().int().min(1).max(100).nullable().optional(),
        group: z.number().int().min(1).max(100).nullable().optional()
      })
      .strict(),
    mobTypes: z.array(z.string()).default([]),
    availability: availabilitySchema.default({ always: true, restrictions: "" }),
    skillRequirements: z.array(skillRequirementSchema).default([]),
    preparation: z.string().min(1, "Choose a preparation preset"),
    extraPreparation: optionalText,
    inventory: z.string().min(1, "Choose an inventory preset"),
    requiredItems: z.array(itemRefSchema).default([]),
    suggestedItems: z.array(itemRefSchema).default([]),
    requiredAbilities: z.array(abilityRefSchema).default([]),
    recommendedAbilities: z.array(abilityRefSchema).default([]),
    rewards: z.array(z.string()).default([]),
    importantLoot: z.array(itemRefSchema).default([]),
    monsters: z.array(monsterSchema).default([]),
    description: z.string().min(1, "A description is required"),
    weakness: z.array(z.string()).default([]),
    veryWeakness: z.array(z.string()).default([]),
    resistance: z.array(z.string()).default([]),
    veryResistance: z.array(z.string()).default([]),
    immune: z.array(z.string()).default([]),
    incoming: z.array(z.string()).default([])
  })
  .strict();

export type Spot = z.infer<typeof spotSchema>;
export type SkillRequirement = z.infer<typeof skillRequirementSchema>;
export type ItemRef = z.infer<typeof itemRefSchema>;
export type AbilityRef = z.infer<typeof abilityRefSchema>;

export function blankSpot(): Spot {
  return {
    id: "",
    name: "",
    icon: "",
    location: "",
    tags: [],
    mobLevels: { min: 1, max: 5 },
    recommendedLevels: { solo: null, group: null },
    mobTypes: [],
    availability: { always: true, restrictions: "" },
    skillRequirements: [],
    preparation: "light",
    extraPreparation: "",
    inventory: "light",
    requiredItems: [],
    suggestedItems: [],
    requiredAbilities: [],
    recommendedAbilities: [],
    rewards: [],
    importantLoot: [],
    monsters: [],
    description: "",
    weakness: [],
    veryWeakness: [],
    resistance: [],
    veryResistance: [],
    immune: [],
    incoming: []
  };
}

export function issueList(error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path.join(".");
    return path ? `${path}: ${issue.message}` : issue.message;
  });
}
