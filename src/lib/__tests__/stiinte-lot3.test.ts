import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import type { PageOps } from '@/lib/glyphs/types';
import { flattenOps } from '@/lib/glyphs/geometry';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
import { hasIcon } from '@/lib/hints/icons';
import { LEFT_OUT } from '@/lib/hints/picture-words';
import { liveCatalog } from '@/lib/catalog/count';
import { entryConfig } from '@/lib/catalog/entry-config';
import { chapterOf } from '@/lib/catalog/chapters';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { gameKeySection } from '@/lib/worksheet/game-keys';
import { hasVariants } from '@/lib/worksheet/variant';
import { activityLabel, isActivityItem } from '@/lib/worksheet/activities';
import { isItemAllowed } from '@/lib/access';
import { itemFitsCategory, sanitizeConfig } from '@/stores/sanitize-config';
import { sheetCompetences } from '@/lib/curriculum/sheet';
import { BOTTOM, M, W, fitSize } from '@/lib/worksheet/page-kit';
import { isExploreItem } from '@/lib/worksheet/explore';
import { isM2Item } from '@/lib/worksheet/mate2-sets';
import { isLitruItem } from '@/lib/worksheet/litru-sets';
import { isMemItem } from '@/lib/worksheet/mem';
import { STI_LEVELS, isFreeStiItem, isStiItem, stiItems, stiSetLevel, type StiLevel } from '@/lib/worksheet/stiinte-sets';
import { STI_TOP, stiLayout, stiSheet, stiShortLabel, stiTaskAnswers, type Art, type StiTask } from '@/lib/worksheet/stiinte-pages';
import { landscapeOps, type CircuitKind } from '@/lib/worksheet/stiinte-draw';
import * as D from '@/lib/worksheet/stiinte-data';
import { opsOutside } from './bounds';
import { textOverlaps } from './drawn';

/**
 * The science sheets of CP–II (stiinte-sets.ts, stiinte-pages.ts, stiinte-data.ts, stiinte-draw.ts): forces, magnets,
 * electricity, sounds, relief, health, the skeleton and the bodies of animals. The items and their registration (store,
 * picker, catalogue, chapter, codes, free plan, „Altă variantă”), ten different sheets in every class, the answers of every
 * variant checked against fact tables written here again (not taken from the pools), the pictures, the safety of the
 * electricity sheets, and every page on the paper.
 */

const ITEMS = stiItems();
const V10 = Array.from({ length: 10 }, (_, i) => i + 1);
const MANY = Array.from({ length: 40 }, (_, i) => i + 1);
const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const levelOf = (item: string) => stiSetLevel(item)!;
const build = (item: string, v: number, extra: Partial<WorksheetConfig> = {}) => buildWorksheetPages(games([item], { mathAnswers: true, curriculumLevel: levelOf(item), ...(v > 1 ? { variantSeed: v } : {}), ...extra }), 'full');
const hash = (p: PageOps) => createHash('sha1').update(pageToSvg(p)).digest('hex');
const texts = (p: PageOps) => flattenOps(p.ops).flatMap((o) => (o.t === 'text' ? [o.text] : []));
const tasksOf = <T extends StiTask['t']>(item: string, t: T, v: number) => stiSheet(item, v).tasks.filter((x): x is Extract<StiTask, { t: T }> => x.t === t);
const key = (item: string, v: number) => gameKeySection(games([item], v > 1 ? { variantSeed: v } : {}), item)!.entries;
const nameOf = (art: Art) => (typeof art === 'string' ? art : '');

/** The codes each set prints, in its class only. */
const CODES: Record<string, [StiLevel, string[]]> = {
  'forta:1': ['CP', ['4.1', '5.1']], 'forta:2': ['CP', ['4.2']], 'forta:3': ['I', ['4.1', '4.2']],
  'magnet:1': ['II', ['4.1', '5.1']], 'magnet:2': ['II', ['4.2']],
  'elec:1': ['CP', ['4.1', '5.1']], 'elec:2': ['I', ['4.1', '4.2']], 'elec:3': ['II', ['4.1', '4.2']], 'elec:4': ['II', ['4.2', '5.1']],
  'sunet:1': ['CP', ['4.1', '5.1']], 'sunet:2': ['I', ['4.1', '4.2']], 'sunet:3': ['II', ['4.2']],
  'relief:1': ['II', ['4.1']], 'relief:2': ['II', ['4.1']],
  'sanat:1': ['CP', ['4.2', '5.1']], 'sanat:2': ['II', ['4.2', '5.1']], 'sanat:3': ['II', ['4.2']],
  'schelet:1': ['I', ['4.1']],
  'corpan:1': ['I', ['4.1']], 'corpan:2': ['I', ['4.1']],
};
const FREE = ['forta:1', 'forta:3', 'magnet:1', 'elec:1', 'elec:2', 'elec:3', 'sunet:1', 'sunet:2', 'sunet:3', 'relief:1', 'sanat:1', 'sanat:2', 'schelet:1', 'corpan:1'];
const CHAPTER: Record<string, string> = {
  forta: 'Forțe, mișcare și magneți', magnet: 'Forțe, mișcare și magneți', elec: 'Electricitatea', sunet: 'Sunetele', relief: 'Formele de relief',
  sanat: 'Plantele și corpul omenesc', schelet: 'Plantele și corpul omenesc', corpan: 'Animalele',
};

