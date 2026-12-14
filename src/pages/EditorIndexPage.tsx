import { Link } from "react-router-dom";
import { SpotIcon } from "../components/SpotIcon";
import { TagChip } from "../components/TagChip";
import { useCatalog } from "../lib/drafts";
import type { Spot } from "../lib/schema";
import { downloadJson } from "../lib/utils";

export function EditorIndexPage() {
  const { spots, drafts, draftIds, removeDraft } = useCatalog();
  const bundled = spots.filter((spot) => !draftIds.has(spot.id));

  function deleteDraft(spot: Spot) {
    const confirmed = window.confirm(`Remove the local draft for ${spot.name}?`);
    if (confirmed) {
      removeDraft(spot.id);
    }
  }

  return (
    <div className="page">
      <section className="hero hero-compact">
        <span className="eyebrow">Editor</span>
        <h1>Grindspot editor</h1>
        <p>
          Build an entry, validate it, then export the JSON. Drafts stay in this browser until you
          remove them, and a draft with the same id as a bundled spot overrides it locally.
        </p>
        <div className="hero-actions">
          <Link className="btn btn-primary" to="/editor/new">
            New grindspot
          </Link>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Local drafts</h2>
          <span className="count-badge">{drafts.length}</span>
        </div>
        {drafts.length > 0 ? (
          <div className="editor-list">
            {drafts.map((spot) => (
              <EditorRow key={spot.id} spot={spot} draft onDelete={() => deleteDraft(spot)} />
            ))}
          </div>
        ) : (
          <div className="panel muted-panel">
            No drafts yet. Create one and it will appear here for quick editing.
          </div>
        )}
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Bundled spots</h2>
          <span className="count-badge">{bundled.length}</span>
        </div>
        <p className="section-note">
          These entries live in <code>src/data/spots</code>. Editing one creates a local draft; the
          original file is not changed until you export and commit it.
        </p>
        <div className="editor-list">
          {bundled.map((spot) => (
            <EditorRow key={spot.id} spot={spot} draft={false} />
          ))}
        </div>
      </section>
    </div>
  );
}

function EditorRow({
  spot,
  draft,
  onDelete
}: {
  spot: Spot;
  draft: boolean;
  onDelete?: () => void;
}) {
  return (
    <div className="editor-row panel">
      <SpotIcon spot={spot} />
      <div className="editor-row-body">
        <div className="editor-row-name">
          <span>{spot.name}</span>
          {draft && <span className="draft-badge">Draft</span>}
        </div>
        <div className="editor-row-meta">
          {spot.id} · {spot.location || "No location"}
        </div>
        <div className="tag-row">
          {spot.tags.slice(0, 3).map((tag) => (
            <TagChip key={tag} id={tag} />
          ))}
        </div>
      </div>
      <div className="editor-row-actions">
        <Link className="btn btn-ghost btn-sm" to={`/spots/${spot.id}`}>
          View
        </Link>
        <Link className="btn btn-ghost btn-sm" to={`/editor/${spot.id}`}>
          Edit
        </Link>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => downloadJson(`${spot.id}.json`, spot)}
        >
          Export
        </button>
        {onDelete && (
          <button type="button" className="btn btn-danger btn-sm" onClick={onDelete}>
            Delete
          </button>
        )}
      </div>
    </div>
  );
}
