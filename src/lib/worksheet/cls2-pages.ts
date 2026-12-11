import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { INK, MUTED, PAPER } from './rows';
import type { KeySection } from './answer-key';
import { BOTTOM, CELL_STROKE, H, M, SOFT, W, adultNote, fitSize, footer, frame } from './page-kit';
import { blockAnswers, blockHeight, drawBlock, rw, tw, wrap, writeRowsOps, type Block } from './blocks34';
import { panelOps } from './clr-pages';
import { CLS2_KINDS, CLS2_SETS, cls2Items, cls2KindOf, cls2N, isCls2Item, type Cls2Kind } from './cls2-sets';
import { cls2Sheet, type Cls2Block, type Cls2Page } from './cls2-data';
import { SHORT_TEXTS } from './cls2-words';
import { currentVariant } from './variant';

export { isCls2Item, cls2Items };

/**
 * The pages of the clasa a II-a sheets of the fifth lot (cls2-data.ts draws them): the header of every game, the numbered
 * tasks one under the other (blocks34.ts draws the common ones; the text with its fragments, the poem, the word bank, the
 * rows under each prompt, the message forms, the story pictures, the dictionary page and the table of contents are drawn
 * here), one line for the adult at the foot. A page whose tasks do not fit gives its last tasks to a page that follows
 * („… (continuare)”), so no variant ever runs off the paper. The tasks are numbered across the pages, as on the answers
 * page. The writing rows are those of the clasa a II-a notebook (tip II).
 */

// ───────────────────────── names ─────────────────────────

const KIND_TITLES: Record<Cls2Kind, string> = {
  c2txt: 'Fișa textului', c2scr: 'Scriere funcțională', c2comp: 'Scriere', c2desc: 'Descrierea', c2gram: 'Cuvântul',
  c2sil: 'Silabe', c2dic: 'Ordinea alfabetică și dicționarul', c2carte: 'Cuprinsul unei cărți', c2punct: 'Scriere corectă',
};
const SET_TITLES: Record<Cls2Kind, string[]> = {
  c2txt: ['Fișa textului: întrebări', 'Fișa textului: întâmplări și idei', 'Fișa textului: personajele', 'Fișa textului: cuvinte și propoziții', 'Fișa textului: textul informativ', 'Fișa textului: poezia', 'Fișa textului: dialogul'],
  c2scr: ['Biletul', 'Invitația', 'Felicitarea', 'Cartea poștală', 'Anunțul', 'Afișul', 'Vorbim politicos'],
  c2comp: ['Transcrierea', 'Povestea după imagini', 'Imaginile amestecate', 'Compunere după întrebări', 'Continuă povestea'],
  c2desc: ['Descrierea unui obiect', 'Descrierea unui animal', 'Descrierea unui anotimp', 'Descrierea unei persoane'],
  c2gram: ['Cuvinte care denumesc', 'Cuvinte care arată însușiri', 'Cuvinte care arată acțiuni', 'Denumesc, însușiri, acțiuni', 'Unul – mai multe', 'Forma potrivită a cuvântului', 'Felul propoziției'],
  c2sil: ['Desparte în silabe', 'Câte silabe?'],
  c2dic: ['Ordinea alfabetică', 'Dicționarul'],
  c2carte: ['Cuprinsul unei cărți'],
  c2punct: ['Semnele dialogului', 'Litera mare', 'Dictarea', 's-a și s-au: ce s-a întâmplat'],
};
const SHORT: Record<Cls2Kind, string[]> = {
  c2txt: ['întrebări', 'întâmplări, idei', 'personaje', 'cuvinte, propoziții', 'text informativ', 'poezia', 'dialogul'],
  c2scr: ['biletul', 'invitația', 'felicitarea', 'cartea poștală', 'anunțul', 'afișul', 'vorbim politicos'],
  c2comp: ['transcriere', 'după imagini', 'imagini amestecate', 'după întrebări', 'continuă povestea'],
  c2desc: ['obiect', 'animal', 'anotimp', 'persoană'],
  c2gram: ['denumesc', 'însușiri', 'acțiuni', 'toate trei', 'unul – mai multe', 'forma potrivită', 'felul propoziției'],
  c2sil: ['desparte, numără', 'câte silabe?'],
  c2dic: ['ordinea alfabetică', 'dicționarul'],
  c2carte: ['cuprinsul'],
  c2punct: ['semnele dialogului', 'litera mare', 'dictarea', 's-a, s-au'],
};

