import type { DrawOp, Pt, Subpath } from '@/lib/glyphs/types';
import { iconOps } from '@/lib/hints/icons';
import { INK, PAPER } from './rows';
import type { Bone, ReliefForm } from './stiinte-data';

/**
 * The drawings of the science sheets (stiinte-pages.ts): the things no emoji of icons.json shows exactly (a nail, a wooden
 * spoon, a remote control, a fridge, a washing machine, a flat and a crumpled sheet of paper, a ball of plasticine), the bar
 * magnets with their poles, the simple circuits (battery, bulb, wires, switch), the forms of relief and the landscape that
 * holds them all, the skeleton. Plain outline drawings in a few flat colours, so they print clearly in black and white too.
 *
 * Nothing here shows the answer: the bulb of a circuit is always drawn off (the child decides whether it lights), the poles
 * to write are empty boxes.
 */

const LINE = 0.45;
const K = 0.5523;

// ───────────────────────── primitives ─────────────────────────

/** An ellipse as four cubic segments. */
export function ellipseSub(cx: number, cy: number, rx: number, ry: number): Subpath {
  const kx = rx * K;
  const ky = ry * K;
  return {
    start: { x: cx - rx, y: cy },
    segs: [
      { kind: 'C', c1: { x: cx - rx, y: cy - ky }, c2: { x: cx - kx, y: cy - ry }, p: { x: cx, y: cy - ry } },
      { kind: 'C', c1: { x: cx + kx, y: cy - ry }, c2: { x: cx + rx, y: cy - ky }, p: { x: cx + rx, y: cy } },
      { kind: 'C', c1: { x: cx + rx, y: cy + ky }, c2: { x: cx + kx, y: cy + ry }, p: { x: cx, y: cy + ry } },
      { kind: 'C', c1: { x: cx - kx, y: cy + ry }, c2: { x: cx - rx, y: cy + ky }, p: { x: cx - rx, y: cy } },
    ],
  };
}
function ellipse(cx: number, cy: number, rx: number, ry: number, fill: string | undefined, stroke = INK, w = LINE): DrawOp {
  return { t: 'path', subpaths: [ellipseSub(cx, cy, rx, ry)], fill, stroke, strokeWidth: w, closed: true };
}
function poly(points: Pt[], fill: string | undefined, stroke: string | undefined = INK, w = LINE): DrawOp {
  return { t: 'polygon', points, fill, stroke, strokeWidth: w };
}
/** An open line through points. */
function polyline(points: Pt[], stroke: string, w: number, dash?: number[]): DrawOp {
  return { t: 'path', subpaths: [{ start: points[0], segs: points.slice(1).map((p) => ({ kind: 'L' as const, p })) }], stroke, strokeWidth: w, cap: 'round', ...(dash ? { dash } : {}) };
}
/** A smooth curve through points (Catmull-Rom as cubics). */
function smoothSub(points: Pt[]): Subpath {
  const segs: Subpath['segs'] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    segs.push({ kind: 'C', c1: { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 }, c2: { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 }, p: p2 });
  }
  return { start: points[0], segs };
}
const P = (x: number, y: number): Pt => ({ x, y });

/** The colours of a drawing; in „outline” every surface is paper (the landscape to colour in). */
interface Paint { fill: (c: string) => string }
const COLOUR: Paint = { fill: (c) => c };
const OUTLINE: Paint = { fill: () => PAPER };

// ───────────────────────── small things ─────────────────────────

export type ObjId = 'nail' | 'wood-spoon' | 'remote' | 'fridge' | 'washer' | 'paper-flat' | 'paper-ball' | 'clay';
export const OBJ_IDS: ObjId[] = ['nail', 'wood-spoon', 'remote', 'fridge', 'washer', 'paper-flat', 'paper-ball', 'clay'];

const STEEL = '#A8B4C2';
const WOOD = '#D9A066';

