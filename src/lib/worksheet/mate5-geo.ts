import { shuffle } from './page-kit';
import { SOLID_THINGS } from './mate2-data';
import { int, m4, pick, range, sti, type DotItem, type Fig, type FigKind, type GridDrawItem, type M5Body, type M5Task, type Motif, type Move, type Rand, type Seg, type Venn } from './mate5-data';

/**
 * The orientation and geometry sheets of the fifth lot (mate5-pages.ts draws them): the drawing on the squares by a code of
 * arrows, vertical, horizontal and oblique lines, interior and exterior, left and right, figures drawn with the ruler, and the
 * evaluations of orientation and of figures. The shapes, the letters and the motifs are drawn from our own lists; each sheet
 * is made from its variant by a seeded generator.
 */

// ───────────────────────── the code of arrows ─────────────────────────

const M = (d: Move['d'], n: number): Move => ({ d, n });
/** Closed shapes on the squares, each started at its top left corner and drawn clockwise. */
export const GRID_SHAPES: { name: string; moves: Move[] }[] = [
  { name: 'un pătrat', moves: [M('right', 3), M('down', 3), M('left', 3), M('up', 3)] },
  { name: 'un pătrat', moves: [M('right', 4), M('down', 4), M('left', 4), M('up', 4)] },
  { name: 'un dreptunghi', moves: [M('right', 5), M('down', 2), M('left', 5), M('up', 2)] },
  { name: 'un dreptunghi', moves: [M('right', 2), M('down', 4), M('left', 2), M('up', 4)] },
  { name: 'un dreptunghi', moves: [M('right', 6), M('down', 3), M('left', 6), M('up', 3)] },
  { name: 'litera L', moves: [M('right', 2), M('down', 3), M('right', 2), M('down', 2), M('left', 4), M('up', 5)] },
  { name: 'litera T', moves: [M('right', 6), M('down', 2), M('left', 2), M('down', 3), M('left', 2), M('up', 3), M('left', 2), M('up', 2)] },
  { name: 'o cruce', moves: [M('right', 2), M('down', 2), M('right', 2), M('down', 2), M('left', 2), M('down', 2), M('left', 2), M('up', 2), M('left', 2), M('up', 2), M('right', 2), M('up', 2)] },
  { name: 'o scară', moves: [M('right', 1), M('down', 1), M('right', 1), M('down', 1), M('right', 1), M('down', 1), M('left', 3), M('up', 3)] },
  { name: 'litera U', moves: [M('right', 2), M('down', 2), M('right', 2), M('up', 2), M('right', 2), M('down', 4), M('left', 6), M('up', 4)] },
  { name: 'un zid de cetate', moves: [M('right', 1), M('down', 1), M('right', 1), M('up', 1), M('right', 1), M('down', 1), M('right', 1), M('up', 1), M('right', 1), M('down', 3), M('left', 5), M('up', 3)] },
  { name: 'o treaptă dublă', moves: [M('right', 3), M('down', 2), M('right', 2), M('down', 2), M('left', 5), M('up', 4)] },
  { name: 'un steag', moves: [M('right', 3), M('down', 2), M('left', 2), M('down', 3), M('left', 1), M('up', 5)] },
];

const FLIP: Record<Move['d'], Move['d']> = { right: 'left', left: 'right', up: 'up', down: 'down' };
const STEP: Record<Move['d'], [number, number]> = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] };

/** The corners a code passes through from (0, 0). */
export function corners(moves: Move[]): { x: number; y: number }[] {
  const pts = [{ x: 0, y: 0 }];
  for (const m of moves) {
    const p = pts[pts.length - 1];
    pts.push({ x: p.x + STEP[m.d][0] * m.n, y: p.y + STEP[m.d][1] * m.n });
  }
  return pts;
}

/** A shape placed on a grid of cols × rows squares (mirrored now and then), its start a square or more from the edges. */
function gridItem(r: Rand, shape: { name: string; moves: Move[] }, cols: number, rows: number): GridDrawItem {
  const moves = r() < 0.5 ? shape.moves.map((m) => ({ d: FLIP[m.d], n: m.n })) : shape.moves;
  const pts = corners(moves);
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const sx = int(r, 1 - minX, cols - 1 - maxX);
  const sy = int(r, 1 - minY, rows - 1 - maxY);
  return { name: shape.name, start: { x: sx, y: sy }, moves, cols, rows };
}

