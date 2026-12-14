/**
 * „Test reprodus”: the test of a photographed test, written NEW by a model (din-poza/repro.ts) and checked here, in
 * code, before it is ever drawn. The shape is strict (cleanReproTest): a subject from a closed list, the class, the
 * sections with their points, 3 or 4 answers, the style of the letters, the points „din oficiu”, and the items. Every item
 * with a calculation (`math`) is solved here (din-poza/expr.ts, never `eval`): the answer marked must be the one
 * computed, exactly one answer may be right, the answers must differ and every number must be in the range of the class.
 * An item that fails is dropped; a test left with fewer than REPRO_MIN items is no test (the sheet then falls back to
 * our topics). Items without a calculation (Comunicare, the environment) were checked by a second short call of the
 * model; on the answers page they carry a note for the teacher.
 *
 * The test lives in the sheet's configuration (config.reproTest) and is cleaned again each time it is opened, so a
 * saved or tampered configuration cannot print a wrong answer for a calculation. The order of the answers is ours:
 * seeded, with the right letters spread evenly (never three alike in a row); the seed is new for every photo, and
 * „Altă variantă” / „Variante pentru clasă” shuffle the items inside each section and the answers again.
 *
 * No imports of the sheets: the store, the route and the page use it.
 */
import { ExprError, compare, evaluate, normalizeSymbols, numbersIn, solve, solveSymbols } from '@/lib/din-poza/expr';

export const REPRO_MIN = 5;
export const REPRO_MAX_ITEMS = 30;
const Q_MAX = 320;
const OPT_MAX = 70;
const STORY_TITLE_MAX = 60;
const STORY_MAX = 900;

export const REPRO_SUBJECTS = [
  'Matematică',
  'Matematică și explorarea mediului',
  'Comunicare în limba română',
  'Limba și literatura română',
  'Limba română',
  'Explorarea mediului',
  'Științe ale naturii',
  'Limba engleză',
  'Istorie',
  'Geografie',
  'Educație civică',
  'Dezvoltare personală',
] as const;
export type ReproSubject = (typeof REPRO_SUBJECTS)[number];

export type ReproLevel = 'CP' | 'I' | 'II' | 'III' | 'IV';
const LEVEL_OF: Record<string, ReproLevel> = { P: 'CP', CP: 'CP', '0': 'CP', '1': 'I', I: 'I', '2': 'II', II: 'II', '3': 'III', III: 'III', '4': 'IV', IV: 'IV' };
/** The largest number of a class (the programme; contests stay inside it). */
export const LEVEL_LIMIT: Record<ReproLevel, number> = { CP: 31, I: 100, II: 1000, III: 10_000, IV: 1_000_000 };

export type ReproMath =
  | { expr: string; solve?: 'x' }
  | { kind: 'compare'; left: string; right: string }
  | { kind: 'days'; day: string; known: string; ask: string; plus?: number }
  | { kind: 'count'; from: number; to: number; filter: 'all' | 'odd' | 'even'; inclusive: boolean }
  | { kind: 'neighbors'; n: number }
  | { kind: 'parity'; want: 'odd' | 'even' }
  | { kind: 'symbols'; equations: string[]; ask: string };

export interface ReproItem {
  section: number;
  /** A short name of the kind of question („suma vecinilor”), for the log and the tests; never printed. */
  type: string;
  question: string;
  options: string[];
  /** The right answer, as the model wrote it (the order on the page is ours). */
  correct: number;
  points: number;
  math?: ReproMath;
  /** How the answer was checked: 'code' (solved here), 'model' (a second call agreed), 'none' (not checked). */
  check: 'code' | 'model' | 'none';
  /** The requirement of the photo it stands for (its index in the model's `source`). */
  sourceIndex?: number;
}

export interface ReproTest {
  v: 1;
  /** The seed of the order of the answers: new for every photo. */
  seed: number;
  subject: ReproSubject;
  level: ReproLevel;
  sections: { title: string | null; points: number }[];
  optionsCount: 3 | 4;
  letterStyle: 'upper' | 'lower';
  /** The points „din oficiu” (0 when the photo has none). */
  oficiu: number;
  /** The largest number on the photo: the test keeps to its range (numberLimit). */
  maxNumber?: number;
  /** How many requirements the photo has (one item each); absent: not known. */
  sourceCount?: number;
  /** How many items were written again after their first version was refused (repro.ts repair). */
  repaired?: number;
  story?: { title: string; text: string };
  items: ReproItem[];
}

