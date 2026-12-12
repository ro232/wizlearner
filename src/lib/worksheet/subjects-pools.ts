import type { CutSet, LineKind, ModelSet, SymmetrySet } from './subjects';

/**
 * „Altă variantă” of the sheets of Arte vizuale, Dezvoltare personală and limba engleză (subjects-pages.ts draws
 * them): the pools the other variants are drawn from. Variant 1 of every item stays the set of subjects.ts.
 *
 * - the drawings („Simetrie”, „Desenează după model”, „Decupează și lipește”): for every set, other drawings of the
 *   same difficulty — the same squares (8 × 7, 10 × 10, 12 × 10), the same dots (6, 7, 8), about as many pieces;
 * - „Linii și puncte”: more kinds of lines; another variant decorates the same scarf or fir tree with others;
 * - the rows to circle and the cards to join: more faces, situations, habits, class rules, jobs, English words; every
 *   picture once in its pool, so the pictures of a sheet are always different.
 *
 * Every text here was written for these sheets. Rules kept from subjects.ts: four basic emotions only, two rows each;
 * no comb, sponge or bathtub among the objects of hygiene; the jobs show a tool or what the job gives, never a second
 * person; no greetings, no „bird” in English. The cook of the first sheet of „Meserii” is not drawn again.
 */

// ───────────────────────── „Simetrie”: the left halves ─────────────────────────

/** The same size as „inimă”: 8 × 7 squares, one or two colours. */
export const SYMMETRY_POOL_1: SymmetrySet[] = [
  { name: 'stea', half: ['...y', '...y', 'yyyy', '.yyy', '..yy', '.yy.', 'yy..'] },
  { name: 'brad', half: ['...g', '..gg', '.ggg', '..gg', '.ggg', 'gggg', '...k'] },
  { name: 'clopoțel', half: ['...y', '..yy', '.yyy', '.yyy', '.yyy', 'yyyy', '...k'] },
  { name: 'ciupercă', half: ['..rr', '.rrr', 'r.rr', 'rrrr', '..yy', '..yy', '..yy'] },
  { name: 'coroană', half: ['y...', 'y..y', 'yy.y', 'yyyy', 'yryy', 'yyyy', 'yyyy'] },
  { name: 'iepuraș', half: ['.ss.', '.ss.', '.sss', 'ssss', 'sbss', 'sssr', '.sss'] },
  { name: 'copac', half: ['..gg', '.ggg', 'gggg', 'gggg', '.ggg', '...k', '...k'] },
  { name: 'măr', half: ['..gk', '.rrr', 'rrrr', 'rrrr', 'rrrr', '.rrr', '..rr'] },
  { name: 'cort', half: ['...r', '..rr', '..rr', '.rrr', '.rr.', 'rrr.', 'rrr.'] },
  { name: 'lalea', half: ['.r.r', '.rrr', '.rrr', '..rr', '...g', '.g.g', '..gg'] },
];

/** The same size as „casă”: 10 × 10 squares, two to five colours. */
export const SYMMETRY_POOL_2: SymmetrySet[] = [
  { name: 'rachetă', half: ['....r', '...rr', '...ss', '..ssb', '..ssb', '..sss', '..sss', '.rsss', 'rr.ss', '...oo'] },
  { name: 'pisică', half: ['o....', 'oo...', 'ooo..', 'ooooo', 'oogoo', 'oogoo', 'ooooo', 'oooor', '.oooo', '..ooo'] },
  { name: 'bufniță', half: ['k....', 'kk...', 'kkkkk', 'kyyyk', 'kykyk', 'kyyyo', 'kkkko', '.kyyy', '.kyyy', '..o.o'] },
  { name: 'floare', half: ['...pp', '..ppp', '.ppyy', '.ppyy', '..ppp', '...pp', '....g', '.gg.g', '..ggg', '....g'] },
  { name: 'căpșună', half: ['...g.', '..ggg', '.rrrr', 'rryrr', 'rrrrr', '.rrry', '.ryrr', '..rrr', '...rr', '....r'] },
  { name: 'înghețată', half: ['....r', '...pp', '..ppp', '.pppp', '.yyyy', '..ooo', '..ooo', '...oo', '...oo', '....o'] },
  { name: 'robot', half: ['....r', '....s', '..sss', '..sbs', '..sss', '..srr', '.ssss', '.ssss', '..kk.', '..kk.'] },
  { name: 'castel', half: ['.r...', 'rrr..', 'sss.s', 'sssss', 'sbsss', 'sssss', 'ssskk', 'ssskk', 'ssskk', 'ggggg'] },
  { name: 'brad împodobit', half: ['....y', '....g', '...gg', '...gr', '..ggg', '..gyg', '.gggg', '.grgg', 'ggggg', '....k'] },
  { name: 'pinguin', half: ['...bb', '..bbb', '..b.b', '..bbo', '.bb..', '.bb..', 'bbb..', '.bb..', '..bbb', '..oo.'] },
];

