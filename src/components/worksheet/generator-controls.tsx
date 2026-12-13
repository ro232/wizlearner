'use client';

import { SCHOOL_LEVELS, sheetCompetenceLabel } from '@/lib/curriculum/sheet';
import { ForeignLettersNote } from '@/components/worksheet/foreign-letters-note';
import React, { useEffect, useId, useRef, useState } from 'react';
import { useTypedBeforeHydration } from '@/hooks/use-typed-before-hydration';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { useRoleStore } from '@/stores/role-store';
import { CATEGORY_TABS, NUMBERS, SHAPES, SHAPE_LABELS, THEME } from '@/lib/constants';
import { isItemAllowed } from '@/lib/access';
import { isWordAllowed } from '@/lib/worksheet/layout';
import { uppercaseLetters, lowercaseLetters, pairedLetters, hintFor } from '@/lib/glyphs/data';
import { PATTERN_IDS, PATTERN_ICONS, PATTERN_LABELS, isPatternId } from '@/lib/glyphs/patterns';
import { COUNT_RANGES, DOT_SHAPES, DOT_SHAPE_LABELS, activityLabel } from '@/lib/worksheet/activities';
import { fold } from '@/lib/catalog/search';
import { PHONO_KIND_TITLES, phonologyItems } from '@/lib/worksheet/phonology-pages';
import { SORTING_KIND_TITLES, sortingItems, sortingShortLabel } from '@/lib/worksheet/sorting-pages';
import { READ_KIND_TITLES, readingItems, readingShortLabel } from '@/lib/worksheet/reading-pages';
import { WORD_KIND_TITLES, wordItems, wordShortLabel } from '@/lib/worksheet/words-pages';
import { FUN_KIND_TITLES, funItems, funShortLabel } from '@/lib/worksheet/fun-pages';
import { exploreItems, exploreShortLabel } from '@/lib/worksheet/explore-pages';
import { SUBJECT_KIND_TITLES, subjectItems, subjectShortLabel } from '@/lib/worksheet/subjects-pages';
import { CLR_KIND_TITLES, clrItems, clrShortLabel } from '@/lib/worksheet/clr-pages';
import { MEM_KIND_TITLES, memItems, memShortLabel } from '@/lib/worksheet/mem-pages';
import { M34_KIND_TITLES, m34Items, m34ShortLabel } from '@/lib/worksheet/m34-pages';
import { R34_KIND_TITLES, r34Items, r34ShortLabel } from '@/lib/worksheet/r34-pages';
import { en2Items, en2ShortLabel } from '@/lib/worksheet/en2-pages';
import { moreItems, moreShortLabel } from '@/lib/worksheet/more-pages';
import { fise2Items, fise2ShortLabel } from '@/lib/worksheet/fise2-pages';
import { sirItems, sirShortLabel } from '@/lib/worksheet/siruri-pages';
import { ortItems, ortShortLabel } from '@/lib/worksheet/orto-pages';
import { m2Items, m2ShortLabel } from '@/lib/worksheet/mate2-pages';
import { litruItems, litruShortLabel } from '@/lib/worksheet/litru-pages';
import { STI_GROUPS, stiItems, stiShortLabel } from '@/lib/worksheet/stiinte-pages';
import { CLS1_GROUPS, cls1Items, cls1ShortLabel } from '@/lib/worksheet/cls1-pages';
import { CLS1B_GROUPS, cls1bItems, cls1bShortLabel } from '@/lib/worksheet/cls1b-pages';
import { TaughtChoice } from './taught-choice';
import { CLS2_GROUPS, cls2Items, cls2ShortLabel } from '@/lib/worksheet/cls2-pages';
import { m4Items, m4ShortLabel } from '@/lib/worksheet/mate4-pages';
import { M5_GROUPS, m5Items, m5ShortLabel } from '@/lib/worksheet/mate5-pages';
// ── lot 6, „Rebusuri” (rebus-pages.ts)
import { REBUS_GROUPS, rebusItems, rebusShortLabel } from '@/lib/worksheet/rebus-pages';
// „Colorează” (desen-pages.ts)
import { DESEN_GROUPS, desenItems, desenShortLabel } from '@/lib/worksheet/desen-pages';
import { desenLayoutOf } from '@/lib/worksheet/desen-sets';
import { ColoringFields } from './coloring-fields';
import { P6_GROUPS, p6Items, p6ShortLabel } from '@/lib/worksheet/p6-pages';
import { DinPozaLink } from '@/components/din-poza/din-poza-link';
import { ProblemNamesField } from './problem-names-field';
import { LIT_GROUP_TITLES, litItems, litShortLabel } from '@/lib/worksheet/lit-pages';
import { LiteracyFields } from './literacy-fields';
import { MixFields } from './mix-fields';
import { readingSetLevel } from '@/lib/worksheet/reading';
import { Button } from '@/components/ui/button';
import { MathPicker } from './math-picker';
import { AnswerOptions } from './answer-options';
import { MulSignChoice } from './mul-sign-choice';
import { PictureStyleChoice } from './picture-style-choice';
import { TraceStylePicker } from './trace-style-picker';
import { PageLayoutPanel, hasPageLayout } from './page-layout-panel';
import { DigitSquaresChoice } from './digit-squares-choice';
import { digitSquaresOf } from '@/lib/worksheet/digit-squares';
import { Lock, RotateCcw, Plus, X, ChevronDown, UserRound } from 'lucide-react';
import { isCursive } from '@/lib/worksheet/layout';
import { MAX_WORDS, cleanWord } from '@/stores/sanitize-config';
import { alese } from './plural';
import { ItemRows } from './item-rows';
import { WordLists, WordOptions } from './word-lists';
import dynamic from 'next/dynamic';
import { groupItems, groupOf } from '@/lib/worksheet/letter-groups';
import { GROUP_HINTS } from '@/lib/worksheet/lesson-text';
import { starterItems } from '@/lib/worksheet/starter';
import type { ContentCategory } from '@/types';
import { StageHeading } from './stage-heading';
import { SheetContentBar } from './sheet-content-bar';
import { SHOW_PICKER_EVENT } from './empty-reason';
import { changedLabel, moreOptionsChanges, type MoreGroupId } from '@/lib/worksheet/more-options';
import { isRowCategory } from '@/lib/worksheet/item-rows';

/** „Mai multe opțiuni” and its groups, opened or closed by hand, remembered in this browser (a convenience only). */
const GROUPS_KEY = 'liniatura-generator-more';

// „Lecția literei”: loaded when a lesson is first opened (most sheets are free letters)
const LessonPanel = dynamic(() => import('./lesson-panel').then((m) => m.LessonPanel), {
  ssr: false,
  loading: () => <p className="text-xs text-slate-500" aria-live="polite">Se încarcă lecția…</p>,
});

/** One kind of game sheets in the picker of „Jocuri” (one page for each set chosen). */
interface GameGroup {
  /** The section of the picker it is shown in (GAME_SECTIONS). */
  sec: string;
  title: string;
  text: string;
  items: string[];
  cols: string;
  show: (item: string) => string;
  /** a long group: a few sets until „Arată toate” */
  fold?: boolean;
  tall?: boolean;
  /** several pages per set (no „O pagină pentru fiecare.”) */
  many?: boolean;
}

/**
 * „Jocuri” has hundreds of sets: they are shown in sections that open one at a time, by kind and
 * class, instead of one long wall of buttons. Closed at first (the sets chosen are listed above them,
 * in „Pe fișă”, and counted on their section); a search opens every section that has a match.
 */
const GAME_SECTIONS: { id: string; title: string; hint: string }[] = [
  { id: 'litere', title: 'Litere, sunete și silabe', hint: 'grădiniță, clasa pregătitoare' },
  { id: 'numere', title: 'Numără și unește punctele', hint: 'grădiniță, clasa pregătitoare' },
  { id: 'sortare', title: 'Sortare și orientare în spațiu', hint: 'grădiniță, clasa pregătitoare' },
  { id: 'citire', title: 'Citire și scriere', hint: 'clasa pregătitoare, clasa I, a II-a' },
  { id: 'ortografie', title: 'Ortografie, punctuație, vocabular', hint: 'majuscula, sa / s-a, alfabetul, sens opus' },
  { id: 'distractive', title: 'Fișe distractive', hint: 'colorează, labirint, diferențe, umbre, sudoku' },
  { id: 'mediu', title: 'Explorarea mediului', hint: 'plante, animale, anotimpuri, apa' },
  { id: 'arte', title: 'Arte, dezvoltare personală, engleză', hint: 'simetrie, emoții, igienă, meserii' },
  { id: 'comunicare', title: 'Comunicare', hint: 'povestea, semne, mesaje, ascultare' },
  { id: 'descompuneri', title: 'Descompuneri, calcul și date', hint: 'casa numerelor, trecerea peste 10, proba' },
  { id: 'calcul', title: 'Numere și calcul, clasa I', hint: 'axa numerelor, piramide, în coloană, 0–31' },
  { id: 'mem', title: 'Matematică și explorare', hint: 'grădiniță – clasa a II-a' },
  { id: 'en2', title: 'Evaluarea Națională, clasa a II-a', hint: 'teste de antrenament, cu barem' },
  { id: 'r34', title: 'Limba română, clasa a III-a și a IV-a', hint: 'lectură, ortografie, compunere' },
  { id: 'm34', title: 'Matematică, clasa a III-a și a IV-a', hint: 'numere mari, fracții, probleme' },
];
/** The section that opens by itself for each class. */
const CLASS_SECTION: Record<string, string> = { presc: 'numere', CP: 'litere', I: 'citire', II: 'citire', III: 'r34', IV: 'r34' };

interface GeneratorControlsProps {
  onShowPaywall: () => void;
  /** Pages of the sheet as the preview has it (for „Ies N pagini”). */
  pages?: number;
  /** Whether the sheet has pictures (layout.ts worksheetSummary): „Imaginile” is shown only then; unknown: shown. */
  pictures?: boolean;
}

function SectionLabel({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-2">
      <span className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">{children}</span>
      {right}
    </div>
  );
}

function Choice({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`min-h-11 p-2 rounded-lg border transition-all text-center ${active ? 'border-blue-500 bg-blue-50 text-blue-700 font-semibold' : 'border-slate-200 text-slate-700 hover:border-slate-300'}`}
    >
      {children}
    </button>
  );
}

function Slider({ label, value, min, max, onChange, left, right, disabled, note }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void; left: string; right: string; disabled?: boolean; note?: string }) {
  return (
    <div>
      <SectionLabel right={<span className="text-xs font-semibold text-slate-600 bg-slate-100 rounded px-2 py-0.5">{value}</span>}>{label}</SectionLabel>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} aria-label={label} disabled={disabled}
        className={`w-full h-2 bg-slate-200 rounded-lg appearance-none ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`} />
      <div className="flex justify-between text-xs text-slate-500"><span>{left}</span><span>{right}</span></div>
      {note && <p className="mt-1 text-xs text-slate-600">{note}</p>}
    </div>
  );
}

type GroupId = MoreGroupId;
type OpenId = GroupId | 'more';
const OPEN_IDS: OpenId[] = ['more', 'randuri', 'cuvinte', 'raspunsuri', 'nivel', 'aspect', 'avansat'];

/**
 * One of the groups inside „Mai multe opțiuni” (Rânduri și pagină, Cuvinte de trasat, Răspunsuri, Nivel, Aspect,
 * Avansat): a heading that opens and closes what is under it, with a few words about what is inside and a mark when
 * something inside is not as the generator starts it. A native <details>, so it works with the keyboard and before
 * the page's scripts have loaded (it says by itself whether it is open); its state is kept in React, to be remembered.
 * What is inside stays in the page while closed: a lesson's words are chosen by its panel even when nobody looks at it.
 */