/** The requirements of the photo left without an item (none could be made right): 0 when not known. */
export const reproMissing = (t: Pick<ReproTest, 'sourceCount' | 'items'>) => Math.max(0, (t.sourceCount ?? 0) - t.items.length);

// ───────────────────────── plain text ─────────────────────────

/** Letters, figures, the signs of a question and the drawings ■ ▲ ●. */
const SAFE = /^[A-Za-zĂÂÎȘȚăâîșț0-9 .,!?;:„”"'’\-–—()[\]+−×·:=<>/…%■▲●_]*$/;

/** ş ţ → ș ț, one line, spaces tidied; null when empty, too long or with other characters. */
export function reproText(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const s = normalizeSymbols(value.normalize('NFC'))
    .replace(/ş/g, 'ș').replace(/Ş/g, 'Ș').replace(/ţ/g, 'ț').replace(/Ţ/g, 'Ț')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
  // no markup, even made of allowed signs („<b>”, „</i>”)
  if (!s || s.length > max || !SAFE.test(s) || /<\/?[a-z]/i.test(s)) return null;
  return s;
}

export const foldText = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Characters of films, cartoons and games: never on our sheets (the prompt asks for ordinary names). */
const BRANDS = ['elsa', 'anna si elsa', 'rapunzel', 'olaf', 'mickey', 'minnie', 'spiderman', 'spider-man', 'batman', 'superman', 'peppa', 'pikachu', 'pokemon', 'sonic', 'mario', 'luigi', 'barbie', 'stitch', 'bluey', 'moana', 'shrek', 'ariel', 'simba', 'nemo', 'frozen', 'paw patrol', 'masha', 'hello kitty', 'minecraft', 'mcqueen', 'winnie', 'scooby', 'ladybug', 'cat noir', 'elsa si anna', 'spongebob', 'garfield', 'tom si jerry', 'ninjago', 'lego', 'dora'];
export function hasBrand(text: string): boolean {
  const words = ` ${foldText(text).replace(/[^a-z0-9-]+/g, ' ')} `;
  return BRANDS.some((b) => words.includes(` ${b} `));
}

// ───────────────────────── the days of the week ─────────────────────────

export const DAYS = ['luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă', 'duminică'];
const DAY_WORDS: Record<string, number> = { alaltaieri: -2, ieri: -1, azi: 0, astazi: 0, maine: 1, poimaine: 2 };
const dayIndex = (s: string) => DAYS.findIndex((d) => foldText(d) === foldText(s.trim().replace(/[.,!?]$/, '')));

// ───────────────────────── one item ─────────────────────────

const int = (v: unknown, lo: number, hi: number): number | null => (typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi ? v : null);
const same = (s: string) => foldText(s).replace(/\s+/g, ' ').trim();

/** The calculation, in its strict shape, or null. */
export function cleanMath(raw: unknown): ReproMath | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === 'string' && v.length <= 160 ? normalizeSymbols(v.normalize('NFC')).trim() : null);
  switch (r.kind) {
    case undefined:
    case 'expr': {
      const expr = str(r.expr);
      if (!expr) return null;
      return r.solve === 'x' ? { expr, solve: 'x' } : r.solve === undefined || r.solve === null ? { expr } : null;
    }
    case 'compare': {
      const left = str(r.left), right = str(r.right);
      return left && right ? { kind: 'compare', left, right } : null;
    }
    case 'days': {
      const day = str(r.day), known = str(r.known), ask = str(r.ask);
      const plus = r.plus === undefined || r.plus === null ? 0 : int(r.plus, 0, 60);
      if (!day || !known || !ask || plus === null || dayIndex(day) < 0) return null;
      if (!(foldText(known) in DAY_WORDS) || !(foldText(ask) in DAY_WORDS)) return null;
      return { kind: 'days', day, known: foldText(known), ask: foldText(ask), ...(plus ? { plus } : {}) };
    }
    case 'count': {
      const from = int(r.from, 0, 1_000_000), to = int(r.to, 0, 1_000_000);
      const filter = r.filter === 'odd' || r.filter === 'even' ? r.filter : r.filter === 'all' || r.filter === undefined ? 'all' : null;
      if (from === null || to === null || from > to || !filter || typeof r.inclusive !== 'boolean') return null;
      return { kind: 'count', from, to, filter, inclusive: r.inclusive };
    }
    case 'neighbors': {
      const n = int(r.n, 1, 1_000_000);
      return n === null ? null : { kind: 'neighbors', n };
    }
    case 'parity':
      return r.want === 'odd' || r.want === 'even' ? { kind: 'parity', want: r.want } : null;
    case 'symbols': {
      const equations = Array.isArray(r.equations) ? r.equations.slice(0, 5).map(str) : [];
      const ask = str(r.ask);
      if (!ask || !equations.length || equations.length > 4 || equations.some((e) => !e)) return null;
      return { kind: 'symbols', equations: equations as string[], ask };
    }
    default:
      return null;
  }
}

