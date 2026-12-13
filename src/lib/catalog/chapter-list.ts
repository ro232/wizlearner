/**
 * The chapters of the library: which chapter each kind of sheet belongs to („Adunarea și scăderea”, „Silabe”, „Animalele”).
 * Light on purpose (no catalogue, no sheet engine): „Fișe” (/cauta) groups its cards by chapter in the browser, and
 * „Toate capitolele” (/capitole, ./chapters.ts) builds its tree from the same table at build time.
 */
import type { CatalogEntry, SubjectId } from './search';

/** The chapters of each subject, in the order of the programme. */
export const CHAPTERS: Record<SubjectId, string[]> = {
  romana: [
    'Litere de tipar și de mână', 'Găsește litera', 'Exerciții grafice', 'Sunetul de început', 'Silabe', 'Vocale și consoane',
    'Citire', 'Scriere', 'Careul de litere', 'Rebusuri', 'Găsește greșeala', 'Ortografie și punctuație', 'Vocabular',
    'Povestea, semne și mesaje', 'Ascultare și lectură', 'Fișe pe teme', 'Evaluări', 'Evaluarea Națională',
  ],
  matematica: [
    'Cifre de trasat', 'Numerele: numărare, comparare, șiruri', 'Adunarea și scăderea', 'Înmulțirea și împărțirea', 'Probleme',
    'Figuri și corpuri geometrice', 'Măsurări: lungime, masă, capacitate', 'Timpul: ceasul și calendarul', 'Banii', 'Fracții',
    'Sortare, comparare, orientare în spațiu', 'Modele și regularități', 'Date și investigații', 'Evaluări', 'Evaluarea Națională',
  ],
  mediu: [
    'Plantele și corpul omenesc', 'Animalele', 'Ființe vii', 'Anotimpurile și vremea', 'Apa', 'Formele de relief', 'Materiale și reciclare', 'Ziua, noaptea și spațiul',
    'Forțe, mișcare și magneți', 'Electricitatea', 'Sunetele', 'Energia', 'Evaluări',
  ],
  arte: ['Simetrie și desen după model', 'Decupaj, linii și puncte', 'Planșe de colorat'],
  dezvoltare: ['Emoțiile și despre mine', 'Igienă și obiceiuri sănătoase', 'Meserii', 'Reguli în clasă'],
  engleza: ['Cuvinte în limba engleză'],
  jocuri: ['Unește punctele', 'Colorează după cod', 'Labirinturi', 'Diferențe și umbre', 'Urmărește linia', 'Sudoku'],
};

/**
 * The chapter of each kind of sheet: the key is the kind of a generator item („read:copy” for the reading sheets, the first
 * part of the other items of „Jocuri”), „math:<type>”, the category („letters”, „numbers”, „shapes”, „prewrite”), a ready-made
 * sheet („fisa:<preset>”) or „seo” (the free theme sheets).
 */
