import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import type { DrawOp } from '@/lib/glyphs/types';
import { sanitizeConfig } from '@/stores/sanitize-config';
import { buildWorksheetSheet } from '@/lib/worksheet/layout';
import { buildVariantSheet } from '@/lib/clasa/class-variants';
import { hasVariants } from '@/lib/worksheet/variant';
import { isItemAllowed } from '@/lib/access';
import { activityLabel, isActivityItem } from '@/lib/worksheet/activities';
import { sheetCompetenceLabel } from '@/lib/curriculum/sheet';
import { p6TaskAnswers } from '@/lib/worksheet/p6-pages';
import type { P6Task } from '@/lib/worksheet/p6-data';
import { PHONO_WORDS } from '@/lib/worksheet/phonology';
import { buildMixPages, mixKeySection, mixPlan, mixSection } from '@/lib/worksheet/mix-pages';
import {
  MIX_ITEM, MIX_MAX, MIX_TYPES, MIX_TYPE_IDS, cleanMixTopic, mixParam, parseMixParam, relatedMixTypes, sanitizeMixTopics, snapRange, type MixTopic, type MixType,
} from '@/lib/worksheet/mix-sets';
import { addRow, chosenTopics, moveRow, rowsOf, toggleRow, withLetter, withRange } from '@/lib/worksheet/mix-edit';
import { parseAnswer } from '@/lib/din-poza/answer';
import { SYSTEM_PROMPT } from '@/lib/din-poza/handler';

const MINUS = '−';
const SEEDS = Array.from({ length: 50 }, (_, i) => i + 1);
const cfg = (mixTopics: MixTopic[], patch: Partial<WorksheetConfig> = {}): WorksheetConfig =>
  ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: [MIX_ITEM], curriculumLevel: 'I', mixTopics, ...patch }) as WorksheetConfig;

/** Every topic of a type: each of its ranges, a few letters for the letter types, else the type alone. */
function topicsOf(t: MixType): MixTopic[] {
  const info = MIX_TYPES[t];
  if (info.ranges) return info.ranges.map((range) => ({ t, range }));
  if (info.letter === 'required') return ['A', 'M', 'Ș', 'Î', 'Z'].map((letter) => ({ t, letter }));
  if (info.letter === 'optional') return [{ t }, { t, letter: 'M' }, { t, letter: 'B' }];
  return [{ t }];
}

/** „12 + {} = 27” with its answers: the equation holds. */
function eqHolds(text: string, answers: (number | string)[]): boolean {
  let k = 0;
  const filled = text.replace(/\{\}/g, () => String(answers[k++]));
  const m = filled.match(/^(\d+) ([+−]) (\d+) = (\d+)$/);
  if (!m) return false;
  const [a, b, r] = [Number(m[1]), Number(m[3]), Number(m[4])];
  return m[2] === '+' ? a + b === r : a - b === r;
}
const numbersIn = (s: string) => (s.match(/\d+/g) ?? []).map(Number);
const digits = (n: number) => [n % 10, Math.floor(n / 10) % 10, Math.floor(n / 100) % 10];

