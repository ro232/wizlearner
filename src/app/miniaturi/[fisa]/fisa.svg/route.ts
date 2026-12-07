import type { WorksheetConfig } from '@/types';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { childSheetConfig } from '@/lib/worksheet/group';
import { presetById, presetConfig } from '@/lib/curriculum/presets';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
import { DOOR_THUMBS, type DoorThumb } from '@/components/home/door-thumbs';

/**
 * The small sheets on the home page's „Ce vrei să faci?” cards: page 1 of a real sheet of each kind,
 * as a static SVG drawn by the same engine as the PDF (built once, at build time; the home page
 * loads them as <img>, lazily). The first card uses /nume/fisa.svg, which the hero has loaded already.
 *   grupa     one child's sheet of „Fișe pentru toată grupa” (/grupa), with fixed letters and theme
 *   litera    „Lecția literei”, as /saptamana opens it at clasa pregătitoare
 *   evaluare  the mathematics test of „Evaluarea Națională II”
 */
export const dynamic = 'force-static';
export const dynamicParams = false;

/** The segment is named [fisa] because /miniaturi/[fisa] (the cards of /cauta) shares it; here it is a DoorThumb id. */
export function generateStaticParams() {
  return DOOR_THUMBS.map((fisa) => ({ fisa }));
}

const SHEETS: Record<DoorThumb, () => WorksheetConfig> = {
  grupa: () => childSheetConfig('Andrei', { themeId: 'animale-domestice', letters: ['A', 'M'], letterMode: 'uppercase', script: 'print', difficulty: 'beginner' }),
  litera: () => presetConfig(presetById('lectia-literei')!, 'CP'),
  evaluare: () => presetConfig(presetById('test-en2-matematica')!, 'II'),
};

/** Tenths of a millimetre are plenty at this size and make the file about a third smaller. */
const roundNumbers = (svg: string) => svg.replace(/(\d+\.\d)\d+/g, '$1');

export async function GET(_req: Request, props: { params: Promise<{ fisa: string }> }) {
  const { fisa: id } = await props.params;
  const make = (SHEETS as Record<string, (() => WorksheetConfig) | undefined>)[id];
  if (!make) return new Response('Not found', { status: 404 });
  const [first] = buildWorksheetPages(make(), 'full');
  return new Response(roundNumbers(pageToSvg(first)), {
    headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800' },
  });
}
