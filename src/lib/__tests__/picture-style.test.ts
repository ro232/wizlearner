import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import { flattenOps } from '@/lib/glyphs/geometry';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
import data from '@/lib/hints/icons.json';
import { hasOutlinePicture, iconOps, ICON_CREDIT, ICON_CREDIT_OUTLINE, silhouetteOps } from '@/lib/hints/icons';
import { currentPictureStyle, inColour, pictureStyleOf, withPictureStyle } from '@/lib/hints/picture-style';
import { OUTLINE_GREY, OUTLINE_INK, OUTLINE_PAPER, PEN_MAX_MM, PEN_MIN_MM, outlinePenMm } from '@/lib/hints/outline';
import { COLOUR_SWATCHES, OUTLINE_OVERRIDES } from '@/lib/hints/outline-overrides';
import { sanitizeConfig } from '@/stores/sanitize-config';
import { sanitizePackItems } from '@/stores/pack-store';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { buildWorksheetPages, worksheetSummary } from '@/lib/worksheet/layout';
import { buildPackPages, packSheetConfig } from '@/lib/pack/assemble';
import { buildGroupPages } from '@/lib/worksheet/group';
import { configForSaving } from '@/lib/worksheet/saved';
import { gameKeySections } from '@/lib/worksheet/game-keys';
import { signOps } from '@/lib/worksheet/clr-pages';
import { createHomeworkToken, verifyHomeworkToken } from '@/lib/homework/token';
import { THEMES } from '@/lib/themes';

const icons = (data as { icons: Record<string, { f: string; d: string }[]> }).icons;
const ALL = Object.keys(icons);
const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const outline = (c: WorksheetConfig): WorksheetConfig => ({ ...c, pictureStyle: 'outline' });
const fingerprint = (p: PageOps) => createHash('sha256').update(pageToSvg(p)).digest('hex').slice(0, 16);
const texts = (pages: PageOps[]) => pages.flatMap((p) => flattenOps(p.ops).flatMap((o) => (o.t === 'text' ? [o.text] : [])));
const fills = (ops: DrawOp[]) => new Set(flattenOps(ops).flatMap((o) => ('fill' in o && o.fill && o.t !== 'text' ? [o.fill] : [])));
const strokes = (ops: DrawOp[]) => new Set(flattenOps(ops).flatMap((o) => ('stroke' in o && o.stroke ? [o.stroke] : [])));
const PICTURED = games(['sound:A', 'first:1', 'sort:1', 'sudoku:7', 'sirimg:2', 'diff:1'], { curriculumLevel: 'presc', mathAnswers: true });

describe('„Imaginile”: the setting', () => {
  it('sanitizeConfig keeps only the outline; colour is the field unset', () => {
    expect(sanitizeConfig({ ...DEFAULT_CONFIG, pictureStyle: 'outline' }).pictureStyle).toBe('outline');
    for (const v of ['color', undefined, null, 'Outline', 'contur', 1, true, {}]) expect('pictureStyle' in sanitizeConfig({ ...DEFAULT_CONFIG, pictureStyle: v })).toBe(false);
    expect(sanitizeConfig(DEFAULT_CONFIG)).toEqual(DEFAULT_CONFIG);
  });

  it('the store sets the outline and takes the field away for colour; another category keeps it', () => {
    const { setPictureStyle, setCategory, resetConfig } = useWorksheetStore.getState();
    resetConfig();
    setPictureStyle('outline');
    expect(useWorksheetStore.getState().config.pictureStyle).toBe('outline');
    setCategory('math');
    expect(useWorksheetStore.getState().config.pictureStyle).toBe('outline');
    setPictureStyle('color');
    expect('pictureStyle' in useWorksheetStore.getState().config).toBe(false);
    resetConfig();
  });

  it('carries through saved sheets, pack items and homework links', () => {
    const config = sanitizeConfig(outline(games(['sound:A'], { childName: 'Ana' })));
    expect(configForSaving(config).pictureStyle).toBe('outline');
    const [item] = sanitizePackItems([{ id: 'a', title: 'Sunete', pages: 1, config }]);
    expect(item.config.pictureStyle).toBe('outline');
    const key = Buffer.alloc(32, 7);
    const now = Date.now();
    const res = verifyHomeworkToken(createHomeworkToken({ kind: 'sheet', config, tier: 'full', expiresAt: now + 86_400_000 } as never, key), [key], now);
    expect(res.ok && res.homework.kind === 'sheet' && res.homework.config.pictureStyle).toBe('outline');
  });

  it('pictureStyleOf and withPictureStyle: colour unless asked, the style restored after a build (even one that throws)', () => {
    expect(pictureStyleOf(DEFAULT_CONFIG)).toBe('color');
    expect(pictureStyleOf({ pictureStyle: 'outline' })).toBe('outline');
    expect(pictureStyleOf(null)).toBe('color');
    expect(currentPictureStyle()).toBe('color');
    expect(withPictureStyle('outline', () => currentPictureStyle())).toBe('outline');
    expect(withPictureStyle('outline', () => inColour(() => currentPictureStyle()))).toBe('color');
    expect(withPictureStyle('outline', () => { inColour(() => 0); return currentPictureStyle(); })).toBe('outline');
    expect(() => withPictureStyle('outline', () => { throw new Error('x'); })).toThrow();
    expect(currentPictureStyle()).toBe('color');
  });
});

