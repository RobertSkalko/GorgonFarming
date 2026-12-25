# Gorgon Farming

A grindspot guide for **Project: Gorgon**. Browse, search and filter farming spots, share a single entry with your group, or open the editor to build a new one and export it as JSON.

## Run it

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

The build output in `dist/` is a static site. Routing uses the URL hash, so it works from any static host, including GitHub Pages and plain file folders.

## What is in the box

- **Spot browser** with search, tag filters, mob level range, solo level, and a "weak to damage" filter for build-specific farming.
- **Spot pages** with tags, mob/recommended levels, mob types, skill requirements, preparation tier, extra preparation, inventory tier, required and suggested items to bring, required and recommended abilities with icons, rewards, important loot with item icons, description, a full 12-element damage profile with five effectiveness tiers, incoming damage types, and a collapsible monster list with expandable monster cards showing levels, tiered weaknesses and resistances, and spells.
- **Preparation and inventory references** with Light, Medium and Heavy tiers and the spots that use each one.
- **Editor** that validates entries against a shared schema, previews the JSON live, imports existing entries, saves local drafts, and exports a JSON file ready to commit. It also includes skill requirement rows, searchable item and ability catalog lists for required items, suggested items, important loot, required abilities and recommended abilities, a browsable monster library and one-click damage profile suggestions.
- **Shareable links** such as `/#/spots/wolf-caves` and `/#/preparation/medium`.

## Adding a grindspot

Entries live as one JSON file per spot in `src/data/spots/`. The editor exports exactly the file you commit there.

```json
{
  "id": "wolf-caves",
  "name": "Wolf Caves",
  "icon": "wolf-caves.png",
  "location": "Kur Mountains",
  "tags": ["dungeon", "group-content", "soloable", "daily-quest"],
  "mobLevels": { "min": 40, "max": 50 },
  "recommendedLevels": { "group": 40, "solo": 60 },
  "mobTypes": ["normal", "elite", "boss"],
  "availability": { "always": true, "restrictions": "" },
  "skillRequirements": [
    { "skill": "skinning", "level": 45 },
    { "skill": "butchering", "level": 40 }
  ],
  "preparation": "medium",
  "extraPreparation": "Cold weather gear, a fear break and something for disease.",
  "inventory": "medium",
  "requiredItems": [
    { "id": "item_4402", "name": "Basic Skinning Knife", "iconId": 5169 },
    { "id": "item_4451", "name": "Butcher Knife", "iconId": 5401 }
  ],
  "suggestedItems": [
    { "id": "item_15017", "name": "Cold Resistance Potion", "iconId": 5153 },
    { "id": "item_1120", "name": "Fear Oil", "iconId": 5192 }
  ],
  "requiredAbilities": [
    { "id": "ability_1152", "name": "Many Cuts", "iconId": 2113 }
  ],
  "recommendedAbilities": [
    { "id": "ability_1161", "name": "Riposte", "iconId": 2233 }
  ],
  "rewards": ["loot", "xp", "skins"],
  "importantLoot": [
    { "id": "item_17207", "name": "Trophy Wolf Skin", "iconId": 5083 },
    { "id": "item_1255", "name": "Wolf Teeth", "iconId": 5639 }
  ],
  "description": "A dungeon in the Kur Mountains built around packs of wolves and their kin.",
  "weakness": ["fire", "slashing"],
  "veryWeakness": [],
  "resistance": ["cold"],
  "veryResistance": [],
  "immune": [],
  "incoming": ["cold", "slashing", "crushing"]
}
```

