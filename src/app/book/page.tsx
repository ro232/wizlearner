'use client';

import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Download, FileText, Image as ImageIcon, Eye } from 'lucide-react';
import { Navbar } from '@/components/layout/navbar';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PagesPreview } from '@/components/worksheet/pages-preview';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { buildBookPages, countBookPages, DEFAULT_BOOK_CONFIG, type BookConfig } from '@/lib/book/interior';
import { buildCoverPage } from '@/lib/book/cover';
import { coverGeometry, interiorMargins, TRIM_SIZES, PAPER_LABELS, type TrimKey, type PaperKey } from '@/lib/book/spec';
import { downloadBookInterior, downloadBookCover } from '@/lib/pdf/actions';
import { logDownload, takeProject } from '@/lib/projects';
import { SaveProjectButton } from '@/components/projects/save-project-button';
import { PaywallModal } from '@/components/worksheet/paywall-modal';
import { PATTERN_IDS } from '@/lib/glyphs/patterns';
import { ALPHABETS } from '@/lib/glyphs/data';
import { sanitizeBookConfig } from '@/components/projects/sanitize-project';
import { DownloadError } from '@/components/worksheet/download-error';
import { litere, pagini } from '@/components/worksheet/plural';
import { useDownload } from '@/hooks/use-download';
import { useWithIcons } from '@/hooks/use-icons';
import type { PageOps } from '@/lib/glyphs/types';

const CURSIVE_TITLE = 'Literele de mână';

const inputClass = 'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white';
const labelClass = 'block text-xs font-semibold text-slate-700 uppercase tracking-wider';

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer hover:bg-slate-50 p-2 rounded-lg transition-colors">
      <input type="checkbox" checked={checked} onChange={onChange} className="w-4 h-4 rounded border-slate-300 cursor-pointer" />
      <span className="text-sm font-medium text-slate-700">{label}</span>
    </label>
  );
}

const NO_PAGES: PageOps[] = [];

