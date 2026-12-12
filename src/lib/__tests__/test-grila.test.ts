import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import { sanitizeConfig } from '@/stores/sanitize-config';
import { buildWorksheetSheet } from '@/lib/worksheet/layout';
import { buildVariantSheet } from '@/lib/clasa/class-variants';
import { PHONO_WORDS } from '@/lib/worksheet/phonology';
import { PROBLEMS } from '@/lib/worksheet/mix-pages';
import { P6_SENTENCES, wordCount } from '@/lib/worksheet/p6-clr';
import { MIX_ITEM, MIX_TYPES, MIX_TYPE_IDS, type MixTopic, type MixType } from '@/lib/worksheet/mix-sets';
import { ENV_QUESTIONS, POOL_STORIES } from '@/lib/worksheet/test-data';
import { buildTestPages, poolStory, spreadPoints, testKeySection, testPlan, topicItem, type TestItem } from '@/lib/worksheet/test-pages';
import { cleanTestText, parseTestTextParam, storyFits, storyNumbers, testTextParam, type TestText } from '@/lib/worksheet/test-text';
import { BOTTOM } from '@/lib/worksheet/page-kit';
import { seeded } from '@/lib/din-poza/story';

const SEEDS = Array.from({ length: 50 }, (_, i) => i + 1);
const nums = (s: string) => (s.match(/\d+/g) ?? []).map(Number);
const digits = (n: number) => [n % 10, Math.floor(n / 10) % 10, Math.floor(n / 100) % 10];
const cfg = (mixTopics: MixTopic[], patch: Partial<WorksheetConfig> = {}): WorksheetConfig =>
  ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: [MIX_ITEM], curriculumLevel: 'I', mixTopics, mixFormat: 'test', mathAnswers: true, ...patch }) as WorksheetConfig;

/** The one right answer of an item, worked out from its question alone (null: the check is done otherwise). */
function solve(it: TestItem, m: MixTopic): string | null {
  const q = it.q;
  const n = nums(q);
  switch (m.t) {
    case 'vecini': return `${n[0] - 1} și ${n[0] + 1}`;
    case 'sir':
    case 'lipsa': {
      const parts = q.split('?').slice(1).join('?') ? q.slice(q.indexOf('?') + 1).trim().split(/,\s+/) : [];
      const vals = parts.map((p) => (p === '?' ? null : Number(p)));
      let step = 0;
      for (let k = 0; k + 1 < vals.length; k++) if (vals[k] !== null && vals[k + 1] !== null) { step = vals[k + 1]! - vals[k]!; break; }
      const first = vals.findIndex((v) => v !== null);
      const miss = vals.map((v, k) => (v === null ? vals[first]! + (k - first) * step : null)).filter((v) => v !== null);
      return m.t === 'sir' ? `${miss[0]} și ${miss[1]}` : String(miss[0]);
    }
    case 'compara': return n[0] < n[1] ? '<' : n[0] > n[1] ? '>' : '=';
    case 'interval': return String(n[1] - n[0] - 1);
    case 'adunari': return q.includes('+ ?') ? String(n[1] - n[0]) : String(n[0] + n[1]);
    case 'scaderi': return String(n[0] - n[1]);
    case 'descompunere': return String(n[0] - n[1]);
    case 'zeciunitati': return String(n.length === 3 ? 100 * n[0] + 10 * n[1] + n[2] : n.length === 2 ? 10 * n[0] + n[1] : 10 + n[0]);
    case 'axa': return String(q.includes('dreapta') ? n[0] + 1 : n[0] - 1);
    case 'probleme': {
      const p = PROBLEMS.find((x) => q.startsWith(x.text.split('{a}')[0]))!;
      return String(p.op === '+' ? n[0] + n[1] : n[0] - n[1]);
    }
    case 'silabe': {
      const w = PHONO_WORDS.find((x) => q.includes(`„${x.word}”`))!;
      return String(w.syllables.length);
    }
    case 'propozitie': {
      const s = P6_SENTENCES.find(([, x]) => q.includes(`„${x}”`))![1];
      return String(wordCount(s));
    }
    default: return null;
  }
}

