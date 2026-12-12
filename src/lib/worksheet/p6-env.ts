import type { GridCell, PairCell, Row, Step } from './stiinte-pages';
import { shuffle } from './page-kit';
import { DAYS, MONTHS, int, pick, range, sti, type Rand } from './mate5-data';
import type { FaceRow, P6Body } from './p6-data';

/**
 * Time and the environment in the sixth lot (p6-sets.ts lists the items, p6-pages.ts draws them): what lasts longer, ieri /
 * azi / mâine, the parts of the day, the seasons and the months (clasa pregătitoare); caring for the environment (CP and
 * clasa a II-a); the parts of the body of animals (CP); what living things have in common and the Earth (clasa a II-a).
 * The sentences are our own and say only what is plainly true for a child of 6–8; where a fact has exceptions a child
 * could know (a hen's egg, a plant in the dark), it is left out or said so that it stays true.
 */

/** A draw of `n` from a pool in which every answer of the pool is there at least `atLeast` times (never all the same). */
function mixed<T>(r: Rand, pool: T[], n: number, answerOf: (t: T) => unknown, atLeast = 2): T[] {
  const kinds = new Set(pool.map(answerOf)).size;
  for (let t = 0; t < 400; t++) {
    const s = shuffle(pool, r).slice(0, n);
    const counts = new Map<unknown, number>();
    for (const x of s) counts.set(answerOf(x), (counts.get(answerOf(x)) ?? 0) + 1);
    if (Array.from(counts.values()).every((c) => c >= atLeast) && counts.size === kinds) return s;
  }
  return shuffle(pool, r).slice(0, n);
}

/** Options with the right one at a random place: the row and its answer. */
function row(r: Rand, pic: string | undefined, text: string, right: string, wrong: string[]): Row {
  const options = shuffle([right, ...wrong], r);
  return { ...(pic ? { pic } : {}), text, options, answer: options.indexOf(right) };
}

// ───────────────────────── p6timp:1 — how long, ieri / azi / mâine, the parts of the day ─────────────────────────

/** What a child does, and how long it lasts: 1 a moment, 2 a few minutes, 3 an hour or more, 4 days or longer. */
const LASTS: [string, string, number][] = [
  ['💡', 'aprinzi lumina', 1], ['🕯️', 'sufli în lumânare', 1], ['🚪', 'închizi ușa', 1], ['✋', 'bați din palme o dată', 1],
  ['🪥', 'te speli pe dinți', 2], ['🧼', 'te speli pe mâini', 2], ['🥛', 'bei un pahar cu lapte', 2], ['👞', 'te încalți', 2], ['🎈', 'umfli un balon', 2],
  ['🏫', 'stai la școală', 3], ['📺', 'te uiți la un film', 3], ['😴', 'dormi noaptea', 3], ['⚽', 'joci un meci de fotbal', 3], ['🎂', 'o petrecere de ziua ta', 3],
  ['🏖️', 'vacanța la mare', 4], ['🌱', 'crește o plantă din sămânță', 4], ['⛄', 'iarna, de la început la sfârșit', 4], ['🍎', 'se coace un măr în pom', 4],
];
const cap = (s: string) => s.charAt(0).toLocaleUpperCase('ro') + s.slice(1);

/** The parts of the day, in order, each with two ways of saying it. */
const DAY_PARTS: [string, string][][] = [
  [['🌅', 'Dimineața mă trezesc.'], ['🎒', 'Dimineața plec la școală.']],
  [['🍲', 'La prânz mănânc supă.'], ['🥗', 'La prânz mănânc o salată.']],
  [['⚽', 'După-amiaza mă joc afară.'], ['📖', 'După-amiaza citesc o poveste.']],
  [['🛁', 'Seara fac baie.'], ['🪥', 'Seara mă spăl pe dinți.']],
  [['😴', 'Noaptea dorm.'], ['🌙', 'Noaptea, pe cer se vede luna.']],
];