// ───────────────────────── the facts, written again ─────────────────────────

/** Iron or steel: attracted. Nothing else on the sheet is. */
const MAGNETIC = new Set(['agrafa', 'cuiul', 'acul de cusut', 'acul de siguranță', 'șurubul cu piulița', 'cheia veche de fier', 'ancora de fier']);
/** Metal: conducts. */
const METAL = new Set(['agrafa', 'cuiul', 'cheia', 'lingurița de metal', 'acul', 'șurubul', 'moneda']);
const NEEDS_POWER = new Set(['becul', 'televizorul', 'laptopul', 'telefonul', 'lanterna', 'semaforul', 'radioul', 'imprimanta', 'aparatul foto', 'frigiderul', 'mașina de spălat']);
const ON_BATTERY = new Set(['lanterna', 'ceasul de mână', 'aparatul foto', 'telecomanda', 'robotul de jucărie']);
const IN_SOCKET = new Set(['televizorul', 'imprimanta', 'calculatorul', 'frigiderul', 'mașina de spălat']);
const LIGHTS_UP: Record<CircuitKind, boolean | null> = { closed: true, 'switch-closed': true, gap: false, 'same-end': false, 'switch-open': false, test: null };
const LOUD_ONES = new Set(['sirena ambulanței', 'sirena pompierilor', 'tunetul', 'leul care rage', 'avionul care decolează', 'trenul care trece', 'megafonul']);
const FROM_NATURE = new Set(['tunetul', 'albina', 'câinele', 'ploaia', 'pasărea', 'leul', 'broasca', 'vântul', 'vaca']);
const BONY = new Set(['peștele', 'pasărea', 'broasca', 'șarpele', 'câinele', 'calul', 'pisica', 'vaca', 'șopârla', 'delfinul', 'bufnița', 'șoarecele']);
const LEG_COUNT: Record<string, number> = {
  pasărea: 2, câinele: 4, furnica: 6, păianjenul: 8, șarpele: 0, peștele: 0, vaca: 4, 'puiul de găină': 2, albina: 6, râma: 0, pisica: 4, pinguinul: 2, șopârla: 4, elefantul: 4, bufnița: 2, musca: 6,
};
const GILLS = new Set(['Peștele', 'Caracatița', 'Crabul']);
const HEALTHY_HABITS = new Set(['mănânc legume', 'mănânc fructe', 'merg cu bicicleta', 'alerg în parc', 'joc fotbal cu prietenii', 'dorm destul noaptea', 'beau apă', 'mă spăl pe dinți', 'iau micul dejun']);
const PROTECTS = new Set(['spălatul mâinilor cu săpun', 'strănutul în șervețel', 'masca, atunci când tușești', 'fructele și legumele', 'somnul și odihna', 'aerisirea camerei', 'vaccinul']);
const WASH = new Set(['după ce merg la toaletă', 'înainte să mănânc', 'după ce mă joc cu câinele', 'după ce strănut', 'după ce lucrez în grădină', 'după ce duc gunoiul', 'când vin de afară']);
/** Which falls first, which sounds higher, which snack is healthier: the first of each pair. */
const FIRST_OF_PAIR: [string, string][] = [
  ['mărul', 'pana'], ['mingea', 'frunza'], ['piatra', 'parașuta'], ['cheia', 'fulgul de nea'], ['foaia mototolită', 'foaia întinsă'], ['castana', 'frunza uscată'], ['lingurița', 'balonul umflat'],
  ['ciripitul păsării', 'mormăitul ursului'], ['chițăitul șoarecelui', 'mugetul vacii'], ['vioara', 'toba mare'], ['vocea unei fetițe', 'vocea bunicului'], ['flautul', 'sirena vaporului'], ['piuitul puiului', 'răgetul leului'],
  ['mărul', 'acadeaua'], ['morcovul', 'gogoașa'], ['apa', 'sucul acidulat'], ['banana', 'ciocolata'], ['brânza', 'cartofii prăjiți'], ['laptele', 'bomboanele'], ['salata', 'prăjitura'],
];

