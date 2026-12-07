import { describe, expect, it } from 'vitest';
import type { Pt } from '@/lib/glyphs/types';
import { makeRng } from '@/lib/games/rng';
import { resample, scoreLetter, scoreStroke, strokeAccepted, type TraceTolerance } from '@/lib/games/trace-score';
import { TRACE_DIGITS, TRACE_LOWER, TRACE_UPPER, traceLetter } from '@/lib/games/trace-targets';
import { CLOSE_SOUNDS, SYLLABLE_WORDS, VOWELS, isVowel, oddRound, syllableRound, traceRound, vowelGrid, vowelRound } from '@/lib/games/rounds';
import { GAMES, GAME_GROUPS, gamesOf, levelsOf } from '@/lib/games/catalog';
import { PHONO_WORDS } from '@/lib/worksheet/phonology';

const TOL: TraceTolerance = { good: 6, bad: 20 };
const targetsOf = (ch: string) => traceLetter(ch)!.targets.map((t) => t.points);

/** A hand that wobbles a little (deterministic): every point moved up to `amp` units. */
function wobble(pts: Pt[], amp: number, seed = 1): Pt[] {
  const rng = makeRng(seed);
  return resample(pts, 3).map((p) => ({ x: p.x + (rng() * 2 - 1) * amp, y: p.y + (rng() * 2 - 1) * amp }));
}

describe('precision of a traced stroke', () => {
  it('a perfect path scores about 100, for every letter and digit', () => {
    for (const ch of [...TRACE_UPPER, ...TRACE_LOWER, ...TRACE_DIGITS]) {
      const targets = targetsOf(ch);
      const s = scoreLetter(targets, targets, TOL);
      expect(s.precision, ch).toBeGreaterThanOrEqual(98);
    }
  });

  it('a slightly shaky but faithful path still scores high', () => {
    for (const ch of ['A', 'O', 'S', 'm', '8']) {
      const targets = targetsOf(ch);
      const s = scoreLetter(targets, targets.map((t, i) => (t.length < 2 ? t : wobble(t, 4, i + 1))), TOL);
      expect(s.precision, ch).toBeGreaterThanOrEqual(85);
    }
  });

  it('the reversed direction is penalised', () => {
    for (const ch of ['A', 'L', 'O', 'C', 'S', '2']) {
      const t = targetsOf(ch)[0];
      const right = scoreStroke(t, t, TOL);
      const back = scoreStroke(t, [...t].reverse(), TOL);
      expect(back.direction, ch).toBeLessThan(0.2);
      expect(back.precision, ch).toBeLessThanOrEqual(40);
      expect(right.precision - back.precision, ch).toBeGreaterThan(55);
      expect(strokeAccepted(back, 1), ch).toBe(false);
    }
  });

  it('the wrong stroke order is penalised', () => {
    for (const ch of ['T', 'H', 'E', 'A', '4']) {
      const t = targetsOf(ch);
      const swapped = [t[1], t[0], ...t.slice(2)];
      const s = scoreLetter(t, swapped, TOL);
      expect(s.precision, ch).toBeLessThan(55);
      expect(strokeAccepted(s.strokes[0], 1), ch).toBe(false);
    }
  });

  it('a random scribble scores low', () => {
    const rng = makeRng(7);
    for (const ch of ['A', 'B', 'O', 'M']) {
      const t = targetsOf(ch);
      const scribble = t.map(() => Array.from({ length: 40 }, () => ({ x: rng() * 100 - 10, y: rng() * 110 - 5 })));
      expect(scoreLetter(t, scribble, TOL).precision, ch).toBeLessThan(35);
    }
  });

  it('half a line covers about half and is not accepted', () => {
    const t = targetsOf('I')[0];
    const half = t.length === 2 ? [t[0], { x: (t[0].x + t[1].x) / 2, y: (t[0].y + t[1].y) / 2 }] : t.slice(0, t.length / 2);
    const s = scoreStroke(t, half, TOL);
    expect(s.coverage).toBeGreaterThan(0.4);
    expect(s.coverage).toBeLessThan(0.7);
    expect(strokeAccepted(s, 1)).toBe(false);
  });

  it('the dot of i is a tap near the dot', () => {
    const t = targetsOf('i');
    expect(t).toHaveLength(2);
    const dot = t[1][0];
    expect(scoreStroke(t[1], [dot], TOL).precision).toBe(100);
    expect(scoreStroke(t[1], [{ x: dot.x + 60, y: dot.y }], TOL).precision).toBe(0);
  });

  it('the targets follow the sheets: order, start, numbers', () => {
    const a = traceLetter('A')!;
    expect(a.targets.map((t) => t.number)).toEqual([1, 2, 3]);
    // A: up from the bottom left to the apex first
    expect(a.targets[0].points[0]).toEqual({ x: 0, y: 100 });
    expect(a.targets[0].points.at(-1)).toEqual({ x: 40, y: 0 });
    // the breve of Ă is its last stroke, a mark
    const breve = traceLetter('Ă')!.targets.at(-1)!;
    expect(breve.mark).toBe(true);
    expect(breve.number).toBe(4);
  });
});

