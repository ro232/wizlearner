import type { Block, Fill, Choice, MC } from './blocks34';
import type { Story } from './clr';
import { STORIES } from './clr';
import { MORE_STORIES } from './clr-pool';
import { PHONO_WORDS } from './phonology';
import { CATS, DOGS, RIVERS, TOWNS } from './orto-data';
import { derangement, rng, seedOf, shuffle } from './page-kit';
import { currentVariant, vkey } from './variant';
import { cls2KindOf, cls2N, type Cls2Kind } from './cls2-sets';
import { DIALOGUES, INFOS, LITERARY, NARRATIVES, NONLITERARY, POEMS, RHYME_PAIRS, lineMarks, plainLine, type Narr } from './cls2-texts';
import {
  ACTIONS, ACTION_WORDS, AGREEMENT, BOOKS, CAPITALS, COMPARISONS, DESC_ANIMALS, DESC_OBJECTS, DESC_PEOPLE, DESC_SEASONS, DIALOGUE_FRAMES,
  DICTIONARY, LINKS, MESSAGES2, NAMING, NOT_ACTIONS, ORDER_WORDS, PLURALS, PLURAL_SENTENCES, POLITE, QUESTION_THEMES, SAME_FIRST, SE_VERBS,
  SENTENCE_KINDS, SHORT_TEXTS, SORT_SENTENCES, STORY_STARTS, TO_QUESTIONS, TRAITS, TRAIT_WORDS, roCompare, type DescTheme,
} from './cls2-words';

/**
 * The draw of every clasa a II-a sheet of the fifth lot (cls2-sets.ts names the items, cls2-pages.ts lays the pages out and
 * draws the special blocks). A sheet is a list of pages, each a list of blocks (blocks34.ts) or of the drawn blocks of
 * cls2-pages.ts (`Cls2Block`), in the order the pupil works. The pupil writes on tip II rows, as in the clasa a II-a notebook.
 *
 * Variants: the text, theme, model or story of a sheet comes from its pool in an order of its own (seeded by the item),
 * variant v taking the v-th; everything else (which questions, the order of options) is drawn with the seed of the item and
 * the variant (vkey), so the page and its answers page always agree, and variant 1 is always the same sheet.
 */

type Rand = () => number;

/** Blocks drawn by cls2-pages.ts (they measure and draw themselves there). */
export type Cls2Block =
  | Block
  /** A text to read: paragraphs (alineate), a number in the margin at the first paragraph of each fragment when `frags`. */
  | { t: 'read'; title: string; paragraphs: string[]; frags?: number[]; size?: number }
  /** A poem: the title, the stanzas, centred. */
  | { t: 'poem'; title: string; stanzas: string[][] }
  /** Words in chips (a word bank, or the marks to use). */
  | { t: 'chips'; heading: string; words: string[]; task?: boolean }
  /** Prompts each followed by its own writing rows (a), b) …). */
  | { t: 'rows'; heading: string; items: { text: string; rows: number }[]; answers: string[] }
  /** The pupil's message: a label and its rows for each part, in a card; `kind` the shape of the card. */
  | { t: 'form'; heading: string; fields: { label: string; rows: number }[]; kind: 'note' | 'postcard' | 'poster'; example: string[] }
  /** A model message in a card, its parts one under the other. */
  | { t: 'model'; heading: string; kind: string; parts: string[] }
  /** Four story pictures in a grid: `order[i]` the panel shown at place i; boxes for a number when `boxes`. */
  | { t: 'panels'; heading: string; story: Story; order: number[]; boxes: boolean }
  /** A page of the little dictionary. */
  | { t: 'dict'; heading: string; entries: [string, string][] }
  /** The table of contents of a book. */
  | { t: 'toc'; heading: string; book: string; lines: [string, number][] }
  /** A dialogue with lines to write: the speaker, the line (null: rows to write on). */
  | { t: 'dframe'; heading: string; place: string; lines: [string, string | null][]; answers: string[] };

export interface Cls2Page { title: string; instruction: string; help?: string; note?: string; blocks: Cls2Block[]; teacher?: boolean }
export interface Cls2Sheet { item: string; pages: Cls2Page[] }

const R = 'II' as const;
const pick = <T>(xs: readonly T[], k: number, r: Rand): T[] => shuffle(xs, r).slice(0, k);
const q = (heading: string, answer: string, rows = 1): Block => ({ t: 'question', heading, rows, ruling: R, answer });
const lower = (s: string) => s.toLocaleLowerCase('ro');
const capFirst = (s: string) => s.charAt(0).toLocaleUpperCase('ro') + s.slice(1);

/** The index in a pool of `n` of variant v: the pool in an order of its own for the item. */
function poolIndex(item: string, n: number, variant: number): number {
  const order = shuffle(Array.from({ length: n }, (_, i) => i), rng(seedOf(`cls2|${item}|pool`)));
  return order[(variant - 1) % n];
}

/** A choice of two or three options, shuffled: the right one first in `opts`. */
function choiceOf(text: string, opts: string[], r: Rand): Choice {
  const shown = shuffle(opts, r);
  return { text, options: shown, answer: shown.indexOf(opts[0]) };
}
function mcOf(question: string, opts: string[], r: Rand): MC {
  const shown = shuffle(opts, r);
  return { q: question, options: shown, answer: shown.indexOf(opts[0]) };
}

// ───────────────────────── c2txt — Fișa textului ─────────────────────────

const READ = 'Citește textul cu atenție, apoi rezolvă cerințele.';
const LOOK_BACK = 'Poți să te uiți din nou în text.';
const readOf = (t: Narr, frags = false): Cls2Block => ({ t: 'read', title: t.title, paragraphs: t.paragraphs, ...(frags ? { frags: t.frags } : {}) });