/** Every topic of a type: each of its ranges, a few letters for the letter types, else the type alone. */
function topicsOf(t: MixType): MixTopic[] {
  const info = MIX_TYPES[t];
  if (info.ranges) return info.ranges.map((range) => ({ t, range }));
  if (info.letter === 'required') return ['A', 'M', 'Ș', 'Î', 'Z', 'X'].map((letter) => ({ t, letter }));
  if (info.letter === 'optional') return [{ t }, { t, letter: 'M' }, { t, letter: 'B' }];
  return [{ t }];
}

describe('Test asemănător: every item has exactly one right answer', () => {
  it.each(MIX_TYPE_IDS.flatMap((t) => topicsOf(t).map((m) => [`${t} ${m.range ?? m.letter ?? ''}`, m] as const)))('%s, 50 variants, three items each', (_, m) => {
    for (const level of ['I', 'II']) {
      for (const v of SEEDS) {
        for (const k of [0, 1, 2]) {
          const it = topicItem(m, k, v, level) as TestItem | null;
          if (!it) {
            // only the environment's short lists may run out
            expect(m.t in ENV_QUESTIONS && k > 0, `${m.t} ${v} ${k}`).toBe(true);
            continue;
          }
          expect(it.options).toHaveLength(3);
          expect(new Set(it.options).size, `${it.q} ${it.options}`).toBe(3);
          expect(it.answer >= 0 && it.answer < 3).toBe(true);
          const right = it.options[it.answer];
          const want = solve(it as TestItem, m);
          if (want !== null) {
            expect(right, it.q).toBe(want);
            expect(it.options.filter((o) => o === want)).toHaveLength(1);
          }
          const R = m.range;
          if (R) {
            // the question's numbers and the right answer in the range; no negative number anywhere
            nums(it.q).forEach((x) => expect(x <= R, `${it.q} ${R}`).toBe(true));
            if (/^\d+$/.test(right)) expect(Number(right) <= R).toBe(true);
            it.options.forEach((o) => expect(o.includes('-')).toBe(false));
          }
          if ((m.t === 'adunari' || m.t === 'scaderi') && R && (R >= 1000 || (R >= 100 && level !== 'II'))) {
            const [a, b] = nums(it.q);
            if (it.q.includes('+ ?')) expect(digits(a).every((d, i) => d + digits(b - a)[i] < 10), it.q).toBe(true);
            else if (m.t === 'adunari') expect(digits(a).every((d, i) => d + digits(b)[i] < 10), it.q).toBe(true);
            else expect(digits(a).every((d, i) => d >= digits(b)[i]), it.q).toBe(true);
          }
          if (m.t === 'pare') {
            const even = it.q.includes('par?') && !it.q.includes('impar');
            expect(it.options.filter((o) => (Number(o) % 2 === 0) === even)).toEqual([right]);
          }
          if (m.t === 'ordoneaza') {
            const asc = !it.q.includes('descrescător');
            const sorted = (o: string) => { const x = nums(o); return x.every((y, i) => !i || (asc ? y > x[i - 1] : y < x[i - 1])); };
            expect(it.options.filter(sorted)).toEqual([right]);
          }
          if (m.t === 'sunetinitial' || m.t === 'litera') {
            const L = it.q.match(/cu (?:sunetul|litera) (\S+)\?/)?.[1];
            if (L) expect(it.options.filter((o) => PHONO_WORDS.find((w) => w.word === o)?.initial === L)).toEqual([right]);
            const w = PHONO_WORDS.find((x) => it.q.includes(`„${x.word}”`));
            if (w) expect(right).toBe(w.initial);
          }
          if (m.t === 'sunetfinal') {
            const w = PHONO_WORDS.find((x) => it.q.includes(`„${x.word}”`))!;
            expect(right).toBe(w.word.slice(-1).toLocaleUpperCase('ro'));
          }
          if (m.t in ENV_QUESTIONS) {
            const qn = ENV_QUESTIONS[m.t as keyof typeof ENV_QUESTIONS].find((x) => x[0] === it.q)!;
            expect(right).toBe(qn[1]);
          }
        }
      }
    }
  });
});