/** Steps shown in a shuffled order (never the right one) and the place of each in the right order. */
function shuffledSteps(r: Rand, inOrder: Step[]): { steps: Step[]; answer: number[] } {
  for (;;) {
    const idx = shuffle(range(0, inOrder.length - 1), r);
    if (idx.some((v, i) => v !== i)) return { steps: idx.map((k) => inOrder[k]), answer: idx.map((k) => k + 1) };
  }
}

function timp1(r: Rand): P6Body {
  const start = int(r, 0, 1);
  const parts = DAY_PARTS.slice(start, start + 4).map((ways) => pick(r, ways));
  const free = LASTS.filter((l) => !parts.some(([pic]) => pic === l[0]));
  const pairs: PairCell[] = [];
  const seen = new Set<string>();
  while (pairs.length < 4) {
    const [a, b] = shuffle(free, r).slice(0, 2);
    if (Math.abs(a[2] - b[2]) < 2 || seen.has(a[1]) || seen.has(b[1])) continue;
    seen.add(a[1]);
    seen.add(b[1]);
    const longer = pairs.length % 2 === 0;
    const pick1 = longer ? (a[2] > b[2] ? 0 : 1) : (a[2] < b[2] ? 0 : 1);
    pairs.push({ a: { art: a[0], name: cap(a[1]) }, b: { art: b[0], name: cap(b[1]) }, ask: longer ? 'Ce durează mai mult?' : 'Ce durează mai puțin?', answer: pick1 as 0 | 1 });
  }
  const days: ReturnType<typeof row>[] = [];
  const used = new Set<number>();
  const asks = shuffle(['mâine', 'ieri', 'mâine', 'ieri'], r);
  for (const ask of asks) {
    let d = int(r, 0, 6);
    while (used.has(d)) d = (d + 1) % 7;
    used.add(d);
    const next = DAYS[(d + 1) % 7], prev = DAYS[(d + 6) % 7], far = DAYS[(d + 2) % 7], back = DAYS[(d + 5) % 7];
    days.push(ask === 'mâine'
      ? row(r, undefined, `Azi este ${DAYS[d]}. Mâine va fi…`, next, [prev, far])
      : row(r, undefined, `Azi este ${DAYS[d]}. Ieri a fost…`, prev, [next, back]));
  }
  const order = shuffledSteps(r, parts.map(([pic, text]) => ({ pic, text })));
  return {
    instruction: 'Timpul: ce durează mai mult, zilele săptămânii, părțile zilei.',
    help: 'O clipă trece repede; o zi are dimineață, prânz, după-amiază, seară și noapte.',
    note: 'Pentru adult: citiți copilului fiecare rând; el încercuiește imaginea sau ziua potrivită și scrie numerele 1–4.',
    tasks: [
      sti({ t: 'pairs', heading: 'Încercuiește imaginea potrivită.', pairs }),
      sti({ t: 'rows', heading: 'Ieri, azi, mâine: încercuiește ziua potrivită.', rows: days }),
      sti({ t: 'order', heading: 'În ce ordine se petrec? Scrie 1, 2, 3, 4.', ...order }),
    ],
  };
}

// ───────────────────────── p6timp:2 — the seasons and the months ─────────────────────────

const SEASONS = ['primăvara', 'vara', 'toamna', 'iarna'];
/** For each season, a picture and a sentence (two ways). */
const SEASON_SIGNS: [string, string][][] = [
  [['🌷', 'Înfloresc lalelele.'], ['🌱', 'Încolțesc semințele în grădină.'], ['🌸', 'Înfloresc pomii.']],
  [['🏖️', 'Facem baie în mare.'], ['🍉', 'Mâncăm pepene răcoros.'], ['☀️', 'Este foarte cald.']],
  [['🍂', 'Cad frunzele din copaci.'], ['🍇', 'Se culeg strugurii.'], ['🎃', 'Se culeg dovlecii.']],
  [['⛄', 'Facem om de zăpadă.'], ['🛷', 'Ne dăm cu sania.'], ['🎄', 'Împodobim bradul.'], ['⛸️', 'Patinăm pe gheață.']],
];