describe('syllables', () => {
  it('a sample is split as DOOM 3 does', () => {
    const want: Record<string, string> = {
      casă: 'ca-să', lună: 'lu-nă', tobă: 'to-bă', delfin: 'del-fin', carte: 'car-te', balon: 'ba-lon', capră: 'ca-pră', riglă: 'ri-glă',
      pisică: 'pi-si-că', banană: 'ba-na-nă', castravete: 'cas-tra-ve-te', umbrelă: 'um-bre-lă', înghețată: 'în-ghe-ța-tă', rechin: 're-chin',
      televizor: 'te-le-vi-zor', dovleac: 'do-vleac', avion: 'a-vi-on', fluture: 'flu-tu-re',
    };
    for (const [word, split] of Object.entries(want)) {
      const w = PHONO_WORDS.find((p) => p.word === word);
      expect(w, word).toBeDefined();
      expect(w!.syllables.join('-'), word).toBe(split);
    }
  });

  it('every level has enough words, and each word joins back exactly', () => {
    for (const level of [1, 2, 3] as const) {
      expect(SYLLABLE_WORDS[level].length, `level ${level}`).toBeGreaterThanOrEqual(8);
      for (const w of SYLLABLE_WORDS[level]) expect(w.syllables.join('')).toBe(w.word);
    }
    expect(SYLLABLE_WORDS[1].every((w) => w.syllables.length === 2 && w.syllables.every((s) => s.length <= 2))).toBe(true);
    expect(SYLLABLE_WORDS[2].every((w) => w.syllables.length === 2 && w.syllables.some((s) => s.length > 2))).toBe(true);
    expect(SYLLABLE_WORDS[3].every((w) => w.syllables.length >= 3 && w.syllables.length <= 4)).toBe(true);
  });

  it('the tiles are the syllables, never already in order', () => {
    for (let seed = 1; seed < 40; seed++) {
      for (const level of [1, 2, 3] as const) {
        for (const item of syllableRound(level, seed)) {
          expect([...item.tiles].sort()).toEqual([...item.syllables].sort());
          expect(item.tiles.join('|')).not.toBe(item.syllables.join('|'));
        }
      }
    }
  });
});

