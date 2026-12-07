import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import { MAX_PACK_ITEMS, sanitizePackItems, usePackStore } from '@/stores/pack-store';
import { buildPackPages, packSheetConfig } from '@/lib/pack/assemble';
import { packItemTitle } from '@/lib/pack/title';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { createPagesPdf } from '@/lib/pdf/generate-pdf';
import type { PageOps } from '@/lib/glyphs/types';

const letters: WorksheetConfig = { ...DEFAULT_CONFIG, selectedItems: ['A', 'B'] };
const math: WorksheetConfig = { ...DEFAULT_CONFIG, category: 'math', selectedItems: ['add'], mathRange: 20 };
const game: WorksheetConfig = { ...DEFAULT_CONFIG, category: 'games', selectedItems: ['find:A', 'dots:star'] };
const a5: WorksheetConfig = { ...DEFAULT_CONFIG, selectedItems: ['C'], pageSize: 'a5', orientation: 'landscape' };

const store = () => usePackStore.getState();
const texts = (page: PageOps) => page.ops.flatMap((o) => (o.t === 'text' ? [o.text] : []));
const hasName = (page: PageOps, name: string) => texts(page).some((t) => t.includes(name));
/** Each page as a comparable string (what is drawn, where). */
const sig = (pages: PageOps[]) => pages.map((p) => JSON.stringify(p));

beforeEach(() => usePackStore.setState({ items: [], childName: '' }));

describe('pack store', () => {
  it('adds, refuses the same sheet twice, reorders and removes', () => {
    expect(store().add({ title: 'Litere', pages: 1, config: letters })).toBe('added');
    expect(store().add({ title: 'Mate', pages: 2, config: math })).toBe('added');
    expect(store().add({ title: 'Litere din nou', pages: 1, config: { ...letters } })).toBe('duplicate');
    expect(store().items.map((i) => i.title)).toEqual(['Litere', 'Mate']);
    const [first, second] = store().items;
    store().move(second.id, -1);
    expect(store().items.map((i) => i.id)).toEqual([second.id, first.id]);
    // past the ends: nothing moves
    store().move(second.id, -1);
    store().move(first.id, 1);
    expect(store().items.map((i) => i.id)).toEqual([second.id, first.id]);
    store().remove(second.id);
    expect(store().items.map((i) => i.title)).toEqual(['Litere']);
  });

  it('never keeps a child name inside an item', () => {
    store().add({ title: 'Litere', pages: 1, config: { ...letters, childName: 'Ana' } });
    expect(store().items[0].config.childName).toBe('');
  });

  it(`holds at most ${MAX_PACK_ITEMS} sheets`, () => {
    for (let n = 0; n < MAX_PACK_ITEMS; n++) expect(store().add({ title: `F${n}`, pages: 1, config: { ...letters, mathSeed: n + 1 } })).toBe('added');
    expect(store().add({ title: 'one more', pages: 1, config: math })).toBe('full');
    expect(store().items).toHaveLength(MAX_PACK_ITEMS);
  });
});

