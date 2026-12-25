import elementsJson from "../data/elements.json";
import tagsJson from "../data/tags.json";
import mobTypesJson from "../data/mobTypes.json";
import rewardsJson from "../data/rewards.json";
import preparationJson from "../data/preparation.json";
import inventoryJson from "../data/inventory.json";
import skillsJson from "../data/skills.json";

export type Tone = "amber" | "green" | "blue" | "violet" | "teal" | "red" | "slate";

export type ElementDef = {
  id: string;
  name: string;
  group: string;
  icon: string;
  note: string;
};

export type TagDef = {
  id: string;
  label: string;
  tone: Tone;
};

export type LabeledDef = {
  id: string;
  label: string;
  tone?: Tone;
};

export type Preset = {
  id: string;
  name: string;
  summary: string;
  extends: string | null;
  items: string[];
  slots?: number;
};

export type PresetCollection = {
  id: string;
  title: string;
  description: string;
  presets: Preset[];
};

export type SkillDef = {
  id: string;
  name: string;
};

export type ItemDef = {
  id: string;
  name: string;
  iconId: number | null;
};

export type AbilityDef = {
  id: string;
  name: string;
  iconId: number | null;
  skill: string;
  level: number;
  description: string;
};

export const elements = elementsJson as ElementDef[];
export const tags = tagsJson as TagDef[];
export const mobTypes = mobTypesJson as LabeledDef[];
export const rewards = rewardsJson as LabeledDef[];
export const preparation = preparationJson as PresetCollection;
export const inventory = inventoryJson as PresetCollection;
export const skills = skillsJson as SkillDef[];

export const elementGroups = ["Physical", "Elemental", "Internal", "Esoteric"];

export const elementById = new Map(elements.map((element) => [element.id, element]));
export const tagById = new Map(tags.map((tag) => [tag.id, tag]));
export const mobTypeById = new Map(mobTypes.map((mobType) => [mobType.id, mobType]));
export const rewardById = new Map(rewards.map((reward) => [reward.id, reward]));
export const preparationById = new Map(preparation.presets.map((preset) => [preset.id, preset]));
export const inventoryById = new Map(inventory.presets.map((preset) => [preset.id, preset]));
export const skillById = new Map(skills.map((skill) => [skill.id, skill]));

export function assetUrl(path: string): string {
  return `${import.meta.env.BASE_URL}${path}`;
}

export function itemIconUrl(iconId: number): string {
  return `https://cdn.projectgorgon.com/v492/icons/icon_${iconId}.png`;
}

export function presetChain(collection: PresetCollection, id: string): Preset[] {
  const chain: Preset[] = [];
  let current: Preset | undefined = collection.presets.find((preset) => preset.id === id);
  while (current) {
    chain.unshift(current);
    const parentId: string | null = current.extends;
    current = parentId ? collection.presets.find((preset) => preset.id === parentId) : undefined;
  }
  return chain;
}