/** The motifs of the rows of signs on the squares (x right, y down, in squares). */
export const MOTIFS: Motif[] = [
  { w: 2, lines: [[{ x: 0, y: 2 }, { x: 1, y: 0 }, { x: 2, y: 2 }]] },
  { w: 2, lines: [[{ x: 0, y: 2 }, { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 2 }, { x: 2, y: 2 }]] },
  { w: 2, lines: [[{ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 1 }]] },
  { w: 2, lines: [[{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }, { x: 0, y: 0 }]] },
  { w: 3, lines: [[{ x: 1, y: 0 }, { x: 1, y: 2 }], [{ x: 0, y: 1 }, { x: 2, y: 1 }]] },
  { w: 2, lines: [[{ x: 0, y: 0 }, { x: 1, y: 0 }], [{ x: 0, y: 1 }, { x: 1, y: 1 }]] },
  { w: 3, lines: [[{ x: 0, y: 2 }, { x: 1, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }]] },
  { w: 2, lines: [[{ x: 0, y: 0 }, { x: 0, y: 2 }, { x: 1, y: 2 }]] },
  { w: 2, lines: [[{ x: 0, y: 2 }, { x: 1, y: 0 }]] },
  { w: 3, lines: [[{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 2 }, { x: 2, y: 2 }]] },
  { w: 2, lines: [[{ x: 0, y: 1 }, { x: 1, y: 1 }]], dots: [{ x: 1.5, y: 1 }] },
  { w: 3, lines: [[{ x: 0, y: 2 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }]] },
];

export function sagetiSheet(n: number, r: Rand): M5Body {
  if (n === 1) {
    const shapes = shuffle(GRID_SHAPES, r).slice(0, 2);
    return {
      instruction: 'Dictare grafică: pornește din punctul roșu și urmează săgețile.',
      help: 'Numărul îți spune câte pătrățele, săgeata îți spune în ce parte. Desenează pe linii, cu creionul.',
      note: 'Pentru adult: copilul numără pătrățelele cu degetul înainte să tragă linia; la sfârșit desenul se închide în punctul roșu.',
      tasks: [
        { t: 'gridDraw', heading: 'Desenează după cod. Ce ai desenat?', items: shapes.map((s) => gridItem(r, s, 17, 11)), mode: 'code' },
        { t: 'rowcont', heading: 'Continuă rândurile pe pătrățele.', motifs: shuffle(MOTIFS, r).slice(0, 3) },
      ],
    };
  }
  const short = GRID_SHAPES.filter((s) => s.moves.length <= 8);
  const shapes = shuffle(short, r).slice(0, 2);
  return {
    instruction: 'Scrie codul de săgeți al fiecărui desen, apoi continuă rândurile.',
    help: 'Pornește din punctul roșu și mergi pe linia desenului: câte pătrățele și în ce direcție?',
    note: 'Pentru adult: primul pas este scris ca model; copilul poate urmări desenul cu degetul.',
    tasks: [
      { t: 'gridDraw', heading: 'Scrie codul fiecărui desen: câte pătrățele și săgeata.', items: shapes.map((s) => gridItem(r, s, 17, 10)), mode: 'drawing' },
      { t: 'rowcont', heading: 'Continuă rândurile pe pătrățele.', motifs: shuffle(MOTIFS, r).slice(0, 3) },
    ],
  };
}

// ───────────────────────── vertical, horizontal, oblique ─────────────────────────

