import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import { ExprError, compare, evaluate, numbersIn, solve, solveSymbols, tokenize } from '@/lib/din-poza/expr';
import {
  DAYS, arrangeRepro, balancedLetters, cleanFrame, cleanItem, cleanReproTest, hasBrand, numberLimit, reproTotal, settleSubject, verifyMath, type ReproTest,
} from '@/lib/worksheet/repro-test';
import { CHECK_PROMPT, REPRO_PROMPT, contained, isCopy, parseRepro, readCheck, reproRequestBody, similarity } from '@/lib/din-poza/repro';
import { handleDinPoza, type PhotoDeps, type PhotoResult } from '@/lib/din-poza/handler';
import { createPhotoLimiter } from '@/lib/din-poza/rate-limit';
import type { PhotoCatalog } from '@/lib/din-poza/catalog-list';
import { CHECK_NOTE, buildTestPages, testKeySection, testPlan, testTitle } from '@/lib/worksheet/test-pages';
import { MIX_ITEM, type MixTopic } from '@/lib/worksheet/mix-sets';
import { buildWorksheetPages, buildWorksheetSheet } from '@/lib/worksheet/layout';
import { buildVariantSheet } from '@/lib/clasa/class-variants';
import { answersInstruction } from '@/lib/worksheet/answer-key';
import { sanitizeConfig } from '@/stores/sanitize-config';
import type { PageOps } from '@/lib/glyphs/types';
import { COMPER_ANSWER, COMPER_ITEMS, COMPER_SOURCE, ENV_ITEM } from './din-poza-repro-fixture';

const texts = (p: PageOps) => p.ops.filter((o) => o.t === 'text').map((o) => (o.t === 'text' ? o.text : ''));
const throwsExpr = (f: () => unknown) => expect(f).toThrow(ExprError);

// ───────────────────────── the calculator ─────────────────────────

describe('the calculator: whole numbers, + − × :, parentheses, one unknown; never code', () => {
  it('computes', () => {
    expect(evaluate('28-2-3-2')).toBe(21);
    expect(evaluate('28 − 2 − 3 − 2')).toBe(21);
    expect(evaluate('2*(14+1)')).toBe(30);
    expect(evaluate('2 × [3 + 4] : 7')).toBe(2);
    expect(evaluate('100 : 4 : 5')).toBe(5);
    expect(evaluate('-3 + 10')).toBe(7);
    expect(evaluate('7 : 2 * 2')).toBe(7);
  });

  it('solves one unknown of degree one', () => {
    expect(solve('x+x=24')).toBe(12);
    expect(solve('18+x=45-20')).toBe(7);
    expect(solve('x : 2 = 6')).toBe(12);
    expect(solve('3*(x-2)=12')).toBe(6);
    expect(solve('■+■=12', '■')).toBe(6);
    throwsExpr(() => solve('x*x=4'));
    throwsExpr(() => solve('2+2=4'));
    throwsExpr(() => solve('x+1=2=3'));
    throwsExpr(() => solve('2*x=5'));
    throwsExpr(() => solve('12 : x = 3'));
  });

  it('compares and solves equalities with drawings in order', () => {
    expect(compare('25+13', '50-12')).toBe('=');
    expect(compare('9', '10')).toBe('<');
    expect(solveSymbols(['■ + ■ = 16', '■ + ▲ = 13'], '▲')).toEqual({ values: { '■': 8, '▲': 5 }, answer: 5 });
    expect(solveSymbols(['□+□=10', '□+△=8', '△+○=10'], '○ - □').answer).toBe(2);
    throwsExpr(() => solveSymbols(['■ + ▲ = 13'], '▲'));
    throwsExpr(() => solveSymbols(['■ + ■ = 16'], '▲'));
    throwsExpr(() => solveSymbols(['■ + ■ = 16', '■ + ▲ = 3'], '▲'));
  });

  it('refuses anything that is not arithmetic: no code runs, whatever the text', () => {
    const before = Object.keys(globalThis).length;
    const evil = [
      'process.exit(1)', 'constructor.constructor("return process")()', '1;alert(1)', '__proto__', 'eval("2+2")', '`${1}`',
      '2**3', 'Math.max(1,2)', '1e9', '0x10', 'require("fs")', '1+1 // x', 'x', '((((((((((((((1))))))))))))))', '9'.repeat(20),
      '1/0', '5 : 0', `${'1+'.repeat(100)}1`, '', '+', '()', '2(3)', 'NaN', 'Infinity', 'null', 'âĂ', '<script>',
    ];
    for (const e of evil) throwsExpr(() => evaluate(e));
    throwsExpr(() => evaluate(null as unknown as string));
    throwsExpr(() => tokenize('x+1', undefined));
    expect(Object.keys(globalThis).length).toBe(before);
  });

  it('reads the numbers of a text, not the ordinals', () => {
    expect(numbersIn('Ana are 12 mere și 5 pere.')).toEqual([12, 5]);
    expect(numbersIn('al 3-lea copil are 7 ani')).toEqual([7]);
    expect(numbersIn('a 2-a zi, 123-lea')).toEqual([]);
  });
});

// ───────────────────────── the shape ─────────────────────────

const FRAME = { sections: [{ title: 'Standard', points: 5 }], optionsCount: 4 as const };