function txtNarrative(n: number, t: Narr, r: Rand): Cls2Page[] {
  const second = `„${t.title}” – întrebări`;
  if (n === 1) {
    return [
      { title: t.title, instruction: READ, help: 'Citește o dată în gând și o dată cu voce tare.', blocks: [readOf(t), { t: 'tf', heading: 'Adevărat (A) sau fals (F)? Încercuiește.', items: shuffle(t.tf, r).map(([text, answer]) => ({ text, answer })) }] },
      {
        title: second, instruction: 'Răspunde în propoziții, pe rânduri.', help: LOOK_BACK,
        note: 'Pentru adult: răspunsul începe cu literă mare și se termină cu punct; cuvintele pot fi ale copilului.',
        blocks: [
          q('Cine sunt personajele întâmplării?', t.who), q('Unde se petrece întâmplarea?', t.where), q('Când se petrece întâmplarea?', t.when),
          q('Ce s-a întâmplat? Spune pe scurt.', t.what), q(t.why.q, t.why.a), q(t.opinion, 'răspuns liber', 2),
        ],
      },
    ];
  }
  if (n === 2) {
    const shown = derangement(4, r);
    const ideas = t.ideas.map((idea, k) => mcOf(`Fragmentul ${k + 1}:`, [idea, ...t.ideas.filter((_, j) => j !== k)], r));
    return [
      {
        title: t.title, instruction: READ, help: 'Numerele din stânga arată începutul fiecărui fragment.',
        blocks: [
          readOf(t, true),
          { t: 'fill', heading: 'Câte alineate are textul? Scrie numărul în căsuță.', items: [{ text: 'Textul are {} alineate.', answers: [String(t.paragraphs.length)] }], box: 12 },
          { t: 'mc', heading: 'Ce alt titlu i se potrivește textului? Încercuiește.', items: [mcOf('Alt titlu potrivit:', t.titles, r)] },
        ],
      },
      {
        title: second, instruction: 'Ordinea întâmplărilor și ideile textului.', help: LOOK_BACK,
        note: 'Pentru adult: ideea principală spune pe scurt ce se întâmplă în fragment.',
        blocks: [
          { t: 'order', heading: 'Scrie 1, 2, 3, 4 în ordinea în care s-au petrecut întâmplările.', items: shown.map((k) => t.events[k]), answer: shown.map((k) => k + 1) },
          { t: 'mc', heading: 'Care este ideea principală a fiecărui fragment? Încercuiește.', items: ideas },
          q('Ce titlu i-ai da tu textului? Scrie-l.', `răspuns liber (de exemplu: ${t.titles[0]})`),
        ],
      },
    ];
  }
  if (n === 3) {
    const names = Array.from(new Set([...t.chars.map((c) => c.name), ...t.lines.map((l) => l.who)]));
    const who = t.lines.map((l) => choiceOf(`„${l.line}” {}`, [capFirst(l.who), capFirst(names.find((x) => x !== l.who)!)], r));
    const c = t.chars[Math.floor(r() * t.chars.length)];
    return [
      { title: t.title, instruction: READ, help: 'Replicile personajelor încep cu linia de dialog (—).', blocks: [readOf(t), { t: 'choice', heading: 'Cine spune? Încercuiește personajul.', items: who }] },
      {
        title: second, instruction: 'Personajele textului.', help: LOOK_BACK,
        note: 'Pentru adult: o însușire se dovedește cu o faptă a personajului din text.',
        blocks: [
          { t: 'choice', heading: 'Cum sunt personajele? Încercuiește însușirea potrivită.', items: t.chars.map((ch) => choiceOf(`${capFirst(ch.name)} este {}`, [ch.trait, ch.not], r)) },
          q(`Ce faptă arată că ${c.name} este ${c.trait}?`, capFirst(c.proof) + '.'),
          q(t.find.q, t.find.a, 2),
          q('Care personaj ți-a plăcut mai mult? De ce?', 'răspuns liber', 2),
        ],
      },
    ];
  }
  // n === 4: the words of the text and its sentences
  const meaning = mcOf(`Ce înseamnă cuvântul „${t.meaning.word}”?`, t.meaning.options, r);
  const k = ['o propoziție care spune ceva (se termină cu punct)', 'o propoziție care întreabă (se termină cu semnul întrebării)', 'o propoziție care exprimă o emoție sau o rugăminte (se termină cu semnul exclamării)'];
  const [w1, w2] = [t.syn[0][0], t.ant[0][0]];
  return [
    {
      title: t.title, instruction: READ, help: 'Caută cuvintele în text și citește propoziția în care se află.',
      blocks: [
        readOf(t),
        { t: 'mc', heading: 'Încercuiește litera răspunsului corect.', items: [meaning] },
        { t: 'fill', heading: 'Scrie un cuvânt cu înțeles asemănător, potrivit în text.', items: t.syn.map(([a, b]) => ({ text: `${a} – {_}`, answers: [`de exemplu: ${b}`] })), cols: 2 },
        { t: 'fill', heading: 'Scrie un cuvânt cu înțeles opus.', items: t.ant.map(([a, b]) => ({ text: `${a} – {_}`, answers: [`de exemplu: ${b}`] })), cols: 2 },
      ],
    },
    {
      title: second, instruction: 'Propozițiile textului.', help: LOOK_BACK,
      note: 'Pentru adult: textul are mai multe propoziții de fiecare fel; oricare dintre ele este corectă.',
      blocks: [
        { t: 'rows', heading: 'Găsește în text și transcrie:', items: k.map((text) => ({ text, rows: 2 })), answers: t.kinds.map((s, i) => `${'abc'[i]}) de exemplu: ${s}`) },
        { t: 'rows', heading: 'Scrie câte o propoziție cu fiecare cuvânt.', items: [w1, w2].map((w) => ({ text: `„${w}”`, rows: 1 })), answers: ['răspuns liber'] },
      ],
    },
  ];
}

function txtInfo(item: string, variant: number, r: Rand): Cls2Page[] {
  const t = INFOS[poolIndex(item, INFOS.length, variant)];
  const lit = pick(LITERARY, 2, r).map((s) => [s, true] as const);
  const non = pick(NONLITERARY, 2, r).map((s) => [s, false] as const);
  const frags = shuffle([...lit, ...non], r);
  return [
    {
      title: t.title, instruction: 'Citește textul care ne dă informații, apoi rezolvă cerințele.', help: 'Textul informativ nu spune o poveste: ne învață ceva adevărat.',
      blocks: [
        { t: 'read', title: t.title, paragraphs: t.paragraphs },
        { t: 'tf', heading: 'Adevărat (A) sau fals (F)? Încercuiește.', items: shuffle(t.tf, r).map(([text, answer]) => ({ text, answer })) },
        { t: 'fill', heading: 'Completează cu un cuvânt din text.', items: t.gaps.map(([text, w]) => ({ text, answers: [w] })) },
      ],
    },
    {
      title: `„${t.title}” – întrebări`, instruction: 'Răspunde în propoziții, pe rânduri.', help: LOOK_BACK,
      note: 'Pentru adult: textul literar spune o întâmplare inventată; textul nonliterar dă informații adevărate.',
      blocks: [
        ...t.questions.map((x) => q(x.q, x.a)),
        q(t.find.q, t.find.a, 2),
        { t: 'choice', heading: 'Din ce fel de text este fiecare fragment? Încercuiește.', items: frags.map(([s, isLit]) => choiceOf(`${s} {}`, isLit ? ['literar', 'nonliterar'] : ['nonliterar', 'literar'], r)) },
      ],
    },
  ];
}

/** The ending of a word from its last stressed-looking vowel group (for the rhyme options): the last three letters. */
const endOf = (w: string) => [...lower(w)].slice(-3).join('');

