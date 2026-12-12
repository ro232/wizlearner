import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { INK, MUTED, PAPER } from './rows';
import type { KeySection } from './answer-key';
import { BOTTOM, CELL_STROKE, H, M, SOFT, W, adultNote, fitSize, footer, frame, rng, seedOf, textRoom } from './page-kit';
import { currentVariant, vkey } from './variant';
import { picOps } from './stiinte-draw';
import { wrapLines } from './stiinte-pages';
import { m5LayTask, m5TaskAnswers } from './mate5-pages';
import type { M5Task, Rand } from './mate5-data';
import type { M4Task } from './mate4-data';
import type { StiTask } from './stiinte-pages';
import { P6_CLR, P6_LEVELS, P6_MEDIU, isP6Item, p6Items, p6KindOf, p6Parts, type P6Kind, type P6Level } from './p6-sets';
import { adunSheet, axaSheet, desfSheet, inmSheet, mieSheet, probSheet, repSheet, type GroupItem, type Net, type P6Body, type P6Own, type P6Task } from './p6-data';
import { animSheet, grijaSheet, pamSheet, timpSheet, viiSheet } from './p6-env';
import { finSheet, parSheet, propSheet, semnSheet, sinSheet } from './p6-clr';

export { isP6Item, p6Items };

/**
 * The pages of the sixth lot (p6-data.ts, p6-env.ts and p6-clr.ts make their content): the header of every game, then two
 * to four numbered tasks one under the other, the spare room spread between them, one line for the adult at the foot. The
 * tasks of the earlier lots (mathematics: mate4-pages.ts, science: stiinte-pages.ts, MEM: mate5-pages.ts) are drawn by their
 * own code; the picture cards, the faces, the sentences and the groups of pictures here. The answers page lists every
 * answer, numbered as on the page.
 */

// ───────────────────────── names ─────────────────────────

const LEVEL_SHORT: Record<P6Level, string> = { CP: 'Clasa pregătitoare', I: 'Clasa I', II: 'Clasa a II-a' };
const LEVEL_LONG: Record<P6Level, string> = { CP: 'clasa pregătitoare', I: 'clasa I', II: 'clasa a II-a' };

export const P6_TITLES: Record<P6Kind, string[]> = {
  p6fin: ['Ultimul sunet', 'Primul și ultimul sunet'],
  p6prop: ['Câte cuvinte are propoziția?', 'Ascultă propoziția: o linie pentru fiecare cuvânt'],
  p6sin: ['Cuvinte cu sens asemănător'],
  p6semn: ['Spun prin desene și semne'],
  p6par: ['Spun ce simt și ce cred'],
  p6axa: ['Axa numerelor de la 0 la 10', 'Axa numerelor până la 31'],
  p6rep: ['Adunări și scăderi repetate'],
  p6timp: ['Cât durează? Ieri, azi, mâine', 'Anotimpurile și lunile anului'],
  p6grija: ['Avem grijă de mediu', 'Grija pentru natură și pentru ceilalți'],
  p6anim: ['Părțile corpului la animale'],
  p6mie: ['Numerele până la 1000: sute, zeci, unități', 'Numerele până la 1000: comparare, ordonare, rotunjire'],
  p6inm: ['Înmulțirea: factori, produs, ordinea factorilor', 'Împărțirea: cât, proba, jumătate și sfert'],
  p6prob: ['Probleme cu înmulțire și împărțire'],
  p6vii: ['Ce au în comun viețuitoarele'],
  p6pam: ['Pământul: uscat, apă și aer; ziua și noaptea'],
  p6adun: ['Ordinea termenilor și numărul 0 (proprietăți)'],
  p6desf: ['Desfășurarea cubului'],
};
const P6_SHORT: Record<P6Kind, string[]> = {
  p6fin: ['ultimul sunet', 'primul și ultimul sunet'],
  p6prop: ['câte cuvinte', 'o linie pentru fiecare cuvânt'],
  p6sin: ['sens asemănător'],
  p6semn: ['desene și semne'],
  p6par: ['ce simt și ce cred'],
  p6axa: ['axa 0–10', 'axa până la 31'],
  p6rep: ['adunări și scăderi repetate'],
  p6timp: ['cât durează, ieri, mâine', 'anotimpuri și luni'],
  p6grija: ['grija pentru mediu', 'natura și ceilalți'],
  p6anim: ['corpul animalelor'],
  p6mie: ['sute, zeci, unități', 'comparare, rotunjire'],
  p6inm: ['înmulțirea', 'împărțirea'],
  p6prob: ['probleme cu · și :'],
  p6vii: ['viețuitoarele'],
  p6pam: ['Pământul, ziua și noaptea'],
  p6adun: ['ordinea termenilor, 0'],
  p6desf: ['desfășurarea cubului'],
};