describe('the items', () => {
  it('twenty sets, keys of their own, kept by the store, drawn, labelled, with variants; the free plan: the first of each class of each kind', () => {
    expect(ITEMS).toEqual(['forta:1', 'forta:2', 'forta:3', 'magnet:1', 'magnet:2', 'elec:1', 'elec:2', 'elec:3', 'elec:4', 'sunet:1', 'sunet:2', 'sunet:3', 'relief:1', 'relief:2', 'sanat:1', 'sanat:2', 'sanat:3', 'schelet:1', 'corpan:1', 'corpan:2']);
    for (const item of ITEMS) {
      expect(isStiItem(item)).toBe(true);
      expect(levelOf(item)).toBe(CODES[item][0]);
      expect(itemFitsCategory(item, 'games'), item).toBe(true);
      expect(sanitizeConfig(games([item])).selectedItems, item).toEqual([item]);
      expect(isActivityItem(item), item).toBe(true);
      expect(hasVariants(item), item).toBe(true);
      const cls = { CP: 'clasa pregătitoare', I: 'clasa I', II: 'clasa a II-a' }[levelOf(item)];
      expect(activityLabel(item), item).toMatch(new RegExp(`^.+ \\(${cls}\\)$`));
      expect(stiShortLabel(item)).toMatch(/^(CP|Clasa I|Clasa a II-a): /);
      expect(isItemAllowed(item, 'games', 'free'), item).toBe(FREE.includes(item));
      expect(isFreeStiItem(item)).toBe(FREE.includes(item));
      expect(isItemAllowed(item, 'games', 'full'), item).toBe(true);
      for (const other of [isExploreItem, isM2Item, isLitruItem, isMemItem]) expect(other(item), item).toBe(false);
    }
    for (const bad of ['forta:0', 'forta:4', 'magnet:3', 'elec:5', 'schelet:2', 'corpan', 'relief:1:2', 'sunete:1']) expect(isStiItem(bad), bad).toBe(false);
    expect(Object.values(STI_LEVELS).flat()).toHaveLength(20);
  });

  it('the codes of their class, in no other class', () => {
    for (const item of ITEMS) {
      const [level, codes] = CODES[item];
      expect(sheetCompetences(games([item]), level).map((r) => `${r.programme} ${r.code}`), item).toEqual(codes.map((c) => `mem-p-ii ${c}`));
      // sanat:1 also in grădiniță since lot 7 (presc-open.test.ts): A 3.2
      for (const l of ['presc', 'CP', 'I', 'II', 'III', 'IV'] as const) if (l !== level && !(item === 'sanat:1' && l === 'presc')) expect(sheetCompetences(games([item]), l), `${item} ${l}`).toEqual([]);
      // no sheet prints 3.2, an attitude
      expect(codes).not.toContain('3.2');
    }
  });

  it('in the catalogue: their class only, free as the plan says, with answers, with „Explorarea mediului”, in their chapter', () => {
    const entries = liveCatalog().filter((e) => e.item && isStiItem(e.item.replace(/^games:/, '')));
    expect(entries.map((e) => e.id)).toEqual(ITEMS.map((i) => `games:${i}`));
    for (const e of entries) {
      const item = e.id.replace(/^games:/, '');
      // sanat:1 also in grădiniță since lot 7 (presc-open.test.ts)
      expect(e.levels, item).toEqual(item === 'sanat:1' ? ['presc', CODES[item][0]] : [CODES[item][0]]);
      expect(e.codes).toEqual({ ...(item === 'sanat:1' ? { presc: ['A.3.2'] } : {}), [CODES[item][0]]: CODES[item][1] });
      expect(e.free, item).toBe(FREE.includes(item));
      expect(e.answers).toBe(true);
      expect(e.subject).toBe('mediu');
      expect(e.family).toBe('Explorarea mediului');
      expect(chapterOf(e)).toBe(CHAPTER[item.split(':')[0]]);
    }
  }, 120_000);
});

