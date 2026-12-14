import { useEffect, useState } from "react";
import { assetUrl, elementById } from "../lib/config";

export function ElementIcon({ id, size = 28 }: { id: string; size?: number }) {
  const element = elementById.get(id);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [id]);

  if (!element) return null;

  if (failed) {
    return (
      <span
        className="element-fallback"
        style={{ width: size, height: size, fontSize: Math.max(10, size * 0.38) }}
        aria-hidden="true"
      >
        {element.name.slice(0, 2)}
      </span>
    );
  }

  return (
    <img
      className="element-img"
      src={assetUrl(`icons/elements/${element.icon}`)}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      title={element.note}
      onError={() => setFailed(true)}
    />
  );
}
