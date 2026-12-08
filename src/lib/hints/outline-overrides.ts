/**
 * „Contur de colorat” (outline.ts): the pictures that are still busy, or lose a part, with the general rules alone.
 * Every one of the 405 pictures was looked at in outline at print size (about 20 mm) for this list. The numbers are
 * the places of the shapes in the picture (icons.json, from 0, in drawing order); a test checks that every emoji
 * here is in icons.json and every number is one of its shapes.
 *
 * - drop:  shapes left out (shading, highlights, specks that only add lines);
 * - solid: shapes filled with the ink (eyes, mouths, small dark parts the rules did not catch);
 * - keep:  shapes outlined although the rules would leave them out or fill them (a part the picture needs);
 * - grey:  shapes (or `true`: the whole picture) filled light grey under the outline, where white alone could not be
 *          told apart from the paper or from the part next to it;
 * - split: shapes that start their own outline although their colour is close to the shape before (two parts that
 *          must stay apart: the two halves of a ball, a face and its hair);
 * - mergeDE: the colour distance under which consecutive shapes are outlined together, for this picture only.
 */
export interface OutlineOverride {
  drop?: number[];
  solid?: number[];
  keep?: number[];
  grey?: number[] | true;
  split?: number[];
  mergeDE?: number;
}

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

export const OUTLINE_OVERRIDES: Readonly<Record<string, OutlineOverride>> = {
  // the shade along one side drew a second egg inside the first
  '🥚': { drop: [1] },
  // the leaf marks made a dotted mushroom of the round crown; the dark trunk, solid, tells it from a mushroom
  '🌳': { solid: [0], drop: range(2, 15) },
  // every grape a circle of its own (their purples are close and merged into one cloud)
  '🍇': { mergeDE: 0 },
  // the bands of fog are all light greys: merged, only an empty square was left
  '🌫️': { mergeDE: 0 },
  // the handles and the stem were thin enough to come out solid black
  '🏆': { keep: [0] },
  // the scales on the back were a bunch of small circles; the white teeth tell a crocodile
  '🐊': { drop: range(3, 7), keep: [8] },
  // black back and white belly: the back light grey, or the penguin is an egg with a beak
  '🐧': { grey: [1] },
  // the stripes merged into the body; the white eye as a dot
  '🐛': { split: [4], solid: [3] },
  // the seeds, a shade too light for the dots of the rules
  '🍓': { solid: [2] },
  // only the dark marks of the bumps, not the ring of every bump
  '🥒': { drop: [...range(1, 7), ...range(10, 30)] },
  // the straws of the nest, each outlined, were a tangle
  '🪺': { drop: [5, 7, 10, 11] },
  '🪹': { drop: [5, 7, 10, 11] },
  // a fern of 40 thin leaflets cannot be outlined cleanly: one outline around all of them, filled light grey
  '🪴': { grey: range(3, 44), mergeDE: 100, split: [3, 45] },
};

/**
 * Pictures whose colour is what the task asks about (the beads and cards of „Regularități”, the colours in English,
 * the shapes and colours of „Șiruri cu imagini”): drawn in colour on an outline sheet too.
 */
export const COLOUR_SWATCHES: ReadonlySet<string> = new Set(['🔴', '🔵', '🟥', '🟨', '🟦', '🟩', '🟧', '🟪']);