/** The groups of the picker: a section, a title, a text and the kinds in it. */
export const P6_GROUPS: { sec: 'litere' | 'ortografie' | 'comunicare' | 'mem' | 'mediu'; title: string; text: string; kinds: P6Kind[] }[] = [
  { sec: 'litere', title: 'Clasa pregătitoare: ultimul sunet, cuvintele propoziției', text: 'Cu ce sunet se termină cuvântul; primul și ultimul sunet; câte cuvinte are propoziția, o linie pentru fiecare cuvânt.', kinds: ['p6fin', 'p6prop'] },
  { sec: 'ortografie', title: 'Clasa pregătitoare: cuvinte cu sens asemănător', text: 'POM – COPAC, DAR – CADOU: cuvinte care spun același lucru, cu imagini, fără terminologie.', kinds: ['p6sin'] },
  { sec: 'comunicare', title: 'Clasa pregătitoare: spun prin desene și semne', text: 'Cum te simți (fețe), un semn desenat pentru un mesaj, un desen care povestește.', kinds: ['p6semn'] },
  { sec: 'comunicare', title: 'Clasa a II-a: spun ce simt și ce cred', text: 'Sentimente numite în cuvinte, o părere scrisă cu „pentru că”.', kinds: ['p6par'] },
  { sec: 'mem', title: 'Clasa pregătitoare: axa numerelor, adunări repetate, timpul', text: 'Axa 0–10 și 0–31; grupe de imagini adunate și luate; ce durează mai mult, ieri și mâine, anotimpurile și lunile.', kinds: ['p6axa', 'p6rep', 'p6timp'] },
  { sec: 'mem', title: 'Clasa I: proprietățile adunării', text: 'Schimbăm ordinea termenilor, adunăm și scădem 0, adunăm întâi numerele care fac 10.', kinds: ['p6adun'] },
  { sec: 'mem', title: 'Clasa a II-a: numerele până la 1000, înmulțirea, împărțirea', text: 'Sute, zeci și unități, cu cifre și cu litere; comparare, rotunjire; proprietățile înmulțirii, proba împărțirii, probleme; desfășurarea cubului.', kinds: ['p6mie', 'p6inm', 'p6prob', 'p6desf'] },
  { sec: 'mediu', title: 'Explorarea mediului: grija pentru mediu, animalele, viețuitoarele, Pământul', text: 'Corect sau greșit (CP, clasa a II-a); părțile corpului la animale (CP); viu și neviu; uscat, apă, aer; ziua și noaptea (clasa a II-a).', kinds: ['p6grija', 'p6anim', 'p6vii', 'p6pam'] },
];

const levelOf = (kind: P6Kind, n: number) => (P6_LEVELS[kind] as P6Level[])[n - 1];

export function p6Name(item: string): string {
  const [kind, n] = p6Parts(item)!;
  return `${P6_TITLES[kind][n - 1]} (${LEVEL_LONG[levelOf(kind, n)]})`;
}
export const p6Label = p6Name;

/** The button of an item in the picker: „Clasa pregătitoare: axa 0–10”. */
export function p6ShortLabel(item: string): string {
  const [kind, n] = p6Parts(item)!;
  return `${LEVEL_SHORT[levelOf(kind, n)]}: ${P6_SHORT[kind][n - 1]}`;
}

export const isP6Clr = (item: string) => P6_CLR.includes(p6KindOf(item)!);
export const isP6Mediu = (item: string) => P6_MEDIU.includes(p6KindOf(item)!);

// ───────────────────────── the sheet of an item ─────────────────────────