describe('the shape of the answer, strictly', () => {
  it('the frame: a known subject, a class, sections with points, 3 or 4 answers', () => {
    const ok = cleanFrame(COMPER_ANSWER)!;
    expect(ok).toMatchObject({ subject: 'Matematică', level: 'I', optionsCount: 4, letterStyle: 'upper', oficiu: 0, maxNumber: 31 });
    expect(ok.sections).toEqual([{ title: 'Standard', points: 5 }, { title: 'Excelență', points: 10 }]);
    expect(cleanFrame({ ...COMPER_ANSWER, subject: 'Astrologie' })).toBeNull();
    expect(cleanFrame({ ...COMPER_ANSWER, optionsCount: 5 })).toBeNull();
    expect(cleanFrame({ ...COMPER_ANSWER, sections: [] })).toBeNull();
    expect(cleanFrame({ ...COMPER_ANSWER, sections: [{ title: 'Standard', points: 500 }] })).toBeNull();
    expect(cleanFrame({ ...COMPER_ANSWER, sections: [{ title: '<b>x</b>', points: 5 }] })).toBeNull();
    expect(cleanFrame({ ...COMPER_ANSWER, level: 'X' })).toBeNull();
    expect(cleanFrame({ ...COMPER_ANSWER, level: 'X' }, 'II')!.level).toBe('II');
    expect(cleanFrame({ ...COMPER_ANSWER, oficiu: 10 })!.oficiu).toBe(10);
    expect(cleanFrame([])).toBeNull();
    expect(cleanFrame('{"subject":"Matematică"}')).toBeNull();
  });

  it('an item: plain text, the right number of distinct answers, a right one, a known calculation', () => {
    const base = COMPER_ITEMS[0];
    expect('item' in cleanItem(base, FRAME)).toBe(true);
    const bad = (patch: Record<string, unknown>) => expect('reason' in cleanItem({ ...base, ...patch }, FRAME), JSON.stringify(patch)).toBe(true);
    bad({ options: ['70', '72', '71'] });
    bad({ options: ['70', '72', '72', '74'] });
    bad({ options: ['70', '72', ' 72 ', '74'] });
    bad({ correct: 4 });
    bad({ correct: '1' });
    bad({ section: 3 });
    bad({ question: '<img src=x onerror=alert(1)>' });
    bad({ question: 'Elsa are 3 mere și 4 pere. Câte fructe are?' });
    bad({ math: { expr: 'process.exit()' , solve: 'y' } });
    bad({ math: { kind: 'magic' } });
    // a comparison keeps its three signs in a test of four answers
    expect('item' in cleanItem(COMPER_ITEMS[6], FRAME)).toBe(true);
  });

  it('characters of a brand are refused, ordinary names pass', () => {
    expect(hasBrand('Rapunzel are 5 flori')).toBe(true);
    expect(hasBrand('Spider-Man urcă')).toBe(true);
    expect(hasBrand('Ana și Mihai au 5 flori')).toBe(false);
    expect(hasBrand('Mariana are mere')).toBe(false);
  });
});

// ───────────────────────── wrong items ─────────────────────────

describe('every calculation solved by our code: a wrong item is dropped', () => {
  const v = (patch: Record<string, unknown>, i = 0) => verifyMath({ ...(COMPER_ITEMS[i] as Record<string, unknown>), ...patch } as never, 100);
  it('every item of the contest test is right', () => {
    COMPER_ITEMS.filter((it) => it.math).forEach((it) => expect(verifyMath(it as never, 100), it.question).toEqual({ ok: true }));
  });
  it('the answer marked is the one computed', () => {
    expect(v({ correct: 0 })).toMatchObject({ ok: false, reason: 'răspunsul marcat e greșit' });
    expect(v({ correct: 0 }, 2)).toMatchObject({ ok: false });
    expect(v({ correct: 2 }, 6)).toEqual({ ok: true });
    expect(v({ correct: 1 }, 6)).toMatchObject({ ok: false });
  });
  it('exactly one right answer', () => {
    expect(v({ options: ['28', '28 de bile', '27', '30'] })).toMatchObject({ ok: false, reason: 'mai multe variante corecte' });
    expect(v({ options: ['26', '29', '27', '30'] })).toMatchObject({ ok: false, reason: 'nicio variantă corectă' });
    expect(v({ options: ['24', '37', '57', '90'] }, 7)).toMatchObject({ ok: false });
    expect(v({ options: ['joi', 'duminică', 'Duminica', 'luni'] }, 2)).toMatchObject({ ok: false });
  });
  it('the numbers of the class, and the question’s numbers in the calculation', () => {
    expect(v({ question: 'Suma vecinilor numărului 136 este:', math: { expr: '(136-1)+(136+1)' }, options: ['270', '272', '271', '274'] })).toMatchObject({ ok: false, reason: 'număr peste domeniul clasei' });
    expect(v({ question: 'Suma vecinilor numărului 37 este:' })).toMatchObject({ ok: false, reason: 'numerele întrebării nu sunt în calcul' });
    // 17 at „4 + ? = 11” is out of place but still a number of the class: the prompt asks for close answers
    expect(verifyMath({ question: 'Ce număr lipsește? 4 + … = 11', options: ['7', '17', '6', '8'], correct: 0, math: { expr: '4+x=11', solve: 'x' } }, 100)).toEqual({ ok: true });
    expect(verifyMath({ question: 'Ce număr lipsește? 4 + … = 11', options: ['7', '17', '6', '-8'], correct: 0, math: { expr: '4+x=11', solve: 'x' } }, 10)).toMatchObject({ ok: false });
  });
  it('an equality with drawings must be written in the question as solved', () => {
    expect(v({ question: 'Cât valorează ▲?' }, 12)).toMatchObject({ ok: false, reason: 'egalitățile nu sunt în întrebare' });
  });
  it('the days of the week: yesterday, today, tomorrow, the day after, days more', () => {
    const day = (d: string, known: string, ask: string, plus = 0) => {
      const options = [...DAYS].slice(0, 7);
      const k = options.findIndex((o) => verifyMath({ question: 'Ce zi?', options, correct: options.indexOf(o), math: { kind: 'days', day: d, known, ask, plus } }, 100).ok);
      return options[k];
    };
    expect(day('joi', 'ieri', 'poimâine')).toBe('duminică');
    expect(day('luni', 'azi', 'ieri')).toBe('duminică');
    expect(day('marți', 'azi', 'azi', 9)).toBe('joi');
    expect(day('sâmbătă', 'maine', 'alaltaieri')).toBe('miercuri');
  });
  it('a model test with wrong and copied items: those are dropped, the rest kept', () => {
    const items = [
      ...COMPER_ITEMS,
      { ...COMPER_ITEMS[0], question: 'Suma vecinilor numărului 16 este:', math: { expr: '(16-1)+(16+1)' }, options: ['30', '32', '31', '34'], correct: 0 },
      { ...COMPER_ITEMS[5], question: 'Care este suma vecinilor numărului 28?', math: { expr: '(28-1)+(28+1)' }, options: ['56', '55', '57', '58'], correct: 0 },
    ];
    const parsed = parseRepro(JSON.stringify({ ...COMPER_ANSWER, items }), 'I', 7);
    expect(parsed.test!.items).toHaveLength(COMPER_ITEMS.length);
    expect(parsed.dropped).toEqual({ 'răspunsul marcat e greșit': 1, copiat: 1 });
    expect(parsed.unchecked).toEqual([]);
  });
});