/** A drawn thing about `size` mm, centred on (cx, cy). */
export function objOps(id: ObjId, cx: number, cy: number, size: number): DrawOp[] {
  const s = size;
  const ops: DrawOp[] = [];
  switch (id) {
    case 'nail': {
      // a nail lying aslant: the flat head, the shaft, the point
      const a = -Math.PI / 4;
      const len = s * 0.86;
      const half = s * 0.05;
      const ux = Math.cos(a), uy = Math.sin(a);
      const nx = -uy, ny = ux;
      const x0 = cx - (ux * len) / 2, y0 = cy - (uy * len) / 2;
      const at = (t: number, o: number) => P(x0 + ux * t + nx * o, y0 + uy * t + ny * o);
      ops.push(poly([at(len * 0.1, -half), at(len * 0.86, -half), at(len, 0), at(len * 0.86, half), at(len * 0.1, half)], STEEL));
      ops.push(poly([at(0, -half * 3.2), at(len * 0.1, -half * 3.2), at(len * 0.1, half * 3.2), at(0, half * 3.2)], '#7C8A9A'));
      return ops;
    }
    case 'wood-spoon': {
      const a = -Math.PI / 4;
      const ux = Math.cos(a), uy = Math.sin(a);
      const nx = -uy, ny = ux;
      const len = s * 0.9;
      const x0 = cx - (ux * len) / 2, y0 = cy - (uy * len) / 2;
      const at = (t: number, o: number) => P(x0 + ux * t + nx * o, y0 + uy * t + ny * o);
      const hw = s * 0.045;
      ops.push(poly([at(0, -hw), at(len * 0.62, -hw * 0.8), at(len * 0.62, hw * 0.8), at(0, hw)], WOOD));
      const c = at(len * 0.8, 0);
      ops.push({ t: 'path', subpaths: [rotatedEllipse(c.x, c.y, len * 0.2, s * 0.13, a)], fill: WOOD, stroke: INK, strokeWidth: LINE, closed: true });
      ops.push({ t: 'path', subpaths: [rotatedEllipse(c.x, c.y, len * 0.13, s * 0.08, a)], fill: '#C98B4E', stroke: '#8B5A2B', strokeWidth: 0.3, closed: true });
      return ops;
    }
    case 'remote': {
      const w = s * 0.36, h = s * 0.86;
      const x = cx - w / 2, y = cy - h / 2;
      ops.push({ t: 'rect', x, y, w, h, rx: w * 0.25, fill: '#475569', stroke: INK, strokeWidth: LINE });
      ops.push({ t: 'circle', cx, cy: y + h * 0.13, r: w * 0.14, fill: '#EF4444', stroke: INK, strokeWidth: 0.3 });
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) ops.push({ t: 'circle', cx: x + w * (0.25 + c * 0.25), cy: y + h * (0.36 + r * 0.14), r: w * 0.08, fill: '#E2E8F0' });
      return ops;
    }
    case 'fridge': {
      const w = s * 0.5, h = s * 0.92;
      const x = cx - w / 2, y = cy - h / 2;
      ops.push({ t: 'rect', x, y, w, h, rx: 1.4, fill: '#F1F5F9', stroke: INK, strokeWidth: LINE });
      ops.push({ t: 'line', x1: x, y1: y + h * 0.34, x2: x + w, y2: y + h * 0.34, stroke: INK, strokeWidth: LINE });
      ops.push({ t: 'rect', x: x + w * 0.78, y: y + h * 0.1, w: w * 0.08, h: h * 0.16, rx: 0.5, fill: '#94A3B8' });
      ops.push({ t: 'rect', x: x + w * 0.78, y: y + h * 0.42, w: w * 0.08, h: h * 0.24, rx: 0.5, fill: '#94A3B8' });
      ops.push({ t: 'rect', x: x + w * 0.08, y: y + h, w: w * 0.12, h: h * 0.03, fill: INK });
      ops.push({ t: 'rect', x: x + w * 0.8, y: y + h, w: w * 0.12, h: h * 0.03, fill: INK });
      return ops;
    }
    case 'washer': {
      const w = s * 0.78, h = s * 0.86;
      const x = cx - w / 2, y = cy - h / 2;
      ops.push({ t: 'rect', x, y, w, h, rx: 1.4, fill: '#F8FAFC', stroke: INK, strokeWidth: LINE });
      ops.push({ t: 'line', x1: x, y1: y + h * 0.2, x2: x + w, y2: y + h * 0.2, stroke: INK, strokeWidth: LINE });
      ops.push({ t: 'circle', cx: x + w * 0.78, cy: y + h * 0.1, r: h * 0.05, fill: '#94A3B8', stroke: INK, strokeWidth: 0.3 });
      ops.push({ t: 'rect', x: x + w * 0.1, y: y + h * 0.07, w: w * 0.36, h: h * 0.07, rx: 0.5, fill: '#CBD5E1' });
      ops.push({ t: 'circle', cx, cy: y + h * 0.58, r: h * 0.3, fill: '#CBD5E1', stroke: INK, strokeWidth: LINE });
      ops.push({ t: 'circle', cx, cy: y + h * 0.58, r: h * 0.21, fill: '#BFDBFE', stroke: INK, strokeWidth: 0.35 });
      return ops;
    }
    case 'paper-flat': {
      const w = s * 0.82, h = s * 0.62;
      const pts = [P(cx - w / 2 + w * 0.12, cy - h / 2), P(cx + w / 2, cy - h / 2), P(cx + w / 2 - w * 0.12, cy + h / 2), P(cx - w / 2, cy + h / 2)];
      ops.push(poly(pts, PAPER, INK, LINE));
      for (let i = 1; i <= 3; i++) {
        const t = i / 4.2;
        ops.push({ t: 'line', x1: cx - w / 2 + w * 0.12 * (1 - t) + w * 0.12, y1: cy - h / 2 + h * t, x2: cx + w / 2 - w * 0.12 * t - w * 0.1, y2: cy - h / 2 + h * t, stroke: '#94A3B8', strokeWidth: 0.3 });
      }
      return ops;
    }
    case 'paper-ball': {
      const r = s * 0.4;
      const pts: Pt[] = [];
      const jag = [1, 0.84, 1.04, 0.9, 1.06, 0.86, 1.02, 0.92, 1.05, 0.88, 1, 0.9];
      jag.forEach((k, i) => {
        const a = (i / jag.length) * Math.PI * 2;
        pts.push(P(cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k));
      });
      ops.push(poly(pts, PAPER, INK, LINE));
      ops.push(polyline([P(cx - r * 0.6, cy - r * 0.2), P(cx - r * 0.1, cy + r * 0.1), P(cx + r * 0.3, cy - r * 0.4)], '#94A3B8', 0.35));
      ops.push(polyline([P(cx - r * 0.3, cy + r * 0.6), P(cx + r * 0.1, cy + r * 0.2), P(cx + r * 0.6, cy + r * 0.35)], '#94A3B8', 0.35));
      return ops;
    }
    case 'clay': {
      const r = s * 0.3;
      ops.push(ellipse(cx, cy + r * 0.08, r * 1.12, r * 0.92, '#F9A8D4'));
      ops.push(ellipse(cx - r * 0.25, cy - r * 0.15, r * 0.3, r * 0.2, '#F472B6', '#DB2777', 0.3));
      return ops;
    }
  }
}

function rotatedEllipse(cx: number, cy: number, rx: number, ry: number, a: number): Subpath {
  const e = ellipseSub(0, 0, rx, ry);
  const rot = (p: Pt) => P(cx + p.x * Math.cos(a) - p.y * Math.sin(a), cy + p.x * Math.sin(a) + p.y * Math.cos(a));
  return { start: rot(e.start), segs: e.segs.map((s) => (s.kind === 'C' ? { kind: 'C' as const, c1: rot(s.c1), c2: rot(s.c2), p: rot(s.p) } : { kind: 'L' as const, p: rot(s.p) })) };
}

/** A picture of the sheets: an emoji („🧲”) or a drawing („#nail”). */
export function picOps(ref: string, cx: number, cy: number, size: number): DrawOp[] {
  if (ref.startsWith('#')) return objOps(ref.slice(1) as ObjId, cx, cy, size);
  return iconOps(ref, cx, cy, size);
}