describe('rounds are decided by the seed', () => {
  it('the same seed gives the same round, another seed another one', () => {
    for (const level of [1, 2, 3] as const) {
      expect(syllableRound(level, 42)).toEqual(syllableRound(level, 42));
      expect(vowelRound(level, 42)).toEqual(vowelRound(level, 42));
      expect(vowelGrid(level, 42)).toEqual(vowelGrid(level, 42));
      expect(oddRound(level, 42)).toEqual(oddRound(level, 42));
      expect(syllableRound(level, 42)).not.toEqual(syllableRound(level, 43));
      expect(oddRound(level, 42)).not.toEqual(oddRound(level, 43));
    }
    expect(traceRound(['A', 'B', 'C', 'D', 'E', 'F', 'G'], 5)).toEqual(traceRound(['A', 'B', 'C', 'D', 'E', 'F', 'G'], 5));
  });

  it('rounds have 5–8 items', () => {
    expect(syllableRound(1, 1)).toHaveLength(6);
    expect(oddRound(2, 1)).toHaveLength(6);
    expect(traceRound(['A'], 1)).toEqual(['A', 'A', 'A', 'A', 'A']);
    expect(traceRound(['A', 'B'], 1)).toEqual(['A', 'B', 'A', 'B', 'A']);
    for (const level of [1, 2, 3] as const) {
      const vowels = vowelRound(level, 3).filter((l) => l.vowel).length;
      expect(vowels).toBeGreaterThanOrEqual(5);
      expect(vowels).toBeLessThanOrEqual(8);
    }
  });

  it('falling letters: vowels are the Romanian ones, capitals only at level 3, a vowel first', () => {
    expect(VOWELS).toEqual(['a', 'ă', 'â', 'e', 'i', 'î', 'o', 'u']);
    for (let seed = 1; seed < 30; seed++) {
      for (const level of [1, 2, 3] as const) {
        const r = vowelRound(level, seed);
        expect(r[0].vowel).toBe(true);
        for (const l of r) {
          expect(isVowel(l.ch)).toBe(l.vowel);
          expect(l.x).toBeGreaterThan(0);
          expect(l.x).toBeLessThan(1);
          if (level < 3) expect(l.ch).toBe(l.ch.toLowerCase());
        }
      }
    }
  });

  it('the odd one out: three share the first sound, one does not', () => {
    for (let seed = 1; seed < 60; seed++) {
      for (const level of [1, 2, 3] as const) {
        for (const item of oddRound(level, seed)) {
          expect(item.options).toHaveLength(4);
          expect(new Set(item.options.map((o) => o.word)).size).toBe(4);
          item.options.forEach((o, i) => (i === item.odd ? expect(o.initial).not.toBe(item.initial) : expect(o.initial).toBe(item.initial)));
          const odd = item.options[item.odd].initial;
          if (level === 3) expect(CLOSE_SOUNDS[item.initial]).toContain(odd);
          else expect(CLOSE_SOUNDS[item.initial] ?? []).not.toContain(odd);
        }
      }
    }
  });
});

describe('catalogue', () => {
  it('the hub is in the menu („Pentru clasă”), the footer and the sitemap, with every game', async () => {
    const { navHrefs, PAGE_NAMES } = await import('@/components/layout/nav-items');
    const { FOOTER_LINKS } = await import('@/components/layout/footer');
    const sitemap = (await import('@/app/sitemap')).default;
    expect(PAGE_NAMES['/joaca']).toBe('Jocuri pe ecran');
    expect(navHrefs()).toContain('/joaca');
    expect(FOOTER_LINKS).toContain('/joaca');
    const urls = sitemap().map((e) => e.url);
    for (const p of ['/joaca', ...GAMES.map((g) => `/joaca/${g.slug}`)]) expect(urls.some((u) => u.endsWith(p)), p).toBe(true);
  });

  it('eleven games in three groups, three levels each (sudoku a fourth, easier one first), Romanian titles with diacritics', () => {
    expect(GAMES.map((g) => g.slug)).toEqual(['traseaza', 'vocale', 'memorie', 'scrie', 'silabe', 'desparte', 'intrusul', 'rime', 'propozitia', 'ceasul', 'sudoku']);
    expect(GAME_GROUPS.map((g) => g.id)).toEqual(['litere', 'sunete', 'logica']);
    expect(GAME_GROUPS.flatMap((g) => gamesOf(g.id))).toEqual([...GAMES]);
    for (const g of GAMES) {
      expect(Object.keys(g.levels)).toEqual(g.slug === 'sudoku' ? ['0', '1', '2', '3'] : ['1', '2', '3']);
      expect(levelsOf(g)).toEqual(g.slug === 'sudoku' ? [0, 1, 2, 3] : [1, 2, 3]);
      expect(`${g.metaTitle} · Liniatura`.length).toBeLessThanOrEqual(60);
      expect(g.metaDescription.length).toBeLessThanOrEqual(155);
      expect(g.metaDescription.length).toBeGreaterThan(50);
      expect(`${g.title} ${g.text} ${g.howTo}`).not.toMatch(/[şţŞŢ]/);
    }
  });
});
