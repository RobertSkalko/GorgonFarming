export type ItemTooltipData = {
  description?: string;
  effects?: string[];
  requires?: string[];
  slot?: string;
  stack?: number;
  uses?: number;
  value?: number;
};

type TooltipMap = Record<string, ItemTooltipData>;

let tooltipMap: TooltipMap | null = null;
let tooltipRequest: Promise<TooltipMap> | null = null;
let prefetchScheduled = false;

export function loadItemTooltips(): Promise<TooltipMap> {
  if (tooltipMap) return Promise.resolve(tooltipMap);
  if (!tooltipRequest) {
    tooltipRequest = import("../data/item-tooltips.json").then((module) => {
      tooltipMap = module.default as TooltipMap;
      return tooltipMap;
    });
  }
  return tooltipRequest;
}

export function getLoadedItemTooltip(id: string): ItemTooltipData | null | undefined {
  if (!tooltipMap) return undefined;
  return tooltipMap[id] ?? null;
}

export function prefetchItemTooltips(): void {
  if (prefetchScheduled || tooltipMap) return;
  prefetchScheduled = true;
  window.setTimeout(() => {
    void loadItemTooltips();
  }, 700);
}