// ───────────────────────── magnets ─────────────────────────

export type Pole = 'N' | 'S';
const POLE_FILL: Record<Pole, string> = { N: '#FCA5A5', S: '#93C5FD' };

/** A bar magnet from (x, y), w × h; a pole left empty ('') is a box for the child to write in. */
export function magnetOps(x: number, y: number, w: number, h: number, poles: [Pole | '', Pole | '']): DrawOp[] {
  const ops: DrawOp[] = [];
  poles.forEach((p, i) => {
    const hx = x + (i * w) / 2;
    ops.push({ t: 'rect', x: hx, y, w: w / 2, h, fill: p ? POLE_FILL[p] : PAPER, stroke: INK, strokeWidth: LINE, ...(p ? {} : { dash: [1.2, 0.9] }) });
    if (p) ops.push({ t: 'text', x: hx + w / 4, y: y + h / 2 + h * 0.22, text: p, size: Math.min(6, h * 0.62), fill: INK, weight: 'bold', align: 'center' });
  });
  ops.push({ t: 'rect', x, y, w, h, stroke: INK, strokeWidth: 0.6 });
  return ops;
}

// ───────────────────────── circuits ─────────────────────────

/** closed, a wire not touching (gap), both wires on the same end, a switch open or closed, the gap with „?” (conductors). */
export type CircuitKind = 'closed' | 'gap' | 'same-end' | 'switch-open' | 'switch-closed' | 'test';
export const LIGHTS: Record<CircuitKind, boolean | null> = { closed: true, gap: false, 'same-end': false, 'switch-open': false, 'switch-closed': true, test: null };

export interface Circuit {
  kind: CircuitKind;
  /** The + end of the battery on the left (else on the right). */
  mirror: boolean;
  /** The broken wire (gap, switch, test) is the right one (else the left one). */
  side: boolean;
}

export interface CircuitAnchors { battery: Pt; bulb: Pt; wire: Pt; switch?: Pt }

const RED_WIRE = '#DC2626';
const BLUE_WIRE = '#2563EB';