function timp2(r: Rand): P6Body {
  const first = int(r, 0, 3);
  const cycle = range(0, 3).map((k) => (first + k) % 4);
  const order = shuffledSteps(r, cycle.map((s) => {
    const [pic, text] = pick(r, SEASON_SIGNS[s]);
    return { pic, text: `${cap(SEASONS[s])}: ${text.charAt(0).toLocaleLowerCase('ro')}${text.slice(1)}` };
  }));
  const signs = shuffle(range(0, 3).flatMap((s) => SEASON_SIGNS[s].map((x) => [s, x] as const)), r);
  const picked: (readonly [number, readonly [string, string]])[] = [];
  for (const s of shuffle(range(0, 3), r)) {
    const one = signs.find(([k, x]) => k === s && !order.steps.some((st) => st.pic === x[0]));
    if (one) picked.push(one);
  }
  const extra = signs.find(([, x]) => !picked.some(([, y]) => y[0] === x[0]) && !order.steps.some((st) => st.pic === x[0]));
  if (extra) picked.push(extra);
  const seasonRows = shuffle(picked, r).map(([s, [pic, text]]) => ({ pic, text, options: SEASONS, answer: s }));
  const months: ReturnType<typeof row>[] = [];
  const usedM = new Set<number>();
  for (const ask of shuffle(['după', 'înainte', 'după'], r)) {
    let m = int(r, 0, 11);
    while (usedM.has(m)) m = (m + 1) % 12;
    usedM.add(m);
    const next = MONTHS[(m + 1) % 12], prev = MONTHS[(m + 11) % 12], far = MONTHS[(m + 2) % 12], back = MONTHS[(m + 10) % 12];
    months.push(ask === 'după'
      ? row(r, undefined, `Ce lună vine după ${MONTHS[m]}?`, next, [prev, far])
      : row(r, undefined, `Ce lună este înainte de ${MONTHS[m]}?`, prev, [next, back]));
  }
  return {
    instruction: 'Anotimpurile și lunile anului.',
    help: 'Un an are 4 anotimpuri și 12 luni. După decembrie vine din nou ianuarie.',
    note: 'Pentru adult: citiți rândurile; spuneți împreună lunile pe rând, ca pe o numărătoare, înainte de ultimul exercițiu.',
    tasks: [
      sti({ t: 'order', heading: `Scrie 1, 2, 3, 4 în ordinea anotimpurilor. Începe cu ${SEASONS[first]}.`, ...order }),
      sti({ t: 'rows', heading: 'În ce anotimp? Încercuiește.', rows: seasonRows }),
      sti({ t: 'rows', heading: 'Lunile anului: încercuiește luna potrivită.', rows: months }),
    ],
  };
}

export function timpSheet(n: number, r: Rand): P6Body {
  return n === 1 ? timp1(r) : timp2(r);
}

// ───────────────────────── p6grija — caring for the environment ─────────────────────────

