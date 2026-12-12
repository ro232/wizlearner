import { describe, expect, it } from 'vitest';
import { displayTitle, rangeOf, sheetRows, sheetsIn, splitTitle } from '@/lib/catalog/sheet-rows';
import { chapterPage, chapterPages } from '@/lib/seo/sheet-pages';
import type { CatalogEntry } from '@/lib/catalog/search';

const entry = (id: string, title: string, extra: Partial<CatalogEntry> = {}): CatalogEntry => ({
  id,
  title,
  family: 'Matematică',
  subject: 'matematica',
  kind: 'fisa',
  levels: ['I'],
  codes: {},
  free: false,
  answers: false,
  ...extra,
} as CatalogEntry);

describe('displayTitle: the class goes, the rest stays', () => {
  it.each([
    ['Tabla sutei (clasa I)', 'Tabla sutei'],
    ['Ordonează numerele până la 20 (clasa a II-a)', 'Ordonează numerele până la 20'],
    ['Pare și impare (clasa I, pare 1–10)', 'Pare și impare (pare 1–10)'],
    ['Lipește silabele (clasa pregătitoare, 3 silabe)', 'Lipește silabele (3 silabe)'],
    ['Scrie numerele care… (până la 20) (clasa I)', 'Scrie numerele care… (până la 20)'],
    ['Calculează și colorează: clasa I, rezultate până la 20', 'Calculează și colorează: rezultate până la 20'],
    ['Labirint (grădiniță)', 'Labirint'],
    ['Evaluare la grădiniță', 'Evaluare la grădiniță'],
    ['Litera A', 'Litera A'],
    ['Numerele până la 1000 (sute, zeci, unități)', 'Numerele până la 1000 (sute, zeci, unități)'],
  ])('%s → %s', (raw, shown) => expect(displayTitle(raw)).toBe(shown));
});

describe('splitTitle: the exercise and what this sheet of it is', () => {
  it.each([
    ['Ordonează numerele până la 31 (clasa I)', 'Ordonează numerele', 'până la 31'],
    ['Pare și impare (clasa I, sortează până la 20)', 'Pare și impare', 'sortează până la 20'],
    ['Scrie numerele care… (până la 100) (clasa I)', 'Scrie numerele care…', 'până la 100'],
    ['Zeci și unități: numără bețișoarele (clasa I)', 'Zeci și unități', 'numără bețișoarele'],
    ['Găsește litera „ș” în cuvinte (clasa I)', 'Găsește litera în cuvinte', 'ș'],
    ['Sunetul de la început: B', 'Sunetul de la început', 'B'],
    ['Litera Ț', 'Litera', 'Ț'],
    ['Cifra 7', 'Cifra', '7'],
    ['Axa numerelor până la 100 (clasa I)', 'Axa numerelor', 'până la 100'],
  ])('%s', (title, base, label) => expect(splitTitle(title)).toEqual({ base, label }));
  it('a title with nothing to cut is its own exercise', () => {
    expect(splitTitle('Tabla sutei (clasa I)')).toBeNull();
    expect(splitTitle('Compară numerele')).toBeNull();
  });
});

describe('rangeOf', () => {
  it.each([
    ['Ordonează numerele până la 31 (clasa I)', 31],
    ['Pare și impare (clasa I, pare 1–10)', 10],
    ['Tabelul numerelor de la 1 la 30 (clasa I)', 30],
    ['Tabla sutei (clasa I)', 100],
    ['Compară numerele', undefined],
  ])('%s → %s', (title, n) => expect(rangeOf(title)).toBe(n));
});

