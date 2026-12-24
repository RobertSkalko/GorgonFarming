import { useEffect, useState } from "react";
import { itemIconUrl } from "../lib/config";

function initialsFor(name: string): string {
  const words = name
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return words || "?";
}

export function ItemIcon({
  iconId,
  name,
  size = 28
}: {
  iconId: number | null;
  name: string;
  size?: number;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [iconId]);

  if (iconId && !failed) {
    return (
      <img
        className="item-icon"
        src={itemIconUrl(iconId)}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        title={name}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <span
      className="item-icon-fallback"
      style={{ width: size, height: size, fontSize: Math.max(10, size * 0.34) }}
      aria-hidden="true"
      title={name}
    >
      {initialsFor(name)}
    </span>
  );
}
