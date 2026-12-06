import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, type Tier, type WorksheetConfig } from '@/types';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { flattenOps, flattenSubpath } from '@/lib/glyphs/geometry';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
import { textW } from '@/lib/worksheet/reading-pages';
import { isItemAllowed } from '@/lib/access';
import { hasVariants } from '@/lib/worksheet/variant';
import { isActivityItem, activityLabel } from '@/lib/worksheet/activities';
import { itemFitsCategory, sanitizeConfig } from '@/stores/sanitize-config';
import { SHEET_PRESETS } from '@/lib/curriculum/presets';
import { catalog } from '@/lib/catalog';
import {
  CITIT_SETS, EN2_KINDS, EN2_POINTS, ENV_QUESTIONS, FORMS_GROUPS, FORMS_HYPHEN, FORMS_MB, FORMS_ORTO, LETTERS, MATE_THEMES, SCRIS_SETS,
  en2Test, type En2Body, type En2Kind, type En2Test,
} from '@/lib/worksheet/en2';

const W = 210;
const H = 297;
const config = (kind: En2Kind, variant = 1, extra: Partial<WorksheetConfig> = {}): WorksheetConfig =>
  ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: [`en2:${kind}`], curriculumLevel: 'II', mathAnswers: true, ...(variant > 1 ? { variantSeed: variant } : {}), ...extra }) as WorksheetConfig;
/** The pages, the barem marked (its pages say „Pentru adult” at the top). */
const pagesOf = (kind: En2Kind, variant = 1, tier: Tier = 'full', extra: Partial<WorksheetConfig> = {}) =>
  buildWorksheetPages(config(kind, variant, extra), tier).map((p) => ({ ...p, answerKey: flattenOps(p.ops).some((o) => o.t === 'text' && o.text.startsWith('Pentru adult')) }));
const words = (s: string) => s.split(/\s+/).filter((w) => /\p{L}/u.test(w)).length;
const bodies = (t: En2Test, kind: En2Body['t']) => t.items.flatMap((i) => i.body.filter((b) => b.t === kind).map((b) => ({ item: i, b })));
const SEEDS = Array.from({ length: 24 }, (_, i) => i + 1);

describe('EN II practice tests: the structure of the official tests (2026)', () => {
  it('has the items and points of each test, 100 points in all', () => {
    expect(EN2_POINTS.scris).toHaveLength(12);
    expect(EN2_POINTS.citit).toHaveLength(15);
    expect(EN2_POINTS.mate).toHaveLength(18);
    for (const kind of EN2_KINDS) {
      expect(EN2_POINTS[kind].reduce((a, b) => a + b, 0), kind).toBe(100);
      for (const v of SEEDS) {
        const t = en2Test(kind, v);
        expect(t.items.map((i) => i.points), `${kind} ${v}`).toEqual(EN2_POINTS[kind]);
        expect(t.items.map((i) => i.n)).toEqual(t.items.map((_, k) => k + 1));
        for (const i of t.items) {
          expect(i.task.length, `${kind} ${v} ${i.n}`).toBeGreaterThan(0);
          expect(i.answer.trim(), `${kind} ${v} ${i.n}`).not.toBe('');
          expect(i.scoring.trim(), `${kind} ${v} ${i.n}`).not.toBe('');
        }
      }
    }
  });

  it('Scris: the transcription first (31p.), then the word items of the model', () => {
    const t = en2Test('scris', 1);
    expect(t.items[0].body.map((b) => b.t)).toEqual(['passage', 'rows', 'checklist']);
    expect(t.items.filter((i) => i.task[0].startsWith('Înlocuiește'))).toHaveLength(4);
    expect(t.items.filter((i) => i.task[0].startsWith('Alege forma corectă'))).toHaveLength(4);
    expect(t.items.filter((i) => i.task[0].startsWith('Scrie semnele de punctuație'))).toHaveLength(2);
    expect(t.items.filter((i) => i.task[0].startsWith('Desparte în silabe'))).toHaveLength(1);
  });

  it('Citit: the text before the items, on its own page; 5 items to circle', () => {
    const t = en2Test('citit', 1);
    expect(t.intro[0].t).toBe('passage');
    expect(t.introOwnPage).toBe(true);
    expect(bodies(t, 'mc')).toHaveLength(5);
    expect(t.items[0].body[0]).toMatchObject({ t: 'table', head: ['Titlul textului', 'Autorul textului'] });
  });

  it('Matematică: the story with a table of four numbers, two environment questions', () => {
    for (const v of SEEDS) {
      const t = en2Test('mate', v);
      const table = t.intro.find((b) => b.t === 'datatable');
      expect(table && table.t === 'datatable' && table.values.length).toBe(4);
      const env = t.items.filter((i) => ENV_QUESTIONS.some((q) => q.q === i.context));
      expect(env.map((i) => i.n), String(v)).toEqual([1, 5]);
    }
  });
});

