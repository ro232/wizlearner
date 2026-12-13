import type { WorksheetConfig } from '@/types';

/**
 * Lot 7: the sheets written for clasa pregătitoare that grădiniță uses too (the owner's list, 13 Dec 2026). They are
 * listed in the library, the chapters and the search for Grădiniță; at that level the instructions are for the adult
 * („Un adult citește…”), the child never has to read: the titles of „Povestea în imagini” are left out, „Cum se simte?”
 * and „Câte cuvinte are propoziția?” say „ascultă” instead of „citește”, „Reguli în clasă” speaks of the group.
 *
 * Left out on purpose: „Semne și simboluri” 1 (the child joins each sign with its WRITTEN name: a reading task),
 * „Primul și ultimul sunet” (p6fin:2: the letters written from memory are school work, as the syllables of „Desparte în
 * silabe”), the „Ascultă și răspunde” sets of clasa I and a II-a (answers a / b / c to read).
 *
 * The codes they print in grădiniță are in curriculum/sheet.ts (behaviours of domains A, B, D, E); „Povestea în
 * imagini”, „Simetrie” and „Desenează după model” print none (no behaviour describes them plainly).
 */
const OPEN = /^(pos:[1-7]|feel:[12]|story:([1-9]|1[0-2])|hyg:1|sanat:1|food:[1-3]|me:1|rules:1|listen:[1-6]|(model|sym):[1-4]|cut:[12]|p6fin:1|p6prop:[12])$/;

/** The simpler sets written for grădiniță alone (lot 7): listed only there. */
const ONLY = new Set(['pos:7', 'sym:4', 'model:4']);

/** Whether a „Jocuri” item is listed for grădiniță by this lot. */
export function isPrescOpen(item: string): boolean {
  return OPEN.test(item);
}

/** Whether the item is one of the simpler sets of grădiniță, listed in no other class. */
export function isPrescOnly(item: string): boolean {
  return ONLY.has(item);
}

/** The sheet is built for grădiniță. */
export function forPresc(config: Pick<WorksheetConfig, 'curriculumLevel'>): boolean {
  return config.curriculumLevel === 'presc';
}

/** „Reguli în clasă” said for the group of grădiniță: the room is the group's room, the lesson an activity. */
export function prescRuleText(text: string): string {
  return text
    .replace('Alerg prin clasă în timpul orei', 'Alerg prin sală în timpul activității')
    .replace('intru în clasă', 'intru în sala de grupă')
    .replace('în clasă', 'în sala de grupă');
}
