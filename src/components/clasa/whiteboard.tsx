'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Eraser, Expand, Hand, Highlighter, Maximize, Minimize, Pen, Shrink, Trash2, X } from 'lucide-react';
import type { Tier, WorksheetConfig } from '@/types';
import type { PageOps } from '@/lib/glyphs/types';
import { drawPageToCanvas } from '@/lib/glyphs/backends/canvas';
import { buildWorksheetSheet } from '@/lib/worksheet/layout';
import { useWithIcons } from '@/hooks/use-icons';
import { track } from '@/lib/analytics';
import {
  MARKER_COLOR, PEN_COLORS, answersPageFor, boardPages, withoutName, drawStroke, drawStrokes, fitPage, swipeDirection, toPagePoint, type InkTool, type Stroke,
} from '@/lib/clasa/whiteboard-ink';

interface WhiteboardProps {
  open: boolean;
  onClose: () => void;
  config: WorksheetConfig;
  tier: Tier;
  /** The sheet's pages with the teacher's edits on them (same pages as the built sheet), when there are some. */
  pages?: PageOps[];
}

type Tool = InkTool | 'hand';

const NO_PAGES: { pupil: PageOps[]; answers: PageOps[] } = { pupil: [], answers: [] };

/**
 * The pupils' pages and the answers pages of the sheet (the answers asked for even when the sheet has them off). On the
 * board the whole class sees the sheet: never a child's name in its header.
 */
function sheetPages(withName: WorksheetConfig, tier: Tier, editedWithName?: PageOps[]): { pupil: PageOps[]; answers: PageOps[] } {
  const name = withName.childName?.trim() ?? '';
  const config: WorksheetConfig = name ? { ...withName, childName: '' } : withName;
  const edited = name && editedWithName ? editedWithName.map((p) => ({ ...p, ops: withoutName(p.ops, name) })) : editedWithName;
  const own = buildWorksheetSheet(config, tier);
  const shown = edited && edited.length === own.pages.length ? edited : own.pages;
  const pupil = shown.filter((_, i) => !own.answerKey[i]);
  let answers = shown.filter((_, i) => own.answerKey[i]);
  if (!answers.length) {
    const keyed: WorksheetConfig = { ...config, mathAnswers: true };
    delete keyed.evaluationAnswers;
    const k = buildWorksheetSheet(keyed, tier);
    answers = k.pages.filter((_, i) => k.answerKey[i]);
  }
  return { pupil, answers };
}

/**
 * „Deschide fișa pe tablă”: the sheet on the whole screen of the interactive whiteboard (or the classroom projector),
 * page by page: arrows on screen, a swipe (with the hand tool), the keyboard (← → PageUp PageDown, Esc closes). The
 * page is drawn by the same renderer as the preview (the PDF's page description on a canvas), as large as the screen
 * allows, or as wide as it (scrolled). Over it a second canvas takes the pen, the highlighter and the eraser (pointer
 * events: finger, pen or mouse); what is drawn stays with its page while the board is open and is never stored.
 */
