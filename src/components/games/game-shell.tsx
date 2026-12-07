'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { clsx } from 'clsx';
import { GAMES_ROOT, gameBySlug, type GameSlug, type Level, type RoundResult } from '@/lib/games/catalog';
import { freshSeed } from '@/lib/games/rng';
import { isLevel, loadGame, saveGame } from '@/lib/games/storage';
import { loadPictures } from './pictures';
import { Tick, prefersReducedMotion, primaryButton, secondaryButton, type GameProps } from './ui';
import { TraceOptions, VowelOptions } from './game-options';

/**
 * One game page: the adult picks the level (and the options), the child plays a round, then
 * „Gata! Ai reușit X din Y” and „Încă o dată”. The game itself is loaded only here, in its own
 * chunk, and fetched as soon as the page has opened, so it starts at once and works offline after.
 */

const loaders: Record<GameSlug, () => Promise<{ default: React.ComponentType<GameProps> }>> = {
  traseaza: () => import('./trace-game'),
  silabe: () => import('./syllable-game'),
  vocale: () => import('./vowel-game'),
  intrusul: () => import('./odd-one-game'),
};

const loading = () => <p className="py-16 text-center text-lg text-slate-600">Se pregătește jocul…</p>;

const ENGINES: Record<GameSlug, React.ComponentType<GameProps>> = {
  traseaza: dynamic(loaders.traseaza, { ssr: false, loading }),
  silabe: dynamic(loaders.silabe, { ssr: false, loading }),
  vocale: dynamic(loaders.vocale, { ssr: false, loading }),
  intrusul: dynamic(loaders.intrusul, { ssr: false, loading }),
};

type Phase = { name: 'setup' } | { name: 'play'; seed: number } | { name: 'done'; result: RoundResult };

function defaultOptions(slug: GameSlug): Record<string, unknown> {
  if (slug === 'traseaza') return { letters: ['A'] };
  if (slug === 'vocale') return { speed: 1, still: false };
  return {};
}

