import groups from '@/lib/hints/icon-groups.json';
import drawingGroups from '@/lib/coloring/drawing-groups.json';
import { groupBox, iconGroup } from '@/lib/hints/icons-all';

/**
 * The pictures of the sheets, in the download groups of icon-groups.json (npm run icons:groups, icon-groups.build.test.ts): the
 * browser fetches only the groups of the pictures a sheet draws (hints/icons.ts `ensureIcons`), instead of carrying
 * all of them in its code. Static files built at build time, with the content's hash in the name, so cached for good.
 * Same format as icons.json: { size, icons: { "🍎": [{ f, d }, …] } }, the shapes untouched (the sheets are the same).
 * After the groups of the pictures, the drawings of „Colorează”, one per file (coloring/drawing-groups.json).
 */
export const dynamic = 'force-static';
export const dynamicParams = false;

/** Every file, numbered as hints/icons.ts numbers the groups: the pictures, then the drawings. */
const FILES = [...groups.files, ...drawingGroups.files];

export function generateStaticParams() {
  return FILES.map((fisier) => ({ fisier }));
}

export async function GET(_req: Request, props: { params: Promise<{ fisier: string }> }) {
  const { fisier } = await props.params;
  const n = FILES.indexOf(fisier);
  if (n < 0) return new Response('Not found', { status: 404 });
  return new Response(JSON.stringify({ size: groupBox(n), icons: iconGroup(n) }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=31536000, immutable' },
  });
}
