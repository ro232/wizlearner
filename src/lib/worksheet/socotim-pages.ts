import type { DrawOp, PageOps, Pt } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { iconOps, silhouetteOps } from '@/lib/hints/icons';
import { INK, MUTED, PAPER } from './rows';
import type { KeySection } from './answer-key';
import { BOTTOM, CELL_STROKE, H, M, SOFT, W, adultNote, exampleRing, exampleTag, fitSize, footer, frame } from './page-kit';
import { composeOf, dividerOp, freeAreaOps, secondHeadingOps, splitRoom, type ComposeSettings } from './compose';
import { textWidthMm } from '@/lib/book/text';
import { FISE2_LEVELS, fise2KindOf, isPicMathItem, socThemeOf, type SocTheme } from './fise2-sets';
import {
  CMPG_ROWS, SOC_THEME_DEFS, cmpSign, cmpgAnswerText, cmpgSheet, socAnswerText, socBlock, socResult, socSheet, socThemeSheet,
  type CmpgRow, type CmpgSheet, type SocExercise, type SocSheet,
} from './socotim';
import { currentVariant } from './variant';

/**
 * The pages of „Socotim cu imagini” and „Compară grupurile” (socotim.ts has the numbers): cards of the soft colour of the
 * math pages, one scene each, the sentence of the scene over it and the boxes to write in next to it (under it in a
 * narrow column). The pictures of a page all have one size, the largest that fits every scene of the page: in rows of
 * five (up to 10), in rows of ten made of two fives (up to 20), so they are counted the way they are taught.
 *
 * „Aranjarea paginii” (compose.ts): the scenes in one or two columns, in the whole page, 3/4 or 1/2 of it, with writing
 * lines, an empty box or another set of scenes under them (composedPicPage, called by compose-games.ts).
 */

const CROSS = '#C2410C';
/** The pale shape of a picture that is gone (flown away, melted). */
const GONE = '#E2E8F0';
const ARROW = '#64748B';
/** The example's answers: light orange, as on the other sheets. */
const MODEL = '#EFB27A';
const TEXT = '#334155';

const SOC_TITLES: string[] = [
  'Socotim cu imagini: câte au rămas?',
  'Socotim cu imagini: câte sunt acum?',
  'Socotim cu imagini: scăderi până la 10',
  'Socotim cu imagini: adunări până la 10',
  'Socotim cu imagini: adunări și scăderi până la 10',
  'Socotim cu imagini: adunări și scăderi până la 20',
];
const CMPG_TITLES = ['Compară grupurile: unde sunt mai multe?', 'Compară grupurile: <, > sau ='];
const LEVEL_SHORT: Record<string, string> = { presc: 'Grădiniță', CP: 'CP', I: 'Clasa I', II: 'Clasa a II-a' };

/** The theme in the title of its page: „Socotim cu imagini: oameni de zăpadă și fulgi”. */
const THEME_IN_TITLE: Record<SocTheme, string> = {
  pasari: 'păsări pe sârmă', baloane: 'baloane', pesti: 'pești în acvariu', prajituri: 'prăjituri', rate: 'rațe pe lac', lumanari: 'lumânări pe tort',
  mere: 'mere', iarna: 'oameni de zăpadă și fulgi', primavara: 'flori de primăvară', toamna: 'frunze de toamnă',
};

/** The title of a page of these sets. */
export function picMathTitle(item: string): string {
  const theme = socThemeOf(item);
  if (theme) return `Socotim cu imagini: ${THEME_IN_TITLE[theme]}`;
  const [kind, n] = item.split(':');
  return kind === 'cmpg' ? CMPG_TITLES[Number(n) - 1] : SOC_TITLES[Number(n) - 1];
}

/** The name of an item in the generator, the catalogue and the answers page. */
export function picMathLabel(item: string): string {
  const theme = socThemeOf(item);
  if (theme) return `Socotim cu imagini: ${SOC_THEME_DEFS[theme].title}`;
  const [kind, n] = item.split(':');
  const level = (kind === 'cmpg' ? FISE2_LEVELS.cmpg : FISE2_LEVELS.soc)[Number(n) - 1];
  const title = kind === 'cmpg' ? CMPG_TITLES[Number(n) - 1] : SOC_TITLES[Number(n) - 1];
  return `${title} (${level === 'presc' ? 'grădiniță' : level === 'CP' ? 'clasa pregătitoare' : 'clasa I'})`;
}

/** The button of an item in the picker: „CP: scăderi până la 10”, „🐦 Păsări pe sârmă”. */
export function picMathShortLabel(item: string): string {
  const theme = socThemeOf(item);
  if (theme) return `${SOC_THEME_DEFS[theme].icon} ${SOC_THEME_DEFS[theme].title}`;
  const [kind, n] = item.split(':');
  const level = (kind === 'cmpg' ? FISE2_LEVELS.cmpg : FISE2_LEVELS.soc)[Number(n) - 1];
  const title = kind === 'cmpg' ? CMPG_TITLES[Number(n) - 1] : SOC_TITLES[Number(n) - 1];
  return `${LEVEL_SHORT[level]}: ${title.split(': ')[1]}`;
}

// ───────────────────────── the sheet of an item ─────────────────────────

/** The scenes of an item for the sheet's class (the theme pages follow the class). */
export function socSheetOf(config: Pick<WorksheetConfig, 'curriculumLevel'>, item: string, variant = currentVariant()): SocSheet | null {
  const theme = socThemeOf(item);
  if (theme) return socThemeSheet(theme, config.curriculumLevel, variant);
  if (fise2KindOf(item) !== 'soc') return null;
  return socSheet(Number(item.split(':')[1]), variant);
}

const hasOp = (s: SocSheet, op: '+' | '-') => s.exercises.some((e) => e.op === op);

