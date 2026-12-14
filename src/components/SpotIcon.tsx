import { useEffect, useState } from "react";
import { assetUrl } from "../lib/config";
import type { Spot } from "../lib/schema";

function hueFor(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) % 360;
  }
  return hash;
}

export function SpotIcon({ spot, size = "md" }: { spot: Spot; size?: "md" | "lg" }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [spot.icon]);

  const initials =
    spot.name
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "?";

  if (spot.icon && !failed) {
    return (
      <span className={`spot-icon spot-icon-${size}`}>
        <img
          src={assetUrl(`icons/spots/${spot.icon}`)}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
        />
      </span>
    );
  }

  const hue = hueFor(spot.id || spot.name);

  return (
    <span
      className={`spot-icon spot-icon-${size} spot-icon-fallback`}
      style={{
        background: `linear-gradient(140deg, hsl(${hue} 42% 27%), hsl(${(hue + 40) % 360} 48% 15%))`
      }}
      aria-hidden="true"
    >
      <span>{initials}</span>
    </span>
  );
}