/** The numbers a calculation uses (each number of the question must be among them). */
function mathNumbers(m: ReproMath): number[] {
  if ('expr' in m) return numbersIn(m.expr);
  switch (m.kind) {
    case 'compare': return [...numbersIn(m.left), ...numbersIn(m.right)];
    case 'days': return m.plus ? [m.plus] : [];
    case 'count': return [m.from, m.to];
    case 'neighbors': return [m.n];
    case 'parity': return [];
    case 'symbols': return [...m.equations.flatMap(numbersIn), ...numbersIn(m.ask)];
  }
}

const oneNumber = (s: string): number | null => {
  const ns = numbersIn(s);
  return ns.length === 1 ? ns[0] : null;
};

/** The ends of an interval said in words: „de la 21 la 30”, „mai mari decât 21 și mai mici decât 30”. */
const ENDS = /\bde la \d+ (pana )?la \d+\b|\bmai mar[ei] decat \d+,? si mai mic[i]? decat \d+\b/;

export type Verdict = { ok: true } | { ok: false; reason: string };

/**
 * The calculation of an item against its answers: the answer marked is the one computed, exactly one is right, every
 * number in the range of the class. Never throws.
 */
export function verifyMath(item: Pick<ReproItem, 'question' | 'options' | 'correct' | 'math'>, limit: number): Verdict {
  const m = item.math;
  if (!m) return { ok: false, reason: 'fără calcul' };
  const no = (reason: string): Verdict => ({ ok: false, reason });
  try {
    // the question's numbers are the calculation's (not a calculation of something else)
    const used = new Set(mathNumbers(m));
    // a number of the question is in the calculation, or its two neighbours are („suma vecinilor lui 14” → 13 + 15)
    const inCalc = (n: number) => used.has(n) || (used.has(n - 1) && used.has(n + 1));
    if (!('kind' in m && m.kind === 'parity') && numbersIn(item.question).some((n) => !inCalc(n))) return no('numerele întrebării nu sunt în calcul');
    const all = [...numbersIn(item.question), ...item.options.flatMap(numbersIn)];
    if (all.some((n) => n > limit)) return no('număr peste domeniul clasei');
    // „Câte numere sunt între 21 și 30?”: are 21 and 30 counted? Two answers can be right: the ends must be said
    const fq = foldText(item.question);
    if (/\bcate\b.*\bintre\b/.test(fq) && !ENDS.test(fq)) return no('„între” fără capete');
    const numeric = (answer: number): Verdict => {
      if (!Number.isInteger(answer) || answer < 0 || answer > limit) return no('rezultat în afara domeniului');
      const values = item.options.map(oneNumber);
      if (values.some((v) => v === null)) return no('o variantă nu e un număr');
      const right = values.map((v, i) => (v === answer ? i : -1)).filter((i) => i >= 0);
      if (right.length !== 1) return no(right.length ? 'mai multe variante corecte' : 'nicio variantă corectă');
      return right[0] === item.correct ? { ok: true } : no('răspunsul marcat e greșit');
    };
    if ('expr' in m) return numeric(m.solve === 'x' ? solve(m.expr, 'x') : evaluate(m.expr));
    switch (m.kind) {
      case 'compare': {
        const sign = compare(m.left, m.right);
        const opts = item.options.map((o) => o.trim());
        if (!opts.every((o) => o === '<' || o === '>' || o === '=')) return no('variantele nu sunt semne');
        return opts.indexOf(sign) === item.correct ? { ok: true } : no('răspunsul marcat e greșit');
      }
      case 'days': {
        const shift = DAY_WORDS[foldText(m.ask)] - DAY_WORDS[foldText(m.known)];
        if (dayIndex(m.day) < 0 || !Number.isInteger(shift)) return no('zi necunoscută');
        const k = (dayIndex(m.day) + shift + (m.plus ?? 0)) % 7;
        const answer = DAYS[(k + 7) % 7];
        const right = item.options.map((o, i) => (dayIndex(o) === DAYS.indexOf(answer) ? i : -1)).filter((i) => i >= 0);
        if (right.length !== 1) return no('ziua corectă nu apare o dată');
        return right[0] === item.correct ? { ok: true } : no('răspunsul marcat e greșit');
      }
      case 'count': {
        // the ends said in words, as the calculation counts them
        const said = m.inclusive
          ? new RegExp(`\\bde la ${m.from} (pana )?la ${m.to}\\b`).test(fq)
          : new RegExp(`\\bmai mar[ei] decat ${m.from},? si mai mic[i]? decat ${m.to}\\b`).test(fq);
        if (!said) return no('capetele intervalului nu sunt spuse');
        const lo = m.inclusive ? m.from : m.from + 1;
        const hi = m.inclusive ? m.to : m.to - 1;
        let n = 0;
        for (let v = lo; v <= hi; v++) if (m.filter === 'all' || (m.filter === 'odd') === (v % 2 === 1)) n++;
        return numeric(n);
      }
      case 'neighbors': {
        // „neighbors” is for „Vecinii lui N sunt: a și b”; a sum or a difference of them asked with one number per answer
        // is computed as such (the model should write it as an expression), never refused for want of pairs
        if (item.options.every((o) => numbersIn(o).length === 1)) {
          const fq = foldText(item.question);
          const sum = /\bsuma\b/.test(fq), diff = /\bdiferent/.test(fq);
          if (sum === diff || /\begal/.test(fq)) return no('vecini: variantele nu sunt perechi');
          return numeric(sum ? 2 * m.n : 2);
        }
        const want = `${m.n - 1},${m.n + 1}`;
        const pairs = item.options.map((o) => numbersIn(o).sort((a, b) => a - b).join(','));
        const right = pairs.map((p, i) => (p === want ? i : -1)).filter((i) => i >= 0);
        if (m.n + 1 > limit) return no('număr peste domeniul clasei');
        if (right.length !== 1) return no('vecinii corecți nu apar o dată');
        return right[0] === item.correct ? { ok: true } : no('răspunsul marcat e greșit');
      }
      case 'parity': {
        const values = item.options.map(oneNumber);
        if (values.some((v) => v === null)) return no('o variantă nu e un număr');
        const right = values.map((v, i) => ((v! % 2 === 1) === (m.want === 'odd') ? i : -1)).filter((i) => i >= 0);
        if (right.length !== 1) return no('nu e exact un număr cu paritatea cerută');
        return right[0] === item.correct ? { ok: true } : no('răspunsul marcat e greșit');
      }
      case 'symbols': {
        // the equalities are on the page as they were solved
        const flat = (s: string) => s.replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/[×·*]/g, '×');
        const q = flat(item.question);
        if (!m.equations.every((e) => q.includes(flat(e)))) return no('egalitățile nu sunt în întrebare');
        const { values, answer } = solveSymbols(m.equations, m.ask);
        if (Object.values(values).some((v) => v > limit)) return no('număr peste domeniul clasei');
        return numeric(answer);
      }
    }
  } catch (err) {
    return no(err instanceof ExprError ? `calcul: ${err.message}` : 'calcul greșit');
  }
}