/** The instruction of a page of scenes. */
export function socInstruction(s: SocSheet): string {
  if (s.answer === 'count') return hasOp(s, '+') && hasOp(s, '-') ? 'Numără câte sunt la sfârșit și scrie numărul în căsuță.' : hasOp(s, '+') ? 'Numără câte sunt acum și scrie numărul în căsuță.' : 'Numără câte au rămas și scrie numărul în căsuță.';
  if (s.answer === 'op') return 'Numără și scrie numerele și rezultatul în căsuțe.';
  return 'Scrie operația: numerele, semnul în cerc și rezultatul.';
}

/** The line under the instruction: what the marks mean. */
export function socHelp(s: SocSheet): string {
  const sub = 'Tăiate, sparte, stinse, topite sau care pleacă: se scad.';
  const add = 'În chenarul punctat vin în plus: se adună.';
  if (hasOp(s, '+') && hasOp(s, '-')) return `${sub} ${add}`;
  return hasOp(s, '+') ? `Numără întâi grupul, apoi pe cele care vin. ${add}` : `Numără toate imaginile. ${sub}`;
}

/** The instruction of an item for the sheet's class (the suggestion of „Aranjarea paginii”). */
export function picMathInstruction(config: Pick<WorksheetConfig, 'curriculumLevel'>, item: string): string {
  if (fise2KindOf(item) === 'cmpg') return cmpgInstruction(cmpgSheet(Number(item.split(':')[1])));
  const sheet = socSheetOf(config, item);
  return sheet ? socInstruction(sheet) : '';
}

// ───────────────────────── one scene ─────────────────────────

/** Horizontal and vertical pitch of the pictures, in picture sizes. */
const PH = 1.22;
const PV = 1.32;
/** The extra space after five pictures in a row of ten. */
const FIVE_GAP = 0.35;
/** The candles: pitch and extra space after five, in picture sizes. */
const CANDLE = 0.62;

interface SceneDims {
  /** Width and height in picture sizes. */
  w: number;
  h: number;
}

const perRow = (range: number) => (range > 10 ? 10 : 5);
const arriveCols = (b: number, range: number) => (range > 10 ? (b <= 5 ? b : Math.ceil(b / 2)) : b <= 3 ? b : Math.ceil(b / 2));

/** The width of a row of `n` pictures of a group whose rows hold `per` (the gap after five in a row of ten). */
const rowWidth = (n: number, per: number) => Math.min(n, per) * PH - (PH - 1) + (per === 10 && n > 5 ? FIVE_GAP : 0);
/** One cake: up to ten candles. */
const cakeWidth = (n: number) => n * CANDLE + (n > 5 ? 0.3 : 0) + 0.7;
const cakes = (a: number) => (a > 10 ? [10, a - 10] : [a]);

/** How much room a scene takes, in picture sizes (so one size can be chosen for the page). */
function sceneDims(e: SocExercise, range: number): SceneDims {
  const def = SOC_THEME_DEFS[e.theme];
  if (def.setting === 'cake') return { w: cakes(e.a).reduce((s, n) => s + cakeWidth(n), 0) + (e.a > 10 ? 0.6 : 0), h: 2.45 };
  const per = perRow(range);
  const rows = Math.ceil(e.a / per);
  const pad = def.setting === 'lake' || def.setting === 'tank' ? 0.7 : def.setting === 'none' ? 0 : 0.5;
  let w = rowWidth(per, per) + pad;
  let h = rows * PV + (def.setting === 'tank' ? 0.25 : 0);
  if (e.op === '+') {
    const c = arriveCols(e.b, range);
    w += 1.6 + c * PH + 0.3;
    h = Math.max(h, Math.ceil(e.b / c) * PV + 0.2);
  }
  return { w, h: Math.max(h, PV) };
}

/** A small arrow: a dashed curve from `a` to `b` with its head at `b`. */
function arrowOps(a: Pt, b: Pt, s: number, dashed = true, width = 0.45): DrawOp[] {
  const mid = { x: (a.x + b.x) / 2 + (b.y - a.y) * 0.25, y: (a.y + b.y) / 2 - (b.x - a.x) * 0.25 };
  const ang = Math.atan2(b.y - mid.y, b.x - mid.x);
  const hl = Math.max(1.2, s * 0.16);
  const head = [b, { x: b.x - hl * Math.cos(ang - 0.45), y: b.y - hl * Math.sin(ang - 0.45) }, { x: b.x - hl * Math.cos(ang + 0.45), y: b.y - hl * Math.sin(ang + 0.45) }];
  return [
    { t: 'path', subpaths: [{ start: a, segs: [{ kind: 'C', c1: mid, c2: mid, p: b }] }], stroke: ARROW, strokeWidth: width, cap: 'round', ...(dashed ? { dash: [1, 0.8] } : {}) },
    { t: 'polygon', points: head, fill: ARROW },
  ];
}

/** A bold straight arrow from `a` to `b` (the ones that come, towards the group). */
function straightArrow(a: Pt, b: Pt, head: number): DrawOp[] {
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const back = { x: b.x - head * 0.8 * Math.cos(ang), y: b.y - head * 0.8 * Math.sin(ang) };
  return [
    { t: 'line', x1: a.x, y1: a.y, x2: back.x, y2: back.y, stroke: ARROW, strokeWidth: 0.9 },
    { t: 'polygon', points: [b, { x: b.x - head * Math.cos(ang - 0.5), y: b.y - head * Math.sin(ang - 0.5) }, { x: b.x - head * Math.cos(ang + 0.5), y: b.y - head * Math.sin(ang + 0.5) }], fill: ARROW },
  ];
}

