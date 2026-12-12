import { shuffle } from './page-kit';
import { int, pick, range, sti, type Rand } from './mate5-data';
import { PHONO_WORDS, type PhonoWord } from './phonology';
import { namedAlone } from '@/lib/hints/picture-words';
import type { CardCell, FaceRow, P6Body, SentenceRow } from './p6-data';

/**
 * Comunicare în limba română, clasa pregătitoare, in the sixth lot (p6-sets.ts lists the items, p6-pages.ts draws them):
 * the last sound of a word, the words of a sentence, words of similar meaning and messages told by drawings and signs.
 *
 * - The pictured words are those of „Sunete și silabe” (phonology.ts), checked one by one, and only those a child names
 *   from the picture alone (hints/picture-words.ts). Their last letter is their last sound, except a word ending in „ci”
 *   (arici), which is left out.
 * - The sentences are our own, two to five words, none with a hyphen (s-a, într-un) or a number written in figures, so the
 *   words are plain to count; the count is the number of words separated by spaces.
 * - The pairs of words of similar meaning are the usual ones of the first school years, each with a picture of what both
 *   words name; no terminology on the sheet (the programme: „Cuvinte cu sens asemănător”).
 */

// ───────────────────────── p6fin — the last sound ─────────────────────────

/** The words whose last letter is their last sound, named from the picture alone. */
// the shoe can be „gheată”, the crescent „semilună”: same first sound or none, but another last sound
const LAST_SOUND_AMBIGUOUS = new Set(['pantof', 'lună']);
export const FINAL_WORDS: PhonoWord[] = PHONO_WORDS.filter((w) => namedAlone(w.word) && !/i$/.test(w.word) && !LAST_SOUND_AMBIGUOUS.has(w.word));
export const lastOf = (w: PhonoWord) => w.word.slice(-1).toLocaleUpperCase('ro');
const LETTERS = ['A', 'Ă', 'B', 'C', 'D', 'E', 'F', 'G', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'Ș', 'T', 'U', 'V'];

/** The letter of the last sound and two others (the first sound of the word when it differs, so it is a real choice). */
function lastChoices(r: Rand, w: PhonoWord): string[] {
  const right = lastOf(w);
  const others = new Set<string>();
  if (w.initial !== right) others.add(w.initial);
  for (const l of shuffle(LETTERS, r)) {
    if (others.size >= 2) break;
    if (l !== right) others.add(l);
  }
  return shuffle([right, ...Array.from(others).slice(0, 2)], r);
}

export function finSheet(n: number, r: Rand): P6Body {
  const words = shuffle(FINAL_WORDS, r);
  if (n === 1) {
    const first = words.slice(0, 9);
    const choices = first.map((w) => lastChoices(r, w));
    const cells: CardCell[] = first.map((w) => ({ pic: w.picture, name: w.word, answer: lastOf(w) }));
    // the sound to listen for: a last sound with two to four of the remaining words
    const rest = words.slice(9);
    const counts = new Map<string, PhonoWord[]>();
    for (const w of rest) counts.set(lastOf(w), [...(counts.get(lastOf(w)) ?? []), w]);
    const target = pick(r, Array.from(counts.keys()).filter((k) => counts.get(k)!.length >= 2));
    const yes = shuffle(counts.get(target)!, r).slice(0, int(r, 2, 3));
    const no = shuffle(rest.filter((w) => lastOf(w) !== target), r).slice(0, 6 - yes.length);
    const dots: CardCell[] = shuffle([...yes, ...no], r).map((w) => ({ pic: w.picture, name: w.word, answer: lastOf(w) === target ? 'da' : 'nu' }));
    return {
      instruction: 'Spune cuvântul încet și ascultă ultimul sunet.',
      help: 'Ultimul sunet este cel de la sfârșitul cuvântului: ca-să – ă, cal – l.',
      note: 'Pentru adult: rostiți cuvântul rar, apăsând puțin pe sfârșit; copilul repetă și încercuiește litera.',
      tasks: [
        { t: 'cards', heading: 'Cu ce sunet se termină? Încercuiește litera.', cells, cols: 3, mode: 'pills', choices },
        { t: 'cards', heading: `Colorează cercul imaginilor care se termină cu sunetul ${target}.`, cells: dots, cols: 6, mode: 'dot' },
      ],
    };
  }
  const cells: CardCell[] = words.slice(0, 12).map((w) => ({ pic: w.picture, name: w.word, answer: `${w.initial} … ${lastOf(w)}` }));
  return {
    instruction: 'Primul și ultimul sunet: scrie litera de tipar în căsuță.',
    help: 'Spune cuvântul rar. Ce auzi la început? Ce auzi la sfârșit?',
    note: 'Pentru adult: copilul poate scrie litera mare sau mică de tipar; ajutați-l cu modelul literei dacă nu o știe încă.',
    tasks: [{ t: 'cards', heading: 'Scrie primul sunet și ultimul sunet.', cells, cols: 3, mode: 'boxes', labels: ['primul', 'ultimul'] }],
  };
}