function txtPoem(item: string, variant: number, r: Rand): Cls2Page[] {
  const p = POEMS[poolIndex(item, POEMS.length, variant)];
  const pairs = pick(RHYME_PAIRS, 3, r);
  const others = RHYME_PAIRS.filter((x) => !pairs.includes(x));
  const wrongs = shuffle(others, r).map((x) => x[1]);
  const rhymeChoices = pairs.map(([a, b]) => {
    const k = wrongs.findIndex((w) => endOf(w).slice(-2) !== endOf(a).slice(-2));
    const [wrong] = wrongs.splice(k, 1);
    return choiceOf(`„${a}” rimează cu {}`, [b, wrong], r);
  });
  const own = wrongs.length ? others.find((x) => x[1] === wrongs[0])! : others[0];
  return [
    {
      title: p.title, instruction: 'Citește poezia, apoi rezolvă cerințele.', help: 'Strofa este un grup de versuri. Versul este un rând al poeziei.',
      blocks: [
        { t: 'poem', title: p.title, stanzas: p.stanzas },
        { t: 'fill', heading: 'Numără și scrie în căsuțe.', items: [{ text: 'Poezia are {} strofe.', answers: [String(p.stanzas.length)] }, { text: 'Fiecare strofă are {} versuri.', answers: [String(p.stanzas[0].length)] }], cols: 2, box: 12 },
        { t: 'mc', heading: 'Încercuiește litera răspunsului corect.', items: [mcOf('Despre ce este poezia?', p.about, r)] },
        { t: 'tf', heading: 'Adevărat (A) sau fals (F)? Încercuiește.', items: shuffle(p.tf, r).map(([text, answer]) => ({ text, answer })) },
      ],
    },
    {
      title: `„${p.title}” – rimă și cuvinte`, instruction: 'Cuvintele care rimează se termină la fel.', help: 'Poți să te uiți din nou în poezie.',
      note: 'Pentru adult: citiți versurile cu voce tare, ca să se audă rima.',
      blocks: [
        { t: 'fill', heading: 'Găsește în poezie cuvântul care rimează.', items: p.rhymes.map(([a, b]) => ({ text: `${a} – {_}`, answers: [b] })), cols: 2 },
        { t: 'choice', heading: 'Încercuiește cuvântul care rimează.', items: rhymeChoices },
        { t: 'fill', heading: 'Ce însușire are în poezie fiecare cuvânt? Scrie.', items: p.traits.map(([a, b]) => ({ text: `${a} – {_}`, answers: [b] })), cols: 2 },
        q(`Scrie un cuvânt care rimează cu „${own[0]}”.`, ex(own[1])),
        q('Transcrie versul care ți-a plăcut cel mai mult.', 'răspuns liber'),
      ],
    },
  ];
}

function txtDialogue(item: string, variant: number, r: Rand): Cls2Page[] {
  const d = DIALOGUES[poolIndex(item, DIALOGUES.length, variant)];
  const spoken = d.lines.filter((l) => l.s);
  const four = pick(spoken.map((_, i) => i), 4, r).sort((a, b) => a - b).map((i) => spoken[i]);
  return [
    {
      title: d.title, instruction: 'Citește dialogul, apoi rezolvă cerințele.', help: 'Fiecare replică începe pe rând nou, cu linia de dialog (—).',
      blocks: [
        { t: 'read', title: d.title, paragraphs: d.lines.map((l) => plainLine(l.t)) },
        { t: 'choice', heading: 'Cine spune replica? Încercuiește.', items: four.map((l) => choiceOf(`„${plainLine(l.t).replace(/^— /, '')}” {}`, [capFirst(l.s!), capFirst(d.speakers.find((x) => x !== l.s)!)], r)) },
      ],
    },
    {
      title: `„${d.title}” – dialogul`, instruction: 'Răspunde pe rânduri.', help: 'Poți să te uiți din nou în dialog.',
      note: 'Pentru adult: replica începe pe rând nou, cu linia de dialog, și se termină cu . ? sau !',
      blocks: [
        ...d.qa.map((x) => q(x.q, x.a)),
        { t: 'fill', heading: 'Ce semn se scrie la începutul fiecărei replici?', items: [{ text: 'Semnul se numește {_}.', answers: ['linia de dialog (—)'] }] },
        { t: 'write', heading: 'Transcrie primele două replici, fiecare pe rând nou, cu linia de dialog.', rows: 3, ruling: R, answer: d.lines.filter((l) => l.s).slice(0, 2).map((l) => plainLine(l.t)).join(' / ') },
        q('Continuă dialogul cu o replică a ta.', 'răspuns liber (cu linia de dialog la început)'),
      ],
    },
  ];
}

function c2txt(item: string, n: number, variant: number, r: Rand): Cls2Page[] {
  if (n <= 4) return txtNarrative(n, NARRATIVES[poolIndex(item, NARRATIVES.length, variant)], r);
  if (n === 5) return txtInfo(item, variant, r);
  if (n === 6) return txtPoem(item, variant, r);
  return txtDialogue(item, variant, r);
}

// ───────────────────────── c2scr — messages ─────────────────────────

function c2scr(item: string, n: number, variant: number, r: Rand): Cls2Page[] {
  if (n === 7) return polite(item, variant, r);
  const kind = MESSAGES2[n - 1];
  // another model and another situation variant after variant; every pair once before any comes again (30 at least)
  const M = kind.models.length, S = kind.situations.length;
  const om = shuffle(Array.from({ length: M }, (_, i) => i), rng(seedOf(`cls2|${item}|models`)));
  const os = shuffle(Array.from({ length: S }, (_, i) => i), rng(seedOf(`cls2|${item}|situations`)));
  const v0 = (variant - 1) % (M * S);
  const model = kind.models[om[v0 % M]];
  const sit = kind.situations[os[(v0 + Math.floor(v0 / M)) % S]];
  const formKind = n === 4 ? 'postcard' : n === 6 ? 'poster' : 'note';
  return [
    {
      title: kind.title, instruction: `Citește modelul și află care sunt părțile ${kind.of}.`, help: kind.help,
      blocks: [
        { t: 'model', heading: `Citește ${lower(kind.title)}.`, kind: kind.title, parts: model },
        { t: 'choice', heading: 'Ce parte este? Încercuiește.', items: model.map((text, k) => choiceOf(`„${text.length > 38 ? text.slice(0, text.lastIndexOf(' ', 36)) + ' …' : text}” {}`, [kind.parts[k], kind.parts[(k + 1 + Math.floor(r() * (kind.parts.length - 1))) % kind.parts.length]], r)) },
        { t: 'write', heading: `Pregătește-te să scrii. ${sit.text}`, prompts: sit.questions.map((x) => `• ${x}`), rows: 0, ruling: R },
        { t: 'chips', heading: 'Cuvinte care te pot ajuta:', words: sit.bank },
      ],
    },
    {
      title: `Scrie tu: ${lower(kind.title)}`, instruction: sit.text, help: kind.help,
      note: 'Pentru adult: verificați împreună dacă are toate părțile, litera mare la început și semnele de punctuație.',
      blocks: [
        { t: 'form', heading: `Scrie ${lower(kind.title)} pe rânduri. Fiecare parte la locul ei.`, fields: kind.fields, kind: formKind, example: sit.example },
        { t: 'write', heading: 'Verifică:', prompts: ['• Am scris toate părțile, fiecare la locul ei.', '• Am început cu literă mare și am pus semnele de punctuație.', n === 6 ? '• Titlul se citește ușor, de departe.' : '• Am scris citeț, ca să înțeleagă cine citește.'], rows: 0, ruling: R },
      ],
    },
  ];
}

