import { describe, expect, it } from 'vitest';
import { libraryEntries } from '@/lib/catalog/library';
import { SYNONYMS, fold, prepare, search } from '@/lib/catalog/search';

/** The teachers' words (catalog/search.ts SYNONYMS): each finds the sheets the titles name otherwise. */

const prepared = prepare(libraryEntries());
const titles = (q: string, level?: 'I' | 'II' | 'CP') => search(prepared, { q, ...(level ? { level } : {}) }).map((e) => e.title);

describe('search: the words teachers use', () => {
  it.each([
    ['grafisme', /Exerciții grafice|Elemente grafice/],
    ['diftongi', /Grupurile de vocale/],
    ['sunetul inițial', /Sunetul de la început/],
    ['sunetul initial', /Sunetul de la început/],
    ['corpul omenesc', /Părțile corpului|Organele corpului/],
    ['corpul uman', /Părțile corpului/],
    ['sinonime', /sens asemănător/],
    ['antonime', /sens opus/],
    ['substantive', /Cuvinte care denumesc/],
    ['verbe', /acțiuni/],
    ['adjective', /însușiri/],
    ['ortograme', /s-a|s-au/],
    ['punctuație', /Punctul|Semnele|Semnul/],
    ['ciclul apei', /Circuitul apei/],
    ['fracții', /Jumătate și sfert/],
    ['ecuatii', /Numărul necunoscut/],
    ['predecesor si succesor', /Vecinii numărului/],
    ['capacitate', /Litrul/],
    ['clasificare', /Sortează|Grupează/],
    ['emoții', /Cum se simte/],
  ])('„%s”', (q, want) => {
    const found = titles(q);
    expect(found.length, q).toBeGreaterThan(0);
    expect(found.some((t) => want.test(t)), `${q}: ${found.slice(0, 5).join(' | ')}`).toBe(true);
  });

  it('every word of the list finds sheets, and the word itself ranks first when a title has it', () => {
    expect(Object.keys(SYNONYMS).length).toBeGreaterThanOrEqual(35);
    for (const [word, alts] of Object.entries(SYNONYMS)) {
      expect(word, word).toBe(fold(word));
      expect(titles(word).length, word).toBeGreaterThan(0);
      for (const a of alts) expect(a, a).toBe(fold(a));
    }
    // „forme” finds „Sortează: forme” before the figures it also stands for
    expect(titles('forme')[0]).toMatch(/forme/i);
  });
});
