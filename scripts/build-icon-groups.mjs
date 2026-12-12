#!/usr/bin/env node
/**
 * Builds src/lib/hints/icon-groups.json: which download group each picture of icons.json is in. The browser does
 * not carry the pictures in its code any more; it fetches the groups a sheet needs (/poze-fise/<file>, served by
 * src/app/poze-fise/[fisier]/route.ts from icons.json), so a sheet of letters fetches nothing and a sheet of
 * fruit fetches the fruit.
 *
 * Pictures used together are kept together: every picture goes with the source file that names it with the
 * fewest other pictures (its most specific use, e.g. the fruit of a sorting set), in the order that file names
 * them; the files are then packed, in path order, into groups of about TARGET bytes of shapes. The file name
 * of a group carries a hash of its content, so a group can be cached for good.
 *
 * Run after scripts/build-hint-icons.mjs (it runs this itself):
 *   node scripts/build-icon-groups.mjs
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const TARGET = 40_000;

const data = JSON.parse(readFileSync(join(root, 'src/lib/hints/icons.json'), 'utf8'));
const keys = Object.keys(data.icons);
const bytes = (k) => JSON.stringify(data.icons[k]).length;

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name !== '__tests__' && name !== 'node_modules') out.push(...walk(p));
    } else if (/\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name)) out.push(p);
  }
  return out;
}

// every source file that names pictures: where in it each one first appears
const files = walk(join(root, 'src'))
  .map((p) => {
    const src = readFileSync(p, 'utf8');
    const at = new Map();
    for (const k of keys) {
      const i = src.indexOf(k);
      if (i >= 0) at.set(k, i);
    }
    return { path: relative(root, p), at };
  })
  .filter((f) => f.at.size > 0);

// the home of a picture: the file naming it with the fewest pictures (ties: the first path)
const home = new Map();
for (const k of keys) {
  let best = null;
  for (const f of files) if (f.at.has(k) && (!best || f.at.size < best.at.size)) best = f;
  home.set(k, best);
}

const clusters = files
  .map((f) => [...f.at.keys()].filter((k) => home.get(k) === f).sort((a, b) => f.at.get(a) - f.at.get(b)))
  .filter((c) => c.length > 0);
const homeless = keys.filter((k) => !home.get(k));
if (homeless.length) clusters.push(homeless);

// pack: a cluster joins the open group while it fits; a cluster larger than a group is cut in group-sized pieces
const groups = [];
let open = [];
let size = 0;
const close = () => {
  if (open.length) groups.push(open);
  open = [];
  size = 0;
};
for (const cluster of clusters) {
  const total = cluster.reduce((a, k) => a + bytes(k), 0);
  if (size > 0 && size + total > TARGET) close();
  for (const k of cluster) {
    if (size > 0 && size + bytes(k) > TARGET * 1.25) close();
    open.push(k);
    size += bytes(k);
  }
}
close();

const of = {};
const names = groups.map((g, n) => {
  const icons = Object.fromEntries(g.map((k) => [k, data.icons[k]]));
  const hash = createHash('sha1').update(JSON.stringify(icons)).digest('hex').slice(0, 10);
  for (const k of g) of[k] = n;
  return `${n}-${hash}.json`;
});

writeFileSync(join(root, 'src/lib/hints/icon-groups.json'), JSON.stringify({ size: data.size, files: names, of }) + '\n');
console.log(`Wrote ${groups.length} picture groups (${groups.map((g) => g.length).join(', ')} pictures) to src/lib/hints/icon-groups.json`);
