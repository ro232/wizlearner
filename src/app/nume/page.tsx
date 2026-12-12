'use client';

import { ForeignLettersNote } from '@/components/worksheet/foreign-letters-note';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Download, FileText, Printer, UserRound } from 'lucide-react';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { Button } from '@/components/ui/button';
import { WorksheetPreview } from '@/components/worksheet/worksheet-preview';
import { PagesPreview } from '@/components/worksheet/pages-preview';
import { PaywallModal } from '@/components/worksheet/paywall-modal';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { buildNameBookPages } from '@/lib/worksheet/name-book';
import type { LetterMode, Script, WorksheetConfig } from '@/types';
import { nameSheetConfig } from '@/lib/name-sheet';
import { readNamePrefill } from '@/lib/name-prefill';
import { downloadPagesPdf, generateWorksheetPDF, printWorksheetPDF } from '@/lib/pdf/actions';
import { logDownload, takeProject } from '@/lib/projects';
import { SaveProjectButton } from '@/components/projects/save-project-button';
import { sanitizeNameProject } from '@/components/projects/sanitize-project';
import { DownloadError } from '@/components/worksheet/download-error';
import { pagini } from '@/components/worksheet/plural';
import { useDownload } from '@/hooks/use-download';
import { useTypedBeforeHydration } from '@/hooks/use-typed-before-hydration';
import { useWithIcons } from '@/hooks/use-icons';
import { withIcons } from '@/lib/hints/icons';
import type { PageOps } from '@/lib/glyphs/types';

/**
 * The name sheet: one child's name, traced over a whole page. It is free on purpose:
 * it is what most parents look for first, and it shows the quality of the sheets.
 * (Sheets for a whole group of children are the paid feature, see /grupa.)
 */
const NO_PAGES: PageOps[] = [];

