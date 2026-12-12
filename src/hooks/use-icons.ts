'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type DependencyList } from 'react';
import { collectIcons, ensureIcons } from '@/lib/hints/icons';

const noSubscribe = () => () => {};

/**
 * `build()` for what a page shows (a preview, a page count), with every picture it draws (hints/icons.ts): the
 * pictures it lacks are fetched and it is built again. `value` is the last build that had all its pictures, so
 * while the pictures of new settings arrive the previous sheet stays on screen (`loading`); undefined before the
 * first one; `draft` is the build of the current settings even before its pictures are here. Nothing is built on
 * the server or while the page hydrates (the server has no pictures to wait for and both must render the same),
 * only once the page runs in the browser.
 */
export function useWithIcons<T>(build: () => T, deps: DependencyList): { value: T | undefined; loading: boolean; draft: T | undefined } {
  const browser = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [round, setRound] = useState(0);
  // built again when one of the caller's dependencies (they stand for `build`) or the pictures here change
  const memo = useRef<{ deps: readonly unknown[]; result: { value: T; missing: string[] } | null } | null>(null);
  const key = [browser, round, ...deps];
  if (!memo.current || memo.current.deps.length !== key.length || key.some((d, i) => !Object.is(d, memo.current!.deps[i]))) {
    memo.current = { deps: key, result: browser ? collectIcons(build) : null };
  }
  const result = memo.current.result;
  const missing = result?.missing.length ? result.missing : null;
  useEffect(() => {
    if (!missing) return;
    let live = true;
    let retry: ReturnType<typeof setTimeout> | undefined;
    ensureIcons(missing).then(
      () => live && setRound((r) => r + 1),
      // offline for a moment: try again a little later (the previous sheet stays meanwhile)
      () => {
        if (live) retry = setTimeout(() => setRound((r) => r + 1), 3000);
      },
    );
    return () => {
      live = false;
      clearTimeout(retry);
    };
  }, [missing]);
  const last = useRef<{ value: T } | null>(null);
  if (result && !missing) last.current = { value: result.value };
  // `draft`: the build of the settings as they are now, its missing pictures blank (for what does not depend on
  // them, a page count), without building again while they are fetched
  return { value: last.current?.value, loading: !result || !!missing, draft: result?.value };
}