describe('EN II: the banks of texts and items', () => {
  it('has at least 8 original texts for each test, of the length of the official ones', () => {
    expect(SCRIS_SETS.length).toBeGreaterThanOrEqual(8);
    expect(CITIT_SETS.length).toBeGreaterThanOrEqual(8);
    expect(MATE_THEMES.length).toBeGreaterThanOrEqual(8);
    for (const s of SCRIS_SETS) {
      const n = words(s.paragraphs.join(' '));
      expect(n, s.paragraphs[0]).toBeGreaterThanOrEqual(30);
      expect(n, s.paragraphs[0]).toBeLessThanOrEqual(60);
      // a line of dialogue to copy, with its dash
      expect(s.paragraphs.some((p) => p.startsWith('– ')), s.paragraphs[0]).toBe(true);
    }
    for (const s of CITIT_SETS) {
      const n = words(s.paragraphs.join(' '));
      expect(n, s.title).toBeGreaterThanOrEqual(80);
      expect(n, s.title).toBeLessThanOrEqual(150);
    }
    expect(new Set(CITIT_SETS.map((s) => s.title)).size).toBe(CITIT_SETS.length);
    expect(new Set(MATE_THEMES.map((s) => s.title)).size).toBe(MATE_THEMES.length);
  });

  it('every underlined word is in its sentence, every choice has two different forms', () => {
    for (const s of SCRIS_SETS) {
      for (const w of [...s.syn, ...s.ant]) expect(w.s, w.s).toMatch(/_[^_]+_/);
      expect(s.syll.s.match(/_[^_]+_/g), s.syll.s).toHaveLength(2);
      expect(s.syll.answer.split(', '), s.syll.s).toHaveLength(2);
      expect((s.dialog.lines.join('').match(/\[\]/g) ?? []).length).toBe(s.dialog.signs.length);
      expect((s.enumeration.match(/\[\]/g) ?? []).length).toBe(2);
    }
    for (const f of [...FORMS_MB, ...FORMS_HYPHEN, ...FORMS_GROUPS, ...FORMS_ORTO]) {
      expect(f.s, f.s).toContain('{}');
      expect(f.right).not.toBe(f.wrong);
    }
  });

  it('every reading text answers its questions: the gaps and the choices come from the text', () => {
    for (const s of CITIT_SETS) {
      const text = s.paragraphs.join(' ');
      for (const gap of [s.q4, s.q11]) {
        const filled = gap.answers.split('; ');
        expect(filled, gap.text).toHaveLength((gap.text.match(/\{_\}/g) ?? []).length);
        let k = 0;
        const sentence = gap.text.replace(/\{_\}/g, () => filled[k++]);
        expect(text.toLocaleLowerCase('ro'), `${s.title}: ${sentence}`).toContain(sentence.replace(/^– /, '').replace(/\.$/, '').toLocaleLowerCase('ro'));
      }
      for (const q of [s.q2, s.q5, s.q6, s.q10, s.q13]) {
        expect(q.wrong, q.q).toHaveLength(3);
        expect(new Set([q.right, ...q.wrong]).size, q.q).toBe(4);
      }
      expect(s.q8).toHaveLength(3);
    }
  });

  it('writes Romanian with ș and ț (comma below), never with a cedilla', () => {
    const all = JSON.stringify([SCRIS_SETS, CITIT_SETS, FORMS_MB, FORMS_HYPHEN, FORMS_GROUPS, FORMS_ORTO, ENV_QUESTIONS]) + EN2_KINDS.map((k) => JSON.stringify(en2Test(k, 3))).join('');
    expect(all).not.toMatch(/[şţŞŢ]/);
  });
});