const CHAPTER_OF: Record<string, string> = {
  // Limba română / Comunicare
  letters: 'Litere de tipar și de mână', 'fisa:litere-tipar': 'Litere de tipar și de mână', 'fisa:litere-perechi': 'Litere de tipar și de mână',
  'fisa:litere-mana': 'Litere de tipar și de mână', 'fisa:lectia-literei': 'Litere de tipar și de mână', 'fisa:test-litera': 'Litere de tipar și de mână',
  find: 'Găsește litera',
  prewrite: 'Exerciții grafice', 'fisa:grafisme': 'Exerciții grafice',
  sound: 'Sunetul de început', first: 'Sunetul de început', ini: 'Sunetul de început',
  syl: 'Silabe', split: 'Silabe', sjoin: 'Silabe', smatch: 'Silabe',
  vowc: 'Vocale și consoane', vowm: 'Vocale și consoane', vows: 'Vocale și consoane', vown: 'Vocale și consoane',
  'read:match': 'Citire', 'read:gap': 'Citire', 'read:draw': 'Citire', 'read:fill': 'Citire', 'read:text': 'Citire', cloze: 'Citire',
  'read:order': 'Scriere', 'read:copy': 'Scriere', miss: 'Scriere', anag: 'Scriere', sent: 'Scriere',
  careu: 'Careul de litere', careul: 'Careul de litere',
  err: 'Găsește greșeala', errl: 'Găsește greșeala',
  scr: 'Ortografie și punctuație', grl: 'Ortografie și punctuație', dif: 'Ortografie și punctuație', abc: 'Ortografie și punctuație', desp: 'Ortografie și punctuație',
  sens: 'Vocabular',
  story: 'Povestea, semne și mesaje', sign: 'Povestea, semne și mesaje', note: 'Povestea, semne și mesaje', msg: 'Povestea, semne și mesaje', written: 'Povestea, semne și mesaje',
  listen: 'Ascultare și lectură', book: 'Ascultare și lectură',
  seo: 'Fișe pe teme',
  'fisa:evaluare-clr': 'Evaluări', 'fisa:evaluare-citire': 'Evaluări', 'fisa:evaluare-gradinita': 'Evaluări', 'fisa:evaluare-mate': 'Evaluări',
  en2: 'Evaluarea Națională',
  // Matematică
  numbers: 'Cifre de trasat', 'fisa:cifre': 'Cifre de trasat',
  count: 'Numerele: numărare, comparare, șiruri', 'math:seq': 'Numerele: numărare, comparare, șiruri', 'math:nbr': 'Numerele: numărare, comparare, șiruri',
  'math:cmp': 'Numerele: numărare, comparare, șiruri', place: 'Numerele: numărare, comparare, șiruri', par: 'Numerele: numărare, comparare, șiruri',
  zu: 'Numerele: numărare, comparare, șiruri', cmpg: 'Numerele: numărare, comparare, șiruri',
  'math:add': 'Adunarea și scăderea', 'math:sub': 'Adunarea și scăderea', 'math:mix': 'Adunarea și scăderea', 'math:addpic': 'Adunarea și scăderea',
  'math:missing': 'Adunarea și scăderea', 'fisa:mate-adunari-31': 'Adunarea și scăderea', 'fisa:mate-tabla-adunarii': 'Adunarea și scăderea',
  // three terms (math.ts threeTerms): the item and its ready-made sheet of each class and range
  'math:three': 'Adunarea și scăderea', 'fisa:mate-trei-termeni-10': 'Adunarea și scăderea', 'fisa:mate-trei-termeni-20': 'Adunarea și scăderea',
  'fisa:mate-trei-termeni-20-cu': 'Adunarea și scăderea', 'fisa:mate-trei-termeni-100': 'Adunarea și scăderea', 'fisa:mate-trei-termeni-100-cu': 'Adunarea și scăderea',
  'fisa:mate-trei-termeni-1000': 'Adunarea și scăderea',
  terms: 'Adunarea și scăderea', casa: 'Adunarea și scăderea', desc: 'Adunarea și scăderea', p10: 'Adunarea și scăderea', dc: 'Adunarea și scăderea',
  proba: 'Adunarea și scăderea', soc: 'Adunarea și scăderea', soct: 'Adunarea și scăderea', cmps: 'Adunarea și scăderea',
  'math:groups': 'Înmulțirea și împărțirea', 'math:mul': 'Înmulțirea și împărțirea', 'math:div': 'Înmulțirea și împărțirea', 'math:mulmiss': 'Înmulțirea și împărțirea',
  'math:tables': 'Înmulțirea și împărțirea', 'fisa:mate-tabla-inmultirii': 'Înmulțirea și împărțirea',
  'math:problems': 'Probleme', kids: 'Probleme', kidw: 'Probleme',
  shapes: 'Figuri și corpuri geometrice', 'fisa:forme': 'Figuri și corpuri geometrice', 'math:figures': 'Figuri și corpuri geometrice',
  sides: 'Figuri și corpuri geometrice', solid: 'Figuri și corpuri geometrice', around: 'Figuri și corpuri geometrice', corp: 'Figuri și corpuri geometrice',
  'math:length': 'Măsurări: lungime, masă, capacitate', 'math:mass': 'Măsurări: lungime, masă, capacitate', 'math:ruler': 'Măsurări: lungime, masă, capacitate',
  'math:units': 'Măsurări: lungime, masă, capacitate', litru: 'Măsurări: lungime, masă, capacitate',
  'math:clock': 'Timpul: ceasul și calendarul', 'math:clockdraw': 'Timpul: ceasul și calendarul', 'math:week': 'Timpul: ceasul și calendarul',
  'math:months': 'Timpul: ceasul și calendarul', 'math:calmonth': 'Timpul: ceasul și calendarul',
  'math:money': 'Banii',
  'math:frac': 'Fracții',
  sort: 'Sortare, comparare, orientare în spațiu', odd: 'Sortare, comparare, orientare în spațiu', group: 'Sortare, comparare, orientare în spațiu',
  pos: 'Sortare, comparare, orientare în spațiu', sort2: 'Sortare, comparare, orientare în spațiu', coord: 'Sortare, comparare, orientare în spațiu',
  more: 'Sortare, comparare, orientare în spațiu',
  regular: 'Modele și regularități', sirimg: 'Modele și regularități',
  dtab: 'Date și investigații', pict: 'Date și investigații', plan: 'Date și investigații', cause: 'Date și investigații',
  // Explorarea mediului
  plant: 'Plantele și corpul omenesc', body: 'Plantele și corpul omenesc', senses: 'Plantele și corpul omenesc', food: 'Plantele și corpul omenesc',
  home: 'Animalele', habitat: 'Animalele', move: 'Animalele', baby: 'Animalele', cover: 'Animalele', eat: 'Animalele', tame: 'Animalele',
  alive: 'Ființe vii', cycle: 'Ființe vii',
  season: 'Anotimpurile și vremea', weather: 'Anotimpurile și vremea', wear: 'Anotimpurile și vremea', obs: 'Anotimpurile și vremea',
  water: 'Apa', melt: 'Apa',
  mat: 'Materiale și reciclare', recycle: 'Materiale și reciclare',
  day: 'Ziua, noaptea și spațiul', space: 'Ziua, noaptea și spațiul',
  // the science sheets of CP–II (stiinte-sets.ts): health and the skeleton with the body, the animals' bodies with the animals
  sanat: 'Plantele și corpul omenesc', schelet: 'Plantele și corpul omenesc', corpan: 'Animalele', relief: 'Formele de relief',
  forta: 'Forțe, mișcare și magneți', magnet: 'Forțe, mișcare și magneți', elec: 'Electricitatea', sunet: 'Sunetele',
  // Arte vizuale, dezvoltare personală, limba engleză
  sym: 'Simetrie și desen după model', model: 'Simetrie și desen după model', cut: 'Decupaj, linii și puncte', lines: 'Decupaj, linii și puncte',
  feel: 'Emoțiile și despre mine', me: 'Emoțiile și despre mine', hyg: 'Igienă și obiceiuri sănătoase', habit: 'Igienă și obiceiuri sănătoase',
  job: 'Meserii', jobuse: 'Meserii', rules: 'Reguli în clasă',
  en: 'Cuvinte în limba engleză',
  // Jocuri
  dots: 'Unește punctele', color: 'Colorează după cod', colsum: 'Colorează după cod', maze: 'Labirinturi', diff: 'Diferențe și umbre', shadow: 'Diferențe și umbre',
  trace: 'Urmărește linia', sudoku: 'Sudoku',
  // ── lot 4, the clasa I sheets (cls1-sets.ts)
  locsun: 'Sunetul de început', silab: 'Silabe', scrimg: 'Scriere', asem: 'Citire', litcuv: 'Găsește litera', propoz: 'Scriere',
  mesaj: 'Povestea, semne și mesaje', plantei: 'Plantele și corpul omenesc', zinoapte: 'Ziua, noaptea și spațiul',
  // ── lot 5, the clasa I sheets of Comunicare (cls1b-sets.ts)
  citlit: 'Citire', dictat: 'Scriere', tipmana: 'Litere de tipar și de mână', schema: 'Silabe', silcol: 'Silabe', compl: 'Ortografie și punctuație',
  transf: 'Vocabular', insus: 'Vocabular', omon: 'Vocabular', intrus: 'Vocabular', joccuv: 'Vocabular', propimg: 'Citire', raspuns: 'Ascultare și lectură',
  compun: 'Scriere', alineat: 'Scriere', dialog: 'Povestea, semne și mesaje', scrisf: 'Povestea, semne și mesaje', cpart: 'Ascultare și lectură',
  sondaj: 'Povestea, semne și mesaje', proiect: 'Povestea, semne și mesaje',
  // the fourth lot of mathematics sheets of clasa I–II (mate4-sets.ts): the numbers, and the operations
  scrie: 'Numerele: numărare, comparare, șiruri', axa: 'Numerele: numărare, comparare, șiruri', ord: 'Numerele: numărare, comparare, șiruri',
  o31: 'Adunarea și scăderea', enunt: 'Adunarea și scăderea', lant: 'Adunarea și scăderea', pir: 'Adunarea și scăderea', masina: 'Adunarea și scăderea', colv: 'Adunarea și scăderea',
  // ── lot 5, the clasa a II-a sheets (cls2-sets.ts)
  c2txt: 'Citire', c2scr: 'Povestea, semne și mesaje', c2comp: 'Scriere', c2desc: 'Scriere', c2gram: 'Vocabular', c2sil: 'Silabe',
  c2dic: 'Vocabular', c2carte: 'Ascultare și lectură', c2punct: 'Ortografie și punctuație',
  // ── lot 5, MEM clasa I–II (mate5-sets.ts)
  cmpa: 'Numerele: numărare, comparare, șiruri', suta: 'Numerele: numărare, comparare, șiruri', famop: 'Adunarea și scăderea', necun: 'Adunarea și scăderea',
  prob2: 'Probleme', banim: 'Banii', durata: 'Timpul: ceasul și calendarul', figpct: 'Figuri și corpuri geometrice',
  sageti: 'Sortare, comparare, orientare în spațiu', liniio: 'Sortare, comparare, orientare în spațiu', intext: 'Sortare, comparare, orientare în spațiu', stdr: 'Sortare, comparare, orientare în spațiu',
  evor: 'Evaluări', evfig: 'Evaluări', evmed: 'Evaluări', terra: 'Ziua, noaptea și spațiul', energ: 'Energia',
  // ── lot 6, „Rebusuri” (rebus-sets.ts)
  rebimg: 'Rebusuri', rebdef: 'Rebusuri', rebvert: 'Rebusuri',
  // „Colorează” (desen-sets.ts)
  desen1: 'Planșe de colorat', desen2: 'Planșe de colorat', desen4: 'Planșe de colorat',
  // ── lot 6, the gaps of the programmes of CP–II (p6-sets.ts)
  p6fin: 'Sunetul de început', p6prop: 'Scriere', p6sin: 'Vocabular', p6semn: 'Povestea, semne și mesaje', p6par: 'Povestea, semne și mesaje',
  p6axa: 'Numerele: numărare, comparare, șiruri', p6rep: 'Înmulțirea și împărțirea', p6timp: 'Timpul: ceasul și calendarul',
  p6mie: 'Numerele: numărare, comparare, șiruri', p6inm: 'Înmulțirea și împărțirea', p6prob: 'Probleme',
  p6grija: 'Materiale și reciclare', p6anim: 'Animalele', p6vii: 'Ființe vii', p6pam: 'Ziua, noaptea și spațiul',
  p6adun: 'Adunarea și scăderea', p6desf: 'Figuri și corpuri geometrice',
};

