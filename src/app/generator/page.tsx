'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ChevronDown, Download, FileText, Loader2, Maximize2, MoreHorizontal, Package, PackagePlus, PenLine, Printer, Save, Shuffle, SlidersHorizontal } from 'lucide-react';
import { Navbar } from '@/components/layout/navbar';
import { Button } from '@/components/ui/button';
import { GeneratorControls } from '@/components/worksheet/generator-controls';
import { WorksheetPreview } from '@/components/worksheet/worksheet-preview';
import { PreviewDialog, PreviewThumb } from '@/components/worksheet/preview-zoom';
import { StageHeading } from '@/components/worksheet/stage-heading';
import { VariantButton, VariantNote, useVariant } from '@/components/worksheet/variant-button';
import { ClassTools } from '@/components/clasa/class-tools';
import { QuickStart } from '@/components/worksheet/quick-start';
import { LockedNotice } from '@/components/worksheet/locked-notice';
import { DownloadError } from '@/components/worksheet/download-error';
import { EmptyReason, SHOW_PICKER_EVENT } from '@/components/worksheet/empty-reason';
import { SharePdfButton } from '@/components/worksheet/share-pdf-button';
import { worksheetPagesPdfFile, worksheetPdfFile } from '@/lib/share-pdf';

// „Editează pe fișă” opens with a click: its code is fetched after the page is ready, not before
const SheetEditor = dynamic(() => import('@/components/editor/sheet-editor').then((m) => m.SheetEditor), { ssr: false });
import { pagini } from '@/components/worksheet/plural';
import { track } from '@/lib/analytics';
import { logDownload } from '@/lib/projects';
import { PaywallModal } from '@/components/worksheet/paywall-modal';
import { GENERATOR_START, hasStoredSheet, useWorksheetStore } from '@/stores/worksheet-store';
import { type WorksheetConfig } from '@/types';
import type { PageOps } from '@/lib/glyphs/types';
import {
  downloadWorksheetPagesDocx,
  downloadWorksheetPagesPdf,
  generateWorksheetDocx,
  generateWorksheetPDF,
  printPagesPdf,
  printWorksheetPDF,
} from '@/lib/pdf/actions';
import { buildWorksheetSheet, hasContent, worksheetSummary } from '@/lib/worksheet/layout';
import { picturesDrawn, withIcons } from '@/lib/hints/icons';
import { useWithIcons } from '@/hooks/use-icons';
import dynamic from 'next/dynamic';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { NO_EDITS, applyEdits, downloadPages, editCount, exerciseEdited, hasEdits, sheetKey } from '@/lib/editor/sheet-edits';
import {
  discardEdits,
  markAnswersChecked,
  restoreEdits,
  setDropAnswers,
  startEditing,
  useSheetEdits,
} from '@/stores/sheet-edits-store';
import { configForSaving, defaultSheetName } from '@/lib/worksheet/saved';
import { useAuth } from '@/hooks/use-auth';
import { useDownload } from '@/hooks/use-download';
import { useWorksheets } from '@/hooks/use-worksheets';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/toast';
import { presetById, presetConfig } from '@/lib/curriculum/presets';
import { lessonTextFor, parseLetterParam, withWeekLetters, type LessonText } from '@/lib/curriculum/week-sheets';
import { SCHOOL_LEVELS, isSchoolLevel } from '@/lib/curriculum/sheet';
import { sanitizeConfig } from '@/stores/sanitize-config';
import { itemConfig, parseItemParam } from '@/lib/catalog/item-link';
import { HomeworkButton, type HomeworkRequest } from '@/components/homework/homework-dialog';
import { nameRowIndex } from '@/lib/homework/pages';
import { evaluationPageSplit, evaluationPrintHint } from '@/lib/worksheet/evaluation';
import { MAX_PACK_ITEMS, hydratePackStore, usePackStore } from '@/stores/pack-store';
import { openPack } from '@/stores/pack-ui';
import { packItemTitle } from '@/lib/pack/title';
import { fise } from '@/components/worksheet/plural';
import { MIX_TEST_MAX, isMixItem, parseMixParam } from '@/lib/worksheet/mix-sets';
import { parseTestTextParam } from '@/lib/worksheet/test-text';
import { takeRepro } from '@/lib/din-poza/handoff';
import { PageDecorChoice } from '@/components/worksheet/page-decor-choice';

/**
 * The sheet a first visit starts with, instead of an empty page: four free letters, at the first
 * level, one row each — the four rows of the page, so no letter comes back to fill it and the page
 * looks even. Free content only, so it downloads without an account.
 */
const EXAMPLE_CONFIG: WorksheetConfig = { ...GENERATOR_START, selectedItems: ['A', 'B', 'C', 'D'] };
/** The preview before the first sheet with its pictures is there. */
const NO_PAGES: PageOps[] = [];
/** Offered once per page load, also where the browser keeps nothing (private windows). */
let exampleOffered = false;

/** The style a script of the layout adds before the page's own scripts run, for a sheet opened from the library (layout.tsx). */
const OPENED_STYLE_ID = 'fisa-deschisa';

/**
 * The generator in three steps, on one page: „1. Ce exersezi” (the six kinds of sheet), „2. Alege” (the few
 * choices almost every sheet needs) and „3. Descarcă” (what is done with the finished sheet), with the sheet itself
 * always beside the choices (large screens) or one tap away (phones: its small copy over the bar with „Descarcă PDF”).
 * Everything else waits in „Mai multe opțiuni” (components/worksheet/generator-controls.tsx). A sheet opened from
 * the library is shown first, with what it is in one line; its settings open with „Schimbă setările”.
 */