describe('EN II: variants', () => {
  it('the same seed gives the same test, page for page', () => {
    for (const kind of EN2_KINDS) {
      expect(en2Test(kind, 7)).toEqual(en2Test(kind, 7));
      expect(pagesOf(kind, 7).map((p) => pageToSvg(p))).toEqual(pagesOf(kind, 7).map((p) => pageToSvg(p)));
    }
  });

  it('another variant is another test: another text or story, other numbers', () => {
    for (const kind of EN2_KINDS) {
      const seen = new Set(SEEDS.map((v) => JSON.stringify(en2Test(kind, v).items)));
      expect(seen.size, kind).toBe(SEEDS.length);
      // consecutive variants never repeat the text (Scris, Citit) or the story (Matematică)
      for (const v of SEEDS) expect(en2Test(kind, v).source, `${kind} ${v}`).not.toBe(en2Test(kind, v + 1).source);
    }
  });

  it('the free plan prints the first variant; the full plan the chosen one', () => {
    for (const kind of EN2_KINDS) {
      const first = pagesOf(kind, 1, 'free').map((p) => pageToSvg(p));
      expect(pagesOf(kind, 5, 'free').map((p) => pageToSvg(p))).toEqual(first);
      expect(pagesOf(kind, 5, 'full').map((p) => pageToSvg(p))).not.toEqual(pagesOf(kind, 1, 'full').map((p) => pageToSvg(p)));
    }
  });
});