function polite(item: string, variant: number, r: Rand): Cls2Page[] {
  const frame = DIALOGUE_FRAMES[poolIndex(item, DIALOGUE_FRAMES.length, variant)];
  const four = pick(POLITE, 4, r);
  return [
    {
      title: 'Vorbim politicos', instruction: 'Ce spui în fiecare situație? Alege răspunsul politicos.', help: 'Cuvintele magice: te rog, mulțumesc, îmi cer scuze, cu plăcere.',
      note: 'Pentru adult: jucați apoi situațiile pe roluri, cu voce tare.',
      blocks: [
        { t: 'mc', heading: 'Încercuiește litera răspunsului potrivit.', items: four.map(([s, ...opts]) => mcOf(s, opts, r)) },
        { t: 'rows', heading: 'Prezintă-te. Scrie trei propoziții despre tine: cum te numești, în ce clasă ești, ce îți place.', items: [{ text: '', rows: 3 }], answers: ['răspuns liber (de exemplu: Mă numesc Ana. Sunt în clasa a II-a. Îmi place să desenez.)'] },
      ],
    },
    {
      title: 'Completează dialogul', instruction: `${frame.place}: scrie replicile care lipsesc.`, help: 'Fiecare replică începe cu linia de dialog și se termină cu . ? sau !',
      note: 'Pentru adult: orice replică politicoasă, potrivită în dialog, este corectă.',
      blocks: [
        { t: 'dframe', heading: 'Citește dialogul și scrie pe rânduri replicile care lipsesc.', place: frame.place, lines: frame.lines, answers: frame.examples.map((e) => `de exemplu: ${e}`) },
        { t: 'write', heading: 'Scrie un dialog scurt, de patru replici: îl inviți pe un prieten la joacă.', rows: 4, ruling: R, answer: 'răspuns liber, fiecare replică pe rând nou, cu linia de dialog' },
      ],
    },
  ];
}

// ───────────────────────── c2comp — writing ─────────────────────────

/** The story pictures without a cook or a kitchen (no restaurant themes): the four pictures of the preschool stories. */
export const WRITING_STORIES: Story[] = [...STORIES, ...MORE_STORIES].filter((s) => !s.panels.some((p) => p.pics.some((x) => x.e === '🧑‍🍳' || x.e === '🔪' || x.e === '🍳')) && !/Tort|Supa|Omleta|Prăjitura|Laptele/.test(s.titles[0]));

const STORY_QUESTIONS = ['Cine apare în imagini?', 'Unde și când se petrece întâmplarea?', 'Ce se întâmplă la început?', 'Ce se întâmplă apoi?', 'Cum se termină întâmplarea?'];
const CHECK = ['Am scris titlul la mijlocul rândului.', 'Am început cu alineat.', 'Fiecare propoziție începe cu literă mare și se termină cu un semn.'];

function c2comp(item: string, n: number, variant: number, r: Rand): Cls2Page[] {
  if (n === 1) {
    const t = SHORT_TEXTS[poolIndex(item, SHORT_TEXTS.length, variant)];
    return [{
      title: `Transcriere: ${t.title}`, instruction: 'Transcrie textul de tipar cu litere de mână, în caiet sau pe rânduri.', help: 'Sus, în dreapta: data. Pe rândul următor, la mijloc: titlul. Apoi textul, cu alineat.',
      note: 'Pentru adult: alineatul înseamnă că primul rând începe puțin mai la dreapta.',
      blocks: [
        { t: 'read', title: t.title, paragraphs: [t.text] },
        { t: 'write', heading: 'Verifică la sfârșit:', prompts: ['• Am scris data și titlul la locul lor.', '• Am început cu alineat.', '• Am lăsat spațiu între cuvinte și am pus toate semnele.'], rows: 0, ruling: R },
        { t: 'write', heading: 'Transcrie aici.', rows: 'fill', ruling: R },
      ],
    }];
  }
  if (n === 2 || n === 3) {
    const story = WRITING_STORIES[poolIndex(item, WRITING_STORIES.length, variant)];
    const order = n === 2 ? [0, 1, 2, 3] : derangement(4, r);
    const captions = story.panels.map((p) => p.caption).join(' ');
    return [
      {
        title: n === 2 ? 'Povestea din imagini' : 'Imaginile amestecate', instruction: n === 2 ? 'Privește imaginile în ordine și gândește-te ce se întâmplă.' : 'Imaginile s-au amestecat: scrie în căsuțe 1, 2, 3, 4, în ordinea întâmplărilor.',
        help: 'Pentru fiecare imagine, spune o propoziție sau două.',
        blocks: [
          { t: 'panels', heading: n === 2 ? 'Privește imaginile.' : 'Numerotează imaginile.', story, order, boxes: n === 3 },
          { t: 'write', heading: 'Întrebări care te ajută:', prompts: STORY_QUESTIONS.map((x) => `• ${x}`), rows: 0, ruling: R },
        ],
      },
      {
        title: 'Scrie povestea', instruction: 'Scrie povestea din imagini, în 4–7 propoziții. Dă-i un titlu.', help: 'Scrie titlul la mijloc, apoi povestea, cu alineat.',
        note: 'Pentru adult: un exemplu de poveste este pe pagina cu răspunsuri.',
        blocks: [
          { t: 'chips', heading: 'Cuvinte care leagă propozițiile:', words: LINKS },
          { t: 'write', heading: 'Verifică la sfârșit:', prompts: CHECK.map((c) => `• ${c}`), rows: 0, ruling: R },
          { t: 'write', heading: 'Titlul și povestea.', rows: 'fill', ruling: R, answer: `Exemplu: „${story.titles[0]}”. ${captions}` },
        ],
      },
    ];
  }
  if (n === 4) {
    const t = QUESTION_THEMES[poolIndex(item, QUESTION_THEMES.length, variant)];
    return [{
      title: `Compunere: ${t.title}`, instruction: 'Răspunde la întrebări pe rând: așa obții o compunere.', help: 'Scrie titlul la mijloc. Leagă propozițiile cu: apoi, după aceea, la sfârșit.',
      note: 'Pentru adult: compunerea are 4–7 propoziții; ordinea întrebărilor este ordinea compunerii.',
      blocks: [
        { t: 'write', heading: 'Întrebările compunerii:', prompts: t.questions.map((x, i) => `${i + 1}. ${x}`), rows: 0, ruling: R },
        { t: 'chips', heading: 'Cuvinte care te ajută:', words: t.bank },
        { t: 'write', heading: `Scrie compunerea „${t.title}”.`, rows: 'fill', ruling: R },
      ],
    }];
  }
  const s = STORY_STARTS[poolIndex(item, STORY_STARTS.length, variant)];
  return [{
    title: 'Continuă povestea', instruction: 'Citește începutul și scrie tu ce urmează, în 4–6 propoziții.', help: 'Imaginează-ți ce se întâmplă. Gândește-te și la un final.',
    note: 'Pentru adult: orice continuare care se leagă de început este bună; lăudați ideile copilului.',
    blocks: [
      { t: 'read', title: 'Începutul poveștii', paragraphs: [s.start] },
      { t: 'write', heading: 'Întrebări care te ajută:', prompts: s.questions.map((x) => `• ${x}`), rows: 0, ruling: R },
      { t: 'chips', heading: 'Cuvinte care te ajută:', words: s.bank },
      { t: 'write', heading: 'Continuă povestea aici.', rows: 'fill', ruling: R },
    ],
  }];
}