export default function GeneratorPage() {
  const [showPaywall, setShowPaywall] = useState(false);
  const { busy, error, run: runDownload } = useDownload<'download' | 'print' | 'word'>();
  const config = useWorksheetStore((s) => s.config);
  const tier = useWorksheetStore((s) => s.tier);
  const { user, profile, loading: authLoading, profileError } = useAuth();
  const { saveWorksheet } = useWorksheets(user?.id);
  const router = useRouter();
  const toast = useToast();
  const [mac, setMac] = useState(false);
  // set once React has taken over the page: the browser tests wait for it before pressing keys
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  useEffect(() => setMac(/Mac|iPhone|iPad/.test(navigator.platform)), []);

  // Saving needs an account and a paid plan; the child's name is never stored
  // (neither in the sheet nor in its title: both go through configForSaving).
  const save = async () => {
    if (!user) {
      // Say why the sign-in page opens. The sheet stays in this browser, so it is still here afterwards.
      toast('Intră în cont ca să salvezi fișa. O găsești aici când te întorci.');
      return router.push('/auth/login?next=/generator&reason=save');
    }
    if (tier === 'free') return setShowPaywall(true);
    const name = defaultSheetName(config).slice(0, 80);
    const res = await saveWorksheet(name, configForSaving(config));
    if (res?.error) toast('Nu am putut salva fișa. Încearcă din nou.', { error: true });
    else toast(`Salvată în cont: ${name}`);
  };

  // The sheet, built once with its pictures (fetched first when they are not here yet: hints/icons.ts) for the
  // preview, the editor, the page count and whether it has pictures („Imaginile” is shown only then). While the
  // pictures of new settings arrive, the preview keeps the previous sheet and the count comes from the draft build.
  const built = useWithIcons(() => {
    const before = picturesDrawn();
    return { ...buildWorksheetSheet(config, tier), pictures: picturesDrawn() > before };
  }, [config, tier]);
  const shown = built.loading ? null : built.value ?? null;
  const empty = useMemo(() => !hasContent(config, tier), [config, tier]);
  // the count needs no picture: from this build even while its pictures come (built anew only during hydration)
  const draft = built.draft;
  const { pages, pictures } = useMemo(
    () => (draft ? { pages: draft.pages.length, pictures: draft.pictures } : worksheetSummary(config, tier)),
    [draft, config, tier],
  );

  // a shared PDF is always the sheet as it is now (with the edits on it, when there are some)
  const baseShareKey = useMemo(() => `${tier}:${JSON.stringify(config)}`, [config, tier]);

  // an evaluation: which pages are the pupils' and which the teacher's (the class set is printed from the first ones)
  const printHint = useMemo(() => {
    const split = empty ? null : evaluationPageSplit(config, tier);
    return split ? evaluationPrintHint(split) : null;
  }, [config, tier, empty]);
  const hint = printHint && <p data-print-hint className="text-center text-xs font-semibold text-slate-700">{printHint}</p>;

  // „Editează pe fișă” (components/editor, lib/editor/sheet-edits.ts): the teacher's changes to the text,
  // laid over the pages of this very sheet (same settings, same plan: the key). They are in memory (and
  // in this browser's session), never sent anywhere and never in the account. The preview, the PDF, the
  // Word file and the print all draw the edited pages; other settings or „Altă variantă” drop them.
  const currentKey = useMemo(() => sheetKey(config, tier), [config, tier]);
  const editKey = useSheetEdits((s) => s.key);
  const editHistory = useSheetEdits((s) => s.history);
  const dropAnswers = useSheetEdits((s) => s.dropAnswers);
  const editBase = useSheetEdits((s) => s.base);
  const edits = editKey === currentKey ? editHistory.present : NO_EDITS;
  const edited = !empty && hasEdits(edits);
  const [editorOpen, setEditorOpen] = useState(false);
  // the pages the PDF has, for the same plan: the editor can only change what may be downloaded anyway
  const sheet = (edited || editorOpen) && !empty ? shown : null;
  const editedPages = useMemo(() => (sheet && edited ? applyEdits(sheet.pages, edits) : undefined), [sheet, edited, edits]);
  const outPages = useMemo(() => (sheet && edited ? downloadPages(sheet.pages, sheet.answerKey, edits, dropAnswers) : null), [sheet, edited, edits, dropAnswers]);
  const answersWarning = !!sheet && edited && sheet.answerKey.some(Boolean) && exerciseEdited(edits, sheet.answerKey);
  const downloadCount = outPages?.length ?? pages;
  const [answersAsk, setAnswersAsk] = useState<'download' | 'print' | 'word' | null>(null);
  const [discardAsk, setDiscardAsk] = useState(false);
  const [staleAsk, setStaleAsk] = useState(false);

  // „Descarcă Word” follows the PDF's rules exactly: the same pages for the same plan (tier), made in
  // the browser, and the same line in the download history (the settings without the child's name).
  // An edited sheet: the edited pages, under the same rules (the history gets the settings only, never
  // the edited text, which can hold a child's name). An exercise page edited while the sheet has an
  // answers page: the teacher is asked first (`checked` once answered).
  const run = useCallback(
    async (what: 'download' | 'print' | 'word', checked = false) => {
      if (empty) return;
      const st = useSheetEdits.getState();
      const current = st.key === currentKey ? st.history.present : NO_EDITS;
      const built = hasEdits(current) ? await withIcons(() => buildWorksheetSheet(config, tier)) : null;
      if (built && !checked && !st.dropAnswers && !st.answersChecked && built.answerKey.some(Boolean) && exerciseEdited(current, built.answerKey)) {
        setAnswersAsk(what);
        return;
      }
      const out = built ? downloadPages(built.pages, built.answerKey, current, st.dropAnswers) : null;
      const count = out?.length ?? pages;
      void runDownload(what, async () => {
        track(what === 'download' ? 'pdf_download' : what === 'word' ? 'word_download' : 'pdf_print', { category: config.category, pages: count, tier, ...(out ? { count: editCount(current) } : {}) });
        if (what === 'print') return out ? printPagesPdf(out) : printWorksheetPDF(config, tier);
        if (what === 'word') await (out ? downloadWorksheetPagesDocx(out, config) : generateWorksheetDocx(config, tier));
        else await (out ? downloadWorksheetPagesPdf(out, config) : generateWorksheetPDF(config, tier));
        void logDownload('sheet', defaultSheetName(config), configForSaving(config), count);
        const which = out ? 'Fișa modificată' : 'Fișa';
        if (what === 'word') return `${which} e descărcată în Word: textul se poate schimba, desenele rămân ca imagini.`;
        return count > 1 ? `${which} e descărcată, ${pagini(count)}.` : `${which} e descărcată. Spor la scris!`;
      });
    },
    [empty, runDownload, config, tier, pages, currentKey],
  );

  const openEditor = (at?: number) => {
    if (empty) return;
    startEditing(currentKey, config, tier);
    if (at !== undefined) setPageIndex(at);
    setEditorOpen(true);
    track('sheet_editor_open', { category: config.category, pages });
  };

  // edits kept in this browser's session come back after a reload (they apply only to the same sheet)
  useEffect(restoreEdits, []);

  // Opened from „Fișe pe programă” (/generator?fisa=…&clasa=…) or from „Caută fișe”
  // (/generator?item=<category>:<item>&clasa=…, catalog/item-link.ts): start from that sheet, for
  // that class. Applied after the saved sheet is restored, so the restore does not overwrite it; the
  // address is then cleaned so a reload keeps the teacher's own changes.
  //
  // The teacher came for that sheet: it is shown first, with „3. Descarcă”, and the steps that choose a sheet wait
  // behind „Schimbă setările” (`came`). 'pending' from the first paint (the address asks for a sheet) until the sheet
  // is in place ('yes') or the address turns out to ask for nothing the generator can draw (null).
  const [came, setCame] = useState<'pending' | 'yes' | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  useLayoutEffect(() => {
    if (/[?&](item|fisa)=/.test(window.location.search)) setCame('pending');
  }, []);
  // once React decides what is shown, the style that hid the settings before the scripts loaded has done its work
  useEffect(() => {
    if (came !== 'pending') document.getElementById(OPENED_STYLE_ID)?.remove();
  }, [came]);
  // „Arată-mi unde” (next to a greyed download button) needs the settings in view
  useEffect(() => {
    const show = () => setSettingsOpen(true);
    window.addEventListener(SHOW_PICKER_EVENT, show);
    return () => window.removeEventListener(SHOW_PICKER_EVENT, show);
  }, []);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const preset = presetById(params.get('fisa') ?? '');
    const item = preset ? null : parseItemParam(params.get('item'));
    const level = params.get('clasa');
    if ((!preset && !item) || !isSchoolLevel(level)) {
      // (kept if the sheet is already in place: the address is cleaned once it is)
      setCame((c) => (c === 'pending' ? null : c));
      return;
    }
    // „Litera săptămânii”: &litera=M (or M,U for „Găsește litera”) opens the preset on the week's letters
    const letters = preset ? parseLetterParam(params.get('litera')) : null;
    const start = (text?: LessonText) => {
      const opened0 = preset ? presetConfig(preset, level) : itemConfig(item!, level);
      // „Fișă recapitulativă” (/din-poza): its topics in &mix=…, with its answers page (mix-sets.ts)
      // „Test asemănător”: &format=test (&poveste=0 without a story, &text=… the story written for the photo; test-text.ts)
      const testText = params.get('format') === 'test' ? parseTestTextParam(params.get('text')) : null;
      // „Test reprodus” (/din-poza): &repro=1, the test left in this browser by the page (handoff.ts), checked again
      const reproTest = params.get('format') === 'test' && params.get('repro') === '1' ? takeRepro(level) : null;
      const test = params.get('format') === 'test' ? { mixFormat: 'test' as const, ...(params.get('poveste') === '0' ? { mixStory: false as const } : {}), ...(testText ? { testText } : {}), ...(reproTest ? { reproTest } : {}) } : {};
      // &v=…: the seed of the photo (another test from our topics for every photo)
      const v = Number(params.get('v'));
      const seed = Number.isInteger(v) && v > 1 && v < 999_999 ? { variantSeed: v } : {};
      const plain = item && item.category === 'games' && isMixItem(item.item) ? { ...opened0, mathAnswers: true, mixTopics: parseMixParam(params.get('mix'), level, params.get('format') === 'test' ? MIX_TEST_MAX : undefined), ...test, ...seed } : opened0;
      // „Descarcă” on a card of a sheet with answers (catalog/search.ts downloadHref): with its answers page
      const base = params.get('raspunsuri') === '1' ? { ...plain, mathAnswers: true } : plain;
      const opened = sanitizeConfig((preset && letters && withWeekLetters(base, preset.id, letters, text)) || base);
      // an item the generator cannot draw is dropped by sanitizeConfig: the address is ignored
      if (!opened.selectedItems.length) {
        setCame(null);
        return;
      }
      const apply = () => {
        // the child's name and the border („Chenar decorativ”) the teacher chose stay with the sheet opened
        const { childName, pageDecor } = useWorksheetStore.getState().config;
        useWorksheetStore.setState({ nameSlot: null, config: sanitizeConfig({ ...opened, childName, ...(pageDecor ? { pageDecor } : {}) }) });
        setCame('yes');
        if (params.get('descarca') === '1') setAutoDownload(true);
        window.history.replaceState(null, '', '/generator');
        if (preset) track('curriculum_preset', { preset: preset.id, level: level.toLowerCase() });
        else track('catalog_item', { category: opened.category, level: level.toLowerCase() });
      };
      if (useWorksheetStore.persist.hasHydrated()) apply();
      else return useWorksheetStore.persist.onFinishHydration(apply);
    };
    // a lesson on another letter than the preset's: its words and sentence come from the ready lists first
    if (!preset || !letters || preset.id !== 'lectia-literei') return start();
    let live = true;
    let stop: (() => void) | undefined;
    void lessonTextFor(letters[0])
      .catch(() => undefined)
      .then((text) => {
        if (live) stop = start(text);
      });
    return () => {
      live = false;
      stop?.();
    };
  }, []);

  // „Descarcă” on the cards of „Fișe gata făcute” (/cauta): &descarca=1 downloads the sheet the address opened,
  // once it is in place and the plan is known, exactly as the button would (a locked sheet shows why instead).
  const [autoDownload, setAutoDownload] = useState(false);
  const planKnown = !authLoading && (!user || !!profile || profileError);
  useEffect(() => {
    if (!autoDownload || !planKnown) return;
    setAutoDownload(false);
    run('download');
  }, [autoDownload, planKnown, run]);

  // Other settings, another variant, another plan: the pages are made again and the edits (numbered
  // texts of the old pages) no longer fit. Asked in the page: go back to the edited sheet, or let the
  // edits go. Only once the saved sheet and the plan are known (a reload passes through the free plan
  // while the account loads); edits restored from the session without their sheet simply stay unused.
  const [sheetRestored, setSheetRestored] = useState(false);
  useEffect(() => {
    if (useWorksheetStore.persist.hasHydrated()) setSheetRestored(true);
    else return useWorksheetStore.persist.onFinishHydration(() => setSheetRestored(true));
  }, []);
  useEffect(() => {
    if (!planKnown || !sheetRestored || !editKey || editKey === currentKey) return;
    const st = useSheetEdits.getState();
    if (!st.base) return;
    if (!hasEdits(st.history.present)) discardEdits();
    else setStaleAsk(true);
  }, [planKnown, sheetRestored, editKey, currentKey]);

  // A first visit starts with a filled example sheet. Only when nothing is kept in this browser
  // (a sheet made earlier, even one emptied on purpose, is never replaced), nothing was handed over
  // by another page and the address does not ask for a sheet (?fisa=, ?item=: the effect above).
  const [example, setExample] = useState<WorksheetConfig | null>(null);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has('fisa') || params.has('item')) return;
    const apply = () => {
      if (exampleOffered || hasStoredSheet()) return;
      exampleOffered = true;
      if (hasContent(useWorksheetStore.getState().config, 'full')) return;
      useWorksheetStore.setState({ nameSlot: null, config: EXAMPLE_CONFIG });
      // the store keeps its own (checked) copy: that is the one to compare with
      setExample(useWorksheetStore.getState().config);
    };
    if (useWorksheetStore.persist.hasHydrated()) apply();
    else return useWorksheetStore.persist.onFinishHydration(apply);
  }, []);
  // still the untouched example: the ready-made starts stay in view above it
  const isExample = example !== null && config === example;
  // empty: the ready-made starts in view; the example: one quiet line that offers the other starts
  const startBox = empty ? <QuickStart /> : isExample ? <QuickStart example /> : null;

  // Ctrl/⌘+S downloads and Ctrl/⌘+P prints the sheet (not the web page around it).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
      const k = e.key.toLowerCase();
      if (k === 's' || k === 'p') {
        e.preventDefault();
        run(k === 's' ? 'download' : 'print');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [run]);

  // Large screens: the preview column stays in view while the settings scroll, so it has to fit
  // the window — otherwise „Descarcă PDF” sits below the fold of a 1366×768 laptop. The sheet
  // takes the height that is left after everything else in the column (min. 300 px).
  const columnRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const col = columnRef.current;
    if (!col || typeof ResizeObserver === 'undefined') return;
    const wide = window.matchMedia('(min-width: 1024px)');
    const fit = () => {
      const sheet = col.querySelector<HTMLElement>('[data-sheet]');
      if (!wide.matches || !sheet || !sheet.offsetHeight) return col.style.removeProperty('--sheet-fit');
      const top = parseFloat(getComputedStyle(col).top) || 80;
      const others = col.offsetHeight - sheet.offsetHeight;
      col.style.setProperty('--sheet-fit', `${Math.max(300, Math.round(window.innerHeight - top - others - 8))}px`);
    };
    const observer = new ResizeObserver(fit);
    observer.observe(col);
    window.addEventListener('resize', fit);
    wide.addEventListener('change', fit);
    fit();
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', fit);
      wide.removeEventListener('change', fit);
    };
  }, []);

  // Large screens (lg): the sheet is drawn larger (it fills the height of its column; the boxes above
  // it are one compact line there) and there is no small copy.
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  // One page index for the preview, its small copy and the full-screen view.
  const [pageIndex, setPageIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  // Phones and tablets: the preview is above the settings. While the settings scroll, a small copy
  // of the sheet stays in a corner (PreviewThumb) and shows every change; a tap opens the sheet on the
  // whole screen. Hidden while the big preview is in view and while something is being typed (the
  // keyboard is up and the copy would sit on the field).
  const deskRef = useRef<HTMLDivElement>(null);
  const [previewInView, setPreviewInView] = useState(true);
  const [changed, setChanged] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [typing, setTyping] = useState(false);
  const inViewRef = useRef(true);
  useEffect(() => {
    const desk = deskRef.current;
    if (!desk || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        // seen: half of the sheet on screen, or enough of it to fill a good part of the screen
        // (the first screen of a phone shows the top of the sheet: no copy over it)
        const room = entry.rootBounds?.height ?? window.innerHeight;
        const seen = entry.isIntersecting && (entry.intersectionRatio >= 0.5 || entry.intersectionRect.height >= room * 0.35);
        inViewRef.current = seen;
        setPreviewInView(seen);
        if (seen) setChanged(false);
      },
      // not counting what is under the menu (top) and under the action bar (bottom)
      { rootMargin: '-72px 0px -96px 0px', threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
    );
    observer.observe(desk);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const textField = (el: Element | null) =>
      el instanceof HTMLTextAreaElement ||
      el instanceof HTMLSelectElement ||
      (el instanceof HTMLInputElement && !['button', 'checkbox', 'radio', 'range', 'submit', 'reset', 'color', 'file', 'image'].includes(el.type)) ||
      (el instanceof HTMLElement && el.isContentEditable);
    const check = () => setTyping(textField(document.activeElement));
    // focusout: the next field is focused right after, so look once it is
    const later = () => window.setTimeout(check, 0);
    document.addEventListener('focusin', check);
    document.addEventListener('focusout', later);
    return () => {
      document.removeEventListener('focusin', check);
      document.removeEventListener('focusout', later);
    };
  }, []);
  const firstConfig = useRef(true);
  useEffect(() => {
    if (firstConfig.current) {
      firstConfig.current = false;
      return;
    }
    setUpdating(true);
    if (!inViewRef.current) setChanged(true);
  }, [config]);

  // The small copy is the big preview's canvas scaled down (drawImage): the sheet is drawn once.
  // At most one copy every 150 ms while a slider or a fast series of taps redraws the sheet.
  const thumbRef = useRef<HTMLCanvasElement>(null);
  const sourceRef = useRef<HTMLCanvasElement | null>(null);
  const copyTimer = useRef<number>(undefined);
  const settleTimer = useRef<number>(undefined);
  const lastCopy = useRef(0);
  const copyToThumb = useCallback(() => {
    const src = sourceRef.current;
    const dst = thumbRef.current;
    if (!src || !dst || !src.width || !src.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const w = dst.clientWidth || 50;
    const width = Math.round(w * dpr);
    const height = Math.round((width * src.height) / src.width);
    if (dst.width !== width) dst.width = width;
    if (dst.height !== height) dst.height = height;
    const ctx = dst.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(src, 0, 0, width, height);
    lastCopy.current = performance.now();
    // the "updating" look lasts long enough to be noticed
    window.clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(() => setUpdating(false), 350);
  }, []);
  const onSheetDrawn = useCallback(
    (canvas: HTMLCanvasElement) => {
      sourceRef.current = canvas;
      if (copyTimer.current !== undefined) return;
      const wait = Math.max(0, 150 - (performance.now() - lastCopy.current));
      copyTimer.current = window.setTimeout(() => {
        copyTimer.current = undefined;
        copyToThumb();
      }, wait);
    },
    [copyToThumb],
  );
  useEffect(
    () => () => {
      window.clearTimeout(copyTimer.current);
      window.clearTimeout(settleTimer.current);
    },
    [],
  );
  const openZoom = () => {
    setZoomOpen(true);
    setChanged(false);
  };
  const thumbShown = !wide && !empty && !previewInView && !typing;

  // „Trimite ca temă”: the sheet on screen, without the child's name (configForSaving takes it out of
  // the header, the rows and the title; only the position of a traced name row goes along).
  const homeworkRequest = (): HomeworkRequest => {
    const current = useWorksheetStore.getState().config;
    const nameAt = nameRowIndex(current);
    // an evaluation goes to the parents without its answers page, unless the teacher asks for it in the dialog
    const sheet = current.evaluation ? { ...configForSaving(current), evaluationAnswers: false } : configForSaving(current);
    return { kind: 'sheet', config: sheet, ...(nameAt !== undefined ? { nameAt } : {}) };
  };
  const homework = (className: string) => (
    <HomeworkButton
      build={homeworkRequest}
      level={config.curriculumLevel}
      category={config.category}
      disabled={empty}
      onShowPaywall={() => setShowPaywall(true)}
      className={className}
    />
  );

  // „Adaugă în pachet”: the sheet as it is now goes into „Pachetul meu” (without the child's name:
  // the pack prints its own name on every sheet). The PDF of several sheets is made from the pack.
  const packCount = usePackStore((s) => s.items.length);
  useEffect(hydratePackStore, []);
  const addToPack = () => {
    if (empty) return;
    const current = useWorksheetStore.getState().config;
    const title = packItemTitle(current);
    const res = usePackStore.getState().add({ title, pages, config: configForSaving(sanitizeConfig(current)) });
    if (res === 'duplicate') return toast('Fișa aceasta e deja în pachet.');
    if (res === 'full') return toast(`Pachetul are deja ${fise(MAX_PACK_ITEMS)}, cât încape.`, { error: true });
    const count = usePackStore.getState().items.length;
    track('pack_add', { items: count, pages, category: current.category });
    toast(`Adăugată în pachet (${fise(count)}).`);
  };
  const spinner = <Loader2 className="w-5 h-5 animate-spin" aria-hidden />;
  const shareKey = outPages ? `${baseShareKey}:${JSON.stringify(edits)}:${dropAnswers}` : baseShareKey;
  const editCountNow = editCount(edits);
  const firstAnswersPage = sheet ? sheet.answerKey.findIndex(Boolean) : -1;

  // compact: on a large screen the preview column has to fit the window with it
  const editsBanner = edited && (
    <div data-testid="edits-banner" className="space-y-1.5 rounded-2xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <p className="min-w-0 flex-1 font-semibold">
          Fișa are modificările tale ({editCountNow === 1 ? 'o modificare' : `${editCountNow} modificări`}): descărcarea, Word-ul și printarea le includ.
        </p>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => openEditor()} className="h-11 gap-1.5 rounded-xl bg-white px-3">
            <PenLine className="h-4 w-4" aria-hidden /> Editează
          </Button>
          <Button variant="outline" onClick={() => setDiscardAsk(true)} className="h-11 rounded-xl bg-white px-3">
            Renunță la modificări
          </Button>
        </div>
      </div>
      {answersWarning && (
        <div data-testid="answers-warning" className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="flex min-w-0 flex-1 items-center gap-2 font-semibold">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-700" aria-hidden />
            Ai modificat fișa: verifică pagina cu răspunsuri
          </p>
          {firstAnswersPage >= 0 && !dropAnswers && (
            <button type="button" onClick={() => openEditor(firstAnswersPage)} className="min-h-11 px-1 font-bold text-blue-800 underline underline-offset-2 hover:text-blue-950">
              Editează răspunsurile
            </button>
          )}
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-semibold">
            <input type="checkbox" className="h-5 w-5 accent-brand" checked={!dropAnswers} onChange={(e) => setDropAnswers(!e.target.checked)} />
            Descarcă și pagina cu răspunsuri
          </label>
        </div>
      )}
      <p className="text-xs text-amber-900">Pachetul și tema trimisă părinților folosesc fișa fără modificări.</p>
    </div>
  );

  // ——— „3. Descarcă”: one main button („Descarcă PDF”) and the rest small beside it ———
  // The main button: in step 3 on large screens, in the bar at the bottom of the screen on phones.
  const primary = (className: string) => (
    <Button
      onClick={() => run('download')}
      disabled={empty || busy !== null}
      className={`h-12 rounded-xl text-base gap-2 disabled:opacity-50 ${className}`}
      data-btn="primary"
    >
      {busy === 'download' ? spinner : <Download className="w-5 h-5" aria-hidden />}
      {busy === 'download' ? 'Se pregătește…' : `Descarcă PDF${!empty && downloadCount > 1 ? ` (${pagini(downloadCount)})` : ''}`}
    </Button>
  );
  const small = 'h-11 min-w-0 flex-1 rounded-xl border border-line-strong bg-white px-2.5 text-sm font-semibold text-ink hover:bg-paper gap-1.5';
  // the things done less often wait behind „Mai multe”: saving in the account, the pack, the homework link, sharing
  const moreId = useId();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!moreOpen) return;
    const away = (e: PointerEvent) => {
      if (moreRef.current && e.target instanceof Node && !moreRef.current.contains(e.target)) setMoreOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setMoreOpen(false);
      moreRef.current?.querySelector<HTMLElement>('[data-more-actions]')?.focus();
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [moreOpen]);
  const item = 'flex w-full min-h-11 items-center justify-start gap-2.5 rounded-lg border-0 bg-transparent px-3 text-left text-sm font-semibold text-ink hover:bg-paper';
  const variant = useVariant();
  const newMathSet = useWorksheetStore((s) => s.newMathSet);

  const stageActions = (
    <div className="space-y-2 lg:sticky lg:bottom-0 lg:z-10 lg:bg-paper lg:pb-2 lg:pt-1" data-stage-actions>
      <StageHeading n={3} right={!empty && <span className="shrink-0 text-sm font-semibold text-slate-600" data-sheet-pages>{pagini(downloadCount)}</span>}>
        Descarcă
      </StageHeading>
      {/* phones have these in the bar at the bottom, next to their „Descarcă PDF” */}
      <div className="hidden space-y-1.5 lg:block">
        <DownloadError message={error} />
        {hint}
        {empty && <EmptyReason config={config} />}
      </div>
      {/* „Chenar decorativ” (page-decor.ts): chosen right before the download, the same on every pupil's page */}
      {!empty && <PageDecorChoice />}
      <div className="flex flex-col gap-2">
        <div className="order-2 flex gap-2 lg:order-1">
          {primary('hidden flex-1 lg:inline-flex')}
          <div ref={moreRef} className="relative w-full lg:w-auto">
            <Button
              variant="outline"
              aria-expanded={moreOpen}
              aria-controls={moreId}
              onClick={() => setMoreOpen((o) => !o)}
              data-more-actions
              title="Salvează, adaugă în pachet și altele"
              className="h-11 w-full gap-1.5 rounded-xl border border-line-strong bg-white px-3 font-semibold text-ink hover:bg-paper lg:h-12"
            >
              <MoreHorizontal className="h-5 w-5 shrink-0" aria-hidden />
              Mai multe
              <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${moreOpen ? 'rotate-180' : ''}`} aria-hidden />
            </Button>
            {/* stays in the page while closed: the homework window and a PDF being shared belong to their buttons */}
            <div
              id={moreId}
              data-more-actions-list
              className={moreOpen ? 'mt-2 space-y-0.5 rounded-xl border border-line-strong bg-white p-1.5 lg:absolute lg:bottom-full lg:right-0 lg:z-20 lg:mb-2 lg:mt-0 lg:w-72 lg:shadow-xl' : 'hidden'}
            >
              <Button variant="ghost" onClick={() => { setMoreOpen(false); void save(); }} disabled={empty} aria-label="Salvează în cont" title="Salvează fișa în cont" className={item}>
                <Save className="h-5 w-5 shrink-0" aria-hidden />
                Salvează în cont
              </Button>
              <Button variant="ghost" onClick={() => { setMoreOpen(false); addToPack(); }} disabled={empty} data-pack-add className={item}>
                <PackagePlus className="h-5 w-5 shrink-0" aria-hidden />
                Adaugă în pachet
              </Button>
              {packCount > 0 && (
                <Button variant="ghost" onClick={() => { setMoreOpen(false); openPack(); }} aria-label={`Pachetul meu: ${fise(packCount)}`} className={item}>
                  <Package className="h-5 w-5 shrink-0" aria-hidden />
                  Pachetul meu
                  <span aria-hidden data-pack-count className="ml-auto min-w-[22px] h-[22px] px-1.5 rounded-full bg-brand text-white text-xs font-bold leading-[22px] text-center">{packCount}</span>
                </Button>
              )}
              {homework(`${item} !flex !justify-start !border-0 !bg-transparent !font-semibold`)}
              {/* phones and tablets that can share a file: the PDF straight to WhatsApp, e-mail… */}
              {!empty && (
                <div className="lg:hidden">
                  <SharePdfButton makeFile={() => (outPages ? worksheetPagesPdfFile(outPages, config) : worksheetPdfFile(config, tier))} fileKey={shareKey} className="w-full !justify-start !border-0 !px-3" />
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="order-1 grid grid-cols-2 gap-2 sm:flex lg:order-2" data-sheet-actions>
          <Button variant="outline" onClick={() => run('print')} disabled={empty || busy !== null} aria-label="Printează" title="Printează fișa" className={small}>
            {busy === 'print' ? spinner : <Printer className="w-5 h-5 shrink-0 lg:hidden xl:block" aria-hidden />}
            {busy === 'print' ? 'Se pregătește…' : 'Printează'}
          </Button>
          {/* Word, next to the PDF (which stays the main button): the same sheet with text the teacher can change */}
          <Button
            variant="outline"
            onClick={() => run('word')}
            disabled={empty || busy !== null}
            data-action="word"
            aria-label="Descarcă Word (text editabil)"
            title="Descarcă fișa în Word: textul se poate schimba, desenele rămân imagini"
            className={small}
          >
            {busy === 'word' ? spinner : <FileText className="w-5 h-5 shrink-0 lg:hidden xl:block" aria-hidden />}
            {busy === 'word' ? 'Se pregătește…' : 'Word'}
          </Button>
          <Button variant="outline" onClick={() => openEditor()} disabled={empty} data-action="edit" title="Schimbă, șterge sau adaugă text direct pe fișă" className={small}>
            <PenLine className="w-5 h-5 shrink-0 lg:hidden xl:block" aria-hidden />
            Editează pe fișă
          </Button>
          {config.category === 'math' ? (
            // math: other numbers in the same kinds of exercises
            <Button variant="outline" onClick={newMathSet} disabled={empty} title="Aceleași feluri de exerciții, cu alte numere" className={small}>
              <Shuffle className="w-5 h-5 shrink-0 lg:hidden xl:block" aria-hidden />
              Alte exerciții
            </Button>
          ) : (
            <VariantButton className={`${small} [&>svg]:lg:hidden [&>svg]:xl:block`} />
          )}
        </div>
      </div>
      {!empty && <VariantNote />}
      {/* „Pentru clasă”: variants for every pupil in one PDF, the sheet on the whiteboard (components/clasa) */}
      <ClassTools config={config} tier={tier} empty={empty} editedPages={editedPages} onShowPaywall={() => setShowPaywall(true)} />
      <p className="hidden text-center text-xs text-slate-600 lg:block">
        <kbd className="font-sans font-bold">{mac ? '⌘' : 'Ctrl'}+S</kbd> descarcă · <kbd className="font-sans font-bold">{mac ? '⌘' : 'Ctrl'}+P</kbd> printează · fișa se păstrează în acest browser
      </p>
    </div>
  );

  // ——— a sheet opened from the library: what it is, in one line ———
  // one that cannot be printed as it is (its items are in the full plan) needs its settings: shown at once
  useEffect(() => {
    if (came === 'yes' && empty) setSettingsOpen(true);
  }, [came, empty]);
  const openedTitle = defaultSheetName(config).replace(/^Jocuri: /, '');
  const openedMeta = [
    // the class, unless the sheet's own name already says it („Trecerea peste 10: adunări (clasa I)”)
    /\((clasa|grădiniță|CP)/i.test(openedTitle) ? null : SCHOOL_LEVELS.find((l) => l.id === config.curriculumLevel)?.label,
    variant ? `varianta ${variant.variant}` : null,
  ].filter(Boolean);
  const opened = came === 'yes';
  // hidden while the address is being read, and for an opened sheet until „Schimbă setările”
  const settingsHidden = came === 'pending' || (opened && !settingsOpen);

  return (
    <div className="min-h-screen pb-32 lg:pb-0 bg-paper" data-ready={ready || undefined} data-opened={opened || undefined}>
      <PaywallModal isOpen={showPaywall} onClose={() => setShowPaywall(false)} />
      <Navbar />

      <main className="max-w-[1440px] mx-auto px-3 sm:px-6 py-4">
        <h1 className="sr-only">Generator de fișe de lucru</h1>
        <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
          {/* Steps 1 and 2 (and „Mai multe opțiuni”): first on phones, on the left on large screens */}
          <section aria-label="Setări" className="lg:w-[46%] space-y-4">
            {opened && (
              <div className="rounded-2xl border border-line bg-white p-4 sm:p-5" data-opened-sheet>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">Fișa aleasă</p>
                <h2 className="mt-1 text-lg font-bold leading-snug text-ink" data-opened-summary>
                  {openedTitle}
                  {openedMeta.length > 0 && <span className="font-semibold text-slate-600"> · {openedMeta.join(' · ')}</span>}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  {empty ? 'Așa cum e, fișa nu se poate descărca: alege mai jos ce să aibă.' : 'E gata de descărcat. Dacă vrei alte numere, altă clasă sau numele copilului, schimbă setările.'}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <button
                    type="button"
                    aria-expanded={settingsOpen}
                    aria-controls="setari-fisa"
                    onClick={() => setSettingsOpen((o) => !o)}
                    data-change-settings
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line-strong bg-white px-4 text-sm font-semibold text-ink hover:bg-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden />
                    Schimbă setările
                    <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${settingsOpen ? 'rotate-180' : ''}`} aria-hidden />
                  </button>
                  <Link href="/cauta" prefetch={false} className="inline-flex min-h-11 items-center text-sm font-bold text-blue-700 underline underline-offset-2 hover:text-blue-900">
                    Alte fișe gata făcute
                  </Link>
                </div>
              </div>
            )}
            {/* stays in the page while hidden: a lesson's words are chosen by its panel */}
            <div id="setari-fisa" data-settings-body className={settingsHidden ? 'hidden' : undefined}>
              <GeneratorControls onShowPaywall={() => setShowPaywall(true)} pages={empty ? 0 : pages} pictures={empty ? false : pictures} />
            </div>
          </section>

          {/* The sheet and step 3: beside the choices on large screens (it stays in view while they scroll), after them on phones */}
          <section
            ref={columnRef}
            aria-label="Previzualizare"
            className="lg:w-[54%] lg:sticky lg:top-20 lg:self-start space-y-3 scroll-mt-20 lg:[--sheet-fit:calc(100dvh-22rem)]"
          >
            <LockedNotice />
            {startBox}
            {editsBanner}
            {/* phones: no big blank page while the sheet is empty, the choices come first */}
            <div
              ref={deskRef}
              data-testid="preview-desk"
              onClick={(e) => {
                // a click on the page itself opens it large (the button below does the same from the keyboard)
                if (!empty && (e.target as HTMLElement).closest('[data-sheet]')) openZoom();
              }}
              className={`relative rounded-2xl overflow-hidden desk border border-line p-4 sm:p-8 lg:p-3 xl:p-4 justify-center ${empty ? 'hidden lg:flex' : 'flex [&_[data-sheet]]:cursor-zoom-in'}`}
            >
              <WorksheetPreview config={config} tier={tier} width={wide ? 760 : 420} pageIndex={pageIndex} onPageChange={setPageIndex} onDraw={onSheetDrawn} pages={editedPages ?? built.value?.pages ?? NO_PAGES} />
              {!empty && (
                <button
                  type="button"
                  onClick={openZoom}
                  aria-label="Vezi fișa mare"
                  title="Vezi fișa mare"
                  data-testid="preview-enlarge"
                  className="absolute top-2 right-2 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-line-strong bg-white/95 text-ink shadow-sm hover:bg-paper"
                >
                  <Maximize2 className="h-5 w-5" aria-hidden />
                </button>
              )}
            </div>
            {/* stays in view even when the column cannot shrink any further (a long notice, a very low window) */}
            {stageActions}
          </section>
        </div>
      </main>

      {/* Phones: the sheet's small copy and „Descarcă PDF” always within reach */}
      <div
        data-sticky-actions
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-paper/95 backdrop-blur border-t border-line p-3"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        <DownloadError message={error} className="mb-2" />
        {hint && <div className="mb-2">{hint}</div>}
        {empty && <EmptyReason config={config} className="mb-1" />}
        <div className="flex items-center gap-3">
          <PreviewThumb ref={thumbRef} shown={thumbShown} updating={updating} changed={changed} onOpen={openZoom} />
          {primary('flex min-w-0 flex-1 !h-14')}
        </div>
      </div>

      <PreviewDialog open={zoomOpen} onClose={() => setZoomOpen(false)} config={config} tier={tier} pageIndex={pageIndex} onPageChange={setPageIndex} pages={editedPages} />

      {sheet && (
        <SheetEditor
          open={editorOpen}
          onClose={() => setEditorOpen(false)}
          pages={sheet.pages}
          answerKey={sheet.answerKey}
          pageIndex={pageIndex}
          onPageChange={setPageIndex}
          onDownload={(what) => run(what)}
          onDiscard={() => setDiscardAsk(true)}
          busy={busy}
          downloadCount={downloadCount}
        />
      )}

      <ConfirmDialog
        open={answersAsk !== null}
        title="Ai modificat fișa: verifică pagina cu răspunsuri"
        testId="answers-dialog"
        onCancel={() => setAnswersAsk(null)}
        actions={[
          {
            label: 'Editează răspunsurile',
            testId: 'answers-edit',
            onClick: () => {
              setAnswersAsk(null);
              openEditor(Math.max(0, firstAnswersPage));
            },
          },
          {
            label: 'Fără pagina cu răspunsuri',
            testId: 'answers-drop',
            onClick: () => {
              const what = answersAsk;
              setAnswersAsk(null);
              setDropAnswers(true);
              if (what) run(what, true);
            },
          },
          {
            label: 'Descarcă așa',
            primary: true,
            testId: 'answers-keep',
            onClick: () => {
              const what = answersAsk;
              setAnswersAsk(null);
              markAnswersChecked();
              if (what) run(what, true);
            },
          },
        ]}
      >
        <p>Pagina cu răspunsuri a fost făcută pentru fișa generată. Dacă ai schimbat numere sau cuvinte în exerciții, răspunsurile pot să nu se mai potrivească.</p>
        <p>Poți corecta răspunsurile în editor (pagina cu răspunsuri e o pagină ca oricare alta) sau poți descărca fișa fără ea.</p>
      </ConfirmDialog>

      <ConfirmDialog
        open={discardAsk}
        title="Renunți la modificările de pe fișă?"
        testId="discard-dialog"
        onCancel={() => setDiscardAsk(false)}
        actions={[
          { label: 'Păstrează-le', onClick: () => setDiscardAsk(false) },
          {
            label: 'Renunță la modificări',
            primary: true,
            testId: 'discard-confirm',
            onClick: () => {
              setDiscardAsk(false);
              discardEdits();
              toast('Fișa a revenit la cum a fost generată.');
            },
          },
        ]}
      >
        <p>Fișa revine la cum a fost generată. Pasul acesta nu se poate anula.</p>
      </ConfirmDialog>

      <ConfirmDialog
        open={staleAsk}
        title="Fișa s-a schimbat"
        testId="stale-dialog"
        onCancel={() => {
          setStaleAsk(false);
          if (editBase && editBase.tier === tier) useWorksheetStore.setState({ config: editBase.config });
          else discardEdits();
        }}
        actions={[
          ...(editBase && editBase.tier === tier
            ? [
                {
                  label: 'Înapoi la fișa modificată',
                  testId: 'stale-back',
                  onClick: () => {
                    setStaleAsk(false);
                    useWorksheetStore.setState({ config: editBase.config });
                  },
                },
              ]
            : []),
          {
            label: 'Renunță la modificări',
            primary: true,
            testId: 'stale-discard',
            onClick: () => {
              setStaleAsk(false);
              discardEdits();
            },
          },
        ]}
      >
        <p>
          Cu setările noi, fișa se face din nou. Modificările tale de pe fișă ({editCount(editHistory.present)}) erau pentru fișa de dinainte și nu se pot muta pe cea nouă.
        </p>
      </ConfirmDialog>
    </div>
  );
}