const SHEETS: Record<P6Kind, (n: number, r: Rand) => P6Body> = {
  p6fin: finSheet, p6prop: propSheet, p6sin: (_, r) => sinSheet(r), p6semn: (_, r) => semnSheet(r), p6par: (_, r) => parSheet(r),
  p6axa: axaSheet, p6rep: (_, r) => repSheet(r), p6timp: timpSheet, p6grija: grijaSheet, p6anim: (_, r) => animSheet(r),
  p6mie: mieSheet, p6inm: inmSheet, p6prob: (_, r) => probSheet(r), p6vii: (_, r) => viiSheet(r), p6pam: (_, r) => pamSheet(r),
  p6adun: (_, r) => adunSheet(r), p6desf: (_, r) => desfSheet(r),
};

export interface P6Sheet extends P6Body { item: string; level: P6Level; title: string }

/** The sheet of an item in a variant (the variant of the build in progress by default). */
export function p6Sheet(item: string, variant = currentVariant()): P6Sheet {
  const [kind, n] = p6Parts(item)!;
  const r = rng(seedOf(vkey(`p6:${item}`, variant)));
  return { item, level: levelOf(kind, n), title: P6_TITLES[kind][n - 1], ...SHEETS[kind](n, r) };
}

/** The sheet's own instruction (the suggestion of „Aranjarea paginii”). */
export function p6Instruction(item: string): string {
  return p6Sheet(item, 1).instruction;
}

// ───────────────────────── sizes and small pieces ─────────────────────────

const HEAD = 4.4;
const BODY = 4.6;
const GAP = 5;
const BOX_H = 10;
const letterOf = (i: number) => `${String.fromCharCode(97 + i)})`;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

function text(ops: DrawOp[], s: string, x: number, y: number, size = BODY, color = INK, bold = false, align: 'left' | 'center' | 'right' = 'left'): void {
  ops.push({ t: 'text', x, y, text: s, size, fill: color, ...(bold ? { weight: 'bold' as const } : {}), align });
}
function card(ops: DrawOp[], x: number, y: number, w: number, h: number, fill = SOFT): void {
  ops.push({ t: 'rect', x, y, w, h, rx: 3, fill, stroke: CELL_STROKE, strokeWidth: 0.5 });
}
function pill(ops: DrawOp[], s: string, x: number, cy: number, w: number, h = 8, size = 4.2): void {
  ops.push({ t: 'rect', x, y: cy - h / 2, w, h, rx: h / 2, fill: PAPER, stroke: '#94A3B8', strokeWidth: 0.4 });
  text(ops, s, x + w / 2, cy + size * 0.36, fitSize(s, size, w - 2), INK, true, 'center');
}
function box(ops: DrawOp[], x: number, y: number, w: number, h = BOX_H): void {
  ops.push({ t: 'rect', x, y, w, h, rx: 1.4, fill: PAPER, stroke: INK, strokeWidth: 0.5 });
}
function label(ops: DrawOp[], i: number, x: number, y: number): void {
  text(ops, letterOf(i), x, y, 3.5, MUTED, true);
}

interface Laid { height: number; rows: number; draw: (ops: DrawOp[], x: number, y: number) => void }

function headLines(heading: string, w: number): { lines: string[]; size: number } {
  return wrapLines(heading, HEAD, w);
}
function withHead(heading: string, w: number, h: number, rows: number, draw: (ops: DrawOp[], x: number, y: number) => void): Laid {
  const head = headLines(heading, w);
  const hh = head.lines.length * head.size * 1.25 + 3.5;
  return {
    height: hh + h,
    rows,
    draw: (ops, x, y) => {
      head.lines.forEach((l, k) => text(ops, l, x, y + 4.4 + k * head.size * 1.25, head.size, INK, true));
      draw(ops, x, y + hh);
    },
  };
}

// ───────────────────────── the tasks of this lot ─────────────────────────

const CARD_PIC = 18;

