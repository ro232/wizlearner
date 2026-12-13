#!/usr/bin/env node
/**
 * Builds the drawings of „Colorează” (src/lib/coloring/): our own colouring pictures, traced with potrace into
 * assets/desene/<key>.svg (black shapes on white; a hole is a sub-path turning the other way, nonzero rule), turned
 * into the vector format of the sheet pictures (hints/icons.ts: shapes { f, d }, here with relative m / l / c / z path
 * data, which is about half the size of absolute numbers; icons.ts reads both).
 *
 * Each drawing: the group transform of potrace applied (svgpath), fitted to a common box of BOX units on its longest
 * side, its proportions kept, top-left at 0 0, the coordinates rounded to whole units (0.1 % of the drawing: under
 * 0.2 mm on a whole A4 page). Every path of the drawing is one shape: the winding of potrace keeps the holes white
 * under the nonzero rule of every backend (PDF „f”, canvas, SVG). Specks smaller than SPECK units across are dropped.
 *
 * Writes:
 *  - src/lib/coloring/drawings.json         every drawing at once, as { size, icons: { "desen:<key>": shapes } } (the
 *                                           server and the tests register them all: hints/icons-all.ts);
 *  - src/lib/coloring/drawing-groups.json   the index the browser carries: one download file per drawing (named by the
 *                                           hash of its content, served by /poze-fise/<file> as the picture groups are),
 *                                           and the width and height of each in the box (the layout needs no shapes).
 *
 * Run after adding or changing a drawing in assets/desene:
 *   node scripts/build-coloring.mjs
 */
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const svgpath = require('svgpath');

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'assets/desene');
const outDir = join(root, 'src/lib/coloring');

/** The longest side of every drawing, in units. */
const BOX = 1000;
/** A closed shape smaller than this across (units) is a speck of the tracing. */
const SPECK = 4;
/** The largest file a drawing may make (bytes). */
const LIMIT = 30_000;

const themes = JSON.parse(readFileSync(join(srcDir, 'teme.json'), 'utf8'));
const keys = [...new Set(Object.values(themes).flatMap((t) => Object.keys(t.desene)))].sort();
const files = readdirSync(srcDir).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4));
const missing = keys.filter((k) => !files.includes(k));
if (missing.length) throw new Error(`teme.json names drawings with no file: ${missing.join(' ')}`);
const unused = files.filter((f) => !keys.includes(f));
if (unused.length) console.warn(`Drawings in no theme (left out): ${unused.join(' ')}`);

const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

/** The sub-paths of a drawing, absolute, in the units of its viewBox (y down). */
function subpathsOf(svg, key) {
  if (/<(linearGradient|radialGradient|mask|clipPath|use|image|text)\b/.test(svg)) throw new Error(`${key}: unsupported SVG feature`);
  const out = [];
  let transform = '';
  for (const m of svg.matchAll(/<g\b[^>]*>|<path\b[^>]*>/g)) {
    const tag = m[0];
    if (tag.startsWith('<g')) {
      transform = attr(tag, 'transform') ?? '';
      const fill = attr(tag, 'fill');
      if (fill && fill !== '#000000') throw new Error(`${key}: a group filled ${fill}`);
      continue;
    }
    const fill = attr(tag, 'fill');
    if (fill && fill !== '#000000') throw new Error(`${key}: a path filled ${fill}`);
    const d = attr(tag, 'd').replace(/\s+/g, ' ');
    let cur = null;
    svgpath(d).transform(transform).abs().unshort().iterate((seg, _i, x, y) => {
      const [cmd, ...a] = seg;
      if (cmd === 'M') {
        cur = { start: [a[0], a[1]], segs: [] };
        out.push(cur);
      } else if (cmd === 'L') cur.segs.push(['L', a[0], a[1]]);
      else if (cmd === 'H') cur.segs.push(['L', a[0], y]);
      else if (cmd === 'V') cur.segs.push(['L', x, a[0]]);
      else if (cmd === 'C') cur.segs.push(['C', ...a]);
      else if (cmd === 'Z') cur = null;
      else throw new Error(`${key}: path command ${cmd}`);
    });
  }
  return out;
}

const points = (sp) => [sp.start, ...sp.segs.flatMap((s) => (s[0] === 'L' ? [[s[1], s[2]]] : [[s[1], s[2]], [s[3], s[4]], [s[5], s[6]]]))];

function bbox(pts) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of pts) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return { minX, minY, maxX, maxY };
}

/** How far a handle may stand from the chord of its curve (units) for the curve to be drawn as a line. */
const FLAT = 0.8;