/** What a child does, at home, at school, outdoors; true when it is right. */
const CARE_CP: [string, string, boolean][] = [
  ['🗑️', 'Arunci hârtia la coș.', true], ['🚰', 'Închizi robinetul după ce te speli.', true], ['💡', 'Stingi lumina când ieși din cameră.', true],
  ['🪴', 'Uzi florile din clasă.', true], ['🐦', 'Pui hrană pentru păsări iarna.', true], ['🧸', 'Strângi jucăriile după joacă.', true],
  ['♻️', 'Pui sticla de plastic la reciclare.', true], ['🌱', 'Plantezi o floare.', true],
  ['🌸', 'Rupi florile din parc.', false], ['🍬', 'Arunci ambalajul pe jos.', false], ['🚿', 'Lași apa să curgă degeaba.', false],
  ['🌳', 'Rupi crengile copacilor.', false], ['📺', 'Lași televizorul pornit când pleci.', false], ['🪺', 'Strici cuibul unei păsări.', false],
  ['🐱', 'Tragi pisica de coadă.', false], ['🪑', 'Desenezi pe bancă.', false],
];
const CARE_II: [string, string, boolean][] = [
  ['🚌', 'În autobuz, cedezi locul unei persoane în vârstă.', true], ['🗑️', 'La picnic, strângi gunoiul și îl duci la coș.', true],
  ['♻️', 'Sortezi hârtia, plasticul și sticla.', true], ['🚰', 'Închizi apa cât timp te speli pe dinți.', true],
  ['🐶', 'Îi dai apă proaspătă câinelui.', true], ['🧹', 'Ajuți la curățenia clasei.', true], ['📚', 'Ai grijă de cărțile din bibliotecă.', true],
  ['🚲', 'Mergi cu bicicleta pe drumuri scurte, în loc de mașină.', true],
  ['🔥', 'Aprinzi focul în pădure.', false], ['📢', 'Strigi în sala de spectacol.', false], ['🌳', 'Scrii pe scoarța copacilor.', false],
  ['🍬', 'Arunci ambalajul pe geam.', false], ['🐟', 'Arunci gunoaie în râu.', false], ['💡', 'Lași lumina aprinsă toată ziua.', false],
  ['🌷', 'Calci florile din parc.', false], ['🪑', 'Pui picioarele pe scaunul din autobuz.', false],
];
/** A problem and what helps. */
const FIXES: [string, string][] = [
  ['Robinetul picură.', 'Anunți un adult să-l repare.'], ['Hârtii pe jos în parc.', 'Le strângi și le arunci la coș.'],
  ['Florile s-au ofilit.', 'Le uzi și le pui la lumină.'], ['Iarna, păsările nu au hrană.', 'Faci o căsuță cu semințe.'],
  ['E prea mult zgomot în clasă.', 'Vorbești încet și pe rând.'], ['Un coleg nou stă singur.', 'Îl inviți în joaca voastră.'],
  ['Multe sticle goale.', 'Le duci la containerul de reciclare.'], ['Lumina arde în camera goală.', 'O stingi.'],
];
/** A place and a rule that fits it (the example on the answers page). */
const RULE_PLACES: [string, string][] = [
  ['parc', 'În parc aruncăm gunoiul la coș.'], ['clasă', 'În clasă vorbim pe rând.'], ['autobuz', 'În autobuz cedăm locul persoanelor în vârstă.'],
  ['pădure', 'În pădure nu aprindem focul.'], ['curtea școlii', 'În curtea școlii nu rupem florile.'],
];
const DRAW_CARE = ['o plantă', 'un animal', 'clasa ta', 'parcul', 'apă', 'păsări iarna'];
const FACES_OK = [{ pic: '🙂', name: 'corect' }, { pic: '🙁', name: 'greșit' }];

