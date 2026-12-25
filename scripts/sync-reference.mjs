import { writeFile } from "node:fs/promises";

const CDN = "https://cdn.projectgorgon.com/v492/data";
const SKILLS_OUTPUT = new URL("../src/data/skills.json", import.meta.url);
const ITEMS_OUTPUT = new URL("../src/data/items.json", import.meta.url);
const ABILITIES_OUTPUT = new URL("../src/data/abilities.json", import.meta.url);
const TOOLTIPS_OUTPUT = new URL("../src/data/item-tooltips.json", import.meta.url);
const USER_AGENT = "GorgonFarming/0.2 reference sync";

async function getJson(url) {
  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!response.ok) {
    throw new Error(`${response.status} ${url}`);
  }
  return response.json();
}

function humanize(value) {
  return value
    .replace(/_/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim();
}

function slugify(value) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .replace(/_/g, "-")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function titleCaseWords(value) {
  return value
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((word) => word[0] + word.slice(1).toLowerCase())
    .join(" ");
}

const FLAT_EFFECTS = {
  MAX_ARMOR: "Max Armor",
  COMBAT_REFRESH_POWER_DELTA: "Combat Refresh Power",
  COMBAT_REFRESH_ARMOR_DELTA: "Combat Refresh Armor",
  COMBAT_REFRESH_HEALTH_DELTA: "Combat Refresh Health",
  NONCOMBAT_REGEN_POWER_DELTA: "Non-Combat Power Regeneration",
  NONCOMBAT_REGEN_HEALTH_DELTA: "Non-Combat Health Regeneration",
  COMBAT_REGEN_POWER_DELTA: "Combat Power Regeneration",
  COMBAT_REGEN_HEALTH_DELTA: "Combat Health Regeneration",
  NONCOMBAT_REGEN_METABOLISM_DELTA: "Non-Combat Metabolism Regeneration",
  MAX_HEALTH: "Max Health",
  MAX_POWER: "Max Power",
  MAX_INVENTORY_SIZE: "Inventory Size",
  MAX_BODYHEAT: "Max Body Heat",
  MAX_BREATH: "Max Breath",
  MAX_SADDLEBAG_VAULT_SIZE: "Saddlebag Vault Size",
  SPRINT_BOOST: "Sprint Speed",
  JUMP_BURST: "Jump Power",
  NONCOMBAT_SPRINT_BOOST: "Non-Combat Sprint Speed"
};

const PERCENT_EFFECTS = {
  AVOID_DEATH_CHANCE: "Avoid Death Chance",
  FALLING_DAMAGE_MOD: "Falling Damage Modifier",
  TAUNT_MOD: "Threat Modifier"
};

const DAMAGE_TYPES = new Set([
  "SLASHING",
  "PIERCING",
  "CRUSHING",
  "FIRE",
  "COLD",
  "ELECTRICITY",
  "TRAUMA",
  "POISON",
  "PSYCHIC",
  "ACID",
  "NATURE",
  "DARKNESS",
  "DEMONIC",
  "UNIVERSAL",
  "ELITE"
]);

function isDamageType(value) {
  const parts = value.split("_").filter(Boolean);
  return parts.length > 0 && parts.every((part) => DAMAGE_TYPES.has(part));
}

function splitDirection(value) {
  if (value.endsWith("_DIRECT")) {
    return { base: value.slice(0, -"_DIRECT".length), suffix: " (Direct)" };
  }
  if (value.endsWith("_INDIRECT")) {
    return { base: value.slice(0, -"_INDIRECT".length), suffix: " (Indirect)" };
  }
  return { base: value, suffix: "" };
}

function formatStat(label, value, mode) {
  const scaled = mode === "percent" ? value * 100 : value;
  const rounded = Math.round(scaled * 100) / 100;
  if (rounded === 0) return null;
  const sign = rounded > 0 ? "+" : "-";
  const unit = mode === "percent" ? "%" : "";
  return `${label} ${sign}${Math.abs(rounded)}${unit}`;
}

const skillsRaw = await getJson(`${CDN}/skills.json`);
const skillNameByKey = new Map(
  Object.entries(skillsRaw).map(([key, skill]) => [
    key,
    typeof skill?.Name === "string" && skill.Name.trim() ? skill.Name.trim() : humanize(key)
  ])
);
const skillTokenNames = new Map(
  [...skillNameByKey.entries()].map(([key, name]) => [
    key.replace(/[^a-z0-9]/gi, "").toLowerCase(),
    name
  ])
);

function resolveSkillName(raw) {
  const normalized = raw.replace(/[^a-z0-9]/gi, "").toLowerCase();
  if (skillTokenNames.has(normalized)) return skillTokenNames.get(normalized);
  if (normalized.startsWith("all")) {
    const rest = normalized.slice(3);
    if (skillTokenNames.has(rest)) return `All ${skillTokenNames.get(rest)}`;
  }
  return null;
}

function formatEffectLine(rawLine) {
  const line = rawLine.trim();
  if (!line) return null;
  const match = line.match(/^\{([A-Z0-9_]+)\}\{(-?[0-9.]+)\}$/);
  if (!match) {
    return line.includes("{") ? null : line;
  }
  const token = match[1];
  const value = Number(match[2]);
  if (!Number.isFinite(value) || value === 0) return null;
  if (FLAT_EFFECTS[token]) return formatStat(FLAT_EFFECTS[token], value, "flat");
  if (PERCENT_EFFECTS[token]) return formatStat(PERCENT_EFFECTS[token], value, "percent");
  if (token.startsWith("BOOST_SKILL_")) {
    const skill = resolveSkillName(token.slice("BOOST_SKILL_".length));
    return skill ? formatStat(`${skill} Skill`, value, "flat") : null;
  }
  if (token.startsWith("MOD_SKILL_")) {
    const skill = resolveSkillName(token.slice("MOD_SKILL_".length));
    return skill ? formatStat(`${skill} Skill Modifier`, value, "percent") : null;
  }
  if (token.startsWith("MITIGATION_")) {
    const { base, suffix } = splitDirection(token.slice("MITIGATION_".length));
    if (!base) return null;
    return formatStat(`${titleCaseWords(base)} Mitigation${suffix}`, value, "flat");
  }
  if (token.startsWith("BOOST_")) {
    const { base, suffix } = splitDirection(token.slice("BOOST_".length));
    if (!isDamageType(base)) return null;
    return formatStat(`${titleCaseWords(base)} Damage${suffix}`, value, "flat");
  }
  if (token.startsWith("VULN_")) {
    const { base, suffix } = splitDirection(token.slice("VULN_".length));
    if (!isDamageType(base)) return null;
    return formatStat(`${titleCaseWords(base)} Vulnerability${suffix}`, value, "percent");
  }
  if (token.startsWith("MOD_")) {
    const { base, suffix } = splitDirection(token.slice("MOD_".length));
    if (!isDamageType(base)) return null;
    return formatStat(`${titleCaseWords(base)} Damage Modifier${suffix}`, value, "percent");
  }
  if (token.startsWith("EVASION_CHANCE_")) {
    return formatStat(
      `${titleCaseWords(token.slice("EVASION_CHANCE_".length))} Evasion`,
      value,
      "percent"
    );
  }
  if (token.startsWith("IGNORE_CHANCE_")) {
    return formatStat(
      `Ignore ${titleCaseWords(token.slice("IGNORE_CHANCE_".length))} Chance`,
      value,
      "percent"
    );
  }
  if (token.startsWith("ACCURACY_DELTA_")) {
    return formatStat(
      `${titleCaseWords(token.slice("ACCURACY_DELTA_".length))} Accuracy`,
      value,
      "percent"
    );
  }
  return null;
}

const skills = Object.entries(skillsRaw)
  .map(([key, skill]) => ({
    id: slugify(key),
    name: typeof skill?.Name === "string" && skill.Name.trim() ? skill.Name.trim() : humanize(key)
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

const abilitiesRaw = await getJson(`${CDN}/abilities.json`);
const abilities = Object.entries(abilitiesRaw)
  .map(([key, ability]) => {
    const name = typeof ability?.Name === "string" ? ability.Name.trim() : "";
    const skillKey = typeof ability?.Skill === "string" ? ability.Skill.trim() : "";
    if (!name || !skillKey || skillKey === "Unknown" || /^\(internal/i.test(name)) return null;
    const description =
      typeof ability?.Description === "string" ? ability.Description.trim() : "";
    return {
      id: key,
      name,
      iconId: Number.isInteger(ability?.IconID) && ability.IconID > 0 ? ability.IconID : null,
      skill: skillNameByKey.get(skillKey) ?? humanize(skillKey),
      level: Number.isFinite(ability?.Level) ? ability.Level : 0,
      description
    };
  })
  .filter(Boolean)
  .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));

const itemsRaw = await getJson(`${CDN}/items.json`);
const items = Object.entries(itemsRaw)
  .map(([key, item]) => ({
    id: key,
    name: typeof item?.Name === "string" ? item.Name.trim() : "",
    iconId: Number.isInteger(item?.IconId) && item.IconId > 0 ? item.IconId : null
  }))
  .filter((item) => item.name)
  .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));

const tooltips = {};
for (const [id, item] of Object.entries(itemsRaw)) {
  if (!item || typeof item !== "object") continue;
  const entry = {};
  const description = typeof item.Description === "string" ? item.Description.trim() : "";
  if (description) entry.description = description;
  const effects = [];
  for (const line of Array.isArray(item.EffectDescs) ? item.EffectDescs : []) {
    if (typeof line !== "string") continue;
    const formatted = formatEffectLine(line);
    if (formatted && !effects.includes(formatted)) effects.push(formatted);
  }
  if (effects.length > 0) entry.effects = effects;
  const requires = [];
  if (item.SkillReqs && typeof item.SkillReqs === "object") {
    for (const [key, level] of Object.entries(item.SkillReqs)) {
      if (!Number.isFinite(Number(level))) continue;
      const label = skillNameByKey.get(key) ?? humanize(key);
      requires.push(`${label} ${level}+`);
    }
  }
  if (requires.length > 0) entry.requires = requires;
  if (typeof item.EquipSlot === "string" && item.EquipSlot.trim()) {
    entry.slot = item.EquipSlot.trim();
  }
  if (Number.isFinite(item.MaxStackSize) && item.MaxStackSize > 1) {
    entry.stack = item.MaxStackSize;
  }
  if (Number.isFinite(item.NumUses) && item.NumUses > 0) {
    entry.uses = item.NumUses;
  }
  if (Number.isFinite(item.Value) && item.Value > 0) {
    entry.value = item.Value;
  }
  if (Object.keys(entry).length > 0) tooltips[id] = entry;
}

await writeFile(SKILLS_OUTPUT, `${JSON.stringify(skills, null, 2)}\n`);
await writeFile(ITEMS_OUTPUT, `${JSON.stringify(items)}\n`);
await writeFile(ABILITIES_OUTPUT, `${JSON.stringify(abilities)}\n`);
await writeFile(TOOLTIPS_OUTPUT, `${JSON.stringify(tooltips)}\n`);

console.log(
  `Wrote ${skills.length} skills, ${items.length} items, ${abilities.length} abilities and ${Object.keys(tooltips).length} item tooltips`
);
