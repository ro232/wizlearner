import { PHONO_WORDS, type PhonoWord } from '@/lib/worksheet/phonology';
import { LEFT_OUT, namedAlone } from '@/lib/hints/picture-words';

/**
 * The words with pictures of the on-screen games (silabe, desparte, scrie, memorie, intrusul): the
 * words of the phonological sheets (worksheet/phonology.ts), with their DOOM 3 splits and first
 * sounds, less the ones whose picture a child of 5–8 could name otherwise, and a few more of the games'
 * own. In memorie, intrusul and scrie the child sees only the picture, so a picture read as another word
 * („palmier” for insulă) breaks the round. Every picture was looked at one by one, at game size, for this
 * list.
 *
 * The words left out are those of src/lib/hints/picture-words.ts, the list the sheets leave out too
 * wherever the child names the picture. Pure, no DOM.
 */

/** Left out of the games, and why (the shared list of hints/picture-words.ts). */
export { LEFT_OUT };

/**
 * The games' own words, so that a level has enough of them for many sessions without repeats (they are not
 * on the sheets, whose draws keep their order). The same rules as the sheets' words (worksheet/phonology.ts):
 * concrete nouns a child of 5–8 names from the picture alone, with one usual name (pictures of the bundled
 * set, src/lib/hints/icons.json, looked at one by one at game size); the first letter is the first sound;
 * no vowel sequence; the split written by hand after DOOM 3 (two consonants are split: șap-că, vul-tur,
 * șo-pâr-lă, lan-ter-nă; t + r stays together: me-tru) and checked again by src/lib/__tests__/games-rounds.test.ts.
 * Left out on looking: supă (🥣 reads as „ciorbă”), omidă (🐛 as „vierme”), curcan (🦃 as a hen), fântână
 * (⛲ is „arteziana” too), monedă (🪙 „ban”), picătură (💧 „apă”), patină (⛸️ named as the pair, „patine”).
 */
const OWN: [string, string, string, string][] = [
  ['nas', 'nas', 'N', '👃'],
  ['crab', 'crab', 'C', '🦀'],
  ['șapcă', 'șap-că', 'Ș', '🧢'],
  ['vultur', 'vul-tur', 'V', '🦅'],
  ['meduză', 'me-du-ză', 'M', '🪼'],
  ['pasăre', 'pa-să-re', 'P', '🐦'],
  ['șopârlă', 'șo-pâr-lă', 'Ș', '🦎'],
  ['tobogan', 'to-bo-gan', 'T', '🛝'],
  ['ursuleț', 'ur-su-leț', 'U', '🧸'],
  ['lanternă', 'lan-ter-nă', 'L', '🔦'],
  ['termometru', 'ter-mo-me-tru', 'T', '🌡️'],
];

export const GAME_ONLY_WORDS: readonly PhonoWord[] = OWN.map(([word, split, initial, picture]) => ({ word, syllables: split.split('-'), initial, picture }));

export const GAME_WORDS: readonly PhonoWord[] = [...PHONO_WORDS.filter((w) => namedAlone(w.word)), ...GAME_ONLY_WORDS.filter((w) => namedAlone(w.word))];
