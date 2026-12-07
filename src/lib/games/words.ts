import { PHONO_WORDS, type PhonoWord } from '@/lib/worksheet/phonology';

/**
 * The words with pictures of the on-screen games (silabe, desparte, scrie, memorie, intrusul): the
 * words of the phonological sheets (worksheet/phonology.ts), with their DOOM 3 splits and first
 * sounds, less the ones whose picture a child of 5–8 could name otherwise. In memorie, intrusul and
 * scrie the child sees only the picture, so a picture read as another word („palmier” for insulă)
 * breaks the round. Every picture was looked at one by one, at game size, for this list.
 *
 * The sheets keep their own list (their pictures are printed with the word, and their snapshots are
 * fixed); only the games leave these out. Pure, no DOM.
 */

/** Left out of the games, and why. */
export const LEFT_OUT: Readonly<Record<string, string>> = {
  busolă: 'the compass reads as a clock face (ceas), and the word is rare at 5–8',
  cadă: 'the bathtub is named „baie” as often as „cadă”',
  gărgăriță: 'the ladybird is „buburuză” in much of the country',
  insulă: 'the island reads as a palm tree (palmier) or a beach (plajă)',
  oglindă: 'the mirror reads as a framed picture (tablou) or a window',
  plic: 'the envelope is named „scrisoare” as often as „plic”',
  portocală: 'the drawing is a mandarin as much as an orange (mandarină)',
  val: 'the wave reads as water or the sea (apă, mare)',
};

/** A clearer picture of the same set for a word than the sheets use: the whale with its spout. */
export const GAME_PICTURE: Readonly<Record<string, string>> = {
  balenă: '🐳',
};

export const GAME_WORDS: readonly PhonoWord[] = PHONO_WORDS.filter((w) => !(w.word in LEFT_OUT)).map((w) =>
  GAME_PICTURE[w.word] ? { ...w, picture: GAME_PICTURE[w.word] } : w,
);
