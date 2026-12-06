import { create } from 'zustand';

/**
 * The little the menu needs to know about „Pachetul meu”: how many sheets it has (for the badge)
 * and whether the panel is open. Kept apart from the pack itself (pack-store.ts) so the menu, on
 * every page, carries a few lines instead of the pack's checks.
 */

export const PACK_STORAGE_KEY = 'wizlearner-pack';

interface PackUiState {
  /** Sheets in the pack; null until read. */
  count: number | null;
  open: boolean;
}

export const usePackUi = create<PackUiState>()(() => ({ count: null, open: false }));

export const openPack = () => usePackUi.setState({ open: true });
export const closePack = () => usePackUi.setState({ open: false });

/**
 * The count as this browser keeps it, without loading the pack (the full store corrects it once it
 * is loaded and checked: the generator, the panel).
 */
export function readStoredPackCount(): number {
  try {
    const raw = window.localStorage.getItem(PACK_STORAGE_KEY);
    const items = raw ? (JSON.parse(raw) as { state?: { items?: unknown } })?.state?.items : null;
    return Array.isArray(items) ? Math.min(items.length, 30) : 0;
  } catch {
    return 0;
  }
}