/** A balloon that burst: a jagged star where it was, and what is left of its string. */
function popOps(cx: number, cy: number, s: number): DrawOp[] {
  const pts: Pt[] = [];
  for (let i = 0; i < 14; i++) {
    const r = (i % 2 ? 0.2 : 0.42) * s * (i % 4 === 0 ? 1.08 : 1);
    const a = (i / 14) * Math.PI * 2 - Math.PI / 2;
    pts.push({ x: cx + r * Math.cos(a), y: cy - s * 0.1 + r * Math.sin(a) });
  }
  return [
    { t: 'polygon', points: pts, fill: '#FFF7ED', stroke: '#EA580C', strokeWidth: 0.45 },
    { t: 'path', subpaths: [{ start: { x: cx, y: cy + s * 0.25 }, segs: [{ kind: 'C', c1: { x: cx - s * 0.08, y: cy + s * 0.33 }, c2: { x: cx + s * 0.08, y: cy + s * 0.4 }, p: { x: cx, y: cy + s * 0.48 } }] }], stroke: '#94A3B8', strokeWidth: 0.35 },
  ];
}

function crossOps(cx: number, cy: number, s: number): DrawOp[] {
  const d = s * 0.44;
  return [
    { t: 'line', x1: cx - d, y1: cy - d, x2: cx + d, y2: cy + d, stroke: CROSS, strokeWidth: 0.75 },
    { t: 'line', x1: cx - d, y1: cy + d, x2: cx + d, y2: cy - d, stroke: CROSS, strokeWidth: 0.75 },
  ];
}

/** A picture that is gone: its pale shape, and the way it went (up, down). */
function goneOps(picture: string, cx: number, cy: number, s: number, way: 'up' | 'right' | 'down'): DrawOp[] {
  const ops = silhouetteOps(picture, cx, cy, s, GONE) ?? [];
  if (way === 'down') ops.push(...arrowOps({ x: cx + s * 0.05, y: cy + s * 0.1 }, { x: cx + s * 0.42, y: cy + s * 0.62 }, s));
  else ops.push(...arrowOps({ x: cx, y: cy - s * 0.05 }, { x: cx + s * 0.5, y: cy - s * 0.6 }, s));
  return ops;
}

/** A melted snowman or snowflake: its pale shape and a puddle under it. */
function meltOps(picture: string, cx: number, cy: number, s: number): DrawOp[] {
  // smaller, sunk into a puddle: what is left of it
  const k = 0.6;
  const ops: DrawOp[] = [{ t: 'rect', x: cx - s * 0.46, y: cy + s * 0.3, w: s * 0.92, h: s * 0.2, rx: s * 0.1, fill: '#DBEAFE', stroke: '#93C5FD', strokeWidth: 0.35 }];
  ops.push(...(silhouetteOps(picture, cx, cy + s * (0.5 - k / 2) - s * 0.08, s * k, '#CBD5E1') ?? []));
  return ops;
}

/** The centre of picture i of a group: rows of `per`, left aligned at x0, the first row centred on y0. */
function slot(i: number, per: number, s: number, x0: number, y0: number): Pt {
  const c = i % per;
  const r = Math.floor(i / per);
  return { x: x0 + s / 2 + c * PH * s + (per === 10 && c >= 5 ? FIVE_GAP * s : 0), y: y0 + r * PV * s };
}

/** The setting under or around a group: a wire, a lake, an aquarium, a plate, a flower bed, a branch. */
function settingOps(setting: string, x0: number, x1: number, rowYs: number[], s: number): DrawOp[] {
  const ops: DrawOp[] = [];
  const top = rowYs[0] - s * 0.62;
  const bottom = rowYs[rowYs.length - 1] + s * 0.62;
  switch (setting) {
    case 'wire':
      for (const y of rowYs) {
        const wy = y + s * 0.44;
        ops.push({ t: 'path', subpaths: [{ start: { x: x0, y: wy }, segs: [{ kind: 'C', c1: { x: x0 + (x1 - x0) / 3, y: wy + s * 0.1 }, c2: { x: x0 + (2 * (x1 - x0)) / 3, y: wy + s * 0.1 }, p: { x: x1, y: wy } }] }], stroke: '#475569', strokeWidth: 0.5 });
        for (const px of [x0, x1]) ops.push({ t: 'rect', x: px - 0.6, y: wy - 1.2, w: 1.2, h: 2.4, rx: 0.3, fill: '#94A3B8' });
      }
      break;
    case 'lake':
      ops.push({ t: 'rect', x: x0, y: top + s * 0.18, w: x1 - x0, h: bottom - top - s * 0.1, rx: Math.min(s * 0.9, (bottom - top) / 2), fill: '#DBEAFE', stroke: '#93C5FD', strokeWidth: 0.45 });
      break;
    case 'tank': {
      const b = bottom + s * 0.2;
      ops.push({ t: 'rect', x: x0, y: top, w: x1 - x0, h: b - top, rx: 1.5, fill: '#E0F2FE', stroke: '#7DD3FC', strokeWidth: 0.55 });
      ops.push({ t: 'rect', x: x0 + 0.3, y: b - s * 0.2, w: x1 - x0 - 0.6, h: s * 0.2 - 0.3, rx: 0.8, fill: '#FDE68A' });
      break;
    }
    case 'plate':
      for (const y of rowYs) ops.push({ t: 'rect', x: x0, y: y + s * 0.34, w: x1 - x0, h: s * 0.2, rx: s * 0.1, fill: '#F1F5F9', stroke: '#CBD5E1', strokeWidth: 0.4 });
      break;
    case 'bed':
      for (const y of rowYs) ops.push({ t: 'rect', x: x0, y: y + s * 0.42, w: x1 - x0, h: s * 0.2, rx: s * 0.1, fill: '#E7D3B5', stroke: '#C8A97E', strokeWidth: 0.4 });
      break;
    case 'branch':
      for (const y of rowYs) {
        const by = y - s * 0.5;
        ops.push({ t: 'path', subpaths: [{ start: { x: x0, y: by + s * 0.06 }, segs: [{ kind: 'C', c1: { x: x0 + (x1 - x0) / 3, y: by - s * 0.08 }, c2: { x: x0 + (2 * (x1 - x0)) / 3, y: by + s * 0.08 }, p: { x: x1, y: by - s * 0.02 } }] }], stroke: '#92400E', strokeWidth: 0.9, cap: 'round' });
      }
      break;
  }
  return ops;
}