/** A simple circuit in the box (x, y, w, h); the bulb is off, always. Returns the ops and where its parts are. */
export function circuitOps(c: Circuit, x: number, y: number, w: number, h: number): { ops: DrawOp[]; at: CircuitAnchors } {
  const ops: DrawOp[] = [];
  const cx = x + w / 2;
  const u = Math.min(w / 1.5, h);
  // the battery lying at the bottom
  const bw = u * 0.62, bh = u * 0.2;
  const by = y + h - bh / 2 - h * 0.08;
  const bl = cx - bw / 2, br = cx + bw / 2;
  // the bulb at the top, in its holder
  const r = u * 0.15;
  const gy = y + r + h * 0.04;
  const baseTop = gy + r * 0.82;
  const holderY = baseTop + r * 0.62;
  const cl = P(cx - r * 1.05, holderY + r * 0.2);
  const cr = P(cx + r * 1.05, holderY + r * 0.2);
  const xl = x + w * 0.1;
  const xr = x + w * 0.9;
  const wire = LINE * 2.2;
  const plusRight = !c.mirror;
  // the wires (under the battery and the bulb)
  const leftColour = plusRight ? BLUE_WIRE : RED_WIRE;
  const rightColour = plusRight ? RED_WIRE : BLUE_WIRE;
  const brokenLeft = !c.side;
  const mid = (holderY + by) / 2;
  const leftPath = [P(bl, by), P(xl, by), P(xl, cl.y), cl];
  const rightPath = [P(br, by), P(xr, by), P(xr, cr.y), cr];
  let switchAt: Pt | undefined;
  const broken = (path: Pt[], xx: number, colour: string, gapH: number): void => {
    // the vertical part, broken around `mid`
    ops.push(polyline([path[0], path[1], P(xx, mid + gapH / 2)], colour, wire));
    ops.push(polyline([P(xx, mid - gapH / 2), path[2], path[3]], colour, wire));
  };
  if (c.kind === 'same-end') {
    // both wires end on the same end of the battery: the right one runs back under it
    const endX = plusRight ? bl : br;
    ops.push(polyline(plusRight ? leftPath : rightPath, plusRight ? leftColour : rightColour, wire));
    const farX = plusRight ? xr : xl;
    const farC = plusRight ? cr : cl;
    const lowY = by + bh * 0.95;
    const side = plusRight ? -1 : 1;
    ops.push(polyline([farC, P(farX, farC.y), P(farX, lowY), P(endX + side * 4, lowY), P(endX + side * 4, by + bh * 0.22), P(endX, by + bh * 0.22)], plusRight ? rightColour : leftColour, wire));
  } else {
    const gapH = c.kind === 'gap' ? 5 : c.kind === 'test' ? 11 : 8;
    const kinds = c.kind === 'closed' ? [] : [c.kind];
    if (kinds.length) {
      if (brokenLeft) {
        broken(leftPath, xl, leftColour, gapH);
        ops.push(polyline(rightPath, rightColour, wire));
      } else {
        ops.push(polyline(leftPath, leftColour, wire));
        broken(rightPath, xr, rightColour, gapH);
      }
      const xx = brokenLeft ? xl : xr;
      const top = P(xx, mid - gapH / 2);
      const bot = P(xx, mid + gapH / 2);
      const out = brokenLeft ? -1 : 1;
      if (c.kind === 'gap') {
        ops.push({ t: 'circle', cx: top.x, cy: top.y, r: 0.9, fill: brokenLeft ? leftColour : rightColour });
        ops.push({ t: 'circle', cx: bot.x, cy: bot.y, r: 0.9, fill: brokenLeft ? leftColour : rightColour });
      } else if (c.kind === 'test') {
        ops.push({ t: 'circle', cx: top.x, cy: top.y, r: 1, fill: INK });
        ops.push({ t: 'circle', cx: bot.x, cy: bot.y, r: 1, fill: INK });
        ops.push({ t: 'circle', cx: xx, cy: mid, r: 3.4, fill: PAPER, stroke: INK, strokeWidth: 0.35 });
        ops.push({ t: 'text', x: xx, y: mid + 1.6, text: '?', size: 4.6, fill: INK, weight: 'bold', align: 'center' });
      } else {
        // a switch: two studs, the lever from the lower one, down on the upper one or lifted away, with its knob
        const tip = c.kind === 'switch-closed' ? P(top.x + out * 0.6, top.y - 0.6) : P(xx + out * gapH * 0.75, bot.y - gapH * 0.7);
        ops.push(polyline([bot, tip], '#111827', 1.3));
        ops.push({ t: 'circle', cx: top.x, cy: top.y, r: 1.15, fill: PAPER, stroke: INK, strokeWidth: 0.6 });
        ops.push({ t: 'circle', cx: bot.x, cy: bot.y, r: 1.15, fill: INK });
        ops.push({ t: 'circle', cx: tip.x, cy: tip.y, r: 0.9, fill: '#F59E0B', stroke: INK, strokeWidth: 0.3 });
        switchAt = P(xx, mid);
      }
    } else {
      ops.push(polyline(leftPath, leftColour, wire));
      ops.push(polyline(rightPath, rightColour, wire));
    }
  }
  // the battery: the body, the band of the + end, the knob, the signs
  const band = bw * 0.28;
  ops.push({ t: 'rect', x: bl, y: by - bh / 2, w: bw, h: bh, rx: 1, fill: '#475569', stroke: INK, strokeWidth: LINE });
  ops.push({ t: 'rect', x: plusRight ? br - band : bl, y: by - bh / 2, w: band, h: bh, fill: '#F59E0B', stroke: INK, strokeWidth: LINE });
  ops.push({ t: 'rect', x: plusRight ? br : bl - 1.4, y: by - bh * 0.2, w: 1.4, h: bh * 0.4, fill: '#94A3B8', stroke: INK, strokeWidth: 0.3 });
  const sign = Math.min(4.2, bh * 0.75);
  ops.push({ t: 'text', x: plusRight ? br - band / 2 : bl + band / 2, y: by + sign * 0.36, text: '+', size: sign, fill: INK, weight: 'bold', align: 'center' });
  ops.push({ t: 'text', x: plusRight ? bl + bw * 0.14 : br - bw * 0.14, y: by + sign * 0.36, text: '−', size: sign, fill: PAPER, weight: 'bold', align: 'center' });
  // the bulb: the holder, the base, the glass and the filament (off)
  ops.push({ t: 'rect', x: cx - r * 1.3, y: holderY, w: r * 2.6, h: r * 0.55, rx: 0.6, fill: '#A8A29E', stroke: INK, strokeWidth: LINE });
  ops.push({ t: 'circle', cx: cl.x, cy: cl.y, r: 0.8, fill: INK });
  ops.push({ t: 'circle', cx: cr.x, cy: cr.y, r: 0.8, fill: INK });
  ops.push({ t: 'rect', x: cx - r * 0.5, y: baseTop, w: r, h: r * 0.62, fill: '#CBD5E1', stroke: INK, strokeWidth: LINE });
  for (const k of [0.22, 0.42]) ops.push({ t: 'line', x1: cx - r * 0.5, y1: baseTop + r * k, x2: cx + r * 0.5, y2: baseTop + r * k + r * 0.08, stroke: INK, strokeWidth: 0.25 });
  ops.push(ellipse(cx, gy, r, r, '#F8FAFC'));
  ops.push(polyline([P(cx - r * 0.3, baseTop), P(cx - r * 0.3, gy), P(cx - r * 0.15, gy - r * 0.25), P(cx, gy), P(cx + r * 0.15, gy - r * 0.25), P(cx + r * 0.3, gy), P(cx + r * 0.3, baseTop)], '#57534E', 0.3));
  return { ops, at: { battery: P(cx, by), bulb: P(cx, gy), wire: P(brokenLeft ? xr : xl, (cl.y + by) / 2 - (c.kind === 'closed' ? 0 : 6)), ...(switchAt ? { switch: switchAt } : {}) } };
}

// ───────────────────────── relief ─────────────────────────

const SKY = '#E0F2FE';
const GRASS = '#BBE3A3';
/** The colours of a physical map: the plain green, the hills yellow to orange, the mountains brown, the waters blue. */
const FIELD = '#9ED27F';
const WATER = '#93C5FD';
const ROCK = '#B08968';
const HILL = '#F2C14E';
const SAND = '#FDE68A';

function tree(ops: DrawOp[], x: number, base: number, h: number, paint: Paint): void {
  ops.push({ t: 'rect', x: x - h * 0.06, y: base - h * 0.32, w: h * 0.12, h: h * 0.32, fill: paint.fill('#8B5A2B'), stroke: INK, strokeWidth: 0.25 });
  ops.push(poly([P(x, base - h), P(x + h * 0.3, base - h * 0.28), P(x - h * 0.3, base - h * 0.28)], paint.fill('#2F855A'), INK, 0.3));
}
function peak(ops: DrawOp[], x: number, base: number, w: number, h: number, paint: Paint): void {
  ops.push(poly([P(x - w / 2, base), P(x, base - h), P(x + w / 2, base)], paint.fill(ROCK)));
  const k = 0.3;
  ops.push(poly([P(x - (w / 2) * k, base - h * (1 - k)), P(x, base - h), P(x + (w / 2) * k, base - h * (1 - k)), P(x + (w / 2) * k * 0.35, base - h * (1 - k) + h * 0.06), P(x - (w / 2) * k * 0.2, base - h * (1 - k) + h * 0.03)], PAPER, INK, 0.3));
}
function hump(x0: number, x1: number, base: number, top: number): Subpath {
  const w = x1 - x0;
  return { start: P(x0, base), segs: [{ kind: 'C', c1: P(x0 + w * 0.18, top), c2: P(x1 - w * 0.18, top), p: P(x1, base) }, { kind: 'L', p: P(x0, base) }] };
}
/** A hill cut at the sides of its box (lo…hi): the curve sampled, the points outside moved onto the side. */
function clippedHump(x0: number, x1: number, base: number, top: number, lo: number, hi: number): Pt[] {
  const w = x1 - x0;
  const pts: Pt[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const mt = 1 - t;
    const x = mt * mt * mt * x0 + 3 * mt * mt * t * (x0 + w * 0.18) + 3 * mt * t * t * (x1 - w * 0.18) + t * t * t * x1;
    const y = mt * mt * mt * base + 3 * mt * mt * t * top + 3 * mt * t * t * top + t * t * t * base;
    if (x < lo || x > hi) continue;
    pts.push(P(x, y));
  }
  if (pts[0].x > lo + 0.01 && x0 < lo) pts.unshift(P(lo, pts[0].y));
  if (pts[pts.length - 1].x < hi - 0.01 && x1 > hi) pts.push(P(hi, pts[pts.length - 1].y));
  return [P(pts[0].x, base), ...pts, P(pts[pts.length - 1].x, base)];
}