function layOwn(task: P6Own, w: number, extra: number): Laid {
  switch (task.t) {
    case 'cards': {
      const cols = task.cols;
      const colW = w / cols;
      const rows = Math.ceil(task.cells.length / cols);
      const pic = task.mode === 'dot' ? Math.min(16, colW - 8) : CARD_PIC;
      const below = task.mode === 'pills' ? 12 : task.mode === 'boxes' ? 18 : 11;
      const cellH = pic + 6 + below + extra * 0.5;
      return withHead(task.heading, w, rows * cellH, rows - 1, (ops, x, y) => {
        task.cells.forEach((c, i) => {
          const cx0 = x + (i % cols) * colW;
          const cy0 = y + Math.floor(i / cols) * cellH;
          card(ops, cx0 + 1, cy0 + 1, colW - 2, cellH - 2);
          label(ops, i, cx0 + 3, cy0 + 6);
          ops.push(...picOps(c.pic, cx0 + colW / 2, cy0 + 3 + pic / 2, pic));
          const by = cy0 + pic + 6;
          if (task.mode === 'pills') {
            const ch = task.choices![i];
            const gap = 2.5;
            const pw = Math.min(14, (colW - 8 - gap * (ch.length - 1)) / ch.length);
            const total = pw * ch.length + gap * (ch.length - 1);
            ch.forEach((l, k) => pill(ops, l, cx0 + colW / 2 - total / 2 + k * (pw + gap), by + 4.5, pw, 9, 5));
          } else if (task.mode === 'dot') {
            ops.push({ t: 'circle', cx: cx0 + colW / 2, cy: by + 4, r: 3.8, fill: PAPER, stroke: INK, strokeWidth: 0.6 });
          } else {
            const labels = task.labels ?? [];
            const bw = 13;
            const gap = Math.min(14, colW - 2 * bw - 8);
            const bx0 = cx0 + colW / 2 - bw - gap / 2;
            labels.forEach((l, k) => {
              const bx = bx0 + k * (bw + gap);
              text(ops, l, bx + bw / 2, by + 2.6, 3.2, MUTED, true, 'center');
              box(ops, bx, by + 4.5, bw, 11);
            });
          }
        });
      });
    }
    case 'faces': {
      const pitch = 14 + extra * 0.6;
      const fw = 12;
      const facesW = task.faces.length * fw;
      const hasPic = task.rows.some((r) => r.pic);
      return withHead(task.heading, w, task.rows.length * pitch, task.rows.length - 1, (ops, x, y) => {
        task.rows.forEach((row, i) => {
          const ry = y + i * pitch;
          const cy = ry + pitch / 2;
          card(ops, x, ry + 0.8, w, pitch - 1.6);
          label(ops, i, x + 2.2, cy + 1.2);
          if (row.pic) ops.push(...picOps(row.pic, x + 14, cy, 10.5));
          const tx = x + (hasPic ? 22 : 8);
          const room = w - (tx - x) - facesW - 6;
          const { lines, size } = wrapLines(row.text, BODY, room);
          lines.forEach((l, k) => text(ops, l, tx, cy + 1.4 + (k - (lines.length - 1) / 2) * size * 1.15, size, INK, true));
          task.faces.forEach((f, k) => {
            const fx = x + w - facesW - 2 + k * fw + fw / 2;
            ops.push({ t: 'circle', cx: fx, cy, r: 5.4, fill: PAPER, stroke: '#CBD5E1', strokeWidth: 0.4 });
            ops.push(...picOps(f.pic, fx, cy, 8.4));
          });
        });
      });
    }
    case 'sentences': {
      const free = !!task.free;
      const pitch = (free ? 24 : 20) + extra * 0.6;
      const sq = 8, sqGap = 1.6, nSq = 6;
      const childW = free ? w - 34 : task.rows[0]?.show ? nSq * (sq + sqGap) + 18 : 78;
      return withHead(task.heading, w, task.rows.length * pitch, task.rows.length - 1, (ops, x, y) => {
        task.rows.forEach((row, i) => {
          const ry = y + i * pitch;
          const cy = ry + pitch / 2;
          card(ops, x, ry + 0.8, w, pitch - 1.6);
          label(ops, i, x + 2.2, cy + 1.2);
          const picSize = free ? 17 : 13;
          ops.push(...picOps(row.pic, x + 9 + picSize / 2, cy, picSize));
          const tx = x + 12 + picSize;
          const cx = x + w - childW - 3;
          if (row.sentence) {
            const room = cx - tx - 4;
            if (row.show) {
              const { lines, size } = wrapLines(row.sentence, 5, room);
              lines.forEach((l, k) => text(ops, l, tx, cy + 1.6 + (k - (lines.length - 1) / 2) * size * 1.2, size, INK, true));
            } else {
              text(ops, 'Adultul citește:', tx, cy - 2.2, 3, MUTED, true);
              const { lines, size } = wrapLines(row.sentence, 3.6, room);
              lines.forEach((l, k) => text(ops, l, tx, cy + 2.6 + k * size * 1.2, size, MUTED));
            }
          }
          if (row.show) {
            for (let k = 0; k < nSq; k++) ops.push({ t: 'rect', x: cx + k * (sq + sqGap), y: cy - sq / 2, w: sq, h: sq, rx: 1, fill: PAPER, stroke: INK, strokeWidth: 0.45 });
            const bx = cx + nSq * (sq + sqGap) + 4;
            box(ops, bx, cy - 5.5, 12, 11);
          } else {
            ops.push({ t: 'line', x1: cx, y1: cy + 4, x2: cx + childW, y2: cy + 4, stroke: '#94A3B8', strokeWidth: 0.4, dash: [1.4, 1.2] });
          }
        });
      });
    }
    case 'nets': {
      const cols = task.nets.length;
      const colW = w / cols;
      const s = 6.2;
      const cellH = 5 * s + 16;
      return withHead(task.heading, w, cellH, 0, (ops, x, y) => {
        task.nets.forEach((n, i) => {
          const cx0 = x + i * colW;
          card(ops, cx0 + 1, y + 1, colW - 2, cellH - 2);
          label(ops, i, cx0 + 3, y + 6);
          const [nw, nh] = netSize(n);
          netOps(ops, n, cx0 + colW / 2 - (nw * s) / 2, y + 4 + (5 * s - nh * s) / 2, s, '#FEF3C7');
          const pw = 13, gap = 3;
          pill(ops, 'DA', cx0 + colW / 2 - pw - gap / 2, y + 5 * s + 9.5, pw, 8, 4);
          pill(ops, 'NU', cx0 + colW / 2 + gap / 2, y + 5 * s + 9.5, pw, 8, 4);
        });
      });
    }
    case 'bignet': {
      const [nw, nh] = netSize(task.net);
      // a big square, but the whole net within about 76 mm of height (four squares tall at most)
      const s = Math.min(24, (w - 10) / nw, 76 / nh);
      return withHead(task.heading, w, nh * s + 4, 0, (ops, x, y) => {
        netOps(ops, task.net, x + w / 2 - (nw * s) / 2, y + 2, s);
      });
    }
    case 'groups': {
      const icon = 6.4, step = 7.2;
      const pitch = 27 + extra * 0.6;
      return withHead(task.heading, w, task.items.length * pitch, task.items.length - 1, (ops, x, y) => {
        task.items.forEach((g, i) => {
          const ry = y + i * pitch;
          card(ops, x, ry + 0.8, w, pitch - 1.6);
          label(ops, i, x + 2.2, ry + 7);
          const iy = ry + 9;
          let gx = x + 9;
          if (g.op === '+') {
            for (let k = 0; k < g.times; k++) {
              const gw = g.each * step + 2.4;
              ops.push({ t: 'rect', x: gx, y: iy - step / 2 - 1.4, w: gw, h: step + 2.8, rx: 3, fill: PAPER, stroke: '#94A3B8', strokeWidth: 0.45 });
              for (let j = 0; j < g.each; j++) ops.push(...picOps(g.pic, gx + 1.2 + step / 2 + j * step, iy, icon));
              gx += gw + 3;
            }
          } else {
            const keep = g.total - g.each * g.times;
            for (let j = 0; j < keep; j++) ops.push(...picOps(g.pic, gx + step / 2 + j * step, iy, icon));
            gx += keep * step + (keep ? 3 : 0);
            for (let k = 0; k < g.times; k++) {
              const gw = g.each * step + 2.4;
              ops.push({ t: 'rect', x: gx, y: iy - step / 2 - 1.4, w: gw, h: step + 2.8, rx: 3, fill: PAPER, stroke: '#DC2626', strokeWidth: 0.45, dash: [1.3, 1] });
              for (let j = 0; j < g.each; j++) ops.push(...picOps(g.pic, gx + 1.2 + step / 2 + j * step, iy, icon));
              gx += gw + 3;
            }
            const note = `Pleacă de ${g.times} ori câte ${g.each}.`;
            text(ops, note, x + w - 3, ry + 7, 3.6, MUTED, true, 'right');
          }
          const expr = g.op === '+' ? Array.from({ length: g.times }, () => g.each).join(' + ') : [g.total, ...Array.from({ length: g.times }, () => g.each)].join(' − ');
          const base = ry + 20.5;
          text(ops, `${expr} =`, x + 9, base, 5, INK, true);
          box(ops, x + 9 + textRoom(`${expr} =`, 5) + 2, base - 7, 14, 9.5);
        });
      });
    }
  }
}