/** The candles on one or two cakes, `out` of them blown out (by index); returns the ops. */
function cakeOps(e: SocExercise, x0: number, cy: number, s: number): DrawOp[] {
  const ops: DrawOp[] = [];
  const out = new Set(e.marked);
  let x = x0;
  let i = 0;
  const bodyTop = cy + s * 0.35;
  for (const n of cakes(e.a)) {
    const w = cakeWidth(n) * s;
    // the cake: body, cream, plate
    ops.push({ t: 'rect', x: x - s * 0.12, y: bodyTop + s * 0.82, w: w + s * 0.24, h: s * 0.14, rx: s * 0.07, fill: '#F1F5F9', stroke: '#CBD5E1', strokeWidth: 0.35 });
    ops.push({ t: 'rect', x, y: bodyTop, w, h: s * 0.85, rx: s * 0.12, fill: '#FBCFE8', stroke: '#DB2777', strokeWidth: 0.45 });
    ops.push({ t: 'rect', x, y: bodyTop, w, h: s * 0.22, rx: s * 0.1, fill: '#FFF1F2', stroke: '#DB2777', strokeWidth: 0.35 });
    for (let k = 0; k < n; k++, i++) {
      const cx = x + s * 0.35 + s * CANDLE * (k + 0.5) + (k >= 5 ? 0.3 * s : 0) - s * 0.0;
      const ch = s * 0.75;
      ops.push({ t: 'rect', x: cx - s * 0.1, y: bodyTop - ch, w: s * 0.2, h: ch, rx: s * 0.04, fill: k % 2 ? '#BFDBFE' : '#FDE68A', stroke: '#64748B', strokeWidth: 0.3 });
      const fy = bodyTop - ch - s * 0.06;
      if (out.has(i)) {
        // blown out: a thin curl of smoke
        ops.push({ t: 'path', subpaths: [{ start: { x: cx, y: fy }, segs: [{ kind: 'C', c1: { x: cx - s * 0.18, y: fy - s * 0.15 }, c2: { x: cx + s * 0.18, y: fy - s * 0.3 }, p: { x: cx, y: fy - s * 0.48 } }] }], stroke: '#94A3B8', strokeWidth: 0.35, cap: 'round' });
      } else {
        const fh = s * 0.42;
        ops.push({ t: 'path', subpaths: [{ start: { x: cx, y: fy - fh }, segs: [{ kind: 'C', c1: { x: cx + s * 0.2, y: fy - fh * 0.45 }, c2: { x: cx + s * 0.14, y: fy }, p: { x: cx, y: fy } }, { kind: 'C', c1: { x: cx - s * 0.14, y: fy }, c2: { x: cx - s * 0.2, y: fy - fh * 0.45 }, p: { x: cx, y: fy - fh } }] }], fill: '#F59E0B', closed: true });
        ops.push({ t: 'circle', cx, cy: fy - fh * 0.32, r: s * 0.06, fill: '#FEF3C7' });
      }
    }
    x += w + s * 0.6;
  }
  return ops;
}

/** One scene in the box (x, y, w, h), its pictures `s` mm across, left aligned and centred vertically. */
function sceneOps(e: SocExercise, range: number, x: number, y: number, h: number, s: number): DrawOp[] {
  const def = SOC_THEME_DEFS[e.theme];
  const dims = sceneDims(e, range);
  const ops: DrawOp[] = [];
  const top = y + (h - dims.h * s) / 2;
  if (def.setting === 'cake') return cakeOps(e, x, top + dims.h * s * 0.5 - s * 0.35, s);
  const per = perRow(range);
  const rows = Math.ceil(e.a / per);
  const pad = def.setting === 'lake' || def.setting === 'tank' ? 0.35 * s : def.setting === 'none' ? 0 : 0.25 * s;
  const gx = x + pad;
  const mainH = rows * PV * s;
  const gy = top + (dims.h * s - mainH) / 2 + (PV * s) / 2 - (def.setting === 'tank' ? 0.12 * s : 0);
  const rowYs = Array.from({ length: rows }, (_, r) => gy + r * PV * s);
  const groupW = rowWidth(per, per) * s;
  ops.push(...settingOps(def.setting, x, gx + groupW + pad, rowYs, s));
  const marked = new Set(e.marked);
  const sub = def.sub;
  for (let i = 0; i < e.a; i++) {
    const p = slot(i, per, s, gx, gy);
    if (!marked.has(i)) ops.push(...iconOps(e.picture, p.x, p.y, s));
    else if (sub?.mark === 'cross') ops.push(...iconOps(e.picture, p.x, p.y, s), ...crossOps(p.x, p.y, s));
    else if (sub?.mark === 'pop') ops.push(...popOps(p.x, p.y, s));
    else if (sub?.mark === 'melt') ops.push(...meltOps(e.picture, p.x, p.y, s));
    else ops.push(...goneOps(e.picture, p.x, p.y, s, sub?.away ?? 'up'));
  }
  if (e.op === '+') {
    // the ones that come: in a dashed frame on the right, an arrow towards the group
    const c = arriveCols(e.b, range);
    const fx = gx + groupW + pad + 1.6 * s;
    const fRows = Math.ceil(e.b / c);
    const fh = fRows * PV * s + 0.2 * s;
    const fy = top + (dims.h * s - fh) / 2;
    const fw = c * PH * s + 0.3 * s;
    ops.push({ t: 'rect', x: fx, y: fy, w: fw, h: fh, rx: 1.6, stroke: MUTED, strokeWidth: 0.45, dash: [1.3, 1] });
    for (let k = 0; k < e.b; k++) {
      const p = slot(k, c, s, fx + 0.15 * s + ((PH - 1) * s) / 2, fy + 0.1 * s + (PV * s) / 2);
      ops.push(...iconOps(e.picture, p.x, p.y, s));
    }
    const ay = top + (dims.h * s) / 2;
    ops.push(...straightArrow({ x: fx - 0.25 * s, y: ay }, { x: gx + groupW + pad + 0.25 * s, y: ay }, Math.max(2, s * 0.28)));
  }
  return ops;
}

