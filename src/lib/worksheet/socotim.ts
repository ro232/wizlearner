import { currentVariant, vkey } from './variant';
import { rng, seedOf, shuffle } from './page-kit';
import { FISE2_LEVELS, SOC_THEMES, type Fise2Level, type SocTheme } from './fise2-sets';

/**
 * „Socotim cu imagini” and „Compară grupurile” (fise2-sets.ts), the numbers of their pages; socotim-pages.ts draws them.
 *
 * A scene is a group of pictures of one theme: birds on a wire, balloons, fish in an aquarium, cakes on a plate, ducks on
 * a lake, candles on a birthday cake, apples, snowmen and snowflakes, flowers, leaves on a branch. Taking away: some of
 * the pictures are marked — crossed out (eaten, picked), popped (balloons), blown out (candles), melted (snowmen) or gone,
 * a pale shape with an arrow where they were (birds and ducks flying off, fish taken out, leaves falling). Adding: more
 * pictures come, in a dashed frame next to the group with an arrow towards it. The child counts and writes:
 *   grădiniță           the result only („Au rămas: ☐”, „Acum sunt: ☐”), up to 10;
 *   clasa pregătitoare  the operation with its sign printed (☐ − ☐ = ☐), up to 10, taking away or adding 1–5
 *                       (CP 1.4 „…prin adăugarea /extragerea a 1-5 elemente dintr-o mulțime dată”);
 *   clasa I and up      the operation with the sign to choose (☐ ◯ ☐ = ☐), up to 20.
 * The result is never 0 (nothing left is not a picture to count). On the pages of grădiniță and clasa pregătitoare the
 * first scene is the example, filled in light orange.
 *
 * Every number comes from a seeded generator (the item and the variant of the sheet, variant.ts): the same page every time,
 * another one with „Altă variantă”, and the answers page reads the same draw.
 */

export type SocOp = '+' | '-';
/** How the pictures taken away are marked. */
export type SocMark = 'cross' | 'pop' | 'blow' | 'melt' | 'away';
/** Where the pictures are: on a wire, on a lake, in an aquarium, on a plate, on a cake, in a flower bed, under a branch. */
export type SocSetting = 'wire' | 'lake' | 'tank' | 'plate' | 'cake' | 'bed' | 'branch' | 'none';
/** What the child writes: the result, the operation with its sign, or the operation with the sign to choose. */
export type SocAnswer = 'count' | 'op' | 'full';

/** One kind of scene of a theme: its pictures and the sentence over it (no numbers in it: the child counts). */
interface SceneKind {
  pictures: string[];
  caption: Record<string, string>;
}

export interface SocThemeDef {
  title: string;
  /** The picture of the theme in the picker. */
  icon: string;
  setting: SocSetting;
  sub?: SceneKind & { mark: SocMark; away?: 'up' | 'right' | 'down' };
  add?: SceneKind;
}

/**
 * The themes. Pictures are Twemoji (hints/icons.json); the candles are drawn (socotim-pages.ts). Quoted with their emoji
 * so that scripts/build-hint-icons.mjs keeps them in icons.json.
 */
