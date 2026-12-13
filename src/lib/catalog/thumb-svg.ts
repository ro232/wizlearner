/**
 * Page 1 of a sheet as a small SVG for the cards of „Fișe gata făcute” (/cauta, /fise-de-sezon):
 * the same drawing as the PDF (the page's own ops), written as compactly as a card needs.
 *  - coordinates in half millimetres, whole numbers (a card is ~250 px wide: half a millimetre is
 *    about half a pixel), paths with relative commands;
 *  - what repeats on every element (font, round caps and joins, no fill) said once, on <svg>;
 *  - neighbouring lines and paths drawn the same way merged into one <path>;
 *  - a picture drawn several times at the same size written once (<defs>, <use>).
 * A typical sheet goes from ~28 kB (pageToSvg) to ~9 kB (2 kB compressed). Server side only (build time).
 */
import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import { flattenOps, type FlatOp } from '@/lib/glyphs/geometry';

/** Units per millimetre. */
const K = 2;
const int = (mm: number) => Math.round(mm * K);
/** Widths, radii, font sizes: one decimal, so thin rules and small dots keep their size. */
const dec = (mm: number) => {
  const v = Math.round(mm * K * 10) / 10;
  return v.toString().replace(/^0\./, '.').replace(/^-0\./, '-.');
};

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Numbers joined the short way: „3-2 5” (a minus sign separates by itself). */
function nums(list: number[]): string {
  let out = '';
  list.forEach((n, i) => {
    out += i === 0 || n < 0 ? `${n}` : ` ${n}`;
  });
  return out;
}

/** How far (x, y) is from the segment from 0 0 to (bx, by). */
function offChord(x: number, y: number, bx: number, by: number): number {
  const len = bx * bx + by * by;
  const t = len ? Math.max(0, Math.min(1, (x * bx + y * by) / len)) : 0;
  return Math.hypot(x - t * bx, y - t * by);
}

/**
 * A path builder in whole units: absolute move, then relative lines and curves. A line or curve that rounds to nothing
 * (the many small curves of a drawing of „Colorează”, a card wide) is left out, unless it is the first of its sub-path
 * (with round caps, „l0 0” is a dot).
 */
class D {
  out = '';
  private x = 0;
  private y = 0;
  private drawn = false;
  move(px: number, py: number) {
    const [x, y] = [int(px), int(py)];
    this.out += `M${nums([x, y])}`;
    this.x = x;
    this.y = y;
    this.drawn = false;
  }
  line(px: number, py: number) {
    const [x, y] = [int(px), int(py)];
    if (this.drawn && x === this.x && y === this.y) return;
    this.out += `l${nums([x - this.x, y - this.y])}`;
    this.x = x;
    this.y = y;
    this.drawn = true;
  }
  curve(c1x: number, c1y: number, c2x: number, c2y: number, px: number, py: number) {
    const p = [c1x, c1y, c2x, c2y, px, py].map(int);
    const d = [p[0] - this.x, p[1] - this.y, p[2] - this.x, p[3] - this.y, p[4] - this.x, p[5] - this.y];
    if (this.drawn && d.every((v) => v === 0)) return;
    // handles within half a unit of the chord: a line, as far as a card can show
    if (offChord(d[0], d[1], d[4], d[5]) <= 0.5 && offChord(d[2], d[3], d[4], d[5]) <= 0.5) {
      this.out += `l${nums([d[4], d[5]])}`;
      this.x = p[4];
      this.y = p[5];
      this.drawn = true;
      return;
    }
    this.out += `c${nums(d)}`;
    this.x = p[4];
    this.y = p[5];
    this.drawn = true;
  }
  close() {
    this.out += 'z';
  }
}

interface Shape {
  /** The drawing attributes; equal styles next to each other become one element. */
  style: string;
  d: string;
}

function strokeAttrs(stroke: string | undefined, width: number | undefined, dash: number[] | undefined, cap?: 'round' | 'butt'): string {
  if (!stroke || stroke === 'none') return '';
  return `stroke="${stroke}" stroke-width="${dec(width ?? 1)}"${cap === 'butt' ? ' stroke-linecap="butt"' : ''}${dash ? ` stroke-dasharray="${dash.map(dec).join(' ')}"` : ''}`;
}

function fillAttr(fill: string | undefined): string {
  return fill && fill !== 'none' ? `fill="${fill}"` : '';
}

const join = (...a: string[]) => a.filter(Boolean).join(' ');

/** A line, path, polygon or square rectangle as path data; null for what stays its own element. */
function shapeOf(op: FlatOp): Shape | null {
  const d = new D();
  switch (op.t) {
    case 'path':
      for (const sp of op.subpaths) {
        d.move(sp.start.x, sp.start.y);
        for (const s of sp.segs) {
          if (s.kind === 'L') d.line(s.p.x, s.p.y);
          else d.curve(s.c1.x, s.c1.y, s.c2.x, s.c2.y, s.p.x, s.p.y);
        }
        if (op.closed) d.close();
      }
      return { style: join(fillAttr(op.fill), strokeAttrs(op.stroke, op.strokeWidth, op.dash, op.cap)), d: d.out };
    case 'line':
      d.move(op.x1, op.y1);
      d.line(op.x2, op.y2);
      return { style: strokeAttrs(op.stroke, op.strokeWidth, op.dash), d: d.out };
    case 'polygon':
      op.points.forEach((p, i) => (i ? d.line(p.x, p.y) : d.move(p.x, p.y)));
      d.close();
      return { style: join(fillAttr(op.fill), strokeAttrs(op.stroke, op.strokeWidth, undefined)), d: d.out };
    case 'rect':
      if (op.rx) return null;
      d.move(op.x, op.y);
      d.line(op.x + op.w, op.y);
      d.line(op.x + op.w, op.y + op.h);
      d.line(op.x, op.y + op.h);
      d.close();
      return { style: join(fillAttr(op.fill), strokeAttrs(op.stroke, op.strokeWidth, op.dash)), d: d.out };
    default:
      return null;
  }
}