export function grijaSheet(n: number, r: Rand): P6Body {
  if (n === 1) {
    const rows: FaceRow[] = mixed(r, CARE_CP, 6, (c) => c[2]).map(([pic, text, ok]) => ({ pic, text, answer: ok ? 0 : 1 }));
    const what = pick(r, DRAW_CARE);
    return {
      instruction: 'Avem grijă de casă, de clasă și de natură.',
      help: 'Fața veselă: așa e bine. Fața tristă: așa nu e bine.',
      note: 'Pentru adult: citiți fiecare rând și vorbiți împreună: de ce e bine? ce s-ar întâmpla dacă toți ar face așa?',
      tasks: [
        { t: 'faces', heading: 'Este bine? Încercuiește fața potrivită.', rows, faces: FACES_OK },
        sti({ t: 'draw', heading: `Desenează cum ai grijă de ${what}.`, example: `un desen în care copilul are grijă de ${what}`, h: 70 }),
      ],
    };
  }
  const rows: Row[] = mixed(r, CARE_II, 6, (c) => c[2]).map(([pic, text, ok]) => ({ pic, text, options: ['corect', 'greșit'], answer: ok ? 0 : 1 }));
  const fixes = shuffle(FIXES, r).slice(0, 4);
  const right = shuffle(range(0, 3), r);
  const [place, example] = pick(r, RULE_PLACES);
  return {
    instruction: 'Ne purtăm frumos cu natura și cu oamenii din jur.',
    help: 'Ce faci tu contează: apa, lumina, plantele, animalele și oamenii au nevoie de grija ta.',
    note: 'Pentru adult: la ultimul exercițiu, orice regulă scrisă corect și potrivită locului este bună.',
    tasks: [
      sti({ t: 'rows', heading: 'Corect sau greșit? Încercuiește.', rows, truth: true }),
      sti({ t: 'match', heading: 'Ce poți face? Unește problema cu soluția.', left: fixes.map(([p]) => ({ art: '', name: p })), right: right.map((k) => fixes[k][1]), answer: fixes.map((_, i) => right.indexOf(i)) }),
      sti({ t: 'write', heading: `Scrie o regulă pentru ${place}.`, lines: 2, example }),
    ],
  };
}

// ───────────────────────── p6anim — the parts of the body of animals (clasa pregătitoare) ─────────────────────────

/** An animal, its name with the article, a part it has and two it does not. */
const PARTS: [string, string, string, string[]][] = [
  ['🐘', 'Elefantul', 'trompă', ['aripi', 'cioc']], ['🐟', 'Peștele', 'înotătoare', ['picioare', 'urechi lungi']],
  ['🐦', 'Pasărea', 'cioc', ['trompă', 'solzi']], ['🐄', 'Vaca', 'coarne', ['aripi', 'cioc']], ['🐌', 'Melcul', 'cochilie', ['aripi', 'coarne mari']],
  ['🦋', 'Fluturele', 'aripi', ['cioc', 'coadă lungă']], ['🐢', 'Țestoasa', 'carapace', ['aripi', 'trompă']], ['🦒', 'Girafa', 'gâtul lung', ['aripi', 'cioc']],
  ['🐇', 'Iepurele', 'urechi lungi', ['cioc', 'înotătoare']], ['🦔', 'Ariciul', 'țepi', ['aripi', 'înotătoare']], ['🦀', 'Crabul', 'clești', ['aripi', 'trompă']],
  ['🐿️', 'Veverița', 'coadă stufoasă', ['cioc', 'solzi']], ['🦆', 'Rața', 'cioc', ['coarne', 'trompă']], ['🐱', 'Pisica', 'mustăți', ['cioc', 'aripi']],
];
/** Animals and how many legs they have. */
const LEGS: [string, string, number][] = [
  ['🐶', 'câinele', 4], ['🐔', 'găina', 2], ['🦆', 'rața', 2], ['🐄', 'vaca', 4], ['🐱', 'pisica', 4], ['🐴', 'calul', 4],
  ['🐷', 'porcul', 4], ['🐑', 'oaia', 4], ['🐧', 'pinguinul', 2], ['🦢', 'lebăda', 2], ['🦉', 'bufnița', 2], ['🐐', 'capra', 4], ['🦋', 'fluturele', 6], ['🐜', 'furnica', 6],
];

