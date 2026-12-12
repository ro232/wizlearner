import type { WorksheetConfig } from '@/types';
import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import { iconOps } from '@/lib/hints/icons';
import { pictureStyleOf, withPictureStyle } from '@/lib/hints/picture-style';
import { decorTextWidthEm } from './page-decor-font';
import { isPageDecor, type PageDecor } from './page-decor-ids';

/**
 * „Chenar decorativ”: small pictures of a season, of animals or of school all around the page, in the white band between
 * the paper's edge and the sheet (the content keeps every millimetre it had). Chosen in „3. Descarcă”; unset (the default,
 * „Fără”) every sheet stays byte for byte what it was.
 *
 * - Only the pupils' pages: the answers page is the teacher's and stays plain.
 * - The same pictures in the same places every time (no chance): the preview, the PDF, Word, the print and the board agree.
 * - Symmetric: a picture in each corner, the same picture at the same distance from both ends of a side, small dots between.
 * - Never over the sheet: a picture or dot that would touch any line, box or text of the page (a footer line, the picture
 *   credit of an outline sheet) is left out, so the content always wins.
 * - On a sheet with „Contur de colorat” the pictures are outlines too (the child can colour the border, and it saves ink).
 */

export { isPageDecor, PAGE_DECOR_IDS, type PageDecor } from './page-decor-ids';

export interface PageDecorDef {
  id: PageDecor;
  /** The name on its button. */
  label: string;
  /** The pictures, in order from each corner towards the middle of a side (Twemoji, icons.json). */
  icons: string[];
  /** The small dots between the pictures. */
  dot: string;
}

export const PAGE_DECORS: readonly PageDecorDef[] = [
  { id: 'iarna', label: 'Iarnă', icons: ['❄️', '🎄', '⛄'], dot: '#93c5fd' },
  { id: 'toamna', label: 'Toamnă', icons: ['🍁', '🌰', '🍄', '🍂'], dot: '#fdba74' },
  { id: 'primavara', label: 'Primăvară', icons: ['🌷', '🦋', '🌼'], dot: '#f9a8d4' },
  { id: 'vara', label: 'Vară', icons: ['☀️', '🐚', '🍦', '🍉'], dot: '#fcd34d' },
  { id: 'animale', label: 'Animale', icons: ['🐰', '🐻', '🦊', '🐸', '🐱', '🐶'], dot: '#86efac' },
  { id: 'scoala', label: 'Școală', icons: ['✏️', '📚', '📏', '🎒'], dot: '#a5b4fc' },
];

const BY_ID = new Map(PAGE_DECORS.map((d) => [d.id, d]));

/** The border a configuration asks for, or null („Fără”, an unknown value). */
export function pageDecorOf(config: Pick<WorksheetConfig, 'pageDecor'> | null | undefined): PageDecorDef | null {
  const id = config?.pageDecor;
  return isPageDecor(id) ? BY_ID.get(id)! : null;
}

/** The border of the season of `date` (a hint shown next to the choice; never chosen by itself). */
export function seasonalDecor(date: Date): PageDecor {
  const m = date.getMonth();
  return m === 11 || m <= 1 ? 'iarna' : m <= 4 ? 'primavara' : m <= 7 ? 'vara' : 'toamna';
}

/** How big a picture of the border is, mm. */
export const DECOR_SIZE = 6;
/** How far the centre of a picture is from the paper's edge, mm: the pictures take the band 2.5–8.5 mm (the sheets start at 10 mm or more). */
export const DECOR_INSET = 5.5;
/** About this far apart, mm, centre to centre, along a side. */
const STEP = 24;
/** Dots between two pictures, and their radius. */
const DOTS = 2;
const DOT_R = 0.6;
/** A picture or dot keeps at least this far from anything of the sheet, mm. */
export const DECOR_CLEARANCE = 0.5;