export const SOC_THEME_DEFS: Record<SocTheme, SocThemeDef> = {
  pasari: {
    title: 'Păsări pe sârmă', icon: '🐦', setting: 'wire',
    sub: { pictures: ['🐦'], mark: 'away', away: 'up', caption: { '🐦': 'Unele păsări zboară de pe sârmă.' } },
    add: { pictures: ['🐦'], caption: { '🐦': 'Mai vin păsări pe sârmă.' } },
  },
  baloane: {
    title: 'Baloane', icon: '🎈', setting: 'none',
    sub: { pictures: ['🎈'], mark: 'pop', caption: { '🎈': 'Unele baloane s-au spart.' } },
  },
  pesti: {
    title: 'Pești în acvariu', icon: '🐠', setting: 'tank',
    sub: { pictures: ['🐠', '🐟'], mark: 'away', away: 'up', caption: { '🐠': 'Scoatem câțiva pești din acvariu.', '🐟': 'Scoatem câțiva pești din acvariu.' } },
    add: { pictures: ['🐠', '🐟'], caption: { '🐠': 'Mai punem pești în acvariu.', '🐟': 'Mai punem pești în acvariu.' } },
  },
  prajituri: {
    title: 'Prăjituri', icon: '🍰', setting: 'plate',
    sub: { pictures: ['🍰', '🍩', '🍪'], mark: 'cross', caption: { '🍰': 'Unele prăjituri au fost mâncate.', '🍩': 'Unele gogoși au fost mâncate.', '🍪': 'Unii biscuiți au fost mâncați.' } },
    add: { pictures: ['🍰', '🍩', '🍪'], caption: { '🍰': 'Mai aducem prăjituri.', '🍩': 'Mai aducem gogoși.', '🍪': 'Mai aducem biscuiți.' } },
  },
  rate: {
    title: 'Rațe pe lac', icon: '🦆', setting: 'lake',
    sub: { pictures: ['🦆'], mark: 'away', away: 'right', caption: { '🦆': 'Unele rațe pleacă de pe lac.' } },
    add: { pictures: ['🦆'], caption: { '🦆': 'Mai vin rațe pe lac.' } },
  },
  lumanari: {
    title: 'Lumânări pe tort', icon: '🎂', setting: 'cake',
    sub: { pictures: [''], mark: 'blow', caption: { '': 'Suflăm în câteva lumânări și se sting.' } },
  },
  mere: {
    title: 'Mere', icon: '🍎', setting: 'none',
    sub: { pictures: ['🍎', '🍏'], mark: 'cross', caption: { '🍎': 'Am mâncat câteva mere.', '🍏': 'Am mâncat câteva mere.' } },
  },
  iarna: {
    title: 'Iarna: oameni de zăpadă și fulgi', icon: '⛄', setting: 'none',
    sub: { pictures: ['⛄', '❄️'], mark: 'melt', caption: { '⛄': 'Unii oameni de zăpadă s-au topit.', '❄️': 'Unii fulgi s-au topit.' } },
    add: { pictures: ['⛄', '❄️'], caption: { '⛄': 'Copiii mai fac oameni de zăpadă.', '❄️': 'Mai cad fulgi de zăpadă.' } },
  },
  primavara: {
    title: 'Primăvara: flori', icon: '🌷', setting: 'bed',
    sub: { pictures: ['🌷', '🌼'], mark: 'cross', caption: { '🌷': 'Am cules câteva lalele.', '🌼': 'Am cules câteva flori.' } },
    add: { pictures: ['🌷', '🌼'], caption: { '🌷': 'Mai înfloresc lalele.', '🌼': 'Mai înfloresc flori.' } },
  },
  toamna: {
    title: 'Toamna: frunze', icon: '🍁', setting: 'branch',
    sub: { pictures: ['🍁', '🍂'], mark: 'away', away: 'down', caption: { '🍁': 'Unele frunze cad din copac.', '🍂': 'Unele frunze cad din copac.' } },
  },
};

export interface SocExercise {
  theme: SocTheme;
  op: SocOp;
  /** The pictures at the start. */
  a: number;
  /** The pictures taken away (marked among the a) or coming. */
  b: number;
  /** The emoji of the pictures ('' for the drawn candles). */
  picture: string;
  /** Taking away: which of the a pictures are marked (0 = the first in reading order). */
  marked: number[];
  caption: string;
}

export const socResult = (e: Pick<SocExercise, 'op' | 'a' | 'b'>) => (e.op === '+' ? e.a + e.b : e.a - e.b);

export interface SocSheet {
  /** The class the page is written for. */
  level: Exclude<Fise2Level, 'II'>;
  range: 10 | 20;
  answer: SocAnswer;
  /** The first scene is the example (filled in light orange). */
  example: boolean;
  exercises: SocExercise[];
  /** Only one theme on the page (the teacher's choice): its title. */
  theme?: SocTheme;
}

interface SocSpec {
  ops: 'sub' | 'add' | 'mix';
  themes: SocTheme[];
}