type P2 = [number, number, number, number];
/** Capital letters made of straight lines, in a box of 0…1 (x right, y down). */
export const LETTER_LINES: Record<string, P2[]> = {
  E: [[0, 0, 0, 1], [0, 0, 0.8, 0], [0, 0.5, 0.65, 0.5], [0, 1, 0.8, 1]],
  F: [[0, 0, 0, 1], [0, 0, 0.8, 0], [0, 0.5, 0.65, 0.5]],
  H: [[0, 0, 0, 1], [0.8, 0, 0.8, 1], [0, 0.5, 0.8, 0.5]],
  T: [[0, 0, 0.9, 0], [0.45, 0, 0.45, 1]],
  L: [[0, 0, 0, 1], [0, 1, 0.7, 1]],
  A: [[0.45, 0, 0, 1], [0.45, 0, 0.9, 1], [0.2, 0.55, 0.7, 0.55]],
  N: [[0, 0, 0, 1], [0, 0, 0.8, 1], [0.8, 0, 0.8, 1]],
  M: [[0, 0, 0, 1], [0, 0, 0.45, 0.6], [0.45, 0.6, 0.9, 0], [0.9, 0, 0.9, 1]],
  K: [[0, 0, 0, 1], [0.75, 0, 0, 0.5], [0, 0.5, 0.75, 1]],
  V: [[0, 0, 0.45, 1], [0.45, 1, 0.9, 0]],
  Z: [[0, 0, 0.8, 0], [0.8, 0, 0, 1], [0, 1, 0.8, 1]],
  X: [[0, 0, 0.8, 1], [0.8, 0, 0, 1]],
  Y: [[0, 0, 0.45, 0.5], [0.9, 0, 0.45, 0.5], [0.45, 0.5, 0.45, 1]],
  W: [[0, 0, 0.25, 1], [0.25, 1, 0.5, 0.35], [0.5, 0.35, 0.75, 1], [0.75, 1, 1, 0]],
};
export const kindOf = ([x1, y1, x2, y2]: P2): 'v' | 'h' | 'o' => (x1 === x2 ? 'v' : y1 === y2 ? 'h' : 'o');
export function letterCounts(ch: string): { v: number; h: number; o: number } {
  const c = { v: 0, h: 0, o: 0 };
  for (const s of LETTER_LINES[ch]) c[kindOf(s)]++;
  return c;
}

/** Segments in the cells of a 6 × 2 grid: each kind at least three times. */
function segments(r: Rand): Seg[] {
  for (;;) {
    const kinds = range(0, 11).map(() => pick(r, ['v', 'h', 'o', 'o'] as const));
    if (['v', 'h', 'o'].some((k) => kinds.filter((x) => x === k).length < 3)) continue;
    return kinds.map((k, i) => {
      const cx = (i % 6) + 0.5, cy = Math.floor(i / 6) + 0.5;
      const l = 0.32 + r() * 0.06;
      if (k === 'v') return { x1: cx, y1: cy - l, x2: cx, y2: cy + l, kind: k };
      if (k === 'h') return { x1: cx - l, y1: cy, x2: cx + l, y2: cy, kind: k };
      const s = r() < 0.5 ? 1 : -1;
      return { x1: cx - l * 0.75, y1: cy - s * l * 0.75, x2: cx + l * 0.75, y2: cy + s * l * 0.75, kind: k };
    });
  }
}

export function liniioSheet(_n: number, r: Rand): M5Body {
  return {
    instruction: 'Linii verticale, orizontale și oblice: numără, colorează, desenează.',
    help: 'Verticală: ca un stâlp (|). Orizontală: ca linia orizontului (—). Oblică: aplecată, ca un tobogan (/).',
    note: 'Pentru adult: arătați în clasă o linie verticală (marginea ușii), una orizontală (marginea mesei) și una oblică (o scară sprijinită).',
    tasks: [
      { t: 'letters', heading: 'Câte linii verticale, orizontale și oblice are fiecare literă?', letters: shuffle(Object.keys(LETTER_LINES), r).slice(0, 6) },
      { t: 'segs', heading: 'Colorează: liniile verticale cu roșu, orizontale cu albastru, oblice cu verde. Apoi scrie câte sunt.', segs: segments(r) },
      sti({ t: 'draw', heading: 'Desenează în chenar o linie verticală, o linie orizontală și o linie oblică.', example: 'trei linii, câte una din fiecare fel', h: 30 }),
    ],
  };
}

// ───────────────────────── interior, exterior ─────────────────────────

export const VENN_W = 120;
export const VENN_H = 56;