// ───────────────────────── the coordinator's review of the first ComPer render ─────────────────────────

describe('the subject of the photo, exactly: no item of another subject', () => {
  const withEnv = (patch: Record<string, unknown> = {}) => ({ ...COMPER_ANSWER, items: [...COMPER_ITEMS.slice(0, 9), ENV_ITEM, ...COMPER_ITEMS.slice(10)], ...patch });
  it('„Matematică și explorarea mediului” on a photo of mathematics only → „Matematică”, the environment item out', () => {
    const p = parseRepro(JSON.stringify(withEnv({ subject: 'Matematică și explorarea mediului' })), 'I', 3);
    expect(p.test!.subject).toBe('Matematică');
    expect(p.test!.items.every((it) => it.math)).toBe(true);
    expect(p.test!.items).toHaveLength(14);
    expect(p.dropped).toEqual({ 'altă materie': 1 });
    expect(p.unchecked).toEqual([]);
  });
  it('„Matematică”: every item without a calculation is dropped', () => {
    const p = parseRepro(JSON.stringify(withEnv()), 'I', 3);
    expect(p.test!.subject).toBe('Matematică');
    expect(p.test!.items.some((it) => !it.math)).toBe(false);
  });
  it('kept only when the photo really has environment items (its requirements say so)', () => {
    const p = parseRepro(JSON.stringify(withEnv({ subject: 'Matematică și explorarea mediului', source: [...COMPER_SOURCE, 'Încercuiește animalele domestice'] })), 'I', 3);
    expect(p.test!.subject).toBe('Matematică și explorarea mediului');
    expect(p.unchecked).toEqual([9]);
    // a saved configuration: no environment item left → „Matematică”
    expect(settleSubject({ subject: 'Matematică și explorarea mediului' as const }, p.test!.items.filter((it) => it.math)).frame.subject).toBe('Matematică');
    expect(cleanReproTest({ ...p.test, items: p.test!.items.filter((it) => it.math) })!.subject).toBe('Matematică');
  });
});

describe('the range of the numbers of the photo', () => {
  it('max(maxNumber × 1,2; maxNumber + 5), never beyond the class', () => {
    expect(numberLimit({ level: 'I', maxNumber: 31 })).toBe(38);
    expect(numberLimit({ level: 'I', maxNumber: 10 })).toBe(15);
    expect(numberLimit({ level: 'I', maxNumber: 95 })).toBe(100);
    expect(numberLimit({ level: 'I' })).toBe(100);
    expect(numberLimit({ level: 'II', maxNumber: 500 })).toBe(600);
  });
  it('items with numbers beyond it are dropped (the first render had 47, 60, 85–99 for a photo up to 31)', () => {
    const big = [
      { ...COMPER_ITEMS[0], question: 'Suma vecinilor numărului 36 este:', math: { expr: '(36-1)+(36+1)' }, options: ['70', '72', '71', '74'], correct: 1 },
      { ...COMPER_ITEMS[8], question: 'Vecinii numărului 60 sunt:', math: { kind: 'neighbors', n: 60 }, options: ['59 și 61', '58 și 62', '60 și 61', '59 și 60'], correct: 0 },
      { ...COMPER_ITEMS[14], question: 'Câte numere sunt de la 85 la 99, inclusiv acestea?', math: { kind: 'count', from: 85, to: 99, filter: 'all', inclusive: true } },
    ];
    const p = parseRepro(JSON.stringify({ ...COMPER_ANSWER, items: [...COMPER_ITEMS, ...big] }), 'I', 3);
    expect(p.test!.items).toHaveLength(15);
    expect(p.dropped).toEqual({ 'număr peste domeniul clasei': 3 });
    // without maxNumber: the class's range
    expect(parseRepro(JSON.stringify({ ...COMPER_ANSWER, maxNumber: undefined, items: [...COMPER_ITEMS, ...big] }), 'I', 3).test!.items).toHaveLength(18);
    // every number of the ComPer test is in the photo's range
    const t = parseRepro(JSON.stringify(COMPER_ANSWER), 'I', 3).test!;
    expect(Math.max(...t.items.flatMap((it) => [...numbersIn(it.question), ...it.options.flatMap(numbersIn)]))).toBeLessThanOrEqual(38);
  });
  it('the prompt asks for maxNumber and the photo’s range', () => {
    expect(REPRO_PROMPT).toContain('"maxNumber"');
    expect(REPRO_PROMPT).toContain('Domeniul numerelor');
  });
});

