import { lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AbilityListEditor } from "../components/AbilityListEditor";
import { ElementChip, type ElementState } from "../components/ElementChip";
import { ElementIcon } from "../components/ElementIcon";
import { ElementTierSelector } from "../components/ElementTierSelector";
import { ItemListEditor } from "../components/ItemListEditor";
import { MonsterEditor } from "../components/MonsterEditor";
import {
  elementById,
  elements,
  inventory,
  mobTypes,
  preparation,
  rewards,
  skills,
  tags,
  type Tone
} from "../lib/config";
import { useCatalog } from "../lib/drafts";
import { getSpotTier, withSpotTier } from "../lib/elementTiers";
import {
  SIGNIFICANCE_FRACTION,
  blankMonster,
  suggestProfile,
  toSpotMonster,
  uniqueMonsterId,
  type ElementWeight,
  type MonsterSuggestions
} from "../lib/monsterProfile";
import {
  blankSpot,
  issueList,
  spotSchema,
  type AbilityRef,
  type ElementTier,
  type ItemRef,
  type Monster,
  type MonsterLibraryEntry,
  type SkillRequirement,
  type Spot
} from "../lib/schema";
import { copyText, downloadJson, slugify } from "../lib/utils";
import { referenceIssues } from "../lib/validate";

const MonsterLibrary = lazy(() =>
  import("../components/MonsterLibrary").then((module) => ({ default: module.MonsterLibrary }))
);
const ItemPicker = lazy(() =>
  import("../components/ItemPicker").then((module) => ({ default: module.ItemPicker }))
);
const AbilityPicker = lazy(() =>
  import("../components/AbilityPicker").then((module) => ({ default: module.AbilityPicker }))
);

type ListKey = "tags" | "mobTypes" | "rewards" | "incoming";
type ElementTone = "incoming";
type ItemListKey = "requiredItems" | "suggestedItems" | "importantLoot";
type AbilityListKey = "requiredAbilities" | "recommendedAbilities";

const itemPickerTitles: Record<ItemListKey, string> = {
  requiredItems: "Add required items",
  suggestedItems: "Add suggested items",
  importantLoot: "Add important loot"
};

const abilityPickerTitles: Record<AbilityListKey, string> = {
  requiredAbilities: "Add required abilities",
  recommendedAbilities: "Add recommended abilities"
};

const elementToneClass: Record<ElementTone, string> = {
  incoming: "is-incoming"
};

