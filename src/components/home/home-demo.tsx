'use client';

/* eslint-disable @next/next/no-img-element -- a static SVG drawn at build time by the PDF engine; width and height are set */
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, ChevronDown, ChevronUp, Download, UserRound, Users } from 'lucide-react';
import { useTypedBeforeHydration } from '@/hooks/use-typed-before-hydration';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { namePrefillHref, PREFILL_MAX } from '@/lib/name-prefill';
import { DEMO_DOWNLOAD_BTN, SAMPLE_GROUP, SAMPLE_NAME, type DemoMode } from './demo-samples';

/**
 * The home page's instant demo: a name typed → the real sheet with that name, next to it, and a
 * button that downloads it. Two modes, the two things people come for: one child's name sheet
 * (/nume) and a sheet for every child of a group (/grupa).
 *
 * Light on purpose: the sheet engine, the canvas preview, the PDF code, the download and share
 * buttons and analytics are in ./demo-engine, loaded with a dynamic import only when the demo is
 * touched (focus, tap, pointer) or once the page is idle with the demo on screen. Until then a
 * static picture of the sample sheet and a look-alike button stand in (a press on it loads the
 * engine and then downloads).
 * `data-ready` is set on the root once the engine is there (the browser tests wait for it).
 *
 * On a phone (below `md`) the sheet sits between the field and the download button, as
 * a strip that shows its top (the title and the first rows): the field, the sheet changing as one
 * types and the button are all on the first screen. „Vezi fișa întreagă” opens it in place. It is
 * the same preview as on a computer, only clipped: nothing is drawn twice.
 */

type Engine = typeof import('./demo-engine');
type Mode = DemoMode;

/** CSS width of the sheet preview. */
const PREVIEW_W = 340;
const DEBOUNCE_MS = 250;
const SAMPLE_SVG = '/nume/fisa.svg';

const fieldLabel = 'block text-[15px] font-semibold text-ink mb-2';
const field =
  'w-full rounded-xl border border-line-strong bg-white px-4 text-lg text-ink placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:border-brand';
const textLink = 'inline-flex min-h-11 items-center gap-1.5 text-[15px] font-semibold text-brand hover:text-brand-hover hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand rounded';