/** The title of an item: „Fișa textului: personajele”. */
export function cls2Title(item: string): string {
  return SET_TITLES[cls2KindOf(item)!][cls2N(item) - 1];
}
/** „Fișa textului: personajele (clasa a II-a)”. */
export function cls2Label(item: string): string {
  return `${cls2Title(item)} (clasa a II-a)`;
}
/** The button of an item in the picker: „II: personaje”. */
export function cls2ShortLabel(item: string): string {
  return `II: ${SHORT[cls2KindOf(item)!][cls2N(item) - 1]}`;
}
/** The sheet's own instruction (the suggestion of „Aranjarea paginii”). */
export function cls2Instruction(item: string): string {
  return cls2Sheet(item, 1).pages[0].instruction;
}

/** The groups of the picker. */
export const CLS2_GROUPS: { sec: 'citire' | 'ortografie'; title: string; text: string; kinds: Cls2Kind[] }[] = [
  { sec: 'citire', title: 'Clasa a II-a: fișa textului', text: 'Texte scrise de noi (povestiri, texte informative, poezii, dialoguri), cu întrebări cu răspuns scris, adevărat/fals, ordinea întâmplărilor, ideile, personajele, cuvintele și propozițiile textului.', kinds: ['c2txt'] },
  { sec: 'citire', title: 'Clasa a II-a: scriere funcțională', text: 'Biletul, invitația, felicitarea, cartea poștală, anunțul, afișul: modelul cu părțile lui, apoi mesajul copilului pe rânduri tip II; dialogul politicos.', kinds: ['c2scr'] },
  { sec: 'citire', title: 'Clasa a II-a: compuneri și descrieri', text: 'Transcriere cu așezare în pagină, povestea după imagini (și cu imaginile amestecate), după întrebări, continuarea unei povești; descrierea unui obiect, animal, anotimp, a unei persoane, după plan și cu cuvinte de sprijin.', kinds: ['c2comp', 'c2desc'] },
  { sec: 'ortografie', title: 'Clasa a II-a: cuvântul, silabele, dicționarul', text: 'Cuvinte care denumesc, arată însușiri sau acțiuni (fără termeni), unul – mai multe, forma potrivită, felul propoziției; silabe; ordinea alfabetică, dicționarul, cuprinsul unei cărți.', kinds: ['c2gram', 'c2sil', 'c2dic', 'c2carte'] },
  { sec: 'ortografie', title: 'Clasa a II-a: semnele dialogului, litera mare, dictarea', text: 'Toate semnele unui dialog, în căsuțe; litera mare la nume; dictarea, cu textul pe pagina învățătorului; „se joacă” – „s-a jucat”, „s-au jucat”.', kinds: ['c2punct'] },
];

export const CLS2_KIND_TITLES = KIND_TITLES;
export { CLS2_KINDS, CLS2_SETS };

// ───────────────────────── sizes ─────────────────────────

const GAP = 5;
const HEAD = 4.3;
const BODY = 4.3;
/** One tip II row and the gap to the next (blocks34.ts ROW_II). */
const ROW = 150 * 0.09 + 3.5;
/** The fewest rows a „fill” writing block gets: room for a composition of four to seven sentences. */
export const MIN_FILL_ROWS = 5;
const RED = '#E11D48';
const LIGHT = '#94A3B8';