| Field | Meaning |
| --- | --- |
| `id` | Unique slug used in the link. Lowercase letters, numbers and dashes. |
| `name` | Display name. |
| `icon` | Optional filename in `public/icons/spots`. Initials are used when missing. |
| `location` | Zone or region. |
| `tags` | Any of the ids in `src/data/tags.json`. |
| `mobLevels` | `min` and `max` level of the mobs. |
| `recommendedLevels` | `solo` and/or `group`; use `null` or omit when not suitable. |
| `mobTypes` | Any of the ids in `src/data/mobTypes.json`. |
| `availability` | `always` plus optional `restrictions` text for event-only, seasonal or quest-gated spots. |
| `skillRequirements` | Optional list of `{ skill, level }` pairs; `skill` is an id from `src/data/skills.json` and `level` is 1-100. |
| `preparation` | Id from `src/data/preparation.json`. |
| `extraPreparation` | Free text for anything the tier does not cover. |
| `inventory` | Id from `src/data/inventory.json`. |
| `requiredItems` | Optional list of `{ id, name, iconId }` items players must bring or have on hand. |
| `suggestedItems` | Optional list of `{ id, name, iconId }` items that help but are not mandatory. |
| `requiredAbilities` | Optional list of `{ id, name, iconId }` abilities players must have available. |
| `recommendedAbilities` | Optional list of `{ id, name, iconId }` abilities that help but are not mandatory. |
| `rewards` | Any of the ids in `src/data/rewards.json`. |
| `importantLoot` | Optional list of `{ id, name, iconId }` items displayed as the spot's important loot. |
| `description` | Free text. Line breaks are preserved. |
| `weakness` | Damage type ids the mobs are weak to. Shown green with a plus. |
| `veryWeakness` | Damage type ids the mobs are very weak to. Shown green with a double plus. |
| `resistance` | Damage type ids the mobs resist. Shown red with a minus. |
| `veryResistance` | Damage type ids the mobs are very resistant to. Shown red with a double minus. |
| `immune` | Damage type ids the mobs are immune to. Shown gold with a cross. |
| `incoming` | Damage type ids the mobs deal. Shown as the resistance list. |
| `monsters` | Optional list of monsters found in the spot; see below. |

Damage type ids come from `src/data/elements.json`: `slashing`, `piercing`, `crushing`, `fire`, `cold`, `electricity`, `trauma`, `poison`, `psychic`, `acid`, `nature`, `darkness`.

Spots default to always available. Turn that off in the editor and describe the restriction, such as an event window, season, quest prerequisite or access key.

Skill requirements are meant for profession nodes and gated routes, such as Foraging 70 or Mining 50. `requiredItems` are the keys, tools or consumables needed to run the spot; `suggestedItems` are helpful extras such as resistance potions, fear breaks or healing supplies. `requiredAbilities` are the abilities a player must have available for the spot; `recommendedAbilities` are helpful extras that make the farm smoother or faster. `importantLoot` entries are the drops, reagents or materials worth listing on the spot page. Pick catalog items or abilities in the editor to capture their `id`, `name` and `iconId`, or add a custom entry by name (it falls back to an initials badge). The editor flags an item that appears in both the required and suggested lists, or an ability that appears in both the required and recommended lists.

The six bundled spots are sample content and are meant to be replaced with real entries.

## Monsters

Each spot can list the monsters you expect to fight. A monster records its own level, tiered weaknesses and resistances, and spells, and the editor can roll those up into the spot's damage profile:

```json
{
  "id": "wolf-cave-bloodthirsty-werewolf",
  "name": "Bloodthirsty Werewolf",
  "level": 45,
  "count": 6,
  "weakness": ["poison", "trauma"],
  "veryWeakness": [],
  "resists": ["slashing", "cold", "electricity"],
  "veryResists": [],
  "immune": [],
  "spells": [
    { "name": "Bite", "kind": "damage", "element": "crushing" },
    { "name": "Howl", "kind": "heal", "element": null }
  ]
}
```

| Field | Meaning |
| --- | --- |
| `id` | Stable slug, unique within the spot. |
| `name` | Display name. |
| `level` | Exact level when known, otherwise `null`. |
| `count` | How many of this monster the spot contains. Defaults to `1`. |
| `weakness` | Damage type ids the monster is weak to. |
| `veryWeakness` | Damage type ids the monster is very weak to. |
| `resists` | Damage type ids the monster resists. |
| `veryResists` | Damage type ids the monster is very resistant to. |
| `immune` | Damage type ids the monster is immune to. |
| `spells` | `name`, `kind` and optional `element`. |

Each element can only occupy one tier per monster or spot. The editor moves an element to the new tier when its select value changes, and validation flags any element listed in more than one tier.

Spell kinds are `damage`, `heal`, `buff`, `debuff` and `utility`. Damaging spells should carry an `element`; the other kinds can leave it `null`.

### Monster library

The editor's **Browse library** button opens the bundled monster library in `src/data/monsters.json`. Search by name, area, spell or element, filter by area and monster type, then add a result straight into the spot. Selecting an area also reveals an **Add all** button that pulls in every monster from that area at count `1`.

The monster library is a hybrid of two data sources. The wiki supplies the area categories, mob pages, level ranges and infobox effectiveness tiers (`effective`, `veffective`, `ineffective`, `vineffective`, `immune`). The CDN supplies `ai.json` and `abilities.json`, which are used to match each mob's ability set to its wiki page via the `AIP:` template, build spell lists and add passive resistance buffs. The CDN does not publish innate resistance tiers or spawn counts, so counts are entered manually on each monster.