// ───────────────────────── the answer boxes ─────────────────────────

const BOX_W = 12;
const BOX_H = 11;
const SIGN_W = 9;
const GAP = 1.8;

/** The width of the answer of a page's scenes. */
function answerWidth(s: SocSheet): number {
  if (s.answer === 'count') return 24 + BOX_W + 2;
  return 3 * BOX_W + 2 * SIGN_W + 4 * GAP;
}

function writeBox(ops: DrawOp[], x: number, cy: number, w = BOX_W): void {
  ops.push({ t: 'rect', x, y: cy - BOX_H / 2, w, h: BOX_H, rx: 1.6, fill: PAPER, stroke: INK, strokeWidth: 0.5 });
}

/** The answer of one scene at (x, cy); the example gets its numbers in light orange. */
function answerOps(sheet: SocSheet, e: SocExercise, x: number, cy: number, example: boolean): DrawOp[] {
  const ops: DrawOp[] = [];
  const model = (text: string, bx: number, w = BOX_W) => {
    if (example) ops.push({ t: 'text', x: bx + w / 2, y: cy + 2.6, text, size: 7.2, fill: MODEL, weight: 'bold', align: 'center' });
  };
  if (sheet.answer === 'count') {
    const label = e.op === '+' ? 'Acum sunt:' : 'Au rămas:';
    ops.push({ t: 'text', x: x + 24 - 1.5, y: cy + 1.4, text: label, size: fitSize(label, 4, 22), fill: INK, weight: 'bold', align: 'right' });
    writeBox(ops, x + 24, cy, BOX_W + 2);
    model(String(socResult(e)), x + 24, BOX_W + 2);
    return ops;
  }
  let cx = x;
  writeBox(ops, cx, cy);
  model(String(e.a), cx);
  cx += BOX_W + GAP;
  if (sheet.answer === 'op') ops.push({ t: 'text', x: cx + SIGN_W / 2, y: cy + 2.6, text: e.op === '+' ? '+' : '−', size: 7.5, fill: INK, weight: 'bold', align: 'center' });
  else {
    ops.push({ t: 'circle', cx: cx + SIGN_W / 2, cy, r: 4, fill: PAPER, stroke: INK, strokeWidth: 0.45 });
    if (example) ops.push({ t: 'text', x: cx + SIGN_W / 2, y: cy + 2.2, text: e.op === '+' ? '+' : '−', size: 6, fill: MODEL, weight: 'bold', align: 'center' });
  }
  cx += SIGN_W + GAP;
  writeBox(ops, cx, cy);
  model(String(e.b), cx);
  cx += BOX_W + GAP;
  ops.push({ t: 'text', x: cx + SIGN_W / 2, y: cy + 2.6, text: '=', size: 7.5, fill: INK, weight: 'bold', align: 'center' });
  cx += SIGN_W + GAP;
  writeBox(ops, cx, cy);
  model(String(socResult(e)), cx);
  return ops;
}

// ───────────────────────── the cards ─────────────────────────

/**
 * How a card is laid out: the boxes next to the scene (a wide card, up to 10), over it on the right of the sentence (a wide
 * card, up to 20: the scene takes the whole width), or under it (a narrow column of a composed page).
 */
type CardMode = 'side' | 'top' | 'stacked';
/** A card is laid out with its boxes next to (or over) the scene when it is at least this wide. */
const WIDE = 150;
const cardMode = (sheet: SocSheet, cardW: number): CardMode => (cardW < WIDE ? 'stacked' : sheet.range > 10 ? 'top' : 'side');
/** The smallest card of each mode that still reads well (mm): a scene of one row and its boxes. */
const CARD_MIN: Record<CardMode, number> = { side: 31, top: 38, stacked: 44 };
const MAX_PICTURE = 12;
const MIN_PICTURE = 6.2;
/** The top of the scene in a card, and the room under it. */
const SCENE_TOP: Record<CardMode, number> = { side: 9, top: 16, stacked: 9 };

/** The room of the scene of a card: what the boxes leave next to it, or the whole card under its number. */
function sceneRoom(sheet: SocSheet, cardW: number, cardH: number): { w: number; h: number } {
  const mode = cardMode(sheet, cardW);
  if (mode === 'side') return { w: cardW - 11 - answerWidth(sheet) - 12, h: cardH - 12 };
  if (mode === 'top') return { w: cardW - 11 - 5, h: cardH - SCENE_TOP.top - 3 };
  return { w: cardW - 11 - 4, h: cardH - 9 - BOX_H - 6 };
}

/** The size of the pictures of a block of cards, the same for all, the largest that fits every scene. */
function pictureSize(sheet: SocSheet, exercises: SocExercise[], cardW: number, cardH: number): number {
  const room = sceneRoom(sheet, cardW, cardH);
  return Math.min(MAX_PICTURE, ...exercises.map((e) => {
    const d = sceneDims(e, sheet.range);
    return Math.min(room.w / d.w, room.h / d.h);
  }));
}