/** The key of an entry in CHAPTER_OF. */
export function chapterKey(e: Pick<CatalogEntry, 'id' | 'item'>): string {
  if (e.id.startsWith('fisa:')) return e.id;
  if (e.id.startsWith('seo:')) return 'seo';
  const [category, kind = '', sub = ''] = (e.item ?? e.id).split(':');
  if (category === 'games') return kind === 'read' ? `read:${sub}` : kind;
  if (category === 'math') return `math:${kind}`;
  return category;
}

/** The chapter of an entry, or undefined when its kind is in no chapter (the test says so). */
export function chapterOf(e: Pick<CatalogEntry, 'id' | 'item'>): string | undefined {
  return CHAPTER_OF[chapterKey(e)];
}

/** The chapter a card is listed under: its chapter, or the group of the generator when its kind is in no chapter. */
export function chapterTitle(e: Pick<CatalogEntry, 'id' | 'item' | 'family'>): string {
  return chapterOf(e) ?? e.family;
}

/** „Adunarea și scăderea” → „adunarea-si-scaderea”: the chapter in an address (/cauta?capitol=…) and in an id. */
export function chapterSlug(title: string): string {
  return title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** Every chapter an address may name. */
export const CHAPTER_SLUGS: ReadonlySet<string> = new Set(Object.values(CHAPTERS).flat().map(chapterSlug));
