import type { DrawOp } from '@/lib/glyphs/types';
import { pictureShapes } from '@/lib/hints/icons';
import index from './drawing-groups.json';

/**
 * The drawings of „Colorează” (our own: assets/desene, scripts/build-coloring.mjs): black shapes whose holes stay white
 * (one path per drawing, nonzero rule), in a box of `DRAWING_BOX` units on their longest side. They come like the
 * pictures of the sheets (hints/icons.ts): registered all at once on the server and in the tests, downloaded one by one
 * in the browser, the build run in collect mode until they are here. Drawn here, not by iconOps: no outline style, no
 * Twemoji credit (they are not Twemoji).
 */

export const DRAWING_BOX = index.size;
const BOX = index.box as Record<string, number[]> as Record<string, [number, number]>;

/** The id of a drawing among the pictures: "desen:<key>". */
export const drawingId = (key: string) => `desen:${key}`;

/** Whether there is a drawing of that key. */
export function hasDrawing(key: string): boolean {
  return drawingId(key) in BOX;
}

/** Width and height of a drawing, in units of the box (the longer is DRAWING_BOX). */
export function drawingSize(key: string): [number, number] {
  const box = BOX[drawingId(key)];
  if (!box) throw new Error(`No drawing ${key}`);
  return box;
}

/** How a drawing sits in its box, up and down: in the middle, or on its bottom edge (just above its name). */
export type DrawingAlign = 'middle' | 'bottom';

/** Where a drawing fitted into the box (x, y, w, h) goes, centred across, its proportions kept. */
export function drawingPlace(key: string, x: number, y: number, w: number, h: number, align: DrawingAlign = 'middle'): { x: number; y: number; w: number; h: number; scale: number } {
  const [dw, dh] = drawingSize(key);
  const scale = Math.min(w / dw, h / dh);
  const free = h - dh * scale;
  return { x: x + (w - dw * scale) / 2, y: y + (align === 'bottom' ? free : free / 2), w: dw * scale, h: dh * scale, scale };
}

/**
 * Draw-ops for the drawing `key` fitted into the box (x, y, w, h), mm, centred across, `align` up and down. While its shapes are not here (collect mode) a
 * light frame of the same size stands in for it, so the build that is not kept still has its layout.
 */
export function drawingOps(key: string, x: number, y: number, w: number, h: number, align: DrawingAlign = 'middle'): DrawOp[] {
  const place = drawingPlace(key, x, y, w, h, align);
  const shapes = pictureShapes(drawingId(key));
  if (!shapes) throw new Error(`No drawing ${key}`);
  if (shapes === 'missing') return [{ t: 'rect', x: place.x, y: place.y, w: place.w, h: place.h, stroke: '#CBD5E1', strokeWidth: 0.3 }];
  return [{ t: 'group', tx: place.x, ty: place.y, scale: place.scale, ops: shapes.map((s) => ({ t: 'path' as const, subpaths: s.subpaths, fill: s.fill, closed: true })) }];
}
