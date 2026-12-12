import type { LucideIcon } from 'lucide-react';
import { Camera, Pencil, Files, Users, CalendarCheck, CalendarRange, ClipboardCheck, LayoutGrid, PenLine, QrCode, Puzzle } from 'lucide-react';
import { HOMEWORK_ENABLED } from '@/lib/features';
import { dinPozaEnabled } from '@/lib/din-poza/flag';

export interface NavLink {
  href: string;
  label: string;
  /** One line under the label in the dropdown and the phone menu. */
  text?: string;
  icon: LucideIcon;
  /** Shown only while the Advent calendar runs (it hides itself after Christmas). */
  seasonal?: 'advent';
}

export interface NavGroup {
  id: string;
  label: string;
  links: NavLink[];
}

export type NavItem = ({ kind: 'link' } & NavLink) | ({ kind: 'group' } & NavGroup);

/**
 * The one name of each page, used by the menu, the footer, the dashboards and the buttons
 * (a test checks the footer and the dashboards against it).
 */
export const PAGE_NAMES = {
  '/generator': 'Fă o fișă',
  '/din-poza': 'Din poză',
  '/cauta': 'Fișe',
  '/grupa': 'Fișe pentru grupă cu nume',
  '/saptamana': 'Litera săptămânii',
  '/planificare': 'Planificare',
  '/evaluare-nationala-clasa-a-2-a': 'Evaluarea Națională II',
  '/planse': 'Planșe și diplome',
  '/cum-se-scrie': 'Cum se scriu literele',
  '/joaca': 'Jocuri',
  '/nume': 'Fișa cu numele copilului',
  '/caiete': 'Caiete de lucru',
  '/fise': 'Fișe gratuite',
  '/fise-de-lucru': 'Fișe pe clase și teme',
  '/capitole': 'Toate capitolele',
  '/programa': 'Fișe pe programă',
  '/advent': 'Calendar de Advent',
  '/preturi': 'Prețuri',
  '/panou/cadru': 'Panoul cadrului didactic',
  '/panou/parinte': 'Panoul pentru părinți',
} as const;

export type NamedPage = keyof typeof PAGE_NAMES;

/**
 * The main menu: the same four entries for everyone, whatever role was chosen (the role only picks the dashboard).
 * „Fișe” (/cauta) is the one door to every sheet; „Jocuri” are the games on the screen, for the child at home.
 * „Caiet KDP” (/book) is the owner's own tool: in no menu, not in the sitemap, not indexed.
 */
export const NAV_ITEMS: NavItem[] = [
  { kind: 'link', href: '/cauta', label: PAGE_NAMES['/cauta'], icon: Files },
  { kind: 'link', href: '/generator', label: PAGE_NAMES['/generator'], icon: Pencil },
  // „Fișă din poză” (/din-poza): in the menu while it is switched on (NEXT_PUBLIC_DIN_POZA)
  ...(dinPozaEnabled() ? [{ kind: 'link' as const, href: '/din-poza', label: PAGE_NAMES['/din-poza'], text: 'Fotografiezi pagina, primești fișa sau testul', icon: Camera }] : []),
  {
    kind: 'group',
    id: 'clasa',
    label: 'Pentru clasă',
    links: [
      { href: '/grupa', label: PAGE_NAMES['/grupa'], text: 'Câte o fișă cu numele fiecărui copil', icon: Users },
      { href: '/saptamana', label: PAGE_NAMES['/saptamana'], text: 'Literele de săptămâna aceasta, cu fișele lor', icon: CalendarCheck },
      { href: '/planificare', label: PAGE_NAMES['/planificare'], text: 'Planificarea calendaristică 2026–2027', icon: CalendarRange },
      { href: '/evaluare-nationala-clasa-a-2-a', label: PAGE_NAMES['/evaluare-nationala-clasa-a-2-a'], text: 'Trei teste de antrenament, cu barem', icon: ClipboardCheck },
      { href: '/planse', label: PAGE_NAMES['/planse'], text: 'Alfabetul pentru perete, cartonașe, diplome', icon: LayoutGrid },
      { href: '/cum-se-scrie', label: PAGE_NAMES['/cum-se-scrie'], text: 'Fiecare literă și cifră, linie cu linie, cu animație', icon: PenLine },
      ...(HOMEWORK_ENABLED ? [{ href: '/#tema', label: 'Temă pentru părinți', text: 'Link și cod QR, gratuit pentru părinți', icon: QrCode }] : []),
    ],
  },
  { kind: 'link', href: '/joaca', label: PAGE_NAMES['/joaca'], text: 'Jocuri calme pe telefon sau tabletă', icon: Puzzle },
];

/**
 * The other pages that list sheets, and the two tools that are in no menu: out of the menu and the footer since „Fișe”
 * is the one library, linked in plain text from its last line („Alte moduri de a răsfoi”) and kept in the sitemap.
 * Each of them links back to the library („Vezi toate fișele, cu filtre”).
 */
export const LIBRARY_MORE: NamedPage[] = ['/fise-de-lucru', '/capitole', '/programa', '/fise', '/caiete', '/nume'];

/** Every address the menu can open. */
export function navHrefs(items: NavItem[] = NAV_ITEMS): string[] {
  return items.flatMap((i) => (i.kind === 'link' ? [i.href] : i.links.map((l) => l.href)));
}