const PHOTO: MixTopic[] = [{ t: 'lipsa', range: 100 }, { t: 'probleme', range: 100 }, { t: 'sir', range: 100 }, { t: 'compara', range: 100 }];
const CONFIGS: [string, WorksheetConfig][] = [
  ['clasa I, până la 100, cu poveste', cfg(PHOTO)],
  ['până la 10', cfg([{ t: 'vecini', range: 10 }, { t: 'pare', range: 10 }, { t: 'adunari', range: 10 }])],
  ['până la 20, clasa pregătitoare', cfg([{ t: 'descompunere', range: 20 }, { t: 'scaderi', range: 20 }], { curriculumLevel: 'CP' })],
  ['până la 1000, clasa a II-a', cfg([{ t: 'adunari', range: 1000 }, { t: 'zeciunitati', range: 1000 }, { t: 'ordoneaza', range: 1000 }, { t: 'probleme', range: 1000 }], { curriculumLevel: 'II' })],
  ['comunicare și mediu, fără poveste', cfg([{ t: 'silabe' }, { t: 'litera', letter: 'M' }, { t: 'anotimpuri' }, { t: 'plante' }], { mixStory: false })],
  ['o singură temă', cfg([{ t: 'compara', range: 31 }])],
  ['șase teme', cfg([{ t: 'sir', range: 20 }, { t: 'vecini', range: 20 }, { t: 'interval', range: 20 }, { t: 'pare', range: 20 }, { t: 'axa', range: 20 }, { t: 'lipsa', range: 20 }])],
];

describe('Test asemănător: the plan', () => {
  it.each(CONFIGS)('%s: 6–10 items, 9 points + 1 oficiu, at most two pages, ≥ 10 variants', (_, config) => {
    const seen = new Set<string>();
    for (const v of SEEDS) {
      const plan = testPlan(config, v);
      expect(plan.items.length).toBeGreaterThanOrEqual(6);
      expect(plan.items.length).toBeLessThanOrEqual(10);
      expect(plan.items.reduce((a, it) => a + it.halves, 0)).toBe(18);
      plan.items.forEach((it) => expect(it.halves >= 1 && it.halves <= 3).toBe(true));
      expect(plan.pages.length).toBeLessThanOrEqual(2);
      expect(plan.pages.reduce((a, b) => a + b, 0)).toBe(plan.items.length);
      expect(new Set(plan.items.map((i) => i.q)).size).toBe(plan.items.length);
      seen.add(plan.items.map((i) => `${i.q}|${i.options.join()}`).join('\n'));
    }
    expect(seen.size).toBeGreaterThanOrEqual(10);
  });

  it('the points: 0,5p–1,5p, the problems more, always 9 in all', () => {
    for (let n = 6; n <= 10; n++) {
      const w = Array.from({ length: n }, (_, i) => ((i % 3) + 1) as number);
      const h = spreadPoints(w);
      expect(h.reduce((a, b) => a + b, 0)).toBe(18);
      h.forEach((x) => expect(x >= 1 && x <= 3).toBe(true));
    }
    expect(spreadPoints([3, 1, 1, 1, 1, 1, 1, 1])[0]).toBe(3);
  });

  it.each(CONFIGS)('%s: drawn inside the page, the pupil text never small', (_, config) => {
    for (const v of [1, 2, 7]) {
      const pages = buildTestPages({ ...config, variantSeed: v }, MIX_ITEM, 'free')!;
      expect(pages.length).toBeGreaterThanOrEqual(1);
      expect(pages.length).toBeLessThanOrEqual(2);
      const plan = testPlan(config, v);
      for (const page of pages) {
        for (const op of page.ops) {
          if (op.t !== 'text') continue;
          if (op.size >= 4.2) expect(op.y <= BOTTOM, op.text).toBe(true);
          // the questions and the answers: the size every sheet uses for a pupil's text
          if (plan.items.some((it) => it.options.includes(op.text) && op.weight === 'bold' && op.x > 20)) expect(op.size).toBeGreaterThanOrEqual(4.2);
        }
        const rects = page.ops.filter((o) => o.t === 'rect' && o.h === 10);
        rects.forEach((o) => o.t === 'rect' && expect(o.y + o.h <= BOTTOM + 0.5, `${o.y}`).toBe(true));
      }
    }
  });

  it('the story of our pool: its numbers are the problem’s, in the range, as the programme allows', () => {
    for (const v of SEEDS) {
      for (const [R, level] of [[10, 'CP'], [20, 'I'], [31, 'I'], [100, 'I'], [100, 'II'], [1000, 'II']] as const) {
        const { story, a, b, text } = poolStory(v, R, level);
        expect(storyFits({ a, b, op: story.op }, R, level), `${story.id} ${a} ${b} ${R}`).toBe(true);
        expect(nums(text).sort((x, y) => x - y)).toEqual([a, b].sort((x, y) => x - y));
        expect(text).not.toMatch(/[{}]/);
      }
      const config = cfg(PHOTO, { variantSeed: v });
      const plan = testPlan(config, v);
      const { story, a, b } = poolStory(v, 100, 'I');
      expect(plan.story?.text).toContain(String(a));
      const problem = plan.items.find((i) => i.topic === 'story' && i.q === story.q)!;
      expect(problem.options[problem.answer]).toBe(String(story.op === '+' ? a + b : a - b));
      const about = plan.items.find((i) => i.q === story.about[0])!;
      expect(about.options[about.answer]).toBe(story.about[1]);
    }
    expect(POOL_STORIES.length).toBeGreaterThanOrEqual(12);
    // „23 de alune”, „7 alune”: the numbers that ask for „de”
    expect(poolStory(1, 100, 'I').text).not.toMatch(/\b([2-9]\d) (?!de )[a-zăâîșț]/);
  });

  it('the answers page: one letter per item, its points, then 1p oficiu and the total', () => {
    const config = cfg(PHOTO);
    const plan = testPlan(config, 1);
    const key = testKeySection(config, MIX_ITEM)!;
    expect(key.entries).toHaveLength(plan.items.length + 2);
    expect(key.entries[0]).toMatch(/^1\. [ABC] \(.+\) — (0,5|1|1,5)p$/);
    expect(key.entries.at(-2)).toBe('Barem: 1p oficiu');
    expect(key.entries.at(-1)).toBe('Total: 10p');
  });
});

