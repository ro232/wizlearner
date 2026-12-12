import { SEO_SHEETS, seoSheetBySlug } from '@/lib/seo/catalog';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
// on the server every picture is there at once (the browser fetches them per sheet: hints/icons.ts)
import '@/lib/hints/icons-all';

/**
 * Page 1 of a free sheet (/fise/<slug>), the page its button downloads, as a static SVG drawn by the same engine as
 * the PDF (built once, at build time). Loaded by the page as an <img>, so the page carries no sheet engine.
 */
export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return SEO_SHEETS.map((s) => ({ slug: s.slug }));
}

/** Tenths of a millimetre are plenty at preview size and make the file about a third smaller. */
const roundNumbers = (svg: string) => svg.replace(/(\d+\.\d)\d+/g, '$1');

export async function GET(_req: Request, props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const sheet = seoSheetBySlug(slug);
  const [first] = sheet ? buildWorksheetPages(sheet.config, 'full') : [];
  if (!first) return new Response('Not found', { status: 404 });
  return new Response(roundNumbers(pageToSvg(first)), {
    headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800' },
  });
}