function elementOf(op: FlatOp): string {
  switch (op.t) {
    case 'circle':
      return `<circle cx="${int(op.cx)}" cy="${int(op.cy)}" r="${dec(op.r)}" ${join(fillAttr(op.fill), strokeAttrs(op.stroke, op.strokeWidth, undefined))}/>`.replace(' />', '/>');
    case 'rect':
      return `<rect x="${int(op.x)}" y="${int(op.y)}" width="${int(op.w)}" height="${int(op.h)}" rx="${dec(op.rx ?? 0)}" ${join(fillAttr(op.fill), strokeAttrs(op.stroke, op.strokeWidth, op.dash))}/>`.replace(' />', '/>');
    case 'text': {
      const anchor = op.align === 'center' ? ' text-anchor="middle"' : op.align === 'right' ? ' text-anchor="end"' : '';
      const baseline = op.baseline === 'middle' ? ' dominant-baseline="central"' : op.baseline === 'top' ? ' dominant-baseline="hanging"' : '';
      const weight = op.weight === 'bold' ? ' font-weight="bold"' : '';
      const rot = op.rotate ? ` transform="rotate(${Math.round(-op.rotate * 10) / 10} ${int(op.x)} ${int(op.y)})"` : '';
      return `<text x="${int(op.x)}" y="${int(op.y)}" font-size="${dec(op.size)}"${weight}${anchor}${baseline} fill="${op.fill}"${rot}>${esc(op.text)}</text>`;
    }
    default:
      return '';
  }
}

/** Elements in order, with neighbouring shapes of the same style merged into one <path>. */
class Body {
  parts: string[] = [];
  private open: Shape | null = null;
  shape(shape: Shape) {
    // invisible: neither filled nor stroked
    if (!shape.style) return;
    if (this.open && this.open.style === shape.style) this.open.d += shape.d;
    else {
      this.flush();
      this.open = shape;
    }
  }
  element(svg: string) {
    this.flush();
    if (svg) this.parts.push(svg);
  }
  flush() {
    if (this.open?.d) this.parts.push(`<path ${this.open.style} d="${this.open.d}"/>`);
    this.open = null;
  }
  text() {
    this.flush();
    return this.parts.join('');
  }
}

function addFlat(body: Body, op: FlatOp) {
  const shape = shapeOf(op);
  if (shape) body.shape(shape);
  else body.element(elementOf(op));
}

type Group = Extract<DrawOp, { t: 'group' }>;
const groupKey = (g: Group, s: number) => `${Math.round(s * g.scale * 1e4)}|${JSON.stringify(g.ops)}`;

/**
 * The ops of a page as a compact SVG (the page's width and height become the viewBox). A picture
 * drawn more than once at the same size (the apples of „Grupe egale”) is written once, in <defs>,
 * and placed with <use>.
 */
export function thumbSvg(page: PageOps): string {
  const seen = new Map<string, number>();
  const count = (ops: DrawOp[], s: number) => {
    for (const op of ops) {
      if (op.t !== 'group') continue;
      const key = groupKey(op, s);
      seen.set(key, (seen.get(key) ?? 0) + 1);
      count(op.ops, s * op.scale);
    }
  };
  count(page.ops, 1);

  const defs = new Map<string, { id: string; svg: string }>();
  const body = new Body();
  const walk = (ops: DrawOp[], tx: number, ty: number, s: number) => {
    for (const op of ops) {
      if (op.t !== 'group') {
        for (const flat of flattenOps([op], tx, ty, s)) addFlat(body, flat);
        continue;
      }
      const key = groupKey(op, s);
      const x = tx + op.tx * s;
      const y = ty + op.ty * s;
      if ((seen.get(key) ?? 0) < 2) {
        walk(op.ops, x, y, s * op.scale);
        continue;
      }
      let def = defs.get(key);
      if (!def) {
        const inner = new Body();
        for (const flat of flattenOps(op.ops, 0, 0, s * op.scale)) addFlat(inner, flat);
        def = { id: `u${defs.size.toString(36)}`, svg: inner.text() };
        defs.set(key, def);
      }
      body.element(`<use href="#${def.id}" x="${int(x)}" y="${int(y)}"/>`);
    }
  };
  walk(page.ops, 0, 0, 1);

  const w = int(page.width);
  const h = int(page.height);
  const defsSvg = defs.size ? `<defs>${Array.from(defs.values()).map((d) => `<g id="${d.id}">${d.svg}</g>`).join('')}</defs>` : '';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="Nunito,Arial,sans-serif" fill="none" stroke-linecap="round" stroke-linejoin="round">` +
    `${defsSvg}<rect width="${w}" height="${h}" fill="#fff"/>${body.text()}</svg>`
  );
}
