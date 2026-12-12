import { describe, expect, it } from 'vitest';
import type { SchoolLevel } from '@/lib/curriculum/sheet';
import { libraryEntries } from '@/lib/catalog/library';
import { prepare, search } from '@/lib/catalog/search';

/**
 * What teachers type on /cauta, and what they expect to see first. Each case: the search, the class chosen (or none), a
 * pattern the first result must match (`top`: within the first `within` results, default 1), and optionally a pattern that
 * must not appear among the first results at all (`not`: a word that only hides inside another word, „compunere” in
 * „Descompunerea”). Diacritics or not, singular or plural, the same results.
 */

const prepared = prepare(libraryEntries());
const titles = (q: string, level?: SchoolLevel) => search(prepared, { q, ...(level ? { level } : {}) }).map((e) => e.title);

interface Case {
  q: string;
  level?: SchoolLevel;
  top: RegExp;
  within?: number;
  not?: RegExp;
}

const CASES: Case[] = [
  // the noise of a word inside another word
  { q: 'compunere', top: /Compunere/, not: /Descompunerea/ },
  { q: 'compuneri', top: /Compunere/, not: /Descompunerea/ },
  { q: 'compunere', level: 'II', top: /Compunere după întrebări/, not: /Descompunerea/ },
  { q: 'descompunere', top: /Descompunerea|descompunere/i, not: /^Compunere/ },
  { q: 'descompunerea numerelor', top: /Descompunerea numerelor/ },
  { q: 'scris', top: /scris/i, within: 3, not: /Descris|Transcris/ },
  { q: 'sens', top: /sens/, within: 3 },
  { q: 'ora', top: /ceas/i, within: 3 },
  // plural and singular, with and without diacritics
  { q: 'adunări', top: /^Adunări/ },
  { q: 'adunari', top: /^Adunări/ },
  { q: 'adunare', top: /^Adunări/ },
  { q: 'scăderi', top: /^Scăderi/ },
  { q: 'scaderi', top: /^Scăderi/ },
  { q: 'scadere', top: /^Scăderi/ },
  { q: 'adunari si scaderi', top: /^Adunări și scăderi/ },
  { q: 'inmultiri', top: /Înmulțiri/ },
  { q: 'înmulțirea', top: /Înmulțir|înmulțirii/ },
  { q: 'tabla inmultirii', top: /Tabla înmulțirii/ },
  { q: 'impartiri', top: /Împărțiri/ },
  { q: 'silabe', top: /silab/i },
  { q: 'silaba', top: /silab/i },
  { q: 'despartire in silabe', top: /Desparte|Despărțirea/ },
  { q: 'fisa textului', top: /^Fișa textului/ },
  { q: 'fișa textului poezia', top: /Fișa textului: poezia/ },
  { q: 'fisa textului personaje', top: /Fișa textului: personajele/ },
  { q: 'textul informativ', top: /textul informativ/ },
  { q: 'compunere dupa imagini', level: 'II', top: /Povestea după imagini|Imaginile amestecate/, within: 3 },
  { q: 'descriere', level: 'II', top: /^Descrierea/ },
  { q: 'descrierea unui animal', top: /Descrierea unui animal/ },
  { q: 'biletul', level: 'II', top: /Biletul/ },
  { q: 'invitatie', level: 'II', top: /Invitația/ },
  { q: 'felicitare', top: /felicitarea|Felicitarea/ },
  { q: 'anunt', level: 'II', top: /Anunțul|anunțul/ },
  { q: 'dictare', top: /Dictare/i },
  { q: 'dictari', top: /Dictare/i },
  { q: 'alfabetul', top: /Alfabetul/ },
  { q: 'ordine alfabetica', top: /Ordinea alfabetică/ },
  { q: 'dictionar', top: /Dicționarul/ },
  { q: 'majuscula', top: /Majuscula/ },
  { q: 'litera mare', level: 'II', top: /Litera mare/ },
  { q: 'semnele de punctuatie', top: /Punctul|Semnul|Semnele/ },
  { q: 'sa și s-a', top: /sa și s-a/, within: 3 },
  { q: 'sau si s-au', top: /sau și s-au/, within: 3 },
  { q: 'jurnal de lectura', top: /Jurnal de lectură/ },
  { q: 'fisa cartii', top: /Fișa cărții/ },
  { q: 'grupuri de litere', top: /Grupurile de litere/ },
  { q: 'vocale si consoane', top: /Vocale și consoane/ },
  { q: 'sunetul initial', top: /Sunetul de la început|Primul sunet|sunet/ },
  // mathematics
  { q: 'compara numerele', top: /Compară numerele/ },
  { q: 'comparare', top: /Compar|comparare/i },
  { q: 'numarul necunoscut', top: /Numărul necunoscut/ },
  { q: 'probleme', top: /Probleme/ },
  { q: 'probleme in doi pasi', top: /doi pași|două operații|Probleme/i },
  { q: 'ceasul', top: /ceas/i },
  { q: 'bani', top: /Bani|bani/ },
  { q: 'zeci si unitati', top: /Zeci și unități/ },
  { q: 'trecere peste ordin', top: /trecere peste/ },
  { q: 'trei termeni', top: /trei termeni/ },
  { q: 'vecinii numarului', top: /Vecinii numărului/ },
  { q: 'pare si impare', top: /Pare și impare/ },
  { q: 'figuri geometrice', top: /Figuri geometrice/ },
  { q: 'corpuri geometrice', top: /Corpuri geometrice/ },
  { q: 'unitati de masura', top: /Unități de măsură/ },
  { q: 'calendarul', top: /Calendar/ },
  { q: 'tabla adunarii', top: /Tabla adunării/ },
  // the environment and the rest
  { q: 'anotimpurile', top: /Anotimpurile/ },
  { q: 'anotimpuri', top: /Anotimpurile/, within: 3 },
  { q: 'circuitul apei', top: /Circuitul apei/ },
  { q: 'magnetul', top: /magnet/i },
  { q: 'formele de relief', top: /Formele de relief/ },
  { q: 'planete', top: /Planetele/ },
  { q: 'corpul omenesc', top: /corpului|omului/, within: 3 },
  { q: 'meserii', top: /Meserii|meseriile/ },
  { q: 'emotii', top: /Emoțiile/ },
  { q: 'evaluare matematica', top: /Evaluare/ },
  { q: 'labirint', top: /Labirint/ },
  { q: 'sudoku', top: /Sudoku/ },
  { q: 'unește punctele', top: /Unește punctele/ },
  { q: 'grafisme', top: /grafic|Urmărește/i },
];