// ───────────────────────── c2desc — descriptions ─────────────────────────

const DESC: Record<number, { pool: DescTheme[]; what: string; help: string }> = {
  1: { pool: DESC_OBJECTS, what: 'unui obiect', help: 'O descriere spune cum arată ceva: formă, culoare, mărime, din ce este făcut.' },
  2: { pool: DESC_ANIMALS, what: 'unui animal', help: 'Spune cum arată animalul, unde trăiește, ce face și ce îți place la el.' },
  3: { pool: DESC_SEASONS, what: 'unui anotimp', help: 'Spune ce vezi, ce auzi, ce simți și ce faci în acel anotimp.' },
  4: { pool: DESC_PEOPLE, what: 'unei persoane', help: 'Spune cum arată persoana și cum este ea: ce faptă arată asta?' },
};

function c2desc(item: string, n: number, variant: number): Cls2Page[] {
  const d = DESC[n];
  const t = d.pool[poolIndex(item, d.pool.length, variant)];
  return [{
    title: `Descriere: ${t.title}`, instruction: `Descrierea ${d.what}: răspunde pe rând la întrebările planului.`, help: d.help,
    note: 'Pentru adult: o descriere bună folosește cuvinte care arată însușiri (pufos, înalt, blând).',
    blocks: [
      { t: 'write', heading: 'Planul descrierii:', prompts: t.plan.map((x, i) => `${i + 1}. ${x}`), rows: 0, ruling: R },
      { t: 'chips', heading: 'Cuvinte care te ajută:', words: t.bank },
      { t: 'write', heading: `Scrie titlul „${t.title}”, apoi descrierea, în 4–7 propoziții.`, rows: 'fill', ruling: R },
    ],
  }];
}

// ───────────────────────── c2gram — the word ─────────────────────────

const ex = (s: string) => `de exemplu: ${s}`;
/** The rows of a sorting table: as tall as a tip II writing row (the body and the stems, 13.5 mm), for a pupil of clasa a II-a. */
const TABLE_ROW = 13.5;