/** One card: label, sentence, scene, boxes; the example tagged. */
function cardOps(sheet: SocSheet, e: SocExercise, label: string, x: number, y: number, w: number, h: number, s: number, example: boolean, shift = 0): DrawOp[] {
  const ops: DrawOp[] = [];
  const mode = cardMode(sheet, w);
  const aw = answerWidth(sheet);
  ops.push({ t: 'rect', x, y: y + 1.2, w, h: h - 2.4, rx: 4, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.4 });
  ops.push({ t: 'text', x: x + 4, y: y + 7, text: label, size: 3.8, fill: MUTED, weight: 'bold' });
  const room = w - 11 - (mode === 'top' ? aw + 10 : example ? 16 : 4);
  ops.push({ t: 'text', x: x + 11, y: y + 7, text: e.caption, size: fitSize(e.caption, 3.5, room), fill: TEXT });
  if (example) exampleTag(ops, x + w - 4, y + 7, 'right');
  const area = sceneRoom(sheet, w, h);
  ops.push(...sceneOps(e, sheet.range, x + 11 + shift, y + SCENE_TOP[mode], area.h, s));
  if (mode === 'side') ops.push(...answerOps(sheet, e, x + w - 5 - aw, y + 9 + (h - 12) / 2, example));
  else if (mode === 'top') ops.push(...answerOps(sheet, e, x + w - 5 - aw, y + 2.4 + BOX_H / 2, example));
  else ops.push(...answerOps(sheet, e, x + 11, y + h - 3.5 - BOX_H / 2, example));
  return ops;
}

/** How many cards a box holds in `cols` columns. */
export function socCapacity(sheet: SocSheet, cols: number, width: number, height: number): number {
  const cardW = width / cols - (cols > 1 ? 2 : 0);
  return Math.max(0, Math.floor(height / CARD_MIN[cardMode(sheet, cardW)])) * cols;
}

/**
 * The cards of a sheet in a box, column after column, numbered from `first`. Returns the ops and the picture size used
 * (the tests check it never gets too small to count).
 */
export function socCardsOps(sheet: SocSheet, x0: number, x1: number, top: number, bottom: number, cols = 1, first = 1, withExample = sheet.example): { ops: DrawOp[]; size: number } {
  const ops: DrawOp[] = [];
  const n = sheet.exercises.length;
  const rows = Math.ceil(n / cols);
  const gapX = cols > 1 ? 4 : 0;
  const cardW = (x1 - x0 - gapX * (cols - 1)) / cols;
  const cardH = Math.min(58, (bottom - top) / rows);
  const s = pictureSize(sheet, sheet.exercises, cardW, cardH);
  // the scenes of the block as one column, in the middle of the room the boxes leave (left aligned among themselves)
  const widest = Math.max(...sheet.exercises.map((e) => sceneDims(e, sheet.range).w)) * s;
  const shift = Math.max(0, (sceneRoom(sheet, cardW, cardH).w - widest) / 2);
  const y0 = top + (bottom - top - cardH * rows) / 2;
  sheet.exercises.forEach((e, i) => {
    const c = Math.floor(i / rows);
    const r = i % rows;
    ops.push(...cardOps(sheet, e, `${first + i}.`, x0 + c * (cardW + gapX), y0 + r * cardH, cardW, cardH, s, withExample && i === 0, shift));
  });
  return { ops, size: s };
}

/** The note for the adult under a page of scenes. */
function socNote(sheet: SocSheet): string {
  const range = sheet.range === 10 ? 'până la 10' : 'până la 20';
  const ex = sheet.example ? ' Primul desen este exemplul, completat cu portocaliu.' : '';
  if (sheet.answer === 'count') return `Pentru adult: citiți propoziția de deasupra desenului; copilul numără și scrie doar rezultatul (${range}).${ex}`;
  if (sheet.answer === 'op') return `Pentru adult: copilul numără toate imaginile, apoi pe cele marcate sau care vin; semnul este scris (${range}).${ex}`;
  return `Pentru adult: copilul alege singur semnul după desen: tăiate sau care pleacă (−), în chenarul punctat (+); ${range}.${ex}`;
}

function socPage(config: WorksheetConfig, item: string, sheet: SocSheet, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const own = composeOf(config).instruction;
  const top = frame(ops, config, picMathTitle(item), socInstruction(sheet), own ? undefined : socHelp(sheet));
  ops.push(...socCardsOps(sheet, M, W - M, top + 1, BOTTOM).ops);
  adultNote(ops, socNote(sheet));
  footer(ops, tier);
  return { width: W, height: H, ops };
}

// ───────────────────────── Compară grupurile ─────────────────────────

export function cmpgInstruction(sheet: CmpgSheet): string {
  return sheet.level === 'presc' ? 'Unde sunt mai multe? Încercuiește grupul mai mare.' : 'Numără, scrie numărul sub fiecare grup și semnul în cerc.';
}

/** The pictures of one group in its frame (rows of five), `s` mm across, centred. */
function groupOps(n: number, picture: string, x: number, y: number, w: number, h: number, s: number): DrawOp[] {
  const ops: DrawOp[] = [];
  const rows = Math.ceil(n / 5);
  const gw = rowWidth(5, 5) * s;
  const gx = x + (w - gw) / 2;
  const gy = y + h / 2 - ((rows - 1) * PV * s) / 2;
  for (let i = 0; i < n; i++) {
    const p = slot(i, 5, s, gx, gy);
    ops.push(...iconOps(picture, p.x, p.y, s));
  }
  return ops;
}

/** The smallest row of a comparison in a composed block (mm): with the boxes (CP), without (grădiniță). */
const CMPG_MIN_CP = 38;
const CMPG_MIN_PRESC = 30;

