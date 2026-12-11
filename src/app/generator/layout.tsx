import type { Metadata } from 'next';
import { routeMetadata } from '@/lib/seo/metadata';

// The page is a client component and cannot export metadata; this layout only gives it a title, description and canonical.
export const metadata: Metadata = routeMetadata('/generator');

/**
 * A sheet opened from the library (/generator?item=… or ?fisa=…) shows the sheet first and keeps the steps that
 * choose one behind „Schimbă setările”. The page is the same static HTML for every address, so until its scripts
 * run it would show those steps: this line, run as the HTML arrives, hides them for such an address (the page
 * removes the style once it has decided what to show). Without scripts nothing is hidden.
 */
const HIDE_SETTINGS_FOR_OPENED_SHEET =
  "try{if(/[?&](item|fisa)=/.test(location.search)){var s=document.createElement('style');s.id='fisa-deschisa';s.textContent='[data-settings-body]{display:none!important}';document.head.appendChild(s)}}catch(e){}";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: HIDE_SETTINGS_FOR_OPENED_SHEET }} />
      {children}
    </>
  );
}
