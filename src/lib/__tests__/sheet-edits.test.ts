import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { strFromU8, unzlibSync, unzipSync } from 'fflate';
import { Packer } from 'docx';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import { buildWorksheetPages, buildWorksheetSheet } from '@/lib/worksheet/layout';
import { buildPagesDocx, splitPage, type RasterizePage } from '@/lib/glyphs/backends/docx';
import { createPagesPdf } from '@/lib/pdf/generate-pdf';
import type { PageOps } from '@/lib/glyphs/types';
import {
  ADDED_TEXT_COLOR,
  NO_EDITS,
  addText,
  applyEdits,
  canRedo,
  canUndo,
  changeText,
  cleanText,
  commit,
  deleteText,
  downloadPages,
  editCount,
  editableTexts,
  editedPages,
  editsFor,
  exerciseEdited,
  newHistory,
  parseStoredEdits,
  redo,
  removeAdded,
  sheetKey,
  undo,
  updateAdded,
  type AddedText,
  type SheetEdits,
} from '@/lib/editor/sheet-edits';

/**
 * „Editează pe fișă” (lib/editor/sheet-edits.ts): the teacher's edits laid over the generated pages,
 * the pages the preview, the PDF and the Word file all draw.
 */

const MATH_CONFIG = { ...DEFAULT_CONFIG, category: 'math', selectedItems: ['add', 'sub'], mathRange: 20, mathCarry: 'with', mathAnswers: true } as WorksheetConfig;
const math = () => buildWorksheetSheet(MATH_CONFIG, 'full');
const textsOf = (page: PageOps) => editableTexts(page).map((t) => t.op.text);
const findText = (page: PageOps, text: string) => editableTexts(page).find((t) => t.op.text === text)!;

const added = (patch: Partial<AddedText> = {}): AddedText => ({ id: 'n1', page: 0, x: 20, y: 40, size: 4.2, bold: false, color: ADDED_TEXT_COLOR, text: 'Bravo!', ...patch });

const fonts = {
  regular: new Uint8Array(readFileSync('public/fonts/Nunito-Regular.ttf')),
  bold: new Uint8Array(readFileSync('public/fonts/Nunito-Bold.ttf')),
};
const base64 = (b: Uint8Array) => Buffer.from(b).toString('base64');
const PNG_1X1 = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64'));
const rasterize: RasterizePage = async () => PNG_1X1;

/** The content streams of a jsPDF document, inflated (one string per page). */
function pdfStreams(pages: PageOps[]): string[] {
  const bytes = new Uint8Array(createPagesPdf(pages, null).output('arraybuffer'));
  const latin = Buffer.from(bytes).toString('latin1');
  const out: string[] = [];
  const re = /stream\r?\n/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(latin))) {
    const start = m.index + m[0].length;
    const end = latin.indexOf('endstream', start);
    try {
      out.push(strFromU8(unzlibSync(bytes.subarray(start, end))));
    } catch {
      // not a compressed content stream
    }
  }
  return out.filter((s) => / Tj|\bre\b|\bm\b/.test(s));
}

const docxTexts = async (pages: PageOps[]) => {
  const doc = await buildPagesDocx(pages, { rasterize, fonts });
  const xml = strFromU8(unzipSync(new Uint8Array(await Packer.toBuffer(doc)))['word/document.xml']);
  return [...xml.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]);
};