// ───────────────────────── p6prop — the sentence and its words ─────────────────────────

const SENTENCES: [string, string][] = [
  ['🐱', 'Pisica doarme.'], ['🐶', 'Câinele latră tare.'], ['🍎', 'Ana mănâncă un măr.'], ['⚽', 'Mingea este rotundă.'],
  ['🌧️', 'Afară plouă.'], ['🐟', 'Peștele înoată în lac.'], ['🌻', 'Floarea este galbenă.'], ['📖', 'Mama citește o poveste.'],
  ['🚂', 'Trenul pleacă din gară.'], ['🐝', 'Albina zboară.'], ['🎈', 'Balonul roșu zboară sus.'], ['🐄', 'Vaca dă lapte.'],
  ['❄️', 'Ninge mult.'], ['🦆', 'Rața are pui.'], ['🍦', 'Înghețata este rece.'], ['🐌', 'Melcul merge încet.'],
  ['🎂', 'Tortul are cinci lumânări.'], ['🌙', 'Luna luminează noaptea.'], ['🐻', 'Ursul iubește mierea.'], ['🚲', 'Dan merge cu bicicleta.'],
  ['🌳', 'Copacul are frunze verzi.'], ['🐸', 'Broasca sare în apă.'], ['🦋', 'Fluturele stă pe o floare.'], ['🍌', 'Maimuța mănâncă o banană.'],
  ['🥕', 'Iepurașul ronțăie un morcov.'], ['🏠', 'Bunicul are o casă mică.'], ['🍓', 'Îmi plac căpșunile.'], ['🚗', 'Mașina este nouă.'],
  ['🐦', 'Pasărea cântă în copac.'], ['☀️', 'Soarele strălucește.'], ['🧸', 'Ursulețul stă pe pat.'], ['🐢', 'Țestoasa merge încet.'],
];
export const wordCount = (s: string) => s.split(' ').filter(Boolean).length;
/** The sentences, for the combined sheet (mix-pages.ts). */
export const P6_SENTENCES: readonly (readonly [string, string])[] = SENTENCES;
/** Pictures of something happening, for a sentence of the child's own. */
const SCENES = ['🏖️', '🎄', '🛝', '🏫', '⛄', '🎂', '🚌', '🌧️', '🎈', '🐕', '🚜', '🍎'];

/** Sentences of different lengths (two to five words), no picture twice. */
function sentences(r: Rand, k: number, avoid: Set<string> = new Set()): [string, string][] {
  for (let t = 0; t < 400; t++) {
    const s = shuffle(SENTENCES.filter(([pic]) => !avoid.has(pic)), r).slice(0, k);
    if (new Set(s.map(([, x]) => wordCount(x))).size >= Math.min(3, k)) return s;
  }
  return shuffle(SENTENCES, r).slice(0, k);
}