const headLines = (text: string, w: number) => (text ? wrap(text, HEAD, w - 2, w - 2) : []);
const headH = (text: string, w: number) => (text ? headLines(text, w).length * 5.6 + 2.4 : 0);
function headOps(ops: DrawOp[], text: string, x: number, y: number, w: number): number {
  headLines(text, w).forEach((l, k) => ops.push({ t: 'text', x, y: y + 4.6 + k * 5.6, text: l, size: HEAD, fill: INK, weight: 'bold' }));
  return headH(text, w);
}

function chipRows(words: string[], w: number, size = BODY): string[][] {
  const rows: string[][] = [[]];
  let used = 0;
  for (const word of words) {
    const cw = rw(word, size) + 8;
    if (used + cw > w && rows[rows.length - 1].length) {
      rows.push([]);
      used = 0;
    }
    rows[rows.length - 1].push(word);
    used += cw + 3;
  }
  return rows;
}

const TEXT_IN = 14;
const readLines = (p: string, size: number, w: number) => wrap(p, size, w - TEXT_IN - 6, w - TEXT_IN - 14);
const modelLines = (p: string, w: number) => wrap(p, BODY, w - 52);
const dictLines = (e: [string, string], w: number) => wrap(`${e[0]} – ${e[1]}`, 4, w - 16);
const TOC_ROW = 8.5;
const PANEL_GAP = 8;

/** The height of a block `w` mm wide, its heading included (a „fill” writing block: its fewest rows). */
export function cls2BlockHeight(b: Cls2Block, w: number): number {
  switch (b.t) {
    case 'read': {
      const size = b.size ?? 4.4;
      const lines = b.paragraphs.reduce((s, p) => s + readLines(p, size, w).length, 0);
      return 12 + 6.5 + lines * size * 1.55 + 6;
    }
    case 'poem':
      return 14 + b.stanzas.reduce((s, st) => s + st.length * 6.4, 0) + (b.stanzas.length - 1) * 5 + 5;
    case 'chips':
      return headH(b.heading, w) + chipRows(b.words, w).length * 9 + 1;
    case 'rows':
      return headH(b.heading, w) + b.items.reduce((s, it) => s + (it.text ? wrap(it.text, BODY, w - 8).length * 5.6 + 1.8 : 0) + it.rows * ROW + 1, 0);
    case 'form':
      return headH(b.heading, w) + formHeight(b, w);
    case 'model':
      return headH(b.heading, w) + 8 + b.parts.reduce((s, p) => s + modelLines(p, w).length * 6 + 3, 0) + 4;
    case 'panels': {
      const pw = (w - PANEL_GAP) / 2;
      return headH(b.heading, w) + 2 * (pw * 0.7 + (b.boxes ? 11 : 0)) + PANEL_GAP;
    }
    case 'dict':
      return headH(b.heading, w) + 10 + b.entries.reduce((s, e) => s + dictLines(e, w).length * 5.8 + 1.6, 0) + 4;
    case 'toc':
      return headH(b.heading, w) + 22 + b.lines.length * TOC_ROW + 6;
    case 'dframe':
      return headH(b.heading, w) + 9 + b.lines.reduce((s, [, line]) => s + (line === null ? 2 * ROW + 6 : wrap(line, BODY, w - 40).length * 6 + 3), 0);
    case 'write':
      if (b.rows === 'fill') return blockHeight({ ...b, rows: MIN_FILL_ROWS }, w);
      return blockHeight(b, w);
    default:
      return blockHeight(b, w);
  }
}

// ───────────────────────── forms ─────────────────────────

const LABEL_W = 34;
const POSTER_DRAW = 80;
function formHeight(b: Extract<Cls2Block, { t: 'form' }>, w: number): number {
  const rows = b.fields.reduce((s, f) => s + f.rows, 0);
  if (b.kind === 'postcard') return Math.max(rows * ROW + b.fields.length * 7, 4 * 12 + 40) + 10;
  if (b.kind === 'poster') return POSTER_DRAW + 10 + rows * ROW + b.fields.length * 0.6 + 8;
  void w;
  return rows * ROW + b.fields.length * 0.6 + 8;
}

