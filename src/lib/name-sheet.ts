import { DEFAULT_CONFIG, type LetterMode, type Script, type WorksheetConfig } from '@/types';
import { lettersOfWord } from '@/lib/glyphs/data';

/**
 * The settings of the name sheet (/nume): one child's name, traced over a whole page. Shared by
 * /nume, the home page's demo and the demo's static first picture (/nume/fisa.svg), so all three
 * draw the very same sheet. (Moved here unchanged from the /nume page.)
 */
export interface NameSheetOptions {
  name: string;
  mode: LetterMode;
  script: Script;
  /** Each distinct letter of the name gets its own row first (not in paired mode). */
  withLetters: boolean;
}

export function nameSheetConfig({ name, mode, script, withLetters }: NameSheetOptions): WorksheetConfig {
  const clean = name.trim();
  // Each distinct letter of the name gets its own row first, then the whole name fills the page.
  const letters = withLetters && clean ? lettersOfWord(clean, mode === 'lowercase' ? 'lowercase' : 'uppercase') : [];
  const config: WorksheetConfig = {
    ...DEFAULT_CONFIG,
    category: 'letters',
    alphabet: 'ro',
    letterMode: mode === 'lowercase' ? 'lowercase' : 'uppercase',
    script,
    selectedItems: letters.slice(0, 4),
    customWords: clean ? [clean] : [],
    childName: clean,
    // the name is printed once in the header, on the „Nume:” line; the title does not repeat it
    customTitle: 'Numele meu',
    rowsPerPage: 7,
    showLetterIcons: false,
    fillPage: true,
  };
  // Paired mode writes the name with a capital first letter ("Ștefan").
  return mode === 'paired' ? { ...config, letterMode: 'paired', selectedItems: [] } : config;
}

/** The demo's sheet: the defaults of /nume (first letter capital, print letters). */
export const demoNameSheet = (name: string): WorksheetConfig => nameSheetConfig({ name, mode: 'paired', script: 'print', withLetters: true });