/** A circle and a square overlapping; numbers in every region, away from the lines and from each other. */
export function vennScene(r: Rand): Venn {
  for (;;) {
    const left = r() < 0.5;
    const s = int(r, 38, 42);
    const rad = int(r, 21, 23);
    const square = { x: left ? int(r, 8, 14) : VENN_W - 8 - s - int(r, 0, 6), y: int(r, 7, VENN_H - s - 7), s };
    const overlap = int(r, 19, 23);
    const cx = left ? square.x + s + rad - overlap : square.x - rad + overlap;
    const circle = { cx, cy: VENN_H / 2 + int(r, -3, 3), r: rad };
    if (cx - rad < 4 || cx + rad > VENN_W - 4) continue;
    const inC = (x: number, y: number) => Math.hypot(x - circle.cx, y - circle.cy) < rad;
    const inS = (x: number, y: number) => x > square.x && x < square.x + s && y > square.y && y < square.y + s;
    const clear = (x: number, y: number) => {
      const dc = Math.abs(Math.hypot(x - circle.cx, y - circle.cy) - rad);
      const ds = Math.min(...[Math.abs(x - square.x), Math.abs(x - square.x - s)].map((d) => (y > square.y - 5 && y < square.y + s + 5 ? d : 99)), ...[Math.abs(y - square.y), Math.abs(y - square.y - s)].map((d) => (x > square.x - 5 && x < square.x + s + 5 ? d : 99)));
      return dc > 5 && ds > 5 && x > 5 && x < VENN_W - 5 && y > 6 && y < VENN_H - 4;
    };
    const want = { c: int(r, 2, 3), s: int(r, 2, 3), b: int(r, 1, 2), o: int(r, 2, 3) };
    const got = { c: 0, s: 0, b: 0, o: 0 };
    const values = shuffle(range(1, 20), r);
    const nums: Venn['nums'] = [];
    for (let t = 0; t < 4000 && nums.length < want.c + want.s + want.b + want.o; t++) {
      const x = 5 + r() * (VENN_W - 10), y = 6 + r() * (VENN_H - 10);
      if (!clear(x, y) || nums.some((p) => Math.hypot(p.x - x, p.y - y) < 10)) continue;
      const c = inC(x, y), q = inS(x, y);
      const reg = c && q ? 'b' : c ? 'c' : q ? 's' : 'o';
      if (got[reg] >= want[reg]) continue;
      got[reg]++;
      nums.push({ v: values[nums.length], x, y, inC: c, inS: q });
    }
    if (nums.length === want.c + want.s + want.b + want.o) return { square, circle, nums };
  }
}

const sorted = (xs: number[]) => [...xs].sort((a, b) => a - b);

export function intextSheet(_n: number, r: Rand): M5Body {
  const venn = vennScene(r);
  const inC = sorted(venn.nums.filter((p) => p.inC).map((p) => p.v));
  const inS = sorted(venn.nums.filter((p) => p.inS).map((p) => p.v));
  const both = sorted(venn.nums.filter((p) => p.inC && p.inS).map((p) => p.v));
  const out = sorted(venn.nums.filter((p) => !p.inC && !p.inS).map((p) => p.v));
  const facts = shuffle(venn.nums, r).slice(0, 2).map((p, i) => {
    const fig = i % 2 ? 'pătratului' : 'cercului';
    const inside = i % 2 ? p.inS : p.inC;
    const say = r() < 0.5;
    return { text: `Numărul ${p.v} este în ${say ? 'interiorul' : 'exteriorul'} ${fig}.`, options: ['A', 'F'], answer: inside === say ? 0 : 1 };
  });
  return {
    instruction: 'Interior și exterior: privește desenul și rezolvă.',
    help: 'Interiorul este înăuntrul figurii; exteriorul este în afara ei. Un număr poate fi în interiorul a două figuri.',
    note: 'Pentru adult: copilul poate colora ușor interiorul cercului cu o culoare și interiorul pătratului cu alta.',
    tasks: [
      { t: 'venn', heading: 'Privește cercul, pătratul și numerele.', venn },
      m4({ t: 'write', heading: 'Scrie numerele.', items: [
        { text: 'Numerele din interiorul cercului:', answers: inC },
        { text: 'Numerele din interiorul pătratului:', answers: inS },
        { text: 'Numerele din interiorul ambelor figuri:', answers: both },
        { text: 'Numerele din exteriorul ambelor figuri:', answers: out },
      ] }),
      sti({ t: 'rows', heading: 'Încercuiește A (adevărat) sau F (fals).', rows: facts, truth: true }),
    ],
  };
}

