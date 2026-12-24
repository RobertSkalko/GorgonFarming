import { writeFile } from "node:fs/promises";

const CDN = "https://cdn.projectgorgon.com/v492/data";
const WIKI = "https://wiki.projectgorgon.com/api.php";
const OUTPUT = new URL("../src/data/monsters.json", import.meta.url);
const TITLE_BATCH = 50;
const USER_AGENT = "GorgonFarming/0.2 monster library sync";

const ELEMENT_ALIASES = new Map([
  ["slashing", "slashing"],
  ["piercing", "piercing"],
  ["crushing", "crushing"],
  ["fire", "fire"],
  ["cold", "cold"],
  ["electricity", "electricity"],
  ["electricty", "electricity"],
  ["trauma", "trauma"],
  ["poison", "poison"],
  ["psychic", "psychic"],
  ["acid", "acid"],
  ["nature", "nature"],
  ["darkness", "darkness"]
]);

const DAMAGE_TYPES = new Map([
  ["Slashing", "slashing"],
  ["Piercing", "piercing"],
  ["Crushing", "crushing"],
  ["Fire", "fire"],
  ["Cold", "cold"],
  ["Electricity", "electricity"],
  ["Trauma", "trauma"],
  ["Poison", "poison"],
  ["Psychic", "psychic"],
  ["Acid", "acid"],
  ["Nature", "nature"],
  ["Darkness", "darkness"]
]);

async function getJson(url) {
  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!response.ok) {
    throw new Error(`${response.status} ${url}`);
  }
  return response.json();
}

async function getWikitext(titles) {
  const pages = new Map();
  for (let index = 0; index < titles.length; index += TITLE_BATCH) {
    const batch = titles.slice(index, index + TITLE_BATCH);
    const query = new URLSearchParams({
      action: "query",
      prop: "revisions",
      rvprop: "content",
      rvslots: "main",
      redirects: "1",
      format: "json",
      formatversion: "2",
      titles: batch.join("|")
    });
    const data = await getJson(`${WIKI}?${query.toString()}`);
    for (const page of data.query?.pages ?? []) {
      if (page.missing || !page.title) continue;
      const revision = page.revisions?.[0];
      const content = revision?.slots?.main?.content ?? revision?.content;
      if (typeof content === "string") {
        pages.set(page.title, content);
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 180));
  }
  return pages;
}

function slugify(value) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function normalize(value) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function cleanMonsterName(title) {
  return title.replace(/\s*\((?:mob|MOB)\)$/, "").trim();
}

function cleanText(value) {
  return value
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, "")
    .replace(/<\/?[^>]+>/g, "")
    .replace(/\[\[([^\]|]*\|)?([^\]]*)\]\]/g, "$2")
    .replace(/\{\{[^}]*\}\}/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanMobType(value) {
  if (!value) return null;
  const cleaned = cleanText(value);
  if (!cleaned || /^\?+$/.test(cleaned)) return null;
  return cleaned;
}

function parseInfobox(text) {
  const start = text.search(/\{\{\s*MOB infobox/i);
  if (start < 0) return {};
  const block = text.slice(start);
  const end = block.search(/\n\}\}/);
  const body = end >= 0 ? block.slice(0, end) : block.slice(0, 5000);
  const fields = new Map();
  for (const line of body.split("\n")) {
    const match = line.match(/^\|\s*([^=]+?)\s*=\s*(.*)$/);
    if (!match) continue;
    fields.set(match[1].trim().toLowerCase(), match[2].trim());
  }
  return Object.fromEntries(fields);
}

function splitList(value) {
  return value
    .replace(/<br\s*\/?>/gi, ",")
    .replace(/\{\{[^}]*\}\}/g, "")
    .replace(/\s+damage\b/gi, "")
    .split(/,|\band\b/gi)
    .map((item) => item.trim())
    .filter(Boolean);
}

function mapElements(value) {
  const ids = [];
  for (const item of splitList(value ?? "")) {
    const id = ELEMENT_ALIASES.get(item.toLowerCase().replace(/[^a-z]/g, ""));
    if (id && !ids.includes(id)) ids.push(id);
  }
  return ids;
}

function parseRange(value) {
  if (!value) return null;
  const match = value.match(/(\d{1,3})\s*(?:-|–|—|to)\s*(\d{1,3})/i);
  if (match) {
    const min = Number(match[1]);
    const max = Number(match[2]);
    if (min >= 1 && max <= 100 && max >= min) return { min, max };
  }
  const single = value.match(/(\d{1,3})/);
  if (single) {
    const level = Number(single[1]);
    if (level >= 1 && level <= 100) return { min: level, max: level };
  }
  return null;
}