function labelledRows(ops: DrawOp[], fields: { label: string; rows: number }[], x: number, y: number, w: number): number {
  let fy = y;
  for (const f of fields) {
    ops.push({ t: 'text', x, y: fy + 8.5, text: f.label, size: fitSize(f.label, 3.8, LABEL_W - 3), fill: RED, weight: 'bold' });
    writeRowsOps(ops, 'II', x + LABEL_W, fy, w - LABEL_W, f.rows);
    fy += f.rows * ROW + 0.6;
  }
  return fy - y;
}

function formOps(ops: DrawOp[], b: Extract<Cls2Block, { t: 'form' }>, x: number, y: number, w: number, h: number): void {
  ops.push({ t: 'rect', x, y, w, h: h - 1, rx: 4, fill: PAPER, stroke: '#F2A7A7', strokeWidth: 0.8 });
  if (b.kind === 'note') {
    labelledRows(ops, b.fields, x + 3, y + 4, w - 6);
    return;
  }
  if (b.kind === 'poster') {
    ops.push({ t: 'rect', x: x + 1.6, y: y + 1.6, w: w - 3.2, h: h - 4.2, rx: 3, stroke: '#F4A259', strokeWidth: 0.5, dash: [2, 1.4] });
    ops.push({ t: 'rect', x: x + 6, y: y + 6, w: w - 12, h: POSTER_DRAW, rx: 3, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.5 });
    ops.push({ t: 'text', x: x + 9, y: y + 12, text: 'Desenul afișului: să se vadă de departe despre ce este vorba.', size: 3.3, fill: MUTED });
    labelledRows(ops, b.fields, x + 6, y + POSTER_DRAW + 10, w - 12);
    return;
  }
  // the postcard: the message on the left, the stamp and the address on the right
  const half = w * 0.6;
  ops.push({ t: 'line', x1: x + half, y1: y + 6, x2: x + half, y2: y + h - 7, stroke: LIGHT, strokeWidth: 0.4 });
  let fy = y + 5;
  for (const f of b.fields) {
    ops.push({ t: 'text', x: x + 4, y: fy + 2.6, text: f.label, size: 3.3, fill: RED, weight: 'bold' });
    writeRowsOps(ops, 'II', x + 4, fy + 5, half - 8, f.rows);
    fy += f.rows * ROW + 7;
  }
  const sx = x + w - 26;
  ops.push({ t: 'rect', x: sx, y: y + 6, w: 20, h: 24, rx: 1, stroke: LIGHT, strokeWidth: 0.5, dash: [1.4, 1] });
  ops.push({ t: 'text', x: sx + 10, y: y + 19, text: 'timbru', size: 3, fill: MUTED, align: 'center' });
  const ax = x + half + 5;
  const aw = w - half - 9;
  ['Către:', 'Strada și numărul:', 'Localitatea:', 'Codul poștal:'].forEach((label, k) => {
    const ly = y + 42 + k * 12;
    ops.push({ t: 'text', x: ax, y: ly - 1.6, text: label, size: 3, fill: MUTED });
    ops.push({ t: 'line', x1: ax, y1: ly + 5, x2: ax + aw, y2: ly + 5, stroke: INK, strokeWidth: 0.3 });
  });
}

// ───────────────────────── drawing ─────────────────────────

function letterTag(ops: DrawOp[], i: number, x: number, y: number): void {
  ops.push({ t: 'text', x, y, text: `${String.fromCharCode(97 + i)})`, size: 3.5, fill: MUTED, weight: 'bold' });
}