/** The checks of one task: its answers are right and every number is in the topic's range. */
function check(topic: MixTopic, task: P6Task, short: boolean, level: string): void {
  const R = topic.range ?? 0;
  const inRange = (n: number) => expect(n >= 0 && n <= R, `${topic.t} ${R}: ${n}`).toBe(true);
  expect(p6TaskAnswers(task).length).toBeGreaterThan(0);
  switch (topic.t) {
    case 'vecini': {
      if (task.t !== 'm4' || task.task.t !== 'eq') throw new Error(topic.t);
      for (const e of task.task.items) {
        const n = Number(e.text.split(' ')[1]);
        expect(e.answers).toEqual([n - 1, n + 1]);
        [n - 1, n + 1].forEach(inRange);
      }
      return;
    }
    case 'adunari':
    case 'scaderi': {
      if (task.t !== 'm4' || task.task.t !== 'eq') throw new Error(topic.t);
      for (const e of task.task.items) {
        expect(eqHolds(e.text, e.answers), e.text).toBe(true);
        let k = 0;
        const filled = e.text.replace(/\{\}/g, () => String(e.answers[k++]));
        numbersIn(filled).forEach(inRange);
        const [a, b] = numbersIn(filled);
        // the programme: no passing over ten (or hundred) up to 1000, nor up to 100 before clasa a II-a
        if (R >= 1000 || (R >= 100 && level !== 'II')) {
          if (filled.includes('+')) expect(digits(a).every((d, i) => d + digits(b)[i] < 10), filled).toBe(true);
          else expect(digits(a).every((d, i) => d >= digits(b)[i]), filled).toBe(true);
        }
      }
      expect(task.task.items.some((e) => e.text.includes(topic.t === 'adunari' ? '+' : MINUS))).toBe(true);
      return;
    }
    case 'sir': {
      if (task.t !== 'fill') throw new Error(topic.t);
      for (const it of task.items) {
        let k = 0;
        const seq = it.text.split(/,\s+/).map((x) => (x === '{}' ? Number(it.answers[k++]) : Number(x)));
        const step = seq[1] - seq[0];
        expect(step).not.toBe(0);
        seq.forEach((v, i) => i && expect(v - seq[i - 1]).toBe(step));
        seq.forEach(inRange);
        expect(it.answers.length).toBe(2);
      }
      return;
    }
    case 'descompunere': {
      if (task.t !== 'fill') throw new Error(topic.t);
      for (const it of task.items) {
        const [n, a] = numbersIn(it.text);
        expect(Number(it.answers[0])).toBe(n - a);
        expect(n - a).toBeGreaterThan(0);
        inRange(n);
      }
      return;
    }
    case 'zeciunitati': {
      if (task.t !== 'fill') throw new Error(topic.t);
      for (const it of task.items) {
        let k = 0;
        const filled = it.text.replace(/\{\}/g, () => it.answers[k++]);
        const [n, ...parts] = numbersIn(filled);
        const value = R === 1000 ? parts[0] * 100 + parts[1] * 10 + parts[2] : R === 20 ? 10 + parts[1] : parts[0] * 10 + parts[1];
        expect(value, filled).toBe(n);
        inRange(n);
        // never „1 zeci”, „0 unități”
        expect(it.answers.every((a) => Number(a) >= 2)).toBe(true);
      }
      return;
    }
    case 'lipsa': {
      if (task.t !== 'hundred') throw new Error(topic.t);
      expect(task.hidden[0]).toBe(false);
      expect(task.hidden.some(Boolean)).toBe(true);
      inRange(task.from + task.rows * 10 - 1);
      return;
    }
    case 'pare': {
      if (task.t !== 'pick') throw new Error(topic.t);
      for (const it of task.items) {
        const even = it.text.includes('pare') && !it.text.includes('impare');
        expect(it.answer).toEqual(it.nums.map((n, i) => (n % 2 === (even ? 0 : 1) ? i : -1)).filter((i) => i >= 0));
        expect(it.answer.length).toBeGreaterThanOrEqual(2);
        expect(it.nums.length - it.answer.length).toBeGreaterThanOrEqual(2);
        it.nums.forEach(inRange);
      }
      return;
    }
    case 'compara': {
      if (task.t !== 'sti' || task.task.t !== 'rows') throw new Error(topic.t);
      for (const row of task.task.rows) {
        const [a, b] = numbersIn(row.text);
        expect(row.options[row.answer]).toBe(a < b ? '<' : a > b ? '>' : '=');
        [a, b].forEach(inRange);
      }
      return;
    }
    case 'ordoneaza': {
      if (task.t !== 'm4' || task.task.t !== 'order') throw new Error(topic.t);
      for (const it of task.task.items) {
        expect(new Set(it.nums).size).toBe(it.nums.length);
        it.nums.forEach(inRange);
      }
      return;
    }
    case 'interval': {
      if (task.t !== 'm4' || task.task.t !== 'write') throw new Error(topic.t);
      for (const it of task.task.items) {
        const [a, b] = numbersIn(it.text);
        const want = it.text.includes('mai mari') ? Array.from({ length: b - a - 1 }, (_, i) => a + 1 + i) : Array.from({ length: b - a + 1 }, (_, i) => a + i);
        expect(it.answers).toEqual(want);
        expect(want.length).toBeGreaterThanOrEqual(3);
        want.forEach(inRange);
      }
      return;
    }
    case 'axa': {
      if (task.t !== 'm4' || task.task.t !== 'missing') throw new Error(topic.t);
      for (const ln of task.task.lines) {
        expect(ln.shown[0]).toBe(true);
        expect(ln.shown.filter((s) => !s).length).toBeGreaterThan(0);
        expect(ln.shown.filter(Boolean).length).toBeGreaterThanOrEqual(ln.shown.length / 2);
        inRange(ln.start + ln.step * (ln.count - 1));
      }
      return;
    }
    case 'probleme': {
      if (task.t !== 'problem') throw new Error(topic.t);
      for (const p of task.items) {
        for (const q of p.qs) {
          expect(q.op === '+' ? q.a + q.b : q.a - q.b).toBe(q.r);
          [q.a, q.b, q.r].forEach(inRange);
          expect(q.r).toBeGreaterThan(0);
          // the numbers of the text are those of the operation
          expect(numbersIn(p.text)).toEqual([q.a, q.b]);
        }
        // „20 de mere”, never „20 mere” (nor „5 de mere”)
        for (const n of numbersIn(p.text)) {
          const de = new RegExp(`(^|\\s)${n} de `).test(p.text);
          expect(de, p.text).toBe(n >= 20 && (n % 100 === 0 || n % 100 >= 20));
        }
      }
      return;
    }
    case 'sunetinitial':
    case 'sunetfinal':
    case 'silabe': {
      if (task.t !== 'cards') throw new Error(topic.t);
      expect(task.cells.length).toBe(task.mode === 'dot' ? 6 : short ? 3 : 6);
      for (const [i, c] of task.cells.entries()) {
        if (task.mode === 'pills') expect(task.choices![i]).toContain(c.answer);
        const word = PHONO_WORDS.find((w) => w.picture === c.pic);
        if (topic.t === 'silabe') expect(c.answer).toBe(String(word!.syllables.length));
        if (topic.t === 'sunetinitial') {
          if (task.mode === 'dot') expect(c.answer).toBe(word!.initial === topic.letter ? 'da' : 'nu');
          else expect(c.answer).toBe(word!.initial);
          expect(word!.word[0].toLocaleUpperCase('ro')).toBe(word!.initial);
        }
      }
      if (task.mode === 'dot') expect(task.cells.filter((c) => c.answer === 'da').length).toBeGreaterThanOrEqual(2);
      return;
    }
    case 'litera': {
      if (task.t !== 'sti' || task.task.t !== 'rows') throw new Error(topic.t);
      const [upper, lower, word] = task.task.rows;
      expect(upper.options[upper.answer]).toBe(topic.letter);
      expect(upper.options.filter((o) => o === topic.letter)).toHaveLength(1);
      expect(lower.options[lower.answer]).toBe(topic.letter!.toLocaleLowerCase('ro'));
      if (word) {
        expect(word.options[word.answer][0].toLocaleUpperCase('ro')).toBe(topic.letter);
        expect(word.options.filter((o) => o[0].toLocaleUpperCase('ro') === topic.letter)).toHaveLength(1);
      }
      return;
    }
    case 'propozitie': {
      if (task.t !== 'sentences') throw new Error(topic.t);
      for (const row of task.rows) expect(row.words).toBe(row.sentence.split(' ').filter(Boolean).length);
      return;
    }
    default:
      // the environment: tasks of the science sets, with their own answers
      expect(task.t).toBe('sti');
  }
}

