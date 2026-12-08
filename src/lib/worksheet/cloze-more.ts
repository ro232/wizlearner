/**
 * „Completează textul”, „Altă variantă”: more ready texts with gaps for each class, written for this sheet (never taken
 * from a textbook), under the rules of the four first ones (lit-cloze.ts CLOZE_EXAMPLES): clasa pregătitoare at most 30
 * words of one to three syllables, without diphthongs, hiatus or the letter groups; clasa I under 75 words; clasa a II-a
 * up to 120. The title on the first line, the gaps between [brackets]; every gap has one word of the bank that fits it best.
 *
 * The first variant of a ready text is the text itself; the variants 2, 3, … take in turn the texts of its class written
 * here (in an order of their own for each item), then the other ready texts of the class.
 */

import { CLOZE_EXAMPLES, type ClozeExample } from './lit-cloze';
import { LIT_LEVELS, type LitLevel } from './lit-sets';
import { VARIANT_DEFAULT } from './variant';

const ex = (text: string): ClozeExample => ({ title: text.split('\n')[0], text });

export const MORE_CLOZE: Record<LitLevel, ClozeExample[]> = {
  CP: [
    ex('La mare\nRadu este la mare cu tata. Radu sapă cu o [lopată] în [nisip]. Tata stă pe [plajă] la umbră. Pe apă e o [barcă] cu pânze. Radu sare în [valuri].'),
    ex('Un tort mare\nAzi este o zi bună. Mama are un [tort] mare. Pe tort sunt șase [lumânări]. Dan [suflă] tare. Sora are un [balon] roșu. Toți [cântă] vesel.'),
    ex('Pe lac\nAna este cu tata la lac. Pe apă sunt [rațe]. Un [pește] sare din apă. Ana are un coș cu [mere]. Tata stă pe o [bancă]. Pe mal sunt [flori].'),
    ex('Zăpada\nAfară este [frig]. Pe jos e multă zăpadă. Dan are un [fular] lung. Ana are [mănuși] calde. Dan și Ana fac un om de [zăpadă]. Omul are nas de [morcov].'),
    ex('La fermă\nVlad este la fermă cu bunicul. Acolo e o [vacă] mare. Calul mănâncă [fân]. Pe gard stă un [cocoș]. Bunicul are o [capră] albă. Vlad are un [morcov] pentru cal.'),
    ex('În parc\nAna și Radu sunt în parc. Ana urcă pe [tobogan]. Radu stă pe o [bancă]. În parc sunt [flori] și [pomi]. Un [cățel] latră la Radu.'),
    ex('Melcul\nUn melc stă pe o [frunză]. Melcul are o [casă] mică. El urcă pe un [pom]. Vine o [rață]. Melcul se [ascunde] în casă.'),
    ex('La munte\nTudor este la munte. Tudor are un [cort] mic. Lângă cort e un [brad] mare. Sus e o [lună] plină. Tata are o [lanternă]. În tufe e o [vulpe].'),
    ex('Coșul cu fructe\nMama are un [coș] mare. În coș sunt [mere] și [prune]. Ana [spală] fructele. Dan are o [banană]. Toți [mănâncă] cu poftă.'),
    ex('Trenul\nUn tren lung stă în [gară]. Tata și Sara urcă în [vagon]. Trenul [pornește]. Sara vede pe drum un [lac] și o [vacă].'),
  ],
  I: [
    ex('La patinoar\nSâmbătă, Maria merge cu tata la [patinoar]. Ea își pune patinele și o [cască]. La început, Maria se ține de [mână] cu tata. Apoi alunecă singură pe [gheață]. ' +
      'Lângă ea, un băiat cade, dar se ridică [repede]. După o oră, Maria are obrajii [roșii]. Acasă, mama îi dă o cană cu [ceai] cald.'),
    ex('Cățelul nou\nDe ziua lui, Andrei a primit un [cățel]. Îl cheamă Bobi. Cățelul are blana [maro] și o pată albă pe ureche. Andrei îi dă de mâncare în fiecare [dimineață]. ' +
      'Seara, ies împreună la [plimbare]. Bobi aleargă după o [minge] și latră [vesel]. Noaptea doarme într-un [coș] lângă pat.'),
    ex('Primăvara\nZăpada s-a [topit]. Soarele încălzește [pământul]. Pe ramurile copacilor apar [muguri]. În grădină au răsărit [ghioceii] și viorelele. ' +
      'Rândunelele s-au întors la [cuib]. Copiii ies afară fără [căciuli]. Bunicul sapă [straturile] pentru legume.'),
    ex('La medic\nAna tușește de două zile. Mama o duce la [medic]. Doamna doctor o ascultă cu atenție. Apoi se uită în gâtul ei cu o [lanternă] mică. Ana are [febră]. ' +
      'Doctorița îi dă un [sirop] dulce. Ana trebuie să stea în [pat] trei zile. Ea bea mult [ceai] cu miere.'),
    ex('La bibliotecă\nVineri, clasa noastră merge la [bibliotecă]. Acolo sunt rafturi pline cu [cărți]. Doamna bibliotecară ne citește o [poveste] despre un dragon. ' +
      'Apoi fiecare copil alege o carte. Eu aleg una cu [poze] cu animale. Trebuie să o aduc înapoi peste o [săptămână]. Acasă, o citesc cu [sora] mea.'),
    ex('Furnica\nO furnică mică găsește o [firimitură] de pâine. Firimitura este [grea], dar furnica nu renunță. Ea o trage spre [mușuroi]. ' +
      'Pe drum, o ajută alte [furnici]. Împreună, ele duc pâinea [acasă]. Acolo, toate furnicile au ce [mânca].'),
    ex('Excursia\nAzi clasa I pleacă în [excursie]. Copiii urcă în [autocar] cu rucsacii în spate. Ei merg la o [peșteră]. Ghidul aprinde [lumina]. ' +
      'Pe pereți strălucesc pietre ca niște [stele]. În peșteră e [răcoare]. La întoarcere, toți [cântă] în autocar.'),
    ex('Ploaia\nCerul s-a umplut de [nori]. Picături mari bat în [geam]. Ioana își ia [cizmele] de cauciuc și [umbrela]. Ea sare prin bălți și râde. ' +
      'După ploaie, pe cer apare un [curcubeu]. Florile din grădină sunt [ude].'),
    ex('Pisoiul pierdut\nÎntr-o seară, Radu aude un [mieunat] în curte. Sub o tufă stă un pisoi [mic] și ud. Radu îl ia în [brațe] și îl duce în casă. ' +
      'Mama îi dă o farfurie cu [lapte]. Pisoiul bea tot și apoi [toarce]. A doua zi, vecina vine să-și ia [pisoiul] acasă.'),
    ex('Ziua sportului\nAstăzi la școală este [ziua] sportului. Copiii aleargă în [curte]. Matei câștigă cursa și primește o [medalie]. Ilinca sare cel mai [departe]. ' +
      'Fetele și băieții joacă apoi [fotbal]. La final, doamna învățătoare îi [laudă] pe toți.'),
  ],
  II: [
    ex('La muzeu\nMarți, elevii clasei a II-a au vizitat Muzeul Satului. Acolo au văzut case vechi din [lemn], cu acoperișuri de stuf. Într-o casă era un război de [țesut] și o sobă mare. ' +
      'Ghidul le-a povestit cum trăiau oamenii de [demult]. Copiii au aflat că apa se aducea de la [fântână], iar pâinea se cocea în [cuptor]. ' +
      'La final, fiecare a încercat să modeleze un vas din [lut]. Acasă, Ana le-a arătat părinților vasul ei, puțin [strâmb], dar frumos.'),
    ex('Experimentul\nLa ora de științe, doamna învățătoare a adus trei pahare cu [apă]. În primul pahar am pus sare, în al doilea [zahăr], iar în al treilea nisip. ' +
      'Am amestecat cu o linguriță și am [observat] ce se întâmplă. Sarea și zahărul s-au [dizolvat], dar nisipul s-a lăsat la [fund]. ' +
      'Am notat rezultatele într-un [tabel]. Am învățat că unele substanțe se dizolvă în apă, iar altele nu.'),
    ex('Vacanța de iarnă\nÎn vacanța de iarnă, familia mea a plecat la [munte]. Am stat la bunici, într-o casă de lemn de la marginea [pădurii]. ' +
      'În fiecare dimineață, tata mă învăța să [schiez] pe o pârtie mică. La început cădeam des, dar până la sfârșitul săptămânii am coborât fără să mă [opresc]. ' +
      'După-amiaza ne dădeam cu [sania] și ne bulgăream. Seara stăteam lângă [sobă] și jucam jocuri de societate. A fost cea mai frumoasă [vacanță].'),
    ex('Grădina școlii\nÎn spatele școlii noastre există o grădină mică. În aprilie, fiecare clasă a primit câte un [strat]. Noi am plantat [răsaduri] de roșii, ceapă și salată. ' +
      'Am udat plantele cu [stropitoarea] de două ori pe săptămână. Am smuls și [buruienile] care creșteau printre ele. În iunie, roșiile s-au [copt]. ' +
      'Le-am cules și fiecare elev a luat câteva [acasă].'),
    ex('Bicicleta stricată\nÎn drum spre casă, lui Victor i s-a dezumflat o [roată] a bicicletei. Era departe de casă și începuse să se [întunece]. ' +
      'Un băiat din cartier, Sorin, l-a văzut și s-a oprit să-l [ajute]. Avea în rucsac o [pompă] mică. Împreună au umflat roata și au verificat [frânele]. ' +
      'Victor i-a mulțumit și i-a promis că îl va ajuta și el când va avea nevoie. De atunci, cei doi sunt [prieteni] buni.'),
    ex('Cuibul de barză\nÎn satul bunicilor, pe un stâlp de lângă drum, se află un cuib [mare] de barză. În fiecare [primăvară], aceeași pereche de berze se întoarce din țările calde. ' +
      'Ele repară cuibul cu [crengi] și paie. Apoi barza depune [ouă], iar după câteva săptămâni ies puii. Părinții le aduc de mâncare broaște și [insecte]. ' +
      'Până la sfârșitul verii, puii învață să [zboare]. Toamna, toată familia pleacă din nou spre [sud].'),
    ex('Povestea bunicului\nDuminică seara, bunicul ne-a povestit cum mergea el la școală când era [copil]. Școala era în satul vecin, la trei kilometri de [casă]. ' +
      'Iarna, drumul era acoperit de [zăpadă] și bunicul purta opinci. În clasă era o singură [sobă], pe care o încălzeau cu lemne aduse de elevi. ' +
      'Copiii scriau pe [tăblițe], nu în caiete. Ne-am [mirat] cât de greu era atunci.'),
    ex('Vizita pompierilor\nJoi, la școala noastră au venit doi [pompieri]. Ei ne-au arătat mașina roșie, cu o [scară] foarte lungă. ' +
      'Am aflat ce trebuie să facem dacă izbucnește un [incendiu]: să nu ne ascundem și să sunăm la 112. Apoi fiecare copil a probat [casca] unui pompier. ' +
      'Era mult mai [grea] decât credeam. La plecare, pompierii ne-au dăruit câte o [diplomă] de mic salvator.'),
    ex('Atelierul de mărțișoare\nLa sfârșitul lui februarie, clasa noastră a organizat un atelier de [mărțișoare]. Fiecare elev a adus fire de [ață] albă și roșie, mărgele și bucăți de fetru. ' +
      'Am împletit șnururile, apoi am lipit pe ele [flori] și fluturi decupați. Doamna învățătoare ne-a povestit că mărțișorul vestește venirea [primăverii]. ' +
      'Am pus mărțișoarele în cutii [colorate]. Pe 1 martie, le-am dăruit [mamelor] și bunicilor.'),
    ex('Clubul de robotică\nMiercurea, după ore, merg la clubul de [robotică] al școlii. Acolo construim roboți din piese colorate și îi programăm pe [tabletă]. ' +
      'Săptămâna trecută, echipa mea a făcut un robot care [urmărește] o linie neagră pe podea. La început, robotul ieșea mereu de pe [traseu]. ' +
      'Am schimbat de câteva ori programul până a mers [perfect]. Luna viitoare vom participa la un [concurs] între școli.'),
  ],
};

/** The ready text of a class shown for the item `seedItem` in variant `v` (`base`: its own ready text, 1-based). */
export function clozeExampleFor(seedItem: string, base: number, v: number): ClozeExample {
  const own = CLOZE_EXAMPLES[base - 1];
  if (v === VARIANT_DEFAULT) return own;
  const level = LIT_LEVELS.cloze[base - 1] as LitLevel;
  const others = CLOZE_EXAMPLES.filter((_, i) => i !== base - 1 && LIT_LEVELS.cloze[i] === level);
  const order = [...shuffle(MORE_CLOZE[level], rng(seedOf(`${seedItem}:whole`))), ...others];
  return order[(v - 2) % order.length];
}

// ───────────────────────── seeded randomness (as in the other games) ─────────────────────────

function seedOf(text: string): number {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619);
  return h >>> 0;
}

function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(xs: readonly T[], rand: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
