import { Link, useParams } from "react-router-dom";
import { SpotIcon } from "../components/SpotIcon";
import { presetChain, type PresetCollection } from "../lib/config";
import { useCatalog } from "../lib/drafts";
import { levelRange } from "../lib/utils";

type PresetsPageProps = {
  collection: PresetCollection;
  basePath: string;
};

export function PresetsPage({ collection, basePath }: PresetsPageProps) {
  const { presetId } = useParams();
  const { spots } = useCatalog();
  const preset = presetId
    ? collection.presets.find((candidate) => candidate.id === presetId)
    : undefined;

  if (presetId && !preset) {
    return (
      <div className="page">
        <div className="empty-state panel">
          <h1>Preset not found</h1>
          <p>No {collection.title.toLowerCase()} preset matches that id.</p>
          <Link className="btn btn-primary" to={basePath}>
            Back to {collection.title}
          </Link>
        </div>
      </div>
    );
  }

  if (preset) {
    const chain = presetChain(collection, preset.id);
    const related = spots.filter((spot) =>
      collection.id === "preparation"
        ? spot.preparation === preset.id
        : spot.inventory === preset.id
    );

    return (
      <div className="page">
        <div className="crumbs">
          <Link to={basePath}>{collection.title}</Link>
          <span>/</span>
          <span>{preset.name}</span>
        </div>

        <section className="preset-hero">
          <span className="eyebrow">{collection.title} tier</span>
          <h1>{preset.name}</h1>
          <p>{preset.summary}</p>
          {preset.slots != null && (
            <div className="slots-hero">
              <strong>{preset.slots}+</strong>
              <span>inventory slots</span>
            </div>
          )}
        </section>

        <section className="section">
          <h2>What it covers</h2>
          <ol className="preset-chain">
            {chain.map((stage) => (
              <li
                key={stage.id}
                className={`panel preset-stage ${stage.id === preset.id ? "is-current" : ""}`}
              >
                <div className="preset-stage-head">
                  <h3>{stage.name}</h3>
                  {stage.id === preset.id && <span className="current-badge">This tier</span>}
                  {stage.slots != null && <span className="slot-badge">{stage.slots}+ slots</span>}
                </div>
                <p className="preset-stage-summary">{stage.summary}</p>
                {stage.items.length > 0 ? (
                  <ul className="check-list">
                    {stage.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted">
                    {stage.slots != null
                      ? "No extra items beyond the slot requirement."
                      : "No extra items listed."}
                  </p>
                )}
                {stage.slots != null && (
                  <p className="preset-stage-foot">
                    Carry at least <strong>{stage.slots}</strong> inventory slots.
                  </p>
                )}
              </li>
            ))}
          </ol>
        </section>

        <section className="section">
          <h2>Spots using this tier</h2>
          {related.length > 0 ? (
            <div className="related-list">
              {related.map((spot) => (
                <Link key={spot.id} to={`/spots/${spot.id}`} className="related-row panel">
                  <SpotIcon spot={spot} />
                  <span className="related-row-body">
                    <span className="related-row-name">{spot.name}</span>
                    <span className="related-row-meta">
                      {spot.location || "Unknown location"} · Mobs{" "}
                      {levelRange(spot.mobLevels.min, spot.mobLevels.max)}
                    </span>
                  </span>
                  <span className="related-row-arrow">&rarr;</span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="muted">No grindspots use this tier yet.</p>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="page">
      <section className="hero hero-compact">
        <span className="eyebrow">Reference</span>
        <h1>{collection.title}</h1>
        <p>{collection.description}</p>
      </section>

      <div className="preset-grid">
        {collection.presets.map((tier) => (
          <Link key={tier.id} className="preset-card preset-card-large" to={`${basePath}/${tier.id}`}>
            <span className="preset-eyebrow">{collection.title} tier</span>
            <span className="preset-name">{tier.name}</span>
            {tier.slots != null && <span className="slot-badge">{tier.slots}+ slots</span>}
            <span className="preset-summary">{tier.summary}</span>
            {tier.items.length > 0 && (
              <span className="preset-preview">{tier.items.slice(0, 3).join(" · ")}</span>
            )}
            <span className="preset-link-text">View the full list &rarr;</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