function SettingsGroup({ id, title, hint, open, onToggle, changed = 0, absent = false, children }: { id: GroupId; title: string; hint: string; open: boolean; onToggle: (id: GroupId, open: boolean) => void; changed?: number; absent?: boolean; children: React.ReactNode }) {
  return (
    <details data-group={id} open={open} onToggle={(e) => onToggle(id, e.currentTarget.open)} className={`group/set rounded-xl border border-slate-200 bg-white open:border-slate-300 ${absent ? 'hidden' : ''}`}>
      <summary className="flex min-h-12 cursor-pointer select-none items-center justify-between gap-3 rounded-xl px-3 py-2 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden list-none sm:px-4">
        <span className="min-w-0">
          <span className="block text-base font-bold leading-tight text-slate-900">{title}</span>
          <span className="block text-xs text-slate-600 group-open/set:hidden">{hint}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {changed > 0 && <span data-group-changed className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">{changedLabel(changed)}</span>}
          <ChevronDown className="w-4 h-4 shrink-0 text-slate-700 transition-transform group-open/set:rotate-180" aria-hidden />
        </span>
      </summary>
      <div className="space-y-5 px-3 pb-4 pt-2 sm:px-4">{children}</div>
    </details>
  );
}

export function GeneratorControls({ onShowPaywall, pages, pictures }: GeneratorControlsProps) {
  const {
    config, tier, setCategory, setAlphabet, setLetterMode, toggleItem, addItems, removeAllItems,
    addCustomWord, removeCustomWord, setDifficulty, setScript, setLetterSize, setVisibility,
    setBackgroundPattern, setGuideColor, setRowsPerPage, toggleGuideLines,
    toggleArrows, toggleStartDots, toggleEmoji, toggleReward, toggleFullPage, toggleLeftHanded,
    toggleFillPage, setChildName, resetConfig, setCurriculumLevel, setLessonMode, setLetterTest, setLessonItem,
  } = useWorksheetStore();

  // „Mai multe opțiuni” and the groups in it start closed: a first visit sees the three steps, not forty
  // switches. What the visitor opens by hand is remembered in this browser.
  const parent = useRoleStore((s) => s.role) === 'parinte';
  const [toggled, setToggled] = useState<Partial<Record<OpenId, boolean>>>({});
  useEffect(() => {
    try {
      const kept = JSON.parse(window.localStorage.getItem(GROUPS_KEY) ?? 'null');
      if (!kept || typeof kept !== 'object') return;
      const clean: Partial<Record<OpenId, boolean>> = {};
      for (const id of OPEN_IDS) if (typeof kept[id] === 'boolean') clean[id] = kept[id];
      setToggled((t) => ({ ...clean, ...t }));
    } catch {
      /* nothing kept, or storage blocked */
    }
  }, []);
  const isOpen = (id: OpenId) => toggled[id] ?? false;
  // Saved right in the toggle handler, not in the state updater: React 19 runs that updater only at
  // the next render (tens of ms after a „toggle” event), so a reload just after a click lost the choice.
  const toggleGroup = (id: OpenId, open: boolean) => {
    if (isOpen(id) === open) return;
    try {
      window.localStorage.setItem(GROUPS_KEY, JSON.stringify({ ...toggled, [id]: open }));
    } catch {
      /* ignore */
    }
    setToggled((t) => (t[id] === open ? t : { ...t, [id]: open }));
  };
  const moreId = useId();
  const pickerId = useId();
  // „Alege literele”: the grid of letters is long, so it waits closed behind the letters already chosen. It opens
  // by hand, when the teacher asks for letters („Litere”, „De la zero”) and when the page points at it („Arată-mi unde”).
  const [lettersOpen, setLettersOpen] = useState(false);
  useEffect(() => {
    const show = () => setLettersOpen(true);
    window.addEventListener(SHOW_PICKER_EVENT, show);
    return () => window.removeEventListener(SHOW_PICKER_EVENT, show);
  }, []);

  const [wordInput, setWordInput] = useState('');
  // the long groups of sets (citire, mediu, comunicare) show a few sets until „Arată toate” is pressed
  const [openGroups, setOpenGroups] = useState<string[]>([]);
  // „Jocuri”: what is typed above the groups keeps only the sets whose name fits (diacritics do not matter)
  const [setFilter, setSetFilter] = useState('');
  const wanted = fold(setFilter).trim();
  // the sections of „Jocuri” opened or closed by hand (otherwise: the class's section and the ones with a chosen set)
  const [sectionToggled, setSectionToggled] = useState<Record<string, boolean>>({});
  const toggleSection = (id: string, open: boolean) => setSectionToggled((t) => ({ ...t, [id]: open }));
  const wordRef = useRef<HTMLInputElement>(null);
  useTypedBeforeHydration(wordRef, setWordInput);
  const alphabet = config.alphabet ?? 'ro';
  const cursive = isCursive(config);
  // „Unde scrie copilul cifrele”: on the squares the grid decides the size of the digits and the rows of the page
  const onSquares = digitSquaresOf(config) !== null;

  const allItems: string[] = (() => {
    switch (config.category) {
      case 'letters':
        return config.letterMode === 'lowercase' ? lowercaseLetters(alphabet) : config.letterMode === 'paired' ? pairedLetters(alphabet) : uppercaseLetters(alphabet);
      case 'numbers':
        return [...NUMBERS];
      case 'shapes':
        return [...SHAPES];
      case 'prewrite':
        return [...PATTERN_IDS];
      case 'games':
        return [...uppercaseLetters(alphabet).map((l) => `find:${l}`), ...COUNT_RANGES, ...DOT_SHAPES.map((d) => `dots:${d}`), ...phonologyItems(), ...sortingItems(), ...readingItems(), ...wordItems(), ...funItems(), ...exploreItems(), ...clrItems(), ...memItems(), ...subjectItems(), ...r34Items(), ...m34Items(), ...en2Items(), ...moreItems(), ...litItems(), ...fise2Items(), ...sirItems(), ...ortItems(), ...m2Items(), ...litruItems(), ...stiItems(), ...m4Items(), ...m5Items(), ...p6Items(),
          // ── lot 4, clasa I (cls1-pages.ts)
          ...cls1Items(),
          // ── lot 5, clasa I, Comunicare (cls1b-pages.ts)
          ...cls1bItems(),
          // ── lot 5, clasa a II-a (cls2-pages.ts)
          ...cls2Items(),
          // ── lot 6, „Rebusuri” (rebus-pages.ts)
          ...rebusItems(),
          // „Colorează” (desen-pages.ts)
          ...desenItems()];
      default:
        return [];
    }
  })();

  const isFree = (item: string) => isItemAllowed(item, config.category, tier);
  const upper = config.curriculumLevel === 'III' || config.curriculumLevel === 'IV';
  const usable = allItems.filter(isFree);
  // „Lecția literei” (lesson-panel.tsx): one letter or group, the sheet built in four parts
  const lesson = config.category === 'letters' && !!config.lesson;
  // „Test scurt” (letter-test-pages.ts): the same one letter or group, checked on one page
  const letterTest = lesson && config.lesson?.test === true;
  // „Grupuri de litere”: ce, ci, ge, gi, che, chi, ghe, ghi (Romanian alphabet), in the letter mode of the sheet
  const groups = config.category === 'letters' && alphabet === 'ro' ? groupItems(config.letterMode) : [];

  // Another category starts with a few free items of the class (starter.ts), so the preview and the
  // download work at once; the teacher changes them from there. The tab already open does nothing.
  const switchCategory = (category: ContentCategory) => {
    if (category === config.category && !config.lesson && !config.evaluation) return;
    setCategory(category);
    const start = starterItems(category, useWorksheetStore.getState().config, tier);
    if (start.length) addItems(start);
    // asked for letters: the grid is what comes next
    setLettersOpen(category === 'letters');
  };
  const startOver = () => {
    resetConfig();
    setLettersOpen(true);
  };


  // „Jocuri”: the groups of sets put in their sections, the ones to show open (see GAME_SECTIONS)
  let gamesFound = false;
  const gamesSections = (groups: GameGroup[]) => {
    const classSection = config.curriculumLevel ? CLASS_SECTION[config.curriculumLevel] : undefined;
    const matches = (g: GameGroup, i: string) => fold(`${g.title} ${g.show(i)} ${activityLabel(i)}`).includes(wanted);
    const rows = GAME_SECTIONS.map((section) => {
      const own = groups.filter((g) => g.sec === section.id);
      const picked = own.reduce((n, g) => n + g.items.filter((i) => config.selectedItems.includes(i)).length, 0);
      return { section, groups: wanted ? own.filter((g) => g.items.some((i) => matches(g, i))) : own, picked };
    });
    // closed until asked for (what is chosen shows in „Pe fișă” above and in each section's count); the section of
    // the class chosen opens by itself only while nothing is chosen yet, as the place to start from
    const anyPicked = rows.some((r) => r.picked > 0);
    const shown = rows
      .filter((r) => r.groups.length > 0)
      .map((r) => ({
        ...r,
        open: wanted ? true : sectionToggled[r.section.id] ?? (!anyPicked && r.section.id === classSection),
      }));
    if (wanted) gamesFound = shown.length > 0;
    // clasa a III-a / a IV-a chosen: their sections first, the long list of the younger classes after them
    const top = (id: string) => (upper && (id === 'r34' || id === 'm34') ? 0 : 1);
    return shown.sort((a, b) => top(a.section.id) - top(b.section.id));
  };

  const handleItemClick = (item: string) => {
    if (!isFree(item)) onShowPaywall();
    else if (lesson) {
      if (config.selectedItems[0] !== item) setLessonItem(item);
    } else toggleItem(item);
  };

  const addWord = (word: string, isName = false) => {
    const w = word.trim();
    if (!w) return;
    if (!isName && !isWordAllowed(w, tier)) {
      onShowPaywall();
      return;
    }
    addCustomWord(w);
  };

  // The same comparison the store uses, so "Ştefan" (typed with a cedilla) counts as its row "Ștefan".
  const cleanName = cleanWord(config.childName);
  const nameAdded = !!cleanName && config.customWords.some((w) => cleanWord(w) === cleanName);
  // Math and game pages draw themselves: no traced words there, so no „Trasează-l” either.
  const wordsFit = config.category !== 'games' && config.category !== 'math' && !lesson;
  // exerciții, jocuri: „1 ales”; litere, cifre, forme: „1 aleasă”
  const pickedGender = config.category === 'prewrite' || config.category === 'games' || config.category === 'math' ? 'n' : 'f';
  // The example in the box must be one the visitor can really trace: on the free plan that means
  // words made of A–E (with Ă, Â); „MAMA” there led straight to the plans window.
  const wordExample = tier === 'free' ? (alphabet === 'ro' ? 'ex. BEC, ac' : 'e.g. BED, cab') : alphabet === 'ro' ? 'ex. MAMA, toamna' : 'e.g. CAT';
  // letters, numbers, shapes and patterns are traced; math and games draw their own pages
  const traced = config.category !== 'games' && config.category !== 'math';
  const pickTitle = letterTest ? 'Alege litera testului' : lesson ? 'Alege litera lecției' : { letters: 'Alege literele', numbers: 'Alege cifrele', shapes: 'Alege formele', prewrite: 'Alege exercițiile', math: 'Matematică', games: 'Alege jocurile' }[config.category as 'letters'] ?? 'Alege';

  const lettersCat = config.category === 'letters';
  // „Fișa”: the three kinds of sheet with letters
  const kind = letterTest ? 'test' : lesson ? 'lesson' : 'letters';
  const kinds: ['letters' | 'lesson' | 'test', string, string][] = [
    ['letters', 'Litere la alegere', parent ? 'câte litere vrei, rând după rând' : 'una sau mai multe, rând după rând'],
    ['lesson', 'Lecția literei', parent ? 'o literă: silabe, cuvinte, propoziție' : 'o literă: silabe, cuvinte, propoziție'],
    ['test', 'Test scurt', parent ? 'după lecție: ce știe singur, pe o pagină' : 'după literă: 5 sarcini, „Acum pot”, calificativ'],
  ];
  const sheets = config.category === 'math' || config.category === 'games';
  // what waits in „Mai multe opțiuni” and is not as the generator starts it
  const changes = moreOptionsChanges(config);
  const changedIn = (id: GroupId) => changes.filter((c) => c.group === id).length;
  const moreOpen = isOpen('more');
  const rowsShown = isRowCategory(config.category) && (lesson || config.selectedItems.some(isFree) || (lettersCat && config.customWords.length > 0));
  const layoutShown = hasPageLayout(config);
  const moreHint = moreOpen
    ? 'Tot ce mai poți schimba la fișă, pe grupe. Apasă pe o grupă ca s-o deschizi.'
    : changes.length
      ? `Schimbate: ${changes.slice(0, 3).map((c) => c.label).join(', ')}${changes.length > 3 ? '…' : ''}`
      : sheets
        ? 'pagină cu răspunsuri, evaluare, instrucțiune, clasă, fundal…'
        : 'rânduri pentru fiecare, cuvinte de trasat, nivel, clasă, culori, săgeți…';

  const gamesPicker = (
                    <div className="space-y-2 p-2 sm:p-3 bg-slate-50 rounded-lg border border-slate-200" data-games-picker>
            <SheetContentBar pages={pages} />
            <div className="pb-1">
              <label htmlFor="set-filter" className="sr-only">Caută un joc după nume</label>
              <input id="set-filter" type="search" value={setFilter} onChange={(e) => setSetFilter(e.target.value.slice(0, 40))} placeholder="Caută un joc… (silabe, toamnă, labirint)" autoComplete="off"
                className="w-full h-11 rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-800 placeholder:text-slate-500 focus:border-blue-500" />
              <p className="mt-1 text-xs text-slate-600">Jocurile sunt pe grupe. Apasă pe o grupă ca s-o deschizi.</p>
            </div>
            {gamesSections([
              { sec: 'litere', title: 'Găsește litera', text: 'O grilă de litere: copilul o colorează pe cea cerută.', items: allItems.filter((i) => i.startsWith('find:')), cols: 'grid-cols-8 sm:grid-cols-11', show: (i: string) => i.slice(5) },
              { sec: 'numere', title: 'Numără și scrie', text: 'Imagini de numărat și căsuța pentru număr.', items: [...COUNT_RANGES] as string[], cols: 'grid-cols-2', show: (i: string) => `1–${i.slice(6)}` },
              { sec: 'numere', title: 'Unește punctele', text: 'Puncte numerotate care se transformă într-un desen.', items: DOT_SHAPES.map((d) => `dots:${d}`), cols: 'grid-cols-3 sm:grid-cols-6', show: (i: string) => DOT_SHAPE_LABELS[i.slice(5) as keyof typeof DOT_SHAPE_LABELS] },
              // „Sunete și silabe” (phonology-pages.ts)
              { sec: 'litere', title: `Sunete și silabe: ${PHONO_KIND_TITLES.sound.toLocaleLowerCase('ro')}`, text: 'Imagini de încercuit: cele care încep cu sunetul ales.', items: allItems.filter((i) => i.startsWith('sound:')), cols: 'grid-cols-7', show: (i: string) => i.slice(6) },
              { sec: 'litere', title: `Sunete și silabe: ${PHONO_KIND_TITLES.first.toLocaleLowerCase('ro')}`, text: 'Sub fiecare imagine, litera cu care începe cuvântul. Seturi diferite de imagini.', items: allItems.filter((i) => i.startsWith('first:')), cols: 'grid-cols-6', show: (i: string) => i.slice(6) },
              { sec: 'litere', title: `Sunete și silabe: ${PHONO_KIND_TITLES.syl.toLocaleLowerCase('ro')}`, text: 'Cuvinte de 1–4 silabe: o bulină colorată pentru fiecare silabă. Seturi diferite de cuvinte.', items: allItems.filter((i) => i.startsWith('syl:')), cols: 'grid-cols-6', show: (i: string) => i.slice(4) },
              { sec: 'litere', title: `Sunete și silabe: ${PHONO_KIND_TITLES.split.toLocaleLowerCase('ro')}`, text: 'Silabele de urmărit, apoi de scris în căsuțe (clasa pregătitoare, clasa I). Seturi diferite de cuvinte.', items: allItems.filter((i) => i.startsWith('split:')), cols: 'grid-cols-6', show: (i: string) => i.slice(6) },
              // „Vocalele”, „Cu ce sunet începe?”, „Lipește silabele” (lit-pages.ts)
              ...([
                ['vowc', 'Cuvinte cu imagini: copilul încercuiește vocalele; sus, vocalele și „â și î: același sunet” (CP = clasa pregătitoare, semestrul al II-lea).'],
                ['vowm', 'Cuvântul imaginii în căsuțe, fără vocale: copilul le scrie (c_l → cal).'],
                ['vows', 'Literele (CP, clasa I) sau cuvintele (clasa a II-a, după prima ori ultima literă) de scris în căsuța VOCALE sau CONSOANE.'],
                ['vown', 'Cuvinte cu imagini: copilul numără vocalele fiecărui cuvânt și scrie numărul în căsuță.'],
              ] as const).map(([kind, text]) => ({ sec: 'litere', title: LIT_GROUP_TITLES[kind], text, items: allItems.filter((i) => i.startsWith(`${kind}:`)), cols: 'grid-cols-2 sm:grid-cols-3', show: litShortLabel, tall: true })),
              { sec: 'litere', title: `${LIT_GROUP_TITLES.ini} Alege litera`, text: 'Imagini și câte trei litere: copilul o încercuiește pe cea cu care începe cuvântul (clasa pregătitoare). „Până la L”: doar literele învățate până la L, în ordinea abecedarului.', items: allItems.filter((i) => i.startsWith('ini:c:')), cols: 'grid-cols-3 sm:grid-cols-4', show: litShortLabel, fold: true },
              { sec: 'litere', title: `${LIT_GROUP_TITLES.ini} Scrie litera`, text: 'Imagini și un rând de caiet: copilul scrie de mână litera de început (clasa I). „Până la R”: doar literele învățate până la R, în ordinea manualului.', items: allItems.filter((i) => i.startsWith('ini:w:')), cols: 'grid-cols-3 sm:grid-cols-4', show: litShortLabel, fold: true },
              { sec: 'litere', title: LIT_GROUP_TITLES.sjoin, text: 'ca + să = casă: silabele lipite și cuvântul scris pe rând; două sau trei silabe la clasa pregătitoare, trei sau patru la clasa I.', items: allItems.filter((i) => i.startsWith('sjoin:')), cols: 'grid-cols-2 sm:grid-cols-4', show: litShortLabel, tall: true },
              { sec: 'litere', title: LIT_GROUP_TITLES.smatch, text: 'Cartonașe cu silabe în coloane, de unit cu o linie, apoi cuvintele scrise lângă imaginile lor (imaginile se pot scoate, mai jos).', items: allItems.filter((i) => i.startsWith('smatch:')), cols: 'grid-cols-2 sm:grid-cols-4', show: litShortLabel, tall: true },
              // Sortare, grupare, orientare în spațiu (sorting-pages.ts)
              { sec: 'sortare', title: SORTING_KIND_TITLES.sort, text: 'Imagini de unit cu grupa lor: după fel, mărime sau formă.', items: allItems.filter((i) => i.startsWith('sort:')), cols: 'grid-cols-2 sm:grid-cols-3', show: sortingShortLabel },
              { sec: 'sortare', title: SORTING_KIND_TITLES.odd, text: 'Rânduri de câte patru imagini: copilul o taie pe cea din altă grupă. Seturile 4–6 sunt mai grele.', items: allItems.filter((i) => i.startsWith('odd:')), cols: 'grid-cols-6', show: sortingShortLabel },
              { sec: 'sortare', title: SORTING_KIND_TITLES.group, text: 'Imagini amestecate (fructe, legume, animale domestice sau sălbatice, transport, jucării): copilul numără fiecare fel și scrie numărul în tabel.', items: allItems.filter((i) => i.startsWith('group:')), cols: 'grid-cols-2 sm:grid-cols-3', show: sortingShortLabel },
              { sec: 'sortare', title: SORTING_KIND_TITLES.pos, text: 'Pe, sub, deasupra, în, stânga, dreapta: o scenă cu masa și cutia, o grilă de 3 × 3 cu întrebări, ori desene după indicații.', items: allItems.filter((i) => i.startsWith('pos:')), cols: 'grid-cols-2 sm:grid-cols-3', show: sortingShortLabel },
              // „Citire și scriere” (reading-pages.ts): the sets of each class, CP = clasa pregătitoare
              ...([
                ['match', 'Șase cuvinte și șase imagini: copilul le unește cu o linie (CP = clasa pregătitoare).'],
                ['gap', 'Cuvântul sub imagine, cu o literă lipsă și trei litere din care alege (CP = clasa pregătitoare).'],
                ['draw', 'Câte o expresie scurtă („doi nori”) deasupra fiecărei căsuțe de desenat (CP = clasa pregătitoare).'],
                ['fill', 'Propoziții cu un cuvânt lipsă și trei cuvinte din care alege (clasa I, a II-a).'],
                ['order', 'Cuvintele unei propoziții amestecate, apoi rândul pe care o scrie (clasa I, a II-a).'],
                ['copy', 'Cuvinte de tipar (CP = clasa pregătitoare) sau propoziții de scris de mână, pe liniatura caietului.'],
                ['text', 'Un text scurt și întrebări cu răspuns de încercuit (clasa I, a II-a).'],
              ] as const).map(([kind, text]) => ({ sec: 'citire', title: `Citire și scriere: ${READ_KIND_TITLES[kind].toLocaleLowerCase('ro')}`, text, items: allItems.filter((i) => i.startsWith(`read:${kind}:`)), cols: 'grid-cols-3 sm:grid-cols-6', show: readingShortLabel, fold: true })),
              // … and the word work (words-pages.ts)
              ...([
                ['miss', 'Cuvântul imaginii în căsuțe, cu una, două sau trei litere lipsă ori un grup (ce, ci, ge, gi, che, chi, ghe, ghi); la clasa pregătitoare, literele de ales sus.'],
                ['anag', 'Literele unui cuvânt amestecate, imaginea lui și rândul pe care copilul scrie cuvântul.'],
                ['sent', 'Cuvintele unei propoziții amestecate, cu literă mică și fără punct: copilul o scrie cu literă mare și punct.'],
              ] as const).map(([kind, text]) => ({ sec: 'citire', title: `Citire și scriere: ${WORD_KIND_TITLES[kind].toLocaleLowerCase('ro')}`, text, items: allItems.filter((i) => i.startsWith(`${kind}:`)), cols: 'grid-cols-2 sm:grid-cols-3', show: wordShortLabel, tall: true })),
              // „Găsește greșeala” (more-pages.ts): letters of many kinds, or one letter after its lesson
              { sec: 'citire', title: 'Citire și scriere: găsește greșeala', text: 'Fiecare cuvânt are o literă greșită (b/d, m/n, ș/s…): copilul o încercuiește și scrie cuvântul corect pe rând; „unele corecte”: cuvintele bune primesc o bifă (CP = clasa pregătitoare, semestrul al II-lea).', items: allItems.filter((i) => i.startsWith('err:')), cols: 'grid-cols-2 sm:grid-cols-3', show: moreShortLabel, tall: true },
              { sec: 'citire', title: 'Citire și scriere: găsește greșeala, o literă', text: 'Greșelile doar la litera aleasă, după lecția ei; cuvintele după clasa aleasă sus.', items: allItems.filter((i) => i.startsWith('errl:')), cols: 'grid-cols-2 sm:grid-cols-4', show: moreShortLabel, fold: true },
              // „Completează textul” (lit-pages.ts): the ready texts and the teacher's own, typed under the picker
              { sec: 'citire', title: LIT_GROUP_TITLES.cloze, text: 'Un text scurt cu goluri: patru texte gata scrise (CP = clasa pregătitoare) sau „Textul meu”, scris mai jos, cu cuvintele de completat între paranteze drepte.', items: allItems.filter((i) => i.startsWith('cloze:')), cols: 'grid-cols-2 sm:grid-cols-3', show: litShortLabel, tall: true },
              // Fișe distractive (fun-pages.ts)
              ...([
                ['color', 'Un desen cu numere de la 1 la 5 și culorile lor, cu numele culorii (merge și la imprimarea alb-negru).'],
                ['colsum', 'Aceleași desene, cu adunări și scăderi cu rezultatul 1–5 în loc de numere (clasa pregătitoare).'],
                ['maze', 'Un singur drum de la o imagine la alta: 6 × 6, 9 × 9 sau 12 × 12 căsuțe; drumul, pe pagina de răspunsuri.'],
                ['diff', 'Aceeași imagine de două ori, a doua cu 3–5 diferențe, și câte un cerc de colorat pentru fiecare.'],
                ['trace', 'Linii punctate de urmărit de la o imagine la alta: drepte, valuri, zigzag, cupe și castel, bucle.'],
                ['shadow', 'Șase imagini și umbrele lor, amestecate: copilul le unește.'],
              ] as const).map(([kind, text]) => ({ sec: 'distractive', title: FUN_KIND_TITLES[kind], text, items: allItems.filter((i) => i.startsWith(`${kind}:`)), cols: 'grid-cols-2 sm:grid-cols-3', show: funShortLabel })),
              // „Explorarea mediului” (explore-pages.ts)
              ...([
                ['corpul și plantele', 'Părțile plantei, ale copacului și ale lalelei, ale corpului și ale feței (cuvinte de scris sau de lipit), organele, simțurile, hrana sănătoasă.', ['plant:', 'body:', 'senses:', 'food:']],
                ['animalele', 'Unde trăiesc, cum se deplasează, puii lor; tabelul mediilor de viață pentru clasa a II-a.', ['home:', 'habitat:', 'move:', 'baby:']],
                ['ființe vii', 'Ce este viu, cum cresc (de la ou la găină, de la sămânță la dovleac), cu ce este acoperit corpul, ce mănâncă, domestic sau sălbatic.', ['alive:', 'cycle:', 'cover:', 'eat:', 'tame:']],
                ['anotimpurile și vremea', 'Anotimpul fiecărei imagini, ce se întâmplă în fiecare anotimp, semnele vremii, „dacă plouă, iei umbrela”.', ['season:', 'weather:', 'wear:']],
                ['apa', 'Unde este apă, apa solidă sau lichidă, ce se întâmplă cu ea (se topește, îngheață, fierbe, se evaporă), circuitul apei în natură.', ['water:', 'melt:']],
                ['materiale și reciclare', 'Lemn, metal, plastic sau sticlă; unde aruncăm fiecare lucru; cum avem grijă de natură.', ['mat:', 'recycle:']],
                ['ziua, noaptea și spațiul', 'Ziua sau noaptea, părțile zilei; Pământul, Soarele și Luna; planetele.', ['day:', 'space:']],
                ['observ și notez', 'Calendarul vremii pe o săptămână sau pe o lună și jurnalul unei plante: de completat zi de zi, fără răspunsuri.', ['obs:']],
              ] as const).map(([title, text, kinds]) => ({ sec: 'mediu', title: `Explorarea mediului: ${title}`, text, items: allItems.filter((i) => kinds.some((k) => i.startsWith(k))), cols: 'grid-cols-2 sm:grid-cols-3', show: exploreShortLabel, fold: true })),
              // the science sheets of CP–II (stiinte-pages.ts): forces, magnets, electricity, sounds, relief, health, skeleton
              ...STI_GROUPS.map(({ title, text, kinds }) => ({ sec: 'mediu', title: `Explorarea mediului: ${title}`, text, items: allItems.filter((i) => kinds.some((k) => i.startsWith(`${k}:`))), cols: 'grid-cols-1 sm:grid-cols-2', show: stiShortLabel, fold: true, tall: true })),
              // ── lot 4: the clasa I sheets (cls1-pages.ts): the sound in the word, syllables, words, the sentence, messages, plants, day and night
              // ── lot 5: the clasa a II-a sheets (cls2-pages.ts): the text, writing, the word, syllables, the dictionary, punctuation
              ...CLS2_GROUPS.map(({ sec, title, text, kinds }) => ({ sec, title, text, items: allItems.filter((i) => kinds.some((k) => i.startsWith(`${k}:`))), cols: 'grid-cols-1 sm:grid-cols-2', show: cls2ShortLabel, fold: true, tall: true })),
              ...CLS1_GROUPS.map(({ sec, title, text, kinds, fold }) => ({ sec, title, text, items: allItems.filter((i) => kinds.some((k) => i.startsWith(`${k}:`))), cols: fold ? 'grid-cols-6 sm:grid-cols-8' : 'grid-cols-1 sm:grid-cols-2', show: cls1ShortLabel, fold: true, tall: !fold })),
              // ── lot 5: the clasa I sheets of Comunicare (cls1b-pages.ts): reading with the letters taught, dictation, schemes, vocabulary, writing
              ...CLS1B_GROUPS.map(({ sec, title, text, kinds, fold }) => ({ sec, title, text, items: allItems.filter((i) => kinds.some((k) => i.startsWith(`${k}:`))), cols: fold ? 'grid-cols-6 sm:grid-cols-8' : 'grid-cols-1 sm:grid-cols-2', show: cls1bShortLabel, fold: true, tall: !fold })),
              // Arte vizuale și abilități practice, Dezvoltare personală, limba engleză (subjects-pages.ts)
              ...([
                ['Arte vizuale', 'sym', 'Jumătate de desen pe pătrățele, cealaltă jumătate de colorat ca în oglindă; desenul complet, pe pagina de răspunsuri.'],
                ['Arte vizuale', 'model', 'Un desen pe puncte și aceleași puncte goale dedesubt, de unit la fel.'],
                ['Arte vizuale', 'cut', 'Conturul unei case sau al unui robot și piesele lui colorate, de decupat pe linia punctată și de lipit.'],
                ['Arte vizuale', 'lines', 'Un fular sau un brad în fâșii: fiecare fâșie cu linia sau punctele arătate lângă ea.'],
                ['Dezvoltare personală', 'feel', 'Bucurie, tristețe, frică, furie: emoția fiecărei fețe, apoi „Cum se simte?” în situații de zi cu zi.'],
                ['Dezvoltare personală', 'me', 'Numele, vârsta, ochii, părul, lucrurile preferate: de completat, colorat și desenat.'],
                ['Dezvoltare personală', 'hyg', 'Obiectele de igienă personală, de încercuit printre alte obiecte (clasa pregătitoare).'],
                ['Dezvoltare personală', 'habit', 'Obiceiuri de igienă: e bine sau nu e bine? (clasa I).'],
                ['Dezvoltare personală', 'job', 'Meseria și unealta ei, de unit (clasa I).'],
                ['Dezvoltare personală', 'jobuse', 'Meseria și ce face pentru ceilalți, de unit (clasa a II-a).'],
                ['Dezvoltare personală', 'rules', 'Reguli de comunicare în clasă: e bine sau nu e bine? (clasa pregătitoare).'],
                ['Limba engleză', 'en', 'Imaginea și cuvântul în limba engleză, de unit: animals, colours, numbers.'],
              ] as const).map(([subject, kind, text]) => ({ sec: 'arte', title: `${subject}: ${SUBJECT_KIND_TITLES[kind].toLocaleLowerCase('ro')}`, text, items: allItems.filter((i) => i.startsWith(`${kind}:`)), cols: 'grid-cols-2 sm:grid-cols-3', show: subjectShortLabel })),
              // Comunicare: povestea, semne, mesaje (clr-pages.ts)
              ...([
                ['story', 'Patru imagini în altă ordine: copilul scrie 1, 2, 3, 4, încercuiește titlul, desenează sfârșitul (clasa pregătitoare).'],
                ['sign', 'Semne de circulație, de la școală, de pe ambalaje, de reciclare, avertizări de vreme: unește semnul cu ce înseamnă sau alege ce faci când îl vezi (CP = clasa pregătitoare).'],
                ['note', 'Felicitarea, biletul, invitația, mulțumirea, lista de cumpărături, afișul, rețeta: mesajul de completat cu litere de tipar (clasa pregătitoare).'],
                ['msg', 'O invitație, un afiș, un bilet, un anunț, o rețetă, un program și patru întrebări cu răspuns de încercuit (clasa a II-a).'],
                ['listen', 'Adultul citește povestea de pe pagina lui; copilul încercuiește imaginea (clasa pregătitoare) sau răspunsul a, b, c (clasa I, a II-a). Două pagini.'],
                ['book', 'Fișa cărții citite și jurnalul de lectură: titlul, personajele, desenul, părerea (CP = clasa pregătitoare).'],
                ['written', 'Cartonașe cu litere și cartonașe cu desene sau forme: copilul le încercuiește pe cele scrise (grădiniță).'],
              ] as const).map(([kind, text]) => ({ sec: 'comunicare', title: `Comunicare: ${CLR_KIND_TITLES[kind].toLocaleLowerCase('ro')}`, text, items: allItems.filter((i) => i.startsWith(`${kind}:`)), cols: 'grid-cols-2 sm:grid-cols-3', show: clrShortLabel, fold: true })),
              // Matematică și explorare: termeni, numere, figuri, regularități, date, experimente (mem-pages.ts)
              ...([
                ['terms', 'Sumă, diferență, total, semnele; la clasa I termenii; la clasa a II-a descăzut, scăzător, produs, cât.'],
                ['place', 'Sute, zeci și unități desenate; numere până la 1000 cu cifre și cu litere (clasa a II-a).'],
                ['coord', 'Un tabel cu coloanele A–E și rândurile 1–5: ce este în B3, unde este pisica, ce desenezi în D2 (clasa a II-a).'],
                ['sides', 'Laturile și vârfurile figurilor; axa de simetrie, DA sau NU (clasa a II-a).'],
                ['solid', 'Cub, cuboid, cilindru, sferă, con: numele, obiecte cu aceeași formă, fețe și vârfuri (clasa a II-a).'],
                ['regular', 'Șiruri de imagini și de numere după o regulă, figuri care cresc, o problemă (clasa I, a II-a).'],
                ['sort2', 'Un tabel cu două criterii: forma și mărimea, unde merge și dacă are motor (clasa I, a II-a).'],
                ['plan', 'Pașii unui experiment de pus în ordine; adevărat sau fals cu „și”, „sau”, „nu” (clasa a II-a).'],
                ['cause', '„Dacă…, atunci…”: unește și scrie urmarea (clasa a II-a).'],
                ['around', 'Ce formă au obiectele din jur: cerc, pătrat, triunghi, dreptunghi.'],
                ['pict', 'Numără, colorează câte o căsuță pentru fiecare, apoi spune din care sunt mai multe (grădiniță).'],
                ['more', 'Mai repede, mai cald, mai sus, mai întâi: încercuiește imaginea (grădiniță).'],
              ] as const).map(([kind, text]) => ({ sec: 'mem', title: `Matematică și explorare: ${MEM_KIND_TITLES[kind].toLocaleLowerCase('ro')}`, text, items: allItems.filter((i) => i.startsWith(`${kind}:`)), cols: 'grid-cols-2 sm:grid-cols-3', show: memShortLabel })),
              // problems with the children's names, even and odd, comparing a sum (more-pages.ts)
              ...([
                ['kids', 'Probleme cu numele copiilor', 'Probleme de adunare și scădere (la clasa a II-a și grupe egale) cu numele copiilor scrise mai jos.'],
                ['kidw', 'Săptămâna lui…', 'O problemă pe zi, de luni până vineri, cu primul copil (sau primii doi) din listă: „O săptămână cu Tudor”.'],
                ['par', 'Pare și impare', 'Perechi (clasa pregătitoare), șiruri din doi în doi, numere pare de încercuit, numere de sortat.'],
                ['cmps', 'Compară o sumă', 'Calculează, apoi pune semnul: 3 + 4 ☐ 6; două sume: 5 + 4 ☐ 3 + 7 (clasa I, până la 20 și 100; clasa a II-a).'],
              ] as const).map(([kind, title, text]) => ({ sec: 'mem', title: `Matematică și explorare: ${title.toLocaleLowerCase('ro')}`, text, items: allItems.filter((i) => i.startsWith(`${kind}:`)), cols: 'grid-cols-2 sm:grid-cols-3', show: moreShortLabel })),
              // „Socotim cu imagini” (the sets, and one theme chosen for the page), „Compară grupurile”, „Careul de litere”, „Sudoku” (fise2-pages.ts)
              { sec: 'mem', title: 'Matematică și explorare: socotim cu imagini', text: 'Scene cu imagini: unele se taie, se sparg, se sting sau pleacă (scădere), altele mai vin (adunare). Grădiniță: doar rezultatul; CP: operația, până la 10; clasa I: și semnul, până la 20.', items: allItems.filter((i) => i.startsWith('soc:')), cols: 'grid-cols-2 sm:grid-cols-3', show: fise2ShortLabel },
              { sec: 'mem', title: 'Socotim cu imagini: alege tema', text: 'Toată pagina cu tema aleasă; numerele după clasa aleasă sus (grădiniță și CP până la 10, clasa I până la 20).', items: allItems.filter((i) => i.startsWith('soct:')), cols: 'grid-cols-2 sm:grid-cols-3', show: fise2ShortLabel },
              { sec: 'mem', title: 'Matematică și explorare: compară grupurile', text: 'Două grupuri cu același fel de imagini: încercuiește-l pe cel mai mare (grădiniță); scrie câte sunt și <, > sau = (clasa pregătitoare).', items: allItems.filter((i) => i.startsWith('cmpg:')), cols: 'grid-cols-2', show: fise2ShortLabel },
              // „Șiruri cu imagini” (siruri-pages.ts): picture patterns for the little ones
              { sec: 'mem', title: 'Matematică și explorare: șiruri cu imagini', text: 'Imagini care se repetă (AB, AAB, ABB, ABC): încercuiește sau desenează ce urmează (grădiniță); continuă cu două imagini, găsește greșeala, ce lipsește din mijloc (CP), cu un rând de inventat.', items: allItems.filter((i) => i.startsWith('sirimg:')), cols: 'grid-cols-2 sm:grid-cols-3', show: sirShortLabel, tall: true },
              // the litre of clasa I (litru-pages.ts): less or more than a litre, the glasses a vessel fills
              { sec: 'mem', title: 'Matematică și explorare: litrul', text: 'Mai mult sau mai puțin de un litru, vasul în care încape mai multă apă, câte pahare sau căni umple un vas (clasa I).', items: allItems.filter((i) => i.startsWith('litru:')), cols: 'grid-cols-1 sm:grid-cols-2', show: litruShortLabel, tall: true },
              // the second lot of mathematics of CP–II (mate2-pages.ts): decompositions, tens and units, proofs, data
              { sec: 'descompuneri', title: 'Casa numerelor', text: 'Numărul pe acoperiș, pe fiecare etaj două numere care îl fac: până la 6 și până la 10 (clasa pregătitoare); cu 0 și până la 20 (clasa I).', items: allItems.filter((i) => i.startsWith('casa:')), cols: 'grid-cols-2', show: m2ShortLabel, tall: true },
              { sec: 'descompuneri', title: 'Descompunerea numerelor', text: 'Numărul sus, două ramuri în jos: cu imagini în două grupuri (clasa pregătitoare); în mai multe feluri, 14 = 10 + 4 (clasa I).', items: allItems.filter((i) => i.startsWith('desc:')), cols: 'grid-cols-2', show: m2ShortLabel, tall: true },
              { sec: 'descompuneri', title: 'Zeci și unități', text: 'Mănunchiuri de câte 10 bețișoare și bețișoare singure; 47 = 4 zeci și 7 unități = 40 + 7 (clasa I).', items: allItems.filter((i) => i.startsWith('zu:')), cols: 'grid-cols-2', show: m2ShortLabel, tall: true },
              { sec: 'descompuneri', title: 'Trecerea peste 10', text: '4 + 8 = 4 + 6 + 2 = 10 + 2 = 12 și 14 − 7 = 14 − 4 − 3 = 10 − 3 = 7, cu ramurile sub al doilea număr; cu buline în cadrane de 10 (clasa pregătitoare).', items: allItems.filter((i) => i.startsWith('p10:')), cols: 'grid-cols-2 sm:grid-cols-3', show: m2ShortLabel, tall: true },
              { sec: 'descompuneri', title: 'Adunarea și scăderea prin descompunere', text: '38 + 5 = 38 + 2 + 3 = 40 + 3 (clasa I); 36 + 27 = 36 + 20 + 7 = 56 + 7 = 63, 63 − 28 = 63 − 20 − 8 = 43 − 8 = 35 (clasa a II-a).', items: allItems.filter((i) => i.startsWith('dc:')), cols: 'grid-cols-2', show: m2ShortLabel, tall: true },
              { sec: 'descompuneri', title: 'Proba operațiilor', text: 'Proba adunării prin scădere și a scăderii prin adunare (clasa I); și proba înmulțirii și a împărțirii (clasa a II-a); adevărat sau fals.', items: allItems.filter((i) => i.startsWith('proba:')), cols: 'grid-cols-2', show: m2ShortLabel, tall: true },
              { sec: 'descompuneri', title: 'Date: tabele și diagrame cu bare', text: 'Numără imaginile și completează tabelul cu liniuțe; diagrama cu bare până la 8 (clasa I); tabelul după diagramă și diagrama după tabel (clasa a II-a).', items: allItems.filter((i) => i.startsWith('dtab:')), cols: 'grid-cols-2', show: m2ShortLabel, tall: true },
              { sec: 'descompuneri', title: 'Corpuri geometrice în jurul nostru', text: 'Cub, cuboid, sferă (clasa pregătitoare); și cilindrul, câte fețe au (clasa I): încercuiește lucrurile cu aceeași formă.', items: allItems.filter((i) => i.startsWith('corp:')), cols: 'grid-cols-2', show: m2ShortLabel, tall: true },
              // the fourth lot of mathematics of clasa I–II (mate4-pages.ts): 0–31, words, the number line, order, chains, pyramids, columns
              { sec: 'calcul', title: 'Adunări și scăderi 0–31 cu două cifre', text: '12 + 15, 28 − 13 fără trecere peste ordin; 16 + 15, 31 − 17, 23 − 7 cu trecere; și amestecate (clasa I).', items: allItems.filter((i) => i.startsWith('o31:')), cols: 'grid-cols-2 sm:grid-cols-3', show: m4ShortLabel, tall: true },
              { sec: 'calcul', title: 'Enunțuri matematice', text: '„Află suma numerelor 12 și 5”, „Cu cât este mai mare 15 decât 9?”, „Mărește numărul 13 cu 4”: copilul scrie operația și rezultatul.', items: allItems.filter((i) => i.startsWith('enunt:')), cols: 'grid-cols-2', show: m4ShortLabel, tall: true },
              { sec: 'calcul', title: 'Scrie numerele care…', text: 'De la… la…, cuprinse între, pare sau impare, cu cifra zecilor sau a unităților dată (până la 20, 31, 100).', items: allItems.filter((i) => i.startsWith('scrie:')), cols: 'grid-cols-2 sm:grid-cols-3', show: m4ShortLabel, tall: true },
              { sec: 'calcul', title: 'Axa numerelor', text: 'Numere lipsă pe axă, sărituri de +n și −n de scris ca operație, numărul arătat de fiecare literă.', items: allItems.filter((i) => i.startsWith('axa:')), cols: 'grid-cols-2', show: m4ShortLabel, tall: true },
              { sec: 'calcul', title: 'Ordonează numerele', text: 'Crescător și descrescător, cu < și >: până la 20, 31 și 100 (47 și 74, 63 și 68).', items: allItems.filter((i) => i.startsWith('ord:')), cols: 'grid-cols-2 sm:grid-cols-3', show: m4ShortLabel, tall: true },
              { sec: 'calcul', title: 'Lanțul operațiilor', text: 'Pornești de la un număr și faci pe rând + 3, − 5, + 8…, scriind fiecare rezultat.', items: allItems.filter((i) => i.startsWith('lant:')), cols: 'grid-cols-2', show: m4ShortLabel, tall: true },
              { sec: 'calcul', title: 'Piramida numerelor', text: 'Fiecare cărămidă este suma celor două de sub ea; și cărămizi de jos de aflat prin scădere.', items: allItems.filter((i) => i.startsWith('pir:')), cols: 'grid-cols-2', show: m4ShortLabel, tall: true },
              { sec: 'calcul', title: 'Mașina de adunat și de scăzut', text: 'Regula „+ 4” sau „− 10”: ce iese, ce a intrat; și regula de găsit.', items: allItems.filter((i) => i.startsWith('masina:')), cols: 'grid-cols-2', show: m4ShortLabel, tall: true },
              { sec: 'calcul', title: 'Adunări și scăderi în coloană', text: 'Pe pătrățele, unitățile sub unități: fără și cu trecere peste ordin (clasa I); cu cifra lipsă (clasa a II-a).', items: allItems.filter((i) => i.startsWith('colv:')), cols: 'grid-cols-2 sm:grid-cols-3', show: m4ShortLabel, tall: true },
              // the fifth lot of MEM of clasa I–II (mate5-pages.ts): comparisons, the hundred table, money, durations, orientation, energy
              ...M5_GROUPS.map(({ sec, title, text, kinds }) => ({ sec, title, text, items: allItems.filter((i) => kinds.some((k) => i.startsWith(`${k}:`))), cols: 'grid-cols-1 sm:grid-cols-2', show: m5ShortLabel, tall: true, ...(sec === 'mediu' ? { fold: true } : {}) })),
              // the sixth lot (p6-pages.ts): the gaps of the programmes of CP–II (the last sound, the sentence, the number line, 0–1000, the environment)
              ...P6_GROUPS.map(({ sec, title, text, kinds }) => ({ sec, title, text, items: allItems.filter((i) => kinds.some((k) => i.startsWith(`${k}:`))), cols: 'grid-cols-1 sm:grid-cols-2', show: p6ShortLabel, tall: true })),
              // spelling, punctuation, the alphabet and vocabulary of CP–II (orto-pages.ts), as the programme lists them
              { sec: 'ortografie', title: 'Ortografie: majuscula și semnele de punctuație', text: 'Litera mare la început de propoziție și la nume; punctul, semnul întrebării, linia de dialog (clasa I); semnul exclamării, virgula, două puncte (clasa a II-a).', items: ['scr:1', 'scr:2', 'scr:9'], cols: 'grid-cols-1 sm:grid-cols-3', show: ortShortLabel, tall: true },
              { sec: 'ortografie', title: 'Ortografie: reguli de scriere (clasa a II-a)', text: 'Câte o regulă pe fișă: completează, alege forma corectă, corectează greșeala.', items: ['scr:3', 'scr:4', 'scr:5', 'scr:6', 'scr:7', 'scr:8'], cols: 'grid-cols-2 sm:grid-cols-3', show: ortShortLabel, tall: true },
              { sec: 'ortografie', title: 'Grupurile de litere ce, ci, ge, gi, che, chi, ghe, ghi', text: 'Grupul lipsă sub imagine, cuvinte de sortat după grup, cuvinte de scris (clasa I); singular și plural, propoziții (clasa a II-a).', items: allItems.filter((i) => i.startsWith('grl:')), cols: 'grid-cols-2', show: ortShortLabel, tall: true },
              { sec: 'ortografie', title: 'Grupurile de vocale oa, ea, ia, ie, ua, uă', text: 'Grupul lipsă sub imagine, cuvinte de încercuit, cuvântul imaginii (clasa I); completează, sortează, alege forma corectă (clasa a II-a).', items: allItems.filter((i) => i.startsWith('dif:')), cols: 'grid-cols-2', show: ortShortLabel, tall: true },
              { sec: 'ortografie', title: 'Alfabetul și ordinea alfabetică', text: 'Literele care lipsesc din alfabet (31 de litere), vecinii unei litere, cuvinte de ordonat după prima literă (clasa I) și după a doua (clasa a II-a).', items: allItems.filter((i) => i.startsWith('abc:')), cols: 'grid-cols-2', show: ortShortLabel, tall: true },
              { sec: 'ortografie', title: 'Vocabular: sens asemănător, sens opus, aceeași formă', text: 'Cu imagini la clasa pregătitoare; cuvinte de unit, de ales și de scris (clasa I, a II-a); cuvinte cu două înțelesuri (clasa a II-a).', items: allItems.filter((i) => i.startsWith('sens:')), cols: 'grid-cols-2 sm:grid-cols-3', show: ortShortLabel, tall: true },
              { sec: 'ortografie', title: 'Despărțirea în silabe la capăt de rând', text: 'Despărțirea corectă de încercuit, toate felurile de despărțire, cuvântul scris la capăt de rând (clasa a II-a).', items: allItems.filter((i) => i.startsWith('desp:')), cols: 'grid-cols-1', show: ortShortLabel, tall: true },
              { sec: 'citire', title: 'Citire și scriere: careul de litere', text: 'Cuvinte ascunse în careu, cu imaginea lor alături: 6 × 6 pe orizontală și verticală (CP, clasa I); 8 × 8 și pe diagonală (clasa a II-a).', items: allItems.filter((i) => i.startsWith('careu:')), cols: 'grid-cols-2 sm:grid-cols-3', show: fise2ShortLabel, tall: true },
              { sec: 'citire', title: 'Careul de litere: litera săptămânii', text: 'Cuvinte cu litera aleasă (întâi cele care încep cu ea); careul după clasa aleasă sus.', items: allItems.filter((i) => i.startsWith('careul:')), cols: 'grid-cols-6 sm:grid-cols-8', show: fise2ShortLabel, fold: true },
              // ── lot 6: „Rebusuri” (rebus-pages.ts): with pictures, with clues, the hidden word
              ...REBUS_GROUPS.map(({ sec, title, text, kind }) => ({ sec, title, text, items: allItems.filter((i) => i.startsWith(`${kind}:`)), cols: 'grid-cols-2 sm:grid-cols-3', show: rebusShortLabel, tall: true })),
              // „Colorează” (desen-pages.ts): one group per layout, a button per theme
              ...DESEN_GROUPS.map(({ sec, title, text, layout }) => ({ sec, title, text, items: allItems.filter((i) => desenLayoutOf(i) === layout), cols: 'grid-cols-2 sm:grid-cols-3', show: desenShortLabel })),
              { sec: 'distractive', title: 'Sudoku pentru copii', text: 'Patru sudoku pe pagină, fiecare cu o singură rezolvare: 3 × 3 cu imagini (grădiniță, CP), 4 × 4 cu imagini (CP), cu numere (clasa I), 6 × 6 (clasa a II-a); rezolvările, pe pagina de răspunsuri.', items: allItems.filter((i) => i.startsWith('sudoku:')), cols: 'grid-cols-2 sm:grid-cols-3', show: fise2ShortLabel },
              // „Test de antrenament EN II” (en2-pages.ts): the three tests of clasa a II-a, each with its barem
              { sec: 'en2', title: 'Evaluarea Națională, clasa a II-a', text: 'Teste de antrenament ca la Evaluarea Națională: scris, citit, matematică și explorarea mediului, cu barem și calificative. Altă variantă la fiecare apăsare (planul complet). Fiecare test are mai multe pagini.', items: allItems.filter((i) => i.startsWith('en2:')), cols: 'grid-cols-3', show: en2ShortLabel, many: true },
              // Limba și literatura română, clasa a III-a și a IV-a (r34-pages.ts)
              ...([
                ['lect', 'Un text scris pentru fișă (poveste sau text informativ) și întrebări pe două pagini: detalii, adevărat/fals, ordinea, părerea ta.'],
                ['aud', 'Învățătorul citește povestea de pe pagina lui; elevii răspund pe fișă: detalii, sensul unui cuvânt, adevărat/fals.'],
                ['parti', 'Substantiv, adjectiv, pronume personal, verb, dintr-un text scurt; numărul, timpul, subiectul și predicatul.'],
                ['orto', 's-a/sa, s-au/sau, i-a/ia, i-au/iau, l-a/la, v-a/va, ce-a/cea, ce-i/cei, s-ar/sar, n-ai/nai, ne-am/neam.'],
                ['punct', 'Punctul, semnul întrebării, al exclamării, virgula, două puncte și linia de dialog.'],
                ['voc', 'Cuvinte cu înțeles asemănător, opus și cuvinte cu mai multe înțelesuri (fără cod din programă).'],
                ['comp', 'Planul compunerii și rândurile caietului: întâmplare, descriere, portret, poveste cu început dat.'],
                ['func', 'Invitația, afișul, scrisoarea, anunțul și biletul, de completat pe formular.'],
                ['dict', 'Propoziții cu goluri pentru cuvintele dictate și rânduri pentru propozițiile întregi.'],
                ['carte', 'Fișa cărții citite și jurnalul de lectură.'],
              ] as const).map(([kind, text]) => ({ sec: 'r34', title: `Limba română: ${R34_KIND_TITLES[kind].toLocaleLowerCase('ro')}`, text, items: allItems.filter((i) => i.startsWith(`${kind}:`)), cols: 'grid-cols-2 sm:grid-cols-3', show: r34ShortLabel })),
              // Matematică, clasa a III-a și a IV-a (m34-pages.ts)
              ...([
                ['nr', 'Numere până la 10 000 și până la 1 000 000: cu cifre și litere, compară, ordonează.'],
                ['rom', 'I, V, X (clasa a III-a); L, C, D, M (clasa a IV-a).'],
                ['rot', 'La zeci, sute, mii; la clasa a IV-a și la zeci și sute de mii.'],
                ['ops', 'Ordinea efectuării operațiilor, paranteze rotunde și pătrate.'],
                ['inm', 'Înmulțirea și împărțirea în coloană, pe pătrățele; împărțirea cu rest.'],
                ['prob', 'Probleme cu două operații, metoda grafică, mersul invers, comparația; o problemă de compus.'],
                ['fr', 'Fracții: părți colorate, comparare, adunare și scădere, sutimi și procente.'],
                ['per', 'Perimetrul pătratului, dreptunghiului, triunghiului; aria pe pătrățele de 1 cm.'],
                ['geo', 'Dreaptă, semidreaptă, segment; unghiuri drepte, ascuțite, obtuze; paralele și perpendiculare.'],
                ['mas', 'Unități de măsură: alegere, calcule, transformări; timpul și banii (lei, euro).'],
                ['date', 'Tabelul și graficul cu bare de desenat; grafice cu bare și liniare de citit.'],
                ['sir', 'Șiruri după o regulă: continuă, găsește regula, inventează una.'],
              ] as const).map(([kind, text]) => ({ sec: 'm34', title: `Matematică: ${M34_KIND_TITLES[kind].toLocaleLowerCase('ro')}`, text, items: allItems.filter((i) => i.startsWith(`${kind}:`)), cols: 'grid-cols-2 sm:grid-cols-3', show: m34ShortLabel })),
            ]).map(({ section, groups: sectionGroups, open: sectionOpen, picked }) => (
              <div key={section.id} data-games-section={section.id} className="rounded-lg border border-slate-200 bg-white">
                <button type="button" aria-expanded={sectionOpen} onClick={() => toggleSection(section.id, !sectionOpen)}
                  className="flex w-full min-h-12 items-center justify-between gap-2 rounded-lg px-3 py-2 text-left hover:bg-slate-50">
                  <span className="min-w-0">
                    <span className="block font-bold text-ink">{section.title}</span>
                    <span className="block text-xs text-slate-600">{section.hint}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    {picked > 0 && <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700">{alese(picked, 'n')}</span>}
                    <ChevronDown className={`h-4 w-4 text-slate-700 transition-transform ${sectionOpen ? 'rotate-180' : ''}`} aria-hidden />
                  </span>
                </button>
                {sectionOpen && (
                <div className="space-y-4 px-3 pb-3 pt-1">
              {sectionGroups.map((group) => {
                // a long group: the free sets and the chosen ones stay in sight, with the first sets, six in all; the rest after „Arată toate”
                // typed in the box above: only the sets whose name fits, all of them in sight
                const found = wanted ? group.items.filter((i) => fold(`${group.title} ${group.show(i)} ${activityLabel(i)}`).includes(wanted)) : null;
                if (found && !found.length) return null;
                const folds = !found && 'fold' in group && group.items.length > 9;
                const open = !folds || openGroups.includes(group.title);
                const kept = group.items.filter((i) => isFree(i) || config.selectedItems.includes(i));
                const lead = group.items.filter((i) => !kept.includes(i)).slice(0, Math.max(0, 6 - kept.length));
                const shown = found ?? (open ? group.items : group.items.filter((i) => kept.includes(i) || lead.includes(i)));
                return (
              <div key={group.title}>
                <div className="font-bold text-ink">{group.title}</div>
                <div className="text-xs text-slate-600 mb-2">{group.text}{'many' in group ? '' : ' O pagină pentru fiecare.'}</div>
                <div className={`grid gap-1.5 ${group.cols}`}>
                  {shown.map((item) => {
                    const free = isFree(item);
                    const selected = config.selectedItems.includes(item);
                    return (
                      <button key={item} type="button" onClick={() => handleItemClick(item)} aria-pressed={selected}
                        aria-label={`${group.title}: ${group.show(item)}${free ? '' : ' (varianta completă)'}`}
                        className={`relative ${'tall' in group ? 'min-h-[2.75rem]' : 'min-h-[2.5rem]'} px-1 rounded-lg border text-sm font-bold ${selected ? 'border-blue-500 bg-blue-50 text-blue-700' : free ? 'border-slate-300 bg-white text-slate-700 hover:border-blue-300' : 'border-slate-200 bg-slate-100 text-slate-400'}`}>
                        {group.show(item)}
                        {!free && <Lock className="absolute top-0.5 right-0.5 w-3 h-3 text-amber-600" aria-hidden />}
                      </button>
                    );
                  })}
                </div>
                {folds && (
                  <button type="button" aria-expanded={open}
                    onClick={() => setOpenGroups((g) => (open ? g.filter((t) => t !== group.title) : [...g, group.title]))}
                    className="mt-1.5 min-h-[2.5rem] px-2 text-sm font-bold text-blue-700 underline underline-offset-2 hover:text-blue-900">
                    {open ? 'Arată mai puține' : `Arată toate cele ${group.items.length}${group.items.length % 100 >= 20 ? ' de' : ''} seturi`}
                  </button>
                )}
              </div>
                );
              })}
                </div>
                )}
              </div>
            ))}
            {wanted && !gamesFound && (
              <p data-no-sets className="text-sm text-slate-700">
                Niciun joc cu acest nume aici. <a href={`/cauta?q=${encodeURIComponent(setFilter.trim())}`} className="font-bold text-blue-700 underline underline-offset-2">Caută în toate fișele</a>
              </p>
            )}
            {/* „Probleme cu numele copiilor”, „Săptămâna lui…”: the names, kept in this browser only */}
            <ProblemNamesField />
            {/* „Completează textul”: the options and the teacher's text; „Lipește silabele”: the pictures (lit-pages.ts) */}
            <LiteracyFields />
            {/* „Fișă recapitulativă” (mix-pages.ts): its topics, in order, with the range and the letter */}
            <MixFields />
            {/* „Colorează” (desen-pages.ts): the names under the drawings, or none */}
            <ColoringFields />
            {/* „Doar literele învățate” (taught.ts): the reading and word sheets of clasa I that keep to it */}
            <TaughtChoice />
          </div>
  );

  return (
    <div className="w-full bg-white rounded-2xl border border-line p-4 sm:p-5 space-y-4" data-generator-controls>
      {/* 1. What we practise */}
      <section className="space-y-3" aria-label="Pasul 1: ce exersezi">
        <StageHeading
          n={1}
          right={
            <Button variant="outline" size="sm" onClick={startOver} className="h-11 shrink-0 gap-1.5 text-xs" title="Pornește de la zero">
              <RotateCcw className="w-3.5 h-3.5" aria-hidden /> De la zero
            </Button>
          }
        >
          Ce exersezi
        </StageHeading>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {CATEGORY_TABS.map((tab) => {
            const active = config.category === tab.id;
            const color = THEME.categories[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchCategory(tab.id)}
                aria-pressed={active}
                className={`min-h-[4.25rem] p-2 rounded-lg border transition-all flex flex-col items-center gap-1 ${active ? '' : 'border-slate-200 hover:border-slate-300'}`}
                style={active ? { borderColor: color, backgroundColor: `${color}15` } : {}}
              >
                <span className="text-xl" aria-hidden>{tab.icon}</span>
                <span className="text-xs font-medium text-center leading-tight text-slate-700">{tab.label}</span>
              </button>
            );
          })}
        </div>
        <DinPozaLink />
      </section>

      {/* 2. The few choices almost every sheet needs */}
      <section className="space-y-3.5 border-t border-line pt-3.5" aria-label="Pasul 2: alege">
        <StageHeading n={2}>Alege</StageHeading>

      {lettersCat && (
        <div>
          <SectionLabel>Scris</SectionLabel>
          <div className="grid grid-cols-2 gap-2">
            <Choice active={!cursive} onClick={() => setScript('print')}><div className="text-sm font-bold">Ab · de tipar</div><div className="text-[11px] text-slate-500">grădiniță, pregătitoare</div></Choice>
            <Choice active={cursive} onClick={() => setScript('cursive')}><div className="text-sm font-bold italic">Ab · de mână</div><div className="text-[11px] text-slate-500">clasa I, scris legat</div></Choice>
          </div>
        </div>
      )}

      {lettersCat && alphabet === 'ro' && (
        <div data-sheet-kind>
          <SectionLabel>Fișa</SectionLabel>
          {/* three kinds of sheet side by side: the test is its own sheet (not an option of the lesson), on the same one letter */}
          <div className="grid grid-cols-3 gap-2">
            {kinds.map(([id, title]) => (
              <Choice key={id} active={kind === id} onClick={() => (id === 'letters' ? setLessonMode(false) : id === 'lesson' ? setLessonMode(true) : setLetterTest(true))}>
                <div className="text-sm font-bold leading-tight">{title}</div>
              </Choice>
            ))}
          </div>
          {/* what the kind chosen is, in a few words */}
          <p className="mt-1 text-xs text-slate-600" data-sheet-kind-note>{kinds.find(([id]) => id === kind)?.[2]}</p>
        </div>
      )}

      {/* Which items (the download button's „Arată-mi unde” comes here when nothing is chosen) */}
      <div id="alege" tabIndex={-1} className="scroll-mt-24 outline-none">
        <SectionLabel right={<span className="text-xs text-slate-500">{alese(config.selectedItems.length, pickedGender)}</span>}>{lettersCat ? (letterTest ? 'Litera testului' : lesson ? 'Litera lecției' : 'Literele de pe fișă') : pickTitle}</SectionLabel>
        {lettersCat && (
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-3 pr-1.5" data-letter-summary>
            <p className="min-w-0 flex-1 text-base font-bold leading-snug text-slate-900 line-clamp-2" data-chosen-letters>
              {config.selectedItems.length ? config.selectedItems.join(', ') : <span className="text-sm font-medium text-slate-600">Nicio literă aleasă încă</span>}
            </p>
            <button type="button" aria-expanded={lettersOpen} aria-controls={pickerId} onClick={() => setLettersOpen((o) => !o)} data-letter-picker-toggle
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-line-strong bg-white px-3 text-sm font-bold text-ink hover:bg-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
              {pickTitle}
              <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${lettersOpen ? 'rotate-180' : ''}`} aria-hidden />
            </button>
          </div>
        )}
        <div id={pickerId} className={lettersCat ? (lettersOpen ? 'mt-3 space-y-3' : 'hidden') : undefined} data-picker>
        {lettersCat && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <SectionLabel>Alfabet</SectionLabel>
            <div className="grid grid-cols-2 gap-2">
              <Choice active={alphabet === 'ro'} onClick={() => setAlphabet('ro')}><div className="text-sm font-bold">Română</div><div className="text-[11px] text-slate-500">cu Ă Â Î Ș Ț</div></Choice>
              <Choice active={alphabet === 'en'} onClick={() => setAlphabet('en')}><div className="text-sm font-bold">Engleză</div><div className="text-[11px] text-slate-500">A–Z</div></Choice>
            </div>
          </div>
          <div>
            <SectionLabel>Litere</SectionLabel>
            <div className="grid grid-cols-3 gap-2">
              <Choice active={config.letterMode === 'uppercase'} onClick={() => setLetterMode('uppercase')}><div className="text-sm font-bold">A B</div><div className="text-[11px] text-slate-500">mari</div></Choice>
              <Choice active={config.letterMode === 'lowercase'} onClick={() => setLetterMode('lowercase')}><div className="text-sm font-bold">a b</div><div className="text-[11px] text-slate-500">mici</div></Choice>
              <Choice active={config.letterMode === 'paired'} onClick={() => setLetterMode('paired')}><div className="text-sm font-bold">Aa</div><div className="text-[11px] text-slate-500">perechi</div></Choice>
            </div>
          </div>
        </div>
        )}
        {config.category === 'math' ? (
          <MathPicker onShowPaywall={onShowPaywall} />
        ) : config.category === 'games' ? (
          gamesPicker
        ) : (
        <div className={`grid gap-1.5 p-2 bg-slate-50 rounded-lg border border-slate-200 ${config.category === 'prewrite' || config.category === 'shapes' ? 'grid-cols-3 sm:grid-cols-5' : 'grid-cols-6 sm:grid-cols-7 lg:grid-cols-8'}`}>
          {allItems.map((item) => {
            const free = isFree(item);
            const selected = config.selectedItems.includes(item);
            const hint = config.category === 'letters' && config.showLetterIcons ? hintFor(item, alphabet) : undefined;
            const label = isPatternId(item) ? PATTERN_LABELS[alphabet][item] : config.category === 'shapes' ? SHAPE_LABELS[item] ?? item : item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => handleItemClick(item)}
                aria-pressed={selected}
                aria-label={free ? label : `${label} (varianta completă)`}
                className={`relative min-h-[3rem] p-1 rounded-lg border transition-all flex flex-col items-center justify-center text-sm font-bold ${
                  selected ? 'border-blue-500 bg-blue-50 text-blue-700' : free ? 'border-slate-300 bg-white text-slate-700 hover:border-blue-300' : 'border-slate-200 bg-slate-100 text-slate-400'
                }`}
              >
                {hint && <span className="text-[11px] leading-none mb-0.5" aria-hidden>{hint.emoji}</span>}
                {isPatternId(item) ? (
                  <>
                    <span className="text-base leading-none" aria-hidden>{PATTERN_ICONS[item]}</span>
                    <span className="text-[10px] font-medium leading-tight text-center mt-1">{label}</span>
                  </>
                ) : config.category === 'shapes' ? (
                  <span className="text-[11px] font-medium">{label}</span>
                ) : (
                  <span>{item}</span>
                )}
                {!free && <Lock className="absolute top-0.5 right-0.5 w-3 h-3 text-amber-600" aria-hidden />}
              </button>
            );
          })}
        </div>
        )}
        {groups.length > 0 && (
          <div className="mt-2" data-letter-groups>
            <div className="mb-1 text-xs font-semibold text-slate-700">Grupuri de litere</div>
            <div className="grid grid-cols-4 gap-1.5 p-2 bg-slate-50 rounded-lg border border-slate-200 sm:grid-cols-8">
              {groups.map((item) => {
                const free = isFree(item);
                const selected = config.selectedItems.includes(item);
                const g = groupOf(item);
                const hint = config.showLetterIcons && g ? GROUP_HINTS[g] : undefined;
                return (
                  <button key={item} type="button" onClick={() => handleItemClick(item)} aria-pressed={selected}
                    aria-label={`Grupul ${item}${free ? '' : ' (varianta completă)'}`}
                    className={`relative min-h-[3rem] p-1 rounded-lg border transition-all flex flex-col items-center justify-center text-sm font-bold ${
                      selected ? 'border-blue-500 bg-blue-50 text-blue-700' : free ? 'border-slate-300 bg-white text-slate-700 hover:border-blue-300' : 'border-slate-200 bg-slate-100 text-slate-400'
                    }`}>
                    {hint && <span className="text-[11px] leading-none mb-0.5" aria-hidden>{hint.emoji}</span>}
                    <span>{item}</span>
                    {!free && <Lock className="absolute top-0.5 right-0.5 w-3 h-3 text-amber-600" aria-hidden />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <div className={`flex gap-2 mt-2 ${lesson ? 'hidden' : ''}`}>
          {/* math has its kinds, not a list to take whole */}
          {config.category !== 'math' && (
            <Button size="sm" variant="outline" onClick={() => addItems(usable)} className="h-11 flex-1 text-xs">
              {tier === 'free' ? `Adaugă toate gratuite (${usable.length})` : `Adaugă toate (${usable.length})`}
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={removeAllItems} className="h-11 flex-1 text-xs" disabled={config.selectedItems.length === 0}>
            Golește
          </Button>
        </div>
        </div>
        {config.category === 'games' && config.selectedItems.some((i) => i.startsWith('read:copy:') && readingSetLevel(i) !== 'CP') && (
          <div className="mt-3">
            <SectionLabel>Modelul de copiat</SectionLabel>
            <div className="grid grid-cols-2 gap-2">
              <Choice active={config.script !== 'cursive'} onClick={() => setScript('print')}><div className="text-sm font-bold">Ab · de tipar</div><div className="text-[11px] text-slate-500">copilul transcrie de mână</div></Choice>
              <Choice active={config.script === 'cursive'} onClick={() => setScript('cursive')}><div className="text-sm font-bold italic">Ab · de mână</div><div className="text-[11px] text-slate-500">copilul copiază</div></Choice>
            </div>
          </div>
        )}
      </div>

      {/* „Lecția literei” / „Test scurt”: the parts, the sentence and the words are what the teacher came to set */}
      {lesson && <LessonPanel pages={pages} onShowPaywall={onShowPaywall} />}

      {/* Digits: on their ruling or on the squares of the math notebook (digit-squares.ts) */}
      {config.category === 'numbers' && <DigitSquaresChoice />}

      {/* The child's name: in the header of every sheet; traced too, where rows are traced */}
      <div data-child-name-box>
        <label htmlFor="child-name" className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
          <UserRound className="w-3.5 h-3.5" aria-hidden /> Numele copilului
        </label>
        <div className="flex gap-2">
          <input
            id="child-name"
            type="text"
            value={config.childName}
            onChange={(e) => setChildName(e.target.value)}
            placeholder="ex. Ștefan"
            autoComplete="off"
            className="flex-1 min-w-0 h-11 px-3 border border-slate-300 rounded-lg text-base bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {wordsFit && (
            <Button size="sm" variant="outline" className="h-11 text-xs whitespace-nowrap" disabled={!cleanName || nameAdded} onClick={() => addWord(config.childName, true)}>
              {nameAdded ? 'Adăugat' : 'Trasează-l'}
            </Button>
          )}
        </div>
        <p className="text-xs text-slate-600 mt-1">
          {wordsFit ? 'Apare în antetul fișei, la „Nume”. Cu „Trasează-l” devine și rând de scris.' : 'Apare în antetul fișei, la „Nume”.'}
        </p>
        <ForeignLettersNote text={config.childName} className="mt-1.5" />
      </div>

      {lettersCat && !config.lesson?.test && (
        // the pictures beside the letters (avion, balon…): a common wish, so it is here, not under „Mai multe opțiuni”.
        // No sheet starts with them; „Test scurt” has its own pictures, which are the exercise
        <label className="flex items-center gap-3 cursor-pointer hover:bg-slate-50 p-2 -mx-2 rounded-lg transition-colors min-h-[44px]">
          <input type="checkbox" checked={config.showLetterIcons} onChange={toggleEmoji} className="w-5 h-5 rounded border-slate-300 cursor-pointer accent-blue-600" />
          <span className="text-sm text-slate-700">Imagini lângă litere (avion, balon…)</span>
        </label>
      )}
      </section>

      {/* Everything else, in one section that waits closed; its groups stay in the page while closed */}
      <div className={`rounded-xl border ${moreOpen ? 'border-slate-300 bg-slate-50/60' : 'border-dashed border-slate-300'}`} data-more={moreOpen ? 'open' : 'closed'}>
        <button type="button" aria-expanded={moreOpen} aria-controls={moreId} onClick={() => toggleGroup('more', !moreOpen)} data-more-toggle
          className="flex w-full min-h-14 items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:px-4">
          <span className="min-w-0">
            <span className="block text-base font-bold text-blue-700">Mai multe opțiuni</span>
            <span className="block text-xs text-slate-600" data-more-hint>{moreHint}</span>
          </span>
          <span className="flex shrink-0 items-center gap-2">
            {changes.length > 0 && <span data-more-changed className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">{changedLabel(changes.length)}</span>}
            <ChevronDown className={`h-5 w-5 text-blue-700 transition-transform ${moreOpen ? 'rotate-180' : ''}`} aria-hidden />
          </span>
        </button>
        <div id={moreId} className={moreOpen ? 'space-y-2 px-2 pb-2 sm:px-3 sm:pb-3' : 'hidden'} data-more-body>

      {/* Rânduri și pagină: how many rows each item gets (a lesson counts its rows by part), „Aranjarea paginii” (compose.ts) */}
      <SettingsGroup id="randuri" title={traced && !lesson ? 'Rânduri și pagină' : 'Aranjarea paginii'}
        hint={traced && !lesson ? 'câte rânduri are fiecare, instrucțiunea, cât din pagină ocupă' : 'instrucțiunea, coloanele, cât din pagină ocupă exercițiul'}
        open={isOpen('randuri')} onToggle={toggleGroup} changed={changedIn('randuri')} absent={!(rowsShown && !lesson) && !layoutShown}>
        {traced && !lesson && <ItemRows pages={pages} />}
        <PageLayoutPanel onShowPaywall={onShowPaywall} />
      </SettingsGroup>

      {/* Cuvinte de trasat. Games draw their own page, a lesson has its own words: no extra words to trace there. */}
      <SettingsGroup id="cuvinte" title="Cuvinte de trasat" hint="cuvintele tale sau din liste, pe rânduri de trasat" open={isOpen('cuvinte')} onToggle={toggleGroup} changed={changedIn('cuvinte')} absent={!wordsFit}>
        <div>
          <label htmlFor="custom-word" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">Cuvinte de trasat</label>
          <div className="flex gap-2">
            <input
              ref={wordRef}
              id="custom-word"
              type="text"
              value={wordInput}
              onChange={(e) => setWordInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  addWord(wordInput);
                  setWordInput('');
                }
              }}
              placeholder={wordExample}
              autoComplete="off"
              className="flex-1 min-w-0 px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <Button size="sm" onClick={() => { addWord(wordInput); setWordInput(''); }} className="h-10 w-10 p-0" aria-label="Adaugă cuvântul">
              <Plus className="w-4 h-4" />
            </Button>
          </div>
          {tier === 'free' && (
            <p className="text-[11px] text-slate-500 mt-1">Gratuit: cuvinte din literele A–E (și Ă, Â), ca BEC sau AC. Numele copilului se trasează întreg.</p>
          )}
          {config.customWords.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {config.customWords.map((word) => (
                <button key={word} type="button" onClick={() => removeCustomWord(word)} className="inline-flex items-center gap-1 rounded-full bg-white border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-red-400 hover:bg-red-50" aria-label={`Scoate ${word}`}>
                  {word} <X className="w-3 h-3" aria-hidden />
                </button>
              ))}
            </div>
          )}
          {config.customWords.length >= MAX_WORDS && (
            <p className="mt-1.5 text-[11px] font-semibold text-amber-700" data-word-max>Fișa are {MAX_WORDS} de cuvinte, cât încap. Scoate câteva ca să adaugi altele.</p>
          )}
          <WordOptions />
          <WordLists onShowPaywall={onShowPaywall} />
        </div>
      </SettingsGroup>

      {/* Răspunsuri și evaluare: the answers page, the sheet as a short test, the sign of the multiplication */}
      <SettingsGroup id="raspunsuri" title="Răspunsuri și evaluare" hint="pagina cu răspunsuri, fișa ca evaluare, semnul înmulțirii" open={isOpen('raspunsuri')} onToggle={toggleGroup} changed={changedIn('raspunsuri')} absent={!sheets}>
        {sheets && (
          <>
            <AnswerOptions />
            <MulSignChoice />
          </>
        )}
      </SettingsGroup>

      {/* Nivel: how much help the child gets, and the class */}
      <SettingsGroup id="nivel" title="Nivel și clasă" hint={parent ? 'cât ajutor primește copilul, clasa lui' : 'cât ajutor primește copilul, competența din programă'} open={isOpen('nivel')} onToggle={toggleGroup} changed={changedIn('nivel')}>
        {/* (the level is not used by the games) */}
        <div className={traced ? undefined : 'hidden'}>
          <SectionLabel>Cât ajutor primește</SectionLabel>
          <div className="grid grid-cols-3 gap-2">
            {([
              ['beginner', '🌱', 'Început', 'cu mult ajutor'],
              ['intermediate', '🌿', 'Mijlociu', 'ajutor parțial'],
              ['advanced', '🌳', 'Avansat', 'mai mult singur'],
            ] as const).map(([d, icon, label, sub]) => (
              <Choice key={d} active={config.difficulty === d} onClick={() => setDifficulty(d)}>
                <div className="text-lg" aria-hidden>{icon}</div>
                <div className="text-xs font-semibold">{label}</div>
                <div className="text-[10px] text-slate-500">{sub}</div>
              </Choice>
            ))}
          </div>
        </div>
        <div>
          {/* a parent chooses the child's class; the school words (the competence, the programme) are for teachers */}
          <SectionLabel>{parent ? 'Clasa copilului' : 'Competența din programă'}</SectionLabel>
          {!parent && <p className="-mt-1 mb-2 text-xs text-slate-600" data-competence-hint>Pe scurt: alegi clasa, iar jos, pe fiecare pagină, scrie ce exersează copilul, după programa școlară.</p>}
          <label htmlFor="curriculum-level" className="sr-only">{parent ? 'Clasa pentru care este fișa' : 'Clasa pentru care se tipărește competența'}</label>
          <select id="curriculum-level" value={config.curriculumLevel ?? ''}
            onChange={(e) => setCurriculumLevel((e.target.value || null) as typeof config.curriculumLevel | null)}
            className="w-full min-h-11 px-3 border border-slate-300 rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">{parent ? 'Nu o tipări pe fișă' : 'Nu o tipări'}</option>
            {SCHOOL_LEVELS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
          </select>
          {parent ? (
            <p className="mt-1.5 text-xs text-slate-500">Alegi clasa, iar jos, pe fiecare pagină, se tipărește ce se exersează la școală cu fișa aceasta.</p>
          ) : (
            <>
              {config.curriculumLevel && (
                <p className="mt-1.5 text-xs text-slate-600" data-competence-label>
                  {sheetCompetenceLabel(config, config.curriculumLevel) ?? 'Fișa aceasta nu se potrivește cu o competență din programa clasei alese, așa că nu tipărim niciun cod.'}
                </p>
              )}
              {!config.curriculumLevel && <p className="mt-1.5 text-xs text-slate-500">Alegi clasa, iar codul competenței se tipărește jos, pe fiecare pagină: util pentru portofoliu și planificare.</p>}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a plain link, as before the Next 16 lint upgrade flagged it */}
              <a href="/programa" className="mt-1 inline-block text-xs font-bold text-blue-700 underline">Toate competențele clasei, cu fișele lor</a>
              <a href="/planificare" className="mt-1 block text-xs font-bold text-blue-700 underline">Planificarea calendaristică 2026–2027</a>
            </>
          )}
        </div>
      </SettingsGroup>

      {/* Aspect: how the page and the letters look */}
      <SettingsGroup id="aspect" title="Aspect" hint="literele de trasat, mărimea, fundalul, imaginile, culoarea liniilor" open={isOpen('aspect')} onToggle={toggleGroup} changed={changedIn('aspect')}>
        {/* how the letters to trace look (shown, not named) */}
        <div className={traced ? undefined : 'hidden'}>
          <SectionLabel>Cum arată literele de trasat</SectionLabel>
          <TraceStylePicker />
        </div>
        <div>
          <SectionLabel>Mărimea literelor</SectionLabel>
          <div className="grid grid-cols-3 gap-2">
            {([['small', 'Mici', 14], ['medium', 'Medii', 18], ['large', 'Mari', 22]] as const).map(([v, l, px]) => (
              <Choice key={v} active={config.letterSize === v} onClick={() => setLetterSize(v)}>
                <div className="font-bold" style={{ fontSize: px }}>A</div>
                <div className="text-[11px]">{l}</div>
              </Choice>
            ))}
          </div>
          {onSquares && <p className="mt-1 text-xs text-slate-600" data-squares-size-note>Pe pătrățele, cifrele au mărimea pătrățelelor (o pătrățică sau două, la „Unde scrie copilul cifrele”).</p>}
        </div>
        <Slider label="Cât de închisă e litera de trasat" value={config.tracingVisibility} min={1} max={10} onChange={setVisibility} left="foarte deschisă" right="foarte închisă" />
        <div>
          <SectionLabel>Fundalul paginii</SectionLabel>
          <div className="grid grid-cols-3 gap-2">
            {([['guides', 'Liniatură', 'doar rândurile'], ['dictando', 'Dictando', 'ca în caiet'], ['patratele', 'Pătrățele', 'caiet de mate'], ['lines', 'Linii', 'linii subțiri'], ['grid', 'Grilă', 'pătrățele fine'], ['blank', 'Alb', 'fără nimic']] as const).map(([v, l, sub]) => (
              <Choice key={v} active={config.backgroundPattern === v} onClick={() => setBackgroundPattern(v)}>
                <span className="block text-xs font-semibold">{l}</span>
                <span className="block text-[11px] text-slate-500">{sub}</span>
              </Choice>
            ))}
          </div>
        </div>
        {/* „Imaginile”: colour or the outline to colour in (picture-style.ts); only on a sheet with pictures, or to switch back */}
        {(pictures !== false || config.pictureStyle === 'outline') && <PictureStyleChoice />}
        <div>
          <SectionLabel>Culoarea liniilor</SectionLabel>
          <div className="flex gap-3">
            {([['blue', '#29B6E8', 'albastru'], ['gray', '#9CA3AF', 'gri'], ['green', '#10B981', 'verde'], ['orange', '#F97316', 'portocaliu'], ['purple', '#A855F7', 'mov']] as const).map(([c, hex, name]) => (
              <button key={c} type="button" onClick={() => setGuideColor(c)} aria-label={`Linii ${name}`} aria-pressed={config.guideColor === c}
                className={`h-11 w-11 rounded-full border-2 transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${config.guideColor === c ? 'border-slate-900 ring-2 ring-slate-900 ring-offset-2' : 'border-white ring-1 ring-slate-300'}`} style={{ backgroundColor: hex }} />
            ))}
          </div>
        </div>
      </SettingsGroup>

      {/* Avansat: rows per page and the switches */}
      <SettingsGroup id="avansat" title="Avansat" hint="rânduri pe pagină, săgeți, titlul de sus, stângaci" open={isOpen('avansat')} onToggle={toggleGroup} changed={changedIn('avansat')}>
        <Slider label="Rânduri pe pagină" value={config.rowsPerPage} min={3} max={8} onChange={setRowsPerPage} left="3" right="8"
          disabled={onSquares} note={onSquares ? 'Pe pătrățele, pagina se umple ca în caiet: un rând de cifre, apoi două rânduri libere.' : undefined} />
        <div className="space-y-1 pt-3 border-t border-slate-200">
          {([
            ['Săgeți care arată cum se scrie litera', config.showDirectionalArrows, toggleArrows],
            ['Puncte cu cifre: de unde începe litera', config.showStartDots !== false, toggleStartDots],
            ['Liniatura rândurilor', config.showGuideLines, toggleGuideLines],
            ['Umple pagina: repetă rândurile până jos', config.fillPage !== false, toggleFillPage],
            [config.evaluation ? 'Rândul de autoevaluare' : 'Stelele „Bravo!” de jos', config.showRewardSection, toggleReward],
            ['Fără titlu, nume și dată sus (doar rânduri)', config.fullPageMode, toggleFullPage],
            ['Pentru stângaci', config.leftHandedMode, toggleLeftHanded],
          ] as [string, boolean, () => void][]).map(([label, checked, onChange]) => (
            <label key={label} className="flex items-center gap-3 cursor-pointer hover:bg-slate-50 p-2 rounded-lg transition-colors min-h-[44px]">
              <input type="checkbox" checked={checked} onChange={onChange} className="w-4 h-4 rounded border-slate-300 cursor-pointer" />
              <span className="text-sm text-slate-700">{label}</span>
            </label>
          ))}
        </div>
      </SettingsGroup>
        </div>
      </div>
    </div>
  );
}
