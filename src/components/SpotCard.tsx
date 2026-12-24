import { Link } from "react-router-dom";
import { skillById } from "../lib/config";
import type { Spot } from "../lib/schema";
import { levelRange } from "../lib/utils";
import { ElementIcon } from "./ElementIcon";
import { SpotIcon } from "./SpotIcon";
import { TagChip } from "./TagChip";

export function SpotCard({ spot, draft }: { spot: Spot; draft: boolean }) {
  const bringElements = [...new Set([...spot.veryWeakness, ...spot.weakness])];

  return (
    <Link to={`/spots/${spot.id}`} className="spot-card">
      <div className="spot-card-head">
        <SpotIcon spot={spot} />
        <div className="spot-card-title">
          <div className="spot-card-name-row">
            <h3>{spot.name}</h3>
            {draft && <span className="draft-badge">Draft</span>}
          </div>
          {spot.location && <p className="spot-card-location">{spot.location}</p>}
        </div>
      </div>

      <div className="tag-row">
        {spot.tags.slice(0, 4).map((id) => (
          <TagChip key={id} id={id} />
        ))}
      </div>

      <div className="spot-card-stats">
        <span>
          Mobs <strong>{levelRange(spot.mobLevels.min, spot.mobLevels.max)}</strong>
        </span>
        {spot.recommendedLevels.solo != null && (
          <span>
            Solo <strong>{spot.recommendedLevels.solo}+</strong>
          </span>
        )}
        {spot.recommendedLevels.group != null && (
          <span>
            Group <strong>{spot.recommendedLevels.group}+</strong>
          </span>
        )}
      </div>

      {spot.skillRequirements.length > 0 && (
        <div className="spot-card-req">
          <span className="spot-card-req-label">Requires</span>
          <span className="spot-card-req-list">
            {spot.skillRequirements
              .map(
                (requirement) =>
                  `${skillById.get(requirement.skill)?.name ?? requirement.skill} ${
                    requirement.level
                  }`
              )
              .join(" · ")}
          </span>
        </div>
      )}

      {bringElements.length > 0 && (
        <div className="spot-card-weakness">
          <span className="spot-card-weakness-label">Bring</span>
          <span className="mini-elements">
            {bringElements.map((id) => (
              <ElementIcon key={id} id={id} size={22} />
            ))}
          </span>
        </div>
      )}
    </Link>
  );
}
