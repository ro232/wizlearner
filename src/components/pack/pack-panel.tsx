'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, Download, Loader2, Package, PencilLine, Trash2, User, Users, X } from 'lucide-react';
import { hydratePackStore, usePackStore, type PackItem } from '@/stores/pack-store';
import { closePack } from '@/stores/pack-ui';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { useDownload } from '@/hooks/use-download';
import { DownloadError } from '@/components/worksheet/download-error';
import { copii, countOf, pagini } from '@/components/worksheet/plural';
import { downloadPagesPdf } from '@/lib/pdf/actions';
import { parseNameList } from '@/lib/worksheet/group';
import { FREE_GROUP_LIMIT, groupSheetCount } from '@/lib/access';
import { BRAND_NAME } from '@/lib/brand';
import { track } from '@/lib/analytics';
import { cn } from '@/lib/utils';
import { withIcons } from '@/lib/hints/icons';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const fiseIn = (n: number) => countOf(n, 'fișă', 'fișe');

const iconBtn =
  'shrink-0 w-11 h-11 rounded-xl border border-line-strong bg-white text-ink inline-flex items-center justify-center hover:bg-paper disabled:opacity-35 disabled:hover:bg-white';

/**
 * „Pachetul meu”: the sheets put aside in the generator, downloaded as ONE PDF in the order chosen
 * here, with one child's name on every sheet, or once per child of a pasted list („Pentru toată grupa”).
 * A real dialog (focus kept inside, Escape and a click outside close it, focus goes back);
 * a drawer on the right on a computer, the whole screen on a phone.
 * Loaded only when it is opened: it brings the page builder with it.
 */
