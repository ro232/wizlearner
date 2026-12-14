/**
 * A small, safe calculator for the questions of a reproduced test (repro.ts): whole numbers, + − × :, parentheses, one
 * unknown (x, or a symbol ■ ▲ ●) and one equal sign. It never runs code: the text is cut into tokens from a closed list
 * (digits, the four signs, parentheses, the unknown), anything else is refused, and the tokens are read by a small
 * recursive parser into exact fractions. Long texts, deep parentheses and big numbers are refused too.
 *
 * A side with the unknown is kept as `k·x + c` (degree one: x·x is refused), so „x + x = 24” and „18 + x = 25 − 3” are
 * solved exactly; a division must give a whole number in the end (the answers of a test for children are whole).
 */

export const EXPR_MAX_LEN = 160;
const MAX_TOKENS = 80;
const MAX_DEPTH = 12;
const MAX_ABS = 1e9;

/** The symbols an equality with drawings may use (drawn as shapes on the page). */
export const SYMBOLS = ['■', '▲', '●'] as const;
export type Symbol = (typeof SYMBOLS)[number];
/** Other ways a model writes them → ours. */
const SYMBOL_ALIAS: Record<string, Symbol> = { '□': '■', '◼': '■', '▪': '■', '△': '▲', '▴': '▲', '○': '●', '◯': '●', '⚫': '●', '•': '●' };
export const normalizeSymbols = (s: string) => s.replace(/[□◼▪△▴○◯⚫•]/g, (c) => SYMBOL_ALIAS[c]);

// ───────────────────────── exact fractions ─────────────────────────

interface Frac {
  n: number;
  d: number;
}
const gcd = (a: number, b: number): number => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
};
function frac(n: number, d = 1): Frac {
  if (d === 0) throw new ExprError('împărțire la zero');
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d) || Math.abs(n) > MAX_ABS * MAX_ABS || Math.abs(d) > MAX_ABS) throw new ExprError('număr prea mare');
  const g = gcd(n, d);
  const s = d < 0 ? -1 : 1;
  return { n: (s * n) / g + 0, d: (s * d) / g };
}
const add = (a: Frac, b: Frac) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
const neg = (a: Frac) => frac(-a.n, a.d);
const mul = (a: Frac, b: Frac) => frac(a.n * b.n, a.d * b.d);
const div = (a: Frac, b: Frac) => frac(a.n * b.d, a.d * b.n);
const isZero = (a: Frac) => a.n === 0;

/** A side: k·x + c. */
interface Lin {
  k: Frac;
  c: Frac;
}
const ZERO = frac(0);
const lin = (c: Frac, k: Frac = ZERO): Lin => ({ k, c });

export class ExprError extends Error {}

// ───────────────────────── tokens ─────────────────────────

type Tok = { t: 'num'; v: number } | { t: 'op'; v: '+' | '-' | '*' | ':' } | { t: '(' } | { t: ')' } | { t: 'var' } | { t: 'rel'; v: '=' | '<' | '>' };

/** The tokens of a text, or an error at the first character that is not ours. `unknown` is the one letter/symbol allowed. */
export function tokenize(text: string, unknown?: string): Tok[] {
  if (typeof text !== 'string') throw new ExprError('nu e text');
  if (text.length > EXPR_MAX_LEN) throw new ExprError('prea lung');
  const s = normalizeSymbols(text.normalize('NFC'));
  const out: Tok[] = [];
  for (let i = 0; i < s.length; ) {
    const c = s[i];
    if (c === ' ' || c === ' ') {
      i++;
      continue;
    }
    if (c >= '0' && c <= '9') {
      let j = i;
      while (j < s.length && s[j] >= '0' && s[j] <= '9') j++;
      // 1.000 / 1 000 as thousands are not read: one run of digits is one number
      if (j - i > 9) throw new ExprError('număr prea mare');
      out.push({ t: 'num', v: Number(s.slice(i, j)) });
      i = j;
      continue;
    }
    if (c === '+') out.push({ t: 'op', v: '+' });
    else if (c === '-' || c === '−' || c === '–') out.push({ t: 'op', v: '-' });
    else if (c === '*' || c === '×' || c === '·') out.push({ t: 'op', v: '*' });
    else if (c === ':' || c === '/' || c === '÷') out.push({ t: 'op', v: ':' });
    else if (c === '(' || c === '[') out.push({ t: '(' });
    else if (c === ')' || c === ']') out.push({ t: ')' });
    else if (c === '=') out.push({ t: 'rel', v: '=' });
    else if (c === '<') out.push({ t: 'rel', v: '<' });
    else if (c === '>') out.push({ t: 'rel', v: '>' });
    else if (unknown && c === unknown) out.push({ t: 'var' });
    else throw new ExprError(`caracter nepermis`);
    i++;
    if (out.length > MAX_TOKENS) throw new ExprError('prea lung');
  }
  if (out.length > MAX_TOKENS) throw new ExprError('prea lung');
  return out;
}

// ───────────────────────── the parser ─────────────────────────

