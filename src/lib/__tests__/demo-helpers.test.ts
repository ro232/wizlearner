import { afterEach, describe, expect, it, vi } from 'vitest';
import { PREFILL_MAX, namePrefillHref, readNamePrefill, sanitizePrefillName } from '@/lib/name-prefill';
import { debounce } from '@/lib/debounce';
import { demoNameSheet, nameSheetConfig } from '@/lib/name-sheet';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { FREE_GROUP_LIMIT, groupSheetCount } from '@/lib/access';

describe('name prefill (home demo → /nume)', () => {
  it('keeps names with diacritics, hyphens and apostrophes', () => {
    expect(sanitizePrefillName('Ștefan')).toBe('Ștefan');
    expect(sanitizePrefillName('  Maria-Ioana   Popescu ')).toBe('Maria-Ioana Popescu');
    expect(sanitizePrefillName("D'Artagnan")).toBe("D'Artagnan");
    // decomposed diacritics are composed (the engine draws the composed letters)
    expect(sanitizePrefillName('Ștefan')).toBe('Ștefan');
  });

  it('drops markup, digits, symbols and control characters, and caps the length', () => {
    expect(sanitizePrefillName('<script>alert(1)</script>')).toBe('scriptalertscript');
    expect(sanitizePrefillName('Ana\u0000\n<b>')).toBe('Ana b');
    expect(sanitizePrefillName('Ana 123 @x.ro')).toBe('Ana x.ro');
    expect(sanitizePrefillName('a'.repeat(80))).toHaveLength(PREFILL_MAX);
    expect(sanitizePrefillName(42)).toBe('');
    expect(sanitizePrefillName(null)).toBe('');
  });

  it('puts the name in the fragment (never sent to the server) and reads it back', () => {
    expect(namePrefillHref('Ștefan Ion')).toBe('/nume#nume=%C8%98tefan%20Ion');
    expect(namePrefillHref('   ')).toBe('/nume');
    expect(namePrefillHref('123')).toBe('/nume');
    expect(readNamePrefill('#nume=%C8%98tefan%20Ion')).toBe('Ștefan Ion');
    expect(readNamePrefill(new URL(`https://x.ro${namePrefillHref('Maria-Ioana')}`).hash)).toBe('Maria-Ioana');
  });

  it('reads nothing harmful from a crafted address', () => {
    expect(readNamePrefill('')).toBe('');
    expect(readNamePrefill('#')).toBe('');
    expect(readNamePrefill('#altceva=1')).toBe('');
    // a broken escape does not throw; only letters survive
    expect(readNamePrefill('#nume=%E0%A4%A')).toMatch(/^[\p{L} ]*$/u);
    expect(readNamePrefill('#nume=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E')).toBe('img srcx onerroralert');
  });
});

describe('debounce', () => {
  afterEach(() => vi.useRealTimers());

  it('runs once, with the last value, after the calls stop', () => {
    vi.useFakeTimers();
    const seen: string[] = [];
    const d = debounce((v: string) => seen.push(v), 250);
    d.call('M');
    vi.advanceTimersByTime(200);
    d.call('Ma');
    vi.advanceTimersByTime(200);
    d.call('Mar');
    expect(seen).toEqual([]);
    vi.advanceTimersByTime(250);
    expect(seen).toEqual(['Mar']);
  });

  it('cancel drops the pending call', () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const d = debounce(fn, 250);
    d.call(1);
    d.cancel();
    vi.advanceTimersByTime(1000);
    expect(fn).not.toHaveBeenCalled();
  });
});

describe('the demo makes the sheets of /nume and /grupa', () => {
  it('the name sheet is the /nume default (first letter capital, print letters, the name filling the page)', () => {
    const c = demoNameSheet('Maria');
    expect(c).toEqual(nameSheetConfig({ name: 'Maria', mode: 'paired', script: 'print', withLetters: true }));
    expect(c).toMatchObject({ letterMode: 'paired', script: 'print', childName: 'Maria', customWords: ['Maria'], selectedItems: [], fillPage: true });
    // the other modes keep the letters of the name in front
    expect(nameSheetConfig({ name: 'Ana', mode: 'uppercase', script: 'print', withLetters: true }).selectedItems).toEqual(['A', 'N']);
  });

  it('the name is printed once in the header: on the „Nume:” line, not again in the title', () => {
    const [page] = buildWorksheetPages(demoNameSheet('Maria'), 'full');
    const header = page.ops.flatMap((o) => (o.t === 'text' && o.y < 30 ? [o.text] : []));
    expect(header.filter((t) => t.includes('Maria'))).toEqual(['Nume: Maria     Data: ____________']);
    expect(header).toContain('Numele meu');
  });

  it('the group follows the free limit of /grupa', () => {
    expect(groupSheetCount('free', 10)).toBe(FREE_GROUP_LIMIT);
    expect(groupSheetCount('free', 2)).toBe(2);
    expect(groupSheetCount('full', 10)).toBe(10);
    expect(groupSheetCount('starter', 10)).toBe(10);
  });
});

describe('the demo hands its list to /grupa as the page’s own draft', () => {
  it('without a draft: a first visit’s defaults with the names', async () => {
    const { draftWithNames, parseGroupDraft } = await import('@/lib/saved-groups');
    const d = draftWithNames(null, 'Ana\nȘtefan\nMaria');
    expect(d).toMatchObject({ namesText: 'Ana\nȘtefan\nMaria', groupId: '', week: null, writtenInWeek: null, withFind: false, letterMode: 'uppercase' });
    // what /grupa reads back is the same
    expect(parseGroupDraft(JSON.stringify(d))).toEqual(d);
  });

  it('keeps the settings of a draft already there, as a new unsaved list', async () => {
    const { draftWithNames } = await import('@/lib/saved-groups');
    const old = draftWithNames(null, 'Vechi');
    const mine = { ...old, groupId: 'g1', groupName: 'Grupa mare', levels: { Vechi: 'advanced' as const }, script: 'cursive' as const, week: 12, writtenInWeek: 14, withFind: true };
    const d = draftWithNames(mine, 'Ana\nLuca');
    // the same pages as the demo: one sheet per child, without the extra game pages
    expect(d).toMatchObject({ namesText: 'Ana\nLuca', groupId: '', groupName: '', levels: {}, script: 'cursive', week: 12, writtenInWeek: 14, withFind: false });
  });
});