export function GameShell({ slug }: { slug: GameSlug }) {
  const game = gameBySlug(slug)!;
  const Engine = ENGINES[slug];
  const [level, setLevel] = useState<Level>(1);
  const [options, setOptions] = useState<Record<string, unknown>>(() => defaultOptions(slug));
  const [last, setLast] = useState<RoundResult | undefined>();
  const [phase, setPhase] = useState<Phase>({ name: 'setup' });
  const headingRef = useRef<HTMLHeadingElement>(null);

  // what was chosen last time on this device, and the engine and pictures fetched ahead
  useEffect(() => {
    const m = loadGame(slug);
    /* eslint-disable react-hooks/set-state-in-effect -- read once from the device after hydration */
    if (isLevel(m.level)) setLevel(m.level);
    const base = defaultOptions(slug);
    if (slug === 'vocale') base.still = prefersReducedMotion();
    setOptions({ ...base, ...(m.options ?? {}) });
    if (m.last) setLast(m.last);
    /* eslint-enable react-hooks/set-state-in-effect */
    loaders[slug]().catch(() => {});
    if (slug === 'silabe' || slug === 'intrusul') loadPictures();
  }, [slug]);

  const start = () => {
    saveGame(slug, { level, options });
    setPhase({ name: 'play', seed: freshSeed() });
  };

  const finish = useCallback(
    (result: RoundResult) => {
      saveGame(slug, { last: result });
      setLast(result);
      setPhase({ name: 'done', result });
    },
    [slug],
  );

  // the heading of each screen takes the focus, so a screen reader hears where it is
  const firstScreen = useRef(true);
  useEffect(() => {
    if (firstScreen.current) {
      firstScreen.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [phase.name]);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-white">
      <header className="flex items-center gap-2 border-b border-line px-3 py-2 sm:px-5">
        <Link href={GAMES_ROOT} className="inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-[15px] font-semibold text-brand hover:bg-brand-soft">
          <span aria-hidden>←</span> Jocuri
        </Link>
        <span className="flex-1 truncate text-center text-[15px] font-bold text-ink">{game.title}</span>
        {phase.name === 'play' ? (
          <button type="button" onClick={() => setPhase({ name: 'setup' })} className="inline-flex min-h-11 items-center rounded-xl px-3 text-[15px] font-semibold text-slate-600 hover:bg-paper">
            Oprește
          </button>
        ) : (
          <span className="w-[76px]" aria-hidden />
        )}
      </header>

      <main className="flex flex-1 flex-col">
        {phase.name === 'setup' && (
          <section className="mx-auto w-full max-w-2xl px-4 py-6 sm:py-8" aria-labelledby="joc-titlu">
            <h1 id="joc-titlu" ref={headingRef} tabIndex={-1} className="outline-none text-[28px] font-bold leading-tight text-ink sm:text-4xl">
              {game.title}
            </h1>
            <p className="mt-2 text-base text-slate-700 sm:text-lg">{game.howTo}</p>

            <fieldset className="mt-6">
              <legend className="text-sm font-bold uppercase tracking-[0.08em] text-slate-600">Nivelul (îl alege adultul)</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {([1, 2, 3] as const).map((l) => (
                  <label
                    key={l}
                    className={clsx(
                      'flex min-h-[72px] cursor-pointer flex-col justify-center rounded-2xl border-2 px-4 py-3 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand',
                      level === l ? 'border-brand bg-brand-soft' : 'border-line bg-white hover:border-line-strong',
                    )}
                  >
                    <input type="radio" name="nivel" value={l} checked={level === l} onChange={() => setLevel(l)} className="sr-only" />
                    <span className="text-[15px] font-bold text-ink">
                      {l}. {game.levels[l].label}
                    </span>
                    <span className="text-sm text-slate-600">{game.levels[l].text}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            {slug === 'traseaza' && <TraceOptions options={options} onChange={setOptions} />}
            {slug === 'vocale' && <VowelOptions options={options} onChange={setOptions} />}

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <button type="button" onClick={start} className={clsx(primaryButton, 'min-w-[200px]')} data-start>
                Începe jocul
              </button>
              {last && (
                <span className="text-sm text-slate-600">
                  Data trecută: {last.done} din {last.total}
                  {last.precision !== undefined && `, precizie ${last.precision}%`}
                </span>
              )}
            </div>
            <p className="mt-6 text-sm text-slate-600">
              Fără cont și fără reclame. Nimic nu pleacă de pe acest dispozitiv: nivelul ales și ultimul rezultat rămân doar aici.
            </p>
          </section>
        )}

        {phase.name === 'play' && (
          <section className="flex flex-1 flex-col" aria-labelledby="joc-joaca">
            <h1 id="joc-joaca" ref={headingRef} tabIndex={-1} className="outline-none sr-only">
              {game.title}, nivelul {level}
            </h1>
            <Engine key={phase.seed} level={level} seed={phase.seed} options={options} onFinish={finish} />
          </section>
        )}

        {phase.name === 'done' && (
          <section className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-10 text-center" aria-labelledby="joc-gata" data-end>
            <Tick size={72} />
            <h1 id="joc-gata" ref={headingRef} tabIndex={-1} className="outline-none mt-5 text-[32px] font-bold leading-tight text-ink sm:text-[40px]">
              Gata! Ai reușit {phase.result.done} din {phase.result.total}
            </h1>
            {phase.result.precision !== undefined && <p className="mt-2 text-xl font-semibold text-slate-700">Precizie medie: {phase.result.precision}%</p>}
            <p className="mt-2 text-base text-slate-600">{praise(phase.result)}</p>
            <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <button type="button" onClick={() => setPhase({ name: 'play', seed: freshSeed() })} className={primaryButton} data-again>
                Încă o dată
              </button>
              <button type="button" onClick={() => setPhase({ name: 'setup' })} className={secondaryButton}>
                Alt nivel
              </button>
            </div>
            <Link href={GAMES_ROOT} className="mt-6 inline-flex min-h-11 items-center text-[15px] font-semibold text-brand underline-offset-4 hover:underline">
              Alte jocuri
            </Link>
          </section>
        )}
      </main>
    </div>
  );
}

function praise(r: RoundResult): string {
  if (r.total > 0 && r.done === r.total) return 'Foarte frumos!';
  if (r.done * 2 >= r.total) return 'Bravo! Data viitoare va fi și mai ușor.';
  return 'Ai lucrat frumos. Mai încercăm o dată?';
}