describe('„Imaginile”: no leak between builds', () => {
  it('the style is colour again after an outline build, and a colour sheet built after it is byte for byte the same', () => {
    const before = buildWorksheetPages(PICTURED, 'full').map(fingerprint);
    const drawn = buildWorksheetPages(outline(PICTURED), 'full');
    expect(currentPictureStyle()).toBe('color');
    expect(drawn.some((p) => hasOutlinePicture(p.ops))).toBe(true);
    expect(buildWorksheetPages(PICTURED, 'full').map(fingerprint)).toEqual(before);
    // the summary of the generator builds once too, and leaves nothing behind
    expect(worksheetSummary(outline(PICTURED), 'full')).toEqual({ pages: drawn.length, pictures: true });
    expect(currentPictureStyle()).toBe('color');
  });

  it('a pack of an outline sheet and a colour sheet: each sheet in its own style', () => {
    const colour = games(['first:1']);
    const { pages, perItem } = buildPackPages([outline(games(['sound:A'])), colour, outline(games(['syl:1']))], 'full', ['Ana', 'Ion']);
    const [a, b] = perItem;
    expect(pages.slice(0, a).every((p) => hasOutlinePicture(p.ops))).toBe(true);
    expect(pages.slice(a, a + b).some((p) => hasOutlinePicture(p.ops))).toBe(false);
    expect(pages.slice(a, a + b).map(fingerprint)).toEqual(buildWorksheetPages(packSheetConfig(colour, 'Ana'), 'full').map(fingerprint));
    expect(currentPictureStyle()).toBe('color');
  });

  it('the group sheets, the printables and the pictures drawn outside a build stay in colour', () => {
    const group = buildGroupPages({ names: ['Ana'], themeId: THEMES[0].id, letters: ['M'], letterMode: 'uppercase', difficulty: 'beginner', withFindPages: true }).pages;
    expect(group.some((p) => hasOutlinePicture(p.ops))).toBe(false);
    expect(hasOutlinePicture(iconOps('🍎', 10, 10, 20))).toBe(false);
  });

  it('the answers of a sheet are built in its style (the daisy of the differences is not „yellow” in outline)', () => {
    // variant 2 of „în parc” swaps the tulip for the (yellow) daisy
    const diff = games(['diff:1', 'diff:3'], { mathAnswers: true, variantSeed: 2 });
    const say = (c: WorksheetConfig) => texts(buildWorksheetPages(c, 'full')).join('\n');
    expect(say(diff)).toContain('O floare galbenă în loc de lalea.');
    expect(say(outline(diff))).not.toContain('galbenă');
    expect(say(outline(diff))).toContain('O altă floare în loc de lalea.');
    // outside a build the answers are the colour ones
    expect(gameKeySections(outline(diff), 'full').flatMap((s) => s.entries).join('\n')).toContain('O floare galbenă');
  });
});

describe('„Imaginile”: the outline pictures', () => {
  const sizes = [6, 12, 20, 32];

  it('every picture of the set: only the paper and the ink (light grey where an override asks), lines of the ink', () => {
    for (const e of ALL) {
      for (const size of sizes) {
        const ops = withPictureStyle('outline', () => iconOps(e, 50, 50, size));
        expect(ops).toHaveLength(1);
        if (COLOUR_SWATCHES.has(e)) {
          expect(hasOutlinePicture(ops), e).toBe(false);
          continue;
        }
        expect(hasOutlinePicture(ops), e).toBe(true);
        const grey = OUTLINE_OVERRIDES[e]?.grey;
        const allowed = new Set([OUTLINE_PAPER, OUTLINE_INK, ...(grey ? [OUTLINE_GREY] : [])]);
        for (const f of fills(ops)) expect(allowed.has(f), `${e} ${size} mm: fill ${f}`).toBe(true);
        for (const s of strokes(ops)) expect(s, `${e} ${size} mm`).toBe(OUTLINE_INK);
        expect(flattenOps(ops).length, `${e} ${size} mm: something is drawn`).toBeGreaterThan(0);
      }
    }
  });

  it('the line is in mm on paper, within its bounds, at any size', () => {
    expect(outlinePenMm(4)).toBe(PEN_MIN_MM);
    expect(outlinePenMm(80)).toBe(PEN_MAX_MM);
    for (const size of sizes) {
      const lines = flattenOps(withPictureStyle('outline', () => iconOps('🍎', 50, 50, size))).flatMap((o) => (o.t === 'path' && o.stroke ? [o.strokeWidth ?? 0] : []));
      expect(lines.length).toBeGreaterThan(0);
      // drawn at twice the pen, half of it hidden under the white fill
      for (const w of lines) expect(w / 2).toBeCloseTo(outlinePenMm(size), 6);
    }
  });

  it('deterministic: the same picture twice is the same drawing', () => {
    for (const e of ['🐝', '🦋', '🍌', '🪴', '🐧']) {
      const once = JSON.stringify(withPictureStyle('outline', () => iconOps(e, 30, 30, 18)));
      expect(JSON.stringify(withPictureStyle('outline', () => iconOps(e, 30, 30, 18)))).toBe(once);
    }
  });

  it('the overrides name pictures of the set and shapes they have', () => {
    for (const [e, o] of Object.entries(OUTLINE_OVERRIDES)) {
      expect(icons[e], e).toBeDefined();
      const n = icons[e].length;
      for (const list of [o.drop, o.solid, o.keep, o.split, Array.isArray(o.grey) ? o.grey : []]) {
        for (const i of list ?? []) expect(Number.isInteger(i) && i >= 0 && i < n, `${e}: shape ${i} of ${n}`).toBe(true);
      }
    }
    for (const e of COLOUR_SWATCHES) expect(icons[e], e).toBeDefined();
  });

  it('the shadows of „Umbre” are not touched', () => {
    const plain = JSON.stringify(silhouetteOps('🐱', 20, 20, 15));
    expect(JSON.stringify(withPictureStyle('outline', () => silhouetteOps('🐱', 20, 20, 15)))).toBe(plain);
  });
});

