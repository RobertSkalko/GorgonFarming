import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from "react";
import { bundledSpots } from "./data";
import { spotSchema, type Spot } from "./schema";

const STORAGE_KEY = "gorgon-farming:drafts";

type Catalog = {
  spots: Spot[];
  drafts: Spot[];
  draftIds: Set<string>;
  getSpot: (id: string) => Spot | undefined;
  saveDraft: (spot: Spot) => void;
  removeDraft: (id: string) => void;
};

const CatalogContext = createContext<Catalog | null>(null);

function readStoredDrafts(): Spot[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      const result = spotSchema.safeParse(item);
      return result.success ? [result.data] : [];
    });
  } catch {
    return [];
  }
}

export function DraftsProvider({ children }: { children: ReactNode }) {
  const [drafts, setDrafts] = useState<Spot[]>(readStoredDrafts);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(drafts));
    } catch {
      return;
    }
  }, [drafts]);

  const saveDraft = useCallback((spot: Spot) => {
    setDrafts((previous) => {
      const next = previous.filter((draft) => draft.id !== spot.id);
      next.push(spot);
      return next;
    });
  }, []);

  const removeDraft = useCallback((id: string) => {
    setDrafts((previous) => previous.filter((draft) => draft.id !== id));
  }, []);

  const value = useMemo<Catalog>(() => {
    const byId = new Map<string, Spot>();
    bundledSpots.forEach((spot) => byId.set(spot.id, spot));
    drafts.forEach((spot) => byId.set(spot.id, spot));
    const spots = [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
    const sortedDrafts = [...drafts].sort((a, b) => a.name.localeCompare(b.name));
    return {
      spots,
      drafts: sortedDrafts,
      draftIds: new Set(drafts.map((draft) => draft.id)),
      getSpot: (id: string) => byId.get(id),
      saveDraft,
      removeDraft
    };
  }, [drafts, saveDraft, removeDraft]);

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): Catalog {
  const value = useContext(CatalogContext);
  if (!value) {
    throw new Error("useCatalog must be used inside DraftsProvider");
  }
  return value;
}