export interface Box {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/** The ink box of a text op (from the font's real widths; generous above and below for the diacritics and descenders). */
export function textBox(op: Extract<DrawOp, { t: 'text' }>, tx = 0, ty = 0, s = 1): Box {
  const size = op.size * s;
  const w = decorTextWidthEm(op.text, op.weight === 'bold') * size;
  const x = tx + op.x * s;
  const y = ty + op.y * s;
  const x0 = op.align === 'center' ? -w / 2 : op.align === 'right' ? -w : 0;
  const top = op.baseline === 'middle' ? -size * 0.62 : op.baseline === 'top' ? -size * 0.1 : -size * 0.98;
  const bottom = op.baseline === 'middle' ? size * 0.62 : op.baseline === 'top' ? size * 1.28 : size * 0.32;
  if (!op.rotate) return { minX: x + x0, minY: y + top, maxX: x + x0 + w, maxY: y + bottom };
  // a turned text: the box of its four turned corners (counter-clockwise, y down)
  const a = (-op.rotate * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const pts = [[x0, top], [x0 + w, top], [x0, bottom], [x0 + w, bottom]].map(([px, py]) => [x + px * cos - py * sin, y + px * sin + py * cos]);
  return { minX: Math.min(...pts.map((p) => p[0])), minY: Math.min(...pts.map((p) => p[1])), maxX: Math.max(...pts.map((p) => p[0])), maxY: Math.max(...pts.map((p) => p[1])) };
}

/**
 * The boxes of everything drawn on a page (a path: the box of its points and control points, which holds the curve), at
 * page scale. A rect that covers the whole page (a background) is not content.
 */
export function contentBoxes(page: PageOps): Box[] {
  const out: Box[] = [];
  const walk = (ops: DrawOp[], tx: number, ty: number, s: number) => {
    for (const op of ops) {
      if (op.t === 'group') {
        walk(op.ops, tx + op.tx * s, ty + op.ty * s, s * op.scale);
        continue;
      }
      let b: Box;
      switch (op.t) {
        case 'path': {
          let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
          const see = (p: { x: number; y: number }) => {
            if (p.x < minX) minX = p.x;
            if (p.x > maxX) maxX = p.x;
            if (p.y < minY) minY = p.y;
            if (p.y > maxY) maxY = p.y;
          };
          for (const sp of op.subpaths) {
            see(sp.start);
            for (const seg of sp.segs) {
              see(seg.p);
              if (seg.kind === 'C') {
                see(seg.c1);
                see(seg.c2);
              }
            }
          }
          if (minX === Infinity) continue;
          const pad = (op.strokeWidth ?? 0) / 2;
          b = { minX: minX - pad, minY: minY - pad, maxX: maxX + pad, maxY: maxY + pad };
          break;
        }
        case 'circle': {
          const pad = (op.strokeWidth ?? 0) / 2;
          b = { minX: op.cx - op.r - pad, minY: op.cy - op.r - pad, maxX: op.cx + op.r + pad, maxY: op.cy + op.r + pad };
          break;
        }
        case 'rect': {
          const pad = (op.strokeWidth ?? 0) / 2;
          b = { minX: op.x - pad, minY: op.y - pad, maxX: op.x + op.w + pad, maxY: op.y + op.h + pad };
          break;
        }
        case 'line': {
          const pad = op.strokeWidth / 2;
          b = { minX: Math.min(op.x1, op.x2) - pad, minY: Math.min(op.y1, op.y2) - pad, maxX: Math.max(op.x1, op.x2) + pad, maxY: Math.max(op.y1, op.y2) + pad };
          break;
        }
        case 'polygon': {
          if (!op.points.length) continue;
          const pad = (op.strokeWidth ?? 0) / 2;
          b = {
            minX: Math.min(...op.points.map((p) => p.x)) - pad,
            minY: Math.min(...op.points.map((p) => p.y)) - pad,
            maxX: Math.max(...op.points.map((p) => p.x)) + pad,
            maxY: Math.max(...op.points.map((p) => p.y)) + pad,
          };
          break;
        }
        case 'text': {
          if (!op.text.trim()) continue;
          out.push(textBox(op, tx, ty, s));
          continue;
        }
        default:
          continue;
      }
      const box = { minX: tx + b.minX * s, minY: ty + b.minY * s, maxX: tx + b.maxX * s, maxY: ty + b.maxY * s };
      // the page's background (a rect over the whole paper) is not content
      if (op.t === 'rect' && box.minX <= 0.5 && box.minY <= 0.5 && box.maxX >= page.width - 0.5 && box.maxY >= page.height - 0.5) continue;
      out.push(box);
    }
  };
  walk(page.ops, 0, 0, 1);
  return out;
}

function hits(b: Box, boxes: Box[]): boolean {
  for (const c of boxes) if (b.minX < c.maxX && b.maxX > c.minX && b.minY < c.maxY && b.maxY > c.minY) return true;
  return false;
}

/** One picture or dot of the border, at page scale. */
export interface DecorSpot {
  kind: 'icon' | 'dot';
  x: number;
  y: number;
  /** The picture (icon) of this spot. */
  icon?: string;
}

/**
 * The places of the border on a page `width` × `height` (mm), before anything is left out: the corners, the pictures along
 * each side (the same at both ends of a side: the k-th from either corner is the same picture), the dots between them.
 */
export function decorSpots(decor: PageDecorDef, width: number, height: number): DecorSpot[] {
  const spots: DecorSpot[] = [];
  const pic = (k: number) => decor.icons[k % decor.icons.length];
  // a side from corner a to corner b (a fixed x or y): pictures at its n+1 points, the corners only once (on the top and bottom sides)
  const side = (len: number, at: (d: number) => { x: number; y: number }, corners: boolean) => {
    const n = Math.max(1, Math.round(len / STEP));
    const step = len / n;
    for (let i = 0; i <= n; i++) {
      const p = at(i * step);
      if (corners || (i > 0 && i < n)) spots.push({ kind: 'icon', ...p, icon: pic(Math.min(i, n - i)) });
      if (i < n) for (let d = 1; d <= DOTS; d++) spots.push({ kind: 'dot', ...at((i + d / (DOTS + 1)) * step) });
    }
  };
  const a = DECOR_INSET;
  const w = width - 2 * a;
  const h = height - 2 * a;
  side(w, (d) => ({ x: a + d, y: a }), true);
  side(w, (d) => ({ x: a + d, y: height - a }), true);
  side(h, (d) => ({ x: a, y: a + d }), false);
  side(h, (d) => ({ x: width - a, y: a + d }), false);
  return spots;
}

/** The box a spot needs clear (its ink and the clearance around it). */
export function spotBox(spot: DecorSpot, clearance = DECOR_CLEARANCE): Box {
  const r = (spot.kind === 'icon' ? DECOR_SIZE / 2 : DOT_R) + clearance;
  return { minX: spot.x - r, minY: spot.y - r, maxX: spot.x + r, maxY: spot.y + r };
}

/** The groups that hold a page's border (tests and tools tell the border from the sheet by them). */
const DECOR_GROUPS = new WeakSet<DrawOp>();

export function isDecorGroup(op: DrawOp): boolean {
  return DECOR_GROUPS.has(op);
}

/** The ops of the border of one page: every spot clear of the page's own content. */
export function pageDecorOps(page: PageOps, decor: PageDecorDef): DrawOp[] {
  const boxes = contentBoxes(page);
  const ops: DrawOp[] = [];
  for (const spot of decorSpots(decor, page.width, page.height)) {
    if (hits(spotBox(spot), boxes)) continue;
    if (spot.kind === 'dot') ops.push({ t: 'circle', cx: spot.x, cy: spot.y, r: DOT_R, fill: decor.dot });
    else ops.push(...iconOps(spot.icon!, spot.x, spot.y, DECOR_SIZE));
  }
  return ops;
}

/**
 * The pages with the border of `config` on every pupil's page (`answerKey[i]` marks the answers pages, left plain), drawn
 * last, over nothing: the border goes where the page has nothing. Without a border, the pages themselves.
 */
export function withPageDecor<P extends PageOps>(config: Pick<WorksheetConfig, 'pageDecor' | 'pictureStyle'>, pages: P[], answerKey: boolean[]): P[] {
  const decor = pageDecorOf(config);
  if (!decor) return pages;
  return withPictureStyle(pictureStyleOf(config), () =>
    pages.map((page, i) => {
      if (answerKey[i]) return page;
      const group: DrawOp = { t: 'group', tx: 0, ty: 0, scale: 1, ops: pageDecorOps(page, decor) };
      DECOR_GROUPS.add(group);
      return { ...page, ops: [...page.ops, group] };
    }),
  );
}

/**
 * The page with the pictures and dots of its border that `ops` (drawn over the finished page afterwards: the „Varianta 3”
 * label of the class bundle) would touch left out. A page without a border is returned as it is.
 */
export function clearDecorUnder(page: PageOps, ops: DrawOp[]): PageOps {
  if (!page.ops.some(isDecorGroup)) return page;
  const boxes = contentBoxes({ ...page, ops });
  if (!boxes.length) return page;
  const pad = (b: Box): Box => ({ minX: b.minX - DECOR_CLEARANCE, minY: b.minY - DECOR_CLEARANCE, maxX: b.maxX + DECOR_CLEARANCE, maxY: b.maxY + DECOR_CLEARANCE });
  return {
    ...page,
    ops: page.ops.map((op) => {
      if (!isDecorGroup(op) || op.t !== 'group') return op;
      const kept: DrawOp = { ...op, ops: op.ops.filter((spot) => !contentBoxes({ ...page, ops: [spot] }).some((b) => hits(pad(b), boxes))) };
      DECOR_GROUPS.add(kept);
      return kept;
    }),
  };
}
