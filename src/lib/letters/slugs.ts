/**
 * The addresses of „Cum se scrie” (/cum-se-scrie): one page per print letter of the Romanian
 * alphabet (capital and small letter together) and per digit. No glyphs here, so the letter cards of
 * /saptamana can link to the pages without loading the drawings.
 *
 * Addresses are plain ASCII:
 *   A → a, B → b, … Z → z
 *   Ă → a-breve, Â → a-circumflex, Î → i-circumflex, Ș → s-virgula, Ț → t-virgula
 *   0 … 9 → cifra-0 … cifra-9
 */

/** The Romanian alphabet as the sheets have it (glyphs/data.ts ALPHABETS.ro; a test keeps them equal). */
export const RO_ALPHABET = ['A', 'Ă', 'Â', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'Î', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'Ș', 'T', 'Ț', 'U', 'V', 'W', 'X', 'Y', 'Z'];

export interface HowToItem {
  slug: string;
  /** The capital letter or the digit. */
  char: string;
  /** What the page animates: the capital and the small letter, or the digit alone. */
  chars: string[];
  kind: 'letter' | 'digit';
}

const DIACRITIC_SLUGS: Record<string, string> = { Ă: 'a-breve', Â: 'a-circumflex', Î: 'i-circumflex', Ș: 's-virgula', Ț: 't-virgula' };

export const HOW_TO_LETTERS: HowToItem[] = RO_ALPHABET.map((l) => ({
  slug: DIACRITIC_SLUGS[l] ?? l.toLowerCase(),
  char: l,
  chars: [l, l.toLocaleLowerCase('ro')],
  kind: 'letter',
}));

export const HOW_TO_DIGITS: HowToItem[] = '0123456789'.split('').map((d) => ({ slug: `cifra-${d}`, char: d, chars: [d], kind: 'digit' }));

export const HOW_TO_ITEMS: HowToItem[] = [...HOW_TO_LETTERS, ...HOW_TO_DIGITS];

export function howToBySlug(slug: string): HowToItem | undefined {
  return HOW_TO_ITEMS.find((i) => i.slug === slug);
}

/** The page of a letter („m”, „M”, „ș”, „Ş” with a cedilla …) or of a digit; undefined for anything else. */
export function howToSlugFor(ch: string): string | undefined {
  const c = ch.normalize('NFC').replace(/ş/g, 'ș').replace(/Ş/g, 'Ș').replace(/ţ/g, 'ț').replace(/Ţ/g, 'Ț');
  if ([...c].length !== 1) return undefined;
  const upper = c.toLocaleUpperCase('ro');
  return HOW_TO_ITEMS.find((i) => i.char === upper)?.slug;
}

export const HOW_TO_ROOT = '/cum-se-scrie';
export const howToPath = (slug: string) => `${HOW_TO_ROOT}/${slug}`;

/** „litera A”, „cifra 7”. */
export const nameOf = (item: HowToItem) => (item.kind === 'digit' ? `cifra ${item.char}` : `litera ${item.char}`);