export function propSheet(n: number, r: Rand): P6Body {
  if (n === 1) {
    const rows: SentenceRow[] = sentences(r, 7).map(([pic, sentence]) => ({ pic, sentence, show: true, words: wordCount(sentence) }));
    return {
      instruction: 'Propoziția este alcătuită din cuvinte.',
      help: 'Citește (sau ascultă) propoziția. Pentru fiecare cuvânt colorează o căsuță, apoi scrie câte cuvinte are.',
      note: 'Pentru adult: citiți propoziția rar, bătând din palme la fiecare cuvânt; copilul colorează câte o căsuță pentru fiecare.',
      tasks: [{ t: 'sentences', heading: 'Câte cuvinte are propoziția?', rows }],
    };
  }
  const heard = sentences(r, 4);
  const rows: SentenceRow[] = heard.map(([pic, sentence]) => ({ pic, sentence, show: false, words: wordCount(sentence) }));
  const used = new Set(heard.map(([pic]) => pic));
  const scenes = shuffle(SCENES.filter((s) => !used.has(s)), r).slice(0, 2);
  return {
    instruction: 'Ascultă propoziția. Desenează câte o linie pentru fiecare cuvânt.',
    help: 'Propoziția „Pisica doarme.” are două cuvinte: ____  ____ .',
    note: 'Pentru adult: citiți propoziția scrisă mic sub imagine, rar și clar; la ultimul exercițiu copilul spune o propoziție a lui.',
    tasks: [
      { t: 'sentences', heading: 'Ascultă propoziția. Desenează o linie pentru fiecare cuvânt.', rows },
      { t: 'sentences', heading: 'Spune o propoziție despre imagine. Desenează o linie pentru fiecare cuvânt.', rows: scenes.map((pic) => ({ pic, sentence: '', show: false, words: 0 })), free: true },
    ],
  };
}

// ───────────────────────── p6sin — words of similar meaning ─────────────────────────

const SIMILAR: [string, string, string][] = [
  ['🌳', 'POM', 'COPAC'], ['🧑‍⚕️', 'DOCTOR', 'MEDIC'], ['❄️', 'ZĂPADĂ', 'NEA'], ['😄', 'VESEL', 'BUCUROS'], ['🏃', 'FUGE', 'ALEARGĂ'],
  ['🐝', 'HARNIC', 'MUNCITOR'], ['🛣️', 'DRUM', 'CALE'], ['🤝', 'PRIETEN', 'AMIC'], ['🎒', 'ELEV', 'ȘCOLAR'], ['🎁', 'DAR', 'CADOU'],
  ['🚗', 'MAȘINĂ', 'AUTOMOBIL'], ['🏠', 'CASĂ', 'LOCUINȚĂ'], ['😠', 'FURIOS', 'MÂNIOS'], ['🤫', 'LINIȘTE', 'TĂCERE'], ['🐇', 'REPEDE', 'IUTE'],
];

export function sinSheet(r: Rand): P6Body {
  const pairs = shuffle(SIMILAR, r);
  const first = pairs.slice(0, 5);
  const others = pairs.slice(5);
  const rows = first.map(([pic, a, b], i) => {
    const wrong = [others[(2 * i) % others.length][2], others[(2 * i + 1) % others.length][1]];
    const options = shuffle([b, ...wrong], r);
    return { pic, text: a, options, answer: options.indexOf(b) };
  });
  const four = others.slice(0, 4);
  const right = shuffle(range(0, 3), r);
  return {
    instruction: 'Cuvinte care spun aproape același lucru.',
    help: 'POM și COPAC denumesc același lucru. Caută perechea fiecărui cuvânt.',
    note: 'Pentru adult: citiți cuvintele copilului; întrebați „cum mai putem spune?” și folosiți perechea într-o propoziție.',
    tasks: [
      sti({ t: 'rows', heading: 'Încercuiește cuvântul care spune același lucru.', rows }),
      sti({ t: 'match', heading: 'Unește cuvintele care spun același lucru.', left: four.map(([art, a]) => ({ art, name: a })), right: right.map((k) => four[k][2]), answer: four.map((_, i) => right.indexOf(i)) }),
    ],
  };
}

// ───────────────────────── p6semn — telling by drawings and signs ─────────────────────────

const FEEL_FACES = [{ pic: '😄', name: 'bucuros' }, { pic: '😢', name: 'trist' }, { pic: '😨', name: 'speriat' }, { pic: '😠', name: 'furios' }];
const SITUATIONS: [string, string][] = [
  ['🎁', 'Primești un cadou.'], ['🧸', 'Nu găsești jucăria preferată.'], ['🌩️', 'Auzi un tunet puternic.'], ['🖌️', 'Cineva îți strică desenul.'],
  ['⚽', 'Te joci cu prietenii.'], ['👵', 'Vine bunica în vizită.'], ['🐕', 'Un câine mare latră la tine.'], ['🏆', 'Câștigi un joc.'],
  ['🎂', 'Este ziua ta.'], ['🌧️', 'Plouă și nu poți ieși afară.'],
];
const SIGN_MESSAGES = ['Liniște!', 'Atenție, pericol!', 'Aici aruncăm gunoiul.', 'Nu călca pe iarbă!', 'Spală-te pe mâini!', 'Aici este camera mea.', 'Nu hrăniți animalele!', 'Udă florile!'];
const DRAW_ABOUT = ['ce ți-a plăcut cel mai mult azi', 'jocul tău preferat', 'familia ta', 'ce vrei să faci în vacanță', 'prietenul tău', 'locul tău preferat'];