/**
 * One item in its strict shape (no check of the answer yet), or null with why. `optionsCount` answers (a comparison has
 * its three signs), different from one another, a right one among them.
 */
export function cleanItem(raw: unknown, test: Pick<ReproTest, 'sections' | 'optionsCount'>): { item: ReproItem } | { reason: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { reason: 'item invalid' };
  const r = raw as Record<string, unknown>;
  const section = int(r.section ?? 0, 0, test.sections.length - 1);
  if (section === null) return { reason: 'secțiune necunoscută' };
  const question = reproText(r.question, Q_MAX);
  if (!question || question.length < 3) return { reason: 'întrebare invalidă' };
  const math = r.math === undefined || r.math === null ? undefined : cleanMath(r.math);
  if (math === null) return { reason: 'calcul invalid' };
  if (!Array.isArray(r.options)) return { reason: 'variante lipsă' };
  const options = r.options.map((o) => reproText(typeof o === 'number' ? String(o) : o, OPT_MAX));
  const count = math && 'kind' in math && math.kind === 'compare' ? 3 : test.optionsCount;
  if (options.length !== count || options.some((o) => !o)) return { reason: 'număr greșit de variante' };
  if (new Set((options as string[]).map(same)).size !== options.length) return { reason: 'variante la fel' };
  const correct = int(r.correct, 0, options.length - 1);
  if (correct === null) return { reason: 'răspuns lipsă' };
  const points = int(r.points, 1, 50) ?? test.sections[section].points;
  const type = typeof r.type === 'string' ? r.type.replace(/[^A-Za-zĂÂÎȘȚăâîșț0-9 -]/g, '').slice(0, 40).trim() : '';
  const check = r.check === 'model' ? 'model' : 'none';
  if (hasBrand([question, ...(options as string[])].join(' '))) return { reason: 'personaj de marcă' };
  const sourceIndex = int(r.sourceIndex, 0, 59);
  return { item: { section, type, question, options: options as string[], correct, points, ...(math ? { math } : {}), check: math ? 'code' : check, ...(sourceIndex !== null ? { sourceIndex } : {}) } };
}