/** A net: solid outline (to cut), dashed lines between two squares (to fold); `s` mm a square. */
function netOps(ops: DrawOp[], net: Net, x: number, y: number, s: number, fill = PAPER): void {
  const has = new Set(net.cells.map(([cx, cy]) => `${cx},${cy}`));
  for (const [cx, cy] of net.cells) ops.push({ t: 'rect', x: x + cx * s, y: y + cy * s, w: s, h: s, fill });
  for (const [cx, cy] of net.cells) {
    const x0 = x + cx * s, y0 = y + cy * s;
    const edges: [boolean, number, number, number, number][] = [
      [has.has(`${cx},${cy - 1}`), x0, y0, x0 + s, y0], [has.has(`${cx},${cy + 1}`), x0, y0 + s, x0 + s, y0 + s],
      [has.has(`${cx - 1},${cy}`), x0, y0, x0, y0 + s], [has.has(`${cx + 1},${cy}`), x0 + s, y0, x0 + s, y0 + s],
    ];
    for (const [inside, x1, y1, x2, y2] of edges) {
      ops.push(inside ? { t: 'line', x1, y1, x2, y2, stroke: '#64748B', strokeWidth: 0.35, dash: [1.2, 1] } : { t: 'line', x1, y1, x2, y2, stroke: INK, strokeWidth: 0.6 });
    }
  }
}
const netSize = (net: Net) => [Math.max(...net.cells.map(([x]) => x)) + 1, Math.max(...net.cells.map(([, y]) => y)) + 1];

