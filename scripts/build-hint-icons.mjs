#!/usr/bin/env node
/**
 * Builds src/lib/hints/icons.json: the picture next to each hint word ("avion" ✈️),
 * as vector shapes the glyph engine can draw on screen and into the PDF.
 *
 * Source: Twemoji (https://github.com/jdecked/twemoji), graphics licensed CC-BY 4.0.
 * Attribution is printed on the book colophon and in the site footer.
 *
 * Run after changing LETTER_HINTS in src/lib/glyphs/data.ts, THEMES in src/lib/themes.ts or a picture of src/lib/printables:
 *   node scripts/build-hint-icons.mjs
 */
import { readFileSync, readdirSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const svgpath = require('svgpath');

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const twemojiDir = join(root, 'node_modules/@twemoji/svg');
// Every emoji used as a letter hint or as a picture in a theme.
const sources = ['src/lib/glyphs/data.ts', 'src/lib/themes.ts'].map((f) => readFileSync(join(root, f), 'utf8'));
const emojis = new Set(sources.flatMap((src) => [...src.matchAll(/emoji: '([^']+)'/g)].map((m) => m[1])));
// Pictures used by the activities (counting sheets): every quoted emoji in that file.
const activities = readFileSync(join(root, 'src/lib/worksheet/activities.ts'), 'utf8');
for (const m of activities.matchAll(/'(\p{Extended_Pictographic}[\u{FE0F}\u{200D}\p{Extended_Pictographic}]*)'/gu)) emojis.add(m[1]);
// Pictures of the „Sunete și silabe” words: every quoted emoji in that file.
const phonology = readFileSync(join(root, 'src/lib/worksheet/phonology.ts'), 'utf8');
for (const m of phonology.matchAll(/'(\p{Extended_Pictographic}[\u{FE0F}\u{200D}\p{Extended_Pictographic}]*)'/gu)) emojis.add(m[1]);
// Pictures of the sorting and orientation sheets: every quoted emoji in that file.
const sorting = readFileSync(join(root, 'src/lib/worksheet/sorting.ts'), 'utf8');
for (const m of sorting.matchAll(/'(\p{Extended_Pictographic}[\u{FE0F}\u{200D}\p{Extended_Pictographic}]*)'/gu)) emojis.add(m[1]);
// Pictures of the „Citire și scriere” words and texts: every quoted emoji in that file.
const reading = readFileSync(join(root, 'src/lib/worksheet/reading.ts'), 'utf8');
for (const m of reading.matchAll(/'(\p{Extended_Pictographic}[\u{FE0F}\u{200D}\p{Extended_Pictographic}]*)'/gu)) emojis.add(m[1]);
// Pictures of the fun preschool sheets, „Explorarea mediului”, the gap sheets (clr.ts, mem.ts) and Arte vizuale,
// Dezvoltare personală, limba engleză (subjects.ts) and the science sheets (stiinte-data.ts): every quoted emoji in those files.
for (const f of ['src/lib/worksheet/fun.ts', 'src/lib/worksheet/explore.ts', 'src/lib/worksheet/clr.ts', 'src/lib/worksheet/mem.ts', 'src/lib/worksheet/subjects.ts', 'src/lib/worksheet/stiinte-data.ts']) {
  const src = readFileSync(join(root, f), 'utf8');
  for (const m of src.matchAll(/'(\p{Extended_Pictographic}[\u{FE0F}\u{200D}\p{Extended_Pictographic}]*)'/gu)) emojis.add(m[1]);
}
// Pictures of the classroom printables (planșe, cartonașe, diplome): every quoted emoji in src/lib/printables.
for (const f of readdirSync(join(root, 'src/lib/printables')).filter((n) => n.endsWith('.ts'))) {
  const src = readFileSync(join(root, 'src/lib/printables', f), 'utf8');
  for (const m of src.matchAll(/'(\p{Extended_Pictographic}[\u{FE0F}\u{200D}\p{Extended_Pictographic}]*)'/gu)) emojis.add(m[1]);
}
// Objects of the „Probleme cu imagini”: every quoted emoji in that file.
const problems = readFileSync(join(root, 'src/lib/worksheet/problems.ts'), 'utf8');
for (const m of problems.matchAll(/'(\p{Extended_Pictographic}[\u{FE0F}\u{200D}\p{Extended_Pictographic}]*)'/gu)) emojis.add(m[1]);

function fileFor(emoji) {
  const cps = [...emoji].map((c) => c.codePointAt(0).toString(16));
  const noFe0f = cps.filter((c) => c !== 'fe0f').join('-');
  for (const name of [noFe0f, cps.join('-')]) {
    const f = join(twemojiDir, `${name}.svg`);
    if (existsSync(f)) return f;
  }
  return null;
}

const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
  return m ? m[1] : undefined;
};

function ellipseD(cx, cy, rx, ry) {
  return `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`;
}

/** SVG element → path data, or null for elements we do not draw. */
function elementToD(tag) {
  const name = tag.match(/^<(\w+)/)[1];
  const n = (a) => parseFloat(attr(tag, a) ?? '0');
  switch (name) {
    case 'path':
      return attr(tag, 'd');
    case 'circle':
      return ellipseD(n('cx'), n('cy'), n('r'), n('r'));
    case 'ellipse':
      return ellipseD(n('cx'), n('cy'), n('rx'), n('ry'));
    case 'rect': {
      const x = n('x'), y = n('y'), w = n('width'), h = n('height');
      return `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
    }
    case 'polygon':
    case 'polyline': {
      const pts = (attr(tag, 'points') ?? '').trim().split(/[\s,]+/).map(Number);
      let d = '';
      for (let i = 0; i < pts.length; i += 2) d += `${i ? 'L' : 'M'}${pts[i]} ${pts[i + 1]}`;
      return name === 'polygon' ? `${d}Z` : d;
    }
    default:
      return null;
  }
}

const r2 = (v) => Math.round(v * 100) / 100;

/** Normalise to absolute M / L / C / Z only, numbers rounded to 0.01 of the 36-unit box. */
function normalise(d, transform) {
  let p = svgpath(d);
  if (transform) p = p.transform(transform);
  p = p.abs().unarc().unshort();
  let out = '';
  let cur = [0, 0];
  let start = [0, 0];
  p.iterate((seg) => {
    const [cmd, ...a] = seg;
    switch (cmd) {
      case 'M': cur = [a[0], a[1]]; start = cur; out += `M${r2(a[0])} ${r2(a[1])}`; break;
      case 'L': cur = [a[0], a[1]]; out += `L${r2(a[0])} ${r2(a[1])}`; break;
      case 'H': cur = [a[0], cur[1]]; out += `L${r2(a[0])} ${r2(cur[1])}`; break;
      case 'V': cur = [cur[0], a[0]]; out += `L${r2(cur[0])} ${r2(a[0])}`; break;
      case 'C': cur = [a[4], a[5]]; out += `C${a.map(r2).join(' ')}`; break;
      case 'Q': {
        // quadratic → cubic
        const [qx, qy, x, y] = a;
        const c1 = [cur[0] + (2 / 3) * (qx - cur[0]), cur[1] + (2 / 3) * (qy - cur[1])];
        const c2 = [x + (2 / 3) * (qx - x), y + (2 / 3) * (qy - y)];
        out += `C${[...c1, ...c2, x, y].map(r2).join(' ')}`;
        cur = [x, y];
        break;
      }
      case 'Z': cur = start; out += 'Z'; break;
      default: throw new Error(`unsupported path command ${cmd}`);
    }
  });
  return out;
}

const icons = {};
const missing = [];
for (const emoji of emojis) {
  const file = fileFor(emoji);
  if (!file) { missing.push(emoji); continue; }
  const svg = readFileSync(file, 'utf8');
  if (/<(linearGradient|radialGradient|mask|clipPath|use)\b/.test(svg)) {
    throw new Error(`${emoji}: unsupported SVG feature in ${file}`);
  }
  // Group transforms are applied to their children; Twemoji nests at most one level.
  const shapes = [];
  const groupStack = [];
  for (const m of svg.matchAll(/<\/?[a-z][^>]*>/gi)) {
    const tag = m[0];
    if (/^<g\b/.test(tag)) { groupStack.push({ fill: attr(tag, 'fill'), transform: attr(tag, 'transform') }); continue; }
    if (/^<\/g>/.test(tag)) { groupStack.pop(); continue; }
    if (/^<\//.test(tag) || /^<svg\b/.test(tag)) continue;
    const d = elementToD(tag);
    if (!d) continue;
    const groupFill = [...groupStack].reverse().find((g) => g.fill)?.fill;
    const fill = attr(tag, 'fill') ?? groupFill ?? '#000000';
    if (fill === 'none') continue;
    const transforms = [...groupStack.map((g) => g.transform), attr(tag, 'transform')].filter(Boolean).join(' ');
    shapes.push({ f: fill.toUpperCase(), d: normalise(d, transforms || undefined), ...(attr(tag, 'fill-rule') === 'evenodd' ? { eo: 1 } : {}) });
  }
  icons[emoji] = shapes;
}

// Pictures no emoji exists for, drawn here in the same flat style (36-unit box, M/L/C/Z only).
// They are stored under a stand-in emoji, which is what the interface shows in its small chips.
const rect = (x, y, w, h) => `M${x} ${y}L${x + w} ${y}L${x + w} ${y + h}L${x} ${y + h}Z`;
const disc = (cx, cy, r) => {
  const k = r2(r * 0.5523);
  return `M${cx - r} ${cy}C${cx - r} ${r2(cy - k)} ${r2(cx - k)} ${cy - r} ${cx} ${cy - r}C${r2(cx + k)} ${cy - r} ${cx + r} ${r2(cy - k)} ${cx + r} ${cy}C${cx + r} ${r2(cy + k)} ${r2(cx + k)} ${cy + r} ${cx} ${cy + r}C${r2(cx - k)} ${cy + r} ${cx - r} ${r2(cy + k)} ${cx - r} ${cy}Z`;
};
const CUSTOM = {
  // xilofon / xylophone: five coloured bars, long to short, on two rails, with two mallets
  '🎹': [
    { f: '#8A5A3C', d: 'M2 13L34 16.5L34 18.5L2 15Z' },
    { f: '#8A5A3C', d: 'M2 25L34 21.5L34 23.5L2 27Z' },
    { f: '#DD2E44', d: rect(3.5, 7, 4.6, 26) },
    { f: '#F4900C', d: rect(9.7, 8.6, 4.6, 22.8) },
    { f: '#FDCB58', d: rect(15.9, 10.2, 4.6, 19.6) },
    { f: '#78B159', d: rect(22.1, 11.8, 4.6, 16.4) },
    { f: '#55ACEE', d: rect(28.3, 13.4, 4.6, 13.2) },
    { f: '#66757F', d: 'M10.6 1.2L11.6 0.6L17.4 6.4L16.4 7.4Z' },
    { f: '#66757F', d: 'M27.2 0.6L28.2 1.2L23.4 7.6L22.4 6.6Z' },
    { f: '#31373D', d: disc(17.4, 7.2, 1.9) },
    { f: '#31373D', d: disc(22.4, 7.4, 1.9) },
  ],
};
Object.assign(icons, CUSTOM);

if (missing.length) {
  console.error(`No Twemoji picture for: ${missing.join(' ')}`);
  process.exit(1);
}

const outDir = join(root, 'src/lib/hints');
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'icons.json'), JSON.stringify({ size: 36, icons }) + '\n');
console.log(`Wrote ${Object.keys(icons).length} icons to src/lib/hints/icons.json`);
// the download groups the browser fetches the pictures in (src/lib/hints/icons.ts) follow from the sheets
console.log('Now run: npm run icons:groups (src/lib/hints/icon-groups.json, made from the pictures the sheets draw)');