/** One form of relief in a framed box: the mountain with snow, the round hills, the flat field, the river, the lake, the sea. */
export function reliefOps(form: ReliefForm, x: number, y: number, w: number, h: number, style: number): DrawOp[] {
  const ops: DrawOp[] = [];
  const paint = COLOUR;
  ops.push({ t: 'rect', x, y, w, h, fill: SKY });
  const ground = y + h * 0.72;
  switch (form) {
    case 'munte': {
      ops.push({ t: 'rect', x, y: ground, w, h: y + h - ground, fill: GRASS });
      const n = style % 2 ? 2 : 3;
      if (n === 3) {
        peak(ops, x + w * 0.28, ground, w * 0.5, h * 0.55, paint);
        peak(ops, x + w * 0.74, ground, w * 0.5, h * 0.5, paint);
        peak(ops, x + w * 0.5, ground, w * 0.56, h * 0.66, paint);
      } else {
        peak(ops, x + w * 0.36, ground, w * 0.62, h * 0.66, paint);
        peak(ops, x + w * 0.72, ground, w * 0.5, h * 0.48, paint);
      }
      for (const k of [0.1, 0.9]) tree(ops, x + w * k, ground + h * 0.12, h * 0.2, paint);
      break;
    }
    case 'deal': {
      ops.push({ t: 'rect', x, y: ground, w, h: y + h - ground, fill: GRASS });
      const back = style % 2 ? [0.0, 0.62] : [0.3, 1];
      ops.push(poly(clippedHump(x + w * back[0] - w * 0.1, x + w * back[1] + w * 0.1, ground, y + h * 0.3, x, x + w), '#F6D98A'));
      ops.push(poly(clippedHump(x + w * (style % 2 ? 0.38 : -0.05), x + w * (style % 2 ? 1.05 : 0.62), ground, y + h * 0.4, x, x + w), HILL));
      // rows of a vineyard on the front hill
      const vx = x + w * (style % 2 ? 0.62 : 0.2);
      for (let i = 0; i < 4; i++) ops.push({ t: 'line', x1: vx + i * w * 0.05, y1: ground - h * 0.03, x2: vx + i * w * 0.05, y2: ground - h * 0.16, stroke: '#3F6212', strokeWidth: 0.5 });
      tree(ops, x + w * (style % 2 ? 0.2 : 0.8), ground - h * 0.02, h * 0.18, paint);
      break;
    }
    case 'câmpie': {
      const g = y + h * 0.42;
      ops.push({ t: 'rect', x, y: g, w, h: y + h - g, fill: FIELD });
      ops.push({ t: 'line', x1: x, y1: g, x2: x + w, y2: g, stroke: INK, strokeWidth: LINE });
      // the furrows of the field running to the flat horizon
      for (let i = 0; i <= 6; i++) {
        // the furrows fan out from the horizon, cut at the sides of the box
        const x1 = x + w * 0.5 + (i - 3) * w * 0.05;
        let x2 = x + w * 0.5 + (i - 3) * w * 0.3;
        let y2 = y + h;
        const edge = x2 < x ? x : x2 > x + w ? x + w : null;
        if (edge !== null) {
          y2 = g + ((edge - x1) / (x2 - x1)) * (y + h - g);
          x2 = edge;
        }
        ops.push({ t: 'line', x1, y1: g, x2, y2, stroke: '#5E9C3F', strokeWidth: 0.35 });
      }
      for (let i = 0; i < 3; i++) {
        const sx = x + w * (0.15 + i * 0.35) + (style % 3) * 1.2;
        ops.push({ t: 'line', x1: sx, y1: y + h * 0.95, x2: sx, y2: y + h * 0.7, stroke: '#A16207', strokeWidth: 0.5 });
        ops.push(ellipse(sx, y + h * 0.68, 0.9, 2.2, '#EAB308', INK, 0.25));
      }
      ops.push({ t: 'circle', cx: x + w * (style % 2 ? 0.82 : 0.18), cy: y + h * 0.18, r: h * 0.09, fill: '#FDE047', stroke: INK, strokeWidth: 0.3 });
      break;
    }
    case 'râu': {
      ops.push({ t: 'rect', x, y: y + h * 0.3, w, h: h * 0.7, fill: GRASS });
      ops.push({ t: 'line', x1: x, y1: y + h * 0.3, x2: x + w, y2: y + h * 0.3, stroke: INK, strokeWidth: 0.3 });
      const flip = style % 2 ? -1 : 1;
      const cxr = x + w / 2;
      const mid = (t: number) => P(cxr + flip * Math.sin(t * Math.PI * 1.6) * w * 0.18, y + h * 0.3 + t * h * 0.7);
      const pts = Array.from({ length: 9 }, (_, i) => i / 8);
      const width = (t: number) => w * (0.04 + t * 0.1);
      const left = pts.map((t) => P(mid(t).x - width(t), mid(t).y));
      const right = pts.map((t) => P(mid(t).x + width(t), mid(t).y)).reverse();
      const l = smoothSub(left);
      const rr = smoothSub(right);
      ops.push({ t: 'path', subpaths: [{ start: l.start, segs: [...l.segs, { kind: 'L', p: rr.start }, ...rr.segs, { kind: 'L', p: l.start }] }], fill: WATER, stroke: INK, strokeWidth: LINE, closed: true });
      for (const k of [0.15, 0.85]) tree(ops, x + w * k, y + h * (0.55 + (k > 0.5 ? 0.2 : 0)), h * 0.2, paint);
      break;
    }
    case 'lac': {
      ops.push({ t: 'rect', x, y: y + h * 0.3, w, h: h * 0.7, fill: GRASS });
      ops.push({ t: 'line', x1: x, y1: y + h * 0.3, x2: x + w, y2: y + h * 0.3, stroke: INK, strokeWidth: 0.3 });
      const lx = x + w * (0.5 + (style % 2 ? 0.05 : -0.05));
      ops.push(ellipse(lx, y + h * 0.64, w * 0.32, h * 0.2, WATER));
      for (let i = 0; i < 4; i++) {
        const rx = lx + w * 0.26 + i * 1.3;
        ops.push({ t: 'line', x1: rx, y1: y + h * 0.78, x2: rx + 0.4, y2: y + h * 0.62, stroke: '#3F6212', strokeWidth: 0.45 });
      }
      tree(ops, x + w * 0.12, y + h * 0.5, h * 0.2, paint);
      tree(ops, x + w * 0.85, y + h * 0.46, h * 0.18, paint);
      break;
    }
    case 'mare': {
      const hz = y + h * 0.38;
      ops.push({ t: 'rect', x, y: hz, w, h: h * 0.42, fill: WATER });
      ops.push({ t: 'line', x1: x, y1: hz, x2: x + w, y2: hz, stroke: INK, strokeWidth: LINE });
      for (let r = 0; r < 3; r++)
        for (let i = 0; i < 4; i++) {
          const wx = x + w * (0.1 + i * 0.24) + (r % 2) * w * 0.1;
          const wy = hz + h * (0.09 + r * 0.1);
          ops.push({ t: 'path', subpaths: [{ start: P(wx, wy), segs: [{ kind: 'C', c1: P(wx + 1.2, wy - 1.4), c2: P(wx + 2.6, wy - 1.4), p: P(wx + 3.8, wy) }] }], stroke: '#1D4ED8', strokeWidth: 0.35 });
        }
      ops.push({ t: 'rect', x, y: y + h * 0.8, w, h: h * 0.2, fill: SAND });
      ops.push({ t: 'line', x1: x, y1: y + h * 0.8, x2: x + w, y2: y + h * 0.8, stroke: INK, strokeWidth: 0.3 });
      // a sailing boat far out
      const bx = x + w * (style % 2 ? 0.3 : 0.7);
      ops.push(poly([P(bx - 3, hz + h * 0.05), P(bx + 3, hz + h * 0.05), P(bx + 2, hz + h * 0.09), P(bx - 2, hz + h * 0.09)], '#B45309', INK, 0.25));
      ops.push(poly([P(bx, hz - h * 0.12), P(bx, hz + h * 0.04), P(bx + 3, hz + h * 0.04)], PAPER, INK, 0.25));
      break;
    }
  }
  ops.push({ t: 'rect', x, y, w, h, stroke: INK, strokeWidth: 0.5 });
  return ops;
}

