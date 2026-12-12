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
import { isCls1Item } from '@/lib/worksheet/cls1-sets';
import { isCls1bItem } from '@/lib/worksheet/cls1b-sets';
import { isCls2Item } from '@/lib/worksheet/cls2-sets';
import { isM4Item } from '@/lib/worksheet/mate4-sets';
import { isM5Item } from '@/lib/worksheet/mate5-sets';
import { isRebusItem } from '@/lib/worksheet/rebus-sets';
import { isP6Item } from '@/lib/worksheet/p6-sets';
import { SOLID_THINGS } from '@/lib/worksheet/mate2-data';
import { SOLID_OBJECTS } from '@/lib/worksheet/mem';
import { BODY_DESC } from '@/lib/worksheet/stiinte-data';
import { SORT_OBJECTS } from '@/lib/worksheet/sorting';
import { CATS, DOGS, HOMONYM_PICTURES, VGROUP_PICTURES } from '@/lib/worksheet/orto-data';

/**
 * Lot 6, the second proofreading (everything older than lot 4, and the pictures across the whole app): the rules a
 * reader checked by hand, kept so that a new entry cannot break them — no chipmunk, ram or road sign for the words they
 * do not show, water and prices a child of clasa I meets, print a child can read, every answer on the answers page
 * right, one answer per task.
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
    expect(SHAPES.size).toBe(Object.keys(NEVER_PICTURE).length);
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

// ───────────────────────── the size of the print ─────────────────────────

/** The sets of lot 4 and later (proofread in proof-lot6.test.ts). */
const isLot4On = (item: string) => [isCls1Item, isCls1bItem, isCls2Item, isM4Item, isM5Item, isRebusItem, isP6Item].some((f) => f(item));

/** Small print that is not for the child: the competence line at the bottom, the page number, the value in the corner of a banknote. */
const SMALL_OK = /^(Competen|Comportament|Curriculum|Matematică|Limba|Comunicare|Explorarea|Dezvoltare|Arte |Muzică|Test de antrenament|Pagina|Liniatura|\d+( l| lei| leu)?$|[IV]+ \d)/;

describe('the size of the print', () => {
  it('no text under 2.4 mm on the sheets up to clasa a II-a older than lot 4 (variants 1–3), but the competence line, the page number, a banknote corner', () => {
    const small = new Set<string>();
    for (const e of buildCatalog())
      for (const level of e.levels) {
        const base = entryConfig(e, level);
        if (!base || !['games', 'math'].includes(base.category) || level === 'III' || level === 'IV' || isLot4On(base.selectedItems[0])) continue;
        for (const v of [1, 2, 3])
          for (const p of buildWorksheetPages({ ...base, ...(v > 1 ? { variantSeed: v, mathSeed: v } : {}) } as WorksheetConfig, 'full'))
            for (const o of flattenOps(p.ops))
              if (o.t === 'text' && !o.emoji && o.size < 2.4 && !SMALL_OK.test(o.text.trim())) small.add(`${e.id} ${level}: ${o.text.slice(0, 60)} (${o.size.toFixed(1)})`);
      }
    expect([...small].slice(0, 30)).toEqual([]);
  }, 300_000);
});

// ───────────────────────── the answers of the exercises ─────────────────────────

/** The value of „12 + 3 · 4 − 6 : 2” (· and : first); null where a division is not exact. */
export function evalExpr(tokens: string[]): number | null {
  const vals = [Number(tokens[0])];
  const ops: string[] = [];
  for (let i = 1; i < tokens.length; i += 2) {
    const op = tokens[i], n = Number(tokens[i + 1]);
    if (op === '·' || op === '×') vals[vals.length - 1] *= n;
    else if (op === ':') {
      if (n === 0 || vals[vals.length - 1] % n) return null;
      vals[vals.length - 1] /= n;
    } else {
      ops.push(op);
      vals.push(n);
    }
  }
  return ops.reduce((acc, op, k) => (op === '+' ? acc + vals[k + 1] : acc - vals[k + 1]), vals[0]);
}

/** The rows of a page: its texts, top to bottom, each row left to right. */
function rowsOf(ops: DrawOp[]): string[][] {
  const ts = flattenOps(ops).filter((o): o is Extract<DrawOp, { t: 'text' }> => o.t === 'text' && !o.emoji);
  ts.sort((a, b) => (Math.abs(a.y - b.y) < 2 ? a.x - b.x : a.y - b.y));
  const rows: string[][] = [];
  let y = -99;
  for (const t of ts) {
    if (Math.abs(t.y - y) >= 2) rows.push([]);
    y = Math.abs(t.y - y) >= 2 ? t.y : y;
    rows[rows.length - 1].push(t.text.trim());
  }
  return rows;
}