// ───────────────────────── left, right ─────────────────────────

/** Pictures with their name and the form after „în dreapta …”. */
export const LINEUP: [string, string, string][] = [
  ['🐶', 'câinele', 'câinelui'], ['🐱', 'pisica', 'pisicii'], ['⚽', 'mingea', 'mingii'], ['🍎', 'mărul', 'mărului'], ['🚗', 'mașina', 'mașinii'],
  ['🌳', 'copacul', 'copacului'], ['🏠', 'casa', 'casei'], ['⭐', 'steaua', 'stelei'], ['🎈', 'balonul', 'balonului'], ['🐟', 'peștele', 'peștelui'],
  ['🦋', 'fluturele', 'fluturelui'], ['🍌', 'banana', 'bananei'], ['🚲', 'bicicleta', 'bicicletei'], ['📖', 'cartea', 'cărții'], ['☂️', 'umbrela', 'umbrelei'],
  ['🐰', 'iepurele', 'iepurelui'], ['🦆', 'rața', 'raței'],
];

/** Questions about a row of six pictures (left to right). */
function lineupAsks(r: Rand, row: [string, string, string][]): { rows: { text: string; options: string[]; answer: number }[]; places: { text: string; answers: string[] }[] } {
  const idx = shuffle(range(1, 4), r);
  const rows = idx.slice(0, 3).map((i, k) => {
    const right = k % 2 === 0;
    const good = row[right ? i + 1 : i - 1][1];
    const bad = row[right ? i - 1 : i + 1][1];
    const flip = r() < 0.5;
    return { text: `Ce este imediat în ${right ? 'dreapta' : 'stânga'} ${row[i][2]}?`, options: flip ? [bad, good] : [good, bad], answer: flip ? 1 : 0 };
  });
  const [p, q] = shuffle(range(0, 5), r);
  return {
    rows,
    places: [
      { text: `Numărând de la stânga, ${row[p][1]} este pe locul {}.`, answers: [String(p + 1)] },
      { text: `Numărând de la dreapta, ${row[q][1]} este pe locul {}.`, answers: [String(6 - q)] },
    ],
  };
}

export function stdrSheet(_n: number, r: Rand): M5Body {
  const row = shuffle(LINEUP, r).slice(0, 6);
  const asks = lineupAsks(r, row);
  const dirs = range(0, 11).map(() => (r() < 0.5 ? 'L' : 'R') as 'L' | 'R');
  if (dirs.every((d) => d === dirs[0])) dirs[3] = dirs[0] === 'L' ? 'R' : 'L';
  const ask = r() < 0.5 ? 'L' : 'R';
  return {
    instruction: 'Stânga și dreapta: privește, încercuiește, numără.',
    help: 'Ridică mâna cu care scrii: pentru cei mai mulți copii, aceasta este mâna dreaptă.',
    note: 'Pentru adult: rândul de imagini se citește de la stânga la dreapta, ca un rând din carte.',
    tasks: [
      { t: 'lineup', heading: 'Privește rândul de imagini.', pics: row.map(([pic, name]) => ({ pic, name })) },
      sti({ t: 'rows', heading: 'Încercuiește răspunsul potrivit.', rows: asks.rows }),
      { t: 'fill', heading: 'Scrie locul.', items: asks.places, cols: 1 },
      { t: 'arrows', heading: `Colorează săgețile care arată spre ${ask === 'L' ? 'stânga' : 'dreapta'}. Câte sunt?`, dirs, ask },
    ],
  };
}

// ───────────────────────── figures with the ruler ─────────────────────────

const DOT_COLS = 9;
const DOT_ROWS = 6;