/** The same size as „fluture”: 12 × 10 squares, two to six colours. */
export const SYMMETRY_POOL_3: SymmetrySet[] = [
  { name: 'buburuză', half: ['.....k', '....kk', '..k.kk', '.rrrrk', 'rrkrrk', 'rrrrrk', 'rkkrrk', 'rrrrrk', '.rrkrk', '..rrrk'] },
  { name: 'avion', half: ['.....s', '....ss', '....sb', '....ss', '.sssss', 'rsssss', '....ss', '....ss', '..rrss', '.....s'] },
  { name: 'curcubeu', half: ['...rrr', '..rooo', '.royyy', '.roygg', 'roygbb', 'roygb.', 'roygb.', 'sssgb.', 'sssss.', '.sss..'] },
  { name: 'libelulă', half: ['....rg', 'bbb..g', 'bbbbbg', '.bbbbg', '.....g', 'bbb..g', 'bbbbbg', '.bbb.g', '.....g', '.....g'] },
  { name: 'broască', half: ['.ggg..', 'gyyg..', 'gykggg', 'gggggg', 'gggggg', 'grrrrr', '.ggggg', '..gggg', '.gg..g', 'gg...g'] },
  { name: 'cireșe', half: ['.....k', '....gk', '...k..', '..k...', '.k....', '.rrr..', 'rrrrr.', 'rryrr.', 'rrrrr.', '.rrr..'] },
  { name: 'mașină', half: ['...rrr', '..rbbb', '..rbbb', '.rrrrr', 'rrrrrr', 'ryyrrr', 'rrrrrr', 'rsssss', '.kk...', '.kk...'] },
  { name: 'balon', half: ['...rrr', '..ryyr', '.rryyb', '.rryyb', '.rryyb', '..ryyb', '...yyb', '....k.', '....k.', '....kk'] },
  { name: 'leu', half: ['...ooo', '..oooo', '.ooyyy', 'ooyyky', 'ooyyyy', 'ooyyyk', 'ooyyyy', '.ooyrr', '..oooo', '...ooo'] },
  { name: 'pom cu mere', half: ['...ggg', '.ggggg', 'ggrggg', 'gggggr', '.grggg', '..gggg', '.....k', '.....k', '....kk', '...ggg'] },
];

/** Grădiniță, as „ciupercă”: 6 × 5 big squares, one or two colours. */
export const SYMMETRY_POOL_4: SymmetrySet[] = [
  { name: 'inimă', half: ['.r.', 'rrr', 'rrr', '.rr', '..r'] },
  { name: 'brad', half: ['..g', '.gg', 'ggg', '..k', '..k'] },
  { name: 'casă', half: ['..r', '.rr', 'rrr', '.yy', '.yy'] },
  { name: 'lalea', half: ['r.r', 'rrr', '.rr', '..g', '..g'] },
  { name: 'rachetă', half: ['..b', '.bb', '.bb', 'bbb', '..o'] },
  { name: 'măr', half: ['..k', '.rr', 'rrr', 'rrr', '.rr'] },
  { name: 'fundă', half: ['p..', 'pp.', 'ppp', 'pp.', 'p..'] },
  { name: 'coroană', half: ['y..', 'y.y', 'yyy', 'yyy', 'rrr'] },
  { name: 'clopoțel', half: ['..y', '.yy', '.yy', 'yyy', '..k'] },
];

export const SYMMETRY_POOLS = [SYMMETRY_POOL_1, SYMMETRY_POOL_2, SYMMETRY_POOL_3, SYMMETRY_POOL_4];

// ───────────────────────── „Desenează după model” ─────────────────────────

/** 6 × 6 dots, as „casă”: two or three lines, 5–10 strokes. */
export const MODEL_POOL_1: ModelSet[] = [
  { name: 'steag', dots: 6, lines: [[[1, 5], [1, 0], [5, 0], [4, 1], [5, 2], [1, 2]], [[1, 1], [4, 1]], [[0, 5], [3, 5]]] },
  { name: 'cană', dots: 6, lines: [[[1, 1], [1, 5], [4, 5], [4, 1], [1, 1]], [[4, 2], [5, 2], [5, 4], [4, 4]], [[1, 3], [4, 3]]] },
  { name: 'zmeu', dots: 6, lines: [[[2, 0], [4, 2], [2, 4], [0, 2], [2, 0]], [[2, 0], [2, 4]], [[0, 2], [4, 2]], [[2, 4], [3, 5], [4, 4], [5, 5]]] },
  { name: 'fereastră', dots: 6, lines: [[[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]], [[2, 0], [2, 4]], [[0, 2], [4, 2]], [[0, 5], [5, 5]]] },
  { name: 'cort', dots: 6, lines: [[[0, 5], [2, 1], [4, 5], [0, 5]], [[1, 5], [2, 3], [3, 5]], [[2, 1], [2, 0], [3, 0], [2, 1]]] },
  { name: 'scară', dots: 6, lines: [[[1, 0], [1, 5]], [[4, 0], [4, 5]], [[1, 1], [4, 1]], [[1, 2], [4, 2]], [[1, 3], [4, 3]], [[1, 4], [4, 4]]] },
  { name: 'brad', dots: 6, lines: [[[2, 0], [4, 2], [3, 2], [4, 4], [0, 4], [1, 2], [0, 2], [2, 0]], [[2, 4], [2, 5]]] },
  { name: 'bomboană', dots: 6, lines: [[[1, 1], [4, 1], [4, 3], [1, 3], [1, 1]], [[1, 2], [0, 1], [0, 3], [1, 2]], [[4, 2], [5, 1], [5, 3], [4, 2]]] },
  { name: 'coș', dots: 6, lines: [[[0, 2], [5, 2], [4, 5], [1, 5], [0, 2]], [[1, 2], [1, 0], [4, 0], [4, 2]], [[2, 2], [2, 5]], [[3, 2], [3, 5]]] },
  { name: 'floare', dots: 6, lines: [[[1, 0], [2, 1], [3, 0], [3, 1], [2, 2], [1, 1], [1, 0]], [[2, 2], [2, 3]], [[0, 3], [4, 3], [3, 5], [1, 5], [0, 3]]] },
];

