'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, FileText, Loader2, Maximize2, Package, PackagePlus, Printer, Save } from 'lucide-react';
import { Navbar } from '@/components/layout/navbar';
import { Button } from '@/components/ui/button';
import { GeneratorControls } from '@/components/worksheet/generator-controls';
import { WorksheetPreview } from '@/components/worksheet/worksheet-preview';
import { PreviewDialog, PreviewThumb } from '@/components/worksheet/preview-zoom';
import { SheetContentBar } from '@/components/worksheet/sheet-content-bar';
import { QuickStart } from '@/components/worksheet/quick-start';
import { LockedNotice } from '@/components/worksheet/locked-notice';
import { DownloadError } from '@/components/worksheet/download-error';
import { EmptyReason } from '@/components/worksheet/empty-reason';
import { SharePdfButton } from '@/components/worksheet/share-pdf-button';
import { worksheetPdfFile } from '@/lib/share-pdf';
import { pagini } from '@/components/worksheet/plural';
import { track } from '@/lib/analytics';
import { logDownload } from '@/lib/projects';
import { PaywallModal } from '@/components/worksheet/paywall-modal';
import { GENERATOR_START, hasStoredSheet, useWorksheetStore } from '@/stores/worksheet-store';
import { type WorksheetConfig } from '@/types';
import { generateWorksheetDocx, generateWorksheetPDF, printWorksheetPDF } from '@/lib/pdf/actions';
import { hasContent, worksheetSummary } from '@/lib/worksheet/layout';
import { configForSaving, defaultSheetName } from '@/lib/worksheet/saved';
import { useAuth } from '@/hooks/use-auth';
import { useDownload } from '@/hooks/use-download';
import { useWorksheets } from '@/hooks/use-worksheets';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/toast';
import { presetById, presetConfig } from '@/lib/curriculum/presets';
import { lessonTextFor, parseLetterParam, withWeekLetters, type LessonText } from '@/lib/curriculum/week-sheets';
import { isSchoolLevel } from '@/lib/curriculum/sheet';
import { sanitizeConfig } from '@/stores/sanitize-config';
import { itemConfig, parseItemParam } from '@/lib/catalog/item-link';
import { HomeworkButton, type HomeworkRequest } from '@/components/homework/homework-dialog';
import { nameRowIndex } from '@/lib/homework/pages';
import { evaluationPageSplit, evaluationPrintHint } from '@/lib/worksheet/evaluation';
import { MAX_PACK_ITEMS, hydratePackStore, usePackStore } from '@/stores/pack-store';
import { openPack } from '@/stores/pack-ui';
import { packItemTitle } from '@/lib/pack/title';
import { fise } from '@/components/worksheet/plural';

/**
 * The sheet a first visit starts with, instead of an empty page: four free letters, at the first
 * level, one row each — the four rows of the page, so no letter comes back to fill it and the page
 * looks even. Free content only, so it downloads without an account.
 */