describe('sheetRows', () => {
  it('siblings share a row, with a chip each, by range; a sheet alone keeps its whole title', () => {
    const rows = sheetRows([
      entry('a', 'Ordonează numerele până la 100 (clasa I)'),
      entry('b', 'Compară numerele'),
      entry('c', 'Ordonează numerele până la 20 (clasa I)'),
      entry('d', 'Ordonează numerele până la 31 (clasa I)'),
      entry('e', 'Axa numerelor până la 20 (clasa I)'),
    ]);
    expect(rows.map((r) => r.title)).toEqual(['Compară numerele', 'Axa numerelor până la 20', 'Ordonează numerele']);
    const ord = rows[2];
    expect(ord.lead).toBe('până la');
    expect(ord.members.map((m) => [m.entry.id, m.label])).toEqual([['c', '20'], ['d', '31'], ['a', '100']]);
    expect(sheetsIn(rows)).toBe(5);
  });

  it('other groups of the generator, other classes (no class chosen) or twin chips: no shared row', () => {
    const twoClasses = sheetRows([entry('a', 'Litera A', { levels: ['CP'] }), entry('b', 'Litera B', { levels: ['I'] })]);
    expect(twoClasses.map((r) => r.members.length)).toEqual([1, 1]);
    expect(sheetRows([entry('a', 'Litera A', { levels: ['CP', 'I'] }), entry('b', 'Litera B', { levels: ['I'] })], { level: 'I' })).toHaveLength(1);
    expect(sheetRows([entry('a', 'Litera A', { family: 'x' }), entry('b', 'Litera B', { family: 'y' })])).toHaveLength(2);
    expect(sheetRows([entry('a', 'Joc (1)'), entry('b', 'Joc: 1')])).toHaveLength(2);
  });

  it('a sheet titled as its numbered siblings is their „1”', () => {
    const rows = sheetRows([entry('b', 'Ce se întâmplă cu apa? (3)'), entry('a', 'Ce se întâmplă cu apa?'), entry('c', 'Ce se întâmplă cu apa? (2)')]);
    expect(rows).toHaveLength(1);
    expect(rows[0].members.map((m) => m.label)).toEqual(['1', '2', '3']);
  });

  it('a search keeps the order it found the sheets in', () => {
    const rows = sheetRows([entry('x', 'Tabla sutei'), entry('a', 'Litera A'), entry('b', 'Litera B'), entry('y', 'Adunări')], { order: 'found' });
    expect(rows.map((r) => r.title)).toEqual(['Tabla sutei', 'Litera', 'Adunări']);
  });

  it('clasa I, „Numerele: numărare, comparare, șiruri”: 22 sheets in 12 rows, in the teaching order', () => {
    const c = chapterPage('clasa-1', 'numerele-numarare-comparare-siruri')!;
    const rows = sheetRows(c.entries, { level: c.level });
    expect(sheetsIn(rows)).toBe(c.entries.length);
    const shown = rows.map((r) => (r.members.length > 1 ? `${r.title} [${[r.lead, r.members.map((m) => m.label).join(' | ')].filter(Boolean).join(' ')}]` : r.title));
    expect(shown).toEqual([
      'Compară numerele',
      'Completează șirul',
      'Vecinii numărului',
      'Zeci și unități [numără bețișoarele | formează numărul]',
      'Pare și impare [pare 1–10 | șiruri până la 20 | pare 1–20 | sortează până la 20]',
      'Axa numerelor [până la 20 | 100]',
      'Comparări cu alegere [până la 20 | 100]',
      'Ordonează numerele [până la 20 | 31 | 100]',
      'Scrie numerele care… [până la 20 | 31 | 100]',
      'Tabelul numerelor de la 1 la 30',
      'Numerele scrise cu litere până la 100',
      'Tabla sutei',
    ]);
  });

  it('every chapter: every sheet once, no shown title with a class in it, no row of one chip', () => {
    for (const c of chapterPages()) {
      const rows = sheetRows(c.entries, { level: c.level });
      const ids = rows.flatMap((r) => r.members.map((m) => m.entry.id));
      expect(ids.sort(), c.path).toEqual(c.entries.map((e) => e.id).sort());
      for (const r of rows) {
        expect(r.title, c.path).not.toMatch(/\((clasa|grădiniță)/);
        if (r.members.length > 1) for (const m of r.members) expect(m.label.trim(), `${c.path} ${r.title}`).not.toBe('');
      }
    }
  });
});