/** 7 × 7 dots, as „barcă”: 7–10 strokes. */
export const MODEL_POOL_2: ModelSet[] = [
  { name: 'rachetă', dots: 7, lines: [[[2, 5], [2, 2], [3, 0], [4, 2], [4, 5], [2, 5]], [[2, 3], [1, 5], [2, 5]], [[4, 3], [5, 5], [4, 5]]] },
  { name: 'umbrelă', dots: 7, lines: [[[0, 3], [1, 1], [3, 0], [5, 1], [6, 3], [0, 3]], [[3, 3], [3, 6], [2, 6], [2, 5]]] },
  { name: 'cadou', dots: 7, lines: [[[0, 1], [6, 1], [6, 2], [0, 2], [0, 1]], [[1, 2], [1, 6], [5, 6], [5, 2]], [[3, 1], [3, 6]], [[2, 0], [3, 1], [4, 0]]] },
  { name: 'lalea', dots: 7, lines: [[[2, 0], [2, 2], [3, 3], [4, 2], [4, 0], [3, 1], [2, 0]], [[3, 3], [3, 6]], [[1, 4], [3, 6], [5, 4]]] },
  { name: 'ciupercă', dots: 7, lines: [[[0, 3], [2, 1], [4, 1], [6, 3], [0, 3]], [[2, 3], [2, 6], [4, 6], [4, 3]]] },
  { name: 'coroană', dots: 7, lines: [[[0, 5], [0, 1], [2, 3], [3, 0], [4, 3], [6, 1], [6, 5], [0, 5]], [[0, 4], [6, 4]]] },
  { name: 'copac', dots: 7, lines: [[[3, 0], [5, 1], [5, 3], [3, 4], [1, 3], [1, 1], [3, 0]], [[3, 4], [3, 6]], [[1, 6], [5, 6]]] },
  { name: 'stea', dots: 7, lines: [[[3, 0], [4, 2], [6, 3], [4, 4], [3, 6], [2, 4], [0, 3], [2, 2], [3, 0]]] },
  { name: 'inimă', dots: 7, lines: [[[3, 2], [2, 1], [1, 1], [0, 2], [0, 3], [3, 6], [6, 3], [6, 2], [5, 1], [4, 1], [3, 2]]] },
  { name: 'clopoțel', dots: 7, lines: [[[2, 1], [4, 1], [5, 4], [6, 5], [0, 5], [1, 4], [2, 1]], [[3, 0], [3, 1]], [[3, 5], [3, 6]]] },
];

/** 8 × 8 dots, as „pește”: 10–13 strokes. */
export const MODEL_POOL_3: ModelSet[] = [
  { name: 'pisică', dots: 8, lines: [[[1, 2], [1, 0], [3, 2], [4, 2], [6, 0], [6, 2], [6, 5], [5, 6], [2, 6], [1, 5], [1, 2]], [[2, 3], [3, 3]], [[4, 3], [5, 3]]] },
  { name: 'fluture', dots: 8, lines: [[[3, 1], [4, 1], [4, 6], [3, 6], [3, 1]], [[3, 2], [0, 0], [0, 5], [3, 4]], [[4, 2], [7, 0], [7, 5], [4, 4]], [[3, 1], [2, 0]], [[4, 1], [5, 0]]] },
  { name: 'robot', dots: 8, lines: [[[2, 0], [5, 0], [5, 2], [2, 2], [2, 0]], [[3, 2], [3, 3]], [[4, 2], [4, 3]], [[1, 3], [6, 3], [6, 6], [1, 6], [1, 3]], [[2, 6], [2, 7]], [[5, 6], [5, 7]]] },
  { name: 'vapor', dots: 8, lines: [[[0, 4], [7, 4], [6, 6], [1, 6], [0, 4]], [[2, 4], [2, 2], [5, 2], [5, 4]], [[3, 2], [3, 0], [4, 0], [4, 2]]] },
  { name: 'locomotivă', dots: 8, lines: [[[0, 6], [0, 3], [4, 3], [4, 1], [7, 1], [7, 6], [0, 6]], [[1, 3], [1, 1], [2, 1], [2, 3]], [[1, 6], [2, 7], [3, 6]], [[4, 6], [5, 7], [6, 6]]] },
  { name: 'ghiozdan', dots: 8, lines: [[[1, 2], [6, 2], [6, 7], [1, 7], [1, 2]], [[3, 2], [3, 0], [4, 0], [4, 2]], [[2, 4], [5, 4], [5, 6], [2, 6], [2, 4]]] },
  { name: 'mașină', dots: 8, lines: [[[0, 5], [0, 3], [2, 3], [3, 1], [5, 1], [6, 3], [7, 3], [7, 5], [0, 5]], [[2, 3], [6, 3]], [[1, 5], [2, 6], [3, 5]], [[4, 5], [5, 6], [6, 5]]] },
  { name: 'iepuraș', dots: 8, lines: [[[2, 4], [2, 7], [5, 7], [5, 4], [2, 4]], [[2, 4], [2, 0], [3, 0], [3, 4]], [[4, 4], [4, 0], [5, 0], [5, 4]], [[3, 6], [4, 6]]] },
  { name: 'avion', dots: 8, lines: [[[0, 3], [1, 2], [6, 2], [7, 3], [6, 4], [1, 4], [0, 3]], [[3, 4], [4, 7], [5, 7], [5, 4]], [[1, 2], [0, 0], [1, 0], [2, 2]]] },
];

