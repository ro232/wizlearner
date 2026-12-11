/**
 * „Ce clasă ai?” on the home page: the four classes the site has sheets for, each opening the library („Fișe”, /cauta)
 * with that class chosen, and the class remembered in this browser (localStorage, never sent anywhere) so the next visit
 * starts from it. No imports on purpose: the home page names the classes without loading the catalogue (a test checks the
 * ids and the addresses against catalog/search.ts and catalog/browse.ts).
 */
export type HomeClassId = 'presc' | 'CP' | 'I' | 'II';

export interface HomeClass {
  id: HomeClassId;
  label: string;
  /** One short line under the label: the children's age. */
  sub: string;
  href: string;
}

const href = (id: HomeClassId) => `/cauta?clasa=${id}`;

export const HOME_CLASSES: readonly HomeClass[] = [
  { id: 'presc', label: 'Grădiniță', sub: '3–6 ani', href: href('presc') },
  { id: 'CP', label: 'Pregătitoare', sub: '6–7 ani', href: href('CP') },
  { id: 'I', label: 'Clasa I', sub: '7–8 ani', href: href('I') },
  { id: 'II', label: 'Clasa a II-a', sub: '8–9 ani', href: href('II') },
];

export const CLASS_STORAGE_KEY = 'liniatura-clasa';

/** Anything that is not one of the four classes (an old value, a tampered one, null) is no class. */
export function cleanHomeClass(value: unknown): HomeClassId | null {
  return HOME_CLASSES.some((c) => c.id === value) ? (value as HomeClassId) : null;
}

/** The class chosen before in this browser; null on the server, in a private window or with blocked site data. */
export function readHomeClass(): HomeClassId | null {
  try {
    return typeof window === 'undefined' ? null : cleanHomeClass(window.localStorage.getItem(CLASS_STORAGE_KEY));
  } catch {
    return null;
  }
}

/** Remembers the class (or forgets it, with null). Never throws: remembering is a convenience. */
export function saveHomeClass(id: HomeClassId | null): void {
  try {
    if (id) window.localStorage.setItem(CLASS_STORAGE_KEY, id);
    else window.localStorage.removeItem(CLASS_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