export default function NameSheetPage() {
  const [name, setName] = useState('');
  const [mode, setMode] = useState<LetterMode>('paired');
  const [script, setScript] = useState<Script>('print');
  const [withLetters, setWithLetters] = useState(true);
  const { busy: busyWith, error, run: runDownload } = useDownload<'download' | 'print'>();
  const busy = busyWith !== null;
  const [kind, setKind] = useState<'sheet' | 'book'>('sheet');
  const [showPaywall, setShowPaywall] = useState(false);
  const tier = useWorksheetStore((s) => s.tier);
  // reopened from the account: a saved name workbook, or settings from the history (without the name)
  useEffect(() => {
    const p = sanitizeNameProject(takeProject<unknown>('name-book'));
    if (!p) return;
    if (p.name) setName(p.name);
    setMode(p.mode);
    setScript(p.script);
    setKind(p.kind);
  }, []);
  // „Mai multe opțiuni →” from the home page's demo: the name comes in the address fragment
  // (/nume#nume=Maria, never sent to the server). Taken once, then removed from the address.
  useEffect(() => {
    const prefill = readNamePrefill(window.location.hash);
    if (/nume=/.test(window.location.hash)) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    if (prefill) setName(prefill);
  }, []);
  const nameRef = useRef<HTMLInputElement>(null);
  useTypedBeforeHydration(nameRef, setName);
  const buildBook = () => (kind === 'book' ? buildNameBookPages(name || 'Ana', script) : NO_PAGES);
  // with their pictures (fetched first when they are not here yet: hints/icons.ts)
  const bookPages = useWithIcons(buildBook, [kind, name, script]).value ?? NO_PAGES;

  const sheet = useMemo<WorksheetConfig>(() => nameSheetConfig({ name, mode, script, withLetters }), [name, mode, script, withLetters]);
  const empty = !name.trim();

  const run = (what: 'download' | 'print') => {
    // The whole workbook is part of the full plan; the single sheet stays free.
    if (kind === 'book' && tier === 'free') return setShowPaywall(true);
    void runDownload(what, async () => {
      if (kind === 'book') {
        const bookPages = await withIcons(buildBook);
        await downloadPagesPdf(bookPages, `caietul-lui-${name.trim().toLowerCase().replace(/\s+/g, '-')}.pdf`);
        // the history keeps how it was made, not the child's name
        void logDownload('name-book', 'Caietul cu numele', { mode, script, kind: 'book' }, bookPages.length);
        return `Caietul lui ${name.trim()} e gata: ${pagini(bookPages.length)}.`;
      }
      if (what === 'print') return printWorksheetPDF(sheet, 'full');
      await generateWorksheetPDF(sheet, 'full');
      return `Fișa cu numele ${name.trim()} e descărcată.`;
    });
  };

  return (
    <div className="min-h-screen bg-white">
      <PaywallModal isOpen={showPaywall} onClose={() => setShowPaywall(false)} />
      <Navbar />
      <main className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-2 gap-8 [&>*]:min-w-0">
        <section className="space-y-6">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900">Fișa cu numele copilului</h1>
            <p className="mt-2 text-slate-600">Scrie numele și descarcă o pagină de exersat, gratuit, sau un caiet întreg cu numele lui: copertă, câte o pagină pentru fiecare literă, numele în trei feluri, un joc și diplomă.</p>
          </div>

          <div className="bg-white rounded-2xl border border-line p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Ce descarci">
              {([
                ['sheet', FileText, 'O fișă', 'gratuit'],
                ['book', BookOpen, 'Caietul cu numele', 'copertă, fiecare literă, diplomă'],
              ] as const).map(([k, Icon, title, sub]) => (
                <button key={k} type="button" onClick={() => setKind(k)} aria-pressed={kind === k}
                  className={`p-3 rounded-xl border text-left ${kind === k ? 'border-brand bg-brand-soft' : 'border-slate-300 bg-white hover:border-brand'}`}>
                  <Icon className="w-5 h-5 text-pen" aria-hidden />
                  <div className="mt-1 font-bold text-ink">{title}</div>
                  <div className="text-xs text-slate-600">{sub}</div>
                </button>
              ))}
            </div>
            <div>
              <label htmlFor="name" className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                <UserRound className="w-3.5 h-3.5" aria-hidden /> Numele
              </label>
              <input ref={nameRef} id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="ex. Ștefan" autoComplete="off" maxLength={28}
                className="w-full px-4 py-3 border border-slate-300 rounded-xl text-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <ForeignLettersNote text={name} className="mt-2" />
            </div>
            <div>
              <span className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">Cum scriem</span>
              <div className="grid grid-cols-3 gap-2">
                {([['uppercase', 'ȘTEFAN', 'litere mari'], ['paired', 'Ștefan', 'prima mare'], ['lowercase', 'ștefan', 'litere mici']] as const).map(([m, sample, sub]) => (
                  <button key={m} type="button" onClick={() => setMode(m)} aria-pressed={mode === m}
                    className={`p-2 rounded-lg border text-center ${mode === m ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-700 hover:border-slate-300'}`}>
                    <div className="text-sm font-bold">{sample}</div>
                    <div className="text-[11px] text-slate-500">{sub}</div>
                  </button>
                ))}
              </div>
            </div>
            {(
              <div>
                <span className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">Litere</span>
                <div className="grid grid-cols-2 gap-2">
                  {([['print', 'de tipar', 'grădiniță, pregătitoare'], ['cursive', 'de mână', 'clasa I, scris legat']] as const).map(([v, label, sub]) => (
                    <button key={v} type="button" onClick={() => setScript(v)} aria-pressed={script === v}
                      className={`p-2 rounded-lg border text-center ${script === v ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-700 hover:border-slate-300'}`}>
                      <div className={`text-sm font-bold ${v === 'cursive' ? 'italic' : ''}`}>{label}</div>
                      <div className="text-[11px] text-slate-500">{sub}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {kind === 'sheet' && mode !== 'paired' && (
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={withLetters} onChange={() => setWithLetters((v) => !v)} className="w-4 h-4" />
                <span className="text-sm text-slate-700">Întâi literele din nume, câte una pe rând</span>
              </label>
            )}
            <DownloadError message={error} />
            {/* the row wraps: on a 360 px phone the three buttons do not fit side by side */}
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => run('download')} disabled={empty || busy} className="flex-1 basis-48 min-w-0 min-h-12 h-auto py-2 whitespace-normal rounded-2xl text-white font-bold disabled:opacity-50" data-btn="primary">
                <Download className="w-5 h-5 mr-2 shrink-0" aria-hidden /> {busyWith === 'download' ? 'Se pregătește…' : kind === 'book' ? `Descarcă caietul (${pagini(bookPages.length)})` : 'Descarcă PDF'}
              </Button>
              {kind === 'book' && !empty && (
                <SaveProjectButton kind="name-book" name={`Caietul lui ${name.trim()}`} configuration={{ name: name.trim(), mode, script, kind: 'book' }} onPaywall={() => setShowPaywall(true)} back="/nume" />
              )}
              <Button variant="outline" onClick={() => run('print')} disabled={empty || busy || kind === 'book'} className="h-12 px-4 rounded-2xl border" aria-label="Printează">
                <Printer className="w-5 h-5" aria-hidden />
              </Button>
            </div>
          </div>
          <p className="text-sm text-slate-500">Ai o grupă întreagă? Pe pagina „Pentru grupă” faci câte o fișă pentru fiecare copil, dintr-o listă de nume.</p>
        </section>

        <section aria-label="Previzualizare" className="lg:sticky lg:top-24 lg:self-start">
          <div className="desk rounded-2xl border border-line p-4 sm:p-8 flex justify-center">
            {kind === 'book' ? <PagesPreview pages={bookPages} width={420} /> : <WorksheetPreview config={sheet} tier="full" emptyMessage="Scrie numele ca să vezi fișa" />}
          </div>
          {kind === 'book' && tier === 'free' && (
            <p className="mt-3 text-sm text-slate-600 text-center">Răsfoiește caietul gratuit. Descărcarea lui face parte din varianta completă.</p>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