/** Grădiniță, as „căsuță”: 5 × 5 dots, 3–6 long strokes. */
export const MODEL_POOL_4: ModelSet[] = [
  { name: 'pătrat', dots: 5, lines: [[[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]]] },
  { name: 'triunghi', dots: 5, lines: [[[2, 0], [4, 4], [0, 4], [2, 0]]] },
  { name: 'steag', dots: 5, lines: [[[1, 4], [1, 0], [4, 1], [1, 2]]] },
  { name: 'cort', dots: 5, lines: [[[0, 4], [2, 0], [4, 4], [0, 4]], [[2, 4], [2, 2]]] },
  { name: 'zmeu', dots: 5, lines: [[[2, 0], [4, 2], [2, 4], [0, 2], [2, 0]]] },
  { name: 'scară', dots: 5, lines: [[[1, 0], [1, 4]], [[3, 0], [3, 4]], [[1, 1], [3, 1]], [[1, 3], [3, 3]]] },
  { name: 'săgeată', dots: 5, lines: [[[0, 2], [4, 2]], [[2, 0], [4, 2], [2, 4]]] },
  { name: 'fereastră', dots: 5, lines: [[[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]], [[2, 0], [2, 4]], [[0, 2], [4, 2]]] },
  { name: 'brad', dots: 5, lines: [[[2, 0], [4, 3], [0, 3], [2, 0]], [[2, 3], [2, 4]]] },
  { name: 'pahar', dots: 5, lines: [[[0, 0], [1, 4], [3, 4], [4, 0]]] },
];

export const MODEL_POOLS = [MODEL_POOL_1, MODEL_POOL_2, MODEL_POOL_3, MODEL_POOL_4];

// ───────────────────────── „Decupează și lipește” ─────────────────────────

const piece = (shape: 'rect' | 'tri' | 'circle', x: number, y: number, w: number, h: number, colour: string, name: string) => ({ shape, x, y, w, h, colour, name });

const RED = '#E5484D', YELLOW = '#F5C542', BLUE = '#3E8EDE', GREEN = '#46A758', ORANGE = '#F08C2E', BROWN = '#8D5A3B', PURPLE = '#9B6BD3', GREY = '#9AA4B2', DARK = '#334155';

/** Six pieces, as „casa”. */
export const CUT_POOL_1: CutSet[] = [
  {
    name: 'trenul', title: 'Trenul',
    pieces: [
      piece('rect', 14, 34, 58, 28, RED, 'corpul'), piece('rect', 72, 12, 34, 50, BLUE, 'cabina'), piece('rect', 80, 20, 18, 14, YELLOW, 'fereastra'),
      piece('rect', 22, 14, 12, 20, BROWN, 'coșul'), piece('circle', 34, 68, 22, 22, GREY, 'roata din stânga'), piece('circle', 88, 68, 22, 22, GREY, 'roata din dreapta'),
    ],
  },
  {
    name: 'mașina', title: 'Mașina',
    pieces: [
      piece('rect', 8, 38, 104, 26, RED, 'caroseria'), piece('rect', 28, 16, 60, 24, ORANGE, 'partea de sus'), piece('rect', 34, 21, 20, 14, BLUE, 'geamul din stânga'),
      piece('rect', 62, 21, 20, 14, BLUE, 'geamul din dreapta'), piece('circle', 32, 66, 24, 24, GREY, 'roata din stânga'), piece('circle', 88, 66, 24, 24, GREY, 'roata din dreapta'),
    ],
  },
  {
    name: 'bradul', title: 'Bradul',
    pieces: [
      piece('tri', 34, 4, 52, 26, GREEN, 'vârful bradului'), piece('tri', 26, 20, 68, 30, GREEN, 'mijlocul bradului'), piece('tri', 18, 38, 84, 32, GREEN, 'baza bradului'),
      piece('rect', 52, 70, 16, 14, BROWN, 'trunchiul'), piece('circle', 60, 22, 8, 8, YELLOW, 'globul galben'), piece('circle', 44, 62, 9, 9, RED, 'globul roșu'),
    ],
  },
  {
    name: 'barca', title: 'Barca',
    pieces: [
      piece('rect', 12, 56, 96, 16, BROWN, 'corpul bărcii'), piece('rect', 57, 8, 6, 48, GREY, 'catargul'), piece('tri', 22, 12, 32, 40, YELLOW, 'pânza din stânga'),
      piece('tri', 66, 20, 28, 32, RED, 'pânza din dreapta'), piece('rect', 63, 8, 14, 9, RED, 'steagul'), piece('circle', 104, 14, 16, 16, ORANGE, 'soarele'),
    ],
  },
  {
    name: 'racheta', title: 'Racheta',
    pieces: [
      piece('rect', 46, 22, 28, 46, GREY, 'corpul rachetei'), piece('tri', 46, 2, 28, 20, RED, 'vârful'), piece('circle', 60, 38, 14, 14, BLUE, 'hubloul'),
      piece('tri', 30, 46, 16, 22, RED, 'aripioara din stânga'), piece('tri', 74, 46, 16, 22, RED, 'aripioara din dreapta'), piece('circle', 60, 75, 12, 12, ORANGE, 'flacăra'),
    ],
  },
  {
    name: 'floarea', title: 'Floarea',
    pieces: [
      piece('rect', 57, 40, 6, 44, GREEN, 'tulpina'), piece('tri', 36, 56, 20, 16, GREEN, 'frunza din stânga'), piece('tri', 64, 50, 20, 16, GREEN, 'frunza din dreapta'),
      piece('circle', 60, 26, 40, 40, RED, 'floarea'), piece('circle', 60, 26, 14, 14, YELLOW, 'mijlocul florii'), piece('circle', 104, 14, 16, 16, ORANGE, 'soarele'),
    ],
  },
  {
    name: 'castelul', title: 'Castelul',
    pieces: [
      piece('rect', 30, 38, 60, 46, GREY, 'zidul'), piece('rect', 8, 28, 22, 56, GREY, 'turnul din stânga'), piece('rect', 90, 28, 22, 56, GREY, 'turnul din dreapta'),
      piece('tri', 4, 6, 30, 22, RED, 'acoperișul din stânga'), piece('tri', 86, 6, 30, 22, RED, 'acoperișul din dreapta'), piece('rect', 50, 58, 20, 26, BROWN, 'poarta'),
    ],
  },
  {
    name: 'cortul', title: 'Cortul',
    pieces: [
      piece('tri', 18, 12, 84, 62, ORANGE, 'cortul'), piece('tri', 46, 42, 28, 32, BROWN, 'ușa cortului'), piece('circle', 60, 30, 10, 10, YELLOW, 'fereastra rotundă'),
      piece('rect', 60, 2, 14, 10, RED, 'steagul'), piece('rect', 0, 74, 120, 10, GREEN, 'iarba'), piece('circle', 104, 16, 16, 16, YELLOW, 'soarele'),
    ],
  },
  {
    name: 'ursulețul', title: 'Ursulețul',
    pieces: [
      piece('circle', 60, 46, 54, 54, BROWN, 'capul'), piece('circle', 36, 20, 20, 20, BROWN, 'urechea din stânga'), piece('circle', 84, 20, 20, 20, BROWN, 'urechea din dreapta'),
      piece('circle', 60, 56, 22, 22, YELLOW, 'botul'), piece('circle', 48, 38, 8, 8, DARK, 'ochiul din stânga'), piece('circle', 72, 38, 8, 8, DARK, 'ochiul din dreapta'),
    ],
  },
];

