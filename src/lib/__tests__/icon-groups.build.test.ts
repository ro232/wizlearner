import { it } from 'vitest';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import data from '@/lib/hints/icons.json';
import { collectIcons, resetIconsForTests } from '@/lib/hints/icons';
import { registerAllIcons } from '@/lib/hints/icons-all';
import { liveCatalog } from '@/lib/catalog/count';
import { entryConfig } from '@/lib/catalog/entry-config';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { SEO_SHEETS } from '@/lib/seo/catalog';
import { PRINTABLE_SAMPLES } from './printables-samples';
import { DEFAULT_CONFIG } from '@/types';
import { PAGE_DECOR_IDS } from '@/lib/worksheet/page-decor-ids';

/**
 * Writes src/lib/hints/icon-groups.json: the download groups the browser fetches the pictures in (hints/icons.ts,
 * /poze-fise/<file>). Run after the pictures (icons.json, scripts/build-hint-icons.mjs) or the sheets change much:
 *   npm run icons:groups
 * (icons-lazy.test.ts fails while icon-groups.json and icons.json disagree.)
 *
 * The groups are made from what the sheets really draw: every sheet of the library, in every class, in its first
 * variants, is built with no picture loaded, which lists the pictures it needs (collectIcons). The pictures a sheet
 * needs should come in as few bytes as possible: they start packed in the order the sheets first use them, then
 * pictures move one at a time to the group where the bytes fetched over all the sheets (plus a little for each
 * request) are fewest, while a group stays under CAP bytes. Pictures no sheet draws go in the last groups.
 */

/** At most this many bytes of shapes in a group (one picture larger than that is a group of its own). */
const CAP = Number(process.env.ICON_GROUPS_CAP ?? 4_500);
/** What one more request costs, in bytes of shapes (its headers and its round trip on a slow phone). */
const REQUEST = 3_000;

const ICONS = (data as { size: number; icons: Record<string, unknown[]> }).icons;