const isOwn = (t: P6Task): t is P6Own => t.t === 'cards' || t.t === 'faces' || t.t === 'sentences' || t.t === 'groups' || t.t === 'nets' || t.t === 'bignet';

function layTask(task: P6Task, w: number, extra: number): Laid {
  return isOwn(task) ? layOwn(task, w, extra) : m5LayTask(task, w, extra);
}

/** Numbers the headings („1. …”) of a sheet with more than one task. */
function numbered(tasks: P6Task[]): P6Task[] {
  if (tasks.length < 2) return tasks;
  return tasks.map((t, i) => {
    if (t.t === 'm4') return { t: 'm4', task: { ...t.task, heading: `${i + 1}. ${t.task.heading}` } as M4Task };
    if (t.t === 'sti') return { t: 'sti', task: { ...t.task, heading: `${i + 1}. ${t.task.heading}` } as StiTask };
    return { ...t, heading: `${i + 1}. ${t.heading}` } as P6Task;
  });
}

/** One task's height, its rows and its drawing (the combined sheet, mix-pages.ts, lays them out on one or two pages). */
export function p6LayTask(task: P6Task, w: number, extra: number): Laid {
  return layTask(task, w, extra);
}

/** The tasks laid out from `top` to the bottom of the page: their places (the spare room spread between them). */
export function p6Layout(sheet: P6Body, top: number): { laid: Laid[]; ys: number[]; bottom: number; end: number } {
  const w = W - 2 * M;
  const tasks = numbered(sheet.tasks);
  const end = BOTTOM;
  const room = end - top;
  const first = tasks.map((t) => layTask(t, w, 0));
  const free = Math.max(0, room - sum(first.map((l) => l.height)) - GAP * (first.length - 1));
  const rows = sum(first.map((l) => l.rows));
  const extra = rows ? Math.min(8, (free * 0.6) / rows) : 0;
  const laid = tasks.map((t) => layTask(t, w, extra));
  const used = sum(laid.map((l) => l.height)) + GAP * (laid.length - 1);
  const spare = Math.max(0, room - used);
  const gap = GAP + Math.min(14, spare / Math.max(1, laid.length));
  const ys: number[] = [];
  let y = top;
  for (const l of laid) {
    ys.push(y);
    y += l.height + gap;
  }
  return { laid, ys, bottom: y - gap, end };
}

