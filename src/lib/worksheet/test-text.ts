/**
 * „Test asemănător”: the story written for a photographed test (din-poza handler, a second small call) — its shape, the
 * numbers we give it and the strict check of what comes back. No imports of the sheets: the route, the store and the
 * page use it.
 *
 * The model writes only the words. The numbers are ours (`storyNumbers`, from the range and the class, as the
 * programme allows), the question about them is checked to carry no number, and the answer is computed by our code. A
 * story that leaves out a number, repeats it, adds another one or is too long is refused (the sheet then takes a story
 * of our own pool, test-data.ts).
 */

export type TestOp = '+' | '−';

export interface TestText {
  title: string;
  /** The story, plain text, 4–7 short sentences. */
  text: string;
  /** The question of the problem about the two numbers (no figures in it). */
  question: string;
  a: number;
  b: number;
  op: TestOp;
}

export const TEST_TITLE_MAX = 60;
export const TEST_TEXT_MIN = 80;
export const TEST_TEXT_MAX = 650;
export const TEST_QUESTION_MAX = 120;

/** The letters, figures and signs a story may have (Romanian letters with ș ț with a comma, simple punctuation). */
const SAFE = /^[A-Za-zĂÂÎȘȚăâîșț0-9 .,!?;:„”"'’\-–—()]*$/;

/** ş ţ (cedilla) → ș ț (comma), one line, no control characters, spaces tidied. */
export function plainText(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const s = value
    .normalize('NFC')
    .replace(/ş/g, 'ș').replace(/Ş/g, 'Ș').replace(/ţ/g, 'ț').replace(/Ţ/g, 'Ț')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!s || s.length > max || !SAFE.test(s)) return null;
  return s;
}

const figures = (s: string) => (s.match(/\d+/g) ?? []).map(Number);

/** The numbers fit the operation: both at least 2, different; a subtraction leaves at least 2. */
export function numbersOk(a: number, b: number, op: TestOp, max = 1000): boolean {
  if (![a, b].every((n) => Number.isInteger(n) && n >= 2 && n <= max) || a === b) return false;
  return op === '+' ? a + b <= max : a - b >= 2;
}

/**
 * A story, cleaned, or null: a title, a text and a question in plain Romanian of the right lengths; the text has `a`
 * and `b` in figures, each exactly once, and no other figure; the title and the question none.
 */
/**
 * „de” after a number, as Romanian says it: 1–19 (and 101–119…) without it („16 ramuri”), 20 and up with it („23 de
 * ramuri”). Models write „16 de ramuri”; the teacher sees the story, but the sheet should not teach it wrong.
 */
export function deFix(text: string): string {
  return text.replace(/\b(\d+) de (?=[a-zăâîșț])/g, (all, n: string) => {
    const k = Number(n) % 100;
    return k >= 1 && k <= 19 ? `${n} ` : all;
  });
}

export function cleanTestText(raw: unknown): TestText | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const a = Number(r.a), b = Number(r.b);
  const op: TestOp | null = r.op === '+' ? '+' : r.op === '−' || r.op === '-' ? '−' : null;
  if (!op || !numbersOk(a, b, op)) return null;
  const title = plainText(r.title, TEST_TITLE_MAX);
  const plain = plainText(r.text, TEST_TEXT_MAX);
  const text = plain && deFix(plain);
  const question = plainText(r.question, TEST_QUESTION_MAX);
  if (!title || !text || !question || text.length < TEST_TEXT_MIN || !question.endsWith('?')) return null;
  if (figures(title).length || figures(question).length) return null;
  const nums = figures(text).sort((x, y) => x - y);
  if (nums.length !== 2 || nums[0] !== Math.min(a, b) || nums[1] !== Math.max(a, b)) return null;
  // a figure glued to letters („23mere”, „a2”) is not a number of the story
  if (/\d[A-Za-zĂÂÎȘȚăâîșț]|[A-Za-zĂÂÎȘȚăâîșț]\d/.test(text)) return null;
  // sentences: 3 to 9 (the story is 4–7 short lines)
  const sentences = text.split(/[.!?]+/).filter((x) => x.trim().length > 2).length;
  if (sentences < 3 || sentences > 9) return null;
  return { title, text, question, a, b, op };
}

// ───────────────────────── the numbers we give the story ─────────────────────────

const digitsOf = (n: number) => [n % 10, Math.floor(n / 10) % 10, Math.floor(n / 100) % 10];
/** The programme: clasa I without passing over ten up to 100; up to 1000 never (as mix-pages.ts). */
export const plainOps = (R: number, level?: string) => R >= 1000 || (R >= 100 && level !== 'II');
export const noCarry = (a: number, b: number) => digitsOf(a).every((d, i) => d + digitsOf(b)[i] < 10);
export const noBorrow = (a: number, b: number) => digitsOf(a).every((d, i) => d >= digitsOf(b)[i]);

/**
 * Two numbers for a story problem in range R (`max` caps it: a story of children on a hill stays under 100), with the
 * operation as the programme allows; `rand` a seeded source.
 */
export function storyNumbers(rand: () => number, R: number, op: TestOp, level?: string, max = 100): { a: number; b: number } {
  const top = Math.max(10, Math.min(R, max));
  const plain = plainOps(R, level) || plainOps(top, level);
  const int = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
  const lo = top >= 100 ? 5 : 2;
  for (let t = 0; t < 2000; t++) {
    if (op === '+') {
      const s = int(Math.max(2 * lo + 1, Math.ceil(top / 3)), top);
      const a = int(lo, s - lo);
      const b = s - a;
      if (numbersOk(a, b, op, top) && (!plain || noCarry(a, b))) return { a, b };
    } else {
      const a = int(Math.max(2 * lo + 2, Math.ceil(top / 3)), top);
      const b = int(lo, a - 2);
      if (numbersOk(a, b, op, top) && (!plain || noBorrow(a, b))) return { a, b };
    }
  }
  return op === '+' ? { a: 3, b: 4 } : { a: 7, b: 3 };
}

/** The result of the story's problem. */
export const storyResult = (t: Pick<TestText, 'a' | 'b' | 'op'>) => (t.op === '+' ? t.a + t.b : t.a - t.b);

/** The story fits the sheet: its numbers in the range, and passing over ten only where the programme has it. */
export function storyFits(t: Pick<TestText, 'a' | 'b' | 'op'>, R: number, level?: string): boolean {
  if (!numbersOk(t.a, t.b, t.op, R)) return false;
  if (!plainOps(R, level)) return true;
  return t.op === '+' ? noCarry(t.a, t.b) : noBorrow(t.a, t.b);
}

// ───────────────────────── in an address ─────────────────────────

/** The story in an address (&text=…, /generator from /din-poza): its fields as JSON. */
export const testTextParam = (t: TestText) => JSON.stringify({ title: t.title, text: t.text, question: t.question, a: t.a, b: t.b, op: t.op });

/** The address's story back, checked like any other; null when absent or wrong. */
export function parseTestTextParam(value: string | null | undefined): TestText | null {
  if (!value || value.length > 2000) return null;
  try {
    return cleanTestText(JSON.parse(value));
  } catch {
    return null;
  }
}

/** Why an edited story cannot be used (the teacher's textarea), or null when it can. */
export function storyProblem(t: TestText, text: string): string | null {
  if (cleanTestText({ ...t, text })) return null;
  return `Povestea trebuie să aibă numerele ${t.a} și ${t.b} (fiecare o singură dată), nicio altă cifră, 3–9 propoziții și cel mult ${TEST_TEXT_MAX} de caractere.`;
}