/** expr := term (('+'|'-') term)* ; term := factor (('*'|':') factor)* ; factor := num | var | '(' expr ')' | '-' factor */
function parseSide(toks: Tok[]): Lin {
  let i = 0;
  const peek = () => toks[i];
  const expr = (depth: number): Lin => {
    if (depth > MAX_DEPTH) throw new ExprError('prea multe paranteze');
    let a = term(depth);
    for (let p = peek(); p && p.t === 'op' && (p.v === '+' || p.v === '-'); p = peek()) {
      i++;
      const b = term(depth);
      a = p.v === '+' ? { k: add(a.k, b.k), c: add(a.c, b.c) } : { k: add(a.k, neg(b.k)), c: add(a.c, neg(b.c)) };
    }
    return a;
  };
  const term = (depth: number): Lin => {
    let a = factor(depth);
    for (let p = peek(); p && p.t === 'op' && (p.v === '*' || p.v === ':'); p = peek()) {
      i++;
      const b = factor(depth);
      if (p.v === '*') {
        if (!isZero(a.k) && !isZero(b.k)) throw new ExprError('necunoscuta la pătrat');
        a = { k: add(mul(a.k, b.c), mul(b.k, a.c)), c: mul(a.c, b.c) };
      } else {
        if (!isZero(b.k)) throw new ExprError('împărțire la necunoscută');
        a = { k: div(a.k, b.c), c: div(a.c, b.c) };
      }
    }
    return a;
  };
  const factor = (depth: number): Lin => {
    const p = peek();
    if (!p) throw new ExprError('lipsește un număr');
    i++;
    if (p.t === 'num') return lin(frac(p.v));
    if (p.t === 'var') return lin(ZERO, frac(1));
    if (p.t === 'op' && p.v === '-') {
      const f = factor(depth + 1);
      return { k: neg(f.k), c: neg(f.c) };
    }
    if (p.t === '(') {
      const e = expr(depth + 1);
      if (peek()?.t !== ')') throw new ExprError('paranteză neînchisă');
      i++;
      return e;
    }
    throw new ExprError('lipsește un număr');
  };
  const out = expr(0);
  if (i !== toks.length) throw new ExprError('text în plus');
  return out;
}

const whole = (f: Frac): number => {
  if (f.d !== 1) throw new ExprError('rezultatul nu e un număr întreg');
  return f.n;
};

/** The value of an expression without unknowns („28 − 2 − 3 − 2” → 21); whole numbers only. */
export function evaluate(text: string): number {
  const toks = tokenize(text);
  if (toks.some((t) => t.t === 'rel')) throw new ExprError('semn de comparație');
  const v = parseSide(toks);
  return whole(v.c);
}

/** The unknown of an equation („x + x = 24” → 12, „18 + x = 25 − 3” → 4); `unknown` is x or a symbol. */
export function solve(text: string, unknown = 'x'): number {
  const toks = tokenize(text, unknown);
  const rel = toks.filter((t) => t.t === 'rel');
  if (rel.length !== 1 || (rel[0] as { v: string }).v !== '=') throw new ExprError('o ecuație are un singur =');
  const at = toks.findIndex((t) => t.t === 'rel');
  const l = parseSide(toks.slice(0, at));
  const r = parseSide(toks.slice(at + 1));
  const k = add(l.k, neg(r.k));
  const c = add(r.c, neg(l.c));
  if (isZero(k)) throw new ExprError('necunoscuta nu apare');
  return whole(div(c, k));
}

/** The sign between two expressions: '<', '>' or '='. */
export function compare(left: string, right: string): '<' | '>' | '=' {
  const a = evaluate(left);
  const b = evaluate(right);
  return a < b ? '<' : a > b ? '>' : '=';
}

/** Whole numbers written in a text („Ana are 12 mere și 5 pere” → [12, 5]); ordinals („al 3-lea”) are left out. */
export function numbersIn(text: string): number[] {
  return Array.from(text.matchAll(/(?<!\d)\d+(?!\d)(?!\s*-\s*(lea|a)\b)/g), (m) => Number(m[0]));
}

/**
 * Equalities with drawings, solved in order: every equation, with the symbols already known put in, has exactly one
 * unknown symbol left („■ + ■ = 12”, then „■ + ▲ = 10”); `ask` is a symbol or an expression of them („▲ + ●”).
 */
export function solveSymbols(equations: string[], ask: string): { values: Record<string, number>; answer: number } {
  if (!Array.isArray(equations) || !equations.length || equations.length > 4) throw new ExprError('1–4 egalități');
  const values: Record<string, number> = {};
  const put = (s: string) => normalizeSymbols(s).replace(/[■▲●]/g, (c) => (c in values ? `(${values[c]})` : c));
  for (const raw of equations) {
    if (typeof raw !== 'string') throw new ExprError('egalitate lipsă');
    const eq = put(raw);
    const left = Array.from(new Set(eq.match(/[■▲●]/g) ?? []));
    if (left.length !== 1) throw new ExprError('fiecare egalitate are o singură necunoscută nouă');
    const v = solve(eq, left[0]);
    if (v < 0) throw new ExprError('valoare negativă');
    values[left[0]] = v;
  }
  if (typeof ask !== 'string') throw new ExprError('întrebare lipsă');
  const q = put(ask);
  if (/[■▲●]/.test(q)) throw new ExprError('întrebarea are un simbol necunoscut');
  return { values, answer: evaluate(q) };
}