function hasPdftotext(): boolean {
  try {
    execFileSync('pdftotext', ['-v'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

describe('the sheet and its answers pages', () => {
  it('buildWorksheetSheet gives the very pages of buildWorksheetPages, and marks the answers page', () => {
    const sheet = math();
    expect(sheet.pages).toEqual(buildWorksheetPages(MATH_CONFIG, 'full'));
    expect(sheet.answerKey).toEqual([false, false, true]);
    expect(textsOf(sheet.pages[2])[0]).toBe('Răspunsuri');
  });

  it('the editable texts are the ones the Word export keeps as text, numbered in drawing order', () => {
    const page = math().pages[0];
    const texts = editableTexts(page);
    expect(texts.map((t) => t.op)).toEqual(splitPage(page).texts);
    expect(texts.map((t) => t.index)).toEqual(texts.map((_, i) => i));
  });
});

describe('applying edits', () => {
  it('no edits: the very same pages (the PDF of an unedited sheet does not change)', () => {
    const { pages } = math();
    expect(applyEdits(pages, NO_EDITS)).toBe(pages);
    const one = changeText(NO_EDITS, 1, findText(pages[1], '13').index, '14', '13');
    const edited = applyEdits(pages, one);
    expect(edited[0]).toBe(pages[0]);
    expect(edited[2]).toBe(pages[2]);
    expect(edited[1]).not.toBe(pages[1]);
  });

  it('changes a text: the new text where the old one was, the old one gone', () => {
    const { pages } = math();
    const eight = findText(pages[0], '8');
    const edits = changeText(NO_EDITS, 0, eight.index, '6', '8');
    const out = editableTexts(applyEdits(pages, edits)[0]);
    expect(out[eight.index].op).toEqual({ ...eight.op, text: '6' });
    expect(out).toHaveLength(editableTexts(pages[0]).length);
  });

  it('deletes a text, and adds a new one on top of the page', () => {
    const { pages } = math();
    const name = findText(pages[0], 'Nume: ______________     Data: ____________');
    let edits = deleteText(NO_EDITS, 0, name.index);
    edits = addText(edits, added({ text: 'Fișa lui Ștefan', bold: true, size: 5.6 }));
    const out = applyEdits(pages, edits)[0];
    const texts = textsOf(out);
    expect(texts).not.toContain(name.op.text);
    expect(texts[texts.length - 1]).toBe('Fișa lui Ștefan');
    expect(out.ops[out.ops.length - 1]).toEqual({ t: 'text', x: 20, y: 40, text: 'Fișa lui Ștefan', size: 5.6, fill: ADDED_TEXT_COLOR, weight: 'bold', align: 'left' });
    // everything that is not text is left as it was
    expect(splitPage(out).picture).toEqual(splitPage(pages[0]).picture);
  });

  it('a text changed back to the original is no edit; an emptied text is a deleted one', () => {
    let edits = changeText(NO_EDITS, 0, 5, '6', '8');
    expect(editCount(edits)).toBe(1);
    edits = changeText(edits, 0, 5, '8', '8');
    expect(edits.texts).toEqual({});
    edits = changeText(edits, 0, 5, '   ', '8');
    expect(edits.texts['0:5']).toEqual({ deleted: true });
  });

  it('new texts: an empty one is not added; one emptied later goes away; size and weight can change', () => {
    expect(addText(NO_EDITS, added({ text: '  ' }))).toBe(NO_EDITS);
    let edits = addText(NO_EDITS, added());
    edits = updateAdded(edits, 'n1', { size: 7.5, bold: true });
    expect(edits.added[0]).toMatchObject({ size: 7.5, bold: true, text: 'Bravo!' });
    expect(updateAdded(edits, 'n1', { text: '' }).added).toEqual([]);
    expect(removeAdded(edits, 'n1').added).toEqual([]);
  });

  it('keeps Romanian letters, writes ș ț with the comma below, keeps the text on one line', () => {
    expect(cleanText('Şcoala ţării\nîn  ianuarie')).toBe('Școala țării în  ianuarie');
    expect(cleanText('a b\u0007')).toBe('a b');
    const edits = changeText(NO_EDITS, 0, 0, 'Exerciţii şi probleme', 'x');
    expect(edits.texts['0:0'].text).toBe('Exerciții și probleme');
  });

  it('edits of a page that does not exist are ignored', () => {
    const { pages } = math();
    const out = applyEdits(pages, addText(NO_EDITS, added({ page: 9 })));
    expect(out.map(textsOf)).toEqual(pages.map(textsOf));
  });
});

describe('the answers page', () => {
  it('knows when an exercise page was edited (the key may no longer match)', () => {
    const { answerKey } = math();
    expect(exerciseEdited(changeText(NO_EDITS, 2, 5, '1. 16', '1. 15'), answerKey)).toBe(false);
    expect(exerciseEdited(changeText(NO_EDITS, 1, 5, '14', '13'), answerKey)).toBe(true);
    expect([...editedPages(addText(NO_EDITS, added({ page: 2 })))]).toEqual([2]);
  });

  it('the download keeps the answers page unless the teacher leaves it out (never every page)', () => {
    const { pages, answerKey } = math();
    const edits = changeText(NO_EDITS, 0, 5, '6', '8');
    expect(downloadPages(pages, answerKey, edits, false)).toHaveLength(3);
    const dropped = downloadPages(pages, answerKey, edits, true);
    expect(dropped).toHaveLength(2);
    expect(dropped.map((p) => textsOf(p)[0])).toEqual(['Adunări (0–20), cu trecere peste ordin', 'Scăderi (0–20), cu trecere peste ordin']);
    expect(downloadPages([pages[2]], [true], NO_EDITS, true)).toHaveLength(1);
  });
});

describe('undo and redo', () => {
  it('steps back and forth; a new edit clears what could be redone; nothing changed, nothing recorded', () => {
    const a: SheetEdits = changeText(NO_EDITS, 0, 5, '6', '8');
    const b: SheetEdits = deleteText(a, 0, 1);
    let h = commit(commit(newHistory(), a), b);
    expect(h.present).toBe(b);
    expect(canUndo(h)).toBe(true);
    expect(commit(h, { ...b })).toBe(h);
    h = undo(h);
    expect(h.present).toBe(a);
    expect(canRedo(h)).toBe(true);
    h = undo(h);
    expect(h.present).toBe(NO_EDITS);
    expect(undo(h)).toBe(h);
    h = redo(h);
    expect(h.present).toBe(a);
    const c = addText(a, added());
    h = commit(h, c);
    expect(canRedo(h)).toBe(false);
    expect(h.past).toEqual([NO_EDITS, a]);
    expect(redo(h)).toBe(h);
  });
});

describe('edits belong to one exact sheet', () => {
  it('other settings, another variant or another plan: other key, and the edits are dropped', () => {
    const key = sheetKey(MATH_CONFIG, 'full');
    const edits = changeText(NO_EDITS, 0, 5, '6', '8');
    expect(sheetKey({ ...MATH_CONFIG }, 'full')).toBe(key);
    expect(editsFor({ key, edits }, key)).toBe(edits);
    for (const other of [sheetKey({ ...MATH_CONFIG, variantSeed: 2 }, 'full'), sheetKey({ ...MATH_CONFIG, mathRange: 10 }, 'full'), sheetKey(MATH_CONFIG, 'free')]) {
      expect(other).not.toBe(key);
      expect(editsFor({ key, edits }, other)).toBe(NO_EDITS);
    }
    expect(editsFor(null, key)).toBe(NO_EDITS);
  });

  it('the key is a hash: it holds neither the settings nor the child’s name', () => {
    const key = sheetKey({ ...MATH_CONFIG, childName: 'Ioana' }, 'full');
    expect(key).toMatch(/^[0-9a-z]+$/);
    expect(key).not.toContain('Ioana');
    expect(key).not.toBe(sheetKey({ ...MATH_CONFIG, childName: 'Maria' }, 'full'));
  });

  it('edits read back from the session: only well-formed ones', () => {
    expect(parseStoredEdits(null)).toBeNull();
    expect(parseStoredEdits({ texts: {}, added: 'x' })).toBeNull();
    const back = parseStoredEdits({
      texts: { '0:5': { text: '6' }, '1:2': { deleted: true }, bad: { text: 'x' }, '0:7': { text: '  ' } },
      added: [added(), { ...added({ id: 'n2' }), size: 'big' }, { ...added({ id: 'n3' }), color: 'red;x' }],
    });
    expect(back?.texts).toEqual({ '0:5': { text: '6' }, '1:2': { deleted: true } });
    expect(back?.added.map((a) => [a.id, a.color])).toEqual([
      ['n1', ADDED_TEXT_COLOR],
      ['n3', ADDED_TEXT_COLOR],
    ]);
  });
});

describe('the PDF and the Word file draw the edited pages', () => {
  it('PDF: the edited text is in it, the original is not; nothing else on the page moves', () => {
    const { pages } = math();
    const title = findText(pages[0], 'Adunări (0–20), cu trecere peste ordin');
    const nine = findText(pages[0], '9');
    let edits = changeText(NO_EDITS, 0, title.index, 'Adunari pana la 20', title.op.text);
    edits = changeText(edits, 0, nine.index, '4', '9');
    edits = addText(edits, added({ text: 'Lucreaza atent' }));
    const [orig] = pdfStreams([pages[0]]);
    const [out] = pdfStreams(applyEdits(pages, edits).slice(0, 1));
    expect(out).toContain('(Adunari pana la 20) Tj');
    expect(out).toContain('(Lucreaza atent) Tj');
    expect(out).not.toContain('(Adunari \\(0-20\\), cu trecere peste ordin) Tj');
    expect(orig).toContain('(Adunari \\(0-20\\), cu trecere peste ordin) Tj');
    // the drawing (everything but the text) is the same
    const drawing = (s: string) => s.split('\n').filter((l) => !/Tj|Tf|Td|BT|ET|Tm/.test(l)).join('\n');
    const strip = (s: string) => drawing(s).replace(/\n[\d. ]+(rg|g)\n/g, '\n');
    expect(strip(out).length).toBeGreaterThan(1000);
    expect(strip(out).startsWith(strip(orig).slice(0, 1000))).toBe(true);
  });

  it('PDF with the embedded font: diacritics of an edited and an added text come out as typed', () => {
    if (!hasPdftotext()) return;
    const { pages } = math();
    const title = findText(pages[0], 'Adunări (0–20), cu trecere peste ordin');
    let edits = changeText(NO_EDITS, 0, title.index, 'Adunări până la douăzeci', title.op.text);
    edits = addText(edits, added({ text: 'Știința și țara', y: 285, x: 120 }));
    const doc = createPagesPdf(applyEdits(pages, edits).slice(0, 1), { regular: base64(fonts.regular), bold: base64(fonts.bold) });
    const dir = mkdtempSync(join(tmpdir(), 'editor-pdf-'));
    writeFileSync(join(dir, 'f.pdf'), Buffer.from(doc.output('arraybuffer')));
    const text = execFileSync('pdftotext', ['-enc', 'UTF-8', join(dir, 'f.pdf'), '-']).toString('utf8');
    expect(text).toContain('Adunări până la douăzeci');
    expect(text).toContain('Știința și țara');
    expect(text).not.toContain('cu trecere peste ordin');
  });

  it('Word: the edited and added texts are editable text in the .docx, the deleted and original ones are not', async () => {
    const { pages } = math();
    const instr = findText(pages[0], 'Calculează și scrie rezultatul în căsuță.');
    const name = findText(pages[0], 'Nume: ______________     Data: ____________');
    let edits = changeText(NO_EDITS, 0, instr.index, 'Socotește și scrie rezultatul.', instr.op.text);
    edits = deleteText(edits, 0, name.index);
    edits = addText(edits, added({ text: 'Țintă: 10 minute' }));
    const texts = await docxTexts(applyEdits(pages, edits).slice(0, 1));
    expect(texts).toContain('Socotește și scrie rezultatul.');
    expect(texts).toContain('Țintă: 10 minute');
    expect(texts).not.toContain(instr.op.text);
    expect(texts.join(' ')).not.toContain('Nume:');
  });
});