function c2gram(n: number, r: Rand): Cls2Page[] {
  const page = (title: string, instruction: string, help: string, note: string, blocks: Cls2Block[]): Cls2Page[] => [{ title, instruction, help, note, blocks }];
  if (n === 1) {
    const [f, l, p] = [pick(NAMING.fiinte, 3, r), pick(NAMING.lucruri, 3, r), pick(NAMING.fenomene, 3, r)];
    const asks: [string, string[]][] = [
      ['Cuvântul care denumește o ființă: {}', [pick(NAMING.fiinte.filter((w) => !f.includes(w)), 1, r)[0], pick(NAMING.lucruri, 1, r)[0], pick(NAMING.fenomene, 1, r)[0]]],
      ['Cuvântul care denumește un lucru: {}', [pick(NAMING.lucruri.filter((w) => !l.includes(w)), 1, r)[0], pick(NAMING.fiinte, 1, r)[0], pick(NAMING.fenomene, 1, r)[0]]],
      ['Cuvântul care denumește un fenomen al naturii: {}', [pick(NAMING.fenomene.filter((w) => !p.includes(w)), 1, r)[0], pick(NAMING.lucruri, 1, r)[0], pick(NAMING.fiinte, 1, r)[0]]],
    ];
    return page('Cuvinte care denumesc', 'Unele cuvinte denumesc ființe, lucruri sau fenomene ale naturii.', 'Ființele sunt oamenii și animalele. Lucrurile le folosim. Fenomenele naturii: ploaia, vântul.', 'Pentru adult: fără termeni gramaticali; întrebați „Cine este?”, „Ce este?”.', [
      { t: 'table', heading: 'Scrie fiecare cuvânt în coloana potrivită.', bank: shuffle([...f, ...l, ...p], r), columns: ['ființe', 'lucruri', 'fenomene ale naturii'], answers: [f, l, p], rows: 3, rowH: TABLE_ROW },
      { t: 'choice', heading: 'Încercuiește cuvântul potrivit.', items: asks.map(([text, opts]) => choiceOf(text, opts, r)) },
      { t: 'rows', heading: 'Scrie câte trei cuvinte care denumesc:', items: [{ text: 'animale', rows: 1 }, { text: 'lucruri din clasă', rows: 1 }], answers: [`a) ${ex('pisică, urs, vulpe')}`, `b) ${ex('bancă, tablă, creion')}`] },
    ]);
  }
  if (n === 2) {
    const five = pick(TRAITS, 5, r);
    const three = pick(TRAITS.filter((t) => !five.includes(t)), 3, r);
    // „rece ca gheața” and „alb ca zăpada” never on one sheet: either object would fit the other word
    const leftOut = r() < 0.5 ? 'gheața' : 'zăpada';
    const comps = pick(COMPARISONS.filter((c) => c[1] !== leftOut), 5, r);
    return page('Cuvinte care arată însușiri', 'Unele cuvinte arată cum este o ființă sau un lucru.', 'Întreabă: Cum este? Mărul este roșu, zemos.', 'Pentru adult: însușirea se potrivește cu cuvântul (zăpadă albă, nu zăpadă alb).', [
      { t: 'choice', heading: 'Încercuiește însușirea potrivită.', items: five.map((t) => choiceOf(`${t.word} {}`, [t.good[0], t.bad], r)), cols: 1 },
      { t: 'fill', heading: 'Scrie câte două însușiri.', items: three.map((t) => ({ text: `${t.word}: {_}, {_}`, answers: [ex(t.good[0]), t.good[1]] })) },
      { t: 'chips', heading: 'Completează comparațiile cu un cuvânt din chenar.', words: shuffle(comps.map((c) => c[1]), r), task: true },
      { t: 'fill', heading: '', items: comps.map(([a, b]) => ({ text: `${capFirst(a)} ca {_}.`, answers: [b] })), cols: 1 },
    ]);
  }
  if (n === 3) {
    const five = pick(ACTIONS, 5, r);
    const four = pick(ACTION_WORDS.filter((w) => !five.some(([, a]) => a === w)), 4, r);
    const nots = shuffle(NOT_ACTIONS, r);
    return page('Cuvinte care arată acțiuni', 'Unele cuvinte arată ce face cineva.', 'Întreabă: Ce face? Câinele latră. Elevul scrie.', 'Pentru adult: fără termeni gramaticali; întrebarea „Ce face?” găsește acțiunea.', [
      { t: 'chips', heading: 'Completează propozițiile cu un cuvânt din chenar.', words: shuffle(five.map(([, a]) => a), r), task: true },
      { t: 'fill', heading: '', items: five.map(([text, a]) => ({ text, answers: [a] })) },
      { t: 'choice', heading: 'Încercuiește cuvântul care arată o acțiune.', items: four.map((a, i) => choiceOf('{}', [a, nots[2 * i], nots[2 * i + 1]], r)), cols: 2 },
      { t: 'rows', heading: 'Scrie câte o propoziție cu fiecare cuvânt.', items: four.slice(0, 2).map((w) => ({ text: `„${w}”`, rows: 1 })), answers: ['răspuns liber'] },
    ]);
  }
  if (n === 4) {
    const [a, b, c] = [pick([...NAMING.fiinte, ...NAMING.lucruri], 3, r), pick(TRAIT_WORDS, 3, r), pick(ACTION_WORDS, 3, r)];
    const sents = pick(SORT_SENTENCES, 3, r);
    const asks = ['denumește o ființă sau un lucru', 'arată o însușire', 'arată o acțiune'];
    return page('Denumesc, însușiri, acțiuni', 'Sortează cuvintele: ce denumesc, cum este, ce face.', 'Întreabă: Cine? Ce? – Cum este? – Ce face?', 'Pentru adult: sunt trei feluri de cuvinte, fără termeni gramaticali.', [
      { t: 'table', heading: 'Scrie fiecare cuvânt în coloana potrivită.', bank: shuffle([...a, ...b, ...c], r), columns: ['denumesc', 'arată cum este', 'arată ce face'], answers: [a, b, c], rows: 3, rowH: TABLE_ROW },
      { t: 'mc', heading: 'Citește propoziția și încercuiește litera cuvântului cerut.', items: sents.map((s, i) => mcOf(`„${s[0]}” Cuvântul care ${asks[i]}:`, [s[1 + i], ...[1, 2, 3].filter((k) => k !== 1 + i).map((k) => s[k])], r)) },
      q('Scrie o propoziție cu un cuvânt care arată o însușire.', 'răspuns liber'),
    ]);
  }
  if (n === 5) {
    const one = pick(PLURALS, 8, r);
    const back = one.slice(5);
    const sents = pick(PLURAL_SENTENCES, 3, r);
    return page('Unul – mai multe', 'Scrie cuvintele când sunt mai multe, apoi când este unul singur.', 'Un măr – două mere. O floare – două flori.', 'Pentru adult: cuvântul se schimbă când arată mai multe; citiți perechile cu voce tare.', [
      { t: 'fill', heading: 'Scrie cum spunem când sunt două.', items: one.slice(0, 5).map(([a, b]) => ({ text: `${a} – {_}`, answers: [b] })), cols: 1 },
      { t: 'fill', heading: 'Scrie cum spunem când este unul singur.', items: back.map(([a, b]) => ({ text: `${b} – {_}`, answers: [a] })), cols: 1 },
      { t: 'fill', heading: 'Scrie propoziția pentru mai mulți.', items: sents.map(([a, b]) => ({ text: `${a} → {_}`, answers: [b] })), cols: 1 },
    ]);
  }
  if (n === 6) {
    const eight = pick(AGREEMENT, 8, r);
    return page('Forma potrivită a cuvântului', 'Alege forma potrivită a cuvântului care arată cum este.', 'Florile sunt frumoase. Mărul este roșu.', 'Pentru adult: citiți propoziția cu fiecare formă; urechea alege forma corectă.', [
      { t: 'choice', heading: 'Încercuiește forma potrivită.', items: eight.map(([text, good, bad]) => choiceOf(text, [good, bad], r)), cols: 2 },
      q('Scrie o propoziție despre niște flori: cum sunt ele?', ex('Florile din vază sunt parfumate.')),
      q('Scrie o propoziție despre un câine: cum este el?', ex('Câinele meu este jucăuș.')),
    ]);
  }
  // n === 7: the kinds of sentences
  const marks = ['.', '?', '!'] as const;
  const six = shuffle(marks.flatMap((m) => pick(SENTENCE_KINDS[m], 2, r).map((s) => [s, m] as const)), r);
  const used = new Set(six.map(([s]) => s));
  const three = shuffle(marks.map((m) => [pick(SENTENCE_KINDS[m].filter((s) => !used.has(s)), 1, r)[0], m] as const), r);
  const kindName: Record<string, string> = { '.': 'spune ceva', '?': 'întreabă', '!': 'exprimă o emoție' };
  const tq = pick(TO_QUESTIONS, 3, r);
  return page('Felul propoziției', 'Propoziția poate spune ceva, poate întreba sau poate exprima o emoție.', 'La sfârșit: punct (.), semnul întrebării (?) sau semnul exclamării (!).', 'Pentru adult: citiți propozițiile cu intonația potrivită; intonația arată semnul.', [
    { t: 'choice', heading: 'Ce semn pui la sfârșit? Încercuiește.', items: six.map(([s, m]) => choiceOf(`${s} {}`, [m, ...marks.filter((x) => x !== m)], r)) },
    { t: 'choice', heading: 'Ce face propoziția? Încercuiește.', items: three.map(([s, m]) => choiceOf(`„${s}${m}” {}`, [kindName[m], ...marks.filter((x) => x !== m).map((x) => kindName[x])], r)) },
    { t: 'rows', heading: 'Transformă propoziția în întrebare, cu cuvântul dat.', items: tq.map(([s, w]) => ({ text: `${s} (${w})`, rows: 1 })), answers: tq.map(([, , a], i) => `${'abc'[i]}) ${ex(a)}`) },
  ]);
}

// ───────────────────────── c2sil — syllables ─────────────────────────

/** The words with their syllables written by hand (phonology.ts), one to four syllables, no capitals. */
export const SYL_WORDS = PHONO_WORDS.filter((w) => w.syllables.length >= 1 && w.syllables.length <= 4 && /^[a-zăâîșț]+$/.test(w.word)).map((w) => ({ word: w.word, syllables: w.syllables }));