export interface Landscape {
  /** The mountains on the right (else on the left), the sea at the other side. */
  mirror: boolean;
  /** Three peaks or four. */
  peaks: 3 | 4;
  /** The lake nearer the hills (else nearer the mountains). */
  lakeNear: boolean;
}

/**
 * The landscape of relief: mountains with snow at one side, hills in front of them, the plain with its field, the river
 * from the mountains across the plain into the sea at the other side, a lake on the plain. Coloured, or in outline to
 * colour in. Returns where each form is (for the numbers to write next to).
 */
export function landscapeOps(l: Landscape, x: number, y: number, w: number, h: number, outline: boolean): { ops: DrawOp[]; at: Record<ReliefForm, Pt> } {
  const paint = outline ? OUTLINE : COLOUR;
  const ops: DrawOp[] = [];
  const X = (k: number) => (l.mirror ? x + w * (1 - k) : x + w * k);
  const Y = (k: number) => y + h * k;
  const hz = Y(0.5);
  ops.push({ t: 'rect', x, y, w, h, fill: paint.fill(SKY) });
  // the ground from the horizon down: the plain
  ops.push({ t: 'rect', x, y: hz, w, h: y + h - hz, fill: paint.fill(GRASS) });
  ops.push({ t: 'line', x1: x, y1: hz, x2: x + w, y2: hz, stroke: INK, strokeWidth: 0.35 });
  // the mountains
  const peaks = l.peaks === 3 ? [[0.13, 0.24, 0.3], [0.32, 0.3, 0.42], [0.22, 0.28, 0.38]] : [[0.11, 0.2, 0.26], [0.37, 0.22, 0.3], [0.25, 0.26, 0.42], [0.16, 0.22, 0.34]];
  for (const [k, pw, ph] of peaks) peak(ops, X(k), hz + h * 0.02, w * pw, h * ph + h * 0.04, paint);
  // the hills in front of the mountains, lower and round
  for (const [a, b, top] of [[0.34, 0.66, 0.3], [0.52, 0.86, 0.34]]) {
    const x0 = Math.min(X(a), X(b));
    const x1 = Math.max(X(a), X(b));
    ops.push({ t: 'path', subpaths: [hump(x0, x1, hz + h * 0.04, Y(top))], fill: paint.fill(HILL), stroke: INK, strokeWidth: LINE, closed: true });
  }
  // the sea at the far side, from the horizon to the bottom, with its beach
  const seaEdge = 0.8;
  const sea = [P(X(seaEdge + 0.02), hz), P(X(1), hz), P(X(1), y + h), P(X(seaEdge - 0.08), y + h)];
  const beach = [P(X(seaEdge - 0.02), hz), P(X(seaEdge + 0.02), hz), P(X(seaEdge - 0.08), y + h), P(X(seaEdge - 0.14), y + h)];
  // the beach (not to colour: no colour of the map is for it, so the outline leaves it out)
  if (!outline) ops.push(poly(beach, paint.fill(SAND), INK, 0.35));
  ops.push(poly(sea, paint.fill(WATER), INK, LINE));
  if (!outline)
    for (let r = 0; r < 3; r++) {
      const wx = X(0.88 + (r % 2) * 0.05) - 2;
      const wy = Y(0.6 + r * 0.12);
      ops.push({ t: 'path', subpaths: [{ start: P(wx, wy), segs: [{ kind: 'C', c1: P(wx + 1.2, wy - 1.3), c2: P(wx + 2.6, wy - 1.3), p: P(wx + 3.8, wy) }] }], stroke: '#1D4ED8', strokeWidth: 0.35 });
    }
  // the field on the plain
  const fx0 = X(0.4), fx1 = X(0.66);
  const field = [P(fx0, Y(0.84)), P(fx1, Y(0.84)), P(fx1 + (l.mirror ? 3 : -3), Y(0.97)), P(fx0 + (l.mirror ? -3 : 3), Y(0.97))];
  ops.push(poly(field, paint.fill(FIELD), INK, 0.35));
  for (let i = 1; i < 5; i++) {
    const t = i / 5;
    ops.push({ t: 'line', x1: fx0 + (fx1 - fx0) * t, y1: Y(0.84), x2: fx0 + (fx1 - fx0) * t + (l.mirror ? -1 : 1) * (t - 0.5) * 4, y2: Y(0.97), stroke: '#5E9C3F', strokeWidth: 0.3 });
  }
  // the river: from the foot of the mountains, winding over the plain, into the sea
  const mid = [P(X(0.22), hz + h * 0.03), P(X(0.3), Y(0.62)), P(X(0.5), Y(0.68)), P(X(0.68), Y(0.74)), P(X(seaEdge - 0.05), Y(0.78))];
  const width = (i: number) => 0.8 + i * 0.7;
  const left = mid.map((p, i) => P(p.x, p.y - width(i)));
  const right = mid.map((p, i) => P(p.x, p.y + width(i))).reverse();
  const ls = smoothSub(left);
  const rs = smoothSub(right);
  ops.push({ t: 'path', subpaths: [{ start: ls.start, segs: [...ls.segs, { kind: 'L', p: rs.start }, ...rs.segs, { kind: 'L', p: ls.start }] }], fill: paint.fill(WATER), stroke: INK, strokeWidth: 0.4, closed: true });
  // the lake
  const lake = l.lakeNear ? P(X(0.25), Y(0.86)) : P(X(0.13), Y(0.82));
  ops.push(ellipse(lake.x, lake.y, w * 0.08, h * 0.06, paint.fill(WATER)));
  // a few trees on the plain, away from the numbers
  for (const [k, kk] of [[0.06, 0.6], [0.72, 0.6]] as const) tree(ops, X(k), Y(kk), h * 0.08, paint);
  ops.push({ t: 'rect', x, y, w, h, stroke: INK, strokeWidth: 0.5 });
  const topPeak = peaks.reduce((a, b) => (b[2] > a[2] ? b : a));
  return {
    ops,
    at: {
      munte: P(X(topPeak[0]), hz - h * topPeak[2] * 0.45),
      deal: P(X(0.7), Y(0.43)),
      câmpie: P(X(0.53), Y(0.905)),
      râu: P(X(0.5), Y(0.68)),
      lac: lake,
      mare: P(X(0.92), Y(0.72)),
    },
  };
}

