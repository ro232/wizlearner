'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import {
  AlertTriangle,
  Bold,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Loader2,
  Redo2,
  RotateCcw,
  Trash2,
  Type,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { PageOps } from '@/lib/glyphs/types';
import { opsToSvg } from '@/lib/glyphs/backends/svg';
import { splitPage } from '@/lib/glyphs/backends/text-ops';
import {
  ADDED_TEXT_COLOR,
  TEXT_SIZES,
  addText,
  canRedo,
  canUndo,
  changeText,
  deleteText,
  editCount,
  editableTexts,
  exerciseEdited,
  removeAdded,
  sizeMm,
  textId,
  updateAdded,
  type AddedText,
  type TextSizeId,
} from '@/lib/editor/sheet-edits';
import { commitEdits, redoEdit, setDropAnswers, undoEdit, useSheetEdits } from '@/stores/sheet-edits-store';

/**
 * „Editează pe fișă”: the pages of the sheet, large, with their text laid over the drawing where the
 * PDF prints it. A tap on a text changes it in place (Enter or a tap elsewhere keeps the change, Esc
 * leaves it as it was); „Adaugă text” and a tap on the page put a new text there; „Șterge” takes the
 * chosen text away; „Anulează” / „Refă” step through the changes. Generic: it knows nothing of the
 * kind of sheet, only its pages (lib/editor/sheet-edits.ts).
 *
 * Exactness: the drawing is the page without its text (the very split the Word export makes), as
 * SVG; each text is an HTML element in the PDF's own font files (Nunito PDF, globals.css), with the
 * same size, weight, colour and alignment, its baseline placed where jsPDF puts it (baselineOf) by
 * measuring where the browser puts the baseline of that font.
 */

export type EditorDownload = 'download' | 'word';

interface SheetEditorProps {
  open: boolean;
  /** „Gata”: back to the generator, the edits kept. */
  onClose: () => void;
  /** The pages as generated (the edits are laid over them here). */
  pages: PageOps[];
  answerKey: boolean[];
  pageIndex: number;
  onPageChange: (index: number) => void;
  onDownload: (what: EditorDownload) => void;
  /** „Renunță la modificări”: the generator asks first. */
  onDiscard: () => void;
  busy: string | null;
  /** The number of pages the download has (without the answers pages when they are left out). */
  downloadCount: number;
}

type Sel = string; // 'o:<page>:<index>' (a text of the sheet) or 'a:<id>' (a new text)
const origSel = (page: number, index: number): Sel => `o:${page}:${index}`;
const addedSel = (id: string): Sel => `a:${id}`;

const ZOOMS = [1, 1.5, 2, 3];
const PAD = 16;
/** The widest the page is drawn at ×1 (px): large enough to read every text, small enough to see the page. */
const MAX_PAGE_PX = 920;
const FONT = "'Nunito PDF', 'Nunito', sans-serif";

/** Where the browser puts the baseline of a line of 'Nunito PDF' with line-height 1, in font sizes from its top. */
function measureBaseline(weight: number): number {
  const box = document.createElement('div');
  box.style.cssText = `position:absolute;left:-9999px;top:0;visibility:hidden;font:${weight} 100px ${FONT};line-height:1;white-space:pre;margin:0;padding:0;border:0;`;
  box.textContent = 'Hg';
  const mark = document.createElement('span');
  mark.style.cssText = 'display:inline-block;width:1px;height:0;vertical-align:baseline;margin:0;padding:0;border:0;';
  box.appendChild(mark);
  document.body.appendChild(box);
  const r = (mark.getBoundingClientRect().top - box.getBoundingClientRect().top) / 100;
  box.remove();
  return r;
}