describe('EN II: the barem matches the items', () => {
  it('the answer of every item to circle is the option under its letter', () => {
    for (const kind of EN2_KINDS)
      for (const v of SEEDS)
        for (const { item, b } of bodies(en2Test(kind, v), 'mc')) {
          if (b.t !== 'mc') continue;
          const m = item.answer.match(/^([A-D])\. (.*)$/);
          expect(m, `${kind} ${v} ${item.n}: ${item.answer}`).not.toBeNull();
          const option = b.options[LETTERS.indexOf(m![1])];
          if (item.body.some((x) => x.t === 'pattern')) continue;
          expect(option, `${kind} ${v} ${item.n}`).toBe(m![2]);
        }
  });

  it('the punctuation answers put a sign in every box', () => {
    for (const v of SEEDS)
      for (const { item, b } of bodies(en2Test('scris', v), 'punct')) {
        if (b.t !== 'punct') continue;
        expect(item.answer, item.answer).not.toContain('[]');
        expect(item.answer.length).toBeGreaterThan(b.lines.join('').replace(/\[\]/g, '').length);
      }
  });

  it('the math answers are right: the sum, the comparison, the neighbours, the checks, the groups, the money', () => {
    for (const v of SEEDS) {
      const t = en2Test('mate', v);
      const table = t.intro.find((b) => b.t === 'datatable');
      const values = table && table.t === 'datatable' ? table.values.map(Number) : [];
      const it = (n: number) => t.items[n - 1];
      // 2: the sign
      const cmp = it(2).body[0];
      if (cmp.t === 'compare') expect(it(2).answer).toBe(`${cmp.a} ${cmp.a < cmp.b ? '<' : '>'} ${cmp.b}`);
      // 3: the sum of the table
      expect(it(3).answer).toBe(`${values.join(' + ')} = ${values.reduce((a, b) => a + b, 0)}`);
      expect(values.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(1000);
      // 4: the neighbours of a number of the table
      const nb = it(4).answer.match(/(\d+) și (\d+)/)!;
      expect(Number(nb[2]) - Number(nb[1])).toBe(2);
      expect(values).toContain(Number(nb[1]) + 1);
      // 6 and 14: the check by the inverse operation, with the right conclusion
      const add = it(6).context!.match(/(\d+)\s\+\s(\d+)\s=\s(\d+)/)!.slice(1).map(Number);
      expect(it(6).answer.includes('a calculat corect'), String(v)).toBe(add[0] + add[1] === add[2]);
      const sub = it(14).context!.match(/(\d+)\s−\s(\d+)\s=\s(\d+)/)!.slice(1).map(Number);
      expect(it(14).answer.includes('a calculat corect'), String(v)).toBe(sub[0] - sub[1] === sub[2]);
      // 7: repeated addition = the picture
      const g = it(7).body[0];
      if (g.t === 'groups') expect(it(7).answer).toContain(`= ${g.k * g.g}`);
      // 9: as many subtractions as the answer says
      const nSub = (it(9).answer.match(/ − /g) ?? []).length;
      expect(it(9).answer).toContain(`de ${nSub} ori`);
      // 18: the cost and the comparison
      const money = Number(it(18).context!.match(/are (\d+) (de )?lei/)![1]);
      const cost = Number(it(18).answer.match(/= (\d+) lei/)![1]);
      expect(it(18).answer.startsWith(cost <= money ? 'Da' : 'Nu'), String(v)).toBe(true);
      expect(money).toBeLessThanOrEqual(100);
    }
  });

  it('prints one barem row per item, the barem after the test, on pages marked for the adult', () => {
    for (const kind of EN2_KINDS) {
      const pages = pagesOf(kind, 4);
      const key = pages.filter((p) => p.answerKey);
      expect(key.length, kind).toBeGreaterThan(0);
      expect(pages.findIndex((p) => p.answerKey)).toBe(pages.length - key.length);
      const texts = key.flatMap((p) => flattenOps(p.ops).filter((o) => o.t === 'text').map((o) => (o.t === 'text' ? o.text : '')));
      const t = en2Test(kind, 4);
      for (const i of t.items) expect(texts, `${kind} ${i.n}`).toContain(String(i.n));
      expect(texts.join(' ')).toContain('Insuficient');
      expect(texts.join(' ')).toContain('Foarte bine');
      // the pupil's pages: a score table for every item and the total
      const pupil = pages.filter((p) => !p.answerKey).flatMap((p) => flattenOps(p.ops)).filter((o) => o.t === 'text').map((o) => (o.t === 'text' ? o.text : ''));
      expect(pupil.filter((x) => x === 'Nu se completează de către elev'), kind).toHaveLength(t.items.length);
      expect(pupil).toContain('Punctaj total obținut');
      // without „Pagină cu răspunsuri”, the pupil's pages only
      expect(pagesOf(kind, 4, 'full', { mathAnswers: false }).length).toBe(pages.length - key.length);
    }
  });
});

/** The ink box of an op; texts measured with Nunito Bold, the regular ones 3 % narrower (as en2-pages.ts places them). */
function inkBox(o: ReturnType<typeof flattenOps>[number]): { x0: number; y0: number; x1: number; y1: number } | null {
  switch (o.t) {
    case 'text': {
      const w = textW(o.text, o.size) * (o.weight === 'bold' ? 1 : 0.97);
      const x0 = o.align === 'center' ? o.x - w / 2 : o.align === 'right' ? o.x - w : o.x;
      return { x0, y0: o.y - o.size * 0.8, x1: x0 + w, y1: o.y + o.size * 0.25 };
    }
    case 'rect':
      return { x0: o.x, y0: o.y, x1: o.x + o.w, y1: o.y + o.h };
    case 'line':
      return { x0: Math.min(o.x1, o.x2), y0: Math.min(o.y1, o.y2), x1: Math.max(o.x1, o.x2), y1: Math.max(o.y1, o.y2) };
    case 'circle':
      return { x0: o.cx - o.r, y0: o.cy - o.r, x1: o.cx + o.r, y1: o.cy + o.r };
    case 'polygon':
      return { x0: Math.min(...o.points.map((p) => p.x)), y0: Math.min(...o.points.map((p) => p.y)), x1: Math.max(...o.points.map((p) => p.x)), y1: Math.max(...o.points.map((p) => p.y)) };
    case 'path': {
      const pts = o.subpaths.flatMap((sp) => flattenSubpath(sp));
      return { x0: Math.min(...pts.map((p) => p.x)), y0: Math.min(...pts.map((p) => p.y)), x1: Math.max(...pts.map((p) => p.x)), y1: Math.max(...pts.map((p) => p.y)) };
    }
  }
}

describe('EN II: nothing runs off the page', () => {
  it('every page keeps its content inside the margins and above the footer, in every variant, on both plans', () => {
    for (const kind of EN2_KINDS)
      for (const v of SEEDS)
        for (const tier of ['full', 'free'] as Tier[]) {
          const pages = pagesOf(kind, v, tier, v % 3 === 0 ? { childName: 'Ana-Maria Constantinescu' } : {});
          expect(pages.filter((p) => !p.answerKey).length, `${kind} ${v}`).toBeLessThanOrEqual(8);
          pages.forEach((p, pi) => {
            expect(p.width).toBe(W);
            for (const o of flattenOps(p.ops)) {
              const b = inkBox(o);
              if (!b) continue;
              const what = `${kind} v${v} ${tier} p${pi + 1}: ${o.t === 'text' ? o.text : o.t} [${b.x0.toFixed(1)}, ${b.y0.toFixed(1)} – ${b.x1.toFixed(1)}, ${b.y1.toFixed(1)}]`;
              expect(b.x0 >= 10 && b.x1 <= W - 10 && b.y0 >= 9, what).toBe(true);
              // the footer band (its line at H − 15) holds only the footer
              const footerText = o.t === 'text' && o.y >= H - 15;
              if (!footerText && !(o.t === 'line' && o.y1 === H - 15)) expect(b.y1 <= H - 16, what).toBe(true);
            }
          });
        }
  });

  it('no line of text overlaps another one', () => {
    for (const kind of EN2_KINDS)
      for (const v of [1, 2, 3, 8, 9, 13]) {
        pagesOf(kind, v).forEach((p, pi) => {
          const texts = flattenOps(p.ops).filter((o) => o.t === 'text').map((o) => ({ o, b: inkBox(o)! }));
          for (let i = 0; i < texts.length; i++)
            for (let j = i + 1; j < texts.length; j++) {
              const a = texts[i].b, b = texts[j].b;
              const overlap = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.8 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.8;
              const ta = texts[i].o.t === 'text' ? texts[i].o.text : '', tb = texts[j].o.t === 'text' ? texts[j].o.text : '';
              expect(overlap, `${kind} v${v} p${pi + 1}: „${ta}” / „${tb}”`).toBe(false);
            }
        });
      }
  });
});

describe('EN II in the generator, the catalogue and the presets', () => {
  it('is a game item of clasa a II-a, free in its first variant, with other variants', () => {
    for (const kind of EN2_KINDS) {
      const item = `en2:${kind}`;
      expect(isActivityItem(item)).toBe(true);
      expect(itemFitsCategory(item, 'games')).toBe(true);
      expect(sanitizeConfig(config(kind)).selectedItems).toEqual([item]);
      expect(isItemAllowed(item, 'games', 'free')).toBe(true);
      expect(hasVariants(item)).toBe(true);
      expect(activityLabel(item)).toMatch(/^Test EN II: /);
    }
    expect(itemFitsCategory('en2:engleza', 'games')).toBe(false);
  });

  it('has a ready-made sheet for each test, for clasa a II-a only, listed in „Caută fișe” with answers', () => {
    for (const kind of EN2_KINDS) {
      const preset = SHEET_PRESETS.find((p) => p.config.selectedItems?.[0] === `en2:${kind}`);
      expect(preset, kind).toBeDefined();
      expect(preset!.levels).toEqual(['II']);
      expect(preset!.config.mathAnswers).toBe(true);
      const entry = catalog().find((e) => e.item === `games:en2:${kind}` || e.id.endsWith(`en2:${kind}`));
      expect(entry, kind).toBeDefined();
      expect(entry!.levels).toEqual(['II']);
      expect(entry!.free).toBe(true);
      expect(entry!.answers).toBe(true);
      expect(entry!.family).toBe('Evaluarea Națională, clasa a II-a');
      expect(entry!.subject).toBe(kind === 'mate' ? 'matematica' : 'romana');
    }
  });
});