/** Points of a square, a rectangle or a triangle on a dot grid, lettered, with one more point that is not joined. */
function dotItem(r: Rand, kind: 'pătrat' | 'dreptunghi' | 'triunghi'): DotItem {
  const L = ['A', 'B', 'C', 'D', 'E'];
  let pts: { x: number; y: number }[];
  if (kind === 'pătrat') {
    const s = int(r, 2, 4);
    const x = int(r, 0, DOT_COLS - 1 - s), y = int(r, 0, DOT_ROWS - 1 - s);
    pts = [{ x, y }, { x: x + s, y }, { x: x + s, y: y + s }, { x, y: y + s }];
  } else if (kind === 'dreptunghi') {
    let w = int(r, 3, 7), h = int(r, 1, 4);
    if (w === h) w++;
    if (h >= DOT_ROWS) h = DOT_ROWS - 2;
    const x = int(r, 0, DOT_COLS - 1 - w), y = int(r, 0, DOT_ROWS - 1 - h);
    pts = [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }];
  } else {
    const w = int(r, 3, 6), h = int(r, 2, 4);
    const x = int(r, 0, DOT_COLS - 1 - w), y = int(r, 0, DOT_ROWS - 1 - h);
    const top = r() < 0.5 ? x + Math.floor(w / 2) : x + (r() < 0.5 ? 0 : w);
    pts = [{ x: top, y }, { x: x + w, y: y + h }, { x, y: y + h }];
  }
  // the corners in a turn from the first, lettered A, B, C (D); the extra point: on the grid, two dots or more from every
  // corner, outside the figure's box, with the next letter
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const far = (p: { x: number; y: number }) => pts.every((q) => Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y)) >= 2);
  const free = range(0, DOT_COLS * DOT_ROWS - 1).map((i) => ({ x: i % DOT_COLS, y: Math.floor(i / DOT_COLS) })).filter((p) => far(p) && (p.x < Math.min(...xs) || p.x > Math.max(...xs) || p.y < Math.min(...ys) || p.y > Math.max(...ys)));
  const extra = free.length ? pick(r, free) : null;
  const points = pts.map((p, i) => ({ label: L[i], ...p }));
  if (extra) points.push({ label: L[pts.length], ...extra });
  return { cols: DOT_COLS, rows: DOT_ROWS, points, join: points.slice(0, pts.length).map((p) => p.label), shape: kind };
}

export function figpctSheet(_n: number, r: Rand): M5Body {
  const kinds = shuffle(['pătrat', 'dreptunghi', 'triunghi'] as const, r).slice(0, 2);
  const sq = int(r, 2, 3);
  const asks = shuffle([
    { text: `Colorează ${sq * sq} pătrățele ca să obții un pătrat.`, example: `un pătrat de ${sq} pe ${sq}` },
    { text: 'Colorează 6 pătrățele ca să obții un dreptunghi.', example: 'un dreptunghi de 2 pe 3 sau de 1 pe 6' },
    { text: 'Colorează 8 pătrățele ca să obții un dreptunghi.', example: 'un dreptunghi de 2 pe 4 sau de 1 pe 8' },
    { text: 'Colorează 10 pătrățele ca să obții un dreptunghi.', example: 'un dreptunghi de 2 pe 5 sau de 1 pe 10' },
    { text: 'Colorează 12 pătrățele ca să obții un dreptunghi.', example: 'un dreptunghi de 3 pe 4, de 2 pe 6 sau de 1 pe 12' },
  ], r).slice(0, 2);
  return {
    instruction: 'Figuri desenate cu rigla și pe pătrățele.',
    help: 'Așază rigla pe două puncte și trage linia cu creionul, de la un punct la celălalt.',
    note: 'Pentru adult: un punct cu literă rămâne neunit; la pătrățele sunt mai multe răspunsuri bune.',
    tasks: [
      { t: 'dotgrid', heading: 'Unește punctele cu rigla, în ordinea literelor, apoi ultimul punct cu primul. Ce figură ai obținut? Încercuiește.', items: kinds.map((k) => dotItem(r, k)) },
      { t: 'sqgrid', heading: 'Colorează pe pătrățele.', asks },
      { t: 'figs', heading: 'Câte laturi și câte vârfuri are fiecare figură?', figs: shuffle(figs(r, ['pătrat', 'dreptunghi', 'triunghi']), r), ask: 'sides' },
    ],
  };
}