describe('„între” without its ends is refused', () => {
  const count = (question: string, inclusive: boolean) =>
    verifyMath({ question, options: ['4', '5', '3', '6'], correct: inclusive ? 1 : 0, math: { kind: 'count', from: 21, to: 30, filter: 'odd', inclusive } }, 100);
  it('the ends said: from … to (counted) or greater than … and smaller than … (not counted)', () => {
    expect(count('Câte numere impare sunt între 21 și 30?', false)).toMatchObject({ ok: false, reason: '„între” fără capete' });
    expect(count('Câte numere impare sunt între 21 și 30?', true)).toMatchObject({ ok: false });
    expect(count('Câte numere impare sunt de la 21 la 30?', true)).toEqual({ ok: true });
    expect(count('Câte numere impare sunt de la 21 până la 30?', true)).toEqual({ ok: true });
    expect(count('Câte numere impare sunt mai mari decât 21 și mai mici decât 30?', false)).toEqual({ ok: true });
    // the words must match how it is counted
    expect(count('Câte numere impare sunt de la 21 la 30?', false)).toMatchObject({ ok: false, reason: 'capetele intervalului nu sunt spuse' });
    expect(count('Câte numere impare sunt mai mari decât 21 și mai mici decât 30?', true)).toMatchObject({ ok: false });
  });
  it('any question of counting with „între” and no ends; „Ce semn pui între…” is fine', () => {
    expect(verifyMath({ question: 'Câte numere sunt între 3 și 9?', options: ['5', '6', '7', '4'], correct: 0, math: { expr: '9-3-1' } }, 100)).toMatchObject({ ok: false, reason: '„între” fără capete' });
    expect(verifyMath(COMPER_ITEMS[6] as never, 100)).toEqual({ ok: true });
    expect(REPRO_PROMPT).toContain('nu scrie „între”');
  });
});

// ───────────────────────── anti-copy ─────────────────────────

describe('anti-copy: no item close to a requirement of the photo', () => {
  it('the word 3-grams', () => {
    expect(similarity('Care este suma vecinilor numărului 28?', 'Care este suma vecinilor numărului 28')).toBe(1);
    expect(similarity('Care este suma vecinilor numărului 36?', 'Care este suma vecinilor numărului 28')).toBeGreaterThan(0.5);
    expect(similarity('Suma vecinilor numărului 36 este:', 'Care este suma vecinilor numărului 28')).toBeLessThanOrEqual(0.5);
    expect(similarity('Cât face?', 'Cât face?')).toBe(0);
    expect(isCopy('Câte numere impare sunt cuprinse între 10 și 20?', COMPER_SOURCE)).toBe(true);
    expect(isCopy('Câte numere impare sunt între 21 și 30?', COMPER_SOURCE)).toBe(false);
    expect(contained('Ana avea 30 de bomboane a dat 5 colegei', 'Într-o zi, Ana avea 30 de bomboane și a dat 5 colegei ei.')).toBeGreaterThan(0.5);
  });
  it('a story copied from the photo: no test', () => {
    const story = { title: 'Bomboanele', text: 'Într-o zi frumoasă, Ana avea 30 de bomboane, a dat 5 colegei și s-a bucurat mult de prietenia lor.' };
    expect(parseRepro(JSON.stringify({ ...COMPER_ANSWER, story }), 'I', 1).test).toBeNull();
    const fresh = { title: 'La bibliotecă', text: 'Radu merge la bibliotecă împreună cu sora lui. Acolo citesc o carte despre stele și planete.' };
    expect(parseRepro(JSON.stringify({ ...COMPER_ANSWER, story: fresh }), 'I', 1).test!.story).toEqual(fresh);
  });
});

// ───────────────────────── the letters ─────────────────────────

describe('the order of the answers: the right letters even, never three alike in a row, another order per seed', () => {
  it('balancedLetters', () => {
    for (let seed = 1; seed <= 300; seed++) {
      for (const sizes of [Array(15).fill(4), Array(9).fill(3), [4, 4, 3, 4, 4, 3, 4, 4, 4, 4, 4, 4]]) {
        const at = balancedLetters(sizes, seed);
        at.forEach((a, i) => expect(a).toBeLessThan(sizes[i]));
        for (let i = 2; i < at.length; i++) expect(at[i] === at[i - 1] && at[i] === at[i - 2]).toBe(false);
        const k = Math.max(...sizes);
        const counts = Array.from({ length: k }, (_, l) => at.filter((x) => x === l).length);
        if (sizes.every((s) => s === k)) expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
      }
    }
    expect(balancedLetters(Array(15).fill(4), 1)).not.toEqual(balancedLetters(Array(15).fill(4), 2));
  });

  it('the old test from our topics: the right letters even too', () => {
    const cfg = { ...DEFAULT_CONFIG, category: 'games', selectedItems: [MIX_ITEM], curriculumLevel: 'I', mathAnswers: true, mixFormat: 'test', mixTopics: [{ t: 'vecini', range: 100 }, { t: 'pare', range: 100 }, { t: 'adunari', range: 100 }, { t: 'probleme', range: 100 }] } as WorksheetConfig;
    for (let v = 1; v <= 40; v++) {
      const at = testPlan(cfg, v).items.map((it) => it.answer);
      const counts = [0, 1, 2].map((l) => at.filter((x) => x === l).length);
      expect(Math.max(...counts) - Math.min(...counts), at.join()).toBeLessThanOrEqual(1);
      for (let i = 2; i < at.length; i++) expect(at[i] === at[i - 1] && at[i] === at[i - 2]).toBe(false);
    }
  });
});