export function semnSheet(r: Rand): P6Body {
  const rows: FaceRow[] = shuffle(SITUATIONS, r).slice(0, 4).map(([pic, text]) => ({ pic, text, answer: null }));
  const msg = pick(r, SIGN_MESSAGES);
  const about = pick(r, DRAW_ABOUT);
  return {
    instruction: 'Putem spune ce simțim și ce gândim și prin desene și semne.',
    help: 'Un semn bun se înțelege fără cuvinte: o imagine simplă, o culoare, o săgeată.',
    note: 'Pentru adult: nu există răspunsuri greșite la fețe; rugați copilul să spună de ce a ales fața și ce arată semnul lui.',
    tasks: [
      { t: 'faces', heading: 'Cum te simți? Încercuiește fața.', rows, faces: FEEL_FACES },
      sti({ t: 'draw', heading: `Desenează un semn care să spună: „${msg}”`, example: `un semn desenat pentru „${msg}”`, h: 52 }),
      sti({ t: 'draw', heading: `Desenează ${about}. Arată desenul colegilor și povestește.`, example: `un desen despre ${about}`, h: 62 }),
    ],
  };
}

// ───────────────────────── p6par — feelings and opinions in words (clasa a II-a) ─────────────────────────

const FEEL_WORDS = [{ pic: '😄', name: 'bucuros' }, { pic: '😢', name: 'trist' }, { pic: '😨', name: 'speriat' }, { pic: '😠', name: 'supărat' }];
const SITUATIONS_II: [string, string][] = [
  ['🏆', 'Echipa ta câștigă un concurs.'], ['🧸', 'Pierzi o jucărie dragă.'], ['🌩️', 'Afară tună și fulgeră.'], ['🎂', 'Prietenii vin la ziua ta.'],
  ['🏫', 'Ai un coleg nou în bancă.'], ['🖌️', 'Cineva râde de desenul tău.'], ['🐕', 'Un câine necunoscut aleargă spre tine.'], ['🎁', 'Faci o surpriză mamei.'],
  ['🌧️', 'Excursia se amână din cauza ploii.'], ['📚', 'Termini de citit o carte lungă.'],
];
const OPINION_TOPICS = ['excursiile cu clasa', 'animalele de companie', 'cărțile cu povești', 'sportul', 'vacanța de vară', 'temele pentru acasă', 'jocurile în aer liber', 'serbările școlare'];

export function parSheet(r: Rand): P6Body {
  const rows: FaceRow[] = shuffle(SITUATIONS_II, r).slice(0, 4).map(([pic, text]) => ({ pic, text, answer: null }));
  const topic = pick(r, OPINION_TOPICS);
  return {
    instruction: 'Spunem în cuvinte ce simțim și ce credem.',
    help: 'Folosește cuvinte ca: mă bucur, mă întristez, mi-e teamă, mă supăr; eu cred că…, pentru că…',
    note: 'Pentru adult: nu există răspunsuri greșite; urmăriți propozițiile întregi, cu literă mare și punct, și explicația cu „pentru că”.',
    tasks: [
      { t: 'faces', heading: 'Cum te-ai simți? Încercuiește fața.', rows, faces: FEEL_WORDS },
      sti({ t: 'write', heading: 'Alege o situație de mai sus. Scrie ce ai simți și de ce.', lines: 2, example: 'M-aș bucura mult, pentru că îmi plac surprizele.' }),
      sti({ t: 'write', heading: `Ce părere ai despre ${topic}? Scrie: „Eu cred că…, pentru că…”`, lines: 3, example: 'o părere a copilului, cu o explicație după „pentru că”' }),
    ],
  };
}