const AI: TestText = {
  title: 'Ariciul și merele',
  text: 'Ariciul Tic se plimbă prin livadă într-o dimineață de toamnă. Sub un măr găsește 12 mere roșii. Lângă gard mai găsește 7 mere galbene. Le duce pe toate acasă.',
  question: 'Câte mere a găsit Tic în total?',
  a: 12, b: 7, op: '+',
};

describe('Test asemănător: the story written for the photo', () => {
  it('accepted only with our numbers, each once, and nothing else', () => {
    expect(cleanTestText(AI)).toEqual(AI);
    expect(cleanTestText({ ...AI, text: AI.text.replace('12', '13') })).toBeNull();
    expect(cleanTestText({ ...AI, text: AI.text.replace('7 mere', 'șapte mere') })).toBeNull();
    expect(cleanTestText({ ...AI, text: `${AI.text} Acum are 19 mere.` })).toBeNull();
    expect(cleanTestText({ ...AI, text: `${AI.text} Mai vin 12 frați.` })).toBeNull();
    expect(cleanTestText({ ...AI, question: 'Câte mere sunt, 19?' })).toBeNull();
    expect(cleanTestText({ ...AI, question: 'Câte mere sunt' })).toBeNull();
    expect(cleanTestText({ ...AI, text: 'Scurt 12 și 7.' })).toBeNull();
    expect(cleanTestText({ ...AI, text: `${AI.text} <script>` })).toBeNull();
    expect(cleanTestText({ ...AI, text: AI.text.repeat(5) })).toBeNull();
    expect(cleanTestText({ ...AI, op: '−' })).toEqual({ ...AI, op: '−' });
    expect(cleanTestText({ ...AI, a: 7, b: 12, op: '−' })).toBeNull();
    // ş ţ with a cedilla become ș ț
    expect(cleanTestText({ ...AI, text: AI.text.replace('găsește', 'găseşte') })?.text).toContain('găsește');
    expect(parseTestTextParam(testTextParam(AI))).toEqual(AI);
    expect(parseTestTextParam('{"a":')).toBeNull();
  });

  it('drawn at the top, its problem first; the other items change with the variant, the story stays', () => {
    const config = cfg([{ t: 'sir', range: 31 }, { t: 'compara', range: 31 }, { t: 'vecini', range: 31 }], { testText: AI });
    const one = testPlan(config, 1), two = testPlan(config, 2);
    expect(one.story).toMatchObject({ source: 'ai', text: AI.text });
    expect(two.story?.text).toBe(AI.text);
    expect(one.items[0].q).toBe(AI.question);
    expect(one.items[0].options[one.items[0].answer]).toBe('19');
    expect(one.items.slice(1).map((i) => i.q)).not.toEqual(two.items.slice(1).map((i) => i.q));
    // a range the story does not fit, or the programme's rule: one of ours instead
    expect(testPlan(cfg([{ t: 'compara', range: 10 }], { testText: AI }), 1).story?.source).toBe('pool');
    expect(testPlan(cfg([{ t: 'compara', range: 100 }], { testText: { ...AI, a: 15, b: 7 }, curriculumLevel: 'I' }), 1).story?.source).toBe('pool');
    expect(testPlan(cfg([{ t: 'compara', range: 31 }], { testText: AI, mixStory: false }), 1).story).toBeUndefined();
  });

  it('the numbers we give it keep the range and the programme', () => {
    for (const s of SEEDS) {
      for (const [R, level] of [[10, 'CP'], [20, 'I'], [100, 'I'], [100, 'II'], [1000, 'II']] as const) {
        for (const op of ['+', '−'] as const) {
          const { a, b } = storyNumbers(seeded(s), R, op, level, 100);
          expect(storyFits({ a, b, op }, R, level), `${a} ${op} ${b} ${R}`).toBe(true);
        }
      }
    }
  });
});

