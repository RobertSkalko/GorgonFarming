import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ElementChip } from "../components/ElementChip";
import { ItemIcon } from "../components/ItemIcon";
import { ItemTip } from "../components/ItemTip";
import { SpotIcon } from "../components/SpotIcon";
import { TagChip } from "../components/TagChip";
import {
  elementGroups,
  elements,
  inventoryById,
  mobTypeById,
  preparationById,
  rewardById,
  skillById
} from "../lib/config";
import { useCatalog } from "../lib/drafts";
import {
  elementTierClassName,
  elementTierLabels,
  getSpotTier,
  monsterTierFields
} from "../lib/elementTiers";
import type { ElementTier } from "../lib/schema";
import { spellKindLabels } from "../lib/spellKinds";
import { copyText, levelRange } from "../lib/utils";

const weakTierRows: ElementTier[] = ["veryWeak", "weak"];
const resistTierRows: ElementTier[] = ["resist", "veryResist", "immune"];

export function SpotDetailPage() {
  const { id } = useParams();
  const { getSpot, draftIds, removeDraft } = useCatalog();
  const [copied, setCopied] = useState(false);

  const spot = id ? getSpot(id) : undefined;

  if (!spot) {
    return (
      <div className="page">
        <div className="empty-state panel">
          <h1>Spot not found</h1>
          <p>This grindspot does not exist, or its draft was removed.</p>
          <Link className="btn btn-primary" to="/">
            Back to spots
          </Link>
        </div>
      </div>
    );
  }

  const isDraft = draftIds.has(spot.id);
  const preparation = preparationById.get(spot.preparation);
  const inventory = inventoryById.get(spot.inventory);

  const share = async () => {
    const success = await copyText(window.location.href);
    setCopied(success);
    if (success) {
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const deleteDraft = () => {
    const confirmed = window.confirm(`Remove the local draft for ${spot.name}?`);
    if (confirmed) {
      removeDraft(spot.id);
    }
  };

  return (
    <div className="page">
      <div className="crumbs">
        <Link to="/">Spots</Link>
        <span>/</span>
        <span>{spot.name}</span>
      </div>

      <header className="spot-hero">
        <SpotIcon spot={spot} size="lg" />
        <div className="spot-hero-body">
          <div className="spot-hero-top">
            <div>
              <h1>{spot.name}</h1>
              {spot.location && <p className="spot-hero-location">{spot.location}</p>}
            </div>
            <div className="spot-hero-actions">
              <button type="button" className="btn btn-ghost" onClick={share}>
                {copied ? "Link copied" : "Share"}
              </button>
              <Link className="btn btn-ghost" to={`/editor/${spot.id}`}>
                Edit
              </Link>
            </div>
          </div>

          <div className="tag-row">
            {spot.tags.map((tag) => (
              <TagChip key={tag} id={tag} />
            ))}
            {isDraft && <span className="draft-badge">Draft</span>}
          </div>

          <div className="stat-strip">
            <div className="stat">
              <span className="stat-label">Mobs</span>
              <strong>{levelRange(spot.mobLevels.min, spot.mobLevels.max)}</strong>
            </div>
            <div className="stat">
              <span className="stat-label">Group at</span>
              <strong>
                {spot.recommendedLevels.group != null ? `${spot.recommendedLevels.group}+` : "—"}
              </strong>
            </div>
            <div className="stat">
              <span className="stat-label">Solo at</span>
              <strong>
                {spot.recommendedLevels.solo != null ? `${spot.recommendedLevels.solo}+` : "Not advised"}
              </strong>
            </div>
            <div className="stat stat-wide">
              <span className="stat-label">Mobs</span>
              <span className="stat-value">
                {spot.mobTypes.map((type) => mobTypeById.get(type)?.label ?? type).join(" · ") ||
                  "Not recorded"}
              </span>
            </div>
          </div>
        </div>
      </header>

      <div className="spot-layout">
        <div className="spot-main">
          <section className="section">
            <h2>Description</h2>
            <div className="panel prose">{spot.description}</div>
          </section>

          <section className="section">
            <h2>Availability</h2>
            <div className="panel availability-panel">
              <span
                className={`availability-badge ${
                  spot.availability.always ? "is-always" : "is-limited"
                }`}
              >
                {spot.availability.always ? "Always available" : "Limited availability"}
              </span>
              <p>
                {spot.availability.always
                  ? "No access restrictions. This spot can be farmed whenever it is reached."
                  : spot.availability.restrictions || "No restriction details recorded yet."}
              </p>
            </div>
          </section>

          {spot.skillRequirements.length > 0 && (
            <section className="section">
              <h2>Skill requirements</h2>
              <div className="panel skill-requirements-panel">
                <div className="skill-chip-list">
                  {spot.skillRequirements.map((requirement) => (
                    <span key={requirement.skill} className="skill-requirement-chip">
                      <span className="skill-requirement-name">
                        {skillById.get(requirement.skill)?.name ?? requirement.skill}
                      </span>
                      <span className="skill-requirement-level">{requirement.level}+</span>
                    </span>
                  ))}
                </div>
                <p className="section-note">
                  Bring these skill levels to work the nodes or routes at this spot.
                </p>
              </div>
            </section>
          )}

          <section className="section">
            <div className="section-head">
              <h2>Damage profile</h2>
              <div className="legend">
                <span className="legend-item">
                  <span className="legend-swatch is-weak">+</span> Weak
                </span>
                <span className="legend-item">
                  <span className="legend-swatch is-very-weak">++</span> Very weak
                </span>
                <span className="legend-item">
                  <span className="legend-swatch is-resist">&#8722;</span> Resistant
                </span>
                <span className="legend-item">
                  <span className="legend-swatch is-very-resist">&#8722;&#8722;</span> Very resistant
                </span>
                <span className="legend-item">
                  <span className="legend-swatch is-immune">&#10005;</span> Immune
                </span>
              </div>
            </div>
            <div className="panel">
              {elementGroups.map((group) => (
                <div key={group} className="element-group">
                  <h3>{group}</h3>
                  <div className="element-grid">
                    {elements
                      .filter((element) => element.group === group)
                      .map((element) => (
                        <ElementChip
                          key={element.id}
                          id={element.id}
                          state={getSpotTier(spot, element.id) ?? "neutral"}
                        />
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="section">
            <h2>Incoming damage</h2>
            <div className="panel">
              <p className="section-note">
                Mobs here deal these damage types. Build resistances and consumables around them.
              </p>
              {spot.incoming.length > 0 ? (
                <div className="element-grid">
                  {spot.incoming.map((element) => (
                    <ElementChip key={element} id={element} state="incoming" />
                  ))}
                </div>
              ) : (
                <p className="muted">No notable incoming damage recorded yet.</p>
              )}
            </div>
          </section>

          <section className="section">
            <details className="monster-list-details">
              <summary className="section-head monster-list-summary">
                <h2>Monsters</h2>
                <span className="section-meta">
                  {spot.monsters.length} {spot.monsters.length === 1 ? "monster" : "monsters"} recorded
                </span>
              </summary>
              <div className="monster-list-body">
                {spot.monsters.length > 0 ? (
                  <div className="monster-detail-list">
                    {spot.monsters.map((monster) => (
                      <details key={monster.id} className="panel monster-detail">
                        <summary>
                          <span className="monster-detail-identity">
                            <span className="monster-detail-name">{monster.name}</span>
                            <span className="monster-detail-level">
                              {monster.level != null ? `Level ${monster.level}` : "Level unknown"}
                            </span>
                          </span>
                        </summary>
                        <div className="monster-detail-body">
                          <div className="monster-detail-meta">
                            <span className="monster-detail-count">
                              {monster.count} in this spot
                            </span>
                            {monster.spells.length > 0 && (
                              <span className="monster-detail-count">
                                {monster.spells.length}{" "}
                                {monster.spells.length === 1 ? "spell" : "spells"}
                              </span>
                            )}
                          </div>
                          <div className="monster-detail-grid">
                            <div className="monster-detail-block">
                              <h4>Weak to</h4>
                              {weakTierRows.some(
                                (tier) => monster[monsterTierFields[tier]].length > 0
                              ) ? (
                                <div className="monster-tier-list">
                                  {weakTierRows.map((tier) => {
                                    const ids = monster[monsterTierFields[tier]];
                                    if (ids.length === 0) return null;
                                    return (
                                      <div
                                        key={tier}
                                        className={`monster-tier-row ${elementTierClassName(tier)}`}
                                      >
                                        <span className="monster-tier-label">
                                          {elementTierLabels[tier]}
                                        </span>
                                        <div className="monster-chip-row">
                                          {ids.map((element) => (
                                            <ElementChip key={element} id={element} state={tier} />
                                          ))}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <p className="muted">Nothing recorded.</p>
                              )}
                            </div>
                            <div className="monster-detail-block">
                              <h4>Resists</h4>
                              {resistTierRows.some(
                                (tier) => monster[monsterTierFields[tier]].length > 0
                              ) ? (
                                <div className="monster-tier-list">
                                  {resistTierRows.map((tier) => {
                                    const ids = monster[monsterTierFields[tier]];
                                    if (ids.length === 0) return null;
                                    return (
                                      <div
                                        key={tier}
                                        className={`monster-tier-row ${elementTierClassName(tier)}`}
                                      >
                                        <span className="monster-tier-label">
                                          {elementTierLabels[tier]}
                                        </span>
                                        <div className="monster-chip-row">
                                          {ids.map((element) => (
                                            <ElementChip key={element} id={element} state={tier} />
                                          ))}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <p className="muted">Nothing recorded.</p>
                              )}
                            </div>
                            <div className="monster-detail-block monster-detail-spells">
                              <h4>Spells</h4>
                              {monster.spells.length > 0 ? (
                                <ul className="spell-detail-list">
                                  {monster.spells.map((spell, index) => (
                                    <li key={`${spell.name}-${index}`} className="spell-detail">
                                      <span className={`spell-kind is-${spell.kind}`}>
                                        {spellKindLabels[spell.kind]}
                                      </span>
                                      <span className="spell-detail-name">{spell.name}</span>
                                      {spell.element && (
                                        <ElementChip id={spell.element} state="plain" />
                                      )}
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="muted">No spells recorded.</p>
                              )}
                            </div>
                          </div>
                        </div>
                      </details>
                    ))}
                  </div>
                ) : (
                  <div className="panel muted-panel">
                    No monsters recorded for this spot yet.
                  </div>
                )}
              </div>
            </details>
          </section>

        </div>

        <aside className="spot-side">
          <section className="section section-tight">
            <h2>Preparation</h2>
            {preparation ? (
              <Link className="preset-card" to={`/preparation/${preparation.id}`}>
                <span className="preset-eyebrow">Preparation tier</span>
                <span className="preset-name">{preparation.name}</span>
                <span className="preset-summary">{preparation.summary}</span>
                <span className="preset-link-text">View the full list &rarr;</span>
              </Link>
            ) : (
              <p className="muted">No preparation preset recorded.</p>
            )}
            {spot.extraPreparation && (
              <div className="extra-block">
                <h3>Extra preparations</h3>
                <p>{spot.extraPreparation}</p>
              </div>
            )}
          </section>

          <section className="section section-tight">
            <h2>Inventory</h2>
            {inventory ? (
              <Link className="preset-card" to={`/inventory/${inventory.id}`}>
                <span className="preset-eyebrow">Inventory tier</span>
                <span className="preset-name">{inventory.name}</span>
                {inventory.slots != null && (
                  <span className="slot-badge">{inventory.slots}+ slots</span>
                )}
                <span className="preset-summary">{inventory.summary}</span>
                <span className="preset-link-text">View the full list &rarr;</span>
              </Link>
            ) : (
              <p className="muted">No inventory preset recorded.</p>
            )}
          </section>

          <section className="section section-tight">
            <h2>Items to bring</h2>
            <div className="panel bring-panel">
              <div className="bring-group is-required">
                <h3>Required</h3>
                {spot.requiredItems.length > 0 ? (
                  <ul className="loot-list">
                    {spot.requiredItems.map((item) => (
                      <li key={item.id} className="loot-item">
                        <ItemTip item={item}>
                          <ItemIcon iconId={item.iconId} name={item.name} size={28} />
                          <span>{item.name}</span>
                        </ItemTip>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted">Nothing required.</p>
                )}
              </div>
              <div className="bring-group is-suggested">
                <h3>Suggested</h3>
                {spot.suggestedItems.length > 0 ? (
                  <ul className="loot-list">
                    {spot.suggestedItems.map((item) => (
                      <li key={item.id} className="loot-item">
                        <ItemTip item={item}>
                          <ItemIcon iconId={item.iconId} name={item.name} size={28} />
                          <span>{item.name}</span>
                        </ItemTip>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted">No suggestions yet.</p>
                )}
              </div>
            </div>
          </section>

          <section className="section section-tight">
            <h2>Abilities to bring</h2>
            <div className="panel bring-panel">
              <div className="bring-group is-required">
                <h3>Required</h3>
                {spot.requiredAbilities.length > 0 ? (
                  <ul className="loot-list">
                    {spot.requiredAbilities.map((ability) => (
                      <li key={ability.id} className="loot-item">
                        <ItemIcon iconId={ability.iconId} name={ability.name} size={28} />
                        <span>{ability.name}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted">Nothing required.</p>
                )}
              </div>
              <div className="bring-group is-recommended">
                <h3>Recommended</h3>
                {spot.recommendedAbilities.length > 0 ? (
                  <ul className="loot-list">
                    {spot.recommendedAbilities.map((ability) => (
                      <li key={ability.id} className="loot-item">
                        <ItemIcon iconId={ability.iconId} name={ability.name} size={28} />
                        <span>{ability.name}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted">No recommendations yet.</p>
                )}
              </div>
            </div>
          </section>

          <section className="section section-tight">
            <h2>Notable rewards</h2>
            <div className="panel">
              {spot.rewards.length > 0 ? (
                <div className="chip-wrap">
                  {spot.rewards.map((reward) => (
                    <span key={reward} className="reward-chip">
                      {rewardById.get(reward)?.label ?? reward}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="muted">No rewards recorded yet.</p>
              )}
            </div>
          </section>

          <section className="section section-tight">
            <h2>Important loot</h2>
            <div className="panel loot-panel">
              {spot.importantLoot.length > 0 ? (
                <ul className="loot-list">
                  {spot.importantLoot.map((item) => (
                    <li key={item.id} className="loot-item">
                      <ItemTip item={item}>
                        <ItemIcon iconId={item.iconId} name={item.name} size={34} />
                        <span>{item.name}</span>
                      </ItemTip>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">No important loot recorded yet.</p>
              )}
            </div>
          </section>

          {isDraft && (
            <section className="section section-tight">
              <button type="button" className="btn btn-danger btn-block" onClick={deleteDraft}>
                Delete local draft
              </button>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