describe('„Altă variantă”: ten different sheets', () => {
  it('variants 1–10 build, give ten different first pages, variant 1 is the default sheet, each with its answers page', () => {
    const entries = liveCatalog().flatMap((e) => e.levels.map((level) => ({ e, level, config: entryConfig(e, level) }))).filter((x) => x.config?.selectedItems.every(isStiItem));
    // 20, and sanat:1 in grădiniță (lot 7)
    expect(entries.length).toBe(21);
    for (const { e, config } of entries) {
      const seen = new Set<string>();
      const plain = JSON.stringify(buildWorksheetPages(config!, 'full'));
      expect(JSON.stringify(buildWorksheetPages({ ...config!, variantSeed: 1 }, 'full')), e.id).toBe(plain);
      for (const v of V10) {
        const cfg = { ...config!, ...(v > 1 ? { variantSeed: v } : {}) };
        seen.add(hash(buildWorksheetPages(cfg, 'full')[0]));
        const withKey = buildWorksheetPages({ ...cfg, mathAnswers: true }, 'full');
        expect(texts(withKey[withKey.length - 1]), `${e.id} ${v}`).toContain('Răspunsuri');
      }
      expect(seen.size, e.id).toBe(10);
    }
  }, 180_000);

  it('the same sheet for the same seed; the key is the key of the sheet drawn', () => {
    for (const item of ITEMS)
      for (const v of [1, 2, 9]) {
        expect(JSON.stringify(stiSheet(item, v))).toBe(JSON.stringify(stiSheet(item, v)));
        expect(key(item, v)).toEqual(stiSheet(item, v).tasks.flatMap((t, i) => stiTaskAnswers(t).map((a) => `${i + 1}. ${a}`)));
      }
  });
});