/** The sets of „Socotim cu imagini” (the class of each: FISE2_LEVELS.soc). */
export const SOC_SPECS: SocSpec[] = [
  { ops: 'sub', themes: ['mere', 'baloane', 'prajituri', 'lumanari', 'pasari', 'iarna'] },
  { ops: 'add', themes: ['pasari', 'rate', 'pesti', 'prajituri', 'iarna', 'primavara'] },
  { ops: 'sub', themes: ['mere', 'baloane', 'pasari', 'lumanari', 'prajituri', 'rate', 'toamna', 'iarna', 'pesti', 'primavara'] },
  { ops: 'add', themes: ['pasari', 'rate', 'pesti', 'prajituri', 'iarna', 'primavara'] },
  { ops: 'mix', themes: ['pasari', 'baloane', 'pesti', 'rate', 'mere', 'prajituri', 'lumanari', 'iarna', 'primavara', 'toamna'] },
  { ops: 'mix', themes: ['pasari', 'baloane', 'pesti', 'rate', 'mere', 'prajituri', 'lumanari', 'iarna', 'primavara', 'toamna'] },
];

/** Scenes on a page: grădiniță 5 (the first is the example), clasa pregătitoare 6 (the first is the example), clasa I 5. */
export const SOC_COUNT: Record<SocSheet['level'], number> = { presc: 5, CP: 6, I: 5 };

/** The answer and range of a class: up to 10 in grădiniță and clasa pregătitoare, up to 20 from clasa I. */
export function socLevelOf(level: WorksheetLevel): SocSheet['level'] {
  return level === 'presc' ? 'presc' : level === 'CP' || !level ? 'CP' : 'I';
}
type WorksheetLevel = 'presc' | 'CP' | 'I' | 'II' | 'III' | 'IV' | undefined;

const ANSWER: Record<SocSheet['level'], SocAnswer> = { presc: 'count', CP: 'op', I: 'full' };

const int = (rand: () => number, lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));

/** The two numbers of one scene, within the class's rules. */
function socNumbers(op: SocOp, level: SocSheet['level'], rand: () => number, big: boolean): { a: number; b: number } {
  if (level === 'I') {
    if (op === '-') {
      // up to 20, taking away 2–9; most scenes above 10
      const a = big ? int(rand, 11, 20) : int(rand, 6, 10);
      return { a, b: int(rand, 2, Math.min(9, a - 1)) };
    }
    // adding 2–9: above 10 together (a big scene), or at most 10
    if (big) {
      const a = int(rand, 5, 15);
      return { a, b: int(rand, Math.max(2, 11 - a), Math.min(9, 20 - a)) };
    }
    const a = int(rand, 3, 8);
    return { a, b: int(rand, 2, 10 - a) };
  }
  // up to 10, taking away or adding 1–5 (CP 1.4); grădiniță a little smaller (at most 4 taken away)
  if (op === '-') {
    const a = int(rand, level === 'presc' ? 3 : 4, 10);
    return { a, b: int(rand, 1, Math.min(level === 'presc' ? 4 : 5, a - 1)) };
  }
  const a = int(rand, 2, 8);
  return { a, b: int(rand, 1, Math.min(level === 'presc' ? 4 : 5, 10 - a)) };
}

/** The operations of a page: all of one kind, or as many additions as subtractions (one more subtraction when odd), mixed. */
function pageOps(ops: SocSpec['ops'], count: number, rand: () => number): SocOp[] {
  if (ops === 'sub') return Array<SocOp>(count).fill('-');
  if (ops === 'add') return Array<SocOp>(count).fill('+');
  const subs = Math.ceil(count / 2);
  const list: SocOp[] = [...Array<SocOp>(subs).fill('-'), ...Array<SocOp>(count - subs).fill('+')];
  // never three of a kind in a row
  for (let t = 0; t < 50; t++) {
    const s = shuffle(list, rand);
    if (!s.some((op, i) => i >= 2 && s[i - 1] === op && s[i - 2] === op)) return s;
  }
  return list.map((_, i) => (i % 2 ? '+' : '-'));
}