// ───────────────────────── the old test: title, repeats, distractors ─────────────────────────

const old = (mixTopics: MixTopic[], patch: Partial<WorksheetConfig> = {}) =>
  ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: [MIX_ITEM], curriculumLevel: 'I', mathAnswers: true, mixFormat: 'test', mixTopics, ...patch }) as WorksheetConfig;

describe('the test from our topics (the fallback)', () => {
  it('the title says only the subjects that are on it', () => {
    expect(testTitle([{ t: 'vecini' }, { t: 'pare' }], 'I')).toBe('Test — Matematică, clasa I');
    expect(testTitle([{ t: 'vecini' }, { t: 'anotimpuri' }], 'I')).toBe('Test — Matematică și explorarea mediului, clasa I');
    expect(testTitle([{ t: 'silabe' }], 'CP')).toBe('Test — Comunicare în limba română, clasa pregătitoare');
    expect(testTitle([{ t: 'plante' }], 'II')).toBe('Test — Explorarea mediului, clasa a II-a');
    expect(testPlan(old([{ t: 'vecini', range: 100 }, { t: 'pare', range: 100 }, { t: 'probleme', range: 100 }]), 1).title).toBe('Test — Matematică, clasa I');
  });

  it('no type twice while another type of the same subject can be asked', () => {
    for (let v = 1; v <= 30; v++) {
      const plan = testPlan(old([{ t: 'vecini', range: 100 }, { t: 'pare', range: 100 }, { t: 'compara', range: 100 }], { mixStory: false }), v);
      const topics = plan.items.map((i) => i.topic);
      expect(new Set(topics).size, topics.join()).toBe(topics.length);
    }
  });

  it('the distractors of a missing term are never larger than the sum; of a sum never smaller than a term', () => {
    for (let v = 1; v <= 60; v++) {
      for (const R of [10, 20, 100]) {
        const plan = testPlan(old([{ t: 'adunari', range: R }, { t: 'scaderi', range: R }], { mixStory: false }), v);
        for (const it of plan.items) {
          const m = it.q.match(/(\d+) \+ \? = (\d+)/);
          if (m) it.options.forEach((o) => expect(Number(o), it.q).toBeLessThanOrEqual(Number(m[2])));
          const s = it.q.match(/(\d+) \+ (\d+) = \?/);
          if (s) it.options.forEach((o) => expect(Number(o), it.q).toBeGreaterThanOrEqual(Math.max(Number(s[1]), Number(s[2]))));
        }
      }
    }
  });

  it('every photo gets its own seed: another test from our topics', async () => {
    const res = await handleDinPoza(photoRequest(), deps({ ...CLASSIFIED, format: 'fisa' }).d);
    const a = (await res.json()) as PhotoResult;
    const res2 = await handleDinPoza(photoRequest(), deps({ ...CLASSIFIED, format: 'fisa' }, { random: () => 0.77 }).d);
    const b = (await res2.json()) as PhotoResult;
    expect(a.variant).toBeGreaterThan(1);
    expect(a.variant).not.toBe(b.variant);
    expect(a.repro).toBeUndefined();
    expect(a.reproFallback).toBeUndefined();
  });
});

// ───────────────────────── the answers page ─────────────────────────

describe('the answers page: who it is for, one sheet or more, no Nume / Data', () => {
  it('the words by class', () => {
    expect(answersInstruction('presc', true)).toBe('Pentru părinte sau educatoare: rezultatele fișelor de mai sus.');
    expect(answersInstruction('CP', false)).toBe('Pentru părinte sau învățătoare: rezultatele fișei de mai sus.');
    expect(answersInstruction('I', false)).toBe('Pentru părinte sau învățătoare: rezultatele fișei de mai sus.');
    expect(answersInstruction('IV', true)).toBe('Pentru părinte sau învățătoare: rezultatele fișelor de mai sus.');
    expect(answersInstruction(undefined, true)).toBe('Pentru părinte sau cadrul didactic: rezultatele fișelor de mai sus.');
  });

  it('a test of clasa I: „învățătoare”, „fișei”, no Nume or Data on the answers page', () => {
    const pages = buildWorksheetPages(old([{ t: 'vecini', range: 100 }, { t: 'pare', range: 100 }]), 'full');
    const key = pages.at(-1)!;
    expect(texts(key)).toContain('Pentru părinte sau învățătoare: rezultatele fișei de mai sus.');
    expect(texts(key).some((t) => t.startsWith('Nume:') || t.includes('Data:'))).toBe(false);
    expect(texts(pages[0]).some((t) => t.startsWith('Nume:'))).toBe(true);
  });

  it('a kindergarten sheet with two kinds: „educatoare”, „fișelor”; a math sheet of two sets in CP: „învățătoare”', () => {
    const presc = buildWorksheetPages({ ...DEFAULT_CONFIG, category: 'games', selectedItems: ['sort:1', 'odd:1'], curriculumLevel: 'presc', mathAnswers: true } as WorksheetConfig, 'full');
    expect(texts(presc.at(-1)!)).toContain('Pentru părinte sau educatoare: rezultatele fișelor de mai sus.');
    const math = buildWorksheetPages({ ...DEFAULT_CONFIG, category: 'math', selectedItems: ['add', 'sub'], mathRange: 10, mathAnswers: true, curriculumLevel: 'CP' } as WorksheetConfig, 'full');
    expect(texts(math.at(-1)!)).toContain('Pentru părinte sau învățătoare: rezultatele fișelor de mai sus.');
  });
});