// ───────────────────────── the skeleton ─────────────────────────

const BONE_FILL = '#FBF6EA';

/** A long bone from a to b: a rounded bar with knobs at the ends. */
function longBone(ops: DrawOp[], a: Pt, b: Pt, thick: number): void {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  const nx = (-dy / len) * thick / 2, ny = (dx / len) * thick / 2;
  ops.push(poly([P(a.x + nx, a.y + ny), P(b.x + nx, b.y + ny), P(b.x - nx, b.y - ny), P(a.x - nx, a.y - ny)], BONE_FILL, INK, 0.35));
  for (const p of [a, b]) {
    ops.push({ t: 'circle', cx: p.x + nx * 0.7, cy: p.y + ny * 0.7, r: thick * 0.55, fill: BONE_FILL, stroke: INK, strokeWidth: 0.35 });
    ops.push({ t: 'circle', cx: p.x - nx * 0.7, cy: p.y - ny * 0.7, r: thick * 0.55, fill: BONE_FILL, stroke: INK, strokeWidth: 0.35 });
  }
  ops.push(poly([P(a.x + nx * 0.9, a.y + ny * 0.9), P(b.x + nx * 0.9, b.y + ny * 0.9), P(b.x - nx * 0.9, b.y - ny * 0.9), P(a.x - nx * 0.9, a.y - ny * 0.9)], BONE_FILL, undefined));
}

/**
 * A skeleton seen from the front, `h` mm tall, its top centred on (cx, top): the skull, the spine, the ribs, the pelvis, the
 * bones of the arms and the legs. Returns where each part is, for the numbers.
 */