describe('search: what teachers type', () => {
  it('has a test set of about sixty searches', () => {
    expect(CASES.length).toBeGreaterThanOrEqual(60);
  });

  it.each(CASES.map((c) => [`${c.q}${c.level ? ` (${c.level})` : ''}`, c] as const))('„%s”', (_, c) => {
    const found = titles(c.q, c.level);
    const head = found.slice(0, c.within ?? 1);
    expect(found.length, c.q).toBeGreaterThan(0);
    expect(head.some((t) => c.top.test(t)), `${c.q}: ${found.slice(0, 5).join(' | ')}`).toBe(true);
    if (c.not) expect(found.slice(0, 20).filter((t) => c.not!.test(t)), c.q).toEqual([]);
  });

  it('a word is matched at the start of a word of the sheet, never inside one', () => {
    expect(titles('compunere').some((t) => /Descompunerea/.test(t))).toBe(false);
    expect(titles('punere')).toEqual([]);
  });

  it('diacritics or not, the same results in the same order', () => {
    for (const [a, b] of [
      ['adunări', 'adunari'],
      ['scăderi', 'scaderi'],
      ['fișa textului', 'fisa textului'],
      ['înmulțiri', 'inmultiri'],
      ['mărțișor', 'martisor'],
    ]) expect(titles(a), a).toEqual(titles(b));
  });
});