/** Draws a block at (x, y), `w` wide, `h` the height it was given (≥ its own). */
export function drawCls2Block(ops: DrawOp[], b: Cls2Block, x: number, y: number, w: number, h: number): void {
  switch (b.t) {
    case 'read': {
      const size = b.size ?? 4.4;
      const lh = size * 1.55;
      ops.push({ t: 'rect', x, y, w, h: h - 2, rx: 3.5, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.6 });
      ops.push({ t: 'text', x: x + w / 2, y: y + 11, text: b.title, size: fitSize(b.title, 5.6, w - 16), fill: INK, weight: 'bold', align: 'center' });
      let ly = y + 11 + 6.5;
      b.paragraphs.forEach((p, pi) => {
        const f = b.frags?.indexOf(pi) ?? -1;
        readLines(p, size, w).forEach((l, k) => {
          ly += lh;
          if (k === 0 && f >= 0) {
            ops.push({ t: 'circle', cx: x + 6, cy: ly - size * 0.35, r: 2.8, fill: PAPER, stroke: INK, strokeWidth: 0.45 });
            ops.push({ t: 'text', x: x + 6, y: ly - size * 0.35 + 1.2, text: String(f + 1), size: 3.4, fill: INK, weight: 'bold', align: 'center' });
          }
          ops.push({ t: 'text', x: x + TEXT_IN - 2 + (k === 0 ? 8 : 0), y: ly, text: l, size, fill: INK });
        });
      });
      return;
    }
    case 'poem': {
      ops.push({ t: 'rect', x, y, w, h: h - 2, rx: 3.5, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.6 });
      ops.push({ t: 'text', x: x + w / 2, y: y + 10, text: b.title, size: 5.4, fill: INK, weight: 'bold', align: 'center' });
      let ly = y + 14;
      b.stanzas.forEach((st, si) => {
        if (si) ly += 5;
        for (const line of st) {
          ly += 6.4;
          ops.push({ t: 'text', x: x + w / 2, y: ly - 1.2, text: line, size: 4.6, fill: INK, align: 'center' });
        }
      });
      return;
    }
    case 'chips': {
      let cy = y + headOps(ops, b.heading, x, y, w);
      for (const row of chipRows(b.words, w)) {
        let cx = x;
        for (const word of row) {
          const cw = rw(word, BODY) + 8;
          ops.push({ t: 'rect', x: cx, y: cy + 0.8, w: cw, h: 7, rx: 3.5, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.45 });
          ops.push({ t: 'text', x: cx + cw / 2, y: cy + 5.6, text: word, size: BODY, fill: INK, weight: 'bold', align: 'center' });
          cx += cw + 3;
        }
        cy += 9;
      }
      return;
    }
    case 'rows': {
      let cy = y + headOps(ops, b.heading, x, y, w);
      const lettered = b.items.length > 1;
      b.items.forEach((it, i) => {
        if (it.text) {
          wrap(it.text, BODY, w - 8).forEach((l, k) => {
            if (k === 0 && lettered) letterTag(ops, i, x, cy + 4.4);
            ops.push({ t: 'text', x: x + (lettered ? 7 : 0), y: cy + 4.6, text: l, size: BODY, fill: '#1E293B' });
            cy += 5.6;
          });
          cy += 1.8;
        }
        writeRowsOps(ops, 'II', x, cy, w, it.rows);
        cy += it.rows * ROW + 1;
      });
      return;
    }
    case 'form': {
      const top = y + headOps(ops, b.heading, x, y, w);
      formOps(ops, b, x, top, w, formHeight(b, w));
      return;
    }
    case 'model': {
      const top = y + headOps(ops, b.heading, x, y, w);
      const ch = h - (top - y);
      ops.push({ t: 'rect', x, y: top, w, h: ch - 1, rx: 4, fill: '#FFFDF6', stroke: '#E8C77A', strokeWidth: 0.7 });
      let cy = top + 6;
      b.parts.forEach((p, i) => {
        const lines = modelLines(p, w);
        // the greeting and the signature on the left and on the right, as written in a note
        const right = i === b.parts.length - 1 && lines.length === 1 && b.kind !== 'Afișul' && b.kind !== 'Anunțul';
        lines.forEach((l, k) => {
          const ly = cy + 4.6 + k * 6;
          if (right) ops.push({ t: 'text', x: x + w - 40, y: ly, text: l, size: BODY, fill: INK, align: 'right' });
          else ops.push({ t: 'text', x: x + 8 + (i > 0 && i < b.parts.length - 1 && k === 0 && b.kind !== 'Afișul' ? 6 : 0), y: ly, text: l, size: i === 0 && (b.kind === 'Afișul' || b.kind === 'Anunțul') ? BODY + 0.6 : BODY, fill: INK, ...(i === 0 && (b.kind === 'Afișul' || b.kind === 'Anunțul') ? { weight: 'bold' as const } : {}) });
        });
        cy += lines.length * 6 + 3;
      });
      return;
    }
    case 'panels': {
      const top = y + headOps(ops, b.heading, x, y, w);
      const pw = (w - PANEL_GAP) / 2;
      const ph = pw * 0.7 + (b.boxes ? 11 : 0);
      b.order.forEach((k, i) => {
        const px = x + (i % 2) * (pw + PANEL_GAP);
        const py = top + Math.floor(i / 2) * (ph + PANEL_GAP);
        ops.push(...panelOps(b.story.panels[k], px, py, pw));
        if (b.boxes) {
          ops.push({ t: 'rect', x: px + pw / 2 - 5, y: py + pw * 0.7 + 2, w: 10, h: 8, rx: 1.4, fill: PAPER, stroke: INK, strokeWidth: 0.45 });
        } else {
          ops.push({ t: 'circle', cx: px + 5, cy: py + 5, r: 3.4, fill: PAPER, stroke: INK, strokeWidth: 0.45 });
          ops.push({ t: 'text', x: px + 5, y: py + 6.3, text: String(i + 1), size: 3.8, fill: INK, weight: 'bold', align: 'center' });
        }
      });
      return;
    }
    case 'dict': {
      const top = y + headOps(ops, b.heading, x, y, w);
      ops.push({ t: 'rect', x, y: top, w, h: h - (top - y) - 1, rx: 2, fill: '#FFFDF6', stroke: CELL_STROKE, strokeWidth: 0.6 });
      ops.push({ t: 'text', x: x + w - 6, y: top + 6, text: `${b.entries[0][0]} – ${b.entries[b.entries.length - 1][0]}`, size: 3.2, fill: MUTED, align: 'right' });
      let cy = top + 10;
      for (const e of b.entries) {
        dictLines(e, w).forEach((l, k) => {
          const ly = cy + 4.2 + k * 5.8;
          if (k === 0) {
            const head = `${e[0]} –`;
            ops.push({ t: 'text', x: x + 6, y: ly, text: head, size: 4, fill: INK, weight: 'bold' });
            ops.push({ t: 'text', x: x + 6 + rw(head, 4) + 1.4, y: ly, text: l.slice(head.length).trimStart(), size: 4, fill: INK });
          } else ops.push({ t: 'text', x: x + 10, y: ly, text: l, size: 4, fill: INK });
        });
        cy += dictLines(e, w).length * 5.8 + 1.6;
      }
      return;
    }
    case 'toc': {
      const top = y + headOps(ops, b.heading, x, y, w);
      const cw = w * 0.78;
      const cx = x + (w - cw) / 2;
      ops.push({ t: 'rect', x: cx, y: top, w: cw, h: h - (top - y) - 1, rx: 2, fill: '#FFFDF6', stroke: CELL_STROKE, strokeWidth: 0.6 });
      ops.push({ t: 'text', x: cx + cw / 2, y: top + 8, text: b.book, size: 4.6, fill: INK, weight: 'bold', align: 'center' });
      ops.push({ t: 'text', x: cx + cw / 2, y: top + 16, text: 'CUPRINS', size: 4, fill: MUTED, weight: 'bold', align: 'center' });
      b.lines.forEach(([title, page], i) => {
        const ly = top + 24 + i * TOC_ROW;
        ops.push({ t: 'text', x: cx + 8, y: ly, text: title, size: 4.2, fill: INK });
        const end = cx + 8 + rw(title, 4.2) + 2;
        const pageX = cx + cw - 8;
        ops.push({ t: 'line', x1: end, y1: ly, x2: pageX - tw(String(page), 4.2) - 2, y2: ly, stroke: LIGHT, strokeWidth: 0.35, dash: [0.6, 1.2] });
        ops.push({ t: 'text', x: pageX, y: ly, text: String(page), size: 4.2, fill: INK, align: 'right' });
      });
      return;
    }
    case 'dframe': {
      let cy = y + headOps(ops, b.heading, x, y, w);
      ops.push({ t: 'text', x, y: cy + 5, text: b.place, size: 4, fill: MUTED, weight: 'bold' });
      cy += 9;
      for (const [who, line] of b.lines) {
        ops.push({ t: 'text', x, y: cy + 4.6, text: `${who}:`, size: fitSize(`${who}:`, 3.8, 34), fill: RED, weight: 'bold' });
        if (line === null) {
          writeRowsOps(ops, 'II', x + 36, cy + 2, w - 36, 2);
          cy += 2 * ROW + 6;
        } else {
          wrap(line, BODY, w - 40).forEach((l, k) => ops.push({ t: 'text', x: x + 36, y: cy + 4.6 + k * 6, text: k === 0 ? `— ${l}` : l, size: BODY, fill: INK }));
          cy += wrap(line, BODY, w - 40).length * 6 + 3;
        }
      }
      return;
    }
    default:
      drawBlock(ops, b as Block, x, y, w, h);
  }
}