Regenerate the library with:

```bash
npm run sync:monsters
```

The wiki does not publish an exact level for every monster, so library levels are approximated from area level ranges or loot level. Treat them as a starting point and correct the entry when you know better. Re-run the sync after a game patch to refresh abilities and resists.

### Damage profile suggestions

**Suggest from monsters** weights every monster by its `count` and effectiveness tier. Very weak and very resistant count double, and immune counts triple. Each element's winning tier becomes that element's spot summary tier: elements on the weak side populate `weakness` or `veryWeakness`, elements on the resistant side populate `resistance`, `veryResistance` or `immune`, and damaging spell elements become the incoming damage list. Weights are compared against the strongest signal for that list; anything below 25% of it is shown as minor and left out of the applied profile. Mixed signals are called out before anything is saved.

### Item, ability and skill catalogs

The editor's **Browse items** button searches `src/data/items.json`, a catalog of over 11,000 Project: Gorgon items with `id`, `name` and `iconId`. The **Browse abilities** button searches `src/data/abilities.json`, a catalog of over 4,000 player abilities with `id`, `name`, `iconId`, `skill`, `level` and `description`; the picker can search across those fields or filter by skill, and monster-only and internal abilities are excluded. Skill requirement rows use the full skill list in `src/data/skills.json`. Hovering or focusing an item shows a tooltip with its description, effects, skill requirements, equipment slot, stack size, uses and value, sourced from `src/data/item-tooltips.json`. All four files come from the public CDN (`skills.json`, `items.json` and `abilities.json`). Refresh them with:

```bash
npm run sync:reference
```

Item tooltips use descriptions and plain-text effects from the CDN item data. Common equipment stat tokens such as `MAX_ARMOR` and `COMBAT_REFRESH_HEALTH_DELTA` are converted to readable lines; tokens without a readable mapping are omitted, and custom items are not in the catalog so they show no tooltip.

The CDN exposes item and ability icons at `https://cdn.projectgorgon.com/v492/icons/icon_{IconId}.png` (verified against the live CDN), so items and abilities can show real art without bundling thousands of image files. If an icon fails to load, the page falls back to an initials badge.

## Editor and drafts

Open `/#/editor` to create, edit, import or export entries. Drafts are stored in the browser (`localStorage`) so you can iterate without a backend. A draft with the same id as a bundled spot overrides it locally; export the file and commit it to `src/data/spots/` to publish.

Imports are validated against the schema in `src/lib/schema.ts`, including checks that every referenced tag, element, reward, skill and preset id exists, that monster, item, ability and skill entries are not duplicated, and that no element is listed in conflicting effectiveness tiers.

## Icons

Element icons are stored in `public/icons/elements` and were taken from the [Project Gorgon wiki damage type icons](https://wiki.projectgorgon.com/wiki/Damage_Types). They are served locally rather than hotlinked.

Grindspot icons go in `public/icons/spots`. Set the entry's `icon` field to the filename, for example `wolf-caves.png`. Missing files fall back to a generated initials badge.

Item and ability icons come from the Project: Gorgon CDN using each entry's `iconId`, for example `https://cdn.projectgorgon.com/v492/icons/icon_5009.png`. Catalog items and abilities store the `iconId`; custom entries leave it `null` and show an initials badge. If the CDN image fails to load, the same badge is used.

## Customizing the catalogs

Everything in `src/data` is plain JSON:

- `elements.json` defines the damage types, their groups and icon files.
- `tags.json`, `mobTypes.json` and `rewards.json` define the selectable labels.
- `skills.json` lists selectable skills for skill requirements.
- `items.json` is the searchable item catalog for item pickers.
- `abilities.json` is the searchable ability catalog for ability pickers.
- `item-tooltips.json` holds lazily loaded tooltip details keyed by item id.
- `preparation.json` and `inventory.json` define the Light, Medium and Heavy tiers, their inheritance chain and item lists.

Adding an element or preset there makes it available to the browser, filters and editor automatically.

## Credits

Unofficial fan project. Project: Gorgon and its assets belong to Elder Game. Some portions copyright Elder Game, LLC.

Monster, ability and element reference data is derived from the [Project: Gorgon wiki](https://wiki.projectgorgon.com/) and the game's public data files. Element icons were taken from the [wiki damage type icons](https://wiki.projectgorgon.com/wiki/Damage_Types).