// ───────────────────────── the route, with the model mocked ─────────────────────────

const CATALOG: PhotoCatalog = { text: '1 Adunări (P1)', codes: new Map([['1', 'math:add']]), byId: new Map() };
const JPEG: Uint8Array<ArrayBuffer> = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6]);
const ORIGIN = 'https://site.test';
function photoRequest(): Request {
  const form = new FormData();
  form.append('poza', new Blob([JPEG], { type: 'image/jpeg' }), 'poza.jpg');
  return new Request(`${ORIGIN}/api/din-poza`, { method: 'POST', body: form, headers: { origin: ORIGIN, 'sec-fetch-site': 'same-origin', 'x-forwarded-for': '9.9.9.9' } });
}
const reply = (text: string, status = 200) =>
  new Response(JSON.stringify({ content: [{ type: 'text', text }], usage: { input_tokens: 4200, output_tokens: 3100, cache_read_input_tokens: 1500 } }), { status, headers: { 'content-type': 'application/json' } });

const CLASSIFIED = {
  detected: 'Test de concurs, clasa I: vecini, numere impare, zilele săptămânii, probleme.',
  clasa: '1', query: 'test matematică', matches: [],
  topics: [{ t: 'vecini', range: 100 }, { t: 'pare', range: 100 }, { t: 'probleme', range: 100 }, { t: 'adunari', range: 100 }],
  format: 'test', poveste: false, grila: true, puncte: true, text_theme: null,
};

type Route = (body: Record<string, unknown>) => Response | Promise<Response>;
function deps(first: unknown, opts: { repro?: Route; check?: Route; random?: () => number } = {}) {
  const logs: string[] = [];
  const calls: Record<string, unknown>[] = [];
  const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body)) as Record<string, unknown>;
    calls.push(body);
    const system = JSON.stringify(body.system);
    if (system.includes('Scrie un test NOU')) return opts.repro ? opts.repro(body) : reply(JSON.stringify(COMPER_ANSWER));
    if (system.includes('Verifici itemi')) return opts.check ? opts.check(body) : reply(JSON.stringify({ r: [[0]] }));
    return reply(JSON.stringify(first));
  });
  const d: PhotoDeps = {
    env: { NEXT_PUBLIC_DIN_POZA: '1', ANTHROPIC_API_KEY: 'sk-ant-test-SECRET' },
    fetch: fetchMock as unknown as typeof fetch,
    catalog: () => CATALOG,
    limiter: createPhotoLimiter(10, 30, 300),
    log: (l) => logs.push(l),
    now: () => 1234567,
    random: opts.random ?? (() => 0.4242),
  };
  return { d, logs, calls, fetchMock };
}