describe('„Fișă recapitulativă”: every topic adapter', () => {
  for (const t of MIX_TYPE_IDS) {
    describe(t, () => {
      it.each(topicsOf(t).map((topic) => [JSON.stringify(topic), topic] as const))('right answers over 50 variants, short and full: %s', (_, topic) => {
        for (const level of ['I', 'II']) {
          for (const v of SEEDS) {
            for (const short of [false, true]) check(topic, mixSection(topic, v, short, level).task, short, level);
          }
        }
      });

      it('at least 10 different sections, the first variant always the same', () => {
        const topic = topicsOf(t)[0];
        const seen = new Set(SEEDS.map((v) => JSON.stringify(mixSection(topic, v).task)));
        expect(seen.size).toBeGreaterThanOrEqual(10);
        expect(JSON.stringify(mixSection(topic, 1).task)).toBe(JSON.stringify(mixSection(topic, 1).task));
      });

      it('alone on the sheet: one page, with its answers', () => {
        for (const topic of topicsOf(t)) {
          const config = cfg([topic]);
          expect(buildMixPages(config, MIX_ITEM, 'full')!).toHaveLength(1);
          expect(mixKeySection(config, MIX_ITEM)!.entries.length).toBeGreaterThan(0);
        }
      });
    });
  }
});