export function EditSpotPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getSpot, saveDraft, removeDraft, draftIds } = useCatalog();

  const [form, setForm] = useState<Spot>(() => (id ? getSpot(id) : undefined) ?? blankSpot());
  const [autoId, setAutoId] = useState(!id);
  const [issues, setIssues] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [importText, setImportText] = useState("");
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [itemPickerTarget, setItemPickerTarget] = useState<ItemListKey | null>(null);
  const [abilityPickerTarget, setAbilityPickerTarget] = useState<AbilityListKey | null>(null);
  const [suggestions, setSuggestions] = useState<MonsterSuggestions | null>(null);

  useEffect(() => {
    const spot = id ? getSpot(id) : undefined;
    if (spot) {
      setForm(spot);
      setAutoId(false);
    } else {
      setForm(blankSpot());
      setAutoId(true);
    }
    setIssues([]);
    setMessage("");
    setImportText("");
    setLibraryOpen(false);
    setItemPickerTarget(null);
    setAbilityPickerTarget(null);
    setSuggestions(null);
  }, [id]);

  const validation = useMemo(() => {
    const result = spotSchema.safeParse(form);
    if (!result.success) {
      return { ok: false, issues: issueList(result.error) };
    }
    const references = referenceIssues(result.data);
    return { ok: references.length === 0, issues: references };
  }, [form]);

  const preview = useMemo(() => JSON.stringify(form, null, 2), [form]);
  const isDraft = draftIds.has(form.id);
  const isNew = !id;
  const editingBundled = !isNew && !isDraft;

  function update<K extends keyof Spot>(key: K, value: Spot[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function updateName(value: string) {
    setForm((previous) => ({
      ...previous,
      name: value,
      id: autoId ? slugify(value) : previous.id
    }));
  }

  function toggle(key: ListKey, value: string) {
    setForm((previous) => {
      const current = previous[key];
      const next = current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value];
      return { ...previous, [key]: next };
    });
  }

  function setElementTier(id: string, tier: ElementTier | null) {
    setForm((previous) => withSpotTier(previous, id, tier));
  }

  function setMobLevel(key: "min" | "max", raw: string) {
    setForm((previous) => ({
      ...previous,
      mobLevels: { ...previous.mobLevels, [key]: raw.trim() === "" ? 0 : Number(raw) }
    }));
  }

  function setRecommended(key: "solo" | "group", raw: string) {
    setForm((previous) => ({
      ...previous,
      recommendedLevels: {
        ...previous.recommendedLevels,
        [key]: raw.trim() === "" ? null : Number(raw)
      }
    }));
  }

  function setAvailability(patch: Partial<Spot["availability"]>) {
    setForm((previous) => ({
      ...previous,
      availability: { ...previous.availability, ...patch }
    }));
  }

  function addSkillRequirement() {
    setForm((previous) => {
      const used = new Set(previous.skillRequirements.map((requirement) => requirement.skill));
      const nextSkill =
        skills.find((skill) => skill.id === "foraging" && !used.has(skill.id)) ??
        skills.find((skill) => !used.has(skill.id));
      if (!nextSkill) return previous;
      return {
        ...previous,
        skillRequirements: [
          ...previous.skillRequirements,
          { skill: nextSkill.id, level: 1 }
        ]
      };
    });
  }

  function updateSkillRequirement(index: number, patch: Partial<SkillRequirement>) {
    setForm((previous) => ({
      ...previous,
      skillRequirements: previous.skillRequirements.map((requirement, position) =>
        position === index ? { ...requirement, ...patch } : requirement
      )
    }));
  }

  function removeSkillRequirement(index: number) {
    setForm((previous) => ({
      ...previous,
      skillRequirements: previous.skillRequirements.filter((_, position) => position !== index)
    }));
  }

  function updateItemList(key: ItemListKey, update: (items: ItemRef[]) => ItemRef[]) {
    setForm((previous) => {
      if (key === "requiredItems") {
        return { ...previous, requiredItems: update(previous.requiredItems) };
      }
      if (key === "suggestedItems") {
        return { ...previous, suggestedItems: update(previous.suggestedItems) };
      }
      return { ...previous, importantLoot: update(previous.importantLoot) };
    });
  }

  function addItemToList(key: ItemListKey, item: ItemRef) {
    updateItemList(key, (items) =>
      items.some((existing) => existing.id === item.id) ? items : [...items, item]
    );
  }

  function removeItemFromList(key: ItemListKey, index: number) {
    updateItemList(key, (items) => items.filter((_, position) => position !== index));
  }

  function updateAbilityList(
    key: AbilityListKey,
    update: (abilities: AbilityRef[]) => AbilityRef[]
  ) {
    setForm((previous) => {
      if (key === "requiredAbilities") {
        return { ...previous, requiredAbilities: update(previous.requiredAbilities) };
      }
      return { ...previous, recommendedAbilities: update(previous.recommendedAbilities) };
    });
  }

  function addAbilityToList(key: AbilityListKey, ability: AbilityRef) {
    updateAbilityList(key, (abilities) =>
      abilities.some((existing) => existing.id === ability.id)
        ? abilities
        : [...abilities, ability]
    );
  }

  function removeAbilityFromList(key: AbilityListKey, index: number) {
    updateAbilityList(key, (abilities) =>
      abilities.filter((_, position) => position !== index)
    );
  }

  function updateMonster(index: number, monster: Monster) {
    setSuggestions(null);
    setForm((previous) => ({
      ...previous,
      monsters: previous.monsters.map((current, position) =>
        position === index ? monster : current
      )
    }));
  }

  function removeMonster(index: number) {
    setSuggestions(null);
    setForm((previous) => ({
      ...previous,
      monsters: previous.monsters.filter((_, position) => position !== index)
    }));
  }

  function addLibraryMonster(entry: MonsterLibraryEntry) {
    setSuggestions(null);
    setForm((previous) => {
      if (previous.monsters.some((monster) => monster.id === entry.id)) return previous;
      return { ...previous, monsters: [...previous.monsters, toSpotMonster(entry)] };
    });
  }

  function addLibraryMonsters(entries: MonsterLibraryEntry[]) {
    setSuggestions(null);
    setForm((previous) => {
      const existing = new Set(previous.monsters.map((monster) => monster.id));
      const additions = entries
        .filter((entry) => !existing.has(entry.id))
        .map((entry) => toSpotMonster(entry));
      if (additions.length === 0) return previous;
      return { ...previous, monsters: [...previous.monsters, ...additions] };
    });
  }

  function addBlankMonster() {
    setSuggestions(null);
    setForm((previous) => {
      const monster = blankMonster(Math.min(100, Math.max(1, previous.mobLevels.max || 1)));
      monster.id = uniqueMonsterId(
        `${monster.name} ${previous.monsters.length + 1}`,
        previous.monsters
      );
      return { ...previous, monsters: [...previous.monsters, monster] };
    });
  }

  function applySuggestions() {
    const result = suggestProfile(form.monsters);
    setSuggestions(result);
    const hasElements =
      result.weakness.length +
        result.veryWeakness.length +
        result.resistance.length +
        result.veryResistance.length +
        result.immune.length >
      0;
    if (!hasElements && !result.incoming.length) {
      setMessage("No elemental data found for these monsters yet. Add spells, weaknesses or resists first.");
      return;
    }
    setForm((previous) => ({
      ...previous,
      weakness: result.weakness,
      veryWeakness: result.veryWeakness,
      resistance: result.resistance,
      veryResistance: result.veryResistance,
      immune: result.immune,
      incoming: result.incoming
    }));
    setIssues([]);
    setMessage(
      `Suggested damage profile from ${result.monsterCount} ${
        result.monsterCount === 1 ? "monster" : "monsters"
      }. Review it before saving.`
    );
  }

  function saveDraftEntry() {
    const result = spotSchema.safeParse(form);
    if (!result.success) {
      setIssues(issueList(result.error));
      setMessage("");
      return;
    }
    const references = referenceIssues(result.data);
    if (references.length) {
      setIssues(references);
      setMessage("");
      return;
    }
    saveDraft(result.data);
    setIssues([]);
    setMessage("Draft saved. Export it when you are ready to publish.");
    navigate(`/editor/${result.data.id}`, { replace: true });
  }

  function exportEntry() {
    const result = spotSchema.safeParse(form);
    if (!result.success) {
      setIssues(issueList(result.error));
      setMessage("Fix the validation issues before exporting.");
      return;
    }
    const filename = `${result.data.id || "grindspot"}.json`;
    downloadJson(filename, result.data);
    setMessage(`Exported ${filename}.`);
  }

  async function copyJson() {
    const success = await copyText(preview);
    setMessage(success ? "JSON copied to clipboard." : "Clipboard access was blocked.");
  }

  function loadJson(text: string) {
    try {
      const parsed: unknown = JSON.parse(text);
      const result = spotSchema.safeParse(parsed);
      if (!result.success) {
        setIssues(issueList(result.error));
        setMessage("The imported entry failed validation.");
        return;
      }
      const references = referenceIssues(result.data);
      if (references.length) {
        setIssues(references);
        setMessage("The imported entry uses unknown ids.");
        return;
      }
      setForm(result.data);
      setAutoId(false);
      setSuggestions(null);
      setIssues([]);
      setMessage("Entry imported. Review it, then save a draft or export.");
    } catch {
      setMessage("That text is not valid JSON.");
    }
  }

  async function readFile(file: File | undefined) {
    if (!file) return;
    const text = await file.text();
    setImportText(text);
    loadJson(text);
  }

  function deleteDraftEntry() {
    const confirmed = window.confirm(`Remove the local draft for ${form.name || form.id}?`);
    if (confirmed) {
      removeDraft(form.id);
      navigate("/editor");
    }
  }

  return (
    <div className="page">
      <div className="crumbs">
        <Link to="/editor">Editor</Link>
        <span>/</span>
        <span>{isNew ? "New spot" : form.name || "Untitled"}</span>
      </div>

      <header className="editor-head">
        <div>
          <span className="eyebrow">Editor</span>
          <h1>{isNew ? "New grindspot" : form.name || "Untitled spot"}</h1>
        </div>
        <div className="editor-head-actions">
          {!isNew && (
            <Link className="btn btn-ghost" to={`/spots/${form.id}`}>
              View
            </Link>
          )}
          <button type="button" className="btn btn-primary" onClick={saveDraftEntry}>
            Save draft
          </button>
        </div>
      </header>

      {editingBundled && (
        <p className="section-note editor-bundled-note">
          Editing a bundled spot. Saving creates a local draft that overrides it in this browser
          until you export the file and commit it.
        </p>
      )}

      {message && (
        <div className="notice" role="status">
          {message}
        </div>
      )}

      {issues.length > 0 && (
        <div className="panel issues-panel">
          <h2>Fix these issues</h2>
          <ul>
            {issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="editor-grid">
        <div className="editor-form">
          <details className="panel import-panel">
            <summary>Import a JSON entry</summary>
            <div className="import-body">
              <label className="field">
                <span className="field-label">Paste an entry</span>
                <textarea
                  rows={8}
                  value={importText}
                  onChange={(event) => setImportText(event.target.value)}
                  placeholder='{ "id": "wolf-caves", "name": "Wolf Caves" }'
                />
              </label>
              <div className="import-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => loadJson(importText)}
                  disabled={!importText.trim()}
                >
                  Load JSON
                </button>
                <label className="btn btn-ghost btn-sm file-button">
                  Choose file
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={(event) => {
                      void readFile(event.target.files?.[0]);
                      event.target.value = "";
                    }}
                  />
                </label>
              </div>
            </div>
          </details>

          <section className="section form-section">
            <h2>Identity</h2>
            <div className="panel form-panel">
              <div className="form-grid">
                <Field label="Name">
                  <input
                    value={form.name}
                    onChange={(event) => updateName(event.target.value)}
                    placeholder="Wolf Caves"
                  />
                </Field>
                <Field label="Id" hint="Used in the shared link. Lowercase letters, numbers and dashes.">
                  <div className="inline-input">
                    <input
                      value={form.id}
                      onChange={(event) => {
                        setAutoId(false);
                        update("id", event.target.value);
                      }}
                      placeholder="wolf-caves"
                    />
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setAutoId(true);
                        setForm((previous) => ({ ...previous, id: slugify(previous.name) }));
                      }}
                    >
                      From name
                    </button>
                  </div>
                </Field>
                <Field
                  label="Icon file"
                  hint="Drop the image into public/icons/spots and enter its filename."
                >
                  <input
                    value={form.icon ?? ""}
                    onChange={(event) => update("icon", event.target.value)}
                    placeholder="wolf-caves.png"
                  />
                </Field>
                <Field label="Location">
                  <input
                    value={form.location ?? ""}
                    onChange={(event) => update("location", event.target.value)}
                    placeholder="Kur Mountains"
                  />
                </Field>
              </div>
            </div>
          </section>

          <section className="section form-section">
            <h2>Classification</h2>
            <div className="panel form-panel">
              <ChipField
                label="Tags"
                hint="Pick every label that applies. A spot can be both group content and soloable."
                options={tags}
                selected={form.tags}
                onToggle={(value) => toggle("tags", value)}
              />
              <ChipField
                label="Mob types"
                options={mobTypes}
                selected={form.mobTypes}
                onToggle={(value) => toggle("mobTypes", value)}
              />
              <ChipField
                label="Notable rewards"
                options={rewards}
                selected={form.rewards}
                onToggle={(value) => toggle("rewards", value)}
              />
            </div>
          </section>

          <section className="section form-section">
            <h2>Availability</h2>
            <div className="panel form-panel">
              <label className="availability-toggle">
                <input
                  type="checkbox"
                  checked={form.availability.always}
                  onChange={(event) => setAvailability({ always: event.target.checked })}
                />
                <span>
                  <strong>Always available</strong>
                  <span className="field-hint">
                    Turn this off for event-only, seasonal, quest-gated or otherwise limited spots.
                  </span>
                </span>
              </label>
              {!form.availability.always && (
                <Field
                  label="Restrictions"
                  hint="When can players access this spot, and what do they need?"
                >
                  <textarea
                    rows={3}
                    value={form.availability.restrictions}
                    onChange={(event) => setAvailability({ restrictions: event.target.value })}
                    placeholder="Only during the winter event. Requires the ... quest."
                  />
                </Field>
              )}
            </div>
          </section>

          <section className="section form-section">
            <div className="section-head">
              <h2>Skill requirements</h2>
              <div className="section-actions">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={addSkillRequirement}
                  disabled={form.skillRequirements.length >= skills.length}
                >
                  Add requirement
                </button>
              </div>
            </div>
            <div className="panel form-panel">
              {form.skillRequirements.length > 0 ? (
                <div className="skill-requirement-list">
                  {form.skillRequirements.map((requirement, index) => (
                    <div key={index} className="skill-requirement-row">
                      <select
                        aria-label="Skill"
                        value={requirement.skill}
                        onChange={(event) =>
                          updateSkillRequirement(index, { skill: event.target.value })
                        }
                      >
                        {skills.map((skill) => (
                          <option
                            key={skill.id}
                            value={skill.id}
                            disabled={
                              skill.id !== requirement.skill &&
                              form.skillRequirements.some(
                                (other) => other.skill === skill.id
                              )
                            }
                          >
                            {skill.name}
                          </option>
                        ))}
                      </select>
                      <label className="skill-level-field">
                        <span>Level</span>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={requirement.level}
                          onChange={(event) =>
                            updateSkillRequirement(index, {
                              level: event.target.value.trim() === ""
                                ? 0
                                : Number(event.target.value)
                            })
                          }
                        />
                      </label>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => removeSkillRequirement(index)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted">
                  No skill requirements yet. Add a profession or skill level needed to farm this
                  spot.
                </p>
              )}
              <p className="field-hint">
                Use this for profession nodes and gated routes, such as Foraging 70 or Mining 50.
              </p>
            </div>
          </section>

          <section className="section form-section">
            <h2>Levels</h2>
            <div className="panel form-panel">
              <div className="form-grid form-grid-4">
                <Field label="Mob level min">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={form.mobLevels.min}
                    onChange={(event) => setMobLevel("min", event.target.value)}
                  />
                </Field>
                <Field label="Mob level max">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={form.mobLevels.max}
                    onChange={(event) => setMobLevel("max", event.target.value)}
                  />
                </Field>
                <Field label="Group recommended">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={form.recommendedLevels.group ?? ""}
                    onChange={(event) => setRecommended("group", event.target.value)}
                    placeholder="None"
                  />
                </Field>
                <Field label="Solo recommended">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={form.recommendedLevels.solo ?? ""}
                    onChange={(event) => setRecommended("solo", event.target.value)}
                    placeholder="None"
                  />
                </Field>
              </div>
              <p className="field-hint">
                Leave a recommended level empty when the spot is not suitable for that play style.
              </p>
            </div>
          </section>

          <section className="section form-section">
            <h2>Preparation and inventory</h2>
            <div className="panel form-panel">
              <div className="form-grid">
                <Field label="Preparation preset">
                  <select
                    value={form.preparation}
                    onChange={(event) => update("preparation", event.target.value)}
                  >
                    {preparation.presets.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Inventory preset">
                  <select
                    value={form.inventory}
                    onChange={(event) => update("inventory", event.target.value)}
                  >
                    {inventory.presets.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.name} · {preset.slots ?? 0}+ slots
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <Field
                label="Extra preparations"
                hint="Anything the standard tier does not cover."
              >
                <textarea
                  rows={3}
                  value={form.extraPreparation ?? ""}
                  onChange={(event) => update("extraPreparation", event.target.value)}
                  placeholder="Cold weather gear, fear breaks, extra cures"
                />
              </Field>
            </div>
          </section>

          <ItemListEditor
            title="Required items"
            emptyText="No required items yet. Add keys, tools or consumables needed to farm this spot."
            hint="Items a player must bring or have on hand before starting this spot."
            items={form.requiredItems}
            onAdd={(item) => addItemToList("requiredItems", item)}
            onRemove={(index) => removeItemFromList("requiredItems", index)}
            onBrowse={() => setItemPickerTarget("requiredItems")}
          />

          <ItemListEditor
            title="Suggested items"
            emptyText="No suggested items yet. Add consumables, gear or utilities that help here."
            hint="Items that make the farm smoother, safer or more rewarding, but are not mandatory."
            items={form.suggestedItems}
            onAdd={(item) => addItemToList("suggestedItems", item)}
            onRemove={(index) => removeItemFromList("suggestedItems", index)}
            onBrowse={() => setItemPickerTarget("suggestedItems")}
          />

          <ItemListEditor
            title="Important loot"
            emptyText="No important loot yet. Browse the item catalog for drops and materials, or add a custom item below."
            hint="Drops, reagents and materials worth listing as rewards on the spot page."
            items={form.importantLoot}
            onAdd={(item) => addItemToList("importantLoot", item)}
            onRemove={(index) => removeItemFromList("importantLoot", index)}
            onBrowse={() => setItemPickerTarget("importantLoot")}
          />

          <AbilityListEditor
            title="Required abilities"
            emptyText="No required abilities yet. Add abilities a player must have to run this spot."
            hint="Abilities a player must have available before starting this spot."
            abilities={form.requiredAbilities}
            onAdd={(ability) => addAbilityToList("requiredAbilities", ability)}
            onRemove={(index) => removeAbilityFromList("requiredAbilities", index)}
            onBrowse={() => setAbilityPickerTarget("requiredAbilities")}
          />

          <AbilityListEditor
            title="Recommended abilities"
            emptyText="No recommended abilities yet. Add abilities that make the farm smoother or faster."
            hint="Abilities that make the farm smoother, safer or more rewarding, but are not mandatory."
            abilities={form.recommendedAbilities}
            onAdd={(ability) => addAbilityToList("recommendedAbilities", ability)}
            onRemove={(index) => removeAbilityFromList("recommendedAbilities", index)}
            onBrowse={() => setAbilityPickerTarget("recommendedAbilities")}
          />

          <section className="section form-section">
            <div className="section-head">
              <h2>Monsters</h2>
              <div className="section-actions">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setLibraryOpen(true)}
                >
                  Browse library
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={addBlankMonster}>
                  Add custom
                </button>
              </div>
            </div>
            <div className="panel form-panel">
              {form.monsters.length > 0 ? (
                <div className="monster-editor-list">
                  {form.monsters.map((monster, index) => (
                    <MonsterEditor
                      key={`${monster.id}-${index}`}
                      monster={monster}
                      index={index}
                      onChange={(next) => updateMonster(index, next)}
                      onRemove={() => removeMonster(index)}
                    />
                  ))}
                </div>
              ) : (
                <p className="muted">
                  No monsters yet. Browse the library to pull in a full damage profile, or add a
                  custom one.
                </p>
              )}
              <p className="field-hint">
                Add the monsters you expect to fight. Each monster records how it reacts to all 12
                damage types, from very weak to immune, and the damage profile below can suggest a
                spot summary from those tiers and their spells.
              </p>
            </div>
          </section>

          <section className="section form-section">
            <div className="section-head">
              <h2>Damage profile</h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={applySuggestions}
                disabled={form.monsters.length === 0}
                title={
                  form.monsters.length === 0
                    ? "Add monsters first"
                    : "Calculate suggestions from the monsters above"
                }
              >
                Suggest from monsters
              </button>
            </div>
            {suggestions && <SuggestionPanel suggestions={suggestions} />}
            <div className="panel form-panel">
              <div className="element-picker is-tiered">
                <h3>Elemental effectiveness</h3>
                <p className="field-hint">
                  How the mobs here react to each damage type. Weak and very weak take extra
                  damage; resistant, very resistant and immune take less or none.
                </p>
                <ElementTierSelector
                  getTier={(elementId) => getSpotTier(form, elementId)}
                  onChange={setElementTier}
                />
              </div>
              <ElementPicker
                label="Incoming damage"
                hint="Damage types the mobs deal to the group."
                tone="incoming"
                selected={form.incoming}
                onToggle={(value) => toggle("incoming", value)}
              />
            </div>
          </section>

          <section className="section form-section">
            <h2>Description</h2>
            <div className="panel form-panel">
              <Field label="What should a visitor know before they go?">
                <textarea
                  rows={6}
                  value={form.description}
                  onChange={(event) => update("description", event.target.value)}
                  placeholder="Layout, patrols, the tricky pull, and what makes the spot worth farming."
                />
              </Field>
            </div>
          </section>

          {isDraft && (
            <section className="section form-section">
              <h2>Draft</h2>
              <div className="panel form-panel">
                <p className="section-note">
                  This entry is stored in this browser and overrides any bundled spot with the same
                  id.
                </p>
                <button type="button" className="btn btn-danger" onClick={deleteDraftEntry}>
                  Delete local draft
                </button>
              </div>
            </section>
          )}
        </div>

        <aside className="editor-preview">
          <div className="panel json-panel">
            <div className="json-head">
              <h2>JSON preview</h2>
              <span className={`status-pill ${validation.ok ? "is-ok" : "is-bad"}`}>
                {validation.ok
                  ? "Valid"
                  : `${validation.issues.length} issue${validation.issues.length === 1 ? "" : "s"}`}
              </span>
            </div>
            <pre>{preview}</pre>
            {!validation.ok && (
              <ul className="preview-issues">
                {validation.issues.slice(0, 5).map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            )}
            <div className="json-actions">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => void copyJson()}>
                Copy JSON
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={exportEntry}>
                Export file
              </button>
            </div>
          </div>

          <div className="panel hint-panel">
            <h3>Publishing</h3>
            <p>
              Export the file, then commit it to <code>src/data/spots/</code> and rebuild the site.
              Entries are validated against the shared schema on import.
            </p>
          </div>
        </aside>
      </div>

      {libraryOpen && (
        <Suspense
          fallback={
            <div className="modal-backdrop">
              <div className="modal loading-modal">Loading monster library...</div>
            </div>
          }
        >
          <MonsterLibrary
            open
            monsters={form.monsters}
            onAdd={addLibraryMonster}
            onAddMany={addLibraryMonsters}
            onClose={() => setLibraryOpen(false)}
          />
        </Suspense>
      )}

      {itemPickerTarget && (
        <Suspense
          fallback={
            <div className="modal-backdrop">
              <div className="modal loading-modal">Loading item catalog...</div>
            </div>
          }
        >
          <ItemPicker
            open
            title={itemPickerTitles[itemPickerTarget]}
            selected={form[itemPickerTarget]}
            onAdd={(item) => addItemToList(itemPickerTarget, item)}
            onClose={() => setItemPickerTarget(null)}
          />
        </Suspense>
      )}

      {abilityPickerTarget && (
        <Suspense
          fallback={
            <div className="modal-backdrop">
              <div className="modal loading-modal">Loading ability catalog...</div>
            </div>
          }
        >
          <AbilityPicker
            open
            title={abilityPickerTitles[abilityPickerTarget]}
            selected={form[abilityPickerTarget]}
            onAdd={(ability) => addAbilityToList(abilityPickerTarget, ability)}
            onClose={() => setAbilityPickerTarget(null)}
          />
        </Suspense>
      )}
    </div>
  );
}

function SuggestionPanel({ suggestions }: { suggestions: MonsterSuggestions }) {
  const hasData =
    suggestions.weakness.length +
      suggestions.veryWeakness.length +
      suggestions.resistance.length +
      suggestions.veryResistance.length +
      suggestions.immune.length +
      suggestions.incoming.length >
    0;
  const weakIds = [...suggestions.weakness, ...suggestions.veryWeakness];
  const resistIds = [
    ...suggestions.resistance,
    ...suggestions.veryResistance,
    ...suggestions.immune
  ];

  return (
    <div className="panel suggestion-panel">
      <div className="suggestion-head">
        <strong>
          Suggested from {suggestions.monsterCount}{" "}
          {suggestions.monsterCount === 1 ? "monster" : "monsters"}
        </strong>
        <span>
          {suggestions.damageSpellCount} damaging{" "}
          {suggestions.damageSpellCount === 1 ? "spell" : "spells"}
        </span>
      </div>
      {hasData ? (
        <>
          <div className="suggestion-grid">
            <SuggestionGroup
              label="Weak to"
              tone="weak"
              ids={weakIds}
              counts={suggestions.weaknessCounts}
              tiers={suggestions.elementTiers}
            />
            <SuggestionGroup
              label="Resist"
              tone="resist"
              ids={resistIds}
              counts={suggestions.resistanceCounts}
              tiers={suggestions.elementTiers}
            />
            <SuggestionGroup
              label="Incoming"
              tone="incoming"
              ids={suggestions.incoming}
              counts={suggestions.incomingCounts}
            />
          </div>
          <p className="suggestion-note">
            Weighted by monster count and tier: very weak and very resistant count double, immune
            counts triple. Signals below {SIGNIFICANCE_FRACTION * 100}% of the strongest are listed
            as minor and left out of the applied profile.
          </p>
        </>
      ) : (
        <p className="field-hint">No elemental data was found for these monsters.</p>
      )}
      {suggestions.conflicts.length > 0 && (
        <div className="suggestion-conflicts">
          <span>Mixed data</span>
          <ul>
            {suggestions.conflicts.map((conflict) => (
              <li key={conflict}>{conflict}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function SuggestionGroup({
  label,
  tone,
  ids,
  counts,
  tiers
}: {
  label: string;
  tone: "weak" | "resist" | "incoming";
  ids: string[];
  counts: ElementWeight[];
  tiers?: Record<string, ElementTier>;
}) {
  const applied = counts.filter((entry) => ids.includes(entry.id));
  const minor = counts.filter((entry) => !ids.includes(entry.id));

  return (
    <div className={`suggestion-group is-${tone}`}>
      <span className="suggestion-label">{label}</span>
      {applied.length > 0 ? (
        <div className="chip-wrap">
          {applied.map((entry) => {
            const state: ElementState =
              tone === "incoming" ? "incoming" : (tiers?.[entry.id] ?? tone);
            return (
              <span
                key={entry.id}
                className="suggestion-chip"
                title={`${entry.monsters} ${
                  entry.monsters === 1 ? "monster entry" : "monster entries"
                } \u00b7 weighted signal ${entry.weight}`}
              >
                <ElementChip id={entry.id} state={state} />
                <span className="suggestion-weight">&times;{entry.weight}</span>
              </span>
            );
          })}
        </div>
      ) : (
        <span className="muted">None</span>
      )}
      {minor.length > 0 && (
        <div className="suggestion-minor">
          <span className="suggestion-minor-label">Minor</span>
          <span className="suggestion-minor-list">
            {minor.map((entry) => (
              <span key={entry.id} className="suggestion-minor-item">
                <ElementIcon id={entry.id} size={14} />
                {elementById.get(entry.id)?.name ?? entry.id}
                <span>&times;{entry.weight}</span>
              </span>
            ))}
          </span>
        </div>
      )}
    </div>
  );
}

function Field({
  label,
  hint,
  children
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

function ChipField({
  label,
  hint,
  options,
  selected,
  onToggle
}: {
  label: string;
  hint?: string;
  options: { id: string; label: string; tone?: Tone }[];
  selected: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <div className="filter-group">
      <h3>{label}</h3>
      {hint && <p className="field-hint">{hint}</p>}
      <div className="chip-wrap">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            className="chip-toggle"
            aria-pressed={selected.includes(option.id)}
            onClick={() => onToggle(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function ElementPicker({
  label,
  hint,
  tone,
  selected,
  onToggle
}: {
  label: string;
  hint: string;
  tone: ElementTone;
  selected: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <div className={`element-picker ${elementToneClass[tone]}`}>
      <h3>{label}</h3>
      <p className="field-hint">{hint}</p>
      <div className="element-pick-grid">
        {elements.map((element) => (
          <button
            key={element.id}
            type="button"
            className="chip-toggle element-toggle"
            aria-pressed={selected.includes(element.id)}
            onClick={() => onToggle(element.id)}
          >
            <ElementIcon id={element.id} size={20} />
            {element.name}
          </button>
        ))}
      </div>
    </div>
  );
}
