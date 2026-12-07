'use client';

import { useEffect, useState } from 'react';

/**
 * The pictures of the games, fetched once per visit from /joaca/poze.json (static, built at build
 * time) and kept in memory: after that the games need no network. Until they arrive, or if the
 * fetch fails (offline before they ever loaded), the emoji itself is shown.
 */

interface PictureSet {
  size: number;
  icons: Record<string, [string, string][]>;
}

let loading: Promise<PictureSet | null> | null = null;
let loaded: PictureSet | null = null;

export function loadPictures(): Promise<PictureSet | null> {
  if (!loading) {
    loading = fetch('/joaca/poze.json')
      .then((r) => (r.ok ? (r.json() as Promise<PictureSet>) : null))
      .then((p) => (loaded = p))
      .catch(() => {
        loading = null; // try again next time
        return null;
      });
  }
  return loading;
}

export function usePictures(): PictureSet | null {
  const [set, setSet] = useState<PictureSet | null>(loaded);
  useEffect(() => {
    if (loaded) return;
    let live = true;
    loadPictures().then((p) => live && setSet(p));
    return () => {
      live = false;
    };
  }, []);
  return set;
}

/** One picture, `size` px square. The name goes to screen readers through `label` on the button around it. */
export function Picture({ emoji, size, set }: { emoji: string; size: number; set: PictureSet | null }) {
  const shapes = set?.icons[emoji];
  if (!shapes) {
    return (
      <span aria-hidden className="inline-flex items-center justify-center leading-none" style={{ width: size, height: size, fontSize: size * 0.8 }}>
        {emoji}
      </span>
    );
  }
  return (
    <svg viewBox={`0 0 ${set!.size} ${set!.size}`} width={size} height={size} aria-hidden className="block">
      {shapes.map(([f, d], i) => (
        <path key={i} d={d} fill={f} />
      ))}
    </svg>
  );
}