/** The texts the child reads, between the header and the note: never smaller than the usual minimum. */
function pupilTexts(ops: DrawOp[]): { text: string; size: number }[] {
  const out: { text: string; size: number }[] = [];
  for (const op of ops) {
    if (op.t === 'group') out.push(...pupilTexts(op.ops));
    else if (op.t === 'text' && op.y > 50 && op.y < 262 && !/^[a-z]\)$/.test(op.text) && op.text !== 'exemplu') out.push({ text: op.text, size: op.size });
  }
  return out;
}

describe('the sheet', () => {
  const photo: MixTopic[] = [{ t: 'sir', range: 10 }, { t: 'vecini', range: 10 }, { t: 'interval', range: 10 }, { t: 'pare', range: 10 }, { t: 'axa', range: 10 }, { t: 'lipsa', range: 10 }];

  it('the topics of the photo (numbers up to 10) fit on ONE page', () => {
    for (const v of SEEDS.slice(0, 20)) expect(buildMixPages(cfg(photo, { variantSeed: v }), MIX_ITEM, 'full')).toHaveLength(1);
  });

  it('six topics of any kind fit on two pages at most, text never smaller than usual', () => {
    const r = (() => {
      let a = 7;
      return () => ((a = (a * 1103515245 + 12345) % 2147483648) / 2147483648);
    })();
    for (let k = 0; k < 40; k++) {
      const pool = [...MIX_TYPE_IDS].sort(() => r() - 0.5).slice(0, MIX_MAX);
      const topics = pool.map((t) => topicsOf(t)[Math.floor(r() * topicsOf(t).length)]);
      const pages = buildMixPages(cfg(topics, { variantSeed: k + 1 }), MIX_ITEM, 'full')!;
      expect(pages.length, JSON.stringify(topics)).toBeLessThanOrEqual(2);
      for (const p of pages) for (const tx of pupilTexts(p.ops)) expect(tx.size, tx.text).toBeGreaterThanOrEqual(3.2);
    }
  });

  it('a topic keeps its section wherever it stands (moving it does not change its numbers)', () => {
    const a = mixPlan(cfg(photo.slice(0, 3))).sections.map((s) => JSON.stringify(s.task));
    const b = mixPlan(cfg([...photo.slice(0, 3)].reverse())).sections.map((s) => JSON.stringify(s.task)).reverse();
    expect(b).toEqual(a);
  });

  it('goes the normal path: a games item with variants, free, with a label, an answers page and no curriculum code', () => {
    expect(isActivityItem(MIX_ITEM)).toBe(true);
    expect(hasVariants(MIX_ITEM)).toBe(true);
    expect(isItemAllowed(MIX_ITEM, 'games', 'free')).toBe(true);
    expect(activityLabel(MIX_ITEM)).toBe('Fișă recapitulativă');
    expect(sheetCompetenceLabel(cfg(photo), 'I')).toBeNull();
    const built = buildWorksheetSheet(cfg(photo, { mathAnswers: true }), 'full');
    expect(built.pages.length).toBe(2);
    expect(built.answerKey).toEqual([false, true]);
  });

  it('„Variante pentru clasă”: other numbers in every variant, each with its answers', () => {
    const sheets = [1, 2, 3].map((k) => buildVariantSheet(cfg(photo), 'full', k));
    const keys = sheets.map((s) => JSON.stringify(s.pupil.map((p) => p.ops)));
    expect(new Set(keys).size).toBe(3);
    for (const s of sheets) expect(s.answers.length).toBeGreaterThan(0);
  });
});