export default function PackPanel() {
  const items = usePackStore((s) => s.items);
  const childName = usePackStore((s) => s.childName);
  const tier = useWorksheetStore((s) => s.tier);
  const { move, remove, clear, setChildName } = usePackStore.getState();
  const router = useRouter();
  const pathname = usePathname();
  const { busy, error, run } = useDownload();
  const [group, setGroup] = useState(false);
  const [namesText, setNamesText] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const close = closePack;
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(hydratePackStore, []);
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    panel?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab' || !panel) return;
      const list = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
      if (!list.length) return e.preventDefault();
      const first = list[0];
      const last = list[list.length - 1];
      const active = document.activeElement;
      if (!panel.contains(active) || active === panel) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = overflow;
      if (opener && document.contains(opener)) opener.focus();
    };
  }, []);

  const total = items.reduce((n, i) => n + i.pages, 0);
  const list = useMemo(() => parseNameList(namesText), [namesText]);
  const children = group ? groupSheetCount(tier, list.names.length) : 1;
  const overFree = group && children < list.names.length;
  const pagesOut = total * children;
  // pages of different sizes (A4 and A5, portrait and landscape) keep their own size in the PDF
  // answers pages (math, games, an evaluation) are part of each sheet: in a group they come with every copy
  const withAnswers = items.some((i) => i.config.mathAnswers || (i.config.evaluation && i.config.evaluationAnswers !== false));
  const mixedPaper = new Set(items.map((i) => `${i.config.pageSize}:${i.config.orientation}`)).size > 1;

  const openInGenerator = (item: PackItem) => {
    // the generator's own name stays (the item has none)
    const { childName: name } = useWorksheetStore.getState().config;
    useWorksheetStore.setState({ config: { ...item.config, childName: name } });
    close();
    if (pathname !== '/generator') router.push('/generator');
  };

  const download = () => {
    if (!items.length || (group && !list.names.length)) return;
    void run('download', async () => {
      const { buildPackPages } = await import('@/lib/pack/assemble');
      const names = group ? list.names.slice(0, children) : childName.trim() ? [childName.trim()] : [];
      const { pages } = await withIcons(() => buildPackPages(items.map((i) => i.config), tier, names));
      if (!pages.length) throw new Error('The pack has no pages');
      track('pack_download', { items: items.length, pages: pages.length, group });
      const date = new Date().toISOString().split('T')[0];
      const who = group ? 'grupa' : childName.trim().replace(/\s+/g, '-');
      await downloadPagesPdf(pages, `${BRAND_NAME}-pachet${who ? `-${who}` : ''}-${date}.pdf`);
      return group ? `Pachetul e descărcat: ${copii(names.length)}, ${pagini(pages.length)}.` : `Pachetul e descărcat, ${pagini(pages.length)}.`;
    });
  };

  const label = group
    ? list.names.length
      ? `Descarcă pentru ${copii(children)} (${pagini(pagesOut)})`
      : 'Scrie numele copiilor'
    : `Descarcă pachetul (${pagini(total)})`;

  return (
    <div className="fixed inset-0 z-[70] flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={close} aria-hidden data-pack-backdrop />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pack-title"
        tabIndex={-1}
        data-pack-panel
        className="relative w-full sm:max-w-[460px] h-[100dvh] bg-paper sm:border-l border-line shadow-2xl flex flex-col focus:outline-none"
      >
        <header className="flex items-center gap-3 px-4 sm:px-5 h-16 border-b border-line bg-white shrink-0">
          <Package className="w-5 h-5 text-brand shrink-0" aria-hidden />
          <h2 id="pack-title" className="flex-1 min-w-0 text-lg font-bold text-ink">
            Pachetul meu <span className="font-semibold text-slate-600 text-base">· {fiseIn(items.length)}</span>
          </h2>
          <button type="button" onClick={close} aria-label="Închide" className="w-11 h-11 -mr-2 rounded-full flex items-center justify-center text-slate-600 hover:text-ink hover:bg-slate-100">
            <X className="w-5 h-5" aria-hidden />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-5 py-4 space-y-4">
          {!items.length ? (
            <div className="rounded-2xl border border-dashed border-line-strong bg-white p-5 text-center">
              <p className="font-semibold text-ink">Pachetul e gol.</p>
              <p className="mt-1 text-sm text-slate-600">În generator, fă o fișă și apasă „Adaugă în pachet”. Pui așa mai multe fișe (litere, adunări, un joc, o evaluare) într-un singur PDF.</p>
            </div>
          ) : (
            <>
              <p className="text-sm text-slate-600">Fișele intră în PDF în ordinea de mai jos. Le muți cu săgețile.</p>
              <ol className="space-y-2" data-pack-items>
                {items.map((item, i) => (
                  <li key={item.id} data-pack-item className="rounded-xl border border-line bg-white p-3">
                    <div className="flex items-start gap-3">
                      <span aria-hidden className="shrink-0 w-7 h-7 rounded-full bg-brand-soft text-brand text-sm font-bold flex items-center justify-center">{i + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-ink leading-snug break-words" data-pack-title>{item.title}</p>
                        <p className="text-sm text-slate-600">{pagini(item.pages)}</p>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <button type="button" className={iconBtn} onClick={() => move(item.id, -1)} disabled={i === 0} aria-label={`Mută mai sus: ${item.title}`} title="Mută mai sus">
                        <ArrowUp className="w-5 h-5" aria-hidden />
                      </button>
                      <button type="button" className={iconBtn} onClick={() => move(item.id, 1)} disabled={i === items.length - 1} aria-label={`Mută mai jos: ${item.title}`} title="Mută mai jos">
                        <ArrowDown className="w-5 h-5" aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => openInGenerator(item)}
                        aria-label={`Deschide în generator: ${item.title}`}
                        className="min-w-0 flex-1 h-11 px-3 rounded-xl border border-line-strong bg-white text-sm font-semibold text-ink inline-flex items-center justify-center gap-1.5 hover:bg-paper"
                      >
                        <PencilLine className="w-4 h-4 shrink-0" aria-hidden />
                        <span className="truncate sm:hidden">Deschide</span>
                        <span className="truncate hidden sm:inline">Deschide în generator</span>
                      </button>
                      <button type="button" className={cn(iconBtn, 'text-red-700')} onClick={() => remove(item.id)} aria-label={`Scoate din pachet: ${item.title}`} title="Scoate din pachet">
                        <Trash2 className="w-5 h-5" aria-hidden />
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="text-sm font-semibold text-ink" data-pack-total>
                Total: {pagini(total)}
                {mixedPaper && <span className="block font-normal text-slate-600">Fișele au mărimi de hârtie diferite: fiecare pagină își păstrează mărimea.</span>}
              </p>

              <fieldset className="space-y-3">
                <legend className="text-sm font-semibold text-ink mb-2">Pentru cine</legend>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Pentru cine">
                  {[
                    { on: false, text: 'Un copil', Icon: User },
                    { on: true, text: 'Pentru toată grupa', Icon: Users },
                  ].map(({ on, text, Icon }) => (
                    <button
                      key={text}
                      type="button"
                      role="radio"
                      aria-checked={group === on}
                      onClick={() => setGroup(on)}
                      className={cn(
                        'min-h-12 px-2 rounded-xl border text-sm font-semibold inline-flex items-center justify-center gap-2',
                        group === on ? 'border-brand bg-brand-soft text-brand' : 'border-line-strong bg-white text-ink hover:bg-paper',
                      )}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden /> {text}
                    </button>
                  ))}
                </div>
                {!group ? (
                  <div>
                    <label htmlFor="pack-child" className="block text-sm font-semibold text-ink">Numele copilului</label>
                    <input
                      id="pack-child"
                      value={childName}
                      onChange={(e) => setChildName(e.target.value)}
                      placeholder="Opțional: apare pe fiecare fișă"
                      autoComplete="off"
                      maxLength={80}
                      className="mt-1 w-full h-12 px-3 rounded-xl border border-line-strong bg-white text-[16px] text-ink placeholder:text-slate-500"
                    />
                    <p className="mt-1 text-xs text-slate-600">Numele rămâne doar în acest browser.</p>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="pack-names" className="block text-sm font-semibold text-ink">Numele copiilor</label>
                    <textarea
                      id="pack-names"
                      value={namesText}
                      onChange={(e) => setNamesText(e.target.value)}
                      rows={5}
                      placeholder={'Câte un nume pe rând, sau lipește lista din catalog:\nAna\nMihai\nIoana'}
                      className="mt-1 w-full px-3 py-2 rounded-xl border border-line-strong bg-white text-[16px] text-ink placeholder:text-slate-500"
                    />
                    <p className="mt-1 text-xs text-slate-600" aria-live="polite" data-pack-group-count>
                      {list.names.length
                        ? `${copii(list.names.length)} · fiecare primește tot pachetul, cu numele pe fiecare fișă.`
                        : 'Fiecare copil primește tot pachetul, cu numele lui pe fiecare fișă.'}{' '}
                      Lista nu se păstrează.
                    </p>
                    {withAnswers && (
                      <p className="mt-1 text-xs text-slate-600">Paginile cu răspunsuri vin cu fiecare copil. Le poți scoate din fișă („Deschide în generator”).</p>
                    )}
                    {overFree && (
                      <p className="mt-2 rounded-lg bg-pencil/30 px-3 py-2 text-sm text-ink">
                        Gratuit descarci pachetul pentru primii {FREE_GROUP_LIMIT} copii din listă.
                      </p>
                    )}
                  </div>
                )}
              </fieldset>
            </>
          )}
        </div>

        {items.length > 0 && (
          <footer className="shrink-0 border-t border-line bg-white px-4 sm:px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] space-y-2">
            <DownloadError message={error} />
            <button
              type="button"
              onClick={download}
              disabled={busy !== null || (group && !list.names.length)}
              data-btn="primary"
              className="w-full min-h-12 px-3 rounded-xl text-base font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {busy ? <Loader2 className="w-5 h-5 animate-spin" aria-hidden /> : <Download className="w-5 h-5 shrink-0" aria-hidden />}
              {busy ? 'Se pregătește…' : label}
            </button>
            <div className="flex justify-center">
              {confirmClear ? (
                <span className="inline-flex items-center gap-2 text-sm">
                  <span className="text-slate-700">Scoți toate fișele?</span>
                  <button type="button" onClick={() => { clear(); setConfirmClear(false); }} className="min-h-11 px-3 rounded-lg font-semibold text-red-700 hover:bg-red-50">Da, golește</button>
                  <button type="button" onClick={() => setConfirmClear(false)} className="min-h-11 px-3 rounded-lg font-semibold text-ink hover:bg-paper">Nu</button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirmClear(true)} className="min-h-11 px-3 rounded-lg text-sm font-semibold text-slate-700 hover:bg-paper">Golește pachetul</button>
              )}
            </div>
          </footer>
        )}
      </div>
    </div>
  );
}
