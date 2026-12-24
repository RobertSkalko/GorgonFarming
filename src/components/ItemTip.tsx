import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode
} from "react";
import { createPortal } from "react-dom";
import {
  getLoadedItemTooltip,
  loadItemTooltips,
  prefetchItemTooltips,
  type ItemTooltipData
} from "../lib/itemTooltips";
import type { ItemRef } from "../lib/schema";
import { ItemIcon } from "./ItemIcon";

type Position = { top: number; left: number };

export function ItemTip({ item, children }: { item: ItemRef; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<ItemTooltipData | null | undefined>(undefined);
  const [position, setPosition] = useState<Position | null>(null);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const tooltipId = useId();
  const canDescribe = item.iconId !== null;

  useEffect(() => {
    if (!canDescribe) return;
    prefetchItemTooltips();
  }, [canDescribe]);

  useEffect(() => {
    if (!open || data !== undefined) return;
    let active = true;
    loadItemTooltips().then((map) => {
      if (active) setData(map[item.id] ?? null);
    });
    return () => {
      active = false;
    };
  }, [open, data, item.id]);

  const show = useCallback(() => {
    if (!canDescribe) return;
    const loaded = getLoadedItemTooltip(item.id);
    if (loaded !== undefined) setData(loaded);
    setOpen(true);
  }, [canDescribe, item.id]);

  const hide = useCallback(() => {
    setOpen(false);
  }, []);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    const tip = tipRef.current;
    if (!trigger || !tip) return;
    const rect = trigger.getBoundingClientRect();
    const tipRect = tip.getBoundingClientRect();
    const gap = 8;
    const margin = 10;
    const fitsAbove = rect.top - margin >= tipRect.height + gap;
    const fitsBelow = window.innerHeight - rect.bottom - margin >= tipRect.height + gap;
    const placeAbove = !fitsBelow && fitsAbove;
    const rawTop = placeAbove ? rect.top - tipRect.height - gap : rect.bottom + gap;
    const top = Math.max(margin, Math.min(rawTop, window.innerHeight - margin - tipRect.height));
    const centered = rect.left + rect.width / 2 - tipRect.width / 2;
    const left = Math.max(margin, Math.min(centered, window.innerWidth - margin - tipRect.width));
    setPosition((previous) =>
      previous && previous.top === top && previous.left === left ? previous : { top, left }
    );
  }, []);

  useLayoutEffect(() => {
    if (!open || !data) {
      setPosition(null);
      return;
    }
    updatePosition();
  }, [open, data, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && (triggerRef.current?.contains(target) || tipRef.current?.contains(target))) {
        return;
      }
      setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onScroll = () => updatePosition();
    const onResize = () => updatePosition();
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [open, updatePosition]);

  if (!canDescribe) return <>{children}</>;

  const tooltip =
    open && data
      ? createPortal(
          <div
            ref={tipRef}
            id={tooltipId}
            role="tooltip"
            className="item-tooltip"
            style={{
              top: position?.top ?? 0,
              left: position?.left ?? 0,
              visibility: position ? "visible" : "hidden"
            }}
          >
            <div className="item-tooltip-head">
              <ItemIcon iconId={item.iconId} name={item.name} size={40} />
              <div className="item-tooltip-title">
                <strong>{item.name}</strong>
                {data.slot && <span>{data.slot}</span>}
              </div>
            </div>
            {data.description && <p className="item-tooltip-desc">{data.description}</p>}
            {data.effects && data.effects.length > 0 && (
              <ul className="item-tooltip-effects">
                {data.effects.map((effect) => (
                  <li key={effect}>{effect}</li>
                ))}
              </ul>
            )}
            {data.requires && data.requires.length > 0 && (
              <div className="item-tooltip-row">
                <span className="item-tooltip-label">Requires</span>
                <span>{data.requires.join(", ")}</span>
              </div>
            )}
            {(data.stack != null || data.uses != null || data.value != null) && (
              <div className="item-tooltip-meta">
                {data.stack != null && <span>Max stack {data.stack}</span>}
                {data.uses != null && <span>Uses {data.uses}</span>}
                {data.value != null && <span>Value {data.value}c</span>}
              </div>
            )}
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <span
        ref={triggerRef}
        className="item-tip-trigger"
        tabIndex={0}
        aria-describedby={open && data ? tooltipId : undefined}
        onPointerEnter={(event) => {
          if (event.pointerType !== "touch") show();
        }}
        onPointerLeave={(event) => {
          if (event.pointerType !== "touch") hide();
        }}
        onPointerDown={(event) => {
          if (event.pointerType === "touch") {
            if (open) hide();
            else show();
          }
        }}
        onFocus={show}
        onBlur={hide}
      >
        {children}
      </span>
      {tooltip}
    </>
  );
}