/** The scenes of a page: each theme used once before any comes back, the themes that can do the operation. */
function makeSheet(level: SocSheet['level'], spec: SocSpec, seedText: string, variant: number, theme?: SocTheme): SocSheet {
  const rand = rng(seedOf(vkey(seedText, variant)));
  const count = SOC_COUNT[level];
  const ops = pageOps(spec.ops, count, rand);
  const range = level === 'I' ? 20 : 10;
  // clasa I: three of the five scenes above 10
  const bigs = level === 'I' ? shuffle([true, true, true, false, false], rand) : [];
  const queue: Record<SocOp, SocTheme[]> = { '-': [], '+': [] };
  const nextTheme = (op: SocOp): SocTheme => {
    const can = spec.themes.filter((t) => (op === '-' ? SOC_THEME_DEFS[t].sub : SOC_THEME_DEFS[t].add));
    if (!queue[op].length) queue[op] = shuffle(can, rand);
    return queue[op].shift()!;
  };
  const seen = new Set<string>();
  const exercises: SocExercise[] = ops.map((op, i) => {
    const t = theme ?? nextTheme(op);
    const def = SOC_THEME_DEFS[t];
    const kind = (op === '-' ? def.sub : def.add)!;
    const picture = kind.pictures[Math.floor(rand() * kind.pictures.length)];
    let n = socNumbers(op, level, rand, bigs[i] ?? false);
    for (let k = 0; k < 40 && seen.has(`${op}${n.a},${n.b}`); k++) n = socNumbers(op, level, rand, bigs[i] ?? false);
    // the candles of one cake: at most 10 (two cakes from 11)
    seen.add(`${op}${n.a},${n.b}`);
    // grădiniță: the last ones taken away (easier to count what is left); the others: anywhere in the group
    const marked = op === '+' ? [] : level === 'presc' ? Array.from({ length: n.b }, (_, k) => n.a - n.b + k) : shuffle(Array.from({ length: n.a }, (_, k) => k), rand).slice(0, n.b).sort((x, y) => x - y);
    return { theme: t, op, a: n.a, b: n.b, picture, marked, caption: kind.caption[picture] };
  });
  return { level, range, answer: ANSWER[level], example: level !== 'I', exercises, ...(theme ? { theme } : {}) };
}

/** The page of a set of „Socotim cu imagini” ("soc:<n>"). */
export function socSheet(n: number, variant = currentVariant()): SocSheet {
  const level = FISE2_LEVELS.soc[n - 1] as SocSheet['level'];
  return makeSheet(level, SOC_SPECS[n - 1], `soc:${n}`, variant);
}

/** The page of one theme ("soct:<theme>") for a class: taking away, adding, or both when the theme has both. */
export function socThemeSheet(theme: SocTheme, level: WorksheetLevel, variant = currentVariant()): SocSheet {
  const l = socLevelOf(level);
  const def = SOC_THEME_DEFS[theme];
  const ops: SocSpec['ops'] = def.sub && def.add ? 'mix' : def.sub ? 'sub' : 'add';
  return makeSheet(l, { ops, themes: [theme] }, `soct:${theme}:${l}`, variant, theme);
}

/** The scenes of a block of a composed page (compose.ts): `count` of them, another draw for each block. */
export function socBlock(item: string, level: WorksheetLevel, count: number, block: number, variant = currentVariant()): SocSheet {
  const [kind, arg] = item.split(':');
  const base = kind === 'soct' ? socThemeSheet(arg as SocTheme, level, variant) : socSheet(Number(arg), variant);
  if (count <= base.exercises.length && block === 0) return { ...base, exercises: base.exercises.slice(0, count) };
  // more scenes than the page has, or the second block: drawn again from the same rules, with their own seed
  const spec: SocSpec = kind === 'soct' ? { ops: base.exercises.some((e) => e.op === '+') ? (base.exercises.some((e) => e.op === '-') ? 'mix' : 'add') : 'sub', themes: [arg as SocTheme] } : SOC_SPECS[Number(arg) - 1];
  const out: SocExercise[] = [];
  for (let round = 0; out.length < count && round < 6; round++) {
    const more = makeSheet(base.level, spec, `${item}:b${block}:r${round}`, variant, base.theme);
    for (const e of more.exercises) if (out.length < count && !out.some((o) => o.op === e.op && o.a === e.a && o.b === e.b)) out.push(e);
  }
  return { ...base, exercises: out };
}