export function skeletonOps(cx: number, top: number, h: number): { ops: DrawOp[]; at: Record<Bone, Pt> } {
  const ops: DrawOp[] = [];
  const u = h / 100;
  // the arms first (behind the ribs), then the legs, the spine, the ribs, the pelvis, the skull
  const sh = top + 25 * u;
  for (const s of [-1, 1]) {
    const shoulder = P(cx + s * 13 * u, sh);
    const elbow = P(cx + s * 17 * u, sh + 20 * u);
    const wrist = P(cx + s * 19 * u, sh + 38 * u);
    longBone(ops, shoulder, elbow, 3.2 * u);
    longBone(ops, P(elbow.x - s * 0.8 * u, elbow.y), P(wrist.x - s * 1.2 * u, wrist.y), 1.7 * u);
    longBone(ops, P(elbow.x + s * 0.9 * u, elbow.y), P(wrist.x + s * 0.9 * u, wrist.y), 1.7 * u);
    // the hand: the palm and four fingers
    ops.push(ellipse(wrist.x, wrist.y + 3.2 * u, 2.6 * u, 3 * u, BONE_FILL, INK, 0.3));
    for (let f = 0; f < 4; f++) {
      const fx = wrist.x - 2 * u + f * 1.35 * u;
      ops.push({ t: 'line', x1: fx, y1: wrist.y + 5.6 * u, x2: fx + s * 0.3 * u, y2: wrist.y + 9.4 * u, stroke: INK, strokeWidth: 0.9 * u });
    }
    // the collarbone
    longBone(ops, P(cx + s * 3 * u, sh - 2 * u), shoulder, 1.6 * u);
  }
  const hip = top + 62 * u;
  for (const s of [-1, 1]) {
    const h1 = P(cx + s * 6.5 * u, hip + 3 * u);
    const knee = P(cx + s * 7.5 * u, hip + 21 * u);
    const ankle = P(cx + s * 7.5 * u, top + 96 * u);
    longBone(ops, h1, knee, 3.6 * u);
    longBone(ops, P(knee.x - s * 0.8 * u, knee.y + 1.5 * u), P(ankle.x - s * 0.8 * u, ankle.y), 2.4 * u);
    longBone(ops, P(knee.x + s * 1.6 * u, knee.y + 1.5 * u), P(ankle.x + s * 1.6 * u, ankle.y), 1.3 * u);
    ops.push({ t: 'circle', cx: knee.x, cy: knee.y, r: 1.6 * u, fill: BONE_FILL, stroke: INK, strokeWidth: 0.3 });
    // the foot
    ops.push(ellipse(ankle.x + s * 3 * u, ankle.y + 2 * u, 4.2 * u, 1.8 * u, BONE_FILL, INK, 0.3));
  }
  // the spine: small vertebrae from the neck to the pelvis
  for (let yv = top + 17 * u; yv < hip + 2 * u; yv += 2.6 * u) ops.push({ t: 'rect', x: cx - 1.7 * u, y: yv, w: 3.4 * u, h: 2 * u, rx: 0.6 * u, fill: BONE_FILL, stroke: INK, strokeWidth: 0.3 });
  // the ribs: five pairs of arcs and the breastbone
  for (let i = 0; i < 5; i++) {
    const ry = sh + 1.5 * u + i * 4.2 * u;
    const rw = (10 + Math.min(i, 3) * 0.8 - Math.max(0, i - 3) * 1.4) * u;
    for (const s of [-1, 1]) {
      ops.push({ t: 'path', subpaths: [{ start: P(cx + s * 1.8 * u, ry), segs: [{ kind: 'C', c1: P(cx + s * rw * 1.1, ry - 2.6 * u), c2: P(cx + s * rw * 1.2, ry + 2.8 * u), p: P(cx + s * rw * 0.5, ry + 4.6 * u) }] }], stroke: INK, strokeWidth: 1.4 * u + 0.3, cap: 'round' });
      ops.push({ t: 'path', subpaths: [{ start: P(cx + s * 1.8 * u, ry), segs: [{ kind: 'C', c1: P(cx + s * rw * 1.1, ry - 2.6 * u), c2: P(cx + s * rw * 1.2, ry + 2.8 * u), p: P(cx + s * rw * 0.5, ry + 4.6 * u) }] }], stroke: BONE_FILL, strokeWidth: 1.4 * u - 0.3, cap: 'round' });
    }
  }
  ops.push({ t: 'rect', x: cx - 1.2 * u, y: sh, w: 2.4 * u, h: 16 * u, rx: 1 * u, fill: BONE_FILL, stroke: INK, strokeWidth: 0.3 });
  // the pelvis: a wide bowl
  ops.push(poly([P(cx - 11 * u, hip - 4 * u), P(cx - 3 * u, hip - 1 * u), P(cx + 3 * u, hip - 1 * u), P(cx + 11 * u, hip - 4 * u), P(cx + 9 * u, hip + 4 * u), P(cx + 3 * u, hip + 7 * u), P(cx - 3 * u, hip + 7 * u), P(cx - 9 * u, hip + 4 * u)], BONE_FILL, INK, 0.4));
  ops.push(ellipse(cx - 4.6 * u, hip + 3 * u, 1.8 * u, 1.6 * u, PAPER, INK, 0.3));
  ops.push(ellipse(cx + 4.6 * u, hip + 3 * u, 1.8 * u, 1.6 * u, PAPER, INK, 0.3));
  // the skull: the round head, the eyes, the nose, the jaw with teeth
  ops.push(ellipse(cx, top + 8 * u, 7 * u, 8 * u, BONE_FILL, INK, 0.45));
  ops.push({ t: 'rect', x: cx - 4.4 * u, y: top + 12 * u, w: 8.8 * u, h: 4.4 * u, rx: 1.6 * u, fill: BONE_FILL, stroke: INK, strokeWidth: 0.4 });
  for (const s of [-1, 1]) ops.push(ellipse(cx + s * 2.7 * u, top + 8 * u, 1.9 * u, 2.1 * u, '#57534E', INK, 0.3));
  ops.push(poly([P(cx, top + 10 * u), P(cx - 0.9 * u, top + 12.2 * u), P(cx + 0.9 * u, top + 12.2 * u)], '#57534E', INK, 0.25));
  for (let t = -2; t <= 2; t++) ops.push({ t: 'line', x1: cx + t * 1.4 * u, y1: top + 13.4 * u, x2: cx + t * 1.4 * u, y2: top + 15.4 * u, stroke: INK, strokeWidth: 0.25 });
  return {
    ops,
    at: {
      craniu: P(cx + 6 * u, top + 5 * u),
      coloana: P(cx, top + 50.5 * u),
      coaste: P(cx + 9 * u, sh + 8 * u),
      bazin: P(cx + 9 * u, hip - 1 * u),
      brat: P(cx - 15.5 * u, sh + 12 * u),
      picior: P(cx - 7.8 * u, hip + 30 * u),
    },
  };
}