describe('the answers of every variant, against the facts', () => {
  const grids = (item: string, v: number) => tasksOf(item, 'grid', v);

  it('the grids of two answers: each answer twice at least, the answer the fact says', () => {
    const rule: Record<string, (name: string) => number> = {
      'magnet:1': (n) => (MAGNETIC.has(n) ? 0 : 1),
      'elec:1': (n) => (NEEDS_POWER.has(n) ? 0 : 1),
      'elec:2': (n) => (ON_BATTERY.has(n) ? 0 : IN_SOCKET.has(n) ? 1 : -1),
      'elec:4': (n) => (METAL.has(n) ? 0 : 1),
      'sunet:1': (n) => (FROM_NATURE.has(n) ? 0 : 1),
      'sunet:2': (n) => (LOUD_ONES.has(n) ? 0 : 1),
      'sanat:1': (n) => (WASH.has(n) ? 0 : 1),
      'sanat:2': (n) => (HEALTHY_HABITS.has(n) ? 0 : 1),
      'sanat:3': (n) => (PROTECTS.has(n) ? 0 : 1),
      'corpan:1': (n) => (BONY.has(n) ? 0 : 1),
    };
    for (const [item, answerOf] of Object.entries(rule))
      for (const v of MANY) {
        const [g] = grids(item, v);
        expect(g.cells).toHaveLength(6);
        for (const c of [0, 1]) expect(g.cells.filter((x) => x.answer === c).length, `${item} ${v}`).toBeGreaterThanOrEqual(c === 1 && item === 'sanat:1' ? 1 : 2);
        g.cells.forEach((c, i) => {
          expect(c.answer, `${item} ${v} ${c.pic.name}`).toBe(answerOf(c.pic.name));
          expect(key(item, v)).toContain(`${stiSheet(item, v).tasks.findIndex((t) => t.t === 'grid') + 1}. ${String.fromCharCode(97 + i)}) ${c.pic.name}: ${g.choices[c.answer]}`);
        });
      }
    // never a coin, a spoon or scissors next to the magnet; never a pencil next to the circuit
    for (const v of MANY) {
      for (const c of grids('magnet:1', v)[0].cells) expect(['🪙', '🥄', '✂️'].includes(nameOf(c.pic.art)), c.pic.name).toBe(false);
      for (const c of grids('elec:4', v)[0].cells) expect(c.pic.name).not.toMatch(/creion/);
    }
  });

  it('the circuits: the bulb lights only in a closed circuit; every kind of circuit on the sheet; the parts named where they are', () => {
    for (const v of MANY) {
      const [g] = grids('elec:3', v);
      const kinds = g.cells.map((c) => (typeof c.pic.art === 'object' && 'circuit' in c.pic.art ? c.pic.art.circuit.kind : null));
      for (const k of ['closed', 'gap', 'same-end', 'switch-open', 'switch-closed'] as const) expect(kinds, `${v}`).toContain(k);
      g.cells.forEach((c, i) => {
        expect(c.answer, `${v} ${kinds[i]}`).toBe(LIGHTS_UP[kinds[i]!] ? 0 : 1);
        expect(key('elec:3', v)).toContain(`1. ${String.fromCharCode(97 + i)}) ${LIGHTS_UP[kinds[i]!] ? 'DA' : 'NU'}`);
      });
      const [label] = tasksOf('elec:3', 'label', v);
      const words = { battery: 'BATERIA', bulb: 'BECUL', wire: 'FIRUL', switch: 'ÎNTRERUPĂTORUL' };
      expect(label.scene.k).toBe('circuit');
      if (label.scene.k === 'circuit') label.scene.marks.forEach((m, i) => expect(label.answer[i]).toBe(words[m]));
      expect([...label.bank].sort()).toEqual(Object.values(words).sort());
    }
  });

  it('the magnets: the facing poles decide; the poles to write make what the sentence says', () => {
    for (const v of MANY) {
      const [g] = grids('magnet:2', v);
      expect(g.cells.filter((c) => c.answer === 0)).toHaveLength(3);
      for (const c of g.cells) {
        const art = c.pic.art as { magnets: [[string, string], [string, string]] };
        const facing = [art.magnets[0][1], art.magnets[1][0]];
        expect(c.answer).toBe(facing[0] !== facing[1] ? 0 : 1);
        for (const m of art.magnets) expect(new Set(m).size).toBe(2);
      }
      const [poles] = tasksOf('magnet:2', 'poles', v);
      for (const it of poles.items) {
        expect(new Set(it.answer).size).toBe(2);
        expect(it.left[1] !== it.answer[0]).toBe(it.want === 'atrag');
      }
    }
  });

  it('relief: each number is on its form in the landscape; the descriptions are of their form; the forms of the grid', () => {
    for (const v of MANY) {
      const [label] = tasksOf('relief:1', 'label', v);
      if (label.scene.k !== 'land') throw new Error('the landscape');
      expect([...label.scene.marks].sort()).toEqual([...D.RELIEF_FORMS].sort());
      label.scene.marks.forEach((f, i) => expect(label.answer[i]).toBe(D.RELIEF_WORD[f]));
      const { at } = landscapeOps(label.scene.land, 0, 0, 186, 58, false);
      const horizon = 29;
      const mid = 93;
      expect(at.munte.y).toBeLessThan(at.deal.y);
      expect(at.deal.y).toBeLessThan(horizon);
      for (const f of ['câmpie', 'râu', 'lac', 'mare'] as const) expect(at[f].y, f).toBeGreaterThan(horizon);
      // the sea at the other side from the mountains, the mountains at the side the drawing says
      expect(Math.sign(at.mare.x - mid)).toBe(-Math.sign(at.munte.x - mid));
      expect(at.munte.x < mid).toBe(!label.scene.land.mirror);
      const [match] = tasksOf('relief:1', 'match', v);
      match.left.forEach((p, i) => {
        const form = (p.art as { relief: D.ReliefForm }).relief;
        expect(D.RELIEF_SAY[form]).toContain(match.right[match.answer[i]]);
        expect(p.name).toBe(D.RELIEF_WORD[form]);
      });
      expect(new Set(match.answer).size).toBe(4);
      const [g] = grids('relief:2', v);
      for (const c of g.cells) expect(g.choices[c.answer]).toBe(D.RELIEF_WORD[(c.pic.art as { relief: D.ReliefForm }).relief]);
    }
  });

  it('the skeleton and the animals: the bones named, what each bone does, legs, breathing, what an animal looks like', () => {
    for (const v of MANY) {
      const [label] = tasksOf('schelet:1', 'label', v);
      if (label.scene.k !== 'skeleton') throw new Error('the skeleton');
      label.scene.marks.forEach((b, i) => expect(label.answer[i]).toBe(D.BONE_WORD[b]));
      const [roles] = tasksOf('schelet:1', 'match', v);
      const role: Record<string, string> = { CRANIUL: 'apără creierul.', COASTELE: 'apără inima și plămânii.', 'COLOANA VERTEBRALĂ': 'ține corpul drept.', 'OASELE PICIORULUI': 'ne ajută să mergem și să alergăm.', 'OASELE MÂINII': 'ne ajută să apucăm lucrurile.' };
      roles.left.forEach((p, i) => expect(roles.right[roles.answer[i]]).toBe(role[p.name]));
      const [count] = tasksOf('corpan:2', 'count', v);
      for (const c of count.cells) expect(c.n, c.pic.name).toBe(LEG_COUNT[c.pic.name]);
      expect(new Set(count.cells.map((c) => c.n)).size).toBeGreaterThanOrEqual(3);
      const [desc] = tasksOf('corpan:2', 'match', v);
      desc.left.forEach((p, i) => expect(D.BODY_DESC.find((d) => d[1] === p.name)![2]).toBe(desc.right[desc.answer[i]]));
      // two animals that fit the same description are never on one page
      expect(new Set(desc.right).size).toBe(4);
      const breath = stiSheet('corpan:1', v).tasks[1] as Extract<StiTask, { t: 'rows' }>;
      for (const r of breath.rows) expect(r.options[r.answer]).toBe(GILLS.has(r.text.split(' ')[0]) ? 'branhii' : 'plămâni');
    }
  });

  it('pairs, orders, ranks, sentences: the answer the facts give', () => {
    const first = new Map(FIRST_OF_PAIR.map(([a, b]) => [`${a}|${b}`, a]));
    for (const v of MANY) {
      for (const [item, firstAsk] of [['forta:3', 'mai repede'], ['sunet:2', 'mai înalt'], ['sanat:2', 'mai sănătos']] as const)
        for (const p of tasksOf(item, 'pairs', v)[0].pairs) {
          const a = p.a.name, b = p.b.name;
          const one = first.get(`${a}|${b}`) ?? first.get(`${b}|${a}`);
          expect(one, `${a} ${b}`).toBeDefined();
          const other = one === a ? b : a;
          expect((p.answer ? p.b : p.a).name, `${item} ${v} ${p.ask}`).toBe(p.ask === firstAsk ? one : other);
        }
      for (const item of ['magnet:1', 'sanat:1']) {
        const [o] = tasksOf(item, 'order', v);
        const source = item === 'sanat:1' ? D.WASH_STEPS : D.MAGNET_PLANS.find((p) => p.steps.some((s) => s[1] === o.steps[0].text))!.steps;
        o.steps.forEach((s, k) => expect(o.answer[k]).toBe(source.findIndex((x) => x[1] === s.text) + 1));
        expect(o.answer.some((a, k) => a !== k + 1)).toBe(true);
      }
      const [rank] = tasksOf('sunet:3', 'rank', v);
      for (const g of rank.groups) g.pics.forEach((p, k) => expect(D.LOUDNESS[g.rank[k] - 1].some((x) => x[1] === p.name), p.name).toBe(true));
      // every sentence: true and false as the pool says, both kinds there; the right word of a sentence to complete
      for (const item of ITEMS)
        for (const t of stiSheet(item, v).tasks) {
          if (t.t !== 'rows') continue;
          for (const r of t.rows) {
            const fact = [...D.FORCE_FACTS, ...D.FALL_FACTS, ...D.MAGNET_FACTS, ...D.ENERGY_FACTS, ...D.SOUND_FACTS_I, ...D.LOUDNESS_FACTS, ...D.RELIEF_FACTS, ...D.VIRUS_FACTS, ...D.SKELETON_FACTS, ...D.ANIMAL_FACTS, ...D.CIRCUIT_FACTS].find((f) => f[0] === r.text);
            const judged = [...D.SAFETY_CP, ...D.SAFETY_I, ...D.EARS, ...D.HYGIENE_CP, ...D.WHEN_SICK].find((f) => f[1] === r.text);
            const ask = [...D.POLE_ROWS, ...D.RELIEF_WHERE, ...D.BODY_PARTS].find((f) => f[1] === r.text);
            const conduct = D.CONDUCT_ROWS.find((f) => f[0] === r.text);
            const push = D.PUSH.find((f) => f[1] === r.text), pull = D.PULL.find((f) => f[1] === r.text);
            const shape = [...D.SHAPE_ROWS, ...D.MOTION_ROWS].find((f) => f[1] === r.text);
            const play = D.PLAY_ROWS.find((f) => f[1] === r.text);
            const breath = D.BREATH_ROWS.find((f) => f[1] === r.text);
            const said = r.options[r.answer];
            if (fact) expect(said, r.text).toBe(fact[1] ? 'A' : 'F');
            else if (judged) expect(said, r.text).toBe(judged[2] ? 'CORECT' : 'GREȘIT');
            else if (ask) expect(said, r.text).toBe(ask[2]);
            else if (conduct) expect(said, r.text).toBe(conduct[1]);
            else if (push || pull) expect(said, r.text).toBe(push ? 'împingere' : 'tragere');
            else if (shape) expect(said, r.text).toBe((D.SHAPE_ROWS.includes(shape) ? D.SHAPE_WORDS : D.MOTION_WORDS)[shape[2]]);
            else if (play) {
              expect(said, r.text).toBe(play[2]);
              // never a wrong way that also works (the bell struck, the violin plucked)
              expect(r.options.filter((o) => o !== said).every((o) => !({ scuturi: ['lovești'], 'freci corzile cu arcușul': ['ciupești corzile', 'lovești'] } as Record<string, string[]>)[said]?.includes(o)), r.text).toBe(true);
            }
            else if (breath) expect(said, r.text).toBe(breath[2]);
            else throw new Error(`a sentence of no pool: ${r.text}`);
            expect(new Set(r.options).size, r.text).toBe(r.options.length);
          }
          if (t.truth || t.rows.every((r) => r.options[0] === 'CORECT')) expect(new Set(t.rows.map((r) => r.answer)).size, `${item} ${v}`).toBe(2);
        }
    }
  });
});