/** Eight pieces, some glued on others, as „robotul”. */
export const CUT_POOL_2: CutSet[] = [
  {
    name: 'pisica', title: 'Pisica',
    pieces: [
      piece('circle', 60, 30, 40, 40, ORANGE, 'capul'), piece('tri', 40, 2, 16, 16, ORANGE, 'urechea din stânga'), piece('tri', 64, 2, 16, 16, ORANGE, 'urechea din dreapta'),
      piece('circle', 52, 26, 8, 8, GREEN, 'ochiul din stânga'), piece('circle', 68, 26, 8, 8, GREEN, 'ochiul din dreapta'), piece('circle', 60, 38, 6, 6, RED, 'nasul'),
      piece('rect', 42, 50, 36, 32, ORANGE, 'corpul'), piece('rect', 78, 62, 30, 8, ORANGE, 'coada'),
    ],
  },
  {
    name: 'autobuzul', title: 'Autobuzul',
    pieces: [
      piece('rect', 6, 20, 108, 44, YELLOW, 'caroseria'), piece('rect', 14, 28, 18, 16, BLUE, 'prima fereastră'), piece('rect', 38, 28, 18, 16, BLUE, 'a doua fereastră'),
      piece('rect', 62, 28, 18, 16, BLUE, 'a treia fereastră'), piece('rect', 88, 28, 18, 32, BROWN, 'ușa'), piece('circle', 30, 66, 22, 22, GREY, 'roata din stânga'),
      piece('circle', 90, 66, 22, 22, GREY, 'roata din dreapta'), piece('circle', 110, 54, 6, 6, ORANGE, 'farul'),
    ],
  },
  {
    name: 'bufnița', title: 'Bufnița',
    pieces: [
      piece('rect', 34, 20, 52, 60, BROWN, 'corpul'), piece('tri', 34, 6, 16, 14, BROWN, 'urechea din stânga'), piece('tri', 70, 6, 16, 14, BROWN, 'urechea din dreapta'),
      piece('circle', 48, 36, 20, 20, YELLOW, 'ochiul din stânga'), piece('circle', 72, 36, 20, 20, YELLOW, 'ochiul din dreapta'), piece('circle', 48, 36, 8, 8, DARK, 'pupila din stânga'),
      piece('circle', 72, 36, 8, 8, DARK, 'pupila din dreapta'), piece('circle', 60, 64, 24, 24, ORANGE, 'burta'),
    ],
  },
  {
    name: 'vaporul', title: 'Vaporul',
    pieces: [
      piece('rect', 8, 50, 104, 20, RED, 'corpul vaporului'), piece('rect', 28, 26, 60, 24, YELLOW, 'cabina'), piece('circle', 42, 38, 10, 10, BLUE, 'primul hublou'),
      piece('circle', 58, 38, 10, 10, BLUE, 'al doilea hublou'), piece('circle', 74, 38, 10, 10, BLUE, 'al treilea hublou'), piece('rect', 38, 6, 12, 20, BROWN, 'primul coș'),
      piece('rect', 64, 6, 12, 20, BROWN, 'al doilea coș'), piece('rect', 0, 72, 120, 12, BLUE, 'marea'),
    ],
  },
  {
    name: 'fluturele', title: 'Fluturele',
    pieces: [
      piece('rect', 56, 14, 8, 58, BROWN, 'corpul'), piece('circle', 60, 10, 12, 12, BROWN, 'capul'), piece('circle', 38, 30, 36, 36, PURPLE, 'aripa de sus din stânga'),
      piece('circle', 82, 30, 36, 36, PURPLE, 'aripa de sus din dreapta'), piece('circle', 42, 60, 26, 26, ORANGE, 'aripa de jos din stânga'), piece('circle', 78, 60, 26, 26, ORANGE, 'aripa de jos din dreapta'),
      piece('circle', 36, 28, 10, 10, YELLOW, 'bulina din stânga'), piece('circle', 84, 28, 10, 10, YELLOW, 'bulina din dreapta'),
    ],
  },
  {
    name: 'casa cu copac', title: 'Casa cu copac',
    pieces: [
      piece('rect', 14, 40, 56, 40, YELLOW, 'peretele'), piece('tri', 8, 12, 68, 28, RED, 'acoperișul'), piece('rect', 34, 56, 16, 24, BROWN, 'ușa'),
      piece('rect', 20, 48, 10, 10, BLUE, 'fereastra din stânga'), piece('rect', 54, 48, 10, 10, BLUE, 'fereastra din dreapta'), piece('rect', 54, 8, 8, 18, BROWN, 'hornul'),
      piece('circle', 96, 40, 30, 30, GREEN, 'coroana copacului'), piece('rect', 92, 55, 8, 25, BROWN, 'trunchiul'),
    ],
  },
  {
    name: 'tractorul', title: 'Tractorul',
    pieces: [
      piece('rect', 12, 34, 64, 26, GREEN, 'caroseria'), piece('rect', 56, 8, 30, 30, GREEN, 'cabina'), piece('rect', 62, 14, 18, 14, BLUE, 'geamul'),
      piece('circle', 74, 62, 36, 36, DARK, 'roata mare'), piece('circle', 74, 62, 12, 12, YELLOW, 'butucul roții'), piece('circle', 28, 68, 22, 22, DARK, 'roata mică'),
      piece('rect', 22, 18, 6, 16, GREY, 'țeava'), piece('circle', 16, 42, 6, 6, YELLOW, 'farul'),
    ],
  },
  {
    name: 'cățelul', title: 'Cățelul',
    pieces: [
      piece('circle', 60, 42, 50, 50, YELLOW, 'capul'), piece('rect', 24, 20, 14, 34, BROWN, 'urechea din stânga'), piece('rect', 82, 20, 14, 34, BROWN, 'urechea din dreapta'),
      piece('circle', 50, 34, 8, 8, DARK, 'ochiul din stânga'), piece('circle', 70, 34, 8, 8, DARK, 'ochiul din dreapta'), piece('circle', 60, 48, 12, 12, BROWN, 'nasul'),
      piece('rect', 54, 58, 12, 14, RED, 'limba'), piece('rect', 40, 70, 40, 8, BLUE, 'zgarda'),
    ],
  },
  {
    name: 'iepurașul', title: 'Iepurașul',
    pieces: [
      piece('circle', 60, 52, 40, 40, GREY, 'capul'), piece('rect', 42, 2, 12, 34, GREY, 'urechea din stânga'), piece('rect', 66, 2, 12, 34, GREY, 'urechea din dreapta'),
      piece('rect', 45, 6, 6, 24, RED, 'interiorul urechii stângi'), piece('rect', 69, 6, 6, 24, RED, 'interiorul urechii drepte'), piece('circle', 52, 48, 7, 7, DARK, 'ochiul din stânga'),
      piece('circle', 68, 48, 7, 7, DARK, 'ochiul din dreapta'), piece('circle', 60, 60, 8, 8, RED, 'nasul'),
    ],
  },
];