export default function BookPage() {
  const tier = useWorksheetStore((s) => s.tier);
  const [config, setConfig] = useState<BookConfig>({ ...DEFAULT_BOOK_CONFIG });
  const [view, setView] = useState<'interior' | 'cover'>('interior');
  const { busy, error, run: runDownload } = useDownload<'interior' | 'cover'>();
  const [showPaywall, setShowPaywall] = useState(false);
  // a book opened from the account
  useEffect(() => {
    const saved = takeProject<unknown>('book');
    if (saved) setConfig(sanitizeBookConfig(saved));
  }, []);

  const effective = useMemo<BookConfig>(() => ({ ...config, watermark: tier !== 'full' }), [config, tier]);
  // built with their pictures (fetched first when they are not here yet: hints/icons.ts)
  const built = useWithIcons(() => {
    const interior = buildBookPages(effective);
    return { interior, cover: buildCoverPage(effective, interior.length) };
  }, [effective]);
  const pages = built.value?.interior ?? NO_PAGES;
  const cover = built.value?.cover;
  const geometry = coverGeometry(effective.trim, pages.length, effective.paper);
  const margins = interiorMargins(pages.length, effective.bleed);
  const letterCount = ALPHABETS[effective.alphabet].length;

  const set = <K extends keyof BookConfig>(key: K, value: BookConfig[K]) => setConfig((c) => ({ ...c, [key]: value }));
  const flip = (key: keyof BookConfig) => setConfig((c) => ({ ...c, [key]: !c[key] }));

  // No PDF is made without the embedded font (KDP would reject it): the error is shown instead.
  // No „Descarcă Word” here (unlike the generator): KDP takes only a PDF of exact trim size and bleed,
  // and the spine and the rotated proof text could not stay editable anyway.
  const run = (what: 'interior' | 'cover') =>
    runDownload(what, async () => {
      // the count of the settings as they are now (the preview may still wait for its pictures)
      const count = countBookPages(effective);
      if (what === 'cover') {
        await downloadBookCover(effective, count);
        return 'Coperta e descărcată.';
      }
      await downloadBookInterior(effective);
      void logDownload('book', config.title || 'Caiet KDP', config, count);
      return `Interiorul e descărcat: ${pagini(count)}.`;
    });

  const mm = (v: number) => `${v.toFixed(1)} mm`;
  const inch = (v: number) => `${(v / 25.4).toFixed(2)} in`;

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* LEFT: settings */}
          <div className="lg:w-[42%] min-w-0 space-y-4 animate-fade-up" style={{ animationDelay: '0.1s' }}>
            <div className="w-full bg-white rounded-2xl border border-line p-6 space-y-6">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-blue-600" aria-hidden /> Caiet pentru Amazon KDP
                  </h1>
                  <p className="text-xs text-slate-500 mt-1">Un caiet de scris complet, gata de încărcat pe Amazon KDP.</p>
                </div>
                {tier !== 'full' && <Badge variant="secondary">Cu filigran (varianta completă îl scoate)</Badge>}
              </div>

              <div className="space-y-2">
                <label className={labelClass}>Titlu</label>
                <input className={inputClass} value={config.title} onChange={(e) => set('title', e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className={labelClass}>Subtitlu</label>
                <input className={inputClass} value={config.subtitle} onChange={(e) => set('subtitle', e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className={labelClass}>Autor / brand</label>
                  <input className={inputClass} value={config.author} onChange={(e) => set('author', e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className={labelClass}>An</label>
                  <input className={inputClass} type="number" value={config.year} onChange={(e) => set('year', Number(e.target.value) || new Date().getFullYear())} />
                </div>
              </div>

              <div className="space-y-2">
                <label className={labelClass}>Alfabet</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: 'ro' as const, label: 'Română', display: `A Ă Â Î Ș Ț · ${litere(ALPHABETS.ro.length)}` },
                    { value: 'en' as const, label: 'Engleză', display: `A–Z · ${litere(ALPHABETS.en.length)}` },
                  ].map(({ value, label, display }) => (
                    <button
                      key={value}
                      onClick={() => set('alphabet', value)}
                      className={`p-2 rounded-lg border transition-all text-center ${
                        config.alphabet === value ? 'border-blue-500 bg-blue-50 text-blue-700 font-semibold' : 'border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="text-sm font-bold">{label}</div>
                      <div className="text-xs text-slate-600">{display}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className={labelClass}>Format</label>
                  <select className={inputClass} value={config.trim} onChange={(e) => set('trim', e.target.value as TrimKey)}>
                    {(Object.keys(TRIM_SIZES) as TrimKey[]).map((k) => (
                      <option key={k} value={k}>
                        {TRIM_SIZES[k].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className={labelClass}>Hârtie</label>
                  <select className={inputClass} value={config.paper} onChange={(e) => set('paper', e.target.value as PaperKey)}>
                    {(Object.keys(PAPER_LABELS) as PaperKey[]).map((k) => (
                      <option key={k} value={k}>
                        {PAPER_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className={labelClass}>Literele</label>
                <div className="grid grid-cols-2 gap-2">
                  {([['print', 'De tipar', 'grădiniță, pregătitoare'], ['cursive', 'De mână', 'clasa I, scris legat']] as const).map(([v, l, sub]) => {
                    const active = (config.script ?? 'print') === v;
                    return (
                      <button
                        key={v}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setConfig((c) => {
                            // Switch the default title with the script, but never overwrite one the author typed.
                            const isDefault = c.title === DEFAULT_BOOK_CONFIG.title || c.title === CURSIVE_TITLE;
                            return { ...c, script: v, ...(isDefault ? { title: v === 'cursive' ? CURSIVE_TITLE : DEFAULT_BOOK_CONFIG.title } : {}) };
                          })
                        }
                        className={`p-2 rounded-lg border transition-all text-center ${active ? 'border-purple-500 bg-purple-50 text-purple-700' : 'border-slate-200 text-slate-700 hover:border-slate-300'}`}
                      >
                        <div className={`text-sm font-bold ${v === 'cursive' ? 'italic' : ''}`}>{l}</div>
                        <div className="text-[11px] text-slate-500">{sub}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className={labelClass}>Stil de trasare</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['dashed', 'dotted', 'outline'] as const).map((v) => (
                    <button
                      key={v}
                      onClick={() => set('variant', v)}
                      className={`p-2 rounded-lg border transition-all text-center capitalize text-sm font-bold ${
                        config.variant === v ? 'border-purple-500 bg-purple-50 text-purple-700' : 'border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {{ dashed: 'Liniuțe', dotted: 'Puncte', outline: 'Contur' }[v]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className={labelClass}>Numere până la</label>
                  <Badge variant="secondary">{config.numbersMax}</Badge>
                </div>
                <input type="range" min="5" max="20" value={config.numbersMax} onChange={(e) => set('numbersMax', Number(e.target.value))} className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer" />
              </div>

              <div className="space-y-1 pt-3 border-t border-slate-200">
                <Toggle label={`Exerciții grafice (${pagini(PATTERN_IDS.length)})`} checked={config.includePrewriting} onChange={() => flip('includePrewriting')} />
                <Toggle label={`Literele, câte o pagină (${pagini(letterCount)})`} checked={config.includeLetters} onChange={() => flip('includeLetters')} />
                <Toggle label={`Cifre și numere 0–${config.numbersMax} (${pagini(config.numbersMax + 1)})`} checked={config.includeNumbers} onChange={() => flip('includeNumbers')} />
                <Toggle label="Pagini de recapitulare" checked={config.includeReview} onChange={() => flip('includeReview')} />
                <Toggle label="Diplomă la final" checked={config.includeCertificate} onChange={() => flip('includeCertificate')} />
                <Toggle label="Bleed (doar dacă desenele ajung la marginea foii)" checked={config.bleed} onChange={() => flip('bleed')} />
              </div>
            </div>
          </div>

          {/* RIGHT: stats + preview + downloads */}
          <div className="lg:w-[58%] min-w-0 lg:sticky lg:top-20 lg:self-start space-y-4 animate-fade-up" style={{ animationDelay: '0.2s' }}>
            <Card className="bg-white">
              <div className="p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                <div>
                  <div className="text-xs text-slate-500">Pagini</div>
                  <div className="text-2xl font-bold text-blue-700">{pages.length}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Cotor</div>
                  <div className="font-semibold text-slate-800">{mm(geometry.spine)}</div>
                  <div className="text-xs text-slate-500">{inch(geometry.spine)}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Fișier copertă</div>
                  <div className="font-semibold text-slate-800">
                    {inch(geometry.width)} × {inch(geometry.height)}
                  </div>
                  <div className="text-xs text-slate-500">cu bleed 0.125 in</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Margine cotor / exterior</div>
                  <div className="font-semibold text-slate-800">
                    {mm(margins.inside)} / {mm(margins.outside)}
                  </div>
                  <div className="text-xs text-slate-500">peste minimul KDP</div>
                </div>
              </div>
            </Card>

            <Card className="overflow-hidden rounded-2xl">
              <CardHeader className="py-3.5 px-5 border-b" style={{ background: 'rgba(248,250,252,0.8)' }}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: '#EEF2FE', color: '#2448E8' }}>
                      <Eye className="w-4 h-4" />
                    </div>
                    <span className="text-sm font-bold text-slate-900">Previzualizare</span>
                  </div>
                  <div className="flex gap-1">
                    {(['interior', 'cover'] as const).map((v) => (
                      <button
                        key={v}
                        onClick={() => setView(v)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${view === v ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                      >
                        {v === 'interior' ? 'Interior' : 'Copertă'}
                      </button>
                    ))}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6 flex justify-center desk">
                {view === 'interior' ? (
                  <PagesPreview pages={pages} width={420} pageLabel="Pagina" />
                ) : (
                  <PagesPreview pages={cover ? [cover] : NO_PAGES} width={640} />
                )}
              </CardContent>
            </Card>

            <PaywallModal isOpen={showPaywall} onClose={() => setShowPaywall(false)} />
            <div className="flex justify-end">
              <SaveProjectButton kind="book" name={config.title || 'Caiet KDP'} configuration={config} onPaywall={() => setShowPaywall(true)} back="/book" />
            </div>
            <DownloadError message={error} />
            <div className="grid sm:grid-cols-2 gap-3">
              <Button
                onClick={() => run('interior')}
                disabled={busy !== null}
                className="min-h-14 h-auto py-3 whitespace-normal rounded-xl text-white font-semibold text-base disabled:opacity-50"
                data-btn="primary"
              >
                <FileText className="w-5 h-5 mr-2" />
                {busy === 'interior' ? 'Se pregătește…' : `PDF interior (${pagini(pages.length)})`}
              </Button>
              <Button
                onClick={() => run('cover')}
                disabled={busy !== null}
                className="min-h-14 h-auto py-3 whitespace-normal rounded-xl text-white font-semibold text-base disabled:opacity-50"
                data-btn="ink"
              >
                <ImageIcon className="w-5 h-5 mr-2" />
                {busy === 'cover' ? 'Se pregătește…' : 'PDF copertă (față, cotor, spate)'}
              </Button>
            </div>
            <p className="text-xs text-slate-500 flex items-start gap-2">
              <Download className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              În KDP încarci interiorul și coperta ca două PDF-uri separate. Grosimea cotorului e calculată din numărul de pagini și
              tipul hârtiei; colțul din dreapta-jos al spatelui rămâne liber pentru codul de bare. Verifică-le în KDP Print Previewer
              înainte de publicare.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
