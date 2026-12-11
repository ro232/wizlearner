import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import { flattenOps, type FlatOp } from '@/lib/glyphs/geometry';
import { baselineOf, isEditableText, type TextOp } from '@/lib/glyphs/backends/text-ops';

/**
 * „Editează pe fișă”: the teacher's changes to the text of a generated sheet, kept apart from the
 * sheet and laid over its pages. Generic, for every kind of sheet: a page is a list of ops, and its
 * text ops (the ones the Word export keeps editable: not emoji, not rotated) are numbered in drawing
 * order. An edit changes or deletes one of them, or adds a new text anywhere on a page.
 *
 * The pages the preview, the PDF and the Word file draw are `applyEdits(pages, edits)`, so all three
 * show the same thing. A page without any edit is handed back as it was (the very same object): the
 * PDF of an unedited page is byte for byte the one it always was.
 *
 * Edits belong to one exact sheet (`sheetKey`: the settings and the plan it was built with). Other
 * settings or „Altă variantă” give other pages, on which the numbers of the texts mean nothing: the
 * edits are then dropped (`editsFor`).
 */

export interface TextChange {
  /** The new text (never empty: an emptied text is a deleted one). */
  text?: string;
  deleted?: true;
}

export interface AddedText {
  id: string;
  page: number;
  /** Left end of the text, in mm from the page's left edge. */
  x: number;
  /** Baseline, in mm from the page's top edge. */
  y: number;
  /** Font size in mm (as the text ops have it). */
  size: number;
  bold: boolean;
  color: string;
  text: string;
}

export interface SheetEdits {
  /** Changes of the sheet's own texts, by `textId(page, index)`. */
  texts: Record<string, TextChange>;
  added: AddedText[];
}

export const NO_EDITS: SheetEdits = { texts: {}, added: [] };

/** The ink of the sheets' instructions: the colour of a new text. */
export const ADDED_TEXT_COLOR = '#1e3a5f';

/** The sizes offered for a new text (mm): the sheets' small notes, their text, their instructions, a title. */
export const TEXT_SIZES = [
  { id: 'small', label: 'Mic', size: 3.2 },
  { id: 'normal', label: 'Normal', size: 4.2 },
  { id: 'large', label: 'Mare', size: 5.6 },
  { id: 'title', label: 'Titlu', size: 7.5 },
] as const;
export type TextSizeId = (typeof TEXT_SIZES)[number]['id'];
export const sizeMm = (id: TextSizeId) => TEXT_SIZES.find((s) => s.id === id)!.size;

export const textId = (page: number, index: number) => `${page}:${index}`;

/** One of the sheet's own texts, as the editor shows it. */
export interface EditableText {
  index: number;
  op: TextOp;
  /** Where the PDF puts its baseline (mm). */
  baseline: number;
}

/** The texts of a page that can be edited, numbered in drawing order (the numbers the edits use). */
export function editableTexts(page: PageOps): EditableText[] {
  const out: EditableText[] = [];
  for (const op of flattenOps(page.ops)) {
    if (op.t !== 'text' || !isEditableText(op)) continue;
    out.push({ index: out.length, op, baseline: baselineOf(op) });
  }
  return out;
}

/**
 * A text the teacher typed: one line, no control characters, ș ț with the comma below. Spaces are
 * kept as typed (a sheet's own text may start with some); a text of spaces only is an empty one.
 */
export function cleanText(text: string): string {
  return text
    .replace(/[\r\n\t\u2028\u2029]+/g, ' ')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\u00a0/g, ' ')
    .normalize('NFC')
    // the old cedilla letters (Ş ţ) are written with the comma below, as the sheets are
    .replace(/Ş/g, 'Ș')
    .replace(/ş/g, 'ș')
    .replace(/Ţ/g, 'Ț')
    .replace(/ţ/g, 'ț');
}

const isBlank = (text: string) => !cleanText(text).trim();

const pageOf = (id: string) => Number(id.slice(0, id.indexOf(':')));

/** Pages that carry at least one edit. */
export function editedPages(edits: SheetEdits): Set<number> {
  const set = new Set<number>();
  for (const id of Object.keys(edits.texts)) set.add(pageOf(id));
  for (const a of edits.added) set.add(a.page);
  return set;
}

export function editCount(edits: SheetEdits): number {
  return Object.keys(edits.texts).length + edits.added.length;
}

export const hasEdits = (edits: SheetEdits) => editCount(edits) > 0;

/** An edit on a page that is not an answers page (an exercise may no longer match its key). */
export function exerciseEdited(edits: SheetEdits, answerKey: boolean[]): boolean {
  for (const p of editedPages(edits)) if (!answerKey[p]) return true;
  return false;
}

/** Change one of the sheet's texts. Back to its original text: no edit left; emptied: deleted. */
export function changeText(edits: SheetEdits, page: number, index: number, text: string, original: string): SheetEdits {
  if (isBlank(text)) return deleteText(edits, page, index);
  const clean = cleanText(text);
  const id = textId(page, index);
  const texts = { ...edits.texts };
  if (clean === cleanText(original)) delete texts[id];
  else texts[id] = { text: clean };
  return { ...edits, texts };
}

export function deleteText(edits: SheetEdits, page: number, index: number): SheetEdits {
  return { ...edits, texts: { ...edits.texts, [textId(page, index)]: { deleted: true } } };
}

/** A new text; one without any letter is not added. */
export function addText(edits: SheetEdits, text: AddedText): SheetEdits {
  if (isBlank(text.text)) return edits;
  return { ...edits, added: [...edits.added, { ...text, text: cleanText(text.text).trim() }] };
}

