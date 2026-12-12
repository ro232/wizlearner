import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { iconOps } from '@/lib/hints/icons';
import { withPictureStyle } from '@/lib/hints/picture-style';
import { INK } from './rows';
import { BOTTOM, CELL_STROKE, H, M, W, adultNote, fitSize, footer, frame, rng, seedOf, shuffle } from './page-kit';
import { obj, type SortObject } from './sorting';
import { boxBack, boxFront, tableOps } from './sorting-pages';
import { currentVariant, vkey } from './variant';

/**
 * „Orientare în spațiu” for grădiniță (pos:7, lot 7): ONE big scene — a table and an open box — with five pictures in
 * outline, and four tasks the adult reads aloud: „Colorează cu roșu ce se află pe masă.” The child only looks at the
 * scene and colours; nothing to read (the coloured dot in front of each task shows the colour). Five relations: on the
 * table, under it, above it, beside it (lângă masă) and in the box; four are asked, so one picture stays uncoloured and
 * the child has to tell the places apart. The pictures and the relations asked are seeded by the variant (variant.ts).
 */

export type PrescRelation = 'pe' | 'sub' | 'deasupra' | 'langa' | 'in';

const POOLS: Record<PrescRelation, string[]> = {
  deasupra: ['balon', 'fluture', 'albină', 'bec'],
  pe: ['măr', 'pară', 'banană', 'tort', 'carte', 'portocală'],
  sub: ['pisică', 'câine', 'minge', 'coș'],
  in: ['pisică', 'câine', 'minge', 'ursuleț'],
  langa: ['coș', 'tobă', 'câine', 'ursuleț', 'minge'],
};

const TEXT: Record<PrescRelation, string> = {
  pe: 'ce se află pe masă',
  sub: 'ce se află sub masă',
  deasupra: 'ce se află deasupra mesei',
  langa: 'ce se află lângă masă',
  in: 'ce se află în cutie',
};

/** The four colours of the tasks: name and the fill of its dot. */
export const PRESC_COLOURS: [string, string][] = [['roșu', '#E5484D'], ['galben', '#F5C542'], ['albastru', '#3E8EDE'], ['verde', '#46A758']];

export interface PrescPlaced { relation: PrescRelation; object: SortObject; cx: number; cy: number; size: number }
export interface PrescTask { relation: PrescRelation; colour: string; fill: string; text: string; answer: SortObject }
export interface PrescScene {
  top: number;
  height: number;
  floor: number;
  table: { x0: number; x1: number; top: number };
  box: { x0: number; x1: number; top: number };
  objects: PrescPlaced[];
  tasks: PrescTask[];
}

const SCENE_H = 138;

/** The scene of pos:7 and its four tasks (`top`: the top of the scene). */
export function prescScene(top: number, variant = currentVariant()): PrescScene {
  const rand = rng(seedOf(vkey('pos:7', variant)));
  const floor = top + SCENE_H - 12;
  const table = { x0: 48, x1: 118, top: floor - 52 };
  const box = { x0: 136, x1: 182, top: floor - 26 };
  const used = new Set<string>();
  const take = (r: PrescRelation) => {
    const w = shuffle(POOLS[r], rand).find((x) => !used.has(x))!;
    used.add(w);
    return obj(w);
  };
  const tcx = (table.x0 + table.x1) / 2;
  const objects: PrescPlaced[] = [];
  const put = (relation: PrescRelation, cx: number, bottom: number, size: number) => objects.push({ relation, object: take(relation), cx, cy: bottom - size / 2, size });
  put('deasupra', tcx, table.top - 34, 24);
  put('pe', tcx, table.top, 27);
  put('sub', tcx, floor - 0.5, 28);
  put('in', (box.x0 + box.x1) / 2, floor - 15, 30);
  put('langa', M + 17, floor - 0.5, 26);
  // four of the five places, in a drawn order; the colours in a drawn order too
  const asked = shuffle<PrescRelation>(['pe', 'sub', 'deasupra', 'langa', 'in'], rand).slice(0, 4);
  const colours = shuffle(PRESC_COLOURS, rand);
  const tasks = asked.map((relation, i) => {
    const [colour, fill] = colours[i];
    return { relation, colour, fill, text: `Colorează cu ${colour} ${TEXT[relation]}.`, answer: objects.find((o) => o.relation === relation)!.object };
  });
  return { top, height: SCENE_H, floor, table, box, objects, tasks };
}

/** The page of pos:7. */
export function prescPosPage(config: WorksheetConfig, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const top = frame(ops, config, 'Unde se află? Colorează', 'Ascultă și colorează cu culoarea arătată.', 'Un adult citește fiecare cerință. Copilul colorează desenul potrivit.');
  const scene = prescScene(top + 2);
  const sy = scene.top;
  ops.push({ t: 'rect', x: M, y: sy, w: W - 2 * M, h: scene.height, rx: 4, fill: '#FFFFFF' });
  ops.push({ t: 'line', x1: M, y1: scene.floor, x2: W - M, y2: scene.floor, stroke: '#A8773E', strokeWidth: 0.6 });
  ops.push(...tableOps(scene.table.x0, scene.table.x1, scene.table.top, scene.floor));
  const at = (r: PrescRelation) => scene.objects.find((o) => o.relation === r)!;
  // the pictures in outline, to colour (whatever the picture style of the sheet)
  const draw = (o: PrescPlaced) => ops.push(...withPictureStyle('outline', () => iconOps(o.object.picture, o.cx, o.cy, o.size)));
  const above = at('deasupra');
  if (above.object.word === 'bec') ops.push({ t: 'line', x1: above.cx, y1: sy, x2: above.cx, y2: above.cy - above.size / 2 + 1, stroke: '#475569', strokeWidth: 0.5 });
  for (const r of ['deasupra', 'pe', 'sub', 'langa'] as PrescRelation[]) draw(at(r));
  ops.push(...boxBack(scene.box.x0, scene.box.x1, scene.box.top));
  draw(at('in'));
  ops.push(...boxFront(scene.box.x0, scene.box.x1, scene.box.top, scene.floor, '#FFF8EC'));
  ops.push({ t: 'rect', x: M, y: sy, w: W - 2 * M, h: scene.height, rx: 4, stroke: CELL_STROKE, strokeWidth: 0.6 });
  // the tasks: a big dot of the colour, then the sentence for the adult
  const rowH = Math.min(15, (BOTTOM - (sy + scene.height + 4)) / scene.tasks.length);
  scene.tasks.forEach((t, i) => {
    const y = sy + scene.height + 4 + i * rowH;
    const cy = y + rowH / 2;
    ops.push({ t: 'circle', cx: M + 7, cy, r: 5, fill: t.fill, stroke: INK, strokeWidth: 0.5 });
    const label = `${i + 1}. ${t.text}`;
    ops.push({ t: 'text', x: M + 16, y: cy + 1.8, text: label, size: fitSize(label, 5, W - 2 * M - 18), fill: INK, weight: 'bold' });
  });
  adultNote(ops, 'Un singur desen rămâne necolorat. Întrebați copilul: „Unde este?”, ca să spună singur locul.');
  footer(ops, tier);
  return { width: W, height: H, ops };
}

/** The answers of pos:7: the picture to colour for each task. */
export function prescPosKey(variant = currentVariant()): string[] {
  return prescScene(0, variant).tasks.map((t) => `${t.colour}: ${t.answer.word} (${TEXT[t.relation].replace('ce se află ', '')})`);
}