export const CUT_POOLS = [CUT_POOL_1, CUT_POOL_2];

// ───────────────────────── „Linii și puncte” ─────────────────────────

/** Every kind of line another variant may draw on the scarf or the fir tree (the six of subjects.ts and four more). */
export const ALL_LINE_KINDS: LineKind[] = ['horizontal', 'vertical', 'zigzag', 'waves', 'dots', 'circles', 'oblique', 'loops', 'grid', 'crosses'];

// ───────────────────────── Dezvoltare personală ─────────────────────────

/** Face, index in EMOTIONS: the faces of „Emoțiile” (two of each emotion on a sheet). */
export const FACE_POOL: [string, number][] = [
  ['😀', 0], ['😄', 0], ['🙂', 0], ['😢', 1], ['😭', 1], ['🙁', 1], ['😨', 2], ['😱', 2], ['😠', 3], ['😡', 3],
];

/** Picture, situation, the expected emotion (index in EMOTIONS); the eight of subjects.ts first. */
export const SITUATION_POOL: [string, string, number][] = [
  ['🎁', 'Maria a primit un cadou de ziua ei.', 0],
  ['👴', 'Bunicul a venit în vizită la Andrei.', 0],
  ['🎂', 'Colegii îi cântă „La mulți ani!” lui Victor.', 0],
  ['🐶', 'Sara a primit un cățeluș.', 0],
  ['🏆', 'Echipa lui Mihai a câștigat concursul.', 0],
  ['⛄', 'Ninge, iar Irina face un om de zăpadă.', 0],
  ['🎈', 'Lui Matei i s-a spart balonul.', 1],
  ['🧸', 'Ioana nu-și găsește ursulețul de pluș.', 1],
  ['🍦', 'Înghețata lui Luca a căzut pe jos.', 1],
  ['🌧️', 'Plouă, iar Sofia nu mai poate merge în parc.', 1],
  ['🪁', 'Zmeul lui David s-a rupt.', 1],
  ['🌻', 'Floarea plantată de Rareș s-a uscat.', 1],
  ['📦', 'Cea mai bună prietenă a Ilincăi se mută departe.', 1],
  ['🌩️', 'Tună tare, iar Dan e singur în cameră.', 2],
  ['🐕', 'Un câine mare latră la Elena.', 2],
  ['🌙', 'E întuneric, iar Alin aude un zgomot ciudat.', 2],
  ['🐍', 'Bianca vede un șarpe pe potecă.', 2],
  ['🐝', 'O albină zboară în jurul lui Paul.', 2],
  ['👻', 'Nicu se trezește noaptea dintr-un vis urât.', 2],
  ['🚗', 'Cineva i-a luat lui Radu mașinuța din mână.', 3],
  ['🧱', 'Un copil i-a dărâmat Anei turnul din cuburi, intenționat.', 3],
  ['📝', 'Un coleg i-a mâzgălit caietul lui Ștefan, intenționat.', 3],
  ['⚽', 'Un băiat i-a luat mingea lui Cristi și nu i-o dă.', 3],
  ['🏃', 'Cineva o împinge pe Lia ca să treacă primul.', 3],
  ['🍪', 'Cineva i-a mâncat Gabrielei biscuiții, fără să întrebe.', 3],
];