export function animSheet(r: Rand): P6Body {
  const parts = shuffle(PARTS, r).slice(0, 5);
  const used = new Set(parts.map((p) => p[0]));
  const legs = mixed(r, LEGS.filter((l) => !used.has(l[0])), 6, (l) => l[2] === 2, 2);
  const cells = legs.map(([art, name, n]) => ({ pic: { art, name }, n }));
  return {
    instruction: 'Corpul animalelor: cap, trunchi, membre și alte părți.',
    help: 'Păsările au cioc și aripi; peștii au înotătoare; unele animale au coarne, coadă sau țepi.',
    note: 'Pentru adult: citiți propozițiile; la numărare, copilul poate arăta cu degetul fiecare picior din imagine sau din ce știe.',
    tasks: [
      sti({ t: 'rows', heading: 'Ce are fiecare animal? Încercuiește.', rows: parts.map(([pic, name, yes, no]) => row(r, pic, `${name} are…`, yes, no)) }),
      sti({ t: 'count', heading: 'Câte picioare are? Scrie numărul.', cells, unit: 'picioare' }),
    ],
  };
}

// ───────────────────────── p6vii — what living things have in common (clasa a II-a) ─────────────────────────

const ALIVE: [string, string, boolean][] = [
  ['🌳', 'copacul', true], ['🐶', 'câinele', true], ['🐟', 'peștele', true], ['🌻', 'floarea-soarelui', true], ['🐝', 'albina', true],
  ['🍄', 'ciuperca', true], ['🐌', 'melcul', true], ['👧', 'fetița', true], ['🌵', 'cactusul', true], ['🐦', 'pasărea', true],
  ['🪨', 'piatra', false], ['🧸', 'ursulețul de pluș', false], ['🚗', 'mașina', false], ['☁️', 'norul', false], ['💧', 'picătura de apă', false],
  ['⛰️', 'muntele', false], ['🤖', 'robotul', false], ['📱', 'telefonul', false], ['🎈', 'balonul', false], ['🔥', 'focul', false],
];
const FACTS: [string, boolean][] = [
  ['Toate viețuitoarele cresc.', true], ['Plantele au nevoie de apă și de lumină.', true], ['Animalele au nevoie de hrană.', true],
  ['Din semințe pot crește plante noi.', true], ['Animalele și plantele au nevoie de aer.', true], ['Pisicile au pui.', true],
  ['Pietrele cresc în fiecare an.', false], ['Plantele nu au nevoie de apă.', false], ['Peștii pot trăi fără apă.', false],
  ['Ursulețul de pluș are nevoie de hrană.', false], ['Puii de pisică ies din ouă.', false], ['O jucărie crește dacă o uzi.', false],
];
const IFS: [string, string, string[]][] = [
  ['Ce se întâmplă dacă nu uzi o plantă multă vreme?', 'se usucă', ['crește mai repede', 'înflorește']],
  ['Ce se întâmplă dacă ții o plantă mult timp în întuneric?', 'se îngălbenește', ['face fructe', 'crește mai verde']],
  ['Ce se întâmplă cu un pește scos din apă?', 'nu poate respira', ['zboară', 'crește']],
  ['Ce se întâmplă dacă pui o sămânță în pământ ud, la căldură?', 'încolțește', ['se topește', 'se face piatră']],
  ['Ce se întâmplă cu un pui de câine hrănit și îngrijit?', 'crește', ['rămâne la fel', 'se micșorează']],
  ['Ce se întâmplă dacă iarna păsările nu găsesc hrană?', 'le este greu să trăiască', ['cresc mai mari', 'cântă mai tare']],
];