/** Distance from p to the segment a–b. */
function toSegment(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

/** Whether the curve a (c1 c2) b is a straight line, as far as the eye can tell. */
const flat = (a, c1, c2, b) => toSegment(c1, a, b) <= FLAT && toSegment(c2, a, b) <= FLAT;

/** Numbers as SVG path data writes them shortest: a space only before a number that is not negative. */
const nums = (ns) => ns.map((n, i) => (i && n >= 0 ? ` ${n}` : `${n}`)).join('');

/**
 * One drawing → { w, h, d }: fitted to the box and rounded, as one path of relative m / l / c / z (SVG path syntax, a
 * command letter left out when it repeats). The deltas are taken between the rounded points, so the rounding never adds
 * up along a path.
 */
function convert(key) {
  const subpaths = subpathsOf(readFileSync(join(srcDir, `${key}.svg`), 'utf8'), key);
  const all = bbox(subpaths.flatMap(points));
  const k = BOX / Math.max(all.maxX - all.minX, all.maxY - all.minY);
  const X = (x) => Math.round((x - all.minX) * k);
  const Y = (y) => Math.round((y - all.minY) * k);
  let d = '';
  let dropped = 0;
  // where the pen is: after a „z”, at the start of the sub-path it closed
  let pen = [0, 0];
  for (const sp of subpaths) {
    const b = bbox(points(sp));
    if (Math.max(b.maxX - b.minX, b.maxY - b.minY) * k < SPECK) {
      dropped++;
      continue;
    }
    const start = [X(sp.start[0]), Y(sp.start[1])];
    d += `m${nums([start[0] - pen[0], start[1] - pen[1]])}`;
    let at = start;
    let cmd = 'm';
    const emit = (c, values) => {
      // after „m”, a repeated pair is a line: never let a line pass as another move
      d += c === cmd && c !== 'm' ? (values[0] >= 0 ? ` ${nums(values)}` : nums(values)) : `${c}${nums(values)}`;
      cmd = c;
    };
    for (const s of sp.segs) {
      if (s[0] === 'L') {
        const p = [X(s[1]), Y(s[2])];
        if (p[0] !== at[0] || p[1] !== at[1]) emit('l', [p[0] - at[0], p[1] - at[1]]);
        at = p;
        continue;
      }
      const c1 = [X(s[1]), Y(s[2])];
      const c2 = [X(s[3]), Y(s[4])];
      const p = [X(s[5]), Y(s[6])];
      const same = (a, b) => a[0] === b[0] && a[1] === b[1];
      // a curve shrunk to a point by the rounding adds nothing
      if (same(p, at) && same(c1, at) && same(c2, at)) continue;
      // a curve whose handles lie on its chord (within FLAT units) is a line
      if (flat(at, c1, c2, p)) emit('l', [p[0] - at[0], p[1] - at[1]]);
      else emit('c', [c1[0] - at[0], c1[1] - at[1], c2[0] - at[0], c2[1] - at[1], p[0] - at[0], p[1] - at[1]]);
      at = p;
    }
    d += 'z';
    pen = start;
  }
  return { w: X(all.maxX), h: Y(all.maxY), shapes: [{ f: '#000000', d }], dropped };
}

const drawings = {};
const box = {};
const of = {};
const report = [];
for (const key of keys) {
  const { w, h, shapes, dropped } = convert(key);
  drawings[`desen:${key}`] = shapes;
  box[`desen:${key}`] = [w, h];
  const bytes = JSON.stringify({ size: BOX, icons: { [`desen:${key}`]: shapes } }).length;
  report.push([key, bytes, dropped]);
  if (bytes > LIMIT) throw new Error(`${key}: ${bytes} bytes, more than ${LIMIT}`);
}

// one download file per drawing: a page of „Colorează” draws one to four of them
const groupFiles = keys.map((key, n) => {
  of[`desen:${key}`] = n;
  const body = JSON.stringify({ [`desen:${key}`]: drawings[`desen:${key}`] });
  return `desen-${n}-${createHash('sha1').update(body).digest('hex').slice(0, 10)}.json`;
});

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'drawings.json'), JSON.stringify({ size: BOX, icons: drawings }) + '\n');
writeFileSync(join(outDir, 'drawing-groups.json'), JSON.stringify({ size: BOX, files: groupFiles, of, box }) + '\n');
report.sort((a, b) => b[1] - a[1]);
const total = report.reduce((s, r) => s + r[1], 0);
console.log(`Wrote ${keys.length} drawings (${(total / 1024).toFixed(0)} KB, ${(total / keys.length / 1024).toFixed(1)} KB each on average)`);
console.log(`largest: ${report.slice(0, 5).map(([k, b]) => `${k} ${(b / 1024).toFixed(1)} KB`).join(', ')}`);
const specks = report.filter((r) => r[2]).map(([k, , n]) => `${k} ${n}`);
if (specks.length) console.log(`specks dropped: ${specks.join(', ')}`);
