import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { drawingOps } from '@/lib/coloring/drawing';
import { INK } from './rows';
import { BOTTOM, M, W, H, adultNote, fitSize, footer, frame, rng, seedOf, shuffle } from './page-kit';
import { DESEN_THEMES, desenItems, desenLayoutOf, desenThemeOf, isDesenItem, type DesenLayout } from './desen-sets';
import { currentVariant, vkey } from './variant';

/**
 * The pages of „Colorează” (desen-sets.ts): our own drawings to colour (coloring/drawing.ts), one large drawing on the
 * page, two (one above the other) or four (a 2 × 2 grid in rounded frames), each with its name under it — capitals of
 * print in grădiniță and clasa pregătitoare („VACA”, „CÂINELE”), small letters of print from clasa I; „Fără numele
 * desenelor” (config.coloringNames = false) leaves them out and gives the drawings the room. No answers page.
 */

/** The groups of the generator's picker: one per layout, a button per theme. */
export const DESEN_GROUPS: { sec: 'distractive'; layout: DesenLayout; title: string; text: string }[] = [
  { sec: 'distractive', layout: 1, title: 'Colorează: un desen mare pe pagină', text: 'Desene de colorat pe teme (animale, fructe și legume, haine, vremea, transport…), cu numele dedesubt: cu majuscule la grădiniță și la clasa pregătitoare, cu litere mici din clasa I. Altă variantă: alt desen.' },
  { sec: 'distractive', layout: 2, title: 'Colorează: două desene pe pagină', text: 'Două desene din aceeași temă, unul sub altul, fiecare în chenarul lui, cu numele dedesubt.' },
  { sec: 'distractive', layout: 4, title: 'Colorează: patru desene pe pagină', text: 'Patru desene diferite din aceeași temă, în chenare rotunjite, cu numele sub fiecare.' },
];

const ON_PAGE: Record<DesenLayout, string> = { 1: '1 desen', 2: '2 desene', 4: '4 desene' };

/**
 * The name of an item: „Colorează animalele de la fermă (planșă de colorat, 4 desene)” (drawings on the page). „planșă
 * de colorat” is what teachers search for; the library's list says it once for the three layouts of a theme
 * (sheet-rows.ts). Short enough for the title of its own page (/fisa/…).
 */
export function desenLabel(item: string): string {
  return `Colorează ${desenThemeOf(item)!.title} (planșă de colorat, ${ON_PAGE[desenLayoutOf(item)!]})`;
}

/** The button of an item in the picker: the theme („Animale de la fermă”). */
export function desenShortLabel(item: string): string {
  return desenThemeOf(item)!.name;
}

/** The instruction of the sheet: what the adult asks while the child colours. */
export function desenInstruction(item: string): string {
  const theme = desenThemeOf(item);
  if (!theme) return '';
  return desenLayoutOf(item) === 1 ? theme.askOne : theme.ask;
}

/** Capitals of print up to clasa pregătitoare (and with no class chosen), the name as written from clasa I. */
export function desenNameCase(name: string, level: WorksheetConfig['curriculumLevel']): string {
  return !level || level === 'presc' || level === 'CP' ? name.toLocaleUpperCase('ro') : name;
}

/** The drawings of a page: as many as the layout holds, drawn from the theme with the sheet's variant, none twice. */
export function desenPick(item: string, variant = currentVariant()): string[] {
  const theme = desenThemeOf(item);
  const n = desenLayoutOf(item);
  if (!theme || !n) return [];
  return shuffle(Object.keys(theme.drawings), rng(seedOf(vkey(item, variant)))).slice(0, n);
}

const FRAME_STROKE = '#B8C2CF';
const HELP = 'Colorează cu grijă, fără să ieși din contur.';

/** The cells of a layout below `top`: where each drawing and its name go. */
export function desenCells(layout: DesenLayout, top: number): { x: number; y: number; w: number; h: number }[] {
  const x = M;
  const w = W - 2 * M;
  const y = top + 3;
  const h = BOTTOM - 2 - y;
  const gap = 6;
  if (layout === 1) return [{ x, y, w, h }];
  if (layout === 2) {
    const ch = (h - gap) / 2;
    return [0, 1].map((i) => ({ x, y: y + i * (ch + gap), w, h: ch }));
  }
  const cw = (w - gap) / 2;
  const ch = (h - gap) / 2;
  return [0, 1, 2, 3].map((i) => ({ x: x + (i % 2) * (cw + gap), y: y + Math.floor(i / 2) * (ch + gap), w: cw, h: ch }));
}

/** The size of the names, mm, by layout. */
const NAME_SIZE: Record<DesenLayout, number> = { 1: 9, 2: 7, 4: 5.6 };

/** One drawing and its name in a cell (framed when there are several on the page). */
function cellOps(ops: DrawOp[], key: string, name: string | null, cell: { x: number; y: number; w: number; h: number }, layout: DesenLayout): void {
  const framed = layout > 1;
  if (framed) ops.push({ t: 'rect', x: cell.x, y: cell.y, w: cell.w, h: cell.h, rx: 4, stroke: FRAME_STROKE, strokeWidth: 0.5 });
  const pad = framed ? 5 : 2;
  const size = name ? fitSize(name, NAME_SIZE[layout], cell.w - 2 * pad) : 0;
  // room for the name under the drawing: the capitals and a gap above them
  const nameRoom = name ? size * 0.75 + (framed ? 4 : 6) : 0;
  const box = { x: cell.x + pad, y: cell.y + pad, w: cell.w - 2 * pad, h: cell.h - 2 * pad - nameRoom };
  // with a name, the drawing stands on it, and the names of a row are on one line; without, in the middle of its cell
  ops.push(...drawingOps(key, box.x, box.y, box.w, box.h, name ? 'bottom' : 'middle'));
  if (!name) return;
  ops.push({ t: 'text', x: cell.x + cell.w / 2, y: cell.y + cell.h - pad, text: name, size, fill: INK, weight: 'bold', align: 'center' });
}

/** The page of an item, or null when the item is not one of „Colorează”. */
export function buildDesenPage(config: WorksheetConfig, item: string, tier: Tier): PageOps | null {
  if (!isDesenItem(item)) return null;
  const theme = desenThemeOf(item)!;
  const layout = desenLayoutOf(item)!;
  const ops: DrawOp[] = [];
  const top = frame(ops, config, `Colorează ${theme.title}`, desenInstruction(item), HELP);
  const names = config.coloringNames !== false;
  const keys = desenPick(item);
  desenCells(layout, top).forEach((cell, i) => {
    const key = keys[i];
    if (key) cellOps(ops, key, names ? desenNameCase(theme.drawings[key], config.curriculumLevel) : null, cell, layout);
  });
  adultNote(ops, 'Pentru adult: copilul alege singur culorile; apoi vorbiți despre culorile pe care le au în realitate cele desenate.');
  footer(ops, tier);
  return { width: W, height: H, ops };
}

export { desenItems, DESEN_THEMES };