export function Whiteboard({ open, onClose, config, tier, pages: edited }: WhiteboardProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLCanvasElement>(null);
  const inkRef = useRef<HTMLCanvasElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<'page' | 'width'>('page');
  const [tool, setTool] = useState<Tool>('pen');
  const [color, setColor] = useState<string>(PEN_COLORS[0].value);
  const [showAnswers, setShowAnswers] = useState(false);
  const [full, setFull] = useState(false);
  // strokes per page key (in memory only)
  const [ink, setInk] = useState<Record<string, Stroke[]>>({});
  const drawing = useRef<{ id: number; stroke: Stroke } | null>(null);
  const swipe = useRef<{ id: number; x: number; y: number } | null>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      returnTo.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (typeof d.showModal === 'function') d.showModal();
      else d.setAttribute('open', '');
      document.documentElement.style.overflow = 'hidden';
    } else if (!open && d.open) d.close();
  }, [open]);

  // with its pictures (fetched first when they are not here yet)
  const built = useWithIcons(() => (open ? sheetPages(config, tier, edited) : NO_PAGES), [open, config, tier, edited]);
  const sheet = built.value ?? NO_PAGES;
  // a new sheet: a clean board from its first page
  useEffect(() => {
    setInk({});
    setIndex(0);
    setShowAnswers(false);
  }, [config, tier, edited]);
  useEffect(() => {
    if (open && !built.loading) track('whiteboard_open', { category: config.category, pages: sheet.pupil.length });
    // once per opening, once its pages are there
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, built.loading]);

  const list = useMemo(() => boardPages(sheet.pupil, sheet.answers, showAnswers), [sheet, showAnswers]);
  const count = list.length;
  const at = Math.max(0, Math.min(index, count - 1));
  const current = list[at];

  const closed = () => {
    document.documentElement.style.removeProperty('overflow');
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    onClose();
    returnTo.current?.focus({ preventScroll: true });
  };
  useEffect(
    () => () => {
      document.documentElement.style.removeProperty('overflow');
    },
    [],
  );

  // the room for the page, measured while open (a window turned or made full screen changes it)
  useEffect(() => {
    const area = areaRef.current;
    if (!open || !area) return;
    const measure = () => setBox({ w: area.clientWidth, h: area.clientHeight });
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    return () => observer.disconnect();
  }, [open]);

  useEffect(() => {
    const onChange = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const size = current && box.w ? fitPage(current.page, box.w, box.h, mode) : { w: 0, h: 0 };

  // the page itself
  useEffect(() => {
    const canvas = pageRef.current;
    if (!canvas || !current || !size.w) return;
    const dpr = window.devicePixelRatio || 1;
    const scale = (size.w / current.page.width) * dpr;
    canvas.width = Math.round(size.w * dpr);
    canvas.height = Math.round(size.h * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const draw = () => drawPageToCanvas(ctx, current.page, scale);
    draw();
    if ('fonts' in document) {
      Promise.all([document.fonts.load('700 16px Nunito'), document.fonts.load('400 16px Nunito')]).then(draw).catch(() => undefined);
    }
  }, [current, size.w, size.h]);

  // what was drawn on it
  const redrawInk = useCallback(() => {
    const canvas = inkRef.current;
    if (!canvas || !current || !size.w) return;
    const dpr = window.devicePixelRatio || 1;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const strokes = ink[current.key] ?? [];
    drawStrokes(ctx, drawing.current ? [...strokes, drawing.current.stroke] : strokes, size.w, size.h);
  }, [current, size.w, size.h, ink]);
  useEffect(() => {
    const canvas = inkRef.current;
    if (!canvas || !size.w) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(size.w * dpr);
    canvas.height = Math.round(size.h * dpr);
    redrawInk();
  }, [size.w, size.h, redrawInk]);

  const go = useCallback((delta: number) => setIndex((i) => Math.max(0, Math.min(count - 1, Math.min(i, count - 1) + delta))), [count]);

  // the keyboard: ← → and the page keys of a presenter's clicker
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        go(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        go(-1);
      } else if (e.key === 'Home') go(-count);
      else if (e.key === 'End') go(count);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open, go, count]);

  // ——— pen, highlighter, eraser (or a swipe with the hand) ———
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!current) return;
    if (tool === 'hand') {
      swipe.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
      return;
    }
    if (drawing.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const p = toPagePoint(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect());
    drawing.current = { id: e.pointerId, stroke: { tool, color: tool === 'marker' ? MARKER_COLOR : color, points: [p] } };
    redrawInk();
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drawing.current;
    if (!d || d.id !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const events = typeof e.nativeEvent.getCoalescedEvents === 'function' ? e.nativeEvent.getCoalescedEvents() : [];
    for (const ev of events.length ? events : [e.nativeEvent]) d.stroke.points.push(toPagePoint(ev.clientX, ev.clientY, rect));
    // a pen stroke is drawn as it goes; the highlighter and the eraser redraw the page's ink (see-through, rubbed out)
    const canvas = inkRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx && d.stroke.tool === 'pen' && d.stroke.points.length > 1) {
      const pts = d.stroke.points;
      drawStroke(ctx, { ...d.stroke, points: pts.slice(-Math.min(pts.length, (events.length || 1) + 1)) }, size.w, size.h);
    } else redrawInk();
  };
  const finish = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (swipe.current && swipe.current.id === e.pointerId) {
      const dir = swipeDirection(e.clientX - swipe.current.x, e.clientY - swipe.current.y);
      swipe.current = null;
      if (dir) go(dir);
      return;
    }
    const d = drawing.current;
    if (!d || d.id !== e.pointerId || !current) return;
    drawing.current = null;
    const key = current.key;
    setInk((all) => ({ ...all, [key]: [...(all[key] ?? []), d.stroke] }));
  };

  const clearPage = () => {
    if (!current) return;
    const key = current.key;
    setInk((all) => {
      const next = { ...all };
      delete next[key];
      return next;
    });
  };
  const hasInk = !!current && (ink[current.key]?.length ?? 0) > 0;

  // the pupil's page the answers were opened from, to come back to it
  const answersFrom = useRef(0);
  const toggleAnswers = () => {
    const next = !showAnswers;
    setShowAnswers(next);
    const pupils = sheet.pupil.length;
    if (next) {
      // on: the answers page of the page in view (whiteboard-ink.ts answersPageFor)
      const from = Math.min(at, pupils - 1);
      answersFrom.current = from;
      setIndex(pupils + answersPageFor(from, pupils, sheet.answers.length));
    } else {
      // off: back to the pupil's page it was opened from (or the page in view, when it is one)
      setIndex(at < pupils ? at : answersFrom.current);
    }
  };

  const toggleFull = () => {
    const d = ref.current;
    if (!d) return;
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    else if (typeof d.requestFullscreen === 'function') void d.requestFullscreen().catch(() => undefined);
  };
  const canFull = typeof document !== 'undefined' && !!document.fullscreenEnabled;

  const btn = 'inline-flex h-12 min-w-12 shrink-0 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold';
  const off = 'border-line-strong bg-white text-ink hover:bg-paper';
  const on = 'border-brand bg-brand text-white';
  const toolButton = (id: Tool, label: string, Icon: typeof Pen) => (
    <button type="button" onClick={() => setTool(id)} aria-pressed={tool === id} title={label} data-tool={id} className={`${btn} ${tool === id ? on : off}`}>
      <Icon className="h-5 w-5" aria-hidden />
      <span className="hidden xl:inline">{label}</span>
      <span className="sr-only xl:hidden">{label}</span>
    </button>
  );
  const arrow = 'pointer-events-auto inline-flex h-16 w-16 items-center justify-center rounded-full border border-line-strong bg-white/90 text-ink shadow-lg hover:bg-white disabled:opacity-30';

  return (
    <dialog
      ref={ref}
      onClose={closed}
      aria-labelledby={titleId}
      data-testid="whiteboard"
      className="m-0 h-[100dvh] max-h-none w-screen max-w-none overflow-hidden bg-slate-700 p-0 text-ink backdrop:bg-ink/80"
    >
      {open && (
        <div className="flex h-full flex-col">
          <div
            role="toolbar"
            aria-label="Unelte pentru tablă"
            className="flex flex-wrap items-center gap-1.5 border-b border-line bg-white px-2 py-1.5"
            style={{ paddingTop: 'max(0.375rem, env(safe-area-inset-top))', paddingLeft: 'max(0.5rem, env(safe-area-inset-left))', paddingRight: 'max(0.5rem, env(safe-area-inset-right))' }}
          >
            <h2 id={titleId} className="mr-1 min-w-0 shrink truncate text-base font-bold">
              Pe tablă
              <span className="font-semibold text-slate-600" data-testid="whiteboard-page">
                {' · '}
                {current?.answer ? `răspunsuri, pagina ${at - sheet.pupil.length + 1} din ${sheet.answers.length}` : `pagina ${at + 1} din ${sheet.pupil.length}`}
              </span>
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              {toolButton('pen', 'Pix', Pen)}
              {toolButton('marker', 'Marker', Highlighter)}
              {toolButton('eraser', 'Radieră', Eraser)}
              {toolButton('hand', 'Mână', Hand)}
              <div className="flex items-center gap-1" role="group" aria-label="Culoarea pixului">
                {PEN_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setColor(c.value);
                      setTool('pen');
                    }}
                    aria-pressed={tool === 'pen' && color === c.value}
                    aria-label={`Pix ${c.label.toLowerCase()}`}
                    title={c.label}
                    className={`h-10 w-10 shrink-0 rounded-full border-4 ${tool === 'pen' && color === c.value ? 'border-ink' : 'border-white ring-1 ring-line-strong'}`}
                    style={{ background: c.value }}
                  />
                ))}
              </div>
              <button type="button" onClick={clearPage} disabled={!hasInk} title="Șterge ce ai desenat pe pagina asta" data-testid="whiteboard-clear" className={`${btn} ${off} disabled:opacity-40`}>
                <Trash2 className="h-5 w-5" aria-hidden />
                <span className="hidden 2xl:inline">Șterge desenul</span>
                <span className="sr-only 2xl:hidden">Șterge desenul</span>
              </button>
            </div>
            <div className="ml-auto flex flex-wrap items-center gap-1.5">
              {sheet.answers.length > 0 && (
                <button type="button" onClick={toggleAnswers} aria-pressed={showAnswers} data-testid="whiteboard-answers" className={`${btn} ${showAnswers ? on : off}`}>
                  {showAnswers ? 'Ascunde răspunsurile' : 'Arată răspunsurile'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setMode((m) => (m === 'page' ? 'width' : 'page'))}
                aria-pressed={mode === 'width'}
                title={mode === 'page' ? 'Pagina cât tot ecranul în lățime' : 'Toată pagina pe ecran'}
                data-testid="whiteboard-zoom"
                className={`${btn} ${off}`}
              >
                {mode === 'page' ? <Expand className="h-5 w-5" aria-hidden /> : <Shrink className="h-5 w-5" aria-hidden />}
                <span className="hidden md:inline">{mode === 'page' ? 'Mărește' : 'Toată pagina'}</span>
                <span className="sr-only md:hidden">{mode === 'page' ? 'Mărește' : 'Toată pagina'}</span>
              </button>
              {canFull && (
                <button type="button" onClick={toggleFull} title={full ? 'Ieși din ecran complet' : 'Ecran complet'} className={`${btn} ${off}`}>
                  {full ? <Minimize className="h-5 w-5" aria-hidden /> : <Maximize className="h-5 w-5" aria-hidden />}
                  <span className="sr-only">{full ? 'Ieși din ecran complet' : 'Ecran complet'}</span>
                </button>
              )}
              <button type="button" onClick={() => ref.current?.close()} aria-label="Închide tabla" data-testid="whiteboard-close" className={`${btn} ${off}`}>
                <X className="h-5 w-5" aria-hidden />
                <span className="hidden sm:inline">Ieși</span>
              </button>
            </div>
          </div>
          <p className="bg-amber-50 px-3 py-1.5 text-center text-xs font-semibold text-amber-900 md:hidden">Vederea pe tablă e făcută pentru ecrane mari (tablă interactivă, proiector).</p>

          <div className="relative min-h-0 flex-1">
            <div ref={areaRef} className={`absolute inset-0 ${mode === 'width' ? 'overflow-y-auto' : 'overflow-hidden'} flex justify-center ${mode === 'page' ? 'items-center' : 'items-start'} p-4`}>
              {current && size.w > 0 && (
                <div className="relative shrink-0 bg-white shadow-2xl" style={{ width: size.w, height: size.h }} data-testid="whiteboard-sheet" data-answer={current.answer || undefined}>
                  <canvas ref={pageRef} className="absolute inset-0 block" style={{ width: size.w, height: size.h }} />
                  <canvas
                    ref={inkRef}
                    data-testid="whiteboard-ink"
                    className="absolute inset-0 block"
                    style={{ width: size.w, height: size.h, touchAction: tool === 'hand' ? (mode === 'width' ? 'pan-y' : 'none') : 'none', mixBlendMode: 'multiply', cursor: tool === 'hand' ? 'grab' : 'crosshair' }}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={finish}
                    onPointerCancel={finish}
                    onLostPointerCapture={finish}
                  />
                </div>
              )}
            </div>
            {count > 1 && (
              <div className="pointer-events-none absolute inset-x-0 bottom-4 flex items-center justify-between px-4 sm:inset-y-0 sm:bottom-auto">
                <button type="button" onClick={() => go(-1)} disabled={at === 0} aria-label="Pagina anterioară" data-testid="whiteboard-prev" className={arrow}>
                  <ChevronLeft className="h-8 w-8" aria-hidden />
                </button>
                <button type="button" onClick={() => go(1)} disabled={at >= count - 1} aria-label="Pagina următoare" data-testid="whiteboard-next" className={arrow}>
                  <ChevronRight className="h-8 w-8" aria-hidden />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