/** The answers of a block (blocks34.ts for the common ones). */
export function cls2BlockAnswers(b: Cls2Block): string[] {
  switch (b.t) {
    case 'read':
    case 'poem':
    case 'chips':
    case 'model':
    case 'dict':
    case 'toc':
      return [];
    case 'rows':
    case 'dframe':
      return b.answers;
    case 'form':
      return [`răspuns liber, de exemplu: ${b.example.join(' / ')}`];
    case 'panels':
      return b.boxes ? [`Numerele imaginilor, de la stânga la dreapta, rând cu rând: ${b.order.map((k) => k + 1).join(', ')}`] : [];
    default:
      return blockAnswers(b as Block);
  }
}

/** Whether a block is a numbered task (a text to read, a word bank, a list of prompts are not). */
export function isTask(b: Cls2Block): boolean {
  if (b.t === 'chips') return !!b.task;
  if (b.t === 'read' || b.t === 'poem' || b.t === 'model' || b.t === 'dict' || b.t === 'toc') return false;
  if (b.t === 'panels') return b.boxes;
  if (b.t === 'write' && b.rows === 0) return false;
  return 'heading' in b && !!b.heading;
}

// ───────────────────────── pages ─────────────────────────

const PAGE_W = W - 2 * M;
const topOf = (p: Cls2Page) => (p.help ? M + 39 : M + 34) + 1;
const used = (blocks: Cls2Block[]) => blocks.reduce((s, b) => s + cls2BlockHeight(b, PAGE_W), 0) + GAP * Math.max(0, blocks.length - 1);