/** The top of the tasks under the header of a sheet. */
export const p6Top = (sheet: P6Body) => (sheet.help ? M + 39 : M + 34) + 2;

function p6Page(config: WorksheetConfig, sheet: P6Sheet, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  frame(ops, config, sheet.title, sheet.instruction, sheet.help);
  const { laid, ys } = p6Layout(sheet, p6Top(sheet));
  laid.forEach((l, i) => {
    if (i) ops.push({ t: 'line', x1: M, y1: ys[i] - 3, x2: W - M, y2: ys[i] - 3, stroke: CELL_STROKE, strokeWidth: 0.35 });
    l.draw(ops, M, ys[i]);
  });
  adultNote(ops, sheet.note);
  footer(ops, tier);
  return { width: W, height: H, ops };
}

/** The page of a set, or null when the item is not one of these sheets. */
export function buildP6Page(config: WorksheetConfig, item: string, tier: Tier): PageOps | null {
  if (!isP6Item(item)) return null;
  const sheet = p6Sheet(item);
  // grădiniță (lot 7, presc-open.ts): the sentences are heard, not read
  if (item === 'p6prop:1' && config.curriculumLevel === 'presc') return p6Page(config, { ...sheet, help: 'Ascultă propoziția. Pentru fiecare cuvânt colorează o căsuță, apoi scrie câte cuvinte are.' }, tier);
  return p6Page(config, sheet, tier);
}

// ───────────────────────── the answers ─────────────────────────

const lab = (i: number, n: number) => (n > 1 ? `${letterOf(i)} ` : '');
const words = (n: number) => (n === 1 ? '1 cuvânt' : `${n} cuvinte`);
const groupExpr = (g: GroupItem) => {
  const r = g.op === '+' ? g.each * g.times : g.total - g.each * g.times;
  return `${g.op === '+' ? Array.from({ length: g.times }, () => g.each).join(' + ') : [g.total, ...Array.from({ length: g.times }, () => g.each)].join(' − ')} = ${r}`;
};

/** The answers of one task, each a short text. */
export function p6TaskAnswers(task: P6Task): string[] {
  if (!isOwn(task)) return m5TaskAnswers(task as M5Task);
  switch (task.t) {
    case 'cards':
      if (task.mode === 'dot') return [`se colorează: ${task.cells.filter((c) => c.answer === 'da').map((c) => c.name).join(', ')}`];
      return task.cells.map((c, i) => `${letterOf(i)} ${c.name}: ${c.answer}`);
    case 'faces':
      return task.rows.every((r) => r.answer === null)
        ? ['răspuns personal: copilul spune de ce a ales fața']
        : task.rows.map((r, i) => `${letterOf(i)} ${r.answer === null ? 'răspuns personal' : task.faces[r.answer].name}`);
    case 'sentences':
      if (task.free) return ['răspuns liber: câte o linie pentru fiecare cuvânt al propoziției spuse'];
      return task.rows.map((r, i) => (r.show ? `${letterOf(i)} ${words(r.words)}` : `${letterOf(i)} „${r.sentence}” – ${words(r.words)}`));
    case 'groups':
      return task.items.map((g, i) => `${lab(i, task.items.length)}${groupExpr(g)}`);
    case 'nets':
      return task.nets.map((n, i) => `${letterOf(i)} ${n.cube ? 'DA' : 'NU'}`);
    case 'bignet':
      return ['cubul lipit'];
  }
}

/** The answers of a set, task by task, numbered as on the page. */
export function p6KeySection(item: string): KeySection | null {
  if (!isP6Item(item)) return null;
  const sheet = p6Sheet(item);
  const many = sheet.tasks.length > 1;
  const entries = sheet.tasks.flatMap((t, i) => p6TaskAnswers(t).map((a) => (many ? `${i + 1}. ${a}` : a)));
  const longest = Math.max(...entries.map((e) => e.length));
  return { title: p6Label(item), entries, perLine: longest > 40 ? 1 : longest > 24 ? 2 : 3 };
}