describe('„Imaginile”: the sheets in outline', () => {
  it('the credit says the outlines are adapted, on the pages with outline pictures only; the colour credit is as it was', () => {
    expect(ICON_CREDIT).toBe('Imagini: Twemoji © Twitter / X Corp. și contribuitorii, licență CC-BY 4.0.');
    expect(ICON_CREDIT_OUTLINE).toContain('variantele în contur sunt adaptate de Liniatura');
    const pages = buildWorksheetPages(outline(PICTURED), 'full');
    for (const p of pages) expect(texts([p]).includes(ICON_CREDIT_OUTLINE)).toBe(hasOutlinePicture(p.ops));
    expect(texts(buildWorksheetPages(PICTURED, 'full'))).not.toContain(ICON_CREDIT_OUTLINE);
    // a sheet without pictures: nothing added, the same pages as in colour
    const plain = { ...DEFAULT_CONFIG, category: 'math' as const, selectedItems: ['add'] };
    expect(buildWorksheetPages(outline(plain), 'full').map(fingerprint)).toEqual(buildWorksheetPages(plain, 'full').map(fingerprint));
    expect(worksheetSummary(plain, 'full').pictures).toBe(false);
    expect(worksheetSummary(PICTURED, 'full').pictures).toBe(true);
  });

  it('what the task asks about by colour stays in colour: road signs, the colours in English, the coloured beads', () => {
    const signs = withPictureStyle('outline', () => [...signOps('⛔', 20, 20, 20), ...signOps('🚸', 20, 20, 20), ...signOps('ban-dog', 20, 20, 20)]);
    expect(hasOutlinePicture(signs)).toBe(false);
    expect(JSON.stringify(signs)).toBe(JSON.stringify([...signOps('⛔', 20, 20, 20), ...signOps('🚸', 20, 20, 20), ...signOps('ban-dog', 20, 20, 20)]));
    const colours = buildWorksheetPages(outline(games(['en:2'], { curriculumLevel: 'II' })), 'full');
    for (const swatch of ['#DD2E44', '#FDCB58', '#55ACEE', '#78B159']) expect(colours.some((p) => fills(p.ops).has(swatch)), swatch).toBe(true);
    const beads = buildWorksheetPages(outline(games(['regular:1'], { curriculumLevel: 'I' })), 'full');
    expect(beads.some((p) => fills(p.ops).has('#DD2E44') && fills(p.ops).has('#55ACEE'))).toBe(true);
  });

  it('the help that asks for the colour of a picture fits an uncoloured one', () => {
    const say = (c: WorksheetConfig) => texts(buildWorksheetPages(c, 'full')).join('\n');
    const sudoku = games(['sudoku:7'], { curriculumLevel: 'presc' });
    expect(say(sudoku)).toContain('Poți și să colorezi căsuța cu culoarea imaginii.');
    expect(say(outline(sudoku))).toContain('Colorează imaginile, apoi căsuțele cu aceleași culori.');
    expect(say(outline(sudoku))).not.toContain('culoarea imaginii');
    const sir = games(['sirimg:2'], { curriculumLevel: 'presc' });
    expect(say(sir)).toContain('Poți să și colorezi căsuța cu culoarea imaginii.');
    expect(say(outline(sir))).toContain('Poți colora imaginile și căsuța cu aceeași culoare.');
  });
});
