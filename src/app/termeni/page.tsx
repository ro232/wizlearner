import Link from 'next/link';
import type { Metadata } from 'next';
import { LegalPage, LEGAL_UPDATED } from '@/components/layout/legal-page';
import { OPERATOR, operatorSentence } from '@/lib/legal';
import { pageMetadata } from '@/lib/seo/metadata';
import { BRAND_NAME } from '@/lib/brand';

export const metadata: Metadata = pageMetadata({
  title: 'Termeni și condiții',
  description: `Termenii de folosire ${BRAND_NAME}: ce poți face cu fișele și caietele, licența imaginilor, codurile de acces și datele de contact.`,
  path: '/termeni',
});

export default function TermsPage() {
  return (
    <LegalPage title="Termeni și condiții" updated={LEGAL_UPDATED}>
      <p>{operatorSentence()} Folosind {BRAND_NAME}, accepți termenii de mai jos.</p>

      <h2>Contul tău</h2>
      <ul>
        <li>Fișele gratuite merg și fără cont. Contul e nevoie doar ca să salvezi fișe, copii și abonamentul.</li>
        <li>Când îți faci cont (cu e-mail și parolă, cu linkul primit pe e-mail sau cu Google), bifezi că ai citit și accepți acești termeni și <Link href="/confidentialitate">Politica de confidențialitate</Link>. Păstrăm data acceptării și versiunea termenilor acceptați.</li>
        <li>Dacă schimbăm termenii în mod important, îți cerem din nou acordul, în pagina contului.</li>
        <li>Îți poți șterge singur contul oricând, din pagina „Contul tău” → „Șterge contul”. Se șterg contul, adresa de e-mail, fișele salvate, copiii salvați și istoricul descărcărilor, iar un abonament activ este anulat înainte. Ștergerea nu poate fi anulată. Facturile se păstrează cât cere legea.</li>
      </ul>

      <h2>Ce poți face cu fișele</h2>
      <ul>
        <li>Varianta gratuită și cea completă: poți printa și folosi fișele acasă, la grădiniță sau la școală, pentru oricâți copii ai.</li>
        <li>Caietele generate pe pagina „Caiet KDP” cu varianta completă le poți publica și vinde sub numele tău, de exemplu pe Amazon KDP.</li>
        <li>Nu poți revinde fișele ca pachete de fișiere pe alte platforme de fișe sau șabloane.</li>
      </ul>

      <h2>Imagini</h2>
      <p>Imaginile de lângă cuvinte provin din Twemoji (licență CC-BY 4.0). Variantele în contur, de colorat, sunt adaptate de noi din aceste imagini. Atribuirea apare în caiete, pe fișele cu imagini în contur și pe site și trebuie păstrată.</p>

      <h2>Coduri de acces</h2>
      <p>Un cod de acces se poate activa o singură dată, pe un singur cont. Nu poate fi transferat după activare.</p>

      <h2>Răspundere</h2>
      <p>
        Facem tot ce putem ca fișele să fie corecte și site-ul să funcționeze, dar serviciul este oferit „ca atare”. Verifică un PDF
        înainte de a-l tipări în multe exemplare sau de a-l publica.
      </p>

      <h2>Contact</h2>
      {OPERATOR.email || OPERATOR.phone ? (
        <p>
          Pentru orice întrebare ne găsești
          {OPERATOR.email && <> pe e-mail, la <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a></>}
          {OPERATOR.email && OPERATOR.phone && ' sau'}
          {OPERATOR.phone && <> la telefon, {OPERATOR.phone}</>}.
        </p>
      ) : (
        <p>Datele de contact ale firmei care operează site-ul vor fi afișate aici și în subsolul paginii.</p>
      )}
    </LegalPage>
  );
}