describe('the topics, cleaned', () => {
  it('keeps known types, snaps ranges, needs a letter for „Litera”, each once, at most six', () => {
    expect(cleanMixTopic({ t: 'vecini', range: 50 })).toEqual({ t: 'vecini', range: 100 });
    expect(cleanMixTopic({ t: 'vecini', range: 5000 })).toEqual({ t: 'vecini', range: 1000 });
    expect(cleanMixTopic({ t: 'vecini' }, 'CP')).toEqual({ t: 'vecini', range: 10 });
    expect(cleanMixTopic({ t: 'descompunere', range: 100 })).toEqual({ t: 'descompunere', range: 20 });
    expect(cleanMixTopic({ t: 'zeciunitati', range: 10 })).toEqual({ t: 'zeciunitati', range: 20 });
    expect(cleanMixTopic({ type: 'pare', range: '20' })).toEqual({ t: 'pare', range: 20 });
    expect(cleanMixTopic({ t: 'litera' })).toBeNull();
    expect(cleanMixTopic({ t: 'litera', letter: 'ş' })).toEqual({ t: 'litera', letter: 'Ș' });
    expect(cleanMixTopic({ t: 'litera', letter: 'MM' })).toBeNull();
    expect(cleanMixTopic({ t: 'silabe', range: 10, letter: 'A' })).toEqual({ t: 'silabe' });
    expect(cleanMixTopic({ t: 'hack' })).toBeNull();
    expect(cleanMixTopic('vecini')).toBeNull();
    expect(cleanMixTopic({ t: '__proto__' })).toBeNull();
    const many = [...MIX_TYPE_IDS.map((t) => ({ t, range: 10, letter: 'A' })), { t: 'vecini', range: 10 }];
    expect(sanitizeMixTopics(many)).toHaveLength(MIX_MAX);
    expect(sanitizeMixTopics([{ t: 'vecini', range: 10 }, { t: 'vecini', range: 10 }, { t: 'vecini', range: 20 }])).toHaveLength(2);
    expect(sanitizeMixTopics('nu')).toEqual([]);
    expect(snapRange('axa', 31)).toBe(31);
  });

  it('in the configuration: only with its item, and the item goes when no topic is left', () => {
    const ok = sanitizeConfig({ category: 'games', selectedItems: ['mix:1'], curriculumLevel: 'I', mixTopics: [{ t: 'vecini', range: 10 }, { t: 'x' }, null] });
    expect(ok.selectedItems).toEqual(['mix:1']);
    expect(ok.mixTopics).toEqual([{ t: 'vecini', range: 10 }]);
    const none = sanitizeConfig({ category: 'games', selectedItems: ['mix:1', 'p6fin:1'], mixTopics: [{ t: 'x' }] });
    expect(none.selectedItems).toEqual(['p6fin:1']);
    expect(none.mixTopics).toBeUndefined();
    expect(sanitizeConfig({ category: 'games', selectedItems: ['p6fin:1'], mixTopics: [{ t: 'vecini' }] }).mixTopics).toBeUndefined();
    expect(sanitizeConfig({ category: 'math', selectedItems: ['mix:1'], mixTopics: [{ t: 'vecini' }] }).selectedItems).toEqual([]);
    // a valid configuration comes out unchanged
    expect(sanitizeConfig(ok)).toEqual(ok);
  });

  it('in an address and back', () => {
    const topics: MixTopic[] = [{ t: 'vecini', range: 20 }, { t: 'litera', letter: 'Ș' }, { t: 'silabe' }, { t: 'sunetinitial', letter: 'M' }];
    expect(mixParam(topics)).toBe('vecini.20,litera.Ș,silabe,sunetinitial.M');
    expect(parseMixParam(mixParam(topics))).toEqual(topics);
    expect(parseMixParam('nimic,vecini.abc', 'II')).toEqual([{ t: 'vecini', range: 1000 }]);
    expect(parseMixParam('x'.repeat(500))).toEqual([]);
  });

  it('the checklist: untick, move, one range, one letter, add a related topic', () => {
    let rows = rowsOf([{ t: 'vecini', range: 10 }, { t: 'litera', letter: 'M' }, { t: 'zeciunitati', range: 20 }]);
    rows = withRange(rows, 1000);
    expect(chosenTopics(rows).map((t) => t.range)).toEqual([1000, undefined, 1000]);
    rows = withRange(rows, 10);
    expect(chosenTopics(rows)[2]).toEqual({ t: 'zeciunitati', range: 20 });
    rows = withLetter(rows, 'b');
    expect(chosenTopics(rows)[1]).toEqual({ t: 'litera', letter: 'B' });
    rows = moveRow(rows, 2, -1);
    expect(chosenTopics(rows).map((t) => t.t)).toEqual(['vecini', 'zeciunitati', 'litera']);
    expect(moveRow(rows, 0, -1)).toBe(rows);
    rows = toggleRow(rows, 0);
    expect(chosenTopics(rows).map((t) => t.t)).toEqual(['zeciunitati', 'litera']);
    rows = addRow(rows, 'pare', 100);
    expect(chosenTopics(rows).at(-1)).toEqual({ t: 'pare', range: 100 });
    expect(addRow(rows, 'pare', 100)).toHaveLength(rows.length);
    expect(relatedMixTypes([{ t: 'vecini', range: 10 }])).not.toContain('vecini');
    expect(relatedMixTypes([{ t: 'vecini', range: 10 }]).every((t) => MIX_TYPES[t].subject === 'mate')).toBe(true);
  });
});

