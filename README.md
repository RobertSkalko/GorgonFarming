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
- **Spot pages** with tags, mob/recommended levels, mob types, preparation tier, extra preparation, inventory tier, rewards, description, a full 12-element damage profile, and incoming damage types.
- **Preparation and inventory references** with Light, Medium and Heavy tiers and the spots that use each one.
- **Editor** that validates entries against a shared schema, previews the JSON live, imports existing entries, saves local drafts, and exports a JSON file ready to commit.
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
  "preparation": "medium",
  "extraPreparation": "Cold weather gear, a fear break and something for disease.",
  "inventory": "medium",
  "rewards": ["loot", "xp", "skins"],
  "description": "A dungeon in the Kur Mountains built around packs of wolves and their kin.",
  "weakness": ["fire", "slashing"],
  "resistance": ["cold"],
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
| `preparation` | Id from `src/data/preparation.json`. |
| `extraPreparation` | Free text for anything the tier does not cover. |
| `inventory` | Id from `src/data/inventory.json`. |
| `rewards` | Any of the ids in `src/data/rewards.json`. |
| `description` | Free text. Line breaks are preserved. |
| `weakness` | Damage type ids the mobs are weak to. Shown green with a plus. |
| `resistance` | Damage type ids the mobs resist. Shown red with a minus. |
| `incoming` | Damage type ids the mobs deal. Shown as the resistance list. |

Damage type ids come from `src/data/elements.json`: `slashing`, `piercing`, `crushing`, `fire`, `cold`, `electricity`, `trauma`, `poison`, `psychic`, `acid`, `nature`, `darkness`.

The six bundled spots are sample content and are meant to be replaced with real entries.

## Editor and drafts

Open `/#/editor` to create, edit, import or export entries. Drafts are stored in the browser (`localStorage`) so you can iterate without a backend. A draft with the same id as a bundled spot overrides it locally; export the file and commit it to `src/data/spots/` to publish.

Imports are validated against the schema in `src/lib/schema.ts`, including checks that every referenced tag, element, reward and preset id exists.

## Icons

Element icons are stored in `public/icons/elements` and were taken from the [Project Gorgon wiki damage type icons](https://wiki.projectgorgon.com/wiki/Damage_Types). They are served locally rather than hotlinked.

Grindspot icons go in `public/icons/spots`. Set the entry's `icon` field to the filename, for example `wolf-caves.png`. Missing files fall back to a generated initials badge.

## Customizing the catalogs

Everything in `src/data` is plain JSON:

- `elements.json` defines the damage types, their groups and icon files.
- `tags.json`, `mobTypes.json` and `rewards.json` define the selectable labels.
- `preparation.json` and `inventory.json` define the Light, Medium and Heavy tiers, their inheritance chain and item lists.

Adding an element or preset there makes it available to the browser, filters and editor automatically.

## Credits

Unofficial fan project. Project: Gorgon and its assets belong to Elder Game.
