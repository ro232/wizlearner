import { PHONO_WORDS, type PhonoWord } from '@/lib/worksheet/phonology';
import { LEFT_OUT, namedAlone } from '@/lib/hints/picture-words';

/**
 * The words with pictures of the on-screen games (silabe, desparte, scrie, memorie, intrusul): the
 * words of the phonological sheets (worksheet/phonology.ts), with their DOOM 3 splits and first
 * sounds, less the ones whose picture a child of 5–8 could name otherwise. In memorie, intrusul and
 * scrie the child sees only the picture, so a picture read as another word („palmier” for insulă)
 * breaks the round. Every picture was looked at one by one, at game size, for this list.
 *
 * The words left out are those of src/lib/hints/picture-words.ts, the list the sheets leave out too
 * wherever the child names the picture. Pure, no DOM.
 */

/** Left out of the games, and why (the shared list of hints/picture-words.ts). */
export { LEFT_OUT };

export const GAME_WORDS: readonly PhonoWord[] = PHONO_WORDS.filter((w) => namedAlone(w.word));
