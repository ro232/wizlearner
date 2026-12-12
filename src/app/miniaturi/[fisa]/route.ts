import { thumbConfigs } from '@/lib/catalog/library';
import { thumbSvg } from '@/lib/catalog/thumb-svg';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
// on the server every picture is there at once (the browser fetches them per sheet: hints/icons.ts)
import '@/lib/hints/icons-all';

/**
 * The small pictures of the cards of „Fișe gata făcute” (/cauta, /fise-de-sezon, „Fișe asemănătoare”):
 * page 1 of every sheet in every class, drawn by the same engine as the PDF and written compactly
 * (catalog/thumb-svg.ts). All built once, at build time; the pages load them as lazy <img>, so the
 * browser never gets the sheet engine just to show a card. /miniaturi/games.read.copy.13.I.svg
 */
export const dynamic = 'force-static';
export const dynamicParams = false;

let configs: ReturnType<typeof thumbConfigs> | null = null;
const all = () => (configs ??= thumbConfigs());

export function generateStaticParams() {
  return Array.from(all().keys()).map((fisa) => ({ fisa }));
}

export async function GET(_req: Request, props: { params: Promise<{ fisa: string }> }) {
  const { fisa } = await props.params;
  const config = all().get(fisa);
  const [first] = config ? buildWorksheetPages(config, 'full') : [];
  if (!first) return new Response('Not found', { status: 404 });
  return new Response(thumbSvg(first), {
    headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800' },
  });
}