export function viiSheet(r: Rand): P6Body {
  const cells: GridCell[] = mixed(r, ALIVE, 8, (a) => a[2], 3).map(([art, name, alive]) => ({ pic: { art, name }, answer: alive ? 0 : 1 }));
  const facts = mixed(r, FACTS, 5, (f) => f[1]).map(([text, ok]) => ({ text, options: ['adevărat', 'fals'], answer: ok ? 0 : 1 }));
  const ifs = shuffle(IFS, r).slice(0, 3).map(([text, yes, no]) => row(r, undefined, text, yes, no));
  return {
    instruction: 'Viețuitoarele: ce au toate în comun.',
    help: 'Viețuitoarele se nasc, se hrănesc, respiră, cresc și se înmulțesc. Au nevoie de aer, apă și hrană.',
    note: 'Pentru adult: focul se mișcă și „crește”, dar nu este viu: nu se hrănește, nu respiră și nu se înmulțește ca viețuitoarele.',
    tasks: [
      sti({ t: 'grid', heading: 'Viu sau neviu? Încercuiește.', choices: ['viu', 'neviu'], cells, cols: 4, size: 15 }),
      sti({ t: 'rows', heading: 'Adevărat sau fals? Încercuiește.', rows: facts, truth: true }),
      sti({ t: 'rows', heading: 'Ce se întâmplă dacă…? Încercuiește.', rows: ifs }),
    ],
  };
}

// ───────────────────────── p6pam — the Earth: land, water and air; day and night (clasa a II-a) ─────────────────────────

const EARTH: [string, string, number][] = [
  ['⛰️', 'muntele', 0], ['🏜️', 'deșertul', 0], ['🌋', 'vulcanul', 0], ['🏝️', 'insula', 0],
  ['🌊', 'oceanul', 1], ['🏞️', 'lacul', 1], ['💧', 'apa râului', 1], ['🧊', 'ghețarul', 1],
  ['🌬️', 'vântul', 2], ['☁️', 'norii', 2], ['🪁', 'zmeul în aer', 2],
];
const EARTH_FACTS: [string, boolean][] = [
  ['Pământul este acoperit mai mult de apă decât de uscat.', true], ['Aerul înconjoară tot Pământul.', true],
  ['Pământul se rotește și așa se fac ziua și noaptea.', true], ['Când la noi este zi, pe cealaltă parte a Pământului este noapte.', true],
  ['O zi și o noapte durează împreună 24 de ore.', true], ['Soarele se stinge în fiecare noapte.', false],
  ['Pe Pământ există doar uscat.', false], ['Ziua și noaptea durează câte o săptămână.', false], ['Luna luminează cu lumina ei proprie.', false],
];
const DAY_ROUND: [string, string][] = [
  ['🌅', 'Răsare Soarele: începe ziua.'], ['☀️', 'La amiază, Soarele este sus pe cer.'], ['🌇', 'Apune Soarele: vine seara.'], ['🌙', 'Este noapte: pe cer se văd Luna și stelele.'],
];

export function pamSheet(r: Rand): P6Body {
  const cells: GridCell[] = mixed(r, EARTH, 6, (e) => e[2], 2).map(([art, name, k]) => ({ pic: { art, name }, answer: k }));
  const facts = mixed(r, EARTH_FACTS, 4, (f) => f[1]).map(([text, ok]) => ({ text, options: ['adevărat', 'fals'], answer: ok ? 0 : 1 }));
  const order = shuffledSteps(r, DAY_ROUND.map(([pic, text]) => ({ pic, text })));
  return {
    instruction: 'Pământul: uscat, apă și aer. Ziua și noaptea.',
    help: 'Uscatul: munți, dealuri, câmpii. Apele: oceane, mări, râuri, lacuri. Aerul (atmosfera) înconjoară Pământul.',
    note: 'Pentru adult: cu o lanternă și o minge puteți arăta cum partea luminată a Pământului are zi, iar cealaltă noapte.',
    tasks: [
      sti({ t: 'grid', heading: 'Ține de uscat, de apă sau de aer? Încercuiește.', choices: ['uscat', 'apă', 'aer'], cells, cols: 3, size: 15 }),
      sti({ t: 'rows', heading: 'Adevărat sau fals? Încercuiește.', rows: facts, truth: true }),
      sti({ t: 'order', heading: 'Scrie 1, 2, 3, 4 în ordinea în care se petrec, începând cu dimineața.', ...order }),
    ],
  };
}
