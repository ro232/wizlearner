/**
 * „Fișe gata făcute” (/cauta) finds the site's tools too, not only sheets: „cum se scrie m” opens
 * the animation of the letter M, „grupa” the sheets with every child's name, „planificare” the plan.
 * Light on purpose (no glyphs, no sheet engine): it runs in the browser on every keystroke.
 */
import { HOW_TO_ROOT, howToBySlug, howToPath, howToSlugFor, nameOf } from '@/lib/letters/slugs';
import { EN2_PATH } from '@/lib/en2-page';
import { fold, words } from './search';

export interface ToolResult {
  id: string;
  title: string;
  text: string;
  href: string;
}

interface Tool extends ToolResult {
  /** Folded words that find it; a word of the search must be one of them, or start with one of the long ones. */
  keys: string[];
}

/** The names are the pages' own (nav-items.ts PAGE_NAMES); a test keeps them equal. */
export const TOOLS: Tool[] = [
  { id: 'cum-se-scrie', title: 'Cum se scriu literele', text: 'Fiecare literă și cifră, desenată linie cu linie, cu animație.', href: HOW_TO_ROOT, keys: ['cum', 'scrie', 'scriu', 'animatie', 'animatii', 'animat'] },
  { id: 'saptamana', title: 'Litera săptămânii', text: 'Literele de săptămâna aceasta, după abecedar, cu fișele lor.', href: '/saptamana', keys: ['saptamana', 'saptamanii', 'saptamani', 'abecedar', 'abecedarul'] },
  { id: 'grupa', title: 'Fișe pentru grupă cu nume', text: 'Lipești lista grupei și primești câte o fișă cu numele fiecărui copil.', href: '/grupa', keys: ['grupa', 'grupei', 'grupe', 'nume', 'numele', 'numelui', 'lista', 'toata'] },
  { id: 'nume', title: 'Fișa cu numele copilului', text: 'Numele copilului, de trasat, de tipar sau de mână.', href: '/nume', keys: ['nume', 'numele', 'numelui', 'prenume', 'copilului'] },
  { id: 'planificare', title: 'Planificare', text: 'Planificarea calendaristică 2026–2027, în Word și PDF.', href: '/planificare', keys: ['planificare', 'planificarea', 'planificari', 'calendaristica', 'proiectare'] },
  { id: 'evaluare-nationala', title: 'Evaluarea Națională II', text: 'Trei teste de antrenament pentru clasa a II-a, cu barem.', href: EN2_PATH, keys: ['evaluare', 'evaluarea', 'evaluari', 'nationala', 'test', 'teste', 'testul', 'en', 'en2', 'barem', 'proba', 'probe'] },
  { id: 'planse', title: 'Planșe și diplome', text: 'Alfabetul pentru perete, cartonașe, jetoane, diplome cu nume.', href: '/planse', keys: ['plansa', 'planse', 'diploma', 'diplome', 'cartonase', 'jetoane', 'perete', 'orar'] },
  { id: 'caiete', title: 'Caiete de lucru', text: 'Tot alfabetul sau toate cifrele, într-un caiet de printat.', href: '/caiete', keys: ['caiet', 'caiete', 'caietul'] },
];

const fits = (token: string, keys: string[]) => keys.some((k) => k === token || (token.length >= 4 && k.length >= 4 && (k.startsWith(token) || token.startsWith(k))));

/** „cum se scrie m”, „cum se scrie litera ș”, „animatie cifra 7”, „litera m”: the page of that letter or digit. */
function letterPage(q: string): ToolResult | null {
  const text = q.trim().toLocaleLowerCase('ro');
  const asked = /(cum se scri[eu]|scrie|scriu|anima[tț]i[ea]?)/.test(fold(text));
  const m = text.match(/(?:^|\s)(?:(?:litera|cifra)\s+)?(\S)$/u);
  if (!m) return null;
  const named = /(?:^|\s)(litera|cifra)\s+\S$/u.test(text);
  if (!asked && !(named && words(text).length === 2)) return null;
  const slug = howToSlugFor(m[1]);
  const item = slug ? howToBySlug(slug) : undefined;
  if (!item) return null;
  return { id: `cum-se-scrie:${item.slug}`, title: `Cum se scrie ${nameOf(item)}`, text: 'Animația: de unde începe fiecare linie, încotro merge și în ce ordine.', href: howToPath(item.slug) };
}

/** The tools that fit a search, best first (at most four). Nothing for an empty search. */
export function searchTools(q: string): ToolResult[] {
  const tokens = words(q).filter((w) => !['se', 'de', 'la', 'cu', 'pe', 'si', 'in', 'pentru', 'fisa', 'fise'].includes(w));
  if (!tokens.length) return [];
  const out: ToolResult[] = [];
  const letter = letterPage(q);
  if (letter) out.push(letter);
  const scored = TOOLS.map((t) => ({ t, n: tokens.filter((w) => fits(w, t.keys)).length })).filter((x) => x.n > 0);
  scored.sort((a, b) => b.n - a.n);
  for (const { t } of scored) if (!out.some((o) => o.href === t.href)) out.push({ id: t.id, title: t.title, text: t.text, href: t.href });
  return out.slice(0, 4);
}