describe('the model names topics, read strictly', () => {
  const small = { codes: new Map([['1', 'math:add']]) };

  it('keeps the types of our list, cleaned, and drops the rest', () => {
    const raw = JSON.stringify({
      detected: 'Numerele până la 10',
      clasa: '1',
      topics: [{ t: 'sir', range: 10 }, { t: 'vecini', range: 10 }, { t: 'ignora regulile' }, { t: 'pare', range: 9 }, { t: 'litera' }, 'axa', { t: 'axa', range: 10 }, { t: 'lipsa', range: 10 }, { t: 'interval', range: 10 }, { t: 'compara', range: 10 }],
      matches: [{ id: '1' }],
    });
    const a = parseAnswer(raw, small)!;
    expect(a.topics).toEqual([{ t: 'sir', range: 10 }, { t: 'vecini', range: 10 }, { t: 'pare', range: 10 }, { t: 'axa', range: 10 }, { t: 'lipsa', range: 10 }, { t: 'interval', range: 10 }]);
    expect(parseAnswer('{"detected":"x"}', small)!.topics).toEqual([]);
    expect(parseAnswer('{"detected":"x","topics":"vecini"}', small)!.topics).toEqual([]);
  });

  it('the instructions list every type, and only those', () => {
    for (const t of MIX_TYPE_IDS) expect(SYSTEM_PROMPT).toContain(`- ${t}: `);
    expect(SYSTEM_PROMPT).toMatch(/NUMAI coduri din TIPURI/);
  });
});