/** The pages of a sheet: a page whose tasks do not fit gives its last tasks to a page that follows it. */
export function fitPages(pages: Cls2Page[]): Cls2Page[] {
  const out: Cls2Page[] = [];
  for (const page of pages) {
    let rest: Cls2Block[] = [];
    const blocks = [...page.blocks];
    while (blocks.length > 1 && used(blocks) > BOTTOM - topOf(page)) rest = [blocks.pop()!, ...rest];
    out.push({ ...page, blocks });
    // helps that do not fit (a list of prompts, a word bank) are left out rather than printed alone on a page
    if (rest.every((b) => !isTask(b) && b.t !== 'read' && b.t !== 'poem')) rest = [];
    while (rest.length) {
      const next: Cls2Page = { title: `${page.title} (continuare)`, instruction: page.instruction, help: page.help, note: page.note, teacher: page.teacher, blocks: [] };
      const take: Cls2Block[] = [];
      while (rest.length && (take.length === 0 || used([...take, rest[0]]) <= BOTTOM - topOf(next))) take.push(rest.shift()!);
      next.blocks = take;
      out.push(next);
    }
  }
  return out;
}

/** The pages of an item in a variant, fitted, with the tasks numbered across the pupil's pages. */
const MEMO = new Map<string, Cls2Page[]>();
export function cls2Pages(item: string, variant = currentVariant()): Cls2Page[] {
  const id = `${item}|${variant}`;
  const hit = MEMO.get(id);
  if (hit) return hit;
  if (MEMO.size > 400) MEMO.clear();
  const made = numberPages(fitPages(cls2Sheet(item, variant).pages));
  MEMO.set(id, made);
  return made;
}