function c2sil(n: number, r: Rand): Cls2Page[] {
  const by = (k: number) => SYL_WORDS.filter((w) => w.syllables.length === k);
  if (n === 1) {
    const eight = shuffle([...pick(by(1), 1, r), ...pick(by(2), 3, r), ...pick(by(3), 3, r), ...pick(by(4), 1, r)], r);
    const used = new Set(eight.map((w) => w.word));
    const asks = [2, 3, 4].map((k) => {
      const right = pick(by(k).filter((w) => !used.has(w.word)), 1, r)[0];
      const wrong = [1, 2, 3, 4].filter((x) => x !== k).map((x) => pick(by(x).filter((w) => !used.has(w.word)), 1, r)[0]).slice(0, 2);
      return choiceOf(`Cuvântul cu ${k} silabe: {}`, [right.word, ...wrong.map((w) => w.word)], r);
    });
    return [{
      title: 'Desparte în silabe', instruction: 'Desparte cuvintele în silabe și numără silabele.', help: 'Bate din palme la fiecare silabă: al-bi-nă (3 silabe). Între silabe pui o liniuță.',
      note: 'Pentru adult: rostiți rar cuvântul; fiecare silabă are o vocală.',
      blocks: [
        { t: 'fill', heading: 'Scrie cuvântul despărțit în silabe, iar în căsuță câte silabe are.', items: eight.map((w) => ({ text: `${w.word}: {_} {}`, answers: [w.syllables.join('-'), String(w.syllables.length)] })), cols: 1, box: 10 },
        { t: 'choice', heading: 'Încercuiește cuvântul cerut.', items: asks },
        q('Scrie un cuvânt cu o silabă, unul cu două silabe și unul cu trei silabe.', ex('pom, ca-să, al-bi-nă')),
      ],
    }];
  }
  const cols = [1, 2, 3, 4].map((k) => pick(by(k), k === 4 ? 2 : 3, r));
  const used = new Set(cols.flat().map((w) => w.word));
  const free = (k: number) => by(k).filter((w) => !used.has(w.word));
  const odd = shuffle([1, 2, 3], r).map((k) => {
    const other = [1, 2, 3, 4].filter((x) => x !== k)[Math.floor(r() * 3)];
    const same = pick(free(k), 3, r);
    for (const w of same) used.add(w.word);
    const intrus = pick(free(other), 1, r)[0];
    used.add(intrus.word);
    return choiceOf('{}', [intrus.word, ...same.map((w) => w.word)], r);
  });
  return [{
    title: 'Câte silabe?', instruction: 'Sortează cuvintele după numărul de silabe.', help: 'Spune cuvântul rar și bate din palme: câte bătăi, atâtea silabe.',
    note: 'Pentru adult: la intrus, copilul spune pentru fiecare cuvânt câte silabe are.',
    blocks: [
      { t: 'table', heading: 'Scrie fiecare cuvânt în coloana potrivită.', bank: shuffle(cols.flat().map((w) => w.word), r), columns: ['o silabă', 'două silabe', 'trei silabe', 'patru silabe'], answers: cols.map((c) => c.map((w) => w.word)), rows: 3, rowH: TABLE_ROW },
      { t: 'choice', heading: 'Încercuiește intrusul: cuvântul cu alt număr de silabe.', items: odd },
      q('Desparte în silabe cuvintele cu patru silabe din tabel.', cols[3].map((w) => w.syllables.join('-')).join(', '), 1),
    ],
  }];
}

// ───────────────────────── c2dic — the alphabet and the dictionary ─────────────────────────

/** Words in a drawn order shown in boxes to number: the answer is each word's place in alphabetical order. */
function orderBlock(heading: string, words: string[], r: Rand): Block {
  const sorted = [...words].sort(roCompare);
  const shown = derangement(words.length, r).map((k) => sorted[k]);
  return { t: 'order', heading, items: shown, answer: shown.map((w) => sorted.indexOf(w) + 1) };
}

function c2dic(n: number, r: Rand): Cls2Page[] {
  if (n === 1) {
    const groups = pick(SAME_FIRST, 2, r);
    const five = pick(ORDER_WORDS, 5, r);
    const last = pick(groups[1], 5, r);
    return [{
      title: 'Ordinea alfabetică', instruction: 'Așază cuvintele în ordinea literelor din alfabet.', help: 'a ă â b c d e f g h i î j k l m n o p q r s ș t ț u v w x y z',
      note: 'Pentru adult: când prima literă este aceeași, ne uităm la a doua literă.',
      blocks: [
        orderBlock('Scrie 1, 2, 3, 4, 5 în ordine alfabetică, după prima literă.', five, r),
        orderBlock('Aceeași primă literă: scrie 1–5 în ordine alfabetică, după a doua literă.', pick(groups[0], 5, r), r),
        { t: 'rows', heading: `Scrie cuvintele în ordine alfabetică: ${shuffle(last, r).join(', ')}.`, items: [{ text: '', rows: 2 }], answers: [[...last].sort(roCompare).join(', ')] },
      ],
    }];
  }
  const start = Math.floor(r() * (DICTIONARY.length - 6));
  const page = DICTIONARY.slice(start, start + 7);
  const [first, lastE] = [page[0][0], page[page.length - 1][0]];
  const asked = pick(page, 2, r);
  const nexts = pick(page.slice(0, -1), 2, r);
  const pool = Array.from(new Set([...ORDER_WORDS, ...SAME_FIRST.flat(), ...NAMING.fiinte, ...NAMING.lucruri, ...NAMING.fenomene]));
  const between = pool.filter((w) => roCompare(w, first) > 0 && roCompare(w, lastE) < 0 && !page.some(([e]) => e === w));
  const place = between.length ? pick(between, 1, r)[0] : null;
  const after = place ? page.filter(([e]) => roCompare(e, place) < 0).pop()![0] : '';
  const before = place ? page.find(([e]) => roCompare(e, place) > 0)![0] : '';
  return [{
    title: 'Dicționarul', instruction: 'În dicționar, cuvintele sunt în ordine alfabetică și sunt explicate.', help: 'Caută cuvântul după prima literă, apoi după a doua.',
    note: 'Pentru adult: arătați copilului un dicționar adevărat și căutați împreună un cuvânt.',
    blocks: [
      { t: 'dict', heading: 'O pagină de dicționar:', entries: page },
      { t: 'mc', heading: 'Încercuiește litera explicației corecte.', items: asked.map(([w, d]) => mcOf(`Ce înseamnă „${w}”?`, [d, ...pick(page.filter(([x]) => x !== w).map(([, y]) => y), 2, r)], r)) },
      { t: 'fill', heading: 'Ce cuvânt urmează în dicționar?', items: nexts.map(([w]) => ({ text: `După „${w}” urmează {_}.`, answers: [page[page.findIndex(([x]) => x === w) + 1][0]] })) },
      ...(place ? [{ t: 'fill' as const, heading: `Între ce cuvinte de pe pagină ai așeza cuvântul „${place}”?`, items: [{ text: 'Între {_} și {_}.', answers: [after, before] }] }] : []),
    ],
  }];
}

function c2carte(variant: number, item: string, r: Rand): Cls2Page[] {
  const book = BOOKS[poolIndex(item, BOOKS.length, variant)];
  const stories = pick(book.stories, 6, r);
  const pages: number[] = [];
  let p = 3 + Math.floor(r() * 3);
  for (let i = 0; i < 6; i++) {
    pages.push(p);
    p += 4 + Math.floor(r() * 7);
  }
  const lines = stories.map((s, i) => [s, pages[i]] as [string, number]);
  const [a, b] = pick([0, 1, 2, 3, 4, 5], 2, r);
  // the story after the c-th: another answer than the story of the page asked about
  const c = pick([0, 1, 2, 3, 4].filter((x) => x !== a && x !== b && x + 1 !== b), 1, r)[0];
  return [{
    title: 'Cuprinsul unei cărți', instruction: 'Cuprinsul arată ce povești are cartea și la ce pagină începe fiecare.', help: 'Cuprinsul se află la începutul sau la sfârșitul cărții.',
    note: 'Pentru adult: căutați împreună cuprinsul unei cărți din casă.',
    blocks: [
      { t: 'toc', heading: 'Citește cuprinsul.', book: book.title, lines },
      {
        t: 'fill', heading: 'Răspunde după cuprins.', box: 12, items: [
          { text: 'Câte povești are cartea? {}', answers: ['6'] },
          { text: `La ce pagină începe „${lines[a][0]}”? {}`, answers: [String(lines[a][1])] },
          { text: `Ce poveste începe la pagina ${lines[b][1]}? {_}`, answers: [lines[b][0]] },
          { text: `Ce poveste urmează după „${lines[c][0]}”? {_}`, answers: [lines[c + 1][0]] },
          { text: `Câte pagini are povestea „${lines[0][0]}”? {}`, answers: [String(lines[1][1] - lines[0][1])] },
        ],
      },
      q('Ce poveste ai citi prima? De ce?', 'răspuns liber'),
    ],
  }];
}