it.skipIf(!process.env.ICON_GROUPS_WRITE)('write icon-groups.json from the pictures the sheets draw', () => {
  const entries = liveCatalog();
  resetIconsForTests();
  const uses: string[][] = [];
  const note = (build: () => unknown) => {
    // the drawings of „Colorează” (coloring/) are downloaded one per file, apart from these groups
    const missing = collectIcons(build).missing.filter((k) => k in ICONS);
    if (missing.length) uses.push(missing);
  };
  for (const e of entries)
    e.levels.forEach((l, i) => {
      const config = entryConfig(e, l);
      if (!config) return;
      for (const variant of i === 0 ? [1, 2, 3] : [1]) note(() => buildWorksheetPages(variant === 1 ? config : { ...config, variantSeed: variant, mathSeed: variant }, 'full'));
    });
  for (const s of SEO_SHEETS) note(() => buildWorksheetPages(s.config, 'full'));
  // „Chenar decorativ” (page-decor.ts): the pictures of each border, fetched together when a border is chosen
  for (const d of PAGE_DECOR_IDS) note(() => buildWorksheetPages({ ...DEFAULT_CONFIG, category: 'shapes', selectedItems: ['circle'], pageDecor: d }, 'full'));
  for (const build of Object.values(PRINTABLE_SAMPLES)) note(build);
  registerAllIcons();

  const keys = Object.keys(ICONS);
  const bytes = new Map(keys.map((k) => [k, JSON.stringify(ICONS[k]).length]));
  // the start: in the order the sheets first use them, packed up to CAP; the pictures no sheet draws after them
  const order: string[] = [];
  const seen = new Set<string>();
  for (const u of uses)
    for (const k of u)
      if (!seen.has(k)) {
        seen.add(k);
        order.push(k);
      }
  const unused = keys.filter((k) => !seen.has(k));
  const group = new Map<string, number>();
  let n = 0;
  let filled = 0;
  for (const k of order) {
    if (filled > 0 && filled + bytes.get(k)! > CAP) {
      n++;
      filled = 0;
    }
    group.set(k, n);
    filled += bytes.get(k)!;
  }
  const used = n + 1;

  // bytes fetched by one sheet: its groups, whole, and a request each. Kept per group: its size, how many sheets
  // touch it, and per sheet how many of its pictures are in each group, so a move is priced from the sheets of the
  // picture alone.
  const size = new Array<number>(used).fill(0);
  for (const k of order) size[group.get(k)!] += bytes.get(k)!;
  const per = uses.map((u) => {
    const c = new Map<number, number>();
    for (const k of u) c.set(group.get(k)!, (c.get(group.get(k)!) ?? 0) + 1);
    return c;
  });
  const touch = new Array<number>(used).fill(0);
  for (const c of per) for (const g of c.keys()) touch[g]++;
  const sheetsOf = new Map<string, number[]>(order.map((k) => [k, []]));
  uses.forEach((u, i) => u.forEach((k) => sheetsOf.get(k)!.push(i)));
  const total = () => per.reduce((a, c) => a + [...c.keys()].reduce((b, g) => b + size[g] + REQUEST, 0), 0);
  const start = total();
  /** What moving k from group a to group b changes in the bytes fetched over all the sheets. */
  const delta = (k: string, a: number, b: number) => {
    const w = bytes.get(k)!;
    const mine = sheetsOf.get(k)!;
    let inB = 0;
    let d = 0;
    for (const i of mine) {
      const c = per[i];
      const ca = c.get(a)!, cb = c.get(b) ?? 0;
      if (cb > 0) inB++;
      d += (ca > 1 ? size[a] - w + REQUEST : 0) - (size[a] + REQUEST) + (size[b] + w + REQUEST) - (cb > 0 ? size[b] + REQUEST : 0);
    }
    // the other sheets that touch a or b: a is lighter by w, b heavier by w
    d += -w * (touch[a] - mine.length) + w * (touch[b] - inB);
    return d;
  };
  for (let pass = 0; pass < 20; pass++) {
    let moved = 0;
    for (const k of order) {
      const a = group.get(k)!;
      let to = a;
      let gain = 0;
      for (let b = 0; b < used; b++) {
        if (b === a || size[b] + bytes.get(k)! > CAP) continue;
        const d = delta(k, a, b);
        if (d < gain) {
          gain = d;
          to = b;
        }
      }
      if (to === a) continue;
      for (const i of sheetsOf.get(k)!) {
        const c = per[i];
        c.set(a, c.get(a)! - 1);
        if (!c.get(a)) {
          c.delete(a);
          touch[a]--;
        }
        if (!c.has(to)) touch[to]++;
        c.set(to, (c.get(to) ?? 0) + 1);
      }
      size[a] -= bytes.get(k)!;
      size[to] += bytes.get(k)!;
      group.set(k, to);
      moved++;
    }
    if (!moved) break;
  }
  const best = total();

  // groups renumbered in the order of their first picture; the unused pictures packed after them
  const renum = new Map<number, number>();
  for (const k of order) if (!renum.has(group.get(k)!)) renum.set(group.get(k)!, renum.size);
  const members: string[][] = [];
  for (const k of order) (members[renum.get(group.get(k)!)!] ??= []).push(k);
  const nonEmpty = members.filter((m) => m && m.length);
  let rest: string[] = [];
  let restSize = 0;
  for (const k of unused) {
    if (restSize > 0 && restSize + bytes.get(k)! > CAP) {
      nonEmpty.push(rest);
      rest = [];
      restSize = 0;
    }
    rest.push(k);
    restSize += bytes.get(k)!;
  }
  if (rest.length) nonEmpty.push(rest);

  const of: Record<string, number> = {};
  const files = nonEmpty.map((g, i) => {
    const icons = Object.fromEntries(g.map((k) => [k, ICONS[k]]));
    for (const k of g) of[k] = i;
    return `${i}-${createHash('sha1').update(JSON.stringify(icons)).digest('hex').slice(0, 10)}.json`;
  });
  writeFileSync(join(process.cwd(), 'src/lib/hints/icon-groups.json'), JSON.stringify({ size: data.size, files, of }) + '\n');
  const perSheet = (c: number) => (c / uses.length / 1024).toFixed(1);
  const requests = per.reduce((r, c) => r + c.size, 0) / uses.length;
  const needed = uses.reduce((r, u) => r + u.reduce((b, k) => b + bytes.get(k)!, 0), 0) / uses.length / 1024;
  console.log(`per sheet: ${requests.toFixed(1)} requests, ${((best - requests * uses.length * REQUEST) / uses.length / 1024).toFixed(1)} KB of shapes fetched for ${needed.toFixed(1)} KB drawn`);
  console.log(`${uses.length} sheets with pictures; ${files.length} groups; per sheet ${perSheet(start)} KB at the start, ${perSheet(best)} KB after (shapes + ${REQUEST} B a request)`);
}, 1_800_000);