/** The rows of a comparison sheet in a box; the first row is the example. */
export function cmpgRowsOps(sheet: CmpgSheet, rows: CmpgRow[], x0: number, x1: number, top: number, bottom: number, first = 1, withExample = true): { ops: DrawOp[]; size: number } {
  const ops: DrawOp[] = [];
  const cp = sheet.level === 'CP';
  const rowH = Math.min(52, (bottom - top) / rows.length);
  const mid = cp ? 22 : 14;
  const frameW = (x1 - x0 - 13 - mid) / 2;
  const frameH = rowH - (cp ? 17 : 6);
  const s = Math.min(11, (frameW - 4) / rowWidth(5, 5), (frameH - 3) / (2 * PV - (PV - 1)));
  const y0 = top + (bottom - top - rowH * rows.length) / 2;
  rows.forEach((r, i) => {
    const y = y0 + i * rowH;
    const example = withExample && i === 0;
    ops.push({ t: 'text', x: x0, y: y + 7, text: `${first + i}.`, size: 3.8, fill: MUTED, weight: 'bold' });
    const lx = x0 + 13;
    const rx = lx + frameW + mid;
    const fy = y + 2;
    for (const [fx, n] of [[lx, r.left], [rx, r.right]] as const) {
      ops.push({ t: 'rect', x: fx, y: fy, w: frameW, h: frameH, rx: 4, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.45 });
      ops.push(...groupOps(n, r.picture, fx, fy, frameW, frameH, s));
      if (cp) {
        const bx = fx + frameW / 2 - BOX_W / 2;
        writeBox(ops, bx, fy + frameH + 2 + BOX_H / 2);
        if (example) ops.push({ t: 'text', x: bx + BOX_W / 2, y: fy + frameH + 2 + BOX_H / 2 + 2.6, text: String(n), size: 7.2, fill: MODEL, weight: 'bold', align: 'center' });
      }
    }
    if (cp) {
      const cx = lx + frameW + mid / 2;
      const cy = fy + frameH + 2 + BOX_H / 2;
      ops.push({ t: 'circle', cx, cy, r: 5, fill: PAPER, stroke: INK, strokeWidth: 0.5 });
      if (example) ops.push({ t: 'text', x: cx, y: cy + 2.5, text: cmpSign(r.left, r.right), size: 7, fill: MODEL, weight: 'bold', align: 'center' });
    }
    if (example) {
      if (!cp) {
        const fx = r.left > r.right ? lx : rx;
        ops.push(exampleRing(fx - 1.6, fy - 1.2, frameW + 3.2, frameH + 2.4));
      }
      exampleTag(ops, x0, y + 11.5);
    }
  });
  return { ops, size: s };
}

function cmpgPage(config: WorksheetConfig, item: string, sheet: CmpgSheet, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const own = composeOf(config).instruction;
  const help = sheet.level === 'presc' ? 'În fiecare rând, același fel de imagini: unde sunt mai multe?' : 'Semnele: < mai mic, > mai mare, = la fel de multe. Vârful semnului arată spre numărul mai mic.';
  const top = frame(ops, config, picMathTitle(item), cmpgInstruction(sheet), own ? undefined : help);
  ops.push(...cmpgRowsOps(sheet, sheet.rows, M, W - M, top + 1, BOTTOM).ops);
  adultNote(ops, sheet.level === 'presc' ? 'Pentru adult: primul rând este exemplul. Copilul poate număra cu degetul, apoi încercuiește grupul cu mai multe imagini.' : 'Pentru adult: primul rând este exemplul, completat cu portocaliu. Un singur rând are la fel de multe imagini în ambele grupuri.');
  footer(ops, tier);
  return { width: W, height: H, ops };
}

// ───────────────────────── entry points ─────────────────────────

/** The page of an item of these sets, or null when the item is not one. */
export function buildPicMathPage(config: WorksheetConfig, item: string, tier: Tier): PageOps | null {
  if (!isPicMathItem(item)) return null;
  if (fise2KindOf(item) === 'cmpg') return cmpgPage(config, item, cmpgSheet(Number(item.split(':')[1])), tier);
  const sheet = socSheetOf(config, item);
  return sheet ? socPage(config, item, sheet, tier) : null;
}

/** The answers of the scenes: the operation, and what the child writes when it is only the result. */
const socAnswers = (sheet: SocSheet) => sheet.exercises.map((e) => (sheet.answer === 'count' ? `${socAnswerText(e)} (scrie ${socResult(e)})` : socAnswerText(e)));

/** The answers of an item: the operation of every scene, the sign or the bigger group of every row. */
export function picMathKeySection(config: WorksheetConfig, item: string): KeySection | null {
  if (!isPicMathItem(item)) return null;
  // a composed page (compose.ts): the scenes as that page has them, with its lower part when it is the same set; the lower
  // part of another set's page, when the answers page asks for it as the second set
  const c = composeOf(config);
  if (isComposedPic(c)) {
    // the whole page in one section, numbered as on the page: the upper part, then the set under it
    const { answers } = composedPicPage(config, 'full', item, () => true);
    if (!answers[1]) return answers[0];
    const second = c.second!;
    const family = (i: string) => (fise2KindOf(i) === 'cmpg' ? 'Compară grupurile' : 'Socotim cu imagini');
    // as much of the two names as the line of the answers page holds
    const titles = second === item
      ? [`${answers[0].title} (sus și dedesubt)`, `${picMathTitle(item)} (sus și dedesubt)`]
      : [`${picMathTitle(item)}; dedesubt: ${picMathTitle(second)}`, `${picMathTitle(item)}; dedesubt: ${family(second)}`, `${family(item)}; dedesubt: ${family(second)}`];
    return {
      title: titles.find((t) => textWidthMm(t, 4) * 1.05 <= W - 2 * M) ?? titles[titles.length - 1],
      entries: [...answers[0].entries, ...answers[1].entries.map((e) => e.replace(/^\d+\. /, ''))],
      perLine: Math.min(answers[0].perLine, answers[1].perLine),
      numbered: true,
    };
  }
  if (fise2KindOf(item) === 'cmpg') {
    const sheet = cmpgSheet(Number(item.split(':')[1]));
    return { title: picMathLabel(item), entries: sheet.rows.map((r) => cmpgAnswerText(sheet.level, r)), perLine: sheet.level === 'CP' ? 5 : 1, numbered: true };
  }
  const sheet = socSheetOf(config, item);
  if (!sheet) return null;
  return { title: picMathLabel(item), entries: socAnswers(sheet), perLine: sheet.answer === 'count' ? 2 : 3, numbered: true };
}

