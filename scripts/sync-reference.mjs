import { writeFile } from "node:fs/promises";

const CDN = "https://cdn.projectgorgon.com/v492/data";
const SKILLS_OUTPUT = new URL("../src/data/skills.json", import.meta.url);
const ITEMS_OUTPUT = new URL("../src/data/items.json", import.meta.url);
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

const skillsRaw = await getJson(`${CDN}/skills.json`);
const skills = Object.entries(skillsRaw)
  .map(([key, skill]) => ({
    id: slugify(key),
    name: typeof skill?.Name === "string" && skill.Name.trim() ? skill.Name.trim() : humanize(key)
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

const itemsRaw = await getJson(`${CDN}/items.json`);
const items = Object.entries(itemsRaw)
  .map(([key, item]) => ({
    id: key,
    name: typeof item?.Name === "string" ? item.Name.trim() : "",
    iconId: Number.isInteger(item?.IconId) && item.IconId > 0 ? item.IconId : null
  }))
  .filter((item) => item.name)
  .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));

await writeFile(SKILLS_OUTPUT, `${JSON.stringify(skills, null, 2)}\n`);
await writeFile(ITEMS_OUTPUT, `${JSON.stringify(items)}\n`);

console.log(`Wrote ${skills.length} skills and ${items.length} items`);