function numberPages(pages: Cls2Page[]): Cls2Page[] {
  let n = 0;
  return pages.map((p) => (p.teacher ? p : {
    ...p,
    blocks: p.blocks.map((b) => (isTask(b) ? ({ ...b, heading: `${++n}. ${(b as { heading: string }).heading}` } as Cls2Block) : b)),
  }));
}

/** Where the blocks of a page go: the spare room between them, the rest to a „fill” writing block. */
function layout(blocks: Cls2Block[], top: number): { y: number; h: number }[] {
  const fixed = blocks.map((b) => cls2BlockHeight(b, PAGE_W));
  const spare = Math.max(0, BOTTOM - top - fixed.reduce((s, h) => s + h, 0) - GAP * (blocks.length - 1));
  const filler = blocks.findIndex((b) => b.t === 'write' && b.rows === 'fill');
  const gap = filler >= 0 ? GAP : GAP + Math.min(6, spare / Math.max(1, blocks.length));
  let y = top;
  return blocks.map((b, i) => {
    const h = i === filler ? fixed[i] + spare : fixed[i];
    const at = { y, h };
    y += h + gap;
    return at;
  });
}

function page(config: WorksheetConfig, p: Cls2Page, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const top = frame(ops, config, p.title, p.instruction, p.help, p.teacher) + 1;
  const lay = layout(p.blocks, top);
  p.blocks.forEach((b, i) => {
    if (i) ops.push({ t: 'line', x1: M, y1: lay[i].y - 2.6, x2: W - M, y2: lay[i].y - 2.6, stroke: CELL_STROKE, strokeWidth: 0.35 });
    drawCls2Block(ops, b, M, lay[i].y, PAGE_W, lay[i].h);
  });
  if (p.note) adultNote(ops, p.note);
  footer(ops, tier);
  return { width: W, height: H, ops };
}

/** The pages of an item, or null when the item is not one of these sheets. */
export function buildCls2Pages(config: WorksheetConfig, item: string, tier: Tier): PageOps[] | null {
  if (!isCls2Item(item)) return null;
  return cls2Pages(item).map((p) => page(config, p, tier));
}

// ───────────────────────── the answers ─────────────────────────

/** The answers of an item, numbered as on its pages (open answers say so; the text of a dictation is given). */
export function cls2KeySection(item: string): KeySection | null {
  if (!isCls2Item(item)) return null;
  const entries: string[] = [];
  const pages = cls2Pages(item);
  if (item === 'c2punct:3') {
    const t = pages.find((p) => p.teacher)!.blocks[0] as Extract<Cls2Block, { t: 'read' }>;
    entries.push(`Textul dictării („${t.title}”): ${t.paragraphs.join(' ')}`);
  }
  // a block without a heading of its own (the sentences under a word bank) answers under the task before it
  let num = '';
  for (const p of pages) {
    if (p.teacher) continue;
    for (const b of p.blocks) {
      if (isTask(b)) num = (b as { heading: string }).heading.split('.')[0];
      else if (!num || !('heading' in b) || b.heading) continue;
      for (const a of cls2BlockAnswers(b)) entries.push(`${num}. ${a}`);
    }
  }
  if (!entries.length) return null;
  const longest = Math.max(...entries.map((e) => e.length));
  return { title: cls2Label(item), entries, perLine: longest > 40 ? 1 : longest > 24 ? 2 : 3 };
}

/** The texts of the dictations and transcriptions (for the tests). */
export const CLS2_SHORT_TEXTS = SHORT_TEXTS;