/** The prompts of the four boxes at the bottom of „Despre mine” (a sheet takes four); the four of the first sheet first. */
export const ME_PROMPTS = [
  'Culoarea mea preferată', 'Jucăria mea preferată', 'Mâncarea mea preferată', 'Animalul meu preferat',
  'Fructul meu preferat', 'Anotimpul meu preferat', 'Jocul meu preferat', 'Locul meu preferat', 'Povestea mea preferată',
  'Sportul meu preferat', 'Familia mea', 'Prietenii mei', 'Ce îmi place să fac', 'Când voi fi mare, voi fi…', 'Casa mea', 'Floarea mea preferată',
];

/** Objects of personal hygiene for the other variants: no bathtub („baie” as often as „cadă”), no sponge, no comb. */
export const HYGIENE_YES: [string, string][] = [
  ['🪥', 'periuța de dinți'], ['🧼', 'săpunul'], ['🧻', 'hârtia igienică'], ['🚿', 'dușul'], ['🧴', 'săpunul lichid'], ['🚽', 'vasul de toaletă'],
];

/** Objects that have nothing to do with hygiene (six on a sheet). */
export const HYGIENE_NO: [string, string][] = [
  ['⚽', 'mingea'], ['✏️', 'creionul'], ['🍎', 'mărul'], ['🧸', 'ursulețul'], ['🚗', 'mașinuța'], ['🪁', 'zmeul'], ['🎈', 'balonul'], ['📚', 'cărțile'],
  ['🎒', 'ghiozdanul'], ['🚲', 'bicicleta'], ['🧩', 'puzzle-ul'], ['🥁', 'toba'], ['📏', 'rigla'], ['🍌', 'banana'], ['🔑', 'cheia'], ['☂️', 'umbrela'],
  ['🎸', 'chitara'], ['🛴', 'trotineta'],
];

/** Picture, habit, whether it is a good one; the eight of subjects.ts first. Four good and four not on a sheet. */
export const HABIT_POOL: [string, string, boolean][] = [
  ['🧼', 'Mă spăl pe mâini înainte de masă.', true],
  ['🪥', 'Mă spăl pe dinți dimineața și seara.', true],
  ['🤧', 'Strănut într-un șervețel sau în cot.', true],
  ['👕', 'Îmi schimb hainele murdare cu haine curate.', true],
  ['🥦', 'Mănânc legume în fiecare zi.', true],
  ['💧', 'Beau apă când mi-e sete.', true],
  ['🛏️', 'Mă culc devreme, ca să mă odihnesc bine.', true],
  ['🏃', 'Mă joc și alerg în aer liber.', true],
  ['🚿', 'Fac duș după ce transpir la joacă.', true],
  ['🧢', 'Port șapcă atunci când stau la soare.', true],
  ['🍌', 'La gustare mănânc un fruct.', true],
  ['🧥', 'Mă îmbrac gros când e frig afară.', true],
  ['🍎', 'Mănânc fructele fără să le spăl.', false],
  ['🦷', 'Folosesc periuța de dinți a altcuiva.', false],
  ['🍪', 'Vin de afară și mănânc fără să mă spăl pe mâini.', false],
  ['🚽', 'După toaletă, plec fără să mă spăl pe mâini.', false],
  ['🍭', 'Mănânc dulciuri în loc de masa de prânz.', false],
  ['🥤', 'Beau suc acidulat în loc de apă.', false],
  ['📱', 'Mă uit la telefon până noaptea târziu.', false],
  ['📺', 'Stau toată ziua în fața televizorului.', false],
  ['🍬', 'Adorm cu o bomboană în gură.', false],
  ['🧤', 'Iarna ies afară fără mănuși și fără căciulă.', false],
  ['🍫', 'Mănânc ciocolată în pat, înainte de somn.', false],
];

/** Picture, rule of communication in class, whether it is good to do so; the eight of subjects.ts first. Five good and three not on a sheet. */
export const RULE_POOL: [string, string, boolean][] = [
  ['🙋', 'Ridic mâna când vreau să răspund.', true],
  ['⏳', 'Îmi aștept rândul.', true],
  ['👂', 'Ascult când vorbește un coleg.', true],
  ['🙏', 'Spun „te rog” și „mulțumesc”.', true],
  ['🤝', 'Îl ajut pe colegul care îmi cere ajutorul.', true],
  ['🤫', 'Vorbesc încet când colegii lucrează.', true],
  ['🚪', 'Bat la ușă înainte să intru.', true],
  ['🏫', 'Spun „bună dimineața” când intru în clasă.', true],
  ['❓', 'Întreb când nu înțeleg ceva.', true],
  ['👁️', 'Mă uit la cel care îmi vorbește.', true],
  ['❤️', 'Îmi cer scuze când greșesc.', true],
  ['🗣️', 'Vorbesc în același timp cu colegul meu.', false],
  ['📢', 'Strig în clasă ca să fiu auzit.', false],
  ['😂', 'Râd de răspunsul unui coleg.', false],
  ['📱', 'Mă joc pe telefon când îmi vorbește cineva.', false],
  ['😠', 'Țip la colegi când mă supăr.', false],
  ['🏃', 'Alerg prin clasă în timpul orei.', false],
  ['✏️', 'Iau creionul colegului fără să-l întreb.', false],
];