// ───────────────────────── „Aranjarea paginii” ─────────────────────────

/** The scenes or rows of one block of a composed page; their answers for the answers page. */
interface PicBlock {
  ops: DrawOp[];
  answers: string[];
  fits: boolean;
}

function picBlock(config: WorksheetConfig, item: string, x0: number, x1: number, top: number, bottom: number, cols: number, block: number, first: number): PicBlock {
  const width = x1 - x0;
  if (fise2KindOf(item) === 'cmpg') {
    const per = FISE2_LEVELS.cmpg[Number(item.split(':')[1]) - 1] === 'CP' ? CMPG_MIN_CP : CMPG_MIN_PRESC;
    const n = Math.max(1, Math.min(CMPG_ROWS + 3, Math.floor((bottom - top) / per)));
    const sheet = cmpgSheet(Number(item.split(':')[1]), currentVariant(), n, block);
    const drawn = cmpgRowsOps(sheet, sheet.rows, x0, x1, top, bottom, first, block === 0);
    return { ops: drawn.ops, answers: sheet.rows.map((r) => cmpgAnswerText(sheet.level, r)), fits: (bottom - top) / n >= per - 0.01 };
  }
  const base = socSheetOf(config, item)!;
  const capacity = socCapacity(base, cols, width, bottom - top);
  const n = Math.max(1, capacity);
  const sheet = socBlock(item, config.curriculumLevel, n, block);
  const drawn = socCardsOps(sheet, x0, x1, top, bottom, cols, first, sheet.example && block === 0);
  return { ops: drawn.ops, answers: socAnswers(sheet), fits: capacity >= 1 && drawn.size >= MIN_PICTURE };
}

/**
 * Whether the scenes are laid out as the teacher asked: in a share of the page, or in two columns (one column is how the
 * page always is: then it stays exactly that page).
 */
export function isComposedPic(c: ComposeSettings): boolean {
  return c.share < 1 || c.cols === 2;
}

/** The second set of a page, when it is one of these sets and this tier draws it. */
function secondPic(c: ComposeSettings, allowed: (item: string) => boolean): string | null {
  return c.second && isPicMathItem(c.second) && allowed(c.second) ? c.second : null;
}

/**
 * A page of scenes laid out as the teacher asked (compose.ts): one or two columns, in a share of the page, free space or
 * another set under it. `fits` is false when the pictures would get too small to count.
 */
export function composedPicPage(config: WorksheetConfig, tier: Tier, item: string, allowed: (item: string) => boolean): { page: PageOps; fits: boolean; answers: KeySection[] } {
  const c = composeOf(config);
  const ops: DrawOp[] = [];
  const cmpg = fise2KindOf(item) === 'cmpg';
  const sheet = cmpg ? null : socSheetOf(config, item);
  const instruction = cmpg ? cmpgInstruction(cmpgSheet(Number(item.split(':')[1]))) : socInstruction(sheet!);
  const top = frame(ops, config, picMathTitle(item), instruction, c.instruction || !sheet ? undefined : socHelp(sheet)) + 1;
  const cols = c.cols === 2 ? 2 : 1;
  const split = c.share < 1 ? splitRoom(top, BOTTOM, c.share) : null;
  // two columns where the pictures stay big enough; else one (the controls say so: gamesLayoutProblem)
  const blockIn = (it: string, y0: number, y1: number, block: number, first: number) => {
    const two = fise2KindOf(it) !== 'cmpg' && cols === 2 ? picBlock(config, it, M, W - M, y0, y1, 2, block, first) : null;
    return two?.fits ? two : { ...picBlock(config, it, M, W - M, y0, y1, 1, block, first), ...(two ? { fits: false } : {}) };
  };
  const firstBlock = blockIn(item, top, split ? split.first[1] : BOTTOM, 0, 1);
  ops.push(...firstBlock.ops);
  let fits = firstBlock.fits;
  const answers: KeySection[] = [{ title: picMathLabel(item), entries: firstBlock.answers, perLine: cmpg ? 2 : 3, numbered: true }];
  if (split) {
    ops.push(dividerOp(M, W - M, split.line));
    const [t2, b2] = split.rest;
    const second = secondPic(c, allowed);
    if (second) {
      const secondCmpg = fise2KindOf(second) === 'cmpg';
      const secondSheet = secondCmpg ? null : socSheetOf(config, second);
      const heading = secondHeadingOps(secondCmpg ? cmpgInstruction(cmpgSheet(Number(second.split(':')[1]))) : socInstruction(secondSheet!), M, t2, W - 2 * M);
      ops.push(...heading.ops);
      const block = blockIn(second, t2 + heading.height, b2, second === item ? 1 : 0, firstBlock.answers.length + 1);
      ops.push(...block.ops);
      fits = fits && block.fits;
      // numbered as on the page: the lower part goes on from the upper one
      answers.push({ title: `${picMathLabel(second)} (partea de jos)`, entries: block.answers.map((a, k) => `${firstBlock.answers.length + k + 1}. ${a}`), perLine: secondCmpg ? 2 : 3 });
    } else ops.push(...freeAreaOps(c.rest, M, W - M, t2, b2));
  }
  adultNote(ops, cmpg ? 'Pentru adult: primul rând este exemplul.' : socNote(sheet!));
  footer(ops, tier);
  return { page: { width: W, height: H, ops }, fits, answers };
}