describe('safety and content', () => {
  const SAFE = (s: string) => [...D.SAFETY_CP, ...D.SAFETY_I].some((f) => f[1] === s) || D.CIRCUIT_FACTS.some((f) => f[2] && f[0] === s) || D.CONDUCT_ROWS.some((f) => f[3] && f[0] === s);

  it('every electricity sheet has a rule of safety; no true sentence tells a child to use the socket', () => {
    for (const item of ['elec:1', 'elec:2', 'elec:3', 'elec:4'])
      for (const v of MANY) {
        const rows = stiSheet(item, v).tasks.flatMap((t) => (t.t === 'rows' ? t.rows : []));
        expect(rows.some((r) => SAFE(r.text)), `${item} ${v}`).toBe(true);
      }
    const all: [string, boolean][] = [
      ...[...D.SAFETY_CP, ...D.SAFETY_I].map((f): [string, boolean] => [f[1], f[2]]),
      ...[...D.ENERGY_FACTS, ...D.CIRCUIT_FACTS].map((f): [string, boolean] => [f[0], f[1]]),
    ];
    for (const [text, right] of all) if (/priz|ștecher|prelungitor/i.test(text) && right) expect(text, text).toMatch(/\bnu\b|niciodată/i);
    // the experiments: a battery and an adult
    for (const item of ['elec:3', 'elec:4']) expect(stiSheet(item, 1).note).toMatch(/baterie.*adult|adult.*baterie|împreună/);
  });

  it('no café, restaurant or hotel; no children’s names; no medicine taken alone presented as right; no numbers of a diet', () => {
    for (const item of ITEMS)
      for (const v of [1, 2, 3, 4, 5]) {
        const all = build(item, v).flatMap(texts).join(' ');
        expect(all, item).not.toMatch(/restaurant|hotel|cafenea|cafea|ospătar|chelner|meniu|(?<!\p{L})bar(?!\p{L})|calorii|kcal|grame de/iu);
        expect(all, item).not.toMatch(/\b(Ana|Ion|Maria|Andrei|Alin|Lia|Mihai|Elena|Radu|Ioana|Vlad|Dan)\b/);
      }
    expect(D.WHEN_SICK.find((f) => /medicamente/.test(f[1]))![2]).toBe(false);
  });

  it('the pictures: in icons.json or drawn, none of the doubtful ones, no picture twice on a page', () => {
    const pics = new Set<string>();
    const pools: (readonly (readonly [string, ...unknown[]])[])[] = [
      D.PUSH, D.PULL, D.SHAPE_ROWS, D.MOTION_ROWS, D.ATTRACTED, D.NOT_ATTRACTED, D.ELECTRIC, D.NOT_ELECTRIC, D.SAFETY_CP, D.BATTERY, D.SOCKET, D.SAFETY_I, D.CONDUCTORS, D.INSULATORS,
      D.NATURE_SOUNDS, D.THING_SOUNDS, D.PLAY_ROWS, D.LOUD, D.QUIET, D.EARS, ...D.LOUDNESS, D.WASH_YES, D.WASH_NO, D.WASH_STEPS, D.HYGIENE_CP, D.HEALTHY, D.UNHEALTHY, D.PROTECT_YES, D.PROTECT_NO,
      D.WHEN_SICK, D.WITH_BONES, D.NO_BONES, D.BREATH_ROWS, D.LEGS, D.BODY_DESC, D.BODY_PARTS, ...D.MAGNET_PLANS.map((p) => p.steps),
    ];
    for (const pool of pools) for (const x of pool) if (x[0]) pics.add(x[0]);
    for (const [a, b] of [...D.FALL_PAIRS, ...D.PITCH_PAIRS, ...D.SNACKS]) pics.add(a[0]).add(b[0]);
    for (const p of pics) {
      if (p.startsWith('#')) expect(['#nail', '#wood-spoon', '#remote', '#fridge', '#washer', '#paper-flat', '#paper-ball', '#clay'], p).toContain(p);
      else expect(hasIcon(p), p).toBe(true);
      // the theatre masks, the xylophone, the rooster, the bathtub, the ladybird never stand for anything here
      expect(['🎭', '🎹', '🐓', '🛁', '🐞', '🪞', '🧭', '🌫️', '🐋'].includes(p), p).toBe(false);
    }
    for (const pool of [D.ATTRACTED, D.NOT_ATTRACTED, D.ELECTRIC, D.NOT_ELECTRIC, D.WITH_BONES, D.NO_BONES, D.LOUD, D.QUIET])
      for (const [, name] of pool) for (const w of name.split(' ')) expect(LEFT_OUT[w], name).toBeUndefined();
    for (const item of ITEMS)
      for (const v of MANY) {
        const onPage: string[] = [];
        for (const t of stiSheet(item, v).tasks) {
          if (t.t === 'grid') onPage.push(...t.cells.map((c) => nameOf(c.pic.art)).filter(Boolean));
          if (t.t === 'rows') onPage.push(...t.rows.flatMap((r) => (r.pic ? [r.pic] : [])));
          if (t.t === 'pairs') onPage.push(...t.pairs.flatMap((p) => [nameOf(p.a.art), nameOf(p.b.art)]));
          if (t.t === 'order') onPage.push(...t.steps.map((s) => s.pic));
          if (t.t === 'count' || t.t === 'match') onPage.push(...(t.t === 'count' ? t.cells.map((c) => nameOf(c.pic.art)) : t.left.map((p) => nameOf(p.art))).filter(Boolean));
          if (t.t === 'rank') onPage.push(...t.groups.flatMap((g) => g.pics.map((p) => nameOf(p.art))));
        }
        expect(new Set(onPage).size, `${item} ${v}: ${onPage.join(' ')}`).toBe(onPage.length);
      }
  });
});