/** Person, the job, its tools (picture, name). The other variants of „Meserii și unelte”: one tool of each job. */
export const JOB_TOOL_POOL: { person: string; job: string; tools: [string, string][] }[] = [
  { person: '🧑‍🚒', job: 'pompierul', tools: [['🧯', 'stingătorul'], ['🪜', 'scara']] },
  { person: '🧑‍⚕️', job: 'medicul', tools: [['🩺', 'stetoscopul'], ['🌡️', 'termometrul']] },
  { person: '🧑‍🌾', job: 'fermierul', tools: [['🚜', 'tractorul']] },
  { person: '🧑‍🔧', job: 'mecanicul', tools: [['🔧', 'cheia']] },
  { person: '🧑‍🎨', job: 'pictorul', tools: [['🖌️', 'pensula']] },
  { person: '🧑‍✈️', job: 'pilotul', tools: [['✈️', 'avionul'], ['🚁', 'elicopterul']] },
];

/** Person, the job, what it does for the others (text as printed, picture). The other variants of „La ce folosesc meseriile?”. */
export const JOB_USE_POOL: { person: string; job: string; uses: [string, string][] }[] = [
  { person: '🧑‍⚕️', job: 'medicul', uses: [['ne îngrijește când suntem bolnavi', '💊'], ['ne consultă și ne dă tratament', '🩺']] },
  { person: '🧑‍🚒', job: 'pompierul', uses: [['stinge incendiile', '🔥'], ['ne apără de foc', '🧯']] },
  { person: '🧑‍🌾', job: 'fermierul', uses: [['cultivă legume', '🥕'], ['crește animale la fermă', '🐄'], ['cultivă grâul pentru pâine', '🌾']] },
  { person: '🧑‍🔧', job: 'mecanicul', uses: [['repară mașinile', '🚗'], ['repară autobuzele', '🚌']] },
  { person: '🧑‍✈️', job: 'pilotul', uses: [['conduce avionul', '✈️'], ['duce oamenii în alte țări', '🌍'], ['zboară cu elicopterul', '🚁']] },
  { person: '🧑‍🎨', job: 'pictorul', uses: [['pictează tablouri', '🖌️'], ['pictează peisaje', '🏞️']] },
];

// ───────────────────────── Limba engleză ─────────────────────────

/** Picture, the English word, the Romanian word: animals a child of 5–8 names at once (six on a sheet). */
export const EN_ANIMALS: [string, string, string][] = [
  ['🐶', 'dog', 'câine'], ['🐱', 'cat', 'pisică'], ['🐟', 'fish', 'pește'], ['🐄', 'cow', 'vacă'], ['🐷', 'pig', 'porc'], ['🐴', 'horse', 'cal'],
  ['🦆', 'duck', 'rață'], ['🐔', 'hen', 'găină'], ['🐰', 'rabbit', 'iepure'], ['🐭', 'mouse', 'șoarece'], ['🐸', 'frog', 'broască'], ['🐻', 'bear', 'urs'],
  ['🦁', 'lion', 'leu'], ['🐒', 'monkey', 'maimuță'], ['🐘', 'elephant', 'elefant'], ['🐐', 'goat', 'capră'], ['🐍', 'snake', 'șarpe'], ['🦒', 'giraffe', 'girafă'],
  ['🦊', 'fox', 'vulpe'], ['🐢', 'turtle', 'țestoasă'], ['🐧', 'penguin', 'pinguin'],
];

/**
 * The colours of the other variants: the English word, the Romanian word and pictures of one clear colour (one
 * picture a sheet). Six colours on a sheet, drawn from these ten.
 */
export const EN_COLOURS: { word: string; ro: string; pictures: string[] }[] = [
  { word: 'red', ro: 'roșu', pictures: ['🍎', '🍅', '🍓'] },
  { word: 'yellow', ro: 'galben', pictures: ['🍋', '🐥'] },
  { word: 'blue', ro: 'albastru', pictures: ['🔵', '💧'] },
  { word: 'green', ro: 'verde', pictures: ['🍏', '🥦', '🥒'] },
  { word: 'orange', ro: 'portocaliu', pictures: ['🥕'] },
  { word: 'purple', ro: 'mov', pictures: ['🍇', '🍆'] },
  { word: 'brown', ro: 'maro', pictures: ['🌰', '🪵'] },
  { word: 'black', ro: 'negru', pictures: ['🎩'] },
  { word: 'pink', ro: 'roz', pictures: ['🐷'] },
  { word: 'grey', ro: 'gri', pictures: ['🐘', '🪨'] },
];

/** The numbers one to ten: the English word, the Romanian word. */
export const EN_NUMBERS: [string, string][] = [
  ['one', 'unu'], ['two', 'doi'], ['three', 'trei'], ['four', 'patru'], ['five', 'cinci'], ['six', 'șase'], ['seven', 'șapte'], ['eight', 'opt'], ['nine', 'nouă'], ['ten', 'zece'],
];

/** What is counted on „Numbers” in the other variants (🍎 on the first). */
export const EN_COUNTED = ['🍎', '🍓', '🎈', '🐟', '🌼', '⭐', '🍐'];