describe('Test asemănător: the normal path', () => {
  it('sanitizeConfig keeps the format, the story and a good story text; drops a bad one', () => {
    const ok = sanitizeConfig(cfg(PHOTO, { mixStory: false, testText: AI }));
    expect(ok.mixFormat).toBe('test');
    expect(ok.mixStory).toBe(false);
    expect(ok.testText).toEqual(AI);
    const bad = sanitizeConfig(cfg(PHOTO, { testText: { ...AI, text: `${AI.text} 99` } }));
    expect(bad.testText).toBeUndefined();
    expect(sanitizeConfig({ ...cfg(PHOTO), mixFormat: 'altceva' } as unknown as WorksheetConfig).mixFormat).toBeUndefined();
  });

  it('the generator draws the test with its answers page; „Variante pentru clasă” gives other tests', () => {
    const config = cfg(PHOTO);
    const sheet = buildWorksheetSheet(config, 'free');
    expect(sheet.pages.length).toBeGreaterThanOrEqual(2);
    const text = (ops: typeof sheet.pages[number]['ops']) => ops.filter((o) => o.t === 'text').map((o) => (o.t === 'text' ? o.text : '')).join(' ');
    expect(text(sheet.pages[0].ops)).toContain('PUNCTAJ');
    expect(text(sheet.pages[0].ops)).toContain('(1p oficiu)');
    expect(text(sheet.pages.at(-1)!.ops)).toContain('Barem: 1p oficiu');
    const a = buildVariantSheet(config, 'free', 2);
    const b = buildVariantSheet(config, 'free', 3);
    expect(text(a.pupil[0].ops)).not.toBe(text(b.pupil[0].ops));
    expect(a.answers.length).toBeGreaterThan(0);
  });
});

describe('Test asemănător: our texts', () => {
  it('the answers about a story are short enough for a row of three', () => {
    for (const s of POOL_STORIES) s.about.slice(1).forEach((o) => expect(o.length, o).toBeLessThanOrEqual(17));
    for (const list of Object.values(ENV_QUESTIONS)) list.forEach((q) => q.slice(1).forEach((o) => expect(o.length, o).toBeLessThanOrEqual(17)));
  });
});
