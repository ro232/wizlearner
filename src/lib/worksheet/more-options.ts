import type { WorksheetConfig } from '@/types';
import { isRowCategory } from './item-rows';

/**
 * „Mai multe opțiuni” (the generator in steps, components/worksheet/generator-controls.tsx): everything
 * that is not one of the few choices of step 2 waits in one closed section, in groups. A teacher has
 * to know when something in there is not as the generator starts it, so the closed section and each
 * of its groups say what was changed („2 schimbate: Clasa I, fără săgeți”).
 *
 * This only reads the config and names the differences; it never changes a sheet.
 */

export const MORE_GROUPS = ['randuri', 'cuvinte', 'raspunsuri', 'nivel', 'aspect', 'avansat'] as const;
export type MoreGroupId = (typeof MORE_GROUPS)[number];

export interface MoreChange {
  group: MoreGroupId;
  /** Short, in the words of the controls („Clasa I”, „fără săgeți”). */
  label: string;
}

/** What „Cât ajutor primește” sets along with the level (stores/worksheet-store.ts setDifficulty). */
export const LEVEL_LOOK: Record<WorksheetConfig['difficulty'], Pick<WorksheetConfig, 'fontStyle' | 'tracingVisibility' | 'letterSize' | 'rowsPerPage'>> = {
  beginner: { fontStyle: 'dashed', tracingVisibility: 8, letterSize: 'large', rowsPerPage: 4 },
  intermediate: { fontStyle: 'dotted', tracingVisibility: 5, letterSize: 'medium', rowsPerPage: 6 },
  advanced: { fontStyle: 'dotted', tracingVisibility: 3, letterSize: 'small', rowsPerPage: 8 },
};

const LEVEL_NAMES: Record<WorksheetConfig['difficulty'], string> = { beginner: 'început', intermediate: 'nivel mijlociu', advanced: 'nivel avansat' };
const CLASS_NAMES: Record<NonNullable<WorksheetConfig['curriculumLevel']>, string> = {
  presc: 'grădiniță',
  CP: 'clasa pregătitoare',
  I: 'clasa I',
  II: 'clasa a II-a',
  III: 'clasa a III-a',
  IV: 'clasa a IV-a',
};
const SIZE_NAMES: Record<WorksheetConfig['letterSize'], string> = { small: 'litere mici ca mărime', medium: 'litere medii', large: 'litere mari ca mărime' };
const BACKGROUND_NAMES: Record<WorksheetConfig['backgroundPattern'], string> = {
  guides: 'liniatură',
  dictando: 'fundal dictando',
  patratele: 'fundal cu pătrățele',
  lines: 'fundal cu linii',
  grid: 'fundal cu grilă',
  blank: 'fundal alb',
};
const TRACE_NAMES: Record<string, string> = { dotted: 'litere din puncte', outline: 'litere cu contur', dashed: 'litere din liniuțe' };

/**
 * The settings of „Mai multe opțiuni” that are not as the generator starts them, for the sheet as it
 * is now (a setting that does nothing on this kind of sheet is not counted: the level on a math sheet,
 * the words to trace on a lesson).
 */
export function moreOptionsChanges(config: WorksheetConfig): MoreChange[] {
  const out: MoreChange[] = [];
  const add = (group: MoreGroupId, label: string) => out.push({ group, label });
  const traced = isRowCategory(config.category);
  const lesson = config.category === 'letters' && !!config.lesson;
  const sheets = config.category === 'math' || config.category === 'games';

  // Rânduri și pagină
  if (traced && !lesson) {
    const own = Object.keys(config.rowsByItem ?? {}).length > 0;
    if (own) add('randuri', 'rânduri diferite');
    else if ((config.repetitionsPerItem || 1) !== 1) add('randuri', `${config.repetitionsPerItem} rânduri pentru fiecare`);
  }
  const layout = config.pageLayout;
  if (layout?.instruction?.trim()) add('randuri', 'instrucțiunea ta');
  if (layout?.cols) add('randuri', layout.cols === 1 ? 'o coloană' : `${layout.cols} coloane`);
  if (layout?.share) add('randuri', `exercițiul pe ${layout.share} din pagină`);

  // Cuvinte de trasat (not on a lesson, which has its own words)
  if (traced && !lesson) {
    const n = config.customWords.length;
    if (n) add('cuvinte', n === 1 ? 'un cuvânt de trasat' : `${n}${n % 100 >= 20 || n % 100 === 0 ? ' de' : ''} cuvinte de trasat`);
    if (n && config.wordCopyRow) add('cuvinte', 'rând liber după cuvânt');
    if (n && config.wordFillRow) add('cuvinte', 'cuvântul umple rândul');
  }

  // Răspunsuri și evaluare
  if (sheets) {
    if (config.evaluation) add('raspunsuri', 'evaluare');
    else if (config.mathAnswers) add('raspunsuri', 'pagină cu răspunsuri');
    if (config.mulSign === 'x') add('raspunsuri', 'înmulțire cu ×');
  }

  // Nivel și clasă
  if (traced && config.difficulty !== 'beginner') add('nivel', LEVEL_NAMES[config.difficulty]);
  if (config.curriculumLevel) add('nivel', CLASS_NAMES[config.curriculumLevel]);

  // Aspect (what the level sets by itself is the level's, not a change of its own)
  const look = LEVEL_LOOK[config.difficulty] ?? LEVEL_LOOK.beginner;
  const style = config.fontStyle === 'cursive' ? 'dashed' : config.fontStyle;
  const onSquares = config.category === 'numbers' && config.backgroundPattern === 'patratele' && (config.digitSquares === 1 || config.digitSquares === 2);
  if (traced && style !== look.fontStyle) add('aspect', TRACE_NAMES[style] ?? 'alt fel de litere');
  if (traced && config.traceDensity && config.traceDensity !== 'normal') add('aspect', config.traceDensity === 'dense' ? 'liniuțe dese' : 'liniuțe rare');
  if (config.letterSize !== look.letterSize && !onSquares) add('aspect', SIZE_NAMES[config.letterSize] ?? 'altă mărime');
  if (config.tracingVisibility !== look.tracingVisibility) add('aspect', config.tracingVisibility > look.tracingVisibility ? 'litere mai închise' : 'litere mai deschise');
  if (config.backgroundPattern !== 'guides' && !onSquares) add('aspect', BACKGROUND_NAMES[config.backgroundPattern] ?? 'alt fundal');
  if (config.pictureStyle === 'outline') add('aspect', 'imagini de colorat');
  if (config.guideColor !== 'gray') add('aspect', 'linii colorate');

  // Avansat
  if (config.rowsPerPage !== look.rowsPerPage && !onSquares) add('avansat', `${config.rowsPerPage} rânduri pe pagină`);
  if (!config.showDirectionalArrows) add('avansat', 'fără săgeți');
  if (config.showStartDots === false) add('avansat', 'fără puncte de pornire');
  if (!config.showGuideLines) add('avansat', 'fără liniatură');
  if (config.fillPage === false) add('avansat', 'pagina nu se umple');
  if (!config.showRewardSection) add('avansat', config.evaluation ? 'fără autoevaluare' : 'fără stele');
  if (config.fullPageMode) add('avansat', 'fără titlu și nume');
  if (config.leftHandedMode) add('avansat', 'pentru stângaci');

  return out;
}

/** „o opțiune schimbată” / „3 opțiuni schimbate”, for the badge of the closed section. */
export function changedLabel(n: number): string {
  if (n === 1) return '1 schimbată';
  return `${n}${n % 100 >= 20 || n % 100 === 0 ? ' de' : ''} schimbate`;
}