/** The test's frame (everything but the items), or null. */
export function cleanFrame(raw: unknown, fallbackLevel?: string): Omit<ReproTest, 'items' | 'seed' | 'v'> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const subject = REPRO_SUBJECTS.find((s) => typeof r.subject === 'string' && same(s) === same(r.subject));
  const level = LEVEL_OF[String(r.level ?? '').trim().toUpperCase()] ?? LEVEL_OF[fallbackLevel ?? ''];
  if (!subject || !level) return null;
  const sections = (Array.isArray(r.sections) ? r.sections.slice(0, 4) : [])
    .map((s) => {
      if (!s || typeof s !== 'object') return null;
      const o = s as Record<string, unknown>;
      const points = int(o.points, 1, 50);
      const title = o.title === null || o.title === undefined || o.title === '' ? null : reproText(o.title, 40);
      return points === null || title === undefined || (o.title && !title) ? null : { title, points };
    })
    .filter((s): s is { title: string | null; points: number } => !!s);
  if (!sections.length || sections.length !== (Array.isArray(r.sections) ? Math.min(4, r.sections.length) : 0)) return null;
  const optionsCount = r.optionsCount === 3 || r.optionsCount === 4 ? r.optionsCount : null;
  if (!optionsCount) return null;
  const letterStyle = r.letterStyle === 'lower' ? 'lower' : 'upper';
  const oficiu = int(r.oficiu ?? 0, 0, 30);
  if (oficiu === null) return null;
  let story: ReproTest['story'];
  if (r.story && typeof r.story === 'object') {
    const s = r.story as Record<string, unknown>;
    const title = reproText(s.title, STORY_TITLE_MAX);
    const text = reproText(s.text, STORY_MAX);
    if (!title || !text || text.length < 40 || hasBrand(`${title} ${text}`)) return null;
    story = { title, text };
  }
  const maxNumber = int(r.maxNumber, 1, LEVEL_LIMIT[level]);
  return { subject, level, sections, optionsCount, letterStyle, oficiu, ...(maxNumber ? { maxNumber } : {}), ...(story ? { story } : {}) };
}

/**
 * The largest number the test may use: the photo's range with a little room (×1,2 or +5, whichever is more), never
 * beyond the class. A contest of December in clasa I goes to ~31: the new test is not harder than the photo.
 */
export function numberLimit(t: Pick<ReproTest, 'level' | 'maxNumber'>): number {
  const cls = LEVEL_LIMIT[t.level];
  if (!t.maxNumber) return cls;
  return Math.min(cls, Math.max(Math.ceil(t.maxNumber * 1.2), t.maxNumber + 5));
}

/** Words of the environment („Explorarea mediului”) in the photo's requirements. */
const ENV_WORDS = /\b(anima\w*|plant\w*|anotimp\w*|vietuito\w*|domestic\w*|salbatic\w*|insect\w*|pasar\w*|pasari|frunz\w*|radacin\w*|tulpin\w*|flo(are|ri)|fruct\w*|seminț\w*|semint\w*|corpul\w*|simtur\w*|mediu\w*|natur\w*|vreme\w*|ploai\w*|zapad\w*|apa|aerul|soarele|luna|pamant\w*|magnet\w*|lumin\w*|hran\w*|puii|habitat\w*|ciclul)\b/;

/**
 * The subject as on the photo, and only its items: „Matematică” keeps only items with a calculation; „Matematică și
 * explorarea mediului” stays only when the photo had environment items (its requirements say so, when we have them)
 * and some are left, else it is „Matematică” with the calculations only. The model must not add another subject.
 */
