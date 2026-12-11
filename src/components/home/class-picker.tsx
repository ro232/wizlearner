'use client';

import { useRef, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { CLASS_STORAGE_KEY, HOME_CLASSES, readHomeClass, saveHomeClass, type HomeClassId } from '@/lib/home-class';

/**
 * „Ce clasă ai?”: four big buttons, each a plain link to the library with that class chosen (/cauta?clasa=I), so they work
 * before the page's scripts load. A click remembers the class in this browser; on the next visit that button is filled in
 * blue (the main action) and the question reads „Clasa ta: Clasa I”, with „schimbă clasa” beside it.
 *
 * The server HTML has no class chosen (it cannot know it). The stored one is read after hydration and only changes colours
 * and the words of one line of fixed height: nothing moves.
 */
const EVENT = 'liniatura-clasa';

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === CLASS_STORAGE_KEY) onChange();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(EVENT, onChange);
  };
}

function choose(id: HomeClassId | null) {
  saveHomeClass(id);
  window.dispatchEvent(new Event(EVENT));
}

const button =
  'group relative flex min-h-[64px] flex-col justify-center rounded-2xl border px-4 py-2.5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 sm:min-h-[76px] sm:px-5';
const idle = 'border-line-strong bg-white text-ink hover:border-brand hover:bg-brand-soft';
const chosenStyle = 'border-brand bg-brand text-white hover:bg-brand-hover';

export function ClassPicker() {
  const chosen = useSyncExternalStore(subscribe, readHomeClass, () => null);
  const listRef = useRef<HTMLUListElement>(null);
  const label = HOME_CLASSES.find((c) => c.id === chosen)?.label;
  const change = () => {
    choose(null);
    listRef.current?.querySelector('a')?.focus();
  };
  return (
    <div role="group" aria-labelledby="clasa-titlu" data-class-pick data-chosen={chosen ?? undefined}>
      <div className="flex min-h-11 items-center gap-x-4 whitespace-nowrap">
        <h2 id="clasa-titlu" className="text-[20px] font-bold leading-tight text-ink max-[374px]:text-[18px] sm:text-[24px]">
          {label ? (
            <>
              Clasa ta: <span className="text-brand">{label}</span>
            </>
          ) : (
            'Ce clasă ai?'
          )}
        </h2>
        {label && (
          <button type="button" onClick={change} className="inline-flex min-h-11 items-center text-[15px] font-semibold text-brand underline-offset-2 hover:text-brand-hover hover:underline" data-change-class>
            schimbă clasa
          </button>
        )}
      </div>
      <ul ref={listRef} className="mt-2.5 grid grid-cols-2 gap-2.5 sm:mt-3 sm:gap-3 md:grid-cols-4">
        {HOME_CLASSES.map((c) => {
          const on = c.id === chosen;
          return (
            <li key={c.id} className="min-w-0">
              <Link href={c.href} prefetch={false} onClick={() => choose(c.id)} className={`${button} ${on ? chosenStyle : idle}`} data-class={c.id} aria-current={on ? 'true' : undefined}>
                <span className="block text-[18px] font-bold leading-tight sm:text-[21px]">{c.label}</span>
                <span className={`mt-0.5 block text-[13px] leading-snug sm:text-sm ${on ? 'text-white/85' : 'text-slate-600'}`}>
                  {c.sub}
                  {on && <span className="sr-only"> (clasa ta)</span>}
                </span>
                <ArrowRight aria-hidden className={`absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 transition-[opacity,transform] sm:right-4 ${on ? 'opacity-100' : 'opacity-0 group-hover:translate-x-0.5 group-hover:opacity-60'}`} />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