export function HomeDemo({
  children,
  trust,
  more,
  compact = false,
}: {
  children: ReactNode;
  trust?: ReactNode;
  more?: ReactNode;
  /** Under the home page's tiles: one child's sheet only (the group has its own tile) and a smaller sheet on a computer. */
  compact?: boolean;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>('copil');
  const [name, setName] = useState('');
  const [namesText, setNamesText] = useState('');
  const nameRef = useRef<HTMLInputElement>(null);
  const namesRef = useRef<HTMLTextAreaElement>(null);
  // typed before the page's scripts ran (slow phone): kept, not wiped by the first render
  useTypedBeforeHydration(nameRef, setName);
  useTypedBeforeHydration(namesRef, setNamesText);
  const shownName = useDebouncedValue(name.trim(), DEBOUNCE_MS);
  const shownNames = useDebouncedValue(namesText, DEBOUNCE_MS);
  /** pressed „Descarcă” with nothing typed: the field is focused and the hint says what to do */
  const [nudge, setNudge] = useState(false);
  /** below `md` the sheet is a strip showing its top until „Vezi fișa întreagă” is pressed */
  const [whole, setWhole] = useState(false);
  const figureRef = useRef<HTMLElement>(null);
  const showWhole = () => {
    setWhole(true);
    warmUp();
    // the opened sheet is brought into view (after it has grown)
    requestAnimationFrame(() => figureRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  };

  // ── the engine, loaded on demand ──
  const [engine, setEngine] = useState<Engine | null>(null);
  const loading = useRef<Promise<Engine> | null>(null);
  const load = useCallback((): Promise<Engine> => {
    loading.current ??= import('./demo-engine').then(
      (m) => {
        setEngine(m);
        return m;
      },
      (err) => {
        // a failed chunk (lost connection) can be tried again by the next touch or click
        loading.current = null;
        throw err;
      },
    );
    return loading.current;
  }, []);
  const warmUp = useCallback(() => void load().catch(() => undefined), [load]);
  // something typed before the page's scripts ran (the demo may be far down the page, off screen): load it now
  useEffect(() => {
    if (nameRef.current?.value || namesRef.current?.value) warmUp();
  }, [warmUp]);

  // on screen and the page idle: load it, so the preview is live by the time someone types
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return warmUp();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let idle: number | undefined;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      if (typeof window.requestIdleCallback === 'function') idle = window.requestIdleCallback(warmUp, { timeout: 3000 });
      else timer = setTimeout(warmUp, 1500);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      if (idle !== undefined) window.cancelIdleCallback?.(idle);
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [warmUp]);

  // ── analytics: that the demo was used, never what was typed ──
  const typedOnce = useRef(false);
  const noteTyped = () => {
    if (typedOnce.current) return;
    typedOnce.current = true;
    void load().then((e) => e.track('demo_typed', { mode }), () => undefined);
  };

  // ── what is shown and downloaded ──
  const shownPlan = useMemo(() => (engine && shownNames.trim() ? engine.planGroup(shownNames) : null), [engine, shownNames]);
  const groupNames = shownPlan?.names.length ? shownPlan.names : SAMPLE_GROUP;
  const empty = mode === 'copil' ? !name.trim() : !namesText.trim();

  const pointToField = useCallback(() => {
    setNudge(true);
    (mode === 'copil' ? nameRef : namesRef).current?.focus();
  }, [mode]);
  /** a download asked for (Enter, or the button before the engine was here): DemoActions runs it */
  const [pending, setPending] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const requestDownload = () => {
    if (empty) return pointToField();
    setLoadFailed(false);
    setPending(true);
    load().catch(() => {
      setPending(false);
      setLoadFailed(true);
    });
  };
  const started = useCallback(() => setPending(false), []);

  // „Mai multe opțiuni →” of the group: the list goes with it, as /grupa's own draft in this browser
  // (written by the engine's module, so the first load stays light; typing has loaded it already)
  const router = useRouter();
  const toGroupPage = (ev: MouseEvent<HTMLAnchorElement>) => {
    if (!namesText.trim() || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) {
      if (namesText.trim()) engine?.handNamesToGroupPage(namesText);
      return;
    }
    if (engine) return engine.handNamesToGroupPage(namesText);
    ev.preventDefault();
    void load()
      .then((e) => e.handNamesToGroupPage(namesText), () => undefined)
      .finally(() => router.push('/grupa'));
  };

  const caption =
    mode === 'copil'
      ? shownName
        ? 'Pagina 1, așa cum iese la imprimantă.'
        : `Exemplu cu numele „${SAMPLE_NAME}”. Scrie numele copilului și fișa se schimbă pe loc.`
      : shownPlan?.names.length
        ? shownPlan.overFree
          ? `Fișele primilor ${shownPlan.names.length} copii din ${shownPlan.total}.`
          : shownPlan.total > 3
            ? `Primele 3 fișe din ${shownPlan.total}. Câte una pentru fiecare copil.`
            : 'Câte o fișă pentru fiecare copil.'
        : 'Exemplu cu trei nume. Scrie lista grupei și vezi fișa fiecărui copil.';

  const previewLabel =
    mode === 'copil' ? `Fișa cu numele ${shownName || SAMPLE_NAME}, de trasat` : `Fișele copiilor ${groupNames.slice(0, 3).join(', ')}, de trasat`;

  const NamePreview = engine?.NamePreview;
  const GroupPreview = engine?.GroupPreview;
  const DemoActions = engine?.DemoActions;

  return (
    <div
      ref={rootRef}
      data-home-demo
      data-mode={mode}
      data-ready={engine ? '' : undefined}
      onFocusCapture={warmUp}
      onPointerEnter={warmUp}
      onPointerDown={warmUp}
      className={`grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_300px] md:grid-rows-[auto_auto_auto_auto_1fr] gap-x-10 lg:gap-x-14 gap-y-4 ${compact ? 'md:gap-y-5' : 'lg:grid-cols-[minmax(0,1fr)_420px] md:gap-y-6'}`}
    >
      {/* the headline (from the page) */}
      <div className="order-1 md:order-none min-w-0 md:col-start-1 md:row-start-1">{children}</div>

      {/* the two modes and the field */}
      <div className="order-2 md:order-none min-w-0 md:col-start-1 md:row-start-2 flex flex-col gap-4 md:gap-5">
        {!compact && (
          <div role="group" aria-label="Pentru cine faci fișa" className="grid grid-cols-2 gap-1 rounded-xl border border-line-strong bg-paper p-1 sm:max-w-[460px]">
            {(
              [
                ['copil', UserRound, 'Pentru copilul meu'],
                ['grupa', Users, 'Pentru toată grupa'],
              ] as const
            ).map(([m, Icon, text]) => (
              <button
                key={m}
                type="button"
                data-demo-mode={m}
                aria-pressed={mode === m}
                onClick={() => {
                  setMode(m);
                  setNudge(false);
                }}
                className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-2 text-[15px] font-semibold leading-tight transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand ${
                  mode === m ? 'bg-white text-ink shadow-sm ring-1 ring-line-strong' : 'text-slate-600 hover:text-ink'
                }`}
              >
                {/* no icon on the narrowest phones: the label stays on one line */}
                <Icon className="hidden min-[400px]:block w-4 h-4 shrink-0" aria-hidden /> {text}
              </button>
            ))}
          </div>
        )}

        {mode === 'copil' ? (
          <div className="sm:max-w-[460px]">
            <label htmlFor="demo-nume" className={fieldLabel}>Numele copilului</label>
            <input
              ref={nameRef}
              id="demo-nume"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setNudge(false);
                if (e.target.value.trim()) noteTyped();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') requestDownload();
              }}
              placeholder={`ex. ${SAMPLE_NAME}`}
              autoComplete="off"
              autoCapitalize="words"
              spellCheck={false}
              enterKeyHint="done"
              maxLength={PREFILL_MAX}
              aria-describedby="demo-hint"
              className={`${field} min-h-12 py-2.5`}
            />
          </div>
        ) : (
          <div className="sm:max-w-[460px]">
            <label htmlFor="demo-copii" className={fieldLabel}>Numele copiilor, câte unul pe rând</label>
            <textarea
              ref={namesRef}
              id="demo-copii"
              value={namesText}
              onChange={(e) => {
                setNamesText(e.target.value);
                setNudge(false);
                if (e.target.value.trim()) noteTyped();
              }}
              placeholder={SAMPLE_GROUP.join('\n')}
              rows={4}
              autoComplete="off"
              autoCapitalize="words"
              spellCheck={false}
              aria-describedby="demo-hint"
              className={`${field} min-h-[120px] py-2.5 text-base leading-relaxed resize-y`}
            />
          </div>
        )}
        {/* below `md` the sheet right under the field shows it; the line appears there only to point to the empty field */}
        <p id="demo-hint" className={`-mt-2 md:-mt-3 text-sm ${nudge && empty ? 'font-semibold text-red-700' : 'max-md:hidden text-slate-600'}`} aria-live="polite">
          {nudge && empty
            ? mode === 'copil'
              ? 'Scrie întâi numele copilului.'
              : 'Scrie întâi numele copiilor, câte unul pe rând.'
            : mode === 'copil'
              ? 'Fișa se schimbă pe loc, pe măsură ce scrii.'
              : 'Poți lipi lista din catalog sau dintr-un tabel.'}
        </p>
      </div>

      {/* the sheet: live once the engine is here, the static sample until then */}
      <figure ref={figureRef} className="order-3 md:order-none min-w-0 md:col-start-2 md:row-start-1 md:row-span-5 md:self-start m-0 scroll-mt-20 sm:max-md:max-w-[460px]">
        <div
          id="demo-fisa"
          className={`desk relative rounded-2xl border border-line p-3 md:p-5 ${compact ? '' : 'lg:p-8'} ${whole ? '' : 'max-md:h-[190px] max-md:overflow-hidden'}`}
          data-demo-preview
          data-whole={whole ? '' : undefined}
        >
          <div role="img" aria-label={previewLabel} className={`mx-auto w-full ${mode === 'grupa' ? 'max-w-[368px]' : 'max-w-[340px] aspect-[210/297]'}`}>
            {mode === 'copil' ? (
              NamePreview ? <NamePreview name={shownName || SAMPLE_NAME} width={PREVIEW_W} /> : <StaticSheet />
            ) : GroupPreview ? (
              <GroupPreview names={groupNames} width={PREVIEW_W} />
            ) : (
              <StaticStack />
            )}
          </div>
          {!whole && (
            // the whole strip is the button: a tap anywhere on the sheet opens it
            <button
              type="button"
              onClick={showWhole}
              aria-expanded={false}
              aria-controls="demo-fisa"
              data-demo-whole
              className="md:hidden group absolute inset-0 flex items-end rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <span className="flex h-11 w-full items-end justify-center rounded-b-2xl bg-gradient-to-t from-paper from-60% to-paper/0 pb-1">
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-brand group-hover:text-brand-hover">
                  Vezi fișa întreagă <ChevronDown className="w-4 h-4" aria-hidden />
                </span>
              </span>
            </button>
          )}
        </div>
        {whole && (
          <div className="md:hidden flex justify-center">
            <button type="button" onClick={() => setWhole(false)} aria-expanded aria-controls="demo-fisa" className={textLink}>
              Arată mai puțin <ChevronUp className="w-4 h-4" aria-hidden />
            </button>
          </div>
        )}
        <figcaption className={`mt-2 text-center text-sm text-slate-600 ${whole ? 'max-md:mt-0' : 'max-md:hidden'} ${compact ? 'md:hidden' : ''}`} data-demo-caption>{caption}</figcaption>
      </figure>

      {/* download and share */}
      <div className="order-4 md:order-none min-w-0 md:col-start-1 md:row-start-3 flex flex-col gap-2 md:gap-3 sm:max-w-[460px]">
        {DemoActions ? (
          <DemoActions mode={mode} name={name} namesText={namesText} empty={empty} onEmpty={pointToField} autoStart={pending} onStarted={started} />
        ) : (
          <>
            {loadFailed && (
              <p role="alert" className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm font-semibold text-red-800">
                Nu s-a putut pregăti fișa. Verifică internetul și încearcă din nou.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={requestDownload} disabled={pending} data-demo-download data-btn="primary" className={DEMO_DOWNLOAD_BTN}>
                <Download className={`w-5 h-5 ${pending ? 'animate-pulse' : ''}`} aria-hidden />
                {pending ? 'Se pregătește…' : mode === 'copil' ? 'Descarcă PDF' : 'Descarcă fișele'}
              </button>
            </div>
          </>
        )}
      </div>

      {/* what is true of every sheet made here (from the page) */}
      {trust && <div className="order-5 md:order-none min-w-0 md:col-start-1 md:row-start-4 md:-mt-1">{trust}</div>}

      {/* more options for this sheet, then the page's links to everything else */}
      <div className="order-6 md:order-none min-w-0 md:col-start-1 md:row-start-5 flex flex-col gap-1 max-md:-mt-1">
        {mode === 'copil' ? (
          <Link href={namePrefillHref(name)} prefetch={false} className={`${textLink} self-start`} data-demo-more>
            Mai multe opțiuni <ArrowRight className="w-4 h-4" aria-hidden />
          </Link>
        ) : (
          // the list goes with it, as /grupa's own draft in this browser (never in the address)
          <Link href="/grupa" prefetch={false} onClick={toGroupPage} className={`${textLink} self-start`} data-demo-more>
            Mai multe opțiuni <ArrowRight className="w-4 h-4" aria-hidden />
          </Link>
        )}
        {more}
      </div>
    </div>
  );
}

/** The sample sheet („Maria”) as a static picture, the size of the live preview. */
function StaticSheet() {
  return (
    <img src={SAMPLE_SVG} alt="" width={340} height={481} fetchPriority="high" decoding="async" className="block w-full h-auto rounded-[3px] bg-white shadow-xl" />
  );
}

/** Three sheets, slightly offset: the sample on top. */
function StaticStack() {
  return (
    <div className="relative" style={{ paddingRight: 28, paddingBottom: 28 }}>
      {[2, 1].map((i) => (
        <div key={i} aria-hidden className="absolute top-0 left-0 rounded-[3px] bg-white shadow-xl" style={{ width: 'calc(100% - 28px)', aspectRatio: '210 / 297', transform: `translate(${i * 14}px, ${i * 14}px)` }} />
      ))}
      <div className="relative">
        <StaticSheet />
      </div>
    </div>
  );
}