describe('the answers pages agree with the exercises', () => {
  it('every numbered exercise „a op b = □” of the catalogue up to clasa a II-a (variants 1–10) has its value on the answers page', () => {
    const wrong: string[] = [];
    let checked = 0;
    for (const e of buildCatalog())
      for (const level of e.levels) {
        const base = entryConfig(e, level);
        if (!base || !['games', 'math'].includes(base.category) || level === 'III' || level === 'IV') continue;
        for (const v of V10) {
          const ex = new Map<string, string[][]>();
          const ans = new Map<string, number[]>();
          for (const p of buildWorksheetPages({ ...base, mathAnswers: true, ...(v > 1 ? { variantSeed: v, mathSeed: v } : {}) } as WorksheetConfig, 'full')) {
            const rows = rowsOf(p.ops);
            const isAnswers = rows.slice(0, 2).some((r) => r.some((t) => t.startsWith('Răspunsuri')));
            for (const toks of rows) {
              if (isAnswers) {
                for (const t of toks) {
                  const m = /^(\d+)\.\s+(-?\d[\d  ]*)$/.exec(t);
                  if (m) ans.set(m[1], [...(ans.get(m[1]) ?? []), Number(m[2].replace(/\D/g, ''))]);
                }
                continue;
              }
              for (let i = 0; i < toks.length; i++) {
                const m = /^(\d+)\.$/.exec(toks[i]);
                if (!m) continue;
                let j = i + 1;
                const seq: string[] = [];
                while (j < toks.length && /^(\d+|[+\-–−·×:])$/.test(toks[j])) seq.push(toks[j++].replace(/[–−]/, '-'));
                if (toks[j] === '=' && seq.length >= 3 && seq.length % 2 === 1) ex.set(m[1], [...(ex.get(m[1]) ?? []), seq]);
                i = j - 1;
              }
            }
          }
          for (const [k, list] of ex)
            list.forEach((seq, n) => {
              const key = ans.get(k)?.[n];
              if (key === undefined) return;
              checked++;
              if (evalExpr(seq) !== key) wrong.push(`${e.id} ${level} v${v}: ${k}. ${seq.join(' ')} = ${key}`);
            });
        }
      }
    expect(checked).toBeGreaterThan(3000);
    expect(wrong.slice(0, 20)).toEqual([]);
  }, 600_000);

  it('the evaluator knows the order of the operations', () => {
    expect(evalExpr(['12', '+', '3', '·', '4', '-', '6', ':', '2'])).toBe(21);
    expect(evalExpr(['7', ':', '2'])).toBeNull();
  });
});

// ───────────────────────── one answer per task ─────────────────────────


describe('one answer per task', () => {
  it('the solids: no cardboard box (drawn as a cube as much as a cuboid)', () => {
    expect(SOLID_THINGS.map((s) => s.icon)).not.toContain('📦');
    expect(Object.values(SOLID_OBJECTS).map((s) => s[0])).not.toContain('📦');
  });

  it('„Unește animalul cu descrierea lui”: the hedgehog never next to the dog or the cat (fur and four legs fit it too)', () => {
    const group = (name: string) => BODY_DESC.find((d) => d[1] === name)![3];
    expect(group('ariciul')).toBe(group('câinele'));
    expect(group('ariciul')).toBe(group('pisica'));
  });

  it('the odd one out: the fish swims, the butterfly and the bee fly (never the intruder of those groups)', () => {
    const also = (w: string) => SORT_OBJECTS.find((o) => o.word === w)?.alsoLike ?? [];
    expect(also('pește')).toEqual(expect.arrayContaining(['apa', 'domestice']));
    expect(also('fluture')).toContain('aer');
    expect(also('albină')).toContain('aer');
  });

  it('the pets’ names are never a common word when printed alone; no coin of 1 leu; no comb to name', () => {
    for (const n of [...DOGS, ...CATS]) expect(['Fulguț', 'Bubu', 'Puf', 'Fulg'], n).not.toContain(n);
    for (const h of HOMONYM_PICTURES) expect(h.pics, h.word).not.toContain('🪙');
    expect(VGROUP_PICTURES.map((p) => p[2])).not.toContain('🪮');
  });

  it('„Cu ce măsurăm?”: the question stays readable next to long options (math:units, variants 1–10)', () => {
    for (const v of V10)
      for (const p of buildWorksheetPages({ ...DEFAULT_CONFIG, category: 'math', selectedItems: ['units'], curriculumLevel: 'II', ...(v > 1 ? { mathSeed: v } : {}) } as WorksheetConfig, 'full'))
        for (const o of flattenOps(p.ops)) if (o.t === 'text' && /^Cu ce /.test(o.text)) expect(o.size, `${o.text} v${v}`).toBeGreaterThanOrEqual(3.8);
  });
});