/** Change a new text (its words, size or weight); emptied, it goes away. */
export function updateAdded(edits: SheetEdits, id: string, patch: Partial<Omit<AddedText, 'id' | 'page'>>): SheetEdits {
  if (patch.text !== undefined && isBlank(patch.text)) return removeAdded(edits, id);
  return {
    ...edits,
    added: edits.added.map((a) => (a.id === id ? { ...a, ...patch, ...(patch.text !== undefined ? { text: cleanText(patch.text).trim() } : {}) } : a)),
  };
}

export function removeAdded(edits: SheetEdits, id: string): SheetEdits {
  return { ...edits, added: edits.added.filter((a) => a.id !== id) };
}

function addedOp(a: AddedText): DrawOp {
  return { t: 'text', x: a.x, y: a.y, text: a.text, size: a.size, fill: a.color, weight: a.bold ? 'bold' : 'normal', align: 'left' };
}

/**
 * The pages with the edits laid over them. An edited page comes back flattened (groups resolved,
 * which is how every backend draws it anyway), its texts changed or left out, the new texts drawn
 * last; an unedited page is the same object as before.
 */
export function applyEdits(pages: PageOps[], edits: SheetEdits): PageOps[] {
  const touched = editedPages(edits);
  if (!touched.size) return pages;
  return pages.map((page, p) => {
    if (!touched.has(p)) return page;
    const ops: FlatOp[] = [];
    let index = 0;
    for (const op of flattenOps(page.ops)) {
      if (op.t !== 'text' || !isEditableText(op)) {
        ops.push(op);
        continue;
      }
      const change = edits.texts[textId(p, index++)];
      if (change?.deleted) continue;
      ops.push(change?.text !== undefined ? { ...op, text: change.text } : op);
    }
    for (const a of edits.added) if (a.page === p) ops.push(addedOp(a) as FlatOp);
    return { width: page.width, height: page.height, ops };
  });
}

/**
 * The pages to download: the edited pages, without the answers pages when the teacher chose to leave
 * them out (never all of them: a sheet that is only a key keeps it).
 */
export function downloadPages(pages: PageOps[], answerKey: boolean[], edits: SheetEdits, dropAnswers: boolean): PageOps[] {
  const edited = applyEdits(pages, edits);
  if (!dropAnswers) return edited;
  const kept = edited.filter((_, i) => !answerKey[i]);
  return kept.length ? kept : edited;
}

/* ------------------------------------------------------------------------------------------------
 * Undo / redo
 * --------------------------------------------------------------------------------------------- */

export interface EditHistory {
  past: SheetEdits[];
  present: SheetEdits;
  future: SheetEdits[];
}

/** How many steps „Anulează” can go back. */
export const HISTORY_LIMIT = 200;

export const newHistory = (present: SheetEdits = NO_EDITS): EditHistory => ({ past: [], present, future: [] });

/** A new state of the edits; nothing changed, nothing recorded. A new step clears what „Refă” had. */
export function commit(h: EditHistory, next: SheetEdits): EditHistory {
  if (next === h.present || sameEdits(next, h.present)) return h;
  return { past: [...h.past, h.present].slice(-HISTORY_LIMIT), present: next, future: [] };
}

export function undo(h: EditHistory): EditHistory {
  if (!h.past.length) return h;
  return { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] };
}

export function redo(h: EditHistory): EditHistory {
  if (!h.future.length) return h;
  return { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) };
}

export const canUndo = (h: EditHistory) => h.past.length > 0;
export const canRedo = (h: EditHistory) => h.future.length > 0;

function sameEdits(a: SheetEdits, b: SheetEdits): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/* ------------------------------------------------------------------------------------------------
 * The sheet the edits belong to
 * --------------------------------------------------------------------------------------------- */

/**
 * A short fingerprint of the sheet (its settings and the plan it is built for): the same key, the same
 * pages. A hash, so what is kept in the browser's session holds neither the settings nor the child's name.
 */
export function sheetKey(config: unknown, tier: string): string {
  const s = `${tier}|${JSON.stringify(config)}`;
  // cyrb53
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/** The edits of this sheet: none when they were made on other pages (other settings, another variant). */
export function editsFor(stored: { key: string; edits: SheetEdits } | null, key: string): SheetEdits {
  return stored && stored.key === key ? stored.edits : NO_EDITS;
}

/** Edits read back from the browser's session: only what has the right shape. */
export function parseStoredEdits(raw: unknown): SheetEdits | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as { texts?: unknown; added?: unknown };
  if (!r.texts || typeof r.texts !== 'object' || !Array.isArray(r.added)) return null;
  const texts: Record<string, TextChange> = {};
  for (const [id, c] of Object.entries(r.texts as Record<string, unknown>)) {
    if (!/^\d+:\d+$/.test(id) || !c || typeof c !== 'object') continue;
    const ch = c as TextChange;
    if (ch.deleted === true) texts[id] = { deleted: true };
    else if (typeof ch.text === 'string' && !isBlank(ch.text)) texts[id] = { text: cleanText(ch.text) };
  }
  const num = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
  const added: AddedText[] = [];
  for (const a of r.added as unknown[]) {
    const t = a as AddedText;
    if (!t || typeof t !== 'object' || typeof t.id !== 'string' || typeof t.text !== 'string' || isBlank(t.text)) continue;
    if (!num(t.page, 0, 999) || !num(t.x, -50, 2000) || !num(t.y, -50, 2000) || !num(t.size, 1, 40)) continue;
    const color = typeof t.color === 'string' && /^#[0-9a-f]{3,8}$/i.test(t.color) ? t.color : ADDED_TEXT_COLOR;
    added.push({ id: t.id, page: t.page, x: t.x, y: t.y, size: t.size, bold: t.bold === true, color, text: cleanText(t.text).trim() });
  }
  return { texts, added };
}