/** The operation of a scene, as the answers page writes it: „7 − 3 = 4”. */
export function socAnswerText(e: SocExercise): string {
  return `${e.a} ${e.op === '+' ? '+' : '−'} ${e.b} = ${socResult(e)}`;
}

// ───────────────────────── Compară grupurile ─────────────────────────

/** The pictures of the groups compared (the same picture on both sides: only how many differs). */
export const CMPG_PICTURES = ['🍎', '🍓', '🐟', '⭐', '🌷', '🐝', '🎈', '🦋', '🐱', '🥕', '🐞', '🍐', '🐦', '🦆', '🍄', '🐢'];

export interface CmpgRow {
  left: number;
  right: number;
  picture: string;
}

export interface CmpgSheet {
  level: 'presc' | 'CP';
  rows: CmpgRow[];
}

export const CMPG_ROWS = 5;

/** The sign between two numbers. */
export const cmpSign = (a: number, b: number) => (a < b ? '<' : a > b ? '>' : '=');

/**
 * „Compară grupurile”: five rows of two groups of 1–10 pictures. Grădiniță: never as many on both sides, at least two more
 * on one side when both are above 5 (so the bigger group can be seen). Clasa pregătitoare: one row with as many on both
 * sides, the other signs both. The first row is the example.
 */
export function cmpgSheet(n: number, variant = currentVariant(), count = CMPG_ROWS, block = 0): CmpgSheet {
  const level = FISE2_LEVELS.cmpg[n - 1] as CmpgSheet['level'];
  // the page as it is, or a block of a composed page (compose.ts): its own count, another draw for the second block
  const rand = rng(seedOf(vkey(block || count !== CMPG_ROWS ? `cmpg:${n}:${count}:b${block}` : `cmpg:${n}`, variant)));
  const pictures = shuffle(CMPG_PICTURES, rand);
  const signs: ('<' | '>' | '=')[] = [];
  while (signs.length < count) signs.push(...(level === 'presc' ? shuffle(['<', '>', '<', '>', rand() < 0.5 ? '<' : '>'] as const, rand) : shuffle(['<', '>', '=', '<', '>'] as const, rand)));
  // the example (the first row) shows a real comparison, not two equal groups
  if (signs[0] === '=') {
    const k = signs.findIndex((x) => x !== '=');
    [signs[0], signs[k]] = [signs[k], signs[0]];
  }
  const seen = new Set<string>();
  const rows = signs.slice(0, count).map((sign, i): CmpgRow => {
    for (let t = 0; ; t++) {
      let a = int(rand, 1, 10);
      let b = int(rand, 1, 10);
      if (sign === '=') b = a;
      else if (a === b) continue;
      if (sign === '<' && a > b) [a, b] = [b, a];
      if (sign === '>' && a < b) [a, b] = [b, a];
      if (level === 'presc' && Math.abs(a - b) < 2 && Math.min(a, b) > 5) continue;
      if (seen.has(`${a},${b}`) && t < 60) continue;
      seen.add(`${a},${b}`);
      return { left: a, right: b, picture: pictures[i % pictures.length] };
    }
  });
  return { level, rows };
}

/** The answer of a row: „7 > 4” (CP), „stânga: 7” (grădiniță, the bigger group). */
export function cmpgAnswerText(level: CmpgSheet['level'], r: CmpgRow): string {
  if (level === 'CP') return `${r.left} ${cmpSign(r.left, r.right)} ${r.right}`;
  return r.left > r.right ? `grupul din stânga (${r.left} față de ${r.right})` : `grupul din dreapta (${r.right} față de ${r.left})`;
}

export { SOC_THEMES };