// ───────────────────────── c2punct — spelling and punctuation ─────────────────────────

function c2punct(item: string, n: number, variant: number, r: Rand): Cls2Page[] {
  if (n === 1) {
    const d = DIALOGUES[poolIndex(item, DIALOGUES.length, variant)];
    const items: Fill[] = d.lines.map((l) => ({ text: l.t.replace(/\[[^\]]+\]/g, '{}'), answers: lineMarks(l.t) }));
    return [{
      title: `Semnele dialogului: ${d.title}`, instruction: 'Scrie în căsuțe semnele de punctuație care lipsesc.', help: 'Linia de dialog (—), două puncte (:), virgula, apoi semnul de la sfârșit.',
      note: 'Pentru adult: citiți dialogul cu intonație; intonația arată semnul de la sfârșit.',
      blocks: [
        { t: 'chips', heading: 'Semnele pe care le folosești:', words: ['.', '?', '!', ',', ':', '—'] },
        { t: 'fill', heading: 'Completează semnele.', items, box: 7, size: 4.1 },
        { t: 'write', heading: 'Transcrie primele trei rânduri ale dialogului, cu toate semnele.', rows: 'fill', ruling: R, answer: d.lines.slice(0, 3).map((l) => plainLine(l.t)).join(' / ') },
      ],
    }];
  }
  if (n === 2) {
    const four = pick(CAPITALS, 4, r);
    const ctx: [string, readonly string[]][] = [['orașul', TOWNS], ['râul', RIVERS], ['cățelul', DOGS], ['pisica', CATS]];
    const names = ctx.map(([w, xs]) => [w, pick(xs, 1, r)[0]] as const);
    return [{
      title: 'Litera mare', instruction: 'Scriem cu literă mare la începutul propoziției și la nume.', help: 'Nume de persoane, de animale, de localități, de ape și de munți: Ana, Grivei, Iași, Olt, Bucegi.',
      note: 'Pentru adult: întrebați „Este un nume?” pentru fiecare cuvânt.',
      blocks: [
        { t: 'rows', heading: 'Scrie corect, cu literă mare unde trebuie.', items: four.map((s) => ({ text: lower(s), rows: 1 })), answers: four.map((s, i) => `${'abcd'[i]}) ${s}`) },
        { t: 'choice', heading: 'Încercuiește forma corectă.', items: names.map(([w, x]) => choiceOf(`${w} {}`, [x, lower(x)], r)), cols: 2 },
        q('Scrie numele tău și numele localității în care locuiești.', 'răspuns liber, cu literă mare la ambele nume'),
      ],
    }];
  }
  if (n === 3) {
    const t = SHORT_TEXTS[poolIndex(item, SHORT_TEXTS.length, variant)];
    return [
      {
        title: `Dictare: ${t.title}`, instruction: 'Scrie textul pe care ți-l dictează învățătorul.', help: 'Scrie data și titlul. Ascultă toată propoziția, apoi scrie.',
        note: 'Pentru adult: textul dictării este pe pagina pentru învățător.',
        blocks: [
          { t: 'write', heading: 'Scrie dictarea.', rows: 'fill', ruling: R },
          { t: 'write', heading: 'Verifică la sfârșit:', prompts: ['• Fiecare propoziție începe cu literă mare.', '• Am pus semnele de punctuație.', '• Am scris corect cuvintele cu â, î, s-a, într-o.'], rows: 0, ruling: R },
        ],
      },
      {
        teacher: true, title: `Pentru învățător: ${t.title}`, instruction: 'Citiți textul o dată întreg, apoi rar, propoziție cu propoziție.', help: 'La sfârșit, citiți-l încă o dată, ca elevii să verifice.',
        blocks: [{ t: 'read', title: t.title, paragraphs: [t.text], size: 5 }],
      },
    ];
  }
  // n === 4: „se …” → „s-a …” / „s-au …”
  const six = pick(SE_VERBS, 6, r).map((v, i) => [v, i % 2 === 1] as const);
  const rest = SE_VERBS.filter((v) => !six.some(([x]) => x === v));
  const four = pick(rest, 4, r).map((v, i) => [v, i % 2 === 0] as const);
  return [{
    title: 's-a, s-au', instruction: 'Spune ce s-a întâmplat: „se joacă” devine „s-a jucat” sau „s-au jucat”.', help: 'Unul singur: s-a jucat. Mai mulți: s-au jucat.',
    note: 'Pentru adult: s-a și s-au se scriu cu cratimă când spunem ce a făcut cineva.',
    blocks: [
      { t: 'fill', heading: 'Scrie ce s-a întâmplat.', items: six.map(([[one, many, now1, nowM, done, more], pl]) => ({ text: `${pl ? many : one} ${pl ? nowM : now1} ${more}. → ${pl ? many : one} {_} ${more}.`, answers: [`${pl ? 's-au' : 's-a'} ${done}`] })), cols: 1, size: 4.1 },
      { t: 'choice', heading: 'Încercuiește forma corectă.', items: four.map(([[one, many, , , done, more], pl]) => choiceOf(`${pl ? many : one} {} ${done} ${more}.`, [pl ? 's-au' : 's-a', pl ? 'sau' : 'sa'], r)) },
      { t: 'rows', heading: 'Scrie câte o propoziție:', items: [{ text: 'cu „s-a”', rows: 1 }, { text: 'cu „s-au”', rows: 1 }], answers: [`a) ${ex('Fratele meu s-a trezit devreme.')}`, `b) ${ex('Copiii s-au bucurat de zăpadă.')}`] },
    ],
  }];
}

// ───────────────────────── the sheet ─────────────────────────

/** The sheet of an item in a variant. */
export function cls2Sheet(item: string, variant = currentVariant()): Cls2Sheet {
  const kind = cls2KindOf(item) as Cls2Kind;
  const n = cls2N(item);
  const r = rng(seedOf(vkey(`cls2|${item}`, variant)));
  const pages = ((): Cls2Page[] => {
    switch (kind) {
      case 'c2txt': return c2txt(item, n, variant, r);
      case 'c2scr': return c2scr(item, n, variant, r);
      case 'c2comp': return c2comp(item, n, variant, r);
      case 'c2desc': return c2desc(item, n, variant);
      case 'c2gram': return c2gram(n, r);
      case 'c2sil': return c2sil(n, r);
      case 'c2dic': return c2dic(n, r);
      case 'c2carte': return c2carte(variant, item, r);
      case 'c2punct': return c2punct(item, n, variant, r);
    }
  })();
  return { item, pages };
}
