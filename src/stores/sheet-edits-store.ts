import { create } from 'zustand';
import type { Tier, WorksheetConfig } from '@/types';
import {
  commit,
  newHistory,
  parseStoredEdits,
  redo,
  undo,
  type EditHistory,
  type SheetEdits,
} from '@/lib/editor/sheet-edits';

/**
 * „Editează pe fișă”: the edits of the sheet on screen, in memory. They belong to one sheet (`key`, a
 * hash of its settings and plan: lib/editor/sheet-edits.ts sheetKey); the settings that sheet was made
 * with are kept in memory only (`base`), so the teacher can go back to it after changing a setting by
 * mistake. Nothing is sent anywhere and nothing is saved in the account.
 *
 * A copy of the edits (not the history, not the settings: only the hash and the edited texts) is kept
 * in the browser's session storage, so a reload does not lose the work; where the browser keeps
 * nothing (private windows, blocked storage) the editor works just the same, in memory.
 */

export const EDITS_SESSION_KEY = 'liniatura-editor';

interface SheetEditsState {
  key: string | null;
  base: { config: WorksheetConfig; tier: Tier } | null;
  history: EditHistory;
  /** Leave the answers pages out of the download. */
  dropAnswers: boolean;
  /** The teacher has seen the warning about the answers page for these edits. */
  answersChecked: boolean;
}

const EMPTY: SheetEditsState = { key: null, base: null, history: newHistory(), dropAnswers: false, answersChecked: false };

export const useSheetEdits = create<SheetEditsState>()(() => EMPTY);

function store(state: SheetEditsState): void {
  try {
    if (!state.key || (!Object.keys(state.history.present.texts).length && !state.history.present.added.length)) {
      window.sessionStorage.removeItem(EDITS_SESSION_KEY);
      return;
    }
    window.sessionStorage.setItem(EDITS_SESSION_KEY, JSON.stringify({ key: state.key, edits: state.history.present, dropAnswers: state.dropAnswers }));
  } catch {
    // no session storage: the edits live in memory only
  }
}

function set(patch: Partial<SheetEditsState>): void {
  useSheetEdits.setState(patch);
  store(useSheetEdits.getState());
}

/** Open the editor on this sheet: its edits stay; other pages' edits are dropped. */
export function startEditing(key: string, config: WorksheetConfig, tier: Tier): void {
  const s = useSheetEdits.getState();
  if (s.key === key) {
    useSheetEdits.setState({ base: { config, tier } });
    return;
  }
  set({ ...EMPTY, key, base: { config, tier } });
}

export function commitEdits(next: SheetEdits): void {
  const s = useSheetEdits.getState();
  const history = commit(s.history, next);
  if (history !== s.history) set({ history, answersChecked: false });
}

export function undoEdit(): void {
  const s = useSheetEdits.getState();
  set({ history: undo(s.history), answersChecked: false });
}

export function redoEdit(): void {
  const s = useSheetEdits.getState();
  set({ history: redo(s.history), answersChecked: false });
}

/** „Renunță la modificări” (and other settings, another variant): back to the sheet as generated. */
export function discardEdits(): void {
  set(EMPTY);
}

export function setDropAnswers(dropAnswers: boolean): void {
  set({ dropAnswers, answersChecked: true });
}

export function markAnswersChecked(): void {
  useSheetEdits.setState({ answersChecked: true });
}

/** After a reload: the edits of this browser session, if any (they apply only while the key matches). */
export function restoreEdits(): void {
  if (useSheetEdits.getState().key) return;
  try {
    const raw = window.sessionStorage.getItem(EDITS_SESSION_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as { key?: unknown; edits?: unknown; dropAnswers?: unknown };
    const edits = parseStoredEdits(parsed?.edits);
    if (typeof parsed?.key !== 'string' || !edits) return;
    useSheetEdits.setState({ ...EMPTY, key: parsed.key, history: newHistory(edits), dropAnswers: parsed.dropAnswers === true });
  } catch {
    // nothing kept, or unreadable: start without edits
  }
}
