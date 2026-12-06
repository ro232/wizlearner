'use client';

import { useEffect, useState, type ComponentType } from 'react';
import { Package } from 'lucide-react';
import { openPack, readStoredPackCount, usePackUi } from '@/stores/pack-ui';

/** „1 fișă”, „3 fișe”, „20 de fișe” (a pack holds at most 30). */
const fiseLabel = (n: number) => (n === 1 ? '1 fișă' : `${n} ${n >= 20 ? 'de ' : ''}fișe`);

/**
 * The panel brings the pack and the page builder: loaded only when someone opens it (a plain
 * import(), lighter on every page than next/dynamic).
 */
function LazyPackPanel() {
  const [Panel, setPanel] = useState<ComponentType | null>(null);
  useEffect(() => {
    let live = true;
    void import('./pack-panel').then((m) => live && setPanel(() => m.default));
    return () => {
      live = false;
    };
  }, []);
  return Panel ? <Panel /> : null;
}

/**
 * The menu's „Pachetul meu” button: shown only while the pack has sheets. It reads the tiny
 * pack-ui store (and, once, the count kept in this browser), never the pack itself or the page
 * builder, so the menu on every page stays light.
 */
export function PackBadge() {
  const count = usePackUi((s) => s.count);
  const open = usePackUi((s) => s.open);
  // after the first render: the server's HTML has no badge
  useEffect(() => {
    if (usePackUi.getState().count === null) usePackUi.setState({ count: readStoredPackCount() });
  }, []);
  return (
    <>
      {!!count && (
        <button
          type="button"
          onClick={openPack}
          aria-label={`Pachetul meu: ${fiseLabel(count)}`}
          title="Pachetul meu"
          data-pack-badge
          className="relative inline-flex items-center justify-center gap-1.5 h-11 min-w-11 rounded-lg px-2 xl:px-3 text-[14px] font-medium text-ink hover:bg-paper"
        >
          <Package className="w-[18px] h-[18px] lg:w-4 lg:h-4" aria-hidden />
          <span className="hidden xl:inline">Pachet</span>
          <span aria-hidden className="absolute top-1 right-0.5 xl:static min-w-[18px] h-[18px] px-1 rounded-full bg-brand text-white text-[11px] font-bold leading-[18px] text-center">{count}</span>
        </button>
      )}
      {open && <LazyPackPanel />}
    </>
  );
}