// ───────────────────────── evaluations ─────────────────────────

/** A figure of each kind asked, in another size (and a triangle of another shape) each variant. */
function figs(r: Rand, kinds: FigKind[]): Fig[] {
  return kinds.map((kind): Fig => {
    if (kind === 'pătrat') {
      const s = int(r, 16, 22);
      return { kind, w: s, h: s };
    }
    if (kind === 'dreptunghi') return r() < 0.5 ? { kind, w: int(r, 26, 32), h: int(r, 12, 16) } : { kind, w: int(r, 12, 15), h: int(r, 22, 24) };
    if (kind === 'cerc') {
      const s = int(r, 16, 23);
      return { kind, w: s, h: s };
    }
    return { kind, w: int(r, 20, 30), h: int(r, 16, 22), tri: pick(r, ['right', 'iso', 'scalene'] as const), flip: r() < 0.5 };
  });
}

export function evorSheet(_n: number, r: Rand): M5Body {
  const row = shuffle(LINEUP, r).slice(0, 6);
  const asks = lineupAsks(r, row);
  const shape = gridItem(r, pick(r, GRID_SHAPES.filter((s) => s.moves.length <= 6)), 34, 7);
  const letters = shuffle(Object.keys(LETTER_LINES), r).slice(0, 3);
  const tasks: M5Task[] = [
    { t: 'lineup', heading: '1. Privește rândul de imagini.', pics: row.map(([pic, name]) => ({ pic, name })) },
    sti({ t: 'rows', heading: '2. Încercuiește răspunsul potrivit.', rows: asks.rows.slice(0, 2) }),
    { t: 'letters', heading: '3. Câte linii verticale, orizontale și oblice are fiecare literă?', letters },
    { t: 'gridDraw', heading: '4. Desenează după cod, pornind din punctul roșu.', items: [shape], mode: 'code' },
  ];
  return {
    instruction: 'Evaluare: orientare spațială. Lucrează singur.',
    note: 'Pentru adult: un punct pentru fiecare răspuns corect (o literă cu toate cele trei numere corecte = un punct); desenul închis corect = un punct.',
    tasks,
    total: 2 + 3 + 1,
  };
}

export function evfigSheet(_n: number, r: Rand): M5Body {
  const named = shuffle(figs(r, shuffle(['pătrat', 'dreptunghi', 'triunghi', 'cerc', 'triunghi', 'dreptunghi'] as FigKind[], r)), r);
  const solids = shuffle(SOLID_THINGS, r);
  const four = (['cub', 'cuboid', 'cilindru', 'sferă'] as const).map((s) => solids.find((o) => o.solid === s)!);
  const things = shuffle(four, r).slice(0, 3);
  const options = ['CUB', 'CUBOID', 'CILINDRU', 'SFERĂ'];
  return {
    instruction: 'Evaluare: figuri și corpuri geometrice. Lucrează singur.',
    note: 'Pentru adult: un punct pentru fiecare figură numită corect, pentru fiecare figură cu laturile și vârfurile corecte și pentru fiecare corp.',
    tasks: [
      { t: 'figs', heading: '1. Ce figură este? Încercuiește numele ei.', figs: named, ask: 'name' },
      { t: 'figs', heading: '2. Câte laturi și câte vârfuri are fiecare figură?', figs: shuffle(figs(r, ['pătrat', 'dreptunghi', 'triunghi']), r), ask: 'sides' },
      sti({ t: 'rows', heading: '3. Ce formă are fiecare obiect? Încercuiește.', rows: things.map((o) => ({ pic: o.icon, text: o.name, options, answer: options.indexOf(o.solid.toUpperCase()) })) }),
    ],
    total: 6 + 3 + 3,
  };
}

export const FIG_NAMES = ['PĂTRAT', 'DREPTUNGHI', 'TRIUNGHI', 'CERC'];
