import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { iconOps } from '@/lib/hints/icons';
import { NEVER_PICTURE, NOT_FOR, namedAlone, pictureFits, shownWithWord } from '@/lib/hints/picture-words';
import type { DrawOp } from '@/lib/glyphs/types';
import { flattenOps } from '@/lib/glyphs/geometry';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { buildCatalog } from '@/lib/catalog';
import { entryConfig } from '@/lib/catalog/entry-config';
import { BANI_THINGS } from '@/lib/worksheet/mate5-data';
import { m5Sheet } from '@/lib/worksheet/mate5-pages';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';

/**
 * Lot 6, the second proofreading (everything older than lot 4, and the pictures across the whole app): the rules a
 * reader checked by hand, kept so that a new entry cannot break them.
 */

const V10 = Array.from({ length: 10 }, (_, i) => i + 1);

// ───────────────────────── the pictures nobody names right ─────────────────────────

/** Every source file of the app (the sheets, the games, the pages). */
function sources(dir = 'src'): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name !== '__tests__' && name !== 'node_modules') out.push(...sources(p));
    } else if (/\.(ts|tsx)$/.test(name)) out.push(p);
  }
  return out;
}

describe('the chipmunk, the ram and the road sign', () => {
  it('the shared list refuses them (hints/picture-words.ts)', () => {
    for (const w of ['veveriță', 'oaie', 'miel', 'berbec', 'animal']) {
      expect(pictureFits(w, '🐿️'), w).toBe(false);
      expect(pictureFits(w, '🐑'), w).toBe(false);
    }
    expect(pictureFits('zebră', '🚸')).toBe(false);
    expect(pictureFits('trecere de pietoni', '🚸')).toBe(false);
    expect(pictureFits('zebră', '🦓')).toBe(true);
    expect(pictureFits('berbec', '🐏')).toBe(true);
    for (const w of ['veveriță', 'oaie']) expect(namedAlone(w) || shownWithWord(w), w).toBe(false);
  });

  it('no source file of the app uses 🐿️ or 🐑, nor 🚸 for the crossing', () => {
    const files = sources().filter((f) => !f.endsWith('picture-words.ts'));
    expect(files.length).toBeGreaterThan(200);
    for (const f of files) {
      const text = readFileSync(f, 'utf8');
      for (const e of Object.keys(NEVER_PICTURE)) expect(text.includes(e), `${f}: ${e}`).toBe(false);
      for (const [e, re] of Object.entries(NOT_FOR))
        for (const line of text.split('\n')) if (line.includes(e)) expect(re.test(line), `${f}: ${line.trim()}`).toBe(false);
    }
  });

  // the shapes of the two pictures, to find them on the drawn pages
  const SHAPES = new Map<unknown, string>();
  for (const e of Object.keys(NEVER_PICTURE)) {
    const op = iconOps(e, 0, 0, 10)[0];
    if (op.t === 'group' && op.ops[0]?.t === 'path') SHAPES.set(op.ops[0].subpaths, e);
  }
  const drawn = (ops: DrawOp[], out: Set<string>) => {
    for (const op of ops) {
      if (op.t !== 'group') continue;
      const first = op.ops[0];
      if (first?.t === 'path' && SHAPES.has(first.subpaths)) out.add(SHAPES.get(first.subpaths)!);
      drawn(op.ops, out);
    }
  };

  it('no sheet of the catalogue draws them, in any class, variants 1–3, with its answers', () => {
    expect(SHAPES.size).toBe(2);
    // the finder finds them where they are
    const control = new Set<string>();
    drawn([{ t: 'group', tx: 0, ty: 0, scale: 1, ops: [...iconOps('🐑', 20, 20, 12), ...iconOps('🐿️', 40, 20, 12)] }], control);
    expect([...control].sort()).toEqual(['🐑', '🐿️'].sort());
    const seen: string[] = [];
    for (const e of buildCatalog())
      for (const level of e.levels) {
        const base = entryConfig(e, level);
        if (!base || base.category !== 'games') continue;
        for (const v of [1, 2, 3]) {
          const out = new Set<string>();
          for (const p of buildWorksheetPages({ ...base, mathAnswers: true, ...(v > 1 ? { variantSeed: v } : {}) } as WorksheetConfig, 'full')) drawn(p.ops, out);
          for (const x of out) seen.push(`${e.id} ${level} v${v}: ${x}`);
        }
      }
    expect(seen).toEqual([]);
  }, 300_000);
});

// ───────────────────────── evmed: the water, in a child's words ─────────────────────────

describe('Evaluare: explorarea mediului (evmed:1, clasa I)', () => {
  it.each(V10)('variant %i: what the water does, in the child’s words first, the term of the programme in brackets', (v) => {
    const sheet = m5Sheet('evmed:1', v);
    const water = sheet.tasks.flatMap((t) => (t.t === 'sti' && t.task.t === 'rows' ? [t.task.rows] : []))[0] as { text: string; options: string[] }[] | undefined;
    expect(water, `variant ${v}`).toBeDefined();
    for (const row of water!) {
      for (const o of row.options) expect(o, row.text).toMatch(/^(se topește|îngheață|se face abur|fierbe|aburul se face apă) \((topire|solidificare|evaporare|fierbere|condensare)\)$/);
      // the sentence does not say the answer
      expect(row.text, row.text).not.toMatch(/se face gheață|se face apă|se usucă/);
    }
  });
});

// ───────────────────────── banim: prices a child meets ─────────────────────────

describe('Lei și bani (banim)', () => {
  it('what costs less than a leu really does (no pencil, eraser or lollipop for 45 de bani)', () => {
    for (const [what, prices] of BANI_THINGS) {
      for (const p of prices) expect(p > 0 && p < 100, what).toBe(true);
      expect(what).not.toMatch(/creion|gumă|acadea|caiet|semințe/);
    }
  });

  it.each(V10)('variant %i: the change from 1 leu is for one of those things, and the sums agree', (v) => {
    for (const n of [2, 3]) {
      const pages = buildWorksheetPages(entryLike(`banim:${n}`, n === 3 ? 'II' : 'I', v), 'full');
      const text = pages.flatMap((p) => flattenOps(p.ops)).filter((o) => o.t === 'text').map((o) => (o as { text: string }).text).join('\n');
      for (const m of text.matchAll(/Ai 1 leu\. Cumperi (.+?) care costă (\d+) de bani/g)) {
        const thing = BANI_THINGS.find(([w]) => w === m[1]);
        expect(thing, m[0]).toBeDefined();
        expect(thing![1]).toContain(Number(m[2]));
      }
    }
  });
});

function entryLike(item: string, level: 'I' | 'II', v: number): WorksheetConfig {
  return { ...DEFAULT_CONFIG, category: 'games', selectedItems: [item], curriculumLevel: level, mathAnswers: true, ...(v > 1 ? { variantSeed: v } : {}) } as WorksheetConfig;
}
