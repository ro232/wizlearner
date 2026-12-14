import { libraryEntries } from '@/lib/catalog/library';
import { buildPhotoCatalog, type PhotoCatalog } from '@/lib/din-poza/catalog-list';
import { DEFAULT_DAILY_CAP, LIMIT_DAY, LIMIT_HOUR } from '@/lib/din-poza/flag';
import { handleDinPoza } from '@/lib/din-poza/handler';
import { createPhotoLimiter } from '@/lib/din-poza/rate-limit';

/** „Fișă din poză” (src/lib/din-poza/handler.ts). The photo is read in memory and forgotten with the request. */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// the model has 30 s; a test is then written again by a second model (up to 75 s, its check up to 20 s); the catalogue
// is built on the first call of an instance (~3–4 s)
export const maxDuration = 130;

const cap = Number(process.env.DIN_POZA_DAILY_CAP) || DEFAULT_DAILY_CAP;
const limiter = createPhotoLimiter(LIMIT_HOUR, LIMIT_DAY, cap);
let catalog: PhotoCatalog | null = null;

export async function POST(request: Request) {
  return handleDinPoza(request, {
    env: process.env,
    fetch,
    catalog: () => (catalog ??= buildPhotoCatalog(libraryEntries())),
    limiter,
    log: (line) => console.info(line),
  });
}