describe('pack read back from storage', () => {
  let data: Record<string, string> = {};
  beforeEach(() => {
    data = {};
    vi.stubGlobal('window', { localStorage: { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v), removeItem: (k: string) => void delete data[k] } });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('checks every item: broken ones are dropped, the rest sanitized, names emptied', async () => {
    data['wizlearner-pack'] = JSON.stringify({
      version: 1,
      state: {
        childName: 'Ana   Maria',
        items: [
          null,
          { id: 'x1', title: 'Bun', pages: 2, config: { ...letters, childName: 'Ana', fontStyle: 'nope', selectedItems: ['A', 'add', 7] } },
          { id: 'x2', title: 'Gol', pages: 1, config: { category: 'math', selectedItems: [] } },
          { id: 'x1', title: '', pages: -4, config: math },
          'text',
        ],
      },
    });
    await usePackStore.persist.rehydrate();
    const { items, childName } = store();
    expect(items.map((i) => i.title)).toEqual(['Bun', 'Fișă']);
    expect(items[0].config.selectedItems).toEqual(['A']);
    expect(items[0].config.fontStyle).toBe(DEFAULT_CONFIG.fontStyle);
    expect(items[0].config.childName).toBe('');
    expect(items[1].pages).toBe(1);
    // ids stay unique
    expect(new Set(items.map((i) => i.id)).size).toBe(2);
    expect(childName).toBe('Ana Maria');
  });

  it('survives anything in storage', async () => {
    for (const raw of ['nonsense', JSON.stringify({ state: null, version: 1 }), JSON.stringify({ state: { items: 'x' }, version: 0 })]) {
      data['wizlearner-pack'] = raw;
      await usePackStore.persist.rehydrate();
      expect(Array.isArray(store().items)).toBe(true);
    }
    expect(sanitizePackItems(Array.from({ length: 50 }, (_, n) => ({ title: 'F', pages: 1, config: { ...letters, mathSeed: n + 1 } })))).toHaveLength(MAX_PACK_ITEMS);
  });
});

describe('pack assembly', () => {
  const configs = [letters, math, game];

  it('puts each sheet’s own pages one after another, in the pack’s order', () => {
    const alone = configs.map((c) => buildWorksheetPages(c, 'full'));
    const { pages, perItem, perChild } = buildPackPages(configs, 'full');
    expect(perItem).toEqual(alone.map((p) => p.length));
    expect(perChild).toEqual([pages.length]);
    // the very pages each sheet has alone (its output does not change in a pack)
    expect(sig(pages)).toEqual(sig(alone.flat()));
    const reversed = buildPackPages([...configs].reverse(), 'full');
    expect(sig(reversed.pages)).toEqual(sig([...alone].reverse().flat()));
  });

  it('prints the pack’s name on every sheet', () => {
    const { pages, perItem } = buildPackPages(configs, 'full', ['Ana Maria']);
    let at = 0;
    for (const n of perItem) {
      // the first page of every sheet carries the name
      expect(hasName(pages[at], 'Ana Maria')).toBe(true);
      at += n;
    }
    // and nowhere without one
    expect(buildPackPages(configs, 'full').pages.some((p) => hasName(p, 'Ana Maria'))).toBe(false);
    expect(packSheetConfig(letters, '  Ana   Maria ').childName).toBe('Ana Maria');
  });

  it('a group: the whole pack per child, in order, each with their name', () => {
    const names = ['Ana', 'Mihai', 'Ioana'];
    const one = buildPackPages(configs, 'full');
    const { pages, perChild, perItem } = buildPackPages(configs, 'full', names);
    expect(perChild).toEqual([one.pages.length, one.pages.length, one.pages.length]);
    expect(pages).toHaveLength(3 * one.pages.length);
    names.forEach((name, c) => {
      const copy = pages.slice(c * one.pages.length, (c + 1) * one.pages.length);
      let at = 0;
      for (const n of perItem) {
        expect(hasName(copy[at], name)).toBe(true);
        for (const other of names.filter((x) => x !== name)) expect(copy.some((p) => hasName(p, other))).toBe(false);
        at += n;
      }
    });
  });

  it('one PDF: as many pages as the pack, each page in its own size', () => {
    const configs2 = [letters, a5, math];
    const { pages } = buildPackPages(configs2, 'full', ['Ana']);
    const doc = createPagesPdf(pages, null);
    expect(doc.getNumberOfPages()).toBe(pages.length);
    const sizes = Array.from({ length: doc.getNumberOfPages() }, (_, i) => {
      const box = doc.getPageInfo(i + 1).pageContext.mediaBox;
      return Math.round(((box.topRightX - box.bottomLeftX) / 72) * 25.4);
    });
    expect(sizes).toEqual(pages.map((p) => Math.round(p.width)));
    // the A5 landscape sheet is wider than it is tall
    const a5Page = pages[buildWorksheetPages(letters, 'full').length];
    expect(a5Page.width).toBeGreaterThan(a5Page.height);
    const group = buildPackPages(configs2, 'full', ['Ana', 'Mihai', 'Ioana']);
    expect(createPagesPdf(group.pages, null).getNumberOfPages()).toBe(3 * pages.length);
  });

  it('a short title that tells the sheets apart, without the name', () => {
    expect(packItemTitle(letters)).toBe('Litere: A, B — tipar');
    expect(packItemTitle({ ...letters, script: 'cursive' })).toBe('Litere: A, B — de mână');
    expect(packItemTitle(math)).toBe('Matematică: Adunări — 0–20');
    expect(packItemTitle({ ...math, mathRange: undefined })).toBe('Matematică: Adunări — 0–10');
    expect(packItemTitle({ ...math, selectedItems: ['clock'] })).toBe('Matematică: Cât este ceasul?');
    expect(packItemTitle(game)).toMatch(/^Joc: /);
    expect(packItemTitle({ ...letters, customWords: ['Ana'], childName: 'Ana' })).not.toContain('Ana');
  });

  it('a title never cuts the list silently: a run of digits is a range, a long list says how many', () => {
    const digits = (items: string[]) => packItemTitle({ ...DEFAULT_CONFIG, category: 'numbers', selectedItems: items });
    // seven digits chosen in any order: the range, not „1, 2, 3, 4, 5”
    expect(digits(['3', '1', '2', '7', '5', '4', '6'])).toBe('Cifre: 1–7');
    expect(digits(['10', '2', '9'])).toBe('Cifre: 2, 9, 10');
    expect(digits(['0', '2', '4', '6', '8', '10', '12'])).toBe('Cifre: 0, 2, 4 … (7)');
    expect(digits(['5', '3'])).toBe('Cifre: 3, 5');
    // letters in the order of the Romanian alphabet, whatever the order they were clicked in
    const abc = (items: string[], extra: Partial<WorksheetConfig> = {}) => packItemTitle({ ...DEFAULT_CONFIG, selectedItems: items, ...extra });
    expect(abc(['C', 'A', 'B'])).toBe('Litere: A, B, C — tipar');
    expect(abc(['Ș', 'S', 'T', 'Ț', 'Â'])).toBe('Litere: Â, S, Ș, T, Ț — tipar');
    expect(abc(['B', 'Ă', 'A', 'Î', 'I', 'Â', 'C'])).toBe('Litere: A, Ă, Â … (7) — tipar');
    expect(abc(['ț', 'ș', 'î', 'â', 'ă', 'a'], { letterMode: 'lowercase' })).toBe('Litere: a, ă, â … (6) — tipar');
    // the words come after the letters, in their own order
    expect(abc(['B', 'A'], { customWords: ['MAMA'] })).toBe('Litere: A, B, MAMA — tipar');
    // shapes by name, in the order of the picker
    expect(packItemTitle({ ...DEFAULT_CONFIG, category: 'shapes', selectedItems: ['triangle', 'circle'] })).toBe('Forme: cerc, triunghi');
  });
});
