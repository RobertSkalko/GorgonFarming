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
    preparation: z.string().min(1, "Choose a preparation preset"),
    extraPreparation: optionalText,
    inventory: z.string().min(1, "Choose an inventory preset"),
    rewards: z.array(z.string()).default([]),
    description: z.string().min(1, "A description is required"),
    weakness: z.array(z.string()).default([]),
    resistance: z.array(z.string()).default([]),
    incoming: z.array(z.string()).default([])
  })
  .strict();

export type Spot = z.infer<typeof spotSchema>;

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
    preparation: "light",
    extraPreparation: "",
    inventory: "light",
    rewards: [],
    description: "",
    weakness: [],
    resistance: [],
    incoming: []
  };
}

export function issueList(error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path.join(".");
    return path ? `${path}: ${issue.message}` : issue.message;
  });
}
