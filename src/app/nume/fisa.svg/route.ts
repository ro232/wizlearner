import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
import { demoNameSheet } from '@/lib/name-sheet';
import { SAMPLE_NAME } from '@/components/home/demo-samples';
// on the server every picture is there at once (the browser fetches them per sheet: hints/icons.ts)
import '@/lib/hints/icons-all';

/**
 * The home page's demo before its engine has loaded: page 1 of the name sheet for the sample name
 * („Maria”), as a static SVG drawn by the same engine as the PDF (built once, at build time). The
 * demo shows it as an <img>, so the home page stays light until someone uses the demo.
 */
export const dynamic = 'force-static';

/** Tenths of a millimetre are plenty at preview size and make the file about a third smaller. */
const roundNumbers = (svg: string) => svg.replace(/(\d+\.\d)\d+/g, '$1');

export function GET() {
  const [first] = buildWorksheetPages(demoNameSheet(SAMPLE_NAME), 'full');
  return new Response(roundNumbers(pageToSvg(first)), {
    headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800' },
  });
}