const EXAMPLE_CONFIG: WorksheetConfig = { ...GENERATOR_START, selectedItems: ['A', 'B', 'C', 'D'] };
/** Offered once per page load, also where the browser keeps nothing (private windows). */
let exampleOffered = false;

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

  // one build for the page count and for whether the sheet has pictures („Imaginile” is shown only then)
  const { empty, pages, pictures } = useMemo(
    () => ({ empty: !hasContent(config, tier), ...worksheetSummary(config, tier) }),
    [config, tier],
  );

  // a shared PDF is always the sheet as it is now
  const shareKey = useMemo(() => `${tier}:${JSON.stringify(config)}`, [config, tier]);

  // an evaluation: which pages are the pupils' and which the teacher's (the class set is printed from the first ones)
  const printHint = useMemo(() => {
    const split = empty ? null : evaluationPageSplit(config, tier);
    return split ? evaluationPrintHint(split) : null;
  }, [config, tier, empty]);
  const hint = printHint && <p data-print-hint className="text-center text-xs font-semibold text-slate-700">{printHint}</p>;

  // „Descarcă Word” follows the PDF's rules exactly: the same pages for the same plan (tier), made in
  // the browser, and the same line in the download history (the settings without the child's name).
  const run = useCallback(
    (what: 'download' | 'print' | 'word') => {
      if (empty) return;
      void runDownload(what, async () => {
        track(what === 'download' ? 'pdf_download' : what === 'word' ? 'word_download' : 'pdf_print', { category: config.category, pages, tier });
        if (what === 'print') return printWorksheetPDF(config, tier);
        if (what === 'word') await generateWorksheetDocx(config, tier);
        else await generateWorksheetPDF(config, tier);
        void logDownload('sheet', defaultSheetName(config), configForSaving(config), pages);
        if (what === 'word') return 'Fișa e descărcată în Word: textul se poate schimba, desenele rămân ca imagini.';
        return pages > 1 ? `Fișa e descărcată, ${pagini(pages)}.` : 'Fișa e descărcată. Spor la scris!';
      });
    },
    [empty, runDownload, config, tier, pages],
  );

  // Opened from „Fișe pe programă” (/generator?fisa=…&clasa=…) or from „Caută fișe”
  // (/generator?item=<category>:<item>&clasa=…, catalog/item-link.ts): start from that sheet, for
  // that class. Applied after the saved sheet is restored, so the restore does not overwrite it; the
  // address is then cleaned so a reload keeps the teacher's own changes.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const preset = presetById(params.get('fisa') ?? '');
    const item = preset ? null : parseItemParam(params.get('item'));
    const level = params.get('clasa');
    if ((!preset && !item) || !isSchoolLevel(level)) return;
    // „Litera săptămânii”: &litera=M (or M,U for „Găsește litera”) opens the preset on the week's letters
    const letters = preset ? parseLetterParam(params.get('litera')) : null;
    const start = (text?: LessonText) => {
      const base = preset ? presetConfig(preset, level) : itemConfig(item!, level);
      const opened = sanitizeConfig((preset && letters && withWeekLetters(base, preset.id, letters, text)) || base);
      // an item the generator cannot draw is dropped by sanitizeConfig: the address is ignored
      if (!opened.selectedItems.length) return;
      const apply = () => {
        const { childName } = useWorksheetStore.getState().config;
        useWorksheetStore.setState({ nameSlot: null, config: sanitizeConfig({ ...opened, childName }) });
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
  const startBox = empty ? <QuickStart /> : isExample ? <QuickStart example /> : <SheetContentBar />;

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
    const w = dst.clientWidth || 88;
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
  const packButtons = (className: string) => (
    <div className={`flex gap-2 ${className}`}>
      <Button
        variant="outline"
        onClick={addToPack}
        disabled={empty}
        data-pack-add
        className="flex-1 h-12 lg:h-10 rounded-xl border border-line-strong bg-white font-semibold text-ink hover:bg-paper gap-2"
      >
        <PackagePlus className="w-5 h-5 shrink-0" aria-hidden />
        Adaugă în pachet
      </Button>
      {packCount > 0 && (
        <Button
          variant="outline"
          onClick={openPack}
          aria-label={`Pachetul meu: ${fise(packCount)}`}
          className="h-12 lg:h-10 px-3 rounded-xl border border-line-strong bg-white font-semibold text-ink hover:bg-paper gap-2"
        >
          <Package className="w-5 h-5 shrink-0" aria-hidden />
          <span className="hidden sm:inline">Pachetul</span>
          <span aria-hidden data-pack-count className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-brand text-white text-xs font-bold leading-[22px] text-center">{packCount}</span>
        </Button>
      )}
    </div>
  );

  const spinner = <Loader2 className="w-5 h-5 animate-spin" aria-hidden />;

  // Word, next to the PDF (which stays the main button): the same sheet with text the teacher can change
  const wordButton = (className: string, label: string) => (
    <Button
      variant="outline"
      onClick={() => run('word')}
      disabled={empty || busy !== null}
      data-btn="word"
      aria-label="Descarcă Word (text editabil)"
      title="Descarcă fișa în Word: textul se poate schimba, desenele rămân imagini"
      className={`rounded-xl border border-line-strong bg-white font-semibold text-ink hover:bg-paper gap-2 ${className}`}
    >
      {busy === 'word' ? spinner : <FileText className="w-5 h-5 shrink-0" aria-hidden />}
      {busy === 'word' ? 'Se pregătește…' : label}
    </Button>
  );

  const actions = (
    <div className="flex gap-2">
      <Button
        onClick={() => run('download')}
        disabled={empty || busy !== null}
        className="flex-1 h-12 sm:h-14 rounded-xl text-base gap-2 disabled:opacity-50"
        data-btn="primary"
      >
        {busy === 'download' ? spinner : <Download className="w-5 h-5" aria-hidden />}
        {busy === 'download' ? 'Se pregătește…' : `Descarcă PDF${!empty && pages > 1 ? ` (${pagini(pages)})` : ''}`}
      </Button>
      <Button
        variant="outline"
        onClick={() => run('print')}
        disabled={empty || busy !== null}
        className="h-12 sm:h-14 px-4 rounded-xl border border-line-strong bg-white font-semibold text-ink hover:bg-paper"
        aria-label="Printează"
        title="Printează fișa"
      >
        {busy === 'print' ? spinner : <Printer className="w-5 h-5" aria-hidden />}
        <span className="hidden sm:inline ml-2">{busy === 'print' ? 'Se pregătește…' : 'Printează'}</span>
      </Button>
      {/* large screens: in the row; phones have it under the sheet (the bar at the bottom has no room) */}
      {wordButton('hidden lg:inline-flex h-12 sm:h-14 px-4', 'Word')}
      <Button
        variant="outline"
        onClick={save}
        disabled={empty}
        className="h-12 sm:h-14 px-4 rounded-xl border border-line-strong bg-white font-semibold text-ink hover:bg-paper"
        aria-label="Salvează în cont"
        title="Salvează fișa în cont"
      >
        <Save className="w-5 h-5" aria-hidden />
        <span className="hidden xl:inline ml-2">Salvează</span>
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen pb-60 lg:pb-0 bg-paper" data-ready={ready || undefined}>
      <PaywallModal isOpen={showPaywall} onClose={() => setShowPaywall(false)} />
      <Navbar />

      <main className="max-w-[1440px] mx-auto px-3 sm:px-6 py-5">
        <h1 className="sr-only">Generator de fișe de lucru</h1>
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Preview first on phones, on the right on large screens */}
          <section
            ref={columnRef}
            aria-label="Previzualizare"
            className="order-1 lg:order-2 lg:w-[54%] lg:sticky lg:top-20 lg:self-start space-y-4 lg:space-y-3 scroll-mt-20 lg:[--sheet-fit:calc(100dvh-25rem)]"
          >
            <LockedNotice />
            {startBox}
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
              <WorksheetPreview config={config} tier={tier} width={wide ? 760 : 420} pageIndex={pageIndex} onPageChange={setPageIndex} onDraw={onSheetDrawn} />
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
            {/* phones: sending the sheet to the parents, right under it (the action bar has no room left) */}
            {!empty && (
              <div className="lg:hidden flex flex-col gap-2">
                {packButtons('')}
                {wordButton('w-full h-12 text-sm', 'Descarcă Word (text editabil)')}
                {homework('w-full h-12 text-sm')}
                {/* phones and tablets that can share a file: the PDF straight to WhatsApp, e-mail… */}
                <SharePdfButton makeFile={() => worksheetPdfFile(config, tier)} fileKey={shareKey} className="w-full" />
              </div>
            )}
            {/* stays in view even when the column cannot shrink any further (a long notice, a very low window) */}
            <div className="hidden lg:block space-y-1.5 lg:sticky lg:bottom-0 lg:z-10 lg:bg-paper lg:pt-1 lg:pb-2">
              <DownloadError message={error} />
              {hint}
              {empty && <EmptyReason config={config} />}
              {actions}
              <div className="flex gap-2">
                {packButtons('flex-1 min-w-0')}
                <div className="flex-1 min-w-0">{homework('w-full h-10 text-sm')}</div>
              </div>
              <p className="text-center text-xs text-slate-600">
                <kbd className="font-sans font-bold">{mac ? '⌘' : 'Ctrl'}+S</kbd> descarcă · <kbd className="font-sans font-bold">{mac ? '⌘' : 'Ctrl'}+P</kbd> printează · fișa se păstrează în acest browser
              </p>
            </div>
          </section>

          <section aria-label="Setări" className="order-2 lg:order-1 lg:w-[46%]">
            <GeneratorControls onShowPaywall={() => setShowPaywall(true)} pages={empty ? 0 : pages} pictures={empty ? false : pictures} />
          </section>
        </div>
      </main>

      {/* Phones: actions always within reach */}
      <div
        data-sticky-actions
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-paper/95 backdrop-blur border-t border-line p-3"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        <PreviewThumb ref={thumbRef} shown={thumbShown} updating={updating} changed={changed} onOpen={openZoom} />
        <DownloadError message={error} className="mb-2" />
        {hint && <div className="mb-2">{hint}</div>}
        {empty && <EmptyReason config={config} className="mb-1" />}
        {actions}
      </div>

      <PreviewDialog open={zoomOpen} onClose={() => setZoomOpen(false)} config={config} tier={tier} pageIndex={pageIndex} onPageChange={setPageIndex} />
    </div>
  );
}