function useEditorFont(open: boolean): { regular: number; bold: number } | null {
  const [ratio, setRatio] = useState<{ regular: number; bold: number } | null>(null);
  useEffect(() => {
    if (!open || ratio) return;
    let live = true;
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    const ready = fonts ? Promise.all([fonts.load(`400 20px ${FONT}`), fonts.load(`700 20px ${FONT}`)]) : Promise.resolve();
    ready
      .catch(() => undefined)
      .then(() => {
        if (live) setRatio({ regular: measureBaseline(400), bold: measureBaseline(700) });
      });
    return () => {
      live = false;
    };
  }, [open, ratio]);
  return ratio;
}

const newId = () => `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

interface ShownText {
  sel: Sel;
  text: string;
  x: number;
  baseline: number;
  size: number;
  bold: boolean;
  color: string;
  align: 'left' | 'center' | 'right';
  changed: boolean;
}

export function SheetEditor({ open, onClose, pages, answerKey, pageIndex, onPageChange, onDownload, onDiscard, busy, downloadCount }: SheetEditorProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const history = useSheetEdits((s) => s.history);
  const dropAnswers = useSheetEdits((s) => s.dropAnswers);
  const edits = history.present;
  const ratio = useEditorFont(open);

  const [placing, setPlacing] = useState(false);
  const [sizeId, setSizeId] = useState<TextSizeId>('normal');
  const [bold, setBold] = useState(false);
  const [selected, setSelected] = useState<Sel | null>(null);
  const [editing, setEditing] = useState<Sel | null>(null);
  const [draft, setDraft] = useState<AddedText | null>(null);
  const [zoom, setZoom] = useState(1);
  const [areaW, setAreaW] = useState(0);
  const [status, setStatus] = useState('');
  const editingRef = useRef<Sel | null>(null);
  editingRef.current = editing;
  const focusAfter = useRef<Sel | null>(null);
  const boxes = useRef(new Map<Sel, HTMLElement>());

  // open / close the native dialog (above the page, Esc handled below, focus back where it was)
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
  useEffect(
    () => () => {
      document.documentElement.style.removeProperty('overflow');
    },
    [],
  );
  const closed = () => {
    document.documentElement.style.removeProperty('overflow');
    setPlacing(false);
    setEditing(null);
    setSelected(null);
    setDraft(null);
    returnTo.current?.focus({ preventScroll: true });
  };

  // the room for the page (rotating a tablet changes it)
  useEffect(() => {
    const area = areaRef.current;
    if (!open || !area) return;
    const measure = () => setAreaW(area.clientWidth);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    return () => observer.disconnect();
  }, [open]);

  const count = pages.length;
  const index = Math.max(0, Math.min(pageIndex, count - 1));
  const page = pages[index];
  const fitW = Math.max(240, Math.min(MAX_PAGE_PX, areaW - 2 * PAD));
  const pxW = Math.round(fitW * zoom);
  const k = page ? pxW / page.width : 1;

  const svg = useMemo(() => {
    if (!open || !page) return '';
    const { picture } = splitPage(page);
    return opsToSvg(picture.ops, { x: 0, y: 0, w: page.width, h: page.height }, { background: '#ffffff', widthAttr: '100%', heightAttr: '100%' });
  }, [open, page]);
  const originals = useMemo(() => (open && page ? editableTexts(page) : []), [open, page]);

  const shown: ShownText[] = useMemo(() => {
    const out: ShownText[] = [];
    for (const t of originals) {
      const change = edits.texts[textId(index, t.index)];
      if (change?.deleted) continue;
      out.push({
        sel: origSel(index, t.index),
        text: change?.text ?? t.op.text,
        x: t.op.x,
        baseline: t.baseline,
        size: t.op.size,
        bold: t.op.weight === 'bold',
        color: t.op.fill,
        align: t.op.align ?? 'left',
        changed: change?.text !== undefined,
      });
    }
    for (const a of edits.added) {
      if (a.page !== index) continue;
      out.push({ sel: addedSel(a.id), text: a.text, x: a.x, baseline: a.y, size: a.size, bold: a.bold, color: a.color, align: 'left', changed: true });
    }
    if (draft && draft.page === index) out.push({ sel: addedSel(draft.id), text: '', x: draft.x, baseline: draft.y, size: draft.size, bold: draft.bold, color: draft.color, align: 'left', changed: true });
    return out;
  }, [originals, edits, index, draft]);

  const selectedAdded = selected?.startsWith('a:') ? edits.added.find((a) => addedSel(a.id) === selected) ?? null : null;
  const selectedExists = !!selected && shown.some((t) => t.sel === selected);
  const hasAnswers = answerKey.some(Boolean);
  const answersWarning = hasAnswers && exerciseEdited(edits, answerKey);
  const firstAnswers = answerKey.findIndex(Boolean);
  const n = editCount(edits);

  // a new page, another sheet: nothing chosen any more
  useEffect(() => {
    setSelected(null);
    setEditing(null);
    setDraft(null);
  }, [index, pages]);

  // after Enter / Esc the focus goes back to the text that was edited (keyboard users keep their place)
  useEffect(() => {
    if (editing || !focusAfter.current) return;
    const el = boxes.current.get(focusAfter.current);
    focusAfter.current = null;
    el?.focus({ preventScroll: true });
  }, [editing, shown]);

  const commitText = useCallback(
    (sel: Sel, text: string) => {
      setEditing(null);
      if (sel.startsWith('o:')) {
        const [, p, i] = sel.split(':');
        const orig = originals.find((t) => t.index === Number(i));
        if (!orig || Number(p) !== index) return;
        commitEdits(changeText(edits, index, orig.index, text, orig.op.text));
        if (!text.trim()) {
          setSelected(null);
          setStatus('Textul a fost șters. Îl poți aduce înapoi cu „Anulează”.');
        }
        return;
      }
      const id = sel.slice(2);
      if (draft && draft.id === id) {
        setDraft(null);
        if (text.trim()) {
          commitEdits(addText(edits, { ...draft, text }));
          setStatus('Text adăugat.');
        } else setSelected(null);
        return;
      }
      commitEdits(updateAdded(edits, id, { text }));
      if (!text.trim()) setSelected(null);
    },
    [originals, edits, index, draft],
  );

  const cancelText = (sel: Sel) => {
    setEditing(null);
    if (draft && sel === addedSel(draft.id)) {
      setDraft(null);
      setSelected(null);
    }
  };

  const remove = useCallback(() => {
    if (!selected) return;
    if (selected.startsWith('o:')) {
      const [, p, i] = selected.split(':');
      commitEdits(deleteText(edits, Number(p), Number(i)));
    } else if (draft && selected === addedSel(draft.id)) setDraft(null);
    else commitEdits(removeAdded(edits, selected.slice(2)));
    setSelected(null);
    setEditing(null);
    setStatus('Textul a fost șters. Îl poți aduce înapoi cu „Anulează”.');
  }, [selected, edits, draft]);

  const startEdit = (sel: Sel) => {
    setPlacing(false);
    setSelected(sel);
    setEditing(sel);
  };

  const onPageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!page) return;
    if (!placing) {
      if (e.target === e.currentTarget || (e.target as HTMLElement).closest('[data-editor-picture]')) {
        setSelected(null);
      }
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    const size = sizeMm(sizeId);
    const x = Math.max(1, Math.min(page.width - 6, (e.clientX - r.left) / k));
    // the tap is the middle of the new line's letters, at its start
    const y = Math.max(size, Math.min(page.height - 1, (e.clientY - r.top) / k + size * 0.35));
    const d: AddedText = { id: newId(), page: index, x, y, size, bold, color: ADDED_TEXT_COLOR, text: '' };
    setPlacing(false);
    setDraft(d);
    setSelected(addedSel(d.id));
    setEditing(addedSel(d.id));
  };

  const chooseSize = (id: TextSizeId) => {
    setSizeId(id);
    if (selectedAdded) commitEdits(updateAdded(edits, selectedAdded.id, { size: sizeMm(id) }));
    if (draft) setDraft({ ...draft, size: sizeMm(id) });
  };
  const toggleBold = () => {
    const next = selectedAdded ? !selectedAdded.bold : !bold;
    setBold(next);
    if (selectedAdded) commitEdits(updateAdded(edits, selectedAdded.id, { bold: next }));
    if (draft) setDraft({ ...draft, bold: next });
  };
  const activeSize = selectedAdded ? TEXT_SIZES.find((s) => Math.abs(s.size - selectedAdded.size) < 0.01)?.id ?? sizeId : sizeId;
  const activeBold = selectedAdded ? selectedAdded.bold : bold;

  // Ctrl/⌘+Z, Ctrl/⌘+Shift+Z / Ctrl+Y, Delete on the chosen text (not while a text is being typed)
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (editingRef.current) return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) redoEdit();
        else undoEdit();
      } else if (mod && key === 'y') {
        e.preventDefault();
        redoEdit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const go = (to: number) => onPageChange(Math.max(0, Math.min(count - 1, to)));
  const zoomIndex = ZOOMS.indexOf(zoom);

  const tool = 'inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 text-sm font-semibold disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
  const plain = `${tool} border-line-strong bg-white text-ink hover:bg-paper`;
  const pressed = `${tool} border-brand bg-brand text-white`;
  const navButton = 'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line-strong bg-white disabled:opacity-40';
  // a click on a tool must not first end the typing by moving the focus away… except that it should:
  // the change being typed is kept (blur commits it) before the tool acts.

  return (
    <dialog
      ref={ref}
      onClose={closed}
      onCancel={(e) => {
        e.preventDefault();
        if (editingRef.current) return;
        if (placing) return setPlacing(false);
        onClose();
      }}
      aria-labelledby="editor-titlu"
      data-testid="sheet-editor"
      className="m-0 h-[100dvh] max-h-none w-screen max-w-none overflow-hidden bg-paper p-0 text-ink backdrop:bg-ink/60"
    >
      {open && (
        <div className="flex h-full flex-col">
          <div
            className="flex items-center gap-2 border-b border-line bg-white px-3 py-2"
            style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top))', paddingLeft: 'max(0.75rem, env(safe-area-inset-left))', paddingRight: 'max(0.75rem, env(safe-area-inset-right))' }}
          >
            <h2 id="editor-titlu" className="min-w-0 flex-1 truncate font-bold">
              Editează pe fișă
              <span className="font-semibold text-slate-600" data-testid="editor-count">
                {n ? ` · ${n === 1 ? 'o modificare' : n < 20 ? `${n} modificări` : `${n} de modificări`}` : ''}
              </span>
            </h2>
            <button type="button" onClick={onClose} data-testid="editor-done" className={`${tool} border-brand bg-brand px-4 text-white hover:bg-brand-hover`}>
              <Check className="h-5 w-5" aria-hidden />
              Gata
            </button>
          </div>

          {/* the tools: on a phone they wrap onto two rows (every tool in view, none hidden off the edge); one row from a tablet up */}
          <div role="toolbar" aria-label="Unelte" className="flex flex-wrap items-center gap-2 border-b border-line bg-white px-3 py-2 md:flex-nowrap md:overflow-x-auto [scrollbar-width:thin]">
            <button type="button" onClick={() => setPlacing((p) => !p)} aria-pressed={placing} className={placing ? pressed : plain} data-testid="editor-add">
              <Type className="h-5 w-5" aria-hidden />
              Adaugă text
            </button>
            <div role="group" aria-label="Mărimea textului nou" className="flex shrink-0 overflow-hidden rounded-xl border border-line-strong">
              {TEXT_SIZES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => chooseSize(s.id)}
                  aria-pressed={activeSize === s.id}
                  className={`h-11 min-w-11 px-2.5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand ${activeSize === s.id ? 'bg-ink text-white' : 'bg-white text-ink hover:bg-paper'}`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <button type="button" onClick={toggleBold} aria-pressed={activeBold} aria-label="Text îngroșat" title="Text îngroșat" className={`${activeBold ? pressed : plain} w-11 px-0`}>
              <Bold className="h-5 w-5" aria-hidden />
            </button>
            <span aria-hidden className="mx-1 h-6 w-px shrink-0 bg-line-strong" />
            {/* the labels that do not fit a tablet or a phone are read out (aria-label) and shown on hover (title) */}
            <button type="button" onClick={remove} disabled={!selectedExists && !editing} aria-label="Șterge textul ales" title="Șterge textul ales" className={`${plain} min-w-11`} data-testid="editor-delete">
              <Trash2 className="h-5 w-5" aria-hidden />
              <span className="hidden sm:inline">Șterge</span>
            </button>
            <button type="button" onClick={undoEdit} disabled={!canUndo(history)} aria-label="Anulează" title="Anulează (Ctrl+Z)" className={`${plain} min-w-11`} data-testid="editor-undo">
              <Undo2 className="h-5 w-5" aria-hidden />
              <span className="hidden xl:inline">Anulează</span>
            </button>
            <button type="button" onClick={redoEdit} disabled={!canRedo(history)} aria-label="Refă" title="Refă (Ctrl+Y)" className={`${plain} min-w-11`} data-testid="editor-redo">
              <Redo2 className="h-5 w-5" aria-hidden />
              <span className="hidden xl:inline">Refă</span>
            </button>
            <button type="button" onClick={onDiscard} disabled={!n} aria-label="Renunță la modificări" title="Renunță la toate modificările" className={`${plain} min-w-11`} data-testid="editor-discard">
              <RotateCcw className="h-5 w-5" aria-hidden />
              <span className="hidden xl:inline">Renunță la modificări</span>
            </button>
            <span aria-hidden className="mx-1 h-6 w-px shrink-0 bg-line-strong" />
            <button type="button" onClick={() => setZoom(ZOOMS[Math.max(0, zoomIndex - 1)])} disabled={zoomIndex <= 0} aria-label="Micșorează pagina" className={`${plain} w-11 px-0`}>
              <ZoomOut className="h-5 w-5" aria-hidden />
            </button>
            <span className="w-12 shrink-0 text-center text-sm font-semibold tabular-nums text-slate-700" aria-live="polite">
              {Math.round(zoom * 100)}%
            </span>
            <button type="button" onClick={() => setZoom(ZOOMS[Math.min(ZOOMS.length - 1, zoomIndex + 1)])} disabled={zoomIndex >= ZOOMS.length - 1} aria-label="Mărește pagina" className={`${plain} w-11 px-0`}>
              <ZoomIn className="h-5 w-5" aria-hidden />
            </button>
          </div>

          {(answersWarning || placing) && (
            <div className="space-y-2 border-b border-line bg-white px-3 py-2 text-sm">
              {placing && (
                <p className="font-semibold text-blue-800" role="status">
                  Atinge pagina acolo unde vrei textul nou.
                </p>
              )}
              {answersWarning && (
                <div data-testid="editor-answers-warning" className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-amber-950">
                  <AlertTriangle className="h-5 w-5 shrink-0 text-amber-700" aria-hidden />
                  <p className="min-w-0 flex-1 font-semibold">Ai modificat fișa: verifică pagina cu răspunsuri</p>
                  {firstAnswers >= 0 && index !== firstAnswers && !dropAnswers && (
                    <button type="button" onClick={() => go(firstAnswers)} className="min-h-11 rounded-xl border border-amber-400 bg-white px-3 font-semibold hover:bg-amber-100">
                      Editează răspunsurile
                    </button>
                  )}
                  <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-semibold">
                    <input type="checkbox" className="h-5 w-5 accent-brand" checked={!dropAnswers} onChange={(e) => setDropAnswers(!e.target.checked)} data-testid="editor-keep-answers" />
                    Descarcă și pagina cu răspunsuri
                  </label>
                </div>
              )}
            </div>
          )}

          <div ref={areaRef} className="desk relative min-h-0 flex-1 overflow-auto overscroll-contain" style={{ touchAction: 'pan-x pan-y pinch-zoom' }}>
            <div className="flex min-h-full w-max min-w-full" style={{ padding: PAD }}>
              {page && areaW > 0 && (
                <div
                  className={`relative mx-auto shrink-0 self-start bg-white shadow-lg ring-1 ring-line ${placing ? 'cursor-crosshair' : ''}`}
                  style={{ width: pxW, height: Math.round(page.height * k) }}
                  onClick={onPageClick}
                  data-testid="editor-page"
                  data-page={index}
                  role="group"
                  aria-label={`Pagina ${index + 1} din ${count}${answerKey[index] ? ', pagina cu răspunsuri' : ''}`}
                >
                  <div data-editor-picture aria-hidden className="absolute inset-0 [&>svg]:block [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
                  {ratio &&
                    shown.map((t) =>
                      editing === t.sel ? (
                        <EditBox key={`e:${t.sel}`} t={t} k={k} ratio={t.bold ? ratio.bold : ratio.regular} onCommit={(text) => commitText(t.sel, text)} onCancel={() => cancelText(t.sel)} onKeyboardEnd={() => (focusAfter.current = t.sel)} />
                      ) : (
                        <span
                          key={t.sel}
                          ref={(el) => {
                            if (el) boxes.current.set(t.sel, el);
                            else boxes.current.delete(t.sel);
                          }}
                          role="button"
                          tabIndex={0}
                          data-text={t.sel}
                          data-changed={t.changed || undefined}
                          aria-label={`${t.text} — schimbă textul`}
                          aria-pressed={selected === t.sel}
                          onClick={(e) => {
                            if (placing) return; // the tap places the new text (the page handles it)
                            e.stopPropagation();
                            startEdit(t.sel);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ' || e.key === 'F2') {
                              e.preventDefault();
                              startEdit(t.sel);
                            } else if (e.key === 'Delete' || e.key === 'Backspace') {
                              e.preventDefault();
                              setSelected(t.sel);
                              if (t.sel.startsWith('o:')) {
                                const [, p, i] = t.sel.split(':');
                                commitEdits(deleteText(edits, Number(p), Number(i)));
                              } else commitEdits(removeAdded(edits, t.sel.slice(2)));
                              setSelected(null);
                              setStatus('Textul a fost șters. Îl poți aduce înapoi cu „Anulează”.');
                            }
                          }}
                          onFocus={() => setSelected(t.sel)}
                          className={`cursor-text rounded-[2px] outline-none before:absolute before:-inset-x-1.5 before:-inset-y-2 before:content-[''] hover:shadow-[0_0_0_1px_rgba(37,99,235,0.6)] focus-visible:shadow-[0_0_0_2px_rgb(37,99,235)] ${
                            selected === t.sel ? 'shadow-[0_0_0_2px_rgb(37,99,235)]' : ''
                          } ${t.changed ? 'bg-amber-200/40' : ''}`}
                          style={textStyle(t, k, t.bold ? ratio.bold : ratio.regular)}
                        >
                          {t.text}
                        </span>
                      ),
                    )}
                </div>
              )}
              {!ratio && (
                <p className="m-auto flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Se pregătește fișa…
                </p>
              )}
            </div>
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-white px-3 py-2"
            style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))', paddingLeft: 'max(0.75rem, env(safe-area-inset-left))', paddingRight: 'max(0.75rem, env(safe-area-inset-right))' }}
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              {count > 1 && (
                <button type="button" onClick={() => go(index - 1)} disabled={index === 0} className={navButton} aria-label="Pagina anterioară">
                  <ChevronLeft className="h-5 w-5" aria-hidden />
                </button>
              )}
              <span aria-live="polite" data-testid="editor-page-label">
                Pagina {index + 1} din {count}
                {answerKey[index] ? <span className="hidden sm:inline"> · răspunsuri</span> : null}
              </span>
              {count > 1 && (
                <button type="button" onClick={() => go(index + 1)} disabled={index >= count - 1} className={navButton} aria-label="Pagina următoare">
                  <ChevronRight className="h-5 w-5" aria-hidden />
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onDownload('word')}
                disabled={busy !== null}
                aria-label="Descarcă Word (text editabil)"
                data-testid="editor-word"
                className={`${plain} px-3`}
              >
                {busy === 'word' ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <FileText className="h-5 w-5" aria-hidden />}
                Word
              </button>
              <button
                type="button"
                onClick={() => onDownload('download')}
                disabled={busy !== null}
                data-testid="editor-pdf"
                className={`${tool} border-brand bg-brand px-4 text-white hover:bg-brand-hover`}
              >
                {busy === 'download' ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Download className="h-5 w-5" aria-hidden />}
                <span className="sm:hidden">PDF</span>
                <span className="hidden sm:inline">Descarcă PDF{downloadCount > 1 ? ` (${downloadCount} pag.)` : ''}</span>
              </button>
            </div>
          </div>
          <p className="sr-only" aria-live="polite">
            {status}
          </p>
        </div>
      )}
    </dialog>
  );
}

function textStyle(t: ShownText, k: number, ratio: number): CSSProperties {
  return {
    position: 'absolute',
    left: t.x * k,
    top: (t.baseline - ratio * t.size) * k,
    fontFamily: FONT,
    fontWeight: t.bold ? 700 : 400,
    fontSize: t.size * k,
    lineHeight: 1,
    color: t.color,
    whiteSpace: 'pre',
    fontKerning: 'none',
    fontVariantLigatures: 'none',
    fontSynthesis: 'none',
    letterSpacing: 0,
    padding: 0,
    margin: 0,
    transform: t.align === 'center' ? 'translateX(-50%)' : t.align === 'right' ? 'translateX(-100%)' : undefined,
  };
}

interface EditBoxProps {
  t: ShownText;
  k: number;
  ratio: number;
  onCommit: (text: string) => void;
  onCancel: () => void;
  onKeyboardEnd: () => void;
}

/** The text being typed: in place, in the same font and size; Enter or leaving it keeps it, Esc does not. */
function EditBox({ t, k, ratio, onCommit, onCancel, onKeyboardEnd }: EditBoxProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const done = useRef(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.textContent = t.text;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    // all of it chosen: typing replaces the text (a number is changed with one tap and the new digits)
    const range = document.createRange();
    range.selectNodeContents(el);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    // the text was handed once, when the box opened: what is typed belongs to the box from here on
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const finish = (keep: boolean) => {
    if (done.current) return;
    done.current = true;
    if (keep) onCommit(ref.current?.textContent ?? '');
    else onCancel();
  };
  const onKeyDown = (e: ReactKeyboardEvent<HTMLSpanElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onKeyboardEnd();
      finish(true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onKeyboardEnd();
      finish(false);
    }
  };
  return (
    <span
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-label="Textul de pe fișă"
      aria-multiline={false}
      spellCheck={false}
      autoCorrect="off"
      autoCapitalize="off"
      data-editing
      data-placeholder="Scrie aici"
      onKeyDown={onKeyDown}
      onBlur={() => finish(true)}
      onClick={(e) => e.stopPropagation()}
      onPaste={(e) => {
        e.preventDefault();
        const text = e.clipboardData.getData('text/plain').replace(/[\r\n]+/g, ' ');
        document.execCommand('insertText', false, text);
      }}
      className="z-10 min-w-[0.6em] cursor-text rounded-[2px] bg-white outline-none shadow-[0_0_0_2px_rgb(37,99,235)] empty:before:text-slate-400 empty:before:content-[attr(data-placeholder)]"
      style={textStyle(t, k, ratio)}
    />
  );
}