function parseAreaLevel(text) {
  const match = text.match(/\|\s*(?:arealevel|pclevel|level)\s*=\s*([^\n|}]+)/i);
  return match ? parseRange(match[1]) : null;
}

function parseLootLevel(text) {
  const levels = [...text.matchAll(/\|\s*lootlevel\s*=\s*(\d{1,3})/gi)]
    .map((match) => Number(match[1]))
    .filter((level) => level >= 1 && level <= 100);
  if (!levels.length) return null;
  return { min: Math.min(...levels), max: Math.max(...levels) };
}

function prettify(value) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/([A-Za-z])(\d)/g, "$1 $2")
    .replace(/(\d)([A-Za-z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function displayName(ability, internalName) {
  const name = ability?.Name?.trim();
  const source = name || internalName;
  if (!source) return "";
  if (/[a-z0-9][A-Z]|[A-Z][A-Z][a-z]|_/.test(source)) return prettify(source);
  return source;
}

function classifyAbility(ability, internalName) {
  if (!ability && !internalName) return null;
  const element = DAMAGE_TYPES.get(ability?.DamageType ?? "") ?? null;
  const keywords = Array.isArray(ability?.Keywords) ? ability.Keywords.join(" ") : "";
  const text = `${internalName} ${ability?.Description ?? ""} ${ability?.SpecialInfo ?? ""} ${keywords}`.toLowerCase();
  let kind = "utility";
  if (/\b(heal|heals|healing|restore|restores|regenerate|regenerates)\b/.test(text)) {
    kind = "heal";
  } else if (element && !ability?.IsHarmless) {
    kind = "damage";
  } else if (/\b(resist|resistant|protect|shield|armor|boost|increase|haste|speed|reflect|next|double)\b/.test(text)) {
    kind = "buff";
  } else if (/\b(debuff|curse|mez|stun|fear|root|snare|slow|weaken|reduce)\b/.test(text)) {
    kind = "debuff";
  }
  return { name: displayName(ability, internalName), kind, element };
}

const TIER_FIELDS = {
  weak: "weakness",
  veryWeak: "veryWeakness",
  resist: "resists",
  veryResist: "veryResists",
  immune: "immune"
};

const TIER_PRIORITY = {
  weak: 1,
  veryWeak: 2,
  resist: 3,
  veryResist: 4,
  immune: 5
};

function resistancesFromAbility(ability) {
  if (!ability?.IsHarmless) return [];
  const text = `${ability.Description ?? ""} ${ability.SpecialInfo ?? ""}`;
  const patterns = [
    { pattern: /become\s+highly\s+resistant\s+to\s+([^.;]+)/gi, tier: "veryResist" },
    { pattern: /become\s+resistant\s+to\s+([^.;]+)/gi, tier: "resist" },
    {
      pattern: /(?:granting\s+you\s+|gain\s+\d+%\s+)?resistance\s+to\s+([^.;]+)/gi,
      tier: "resist"
    }
  ];
  const results = [];
  for (const { pattern, tier } of patterns) {
    for (const match of text.matchAll(pattern)) {
      for (const id of mapElements(match[1])) {
        results.push({ id, tier });
      }
    }
  }
  return results;
}

function findAiKey(text, title, ai, aiKeys) {
  const template = text.match(/\{\{:\s*AIP:([^}|]+)/i);
  if (template) {
    const key = template[1].trim();
    if (ai[key]) return key;
  }
  const direct = aiKeys.get(normalize(title));
  if (direct) return direct;
  return null;
}

function buildSpells(aiKey, ai, abilityByName) {
  const abilities = ai[aiKey]?.Abilities ?? {};
  const spells = [];
  const seen = new Set();
  for (const internalName of Object.keys(abilities)) {
    const ability = abilityByName.get(internalName);
    const spell = classifyAbility(ability, internalName);
    if (!spell) continue;
    const key = `${spell.name}|${spell.kind}|${spell.element ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    spells.push(spell);
  }
  return spells;
}

function buildTiers(aiKey, ai, abilityByName, infobox) {
  const wikiTiers = new Map();
  const abilityTiers = new Map();

  function setTier(target, id, tier) {
    const current = target.get(id);
    if (current && TIER_PRIORITY[current] > TIER_PRIORITY[tier]) return;
    target.set(id, tier);
  }

  for (const id of mapElements(infobox.effective)) setTier(wikiTiers, id, "weak");
  for (const id of mapElements(infobox.veffective)) setTier(wikiTiers, id, "veryWeak");
  for (const id of mapElements(infobox.ineffective)) setTier(wikiTiers, id, "resist");
  for (const id of mapElements(
    `${infobox.vineffective ?? ""}, ${infobox["very ineffective"] ?? ""}`
  )) {
    setTier(wikiTiers, id, "veryResist");
  }
  for (const id of mapElements(infobox.immune)) setTier(wikiTiers, id, "immune");

  const abilities = ai[aiKey]?.Abilities ?? {};
  for (const internalName of Object.keys(abilities)) {
    for (const { id, tier } of resistancesFromAbility(abilityByName.get(internalName))) {
      if (wikiTiers.has(id)) continue;
      setTier(abilityTiers, id, tier);
    }
  }

  const combined = new Map([...wikiTiers, ...abilityTiers]);
  const tiers = {
    weakness: [],
    veryWeakness: [],
    resists: [],
    veryResists: [],
    immune: []
  };
  for (const [id, tier] of combined) {
    tiers[TIER_FIELDS[tier]].push(id);
  }
  return tiers;
}

const areaRoot = await getJson(
  `${WIKI}?action=query&list=categorymembers&cmtitle=${encodeURIComponent(
    "Category:Creatures by Area"
  )}&cmlimit=500&format=json`
);

const areaCategories = (areaRoot.query?.categorymembers ?? [])
  .filter((member) => member.ns === 14)
  .map((member) => member.title);

const areas = [];
for (const category of areaCategories) {
  const data = await getJson(
    `${WIKI}?action=query&list=categorymembers&cmtitle=${encodeURIComponent(
      category
    )}&cmlimit=500&format=json`
  );
  const members = (data.query?.categorymembers ?? [])
    .filter((member) => member.ns === 0)
    .map((member) => member.title);
  const areaName = category.replace(/^Category:/, "").replace(/\s+Creatures$/i, "");
  areas.push({ category, areaName, members });
  await new Promise((resolve) => setTimeout(resolve, 180));
}

const ai = await getJson(`${CDN}/ai.json`);
const abilityData = await getJson(`${CDN}/abilities.json`);

const aiKeys = new Map();
for (const key of Object.keys(ai)) {
  aiKeys.set(normalize(key), key);
}

const abilityByName = new Map();
for (const ability of Object.values(abilityData)) {
  if (ability.InternalName && !abilityByName.has(ability.InternalName)) {
    abilityByName.set(ability.InternalName, ability);
  }
}

const allTitles = new Set(areas.flatMap((area) => area.members));
const allAreaTitles = areas.map((area) => area.areaName);
const pageText = await getWikitext([...allTitles, ...allAreaTitles]);

const areaLevels = new Map();
for (const area of areas) {
  const text = pageText.get(area.areaName) ?? "";
  areaLevels.set(area.areaName, parseAreaLevel(text));
}

const entries = [];
const usedIds = new Set();

for (const area of areas) {
  const areaLevel = areaLevels.get(area.areaName);
  for (const title of area.members) {
    const text = pageText.get(title);
    if (!text) continue;
    const infobox = parseInfobox(text);
    const aiKey = findAiKey(text, title, ai, aiKeys);
    const spells = aiKey ? buildSpells(aiKey, ai, abilityByName) : [];
    const tiers = buildTiers(aiKey, ai, abilityByName, infobox);
    const lootLevel = parseLootLevel(text);
    const levelRange = areaLevel ?? lootLevel;
    const level =
      levelRange != null ? Math.round((levelRange.min + levelRange.max) / 2) : null;
    const idBase = slugify(`${area.areaName} ${title}`) || slugify(title);
    let id = idBase;
    let suffix = 2;
    while (usedIds.has(id)) {
      id = `${idBase}-${suffix}`;
      suffix += 1;
    }
    usedIds.add(id);
    entries.push({
      id,
      name: cleanMonsterName(title),
      level,
      weakness: tiers.weakness,
      veryWeakness: tiers.veryWeakness,
      resists: tiers.resists,
      veryResists: tiers.veryResists,
      immune: tiers.immune,
      spells,
      area: area.areaName,
      levelMin: levelRange?.min ?? null,
      levelMax: levelRange?.max ?? null,
      mobType: cleanMobType(infobox.type)
    });
  }
}

entries.sort(
  (a, b) => a.name.localeCompare(b.name) || a.area.localeCompare(b.area) || a.id.localeCompare(b.id)
);

await writeFile(OUTPUT, `${JSON.stringify(entries, null, 2)}\n`, "utf8");
console.log(`Wrote ${entries.length} monsters to ${OUTPUT.pathname}`);