describe('every variant on the paper', () => {
  it('the tasks end above the line for the adult; everything on the A4 page; no texts on each other; ș ț with the comma', () => {
    for (const item of ITEMS)
      for (const v of Array.from({ length: 12 }, (_, i) => i + 1)) {
        expect(stiLayout(stiSheet(item, v), STI_TOP).bottom, `${item} ${v}`).toBeLessThanOrEqual(BOTTOM);
        const pages = build(item, v);
        pages.forEach((p, i) => {
          expect(opsOutside(p, { minX: 5, minY: 5, maxX: p.width - 5, maxY: p.height - 5 }), `${item} ${v} page ${i}`).toEqual([]);
          if (i === 0) expect(textOverlaps(p), `${item} ${v}`).toEqual([]);
          for (const t of texts(p)) expect(t, t).not.toMatch(/[şţŞŢ]/);
        });
        expect(opsOutside(build(item, v, { curriculumLevel: undefined })[0], { minX: 11.5, minY: 11.5, maxX: 210 - 11.5, maxY: 297 - 12 }), `${item} ${v}`).toEqual([]);
      }
  }, 180_000);

  it('the instruction, the help line and the texts are readable for a child of 6–8', () => {
    for (const item of ITEMS)
      for (const v of [1, 2, 3, 4]) {
        const s = stiSheet(item, v);
        expect(fitSize(s.instruction, 4.6, W - 2 * M), s.instruction).toBeGreaterThanOrEqual(4.2);
        expect(fitSize(s.help, 3.6, W - 2 * M), s.help).toBeGreaterThanOrEqual(3);
        const sizes = flattenOps(build(item, v)[0].ops).flatMap((o) => (o.t === 'text' && o.y < BOTTOM && o.y > STI_TOP && !/^[a-f]\)$|^\d\.$/.test(o.text) ? [o.size] : []));
        expect(Math.min(...sizes), `${item} ${v}`).toBeGreaterThanOrEqual(3.2);
      }
  });
});