export function settleSubject<T extends Pick<ReproTest, 'subject'>>(frame: T, items: ReproItem[], source?: string[]): { frame: T; items: ReproItem[] } {
  if (frame.subject === 'Matematică și explorarea mediului') {
    const photoHasEnv = source === undefined || source.some((x) => ENV_WORDS.test(foldText(x)));
    const env = items.filter((it) => !it.math);
    if (!photoHasEnv || !env.length) return { frame: { ...frame, subject: 'Matematică' }, items: items.filter((it) => it.math) };
  }
  if (frame.subject === 'Matematică') return { frame, items: items.filter((it) => it.math) };
  return { frame, items };
}

/**
 * A reproduced test from the configuration (or the model, through repro.ts), cleaned and checked again: the items whose
 * calculation fails are dropped. Null when it is not one, or fewer than REPRO_MIN items are left.
 */
export function cleanReproTest(raw: unknown, fallbackLevel?: string): ReproTest | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const frame = cleanFrame(r, fallbackLevel);
  if (!frame || !Array.isArray(r.items)) return null;
  const limit = numberLimit(frame);
  const kept: ReproItem[] = [];
  for (const x of r.items.slice(0, REPRO_MAX_ITEMS)) {
    const c = cleanItem(x, frame);
    if (!('item' in c)) continue;
    if (c.item.math && !verifyMath(c.item, limit).ok) continue;
    kept.push(c.item);
  }
  const settled = settleSubject(frame, kept);
  if (settled.items.length < REPRO_MIN) return null;
  const seed = int(r.seed, 1, 2 ** 31 - 1) ?? 1;
  const sourceCount = int(r.sourceCount, settled.items.length, 60);
  const repaired = int(r.repaired, 1, 60);
  return { v: 1, seed, ...settled.frame, ...(sourceCount !== null ? { sourceCount } : {}), ...(repaired !== null ? { repaired } : {}), items: settled.items };
}

/** The total of the test: the items' points and the points „din oficiu”. */
export const reproTotal = (t: Pick<ReproTest, 'items' | 'oficiu'>) => t.items.reduce((a, it) => a + it.points, 0) + t.oficiu;

// ───────────────────────── the order of the answers ─────────────────────────

function rand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffled<T>(xs: readonly T[], r: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * The place of the right answer on each item: the letter used least so far (ties: seeded), never the same letter three
 * times in a row. `sizes` is how many answers each item has.
 */
export function balancedLetters(sizes: number[], seed: number): number[] {
  const r = rand(seed);
  const used = new Array(Math.max(1, ...sizes)).fill(0);
  const out: number[] = [];
  for (const n of sizes) {
    const run = out.length >= 2 && out[out.length - 1] === out[out.length - 2] ? out[out.length - 1] : -1;
    const allowed = shuffled(Array.from({ length: n }, (_, i) => i).filter((i) => i !== run), r);
    // the least used among the allowed ones, so the letters stay even
    allowed.sort((a, b) => used[a] - used[b]);
    const pick = allowed[0];
    used[pick]++;
    out.push(pick);
  }
  return out;
}

/** An item with its answers in our order: the right one at `at`, the others shuffled around it. */
export function placeAnswer<T extends { options: string[]; correct: number }>(it: T, at: number, r: () => number): T {
  const others = shuffled(it.options.filter((_, i) => i !== it.correct), r);
  const options = [...others.slice(0, at), it.options[it.correct], ...others.slice(at)];
  return { ...it, options, correct: at };
}

/**
 * The items as printed in a variant: variant 1 keeps the model's order of the items (the order of difficulty), other
 * variants shuffle them inside each section; the answers are placed so the right letters are even.
 */
export function arrangeRepro(test: ReproTest, variant: number): ReproItem[] {
  const r = rand((test.seed ^ Math.imul(variant, 0x9e3779b1)) >>> 0);
  let items = [...test.items];
  if (variant > 1) {
    const bySection = test.sections.map((_, s) => shuffled(items.filter((it) => it.section === s), r));
    items = bySection.flat();
  } else items.sort((a, b) => a.section - b.section);
  const at = balancedLetters(items.map((it) => it.options.length), r() * 2 ** 31);
  return items.map((it, i) => placeAnswer(it, at[i], r));
}

/** A new seed for a new test (the route draws it; the tests pass their own). */
export const newSeed = (random: () => number = Math.random) => 1 + Math.floor(random() * (2 ** 31 - 2));