describe('„Test reprodus” through the route, the model mocked after the ComPer test of clasa I', () => {
  it('the reproduced test: 4 answers, Standard / Excelență, 5p / 10p, 100 points, every answer right', async () => {
    const { d, logs, calls } = deps(CLASSIFIED);
    const res = await handleDinPoza(photoRequest(), d);
    const body = (await res.json()) as PhotoResult;
    expect(res.status).toBe(200);
    const t = body.repro!;
    expect(t).toBeDefined();
    expect(body.reproFallback).toBeUndefined();
    expect(t.optionsCount).toBe(4);
    expect(t.sections).toEqual([{ title: 'Standard', points: 5 }, { title: 'Excelență', points: 10 }]);
    expect(t.items).toHaveLength(15);
    expect(reproTotal(t)).toBe(100);
    expect(t.oficiu).toBe(0);
    expect(t.subject).toBe('Matematică');
    expect(t.maxNumber).toBe(31);
    expect(t.items.every((it) => it.check === 'code' && it.math)).toBe(true);
    // the calls: classification (cheap model), the test (better model, the photo once, cached instructions), the check (text)
    const repro = calls.find((c) => JSON.stringify(c.system).includes('Scrie un test NOU'))!;
    expect(repro.model).toBe('claude-sonnet-5-5');
    expect(repro.thinking).toEqual({ type: 'between_tools' }); // Sonnet refuses {type: 'disabled'} (http 400)
    expect((repro.system as { cache_control?: unknown }[])[0].cache_control).toEqual({ type: 'ephemeral' });
    expect(JSON.stringify(repro.messages).match(/"type":"image"/g)).toHaveLength(1);
    // every item has a calculation: no check call
    expect(calls.some((c) => JSON.stringify(c.system).includes('Verifici itemi'))).toBe(false);
    // the log: counts, never a question, the source or the key
    const line = logs.map((l) => JSON.parse(l)).find((l) => l.ev === 'din-poza-repro');
    expect(line).toMatchObject({ repro: 'ok', model: 'claude-sonnet-5-5', written: 15, kept: 15, checked: 0, refused: 0 });
    expect(logs.join('\n')).not.toMatch(/timbre|vecinilor|Mihai|SECRET|bomboane/);

    // drawn: the title of the real subject, sections, points, total, four letters; every key answer computed again
    const config = sanitizeConfig({ ...DEFAULT_CONFIG, category: 'games', selectedItems: [MIX_ITEM], curriculumLevel: 'I', mathAnswers: true, mixFormat: 'test', mixTopics: body.topics, reproTest: t } as WorksheetConfig);
    expect(config.reproTest).toEqual(t);
    for (const v of [1, 2, 3, 9]) {
      const plan = testPlan(config, v);
      expect(plan.title).toBe('Test — Matematică, clasa I');
      expect(plan.items.some((it) => it.unchecked)).toBe(false);
      expect(plan.items).toHaveLength(15);
      expect(plan.total).toBe(100);
      expect(plan.letters).toEqual(['A', 'B', 'C', 'D']);
      expect(plan.items.filter((it) => it.head).map((it) => it.head)).toEqual(['Standard', 'Excelență']);
      expect(plan.items.slice(0, 10).every((it) => it.label === '5p')).toBe(true);
      expect(plan.items.slice(10).every((it) => it.label === '10p')).toBe(true);
      const arranged = arrangeRepro(cleanReproTest(t)!, v);
      arranged.forEach((it, i) => {
        expect(plan.items[i].options[plan.items[i].answer]).toBe(it.options[it.correct]);
        expect(verifyMath(it, 38), it.question).toEqual({ ok: true });
      });
      const at = plan.items.map((it) => it.answer);
      for (let i = 2; i < at.length; i++) expect(at[i] === at[i - 1] && at[i] === at[i - 2]).toBe(false);
      expect(Math.max(...[0, 1, 2, 3].map((l) => at.filter((x) => x === l).length))).toBeLessThanOrEqual(5);
    }
    const pages = buildTestPages(config, MIX_ITEM, 'full')!;
    const all = pages.flatMap(texts).join('\n');
    expect(all).toContain('______ / 100p');
    expect(all).not.toContain('oficiu');
    expect(all).toContain('A, B, C sau D');
    expect(all).toContain('(10p)');
    // the drawings are shapes (the font has no ■ ▲): never as text
    expect(all).not.toMatch(/[■▲●]/);
    expect(pages.flatMap((p) => p.ops).some((o) => o.t === 'polygon')).toBe(true);
    expect(all).toContain('Test — Matematică, clasa I');
    expect(all).not.toContain('explorarea mediului');
    // a letter only where there is an answer: the comparison has three (A, B, C), the others four
    for (const p of pages) {
      const letters = p.ops.filter((o) => o.t === 'text' && /^[A-D]$/.test(o.text)).map((o) => (o.t === 'text' ? o.text : ''));
      const pills = p.ops.filter((o) => o.t === 'rect' && o.h === 10).length;
      expect(letters).toHaveLength(pills);
    }
    const plan1 = testPlan(config, 1);
    const cmp = plan1.items.find((it) => it.options.includes('<'))!;
    expect(cmp.options).toHaveLength(3);
    const key = testKeySection(config, MIX_ITEM)!;
    expect(key.entries.some((e) => e.includes(CHECK_NOTE))).toBe(false);
    expect(key.entries.at(-1)).toBe('Total: 100p');
    expect(key.entries.filter((e) => e.endsWith(' *'))).toHaveLength(0);
    // the generator: the test and its answers page; „Variante pentru clasă” another order
    const sheet = buildWorksheetSheet(config, 'free');
    expect(texts(sheet.pages.at(-1)!)).toContain('Total: 100p');
    const a = buildVariantSheet(config, 'free', 2), b = buildVariantSheet(config, 'free', 3);
    expect(a.pupil.flatMap(texts).join()).not.toBe(b.pupil.flatMap(texts).join());
  });

  it('a seed per photo: two photos, two orders of the answers', async () => {
    const one = ((await (await handleDinPoza(photoRequest(), deps(CLASSIFIED).d)).json()) as PhotoResult).repro!;
    const two = ((await (await handleDinPoza(photoRequest(), deps(CLASSIFIED, { random: () => 0.123 }).d)).json()) as PhotoResult).repro!;
    expect(one.seed).not.toBe(two.seed);
    expect(arrangeRepro(one, 1).map((it) => it.correct)).not.toEqual(arrangeRepro(two, 1).map((it) => it.correct));
  });

  it('the check disagrees: the item without a calculation is dropped; the check fails: kept and marked', async () => {
    // a test of mathematics and the environment whose photo has environment items
    const MEM = JSON.stringify({ ...COMPER_ANSWER, subject: 'Matematică și explorarea mediului', items: [...COMPER_ITEMS.slice(0, 9), ENV_ITEM, ...COMPER_ITEMS.slice(10)], source: [...COMPER_SOURCE, 'Care animale sunt domestice'] });
    const agree = deps(CLASSIFIED, { repro: () => reply(MEM) });
    const ok = ((await (await handleDinPoza(photoRequest(), agree.d)).json()) as PhotoResult).repro!;
    expect(ok.subject).toBe('Matematică și explorarea mediului');
    expect(ok.items.filter((it) => it.check === 'model')).toHaveLength(1);
    const check = agree.calls.find((c) => JSON.stringify(c.system).includes('Verifici itemi'))!;
    expect(JSON.stringify(check)).not.toContain('base64');
    expect(JSON.stringify(check)).toContain('domestic');
    expect(JSON.stringify(check)).not.toContain('"correct"');
    const key = testKeySection(old([], { reproTest: ok }), MIX_ITEM)!;
    expect(key.entries.at(-1)).toBe(`* ${CHECK_NOTE}`);
    expect(key.entries.filter((e) => e.endsWith(' *'))).toHaveLength(1);
    const no = ((await (await handleDinPoza(photoRequest(), deps(CLASSIFIED, { repro: () => reply(MEM), check: () => reply('{"r":[[0,1]]}') }).d)).json()) as PhotoResult).repro!;
    expect(no.items).toHaveLength(14);
    expect(no.items.every((it) => it.check === 'code')).toBe(true);
    const down = ((await (await handleDinPoza(photoRequest(), deps(CLASSIFIED, { repro: () => reply(MEM), check: () => reply('', 500) }).d)).json()) as PhotoResult).repro!;
    expect(down.items).toHaveLength(15);
    expect(down.items.filter((it) => it.check === 'none')).toHaveLength(1);
    expect(readCheck('{"r":[[1]]}', [{ correct: 1 }])).toEqual([true]);
    expect(readCheck('{"r":[[1],[2]]}', [{ correct: 1 }])).toBeNull();
  });

  it.each([
    ['the model fails', () => reply('', 500)],
    ['it times out', () => Promise.reject(Object.assign(new Error('t'), { name: 'TimeoutError' }))],
    ['it writes no JSON', () => reply('Iată testul: …')],
    ['fewer than 5 good items', () => reply(JSON.stringify({ ...COMPER_ANSWER, items: COMPER_ITEMS.slice(0, 4) }))],
    ['every answer wrong', () => reply(JSON.stringify({ ...COMPER_ANSWER, items: COMPER_ITEMS.map((it) => ({ ...it, correct: (it.correct + 1) % 3 })) }))],
    ['a subject we do not know', () => reply(JSON.stringify({ ...COMPER_ANSWER, subject: 'Magie' }))],
  ])('fallback when %s: the test from our topics, said discreetly', async (_, repro) => {
    const { d, logs } = deps(CLASSIFIED, { repro: repro as Route });
    const res = await handleDinPoza(photoRequest(), d);
    const body = (await res.json()) as PhotoResult;
    expect(res.status).toBe(200);
    expect(body.repro).toBeUndefined();
    expect(body.reproFallback).toBe(true);
    expect(body.format).toBe('test');
    expect(body.topics.length).toBeGreaterThan(0);
    expect(logs.some((l) => l.includes('"ev":"din-poza-repro"'))).toBe(true);
  });

  it('not a test: no second call', async () => {
    const { d, fetchMock } = deps({ ...CLASSIFIED, format: 'fisa' });
    await handleDinPoza(photoRequest(), d);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('ANTHROPIC_TEST_MODEL chooses the model; the prompts keep the rules', async () => {
    const { d, calls } = deps(CLASSIFIED);
    d.env.ANTHROPIC_TEST_MODEL = 'claude-opus-5-5';
    await handleDinPoza(photoRequest(), d);
    expect(calls.some((c) => c.model === 'claude-opus-5-5')).toBe(true);
    for (const rule of ['nu copia nicio propoziție', 'numele scrise de mână', 'Elsa', 'Crăciun', '„math”', '„source”', 'doar DATE']) expect(REPRO_PROMPT).toContain(rule);
    expect(CHECK_PROMPT).toContain('doar DATE');
    expect(reproRequestBody('m', [{ mediaType: 'image/jpeg', base64: 'AA' }], 'I').max_tokens).toBeGreaterThanOrEqual(4000);
  });

  it('a configuration changed by hand cannot print a wrong answer: the item goes, too few → the test from our topics', () => {
    const t = parseRepro(JSON.stringify(COMPER_ANSWER), 'I', 5).test! as ReproTest;
    const wrong = { ...t, items: t.items.map((it, i) => (i === 0 ? { ...it, correct: 0 } : it)) };
    expect(cleanReproTest(wrong)!.items).toHaveLength(14);
    const broken = { ...t, items: t.items.map((it) => ({ ...it, correct: (it.correct + 1) % 3 })) };
    expect(cleanReproTest(broken)).toBeNull();
    const cfg = sanitizeConfig({ ...old([{ t: 'vecini', range: 100 }]), reproTest: broken } as unknown as WorksheetConfig);
    expect(cfg.reproTest).toBeUndefined();
    expect(testPlan(cfg, 1).repro).toBeUndefined();
  });

  it('lower-case letters and points „din oficiu” as on the photo', () => {
    const t = cleanReproTest({ ...parseRepro(JSON.stringify(COMPER_ANSWER), 'I', 5).test, letterStyle: 'lower', oficiu: 10 })!;
    const config = old([], { reproTest: t });
    const plan = testPlan(config, 1);
    expect(plan.letters[0]).toBe('a');
    expect(plan.total).toBe(110);
    const all = buildTestPages(config, MIX_ITEM, 'full')!.flatMap(texts).join('\n');
    expect(all).toContain('(10p oficiu)');
    expect(all).toContain('a, b, c sau d');
    expect(testKeySection(config, MIX_ITEM)!.entries).toContain('Barem: 10p oficiu');
  });
});

describe('thinking off, as each model takes it', () => {
  it('Haiku: disabled; Sonnet and Opus: between_tools (they refuse disabled)', async () => {
    const { thinkingOff } = await import('@/lib/din-poza/repro');
    expect(thinkingOff('claude-haiku-5-5')).toEqual({ type: 'disabled' });
    expect(thinkingOff('claude-sonnet-5-5')).toEqual({ type: 'between_tools' });
    expect(thinkingOff('claude-opus-5-5')).toEqual({ type: 'between_tools' });
  });
});
