import { MetadataRoute } from 'next';
import { SEO_SHEETS } from '@/lib/seo/catalog';
import { CLASS_PAGES } from '@/lib/curriculum/presets';
import { LANDING_CLASSES, LANDING_PAGES, LANDING_ROOT } from '@/lib/seo/landing';
import { CONTENT_UPDATED, absoluteUrl } from '@/lib/seo/site';
import { HOW_TO_ITEMS, HOW_TO_ROOT, howToPath } from '@/lib/letters/slugs';
import { isLiveLevel } from '@/lib/features';
import { EN2_PATH } from '@/lib/en2-page';
import { GAMES, GAMES_ROOT, gamePath } from '@/lib/games/catalog';
import { SEASONS, SEASON_ROOT } from '@/lib/catalog/seasons';
import { CHAPTERS_PATH } from '@/lib/catalog/chapters';
import { chapterPages, sheetPages } from '@/lib/seo/sheet-pages';

/**
 * Not listed: „Caiet KDP” (/book, the owner's own tool, noindex) and the pages of clasa a III-a and
 * a IV-a („în lucru”: they still open, with noindex).
 */

export default function sitemap(): MetadataRoute.Sitemap {
  // The date of the last content change, not of the build: search engines ignore a lastmod that moves on every deploy.
  const lastModified = CONTENT_UPDATED;
  const page = (path: string, priority: number, changeFrequency: 'weekly' | 'monthly' | 'yearly' = 'monthly') => ({ url: absoluteUrl(path), lastModified, changeFrequency, priority });
  return [
    page('', 1, 'weekly'),
    page('/generator', 0.9, 'weekly'),
    page('/fise', 0.9, 'weekly'),
    page('/cauta', 0.8, 'weekly'),
    ...SEASONS.map((s) => page(`${SEASON_ROOT}/${s.id}`, 0.7)),
    page('/grupa', 0.9),
    page('/nume', 0.8),
    page('/caiete', 0.8),
    page('/advent', 0.8),
    page('/planse', 0.8),
    page('/preturi', 0.8),
    ...SEO_SHEETS.map((s) => page(`/fise/${s.slug}`, 0.7)),
    page('/programa', 0.8),
    ...CLASS_PAGES.filter((c) => isLiveLevel(c.level)).map((c) => page(`/programa/${c.slug}`, 0.7)),
    page('/planificare', 0.8),
    page('/saptamana', 0.8, 'weekly'),
    page(EN2_PATH, 0.8),
    page(HOW_TO_ROOT, 0.7),
    page(GAMES_ROOT, 0.7),
    ...GAMES.map((g) => page(gamePath(g.slug), 0.5)),
    ...HOW_TO_ITEMS.map((i) => page(howToPath(i.slug), 0.5)),
    page(LANDING_ROOT, 0.8, 'weekly'),
    page(CHAPTERS_PATH, 0.7, 'weekly'),
    ...chapterPages().map((c) => page(c.path, 0.6)),
    ...sheetPages().map((s) => page(s.path, 0.5)),
    ...LANDING_CLASSES.filter((c) => isLiveLevel(c.cls.level)).map((c) => page(c.path, 0.7)),
    ...LANDING_PAGES.filter((p) => isLiveLevel(p.cls.level)).map((p) => page(p.path, 0.6)),
    page('/confidentialitate', 0.2, 'yearly'),
    page('/termeni', 0.2, 'yearly'),
  ];
}
