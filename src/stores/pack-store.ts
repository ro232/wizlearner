import { create } from 'zustand';
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware';
import type { WorksheetConfig } from '@/types';
import { sanitizeConfig } from './sanitize-config';
import { PACK_STORAGE_KEY, usePackUi } from './pack-ui';

/**
 * „Pachetul meu”: several sheets of the generator, kept in this browser, downloaded as one PDF
 * (a letter sheet + an addition sheet + a game + an evaluation, in the teacher's order).
 *
 * It imports no page builder: titles and page counts are worked out by the generator when a sheet
 * is added. The menu does not load this file at all: it reads the count kept in pack-ui.ts.
 *
 * Privacy: an item never holds a child's name (the generator adds it through configForSaving, and
 * every item read back from storage has its name field emptied). The one name of the pack lives
 * beside the items, in this browser only; the list of a group is never stored.
 */

export const MAX_PACK_ITEMS = 30;
const MAX_TITLE = 120;
const MAX_PAGES = 500;

export interface PackItem {
  id: string;
  /** A short title made from the sheet („Litere: A, B — tipar”). */
  title: string;
  /** Pages of the sheet when it was added (the PDF counts again when it is made). */
  pages: number;
  /** The sheet's settings, without a child's name. */
  config: WorksheetConfig;
}

export type AddResult = 'added' | 'duplicate' | 'full';

interface PackState {
  items: PackItem[];
  /** The child's name printed on every sheet of the pack (one child; a group uses its list instead). */
  childName: string;
  add: (item: Omit<PackItem, 'id'>) => AddResult;
  remove: (id: string) => void;
  /** One place up (-1) or down (+1). */
  move: (id: string, by: -1 | 1) => void;
  clear: () => void;
  setChildName: (name: string) => void;
}

/** localStorage that never throws (private windows, blocked site data, server rendering). */
const safeStorage: StateStorage = {
  getItem: (k) => {
    try {
      return typeof window === 'undefined' ? null : window.localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  setItem: (k, v) => {
    try {
      window.localStorage.setItem(k, v);
    } catch {
      /* ignore */
    }
  },
  removeItem: (k) => {
    try {
      window.localStorage.removeItem(k);
    } catch {
      /* ignore */
    }
  },
};

let counter = 0;
const newId = () => `p${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** A sheet as an item keeps it: checked by sanitizeConfig, without the child's name. */
const itemConfig = (raw: unknown): WorksheetConfig => ({ ...sanitizeConfig(raw), childName: '' });

/** Two settings are the same sheet (the order of the fields does not matter). */
const sameSheet = (a: WorksheetConfig, b: WorksheetConfig) => {
  const key = (c: WorksheetConfig) => JSON.stringify(Object.keys(c).sort().map((k) => [k, c[k as keyof WorksheetConfig]]));
  return key(a) === key(b);
};

/** Whatever storage holds (an older version, a hand edit) → a valid list of at most MAX_PACK_ITEMS items. */
export function sanitizePackItems(raw: unknown): PackItem[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: PackItem[] = [];
  for (const entry of raw) {
    if (out.length >= MAX_PACK_ITEMS) break;
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const e = entry as Record<string, unknown>;
    const config = itemConfig(e.config);
    if (!config.selectedItems.length && !config.customWords.length) continue;
    let id = typeof e.id === 'string' && /^[\w-]{1,40}$/.test(e.id) ? e.id : newId();
    if (seen.has(id)) id = newId();
    seen.add(id);
    const title = typeof e.title === 'string' && e.title.trim() ? e.title.replace(/\s+/g, ' ').trim().slice(0, MAX_TITLE) : 'Fișă';
    const pages = typeof e.pages === 'number' && Number.isFinite(e.pages) ? Math.min(MAX_PAGES, Math.max(1, Math.round(e.pages))) : 1;
    out.push({ id, title, pages, config });
  }
  return out;
}

const cleanName = (name: unknown) => (typeof name === 'string' ? name.replace(/\s+/g, ' ').slice(0, 80) : '');

export const usePackStore = create<PackState>()(
  persist(
    (set, get) => ({
      items: [],
      childName: '',
      add: (item) => {
        const { items } = get();
        const config = itemConfig(item.config);
        if (items.some((i) => sameSheet(i.config, config))) return 'duplicate';
        if (items.length >= MAX_PACK_ITEMS) return 'full';
        const [clean] = sanitizePackItems([{ ...item, id: newId(), config }]);
        if (!clean) return 'full';
        set({ items: [...items, clean] });
        return 'added';
      },
      remove: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
      move: (id, by) =>
        set((s) => {
          const at = s.items.findIndex((i) => i.id === id);
          const to = at + by;
          if (at < 0 || to < 0 || to >= s.items.length) return s;
          const items = [...s.items];
          [items[at], items[to]] = [items[to], items[at]];
          return { items };
        }),
      clear: () => set({ items: [] }),
      setChildName: (name) => set({ childName: cleanName(name) }),
    }),
    {
      name: PACK_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({ items: s.items, childName: s.childName }),
      migrate: (persisted) => {
        const p = (persisted ?? {}) as { items?: unknown; childName?: unknown };
        return { items: sanitizePackItems(p.items), childName: cleanName(p.childName) };
      },
      // every item read back is checked again: a broken entry is dropped, never shown
      merge: (persisted, current) => {
        const p = persisted && typeof persisted === 'object' ? (persisted as { items?: unknown; childName?: unknown }) : {};
        return { ...current, items: sanitizePackItems(p.items), childName: cleanName(p.childName) };
      },
      // restored after the first render (StoreHydration), so the server's HTML and the browser's match
      skipHydration: true,
    },
  ),
);

// the menu's badge follows the pack (pack-ui.ts), once the pack is loaded and after every change
usePackStore.subscribe((s) => usePackUi.setState({ count: s.items.length }));
usePackStore.persist.onFinishHydration((s) => usePackUi.setState({ count: s.items.length }));

/** Load the pack kept in this browser (once; after the first render, so server and browser HTML match). */
export function hydratePackStore(): void {
  if (!usePackStore.persist.hasHydrated()) void usePackStore.persist.rehydrate();
}
