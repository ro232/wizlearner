import type { DrawOp, PageOps } from '@/lib/glyphs/types';

/**
 * „Deschide fișa pe tablă”: what the teacher draws over the page on the interactive whiteboard (pen, highlighter,
 * eraser). The strokes are kept in memory only, per page, in fractions of the page (0…1), so they stay in place when
 * the page is drawn larger or smaller (zoom, another screen, the window turned). Never stored, never sent.
 */

export type InkTool = 'pen' | 'marker' | 'eraser';

export interface Stroke {
  tool: InkTool;
  color: string;
  /** Points as fractions of the page width (x) and height (y). */
  points: { x: number; y: number }[];
}

export const PEN_COLORS = [
  { id: 'albastru', label: 'Albastru', value: '#1d4ed8' },
  { id: 'rosu', label: 'Roșu', value: '#dc2626' },
  { id: 'verde', label: 'Verde', value: '#15803d' },
  { id: 'negru', label: 'Negru', value: '#111827' },
] as const;

export const MARKER_COLOR = '#facc15';

/** Line widths in fractions of the page width, so a line is as thick on the page whatever its size on screen. */
const WIDTH: Record<InkTool, number> = { pen: 0.004, marker: 0.024, eraser: 0.04 };

export function strokeWidthPx(tool: InkTool, pageWidthPx: number): number {
  return Math.max(tool === 'pen' ? 2 : 6, WIDTH[tool] * pageWidthPx);
}

/** A point of the pointer, in fractions of the drawing area, kept inside it. */
export function toPagePoint(clientX: number, clientY: number, rect: { left: number; top: number; width: number; height: number }) {
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  return { x: clamp((clientX - rect.left) / Math.max(1, rect.width)), y: clamp((clientY - rect.top) / Math.max(1, rect.height)) };
}

/** Draw one stroke on a context the size of the page on screen (w × h px). */
export function drawStroke(ctx: CanvasRenderingContext2D, s: Stroke, w: number, h: number): void {
  if (!s.points.length) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = strokeWidthPx(s.tool, w);
  if (s.tool === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = '#000';
  } else if (s.tool === 'marker') {
    // the highlighter: see-through, the page's text stays readable under it
    ctx.globalAlpha = 0.38;
    ctx.globalCompositeOperation = 'multiply';
    ctx.strokeStyle = s.color;
    ctx.lineCap = 'butt';
  } else ctx.strokeStyle = s.color;
  ctx.beginPath();
  const [first, ...rest] = s.points;
  ctx.moveTo(first.x * w, first.y * h);
  if (!rest.length) ctx.lineTo(first.x * w + 0.01, first.y * h + 0.01);
  for (const p of rest) ctx.lineTo(p.x * w, p.y * h);
  ctx.stroke();
  ctx.restore();
}

/** Clear the overlay and draw every stroke of the page in order (an eraser stroke takes away what was under it). */
export function drawStrokes(ctx: CanvasRenderingContext2D, strokes: readonly Stroke[], w: number, h: number): void {
  ctx.clearRect(0, 0, w, h);
  for (const s of strokes) drawStroke(ctx, s, w, h);
}

/**
 * The pages on the board: the pupils' pages, and the answers pages after them while „Arată răspunsurile” is on. Each
 * page has a key that does not change with the toggle, so what was drawn on a page stays with it.
 */
export function boardPages(pupil: PageOps[], answers: PageOps[], showAnswers: boolean): { page: PageOps; key: string; answer: boolean }[] {
  const out = pupil.map((page, i) => ({ page, key: `p${i}`, answer: false }));
  if (showAnswers) answers.forEach((page, i) => out.push({ page, key: `r${i}`, answer: true }));
  return out;
}

/** The largest size of a page that fits the area (whole page), or its width (`width` mode, scrolled up and down). */
export function fitPage(page: Pick<PageOps, 'width' | 'height'>, areaW: number, areaH: number, mode: 'page' | 'width', pad = 16): { w: number; h: number } {
  const ratio = page.width / page.height;
  const roomW = Math.max(80, areaW - 2 * pad);
  const roomH = Math.max(80, areaH - 2 * pad);
  const w = mode === 'width' ? roomW : Math.min(roomW, roomH * ratio);
  return { w: Math.floor(w), h: Math.floor(w / ratio) };
}

/** A horizontal swipe long and flat enough to turn the page: -1 back, 1 forward, 0 none. */
export function swipeDirection(dx: number, dy: number, minPx = 60): -1 | 0 | 1 {
  if (Math.abs(dx) < minPx || Math.abs(dx) < Math.abs(dy) * 1.5) return 0;
  return dx < 0 ? 1 : -1;
}

/** A text op with the child's name in the header („Nume: Ana”): the line to write on, as on a sheet without a name. */
export function withoutName(ops: DrawOp[], name: string): DrawOp[] {
  return ops.map((op) => {
    if (op.t === 'group') return { ...op, ops: withoutName(op.ops, name) };
    if (op.t !== 'text' || !/^(Nume|Name): /.test(op.text) || !op.text.includes(name)) return op;
    return { ...op, text: op.text.replace(`: ${name}`, ': ______________') };
  });
}

/**
 * „Arată răspunsurile” on the pupil's page `at` (of `pupils`): which of the `answers` pages to open. The answers pages
 * follow the pupils' pages in order, so the page in view opens the share that holds its answers (page 1 of 3 with one
 * answers page opens it; page 3 of 4 with two answers pages, the second), not always the first or the last.
 */
export function answersPageFor(at: number, pupils: number, answers: number): number {
  if (answers <= 1 || pupils <= 1) return 0;
  return Math.min(answers - 1, Math.floor((Math.max(0, at) * answers) / pupils));
}
