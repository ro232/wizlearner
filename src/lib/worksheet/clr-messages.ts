/**
 * „Altă variantă” for the messages: the cards the child of clasa pregătitoare writes („Scriu un mesaj”, note:1–10) and the
 * messages the pupil of clasa a II-a reads („Citește mesajul”, msg:1–9). Each kind keeps its form (a greeting card stays a
 * greeting card) and changes its situation: who writes to whom, why, when, where, what to bring.
 *
 * - The cards: each has its situations (another occasion, another person, other words), each with two banks of words to
 *   choose from; variant 2, 3, … goes through the situations, then through their second banks.
 * - The messages: the invitation, the poster, the notes, the card, the announcement and the shopping list are put together
 *   from their parts (names, days, hours, places, what happens), so that every question has its answer in the message and
 *   the wrong answers are not in it; the recipes and the timetables are written whole.
 */
import type { MessageQuestion, MessageSet, NotePiece, NoteSet } from './clr';
import { shuffle } from './page-kit';

// ───────────────────────── Scriu un mesaj (clasa pregătitoare) ─────────────────────────

const NAME: NotePiece = { blank: 'name' };
const BANK: NotePiece = { blank: 'bank' };

interface NoteSituation {
  instruction: string;
  pictures: [string, string];
  lines: NotePiece[][];
  draw: string;
  /** Two banks of words to choose from. */
  banks: [[string, string][], [string, string][]];
}

/** The situations of each card, by its number (the title stays the card's own). */
export const NOTE_SITUATIONS: Record<number, NoteSituation[]> = {
  // Felicitarea
  1: [
    {
      instruction: 'Scrie felicitarea de Crăciun: numele prietenului, ce îi dorești, numele tău.',
      pictures: ['🎄', '🎅'],
      lines: [['CRĂCIUN FERICIT,', NAME, '!'], ['ÎȚI DORESC', BANK, '!'], ['CU DRAG,', NAME]],
      draw: 'Desenează bradul de Crăciun.',
      banks: [[['BUCURIE', '😀'], ['CADOURI', '🎁'], ['ZĂPADĂ', '❄️']], [['SĂNĂTATE', '🍎'], ['PRIETENI', '🤝'], ['POVEȘTI', '📚']]],
    },
    {
      instruction: 'Scrie felicitarea de Anul Nou: cui îi scrii, ce îi dorești, numele tău.',
      pictures: ['🎉', '⭐'],
      lines: [['LA MULȚI ANI,', NAME, '!'], ['UN AN NOU CU', BANK, '!'], ['CU DRAG,', NAME]],
      draw: 'Desenează cum sărbătorești Anul Nou.',
      banks: [[['SĂNĂTATE', '🍎'], ['ZÂMBETE', '🙂'], ['VACANȚE', '⛱️']], [['BUCURIE', '😀'], ['PRIETENI', '🤝'], ['CĂRȚI', '📚']]],
    },
    {
      instruction: 'Scrie felicitarea de Paște: cui îi scrii, ce îi dorești, numele tău.',
      pictures: ['🐰', '🌷'],
      lines: [['PAȘTE FERICIT,', NAME, '!'], ['ÎȚI DORESC', BANK, '!'], ['CU DRAG,', NAME]],
      draw: 'Desenează un ou de Paște.',
      banks: [[['SĂNĂTATE', '🍎'], ['BUCURIE', '😀'], ['SOARE', '☀️']], [['FLORI', '🌷'], ['ZÂMBETE', '🙂'], ['PRIETENI', '🤝']]],
    },
    {
      instruction: 'Scrie felicitarea de 1 Iunie: numele prietenului, ce îi dorești, numele tău.',
      pictures: ['🎈', '🪁'],
      lines: [['LA MULȚI ANI DE 1 IUNIE,', NAME, '!'], ['ÎȚI DORESC', BANK, '!'], ['CU DRAG,', NAME]],
      draw: 'Desenează cum vă jucați împreună de Ziua Copilului.',
      banks: [[['JOACĂ', '⚽'], ['VACANȚĂ', '⛱️'], ['JUCĂRII', '🧸']], [['BUCURIE', '😀'], ['ÎNGHEȚATĂ', '🍦'], ['PRIETENI', '🤝']]],
    },
    {
      instruction: 'Scrie felicitarea de 8 Martie pentru mama: ce îi dorești și numele tău.',
      pictures: ['🌷', '❤️'],
      lines: [['LA MULȚI ANI, MAMA!'], ['ÎȚI DORESC', BANK, '!'], ['TE IUBESC,', NAME]],
      draw: 'Desenează un buchet de flori pentru mama.',
      banks: [[['SĂNĂTATE', '🍎'], ['FLORI', '🌷'], ['ZÂMBETE', '🙂']], [['BUCURIE', '😀'], ['SOARE', '☀️'], ['ODIHNĂ', '🛏️']]],
    },
    {
      instruction: 'Scrie o felicitare pentru bunicul, de ziua lui: ce îi dorești și numele tău.',
      pictures: ['🎂', '👴'],
      lines: [['LA MULȚI ANI, BUNICULE!'], ['ÎȚI DORESC', BANK, '!'], ['CU DRAG,', NAME]],
      draw: 'Desenează ce vă place să faceți împreună.',
      banks: [[['SĂNĂTATE', '🍎'], ['BUCURIE', '😀'], ['ODIHNĂ', '🛏️']], [['ZÂMBETE', '🙂'], ['SOARE', '☀️'], ['POVEȘTI', '📚']]],
    },
  ],
  // Biletul
  2: [
    {
      instruction: 'Scrie un bilet pentru tata: unde ești și numele tău.',
      pictures: ['📝', '🏠'],
      lines: [['TATA,'], ['SUNT LA', BANK, '.'], ['VIN ACASĂ LA PRÂNZ.'], ['PUPICI,', NAME]],
      draw: 'Desenează locul unde ești.',
      banks: [[['VECINI', '🏡'], ['BIBLIOTECĂ', '📚'], ['CIRC', '🤡']], [['TEREN', '⚽'], ['MAGAZIN', '🛒'], ['BUNICI', '👵']]],
    },
    {
      instruction: 'Scrie un bilet pentru bunica: cu cine ai plecat și numele tău.',
      pictures: ['📝', '👵'],
      lines: [['BUNICO,'], ['AM PLECAT CU', BANK, '.'], ['NE ÎNTOARCEM LA CINĂ.'], ['CU DRAG,', NAME]],
      draw: 'Desenează cu cine ai plecat.',
      banks: [[['MAMA', '👩'], ['TATA', '👨'], ['BUNICUL', '👴']], [['SORA MEA', '👧'], ['FRATELE', '👦'], ['TATA', '👨']]],
    },
    {
      instruction: 'Scrie un bilet ca mama să nu uite ceva: ce să nu uite și numele tău.',
      pictures: ['📝', '🔔'],
      lines: [['MAMA,'], ['NU UITA DE', BANK, '!'], ['ÎȚI MULȚUMESC,', NAME]],
      draw: 'Desenează ce nu trebuie să uite mama.',
      banks: [[['SERBARE', '🎤'], ['TORT', '🎂'], ['FLORI', '🌷']], [['CADOU', '🎁'], ['MECI', '⚽'], ['UMBRELĂ', '☂️']]],
    },
    {
      instruction: 'Scrie un bilet pentru un prieten: numele lui, unde îl aștepți, numele tău.',
      pictures: ['📝', '⚽'],
      lines: [['DRAGĂ', NAME, ','], ['TE AȘTEPT LA', BANK, '.'], ['VINO DUPĂ ȘCOALĂ!'], [NAME]],
      draw: 'Desenează ce veți face împreună.',
      banks: [[['PARC', '🏞️'], ['TEREN', '⚽'], ['BIBLIOTECĂ', '📚']], [['LEAGĂNE', '🛝'], ['MINE', '🏠'], ['BUNICI', '👵']]],
    },
    {
      instruction: 'Scrie un bilet pentru tata: pe cine ai hrănit și numele tău.',
      pictures: ['📝', '🦴'],
      lines: [['TATA,'], ['AM HRĂNIT', BANK, '.'], ['AM UDAT ȘI FLORILE.'], ['CU DRAG,', NAME]],
      draw: 'Desenează animalul pe care l-ai hrănit.',
      banks: [[['PISICA', '🐱'], ['CĂȚELUL', '🐶'], ['PEȘTIȘORII', '🐟']], [['PAPAGALUL', '🦜'], ['IEPURAȘUL', '🐰'], ['ȚESTOASA', '🐢']]],
    },
  ],
  // Invitația
  3: [
    {
      instruction: 'Scrie o invitație pentru un prieten: numele lui, la ce îl inviți, numele tău.',
      pictures: ['🎉', '🧺'],
      lines: [['DRAGĂ', NAME, ','], ['TE INVIT LA UN', BANK, '.'], ['TE AȘTEPT SÂMBĂTĂ!'], [NAME]],
      draw: 'Desenează ce veți face împreună.',
      banks: [[['PICNIC', '🧺'], ['MECI', '⚽'], ['CONCERT', '🎸']], [['FILM', '📺'], ['JOC', '🎲'], ['SPECTACOL', '🎤']]],
    },
    {
      instruction: 'Scrie o invitație la joacă: numele prietenului, cu ce vă jucați, numele tău.',
      pictures: ['🛝', '⚽'],
      lines: [['DRAGĂ', NAME, ','], ['HAI SĂ NE JUCĂM CU', BANK, '!'], ['TE AȘTEPT ÎN PARC.'], [NAME]],
      draw: 'Desenează cum vă jucați.',
      banks: [[['MINGEA', '⚽'], ['ZMEUL', '🪁'], ['SANIA', '🛷']], [['TROTINETA', '🛴'], ['BICICLETA', '🚲'], ['DISCUL', '🥏']]],
    },
    {
      instruction: 'Scrie o invitație pentru bunica: la ce o inviți și numele tău.',
      pictures: ['👵', '🏫'],
      lines: [['BUNICO,'], ['TE INVIT LA', BANK, 'DE LA ȘCOALĂ.'], ['TE AȘTEPT CU DRAG!'], [NAME]],
      draw: 'Desenează ce vei face acolo.',
      banks: [[['SERBAREA', '🎤'], ['EXPOZIȚIA', '🖌️'], ['CONCERTUL', '🎺']], [['BALUL', '🤡'], ['CROSUL', '🏃'], ['TÂRGUL', '🧺']]],
    },
    {
      instruction: 'Scrie o invitație la tine acasă: numele prietenului, ce faceți, numele tău.',
      pictures: ['🏠', '🎉'],
      lines: [['DRAGĂ', NAME, ','], ['TE INVIT LA MINE SĂ', BANK, '.'], ['VINO DUMINICĂ!'], [NAME]],
      draw: 'Desenează ce veți face la tine acasă.',
      banks: [[['DESENĂM', '🖌️'], ['CITIM', '📚'], ['CONSTRUIM', '🧱']], [['CÂNTĂM', '🎸'], ['NE JUCĂM', '🧩'], ['DECUPĂM', '✂️']]],
    },
    {
      instruction: 'Scrie o invitație la ziua ta: numele prietenului, unde este, numele tău.',
      pictures: ['🎂', '🎈'],
      lines: [['DRAGĂ', NAME, ','], ['TE INVIT LA ZIUA MEA,'], ['ÎN', BANK, '.'], ['TE AȘTEPT CU DRAG!'], [NAME]],
      draw: 'Desenează tortul de la petrecere.',
      banks: [[['PARC', '🏞️'], ['CURTE', '🏡'], ['GRĂDINĂ', '🌷']], [['PĂDURE', '🌲'], ['CASĂ', '🏠'], ['PARC', '🏞️']]],
    },
  ],
  // Mulțumirea
  4: [
    {
      instruction: 'Mulțumește-i doamnei învățătoare: pentru ce îi mulțumești și numele tău.',
      pictures: ['🏫', '❤️'],
      lines: [['DOAMNĂ ÎNVĂȚĂTOARE,'], ['VĂ MULȚUMESC PENTRU', BANK, '.'], ['CU DRAG,', NAME]],
      draw: 'Desenează pentru ce mulțumești.',
      banks: [[['POVEȘTI', '📚'], ['AJUTOR', '🤝'], ['EXCURSIE', '🚌']], [['SERBARE', '🎤'], ['DIPLOMĂ', '🏅'], ['LECȚII', '📖']]],
    },
    {
      instruction: 'Mulțumește-i bunicii: pentru ce îi mulțumești și numele tău.',
      pictures: ['👵', '❤️'],
      lines: [['BUNICO,'], ['ÎȚI MULȚUMESC PENTRU', BANK, '.'], ['TE PUP,', NAME]],
      draw: 'Desenează-te împreună cu bunica.',
      banks: [[['FULAR', '🧣'], ['MĂNUȘI', '🧤'], ['PRĂJITURĂ', '🍰']], [['POVESTE', '📖'], ['ȘOSETE', '🧦'], ['DULCEAȚĂ', '🫙']]],
    },
    {
      instruction: 'Mulțumește-i unui prieten: numele lui, la ce te-a ajutat, numele tău.',
      pictures: ['🤝', '⭐'],
      lines: [['DRAGĂ', NAME, ','], ['MULȚUMESC CĂ M-AI AJUTAT LA', BANK, '.'], ['EȘTI UN PRIETEN BUN!'], [NAME]],
      draw: 'Desenează cum te-a ajutat prietenul.',
      banks: [[['TEME', '📝'], ['DESEN', '🖌️'], ['SPORT', '⚽']], [['CITIT', '📖'], ['CURĂȚENIE', '🧹'], ['GRĂDINĂ', '🌷']]],
    },
    {
      instruction: 'Mulțumește pentru un cadou: cui îi scrii, ce ai primit, numele tău.',
      pictures: ['🎁', '🙂'],
      lines: [['DRAGĂ', NAME, ','], ['ÎȚI MULȚUMESC PENTRU', BANK, '.'], ['ÎMI PLACE FOARTE MULT!'], ['CU DRAG,', NAME]],
      draw: 'Desenează cadoul primit.',
      banks: [[['MINGE', '⚽'], ['URSULEȚ', '🧸'], ['PUZZLE', '🧩']], [['TROTINETĂ', '🛴'], ['ZMEU', '🪁'], ['ROBOT', '🤖']]],
    },
    {
      instruction: 'Mulțumește-i tatălui: unde te-a dus și numele tău.',
      pictures: ['👨', '❤️'],
      lines: [['TATA,'], ['ÎȚI MULȚUMESC CĂ M-AI DUS LA', BANK, '.'], ['A FOST MINUNAT!'], [NAME]],
      draw: 'Desenează locul unde ai fost.',
      banks: [[['MARE', '⛱️'], ['MUNTE', '⛰️'], ['CIRC', '🤡']], [['ZOO', '🦁'], ['MUZEU', '🦖'], ['PATINOAR', '⛸️']]],
    },
  ],
  // Scuzele
  5: [
    {
      instruction: 'Cere-ți scuze printr-un bilet: cui îi scrii, ce ai pierdut, numele tău.',
      pictures: ['📝', '🤝'],
      lines: [['DRAGĂ', NAME, ','], ['ÎMI PARE RĂU CĂ ȚI-AM PIERDUT'], [BANK, '. TE ROG SĂ MĂ IERȚI.'], [NAME]],
      draw: 'Desenează cum vă împăcați.',
      banks: [[['CREIONUL', '✏️'], ['MINGEA', '⚽'], ['CARTEA', '📕']], [['PIXUL', '🖊️'], ['MĂNUȘA', '🧤'], ['RIGLA', '📏']]],
    },
    {
      instruction: 'Scrie un bilet prin care îți ceri scuze mamei: ce ai vărsat și numele tău.',
      pictures: ['📝', '🧽'],
      lines: [['MAMA,'], ['ÎMI PARE RĂU CĂ AM VĂRSAT'], [BANK, 'PE COVOR.'], ['NU SE VA MAI ÎNTÂMPLA.'], [NAME]],
      draw: 'Desenează cum ai ajutat la curățenie.',
      banks: [[['LAPTELE', '🥛'], ['SUCUL', '🧃'], ['CEAIUL', '🫖']], [['APA', '💧'], ['VOPSEAUA', '🖌️'], ['LAPTELE', '🥛']]],
    },
    {
      instruction: 'Cere-ți scuze printr-un bilet: cui îi scrii, ce ai rupt, numele tău.',
      pictures: ['📝', '🙏'],
      lines: [['DRAGĂ', NAME, ','], ['ÎMI PARE RĂU CĂ ȚI-AM RUPT'], [BANK, '. TE ROG SĂ MĂ IERȚI.'], [NAME]],
      draw: 'Desenează cum reparați împreună ce s-a rupt.',
      banks: [[['ZMEUL', '🪁'], ['DESENUL', '🖌️'], ['ALBUMUL', '📖']], [['FOAIA', '📄'], ['HARTA', '🗺️'], ['CARTEA', '📕']]],
    },
    {
      instruction: 'Scrie un bilet pentru doamna învățătoare: ce ai uitat acasă și numele tău.',
      pictures: ['🏫', '📝'],
      lines: [['DOAMNĂ ÎNVĂȚĂTOARE,'], ['ÎMI CER SCUZE CĂ AM UITAT'], [BANK, 'ACASĂ.'], ['NU SE VA MAI ÎNTÂMPLA.'], [NAME]],
      draw: 'Desenează ghiozdanul pregătit pentru mâine.',
      banks: [[['TEMA', '📝'], ['CARTEA', '📕'], ['RIGLA', '📏']], [['FOARFECA', '✂️'], ['PIXUL', '🖊️'], ['TRICOUL', '👕']]],
    },
    {
      instruction: 'Cere-ți scuze că ai întârziat: cui îi scrii, unde, numele tău.',
      pictures: ['🕒', '🤝'],
      lines: [['DRAGĂ', NAME, ','], ['ÎMI PARE RĂU CĂ AM ÎNTÂRZIAT LA'], [BANK, '. DATA VIITOARE VIN LA TIMP!'], [NAME]],
      draw: 'Desenează-te ajungând la timp.',
      banks: [[['JOACĂ', '⚽'], ['FILM', '📺'], ['PLIMBARE', '🚲']], [['PICNIC', '🧺'], ['ZIUA TA', '🎂'], ['MECI', '⚽']]],
    },
  ],
  // Lista de cumpărături
  6: [
    {
      instruction: 'Scrie lista de cumpărături de la piață: trei lucruri și numele tău.',
      pictures: ['🧺', '🥕'],
      lines: [['DE LA PIAȚĂ:'], ['1.', BANK], ['2.', BANK], ['3.', BANK], ['SCRISĂ DE', NAME]],
      draw: 'Desenează ce ai mai cumpăra de la piață.',
      banks: [[['ROȘII', '🍅'], ['CARTOFI', '🥔'], ['CEAPĂ', '🧅']], [['MERE', '🍎'], ['PERE', '🍐'], ['STRUGURI', '🍇']]],
    },
    {
      instruction: 'Scrie lista de lucruri pentru școală: trei lucruri și numele tău.',
      pictures: ['🎒', '🏫'],
      lines: [['PENTRU ȘCOALĂ:'], ['1.', BANK], ['2.', BANK], ['3.', BANK], ['SCRISĂ DE', NAME]],
      draw: 'Desenează ghiozdanul cu lucrurile noi.',
      banks: [[['CREION', '✏️'], ['RIGLĂ', '📏'], ['FOARFECĂ', '✂️']], [['PIX', '🖊️'], ['GHIOZDAN', '🎒'], ['CARTE', '📕']]],
    },
    {
      instruction: 'Scrie lista pentru picnic: trei lucruri și numele tău.',
      pictures: ['🧺', '☀️'],
      lines: [['PENTRU PICNIC:'], ['1.', BANK], ['2.', BANK], ['3.', BANK], ['SCRISĂ DE', NAME]],
      draw: 'Desenează coșul de picnic.',
      banks: [[['SUC', '🧃'], ['BISCUIȚI', '🍪'], ['PEPENE', '🍉']], [['PÂINE', '🍞'], ['BRÂNZĂ', '🧀'], ['ROȘII', '🍅']]],
    },
    {
      instruction: 'Scrie lista pentru tortul de ziua ta: trei lucruri și numele tău.',
      pictures: ['🎂', '🛒'],
      lines: [['PENTRU TORT:'], ['1.', BANK], ['2.', BANK], ['3.', BANK], ['SCRISĂ DE', NAME]],
      draw: 'Desenează tortul.',
      banks: [[['OUĂ', '🥚'], ['LAPTE', '🥛'], ['UNT', '🧈']], [['CĂPȘUNI', '🍓'], ['CIOCOLATĂ', '🍫'], ['OUĂ', '🥚']]],
    },
    {
      instruction: 'Scrie lista pentru excursie: trei lucruri și numele tău.',
      pictures: ['⛺', '🎒'],
      lines: [['PENTRU EXCURSIE:'], ['1.', BANK], ['2.', BANK], ['3.', BANK], ['SCRISĂ DE', NAME]],
      draw: 'Desenează locul excursiei.',
      banks: [[['LANTERNĂ', '🔦'], ['APĂ', '💧'], ['UMBRELĂ', '☂️']], [['RUCSAC', '🎒'], ['ȘAPCĂ', '🧢'], ['MERE', '🍎']]],
    },
  ],
  // Anunțul
  7: [
    {
      instruction: 'Scrie un anunț: ce ai pierdut și numele tău.',
      pictures: ['📢', '🔍'],
      lines: [['AM PIERDUT O', BANK, '.'], ['DACĂ AI GĂSIT-O,'], ['TE ROG SĂ MI-O ADUCI.'], ['MULȚUMESC!', NAME]],
      draw: 'Desenează lucrul pierdut, ca să poată fi recunoscut.',
      banks: [[['MINGE', '⚽'], ['MĂNUȘĂ', '🧤'], ['ȘAPCĂ', '🧢']], [['CHEIE', '🔑'], ['UMBRELĂ', '☂️'], ['CARTE', '📕']]],
    },
    {
      instruction: 'Scrie un anunț: ce ai găsit și numele tău.',
      pictures: ['📢', '🙋'],
      lines: [['AM GĂSIT UN', BANK, '.'], ['ESTE AL TĂU?'], ['VINO SĂ-L IEI DE LA MINE,'], [NAME]],
      draw: 'Desenează lucrul găsit.',
      banks: [[['CREION', '✏️'], ['URSULEȚ', '🧸'], ['FULAR', '🧣']], [['GHIOZDAN', '🎒'], ['ZMEU', '🪁'], ['CEAS', '🕒']]],
    },
    {
      instruction: 'Scrie un anunț: ce ai găsit și numele tău.',
      pictures: ['📢', '🔦'],
      lines: [['AM GĂSIT O', BANK, '.'], ['ESTE A TA?'], ['VINO S-O IEI DE LA MINE,'], [NAME]],
      draw: 'Desenează lucrul găsit.',
      banks: [[['LANTERNĂ', '🔦'], ['MINGE', '⚽'], ['MĂNUȘĂ', '🧤']], [['TROTINETĂ', '🛴'], ['RIGLĂ', '📏'], ['FOARFECĂ', '✂️']]],
    },
    {
      instruction: 'Scrie un anunț: ce animal s-a pierdut și numele tău.',
      pictures: ['📢', '🔍'],
      lines: [['S-A PIERDUT', BANK, 'MEU!'], ['ESTE MIC ȘI JUCĂUȘ.'], ['DACĂ L-AI VĂZUT, SPUNE-MI!'], [NAME]],
      draw: 'Desenează animalul pierdut.',
      banks: [[['CĂȚELUL', '🐶'], ['IEPURAȘUL', '🐰'], ['PAPAGALUL', '🦜']], [['MOTANUL', '🐈'], ['CĂȚELUL', '🐶'], ['PAPAGALUL', '🦜']]],
    },
    {
      instruction: 'Scrie un anunț: ce ai pierdut în parc și numele tău.',
      pictures: ['📢', '🏞️'],
      lines: [['AM PIERDUT UN', BANK, 'ÎN PARC.'], ['DACĂ L-AI GĂSIT,'], ['TE ROG SĂ MI-L ADUCI.'], ['MULȚUMESC!', NAME]],
      draw: 'Desenează parcul și locul unde l-ai pierdut.',
      banks: [[['BALON', '🎈'], ['TELEFON', '📱'], ['ZMEU', '🪁']], [['URSULEȚ', '🧸'], ['CEAS', '🕒'], ['FULAR', '🧣']]],
    },
  ],
  // Afișul
  8: [
    {
      instruction: 'Scrie afișul școlii: la ce îi inviți pe ceilalți și în ce zi.',
      pictures: ['📢', '🏫'],
      lines: [['VINO LA', BANK], ['ȘCOLII NOASTRE!'], ['ZIUA:', NAME], ['INTRAREA ESTE LIBERĂ!']],
      draw: 'Desenează ce se va vedea pe afiș.',
      banks: [[['CROSUL', '🏃'], ['TÂRGUL', '🧺'], ['BALUL', '🤡']], [['CONCURSUL', '🏆'], ['MECIUL', '⚽'], ['SERBAREA', '🎤']]],
    },
    {
      instruction: 'Scrie afișul: la ce îi inviți pe ceilalți și la ce oră.',
      pictures: ['📢', '🌳'],
      lines: [['VINO LA', BANK], ['DIN PARC!'], ['ORA:', NAME], ['TE AȘTEPTĂM CU DRAG!']],
      draw: 'Desenează ce se va întâmpla în parc.',
      banks: [[['CONCERTUL', '🎺'], ['PICNICUL', '🧺'], ['CIRCUL', '🤡']], [['CURSA', '🚲'], ['PARADA', '🎈'], ['JOCURILE', '🪁']]],
    },
    {
      instruction: 'Scrie afișul unui atelier: ce se face acolo și în ce zi.',
      pictures: ['📢', '✂️'],
      lines: [['ATELIER DE', BANK], ['PENTRU COPII'], ['ZIUA:', NAME], ['VINO ȘI TU!']],
      draw: 'Desenează ce faceți la atelier.',
      banks: [[['DESEN', '🖌️'], ['ORIGAMI', '📄'], ['MUZICĂ', '🎸']], [['GRĂDINĂRIT', '🌷'], ['LECTURĂ', '📚'], ['ROBOȚI', '🤖']]],
    },
    {
      instruction: 'Scrie afișul: ce are loc în curtea școlii și în ce zi.',
      pictures: ['📢', '🎉'],
      lines: [['MARE', BANK], ['ÎN CURTEA ȘCOLII!'], ['ZIUA:', NAME], ['ADU-ȚI PRIETENII!']],
      draw: 'Desenează afișul așa cum ți-l imaginezi.',
      banks: [[['CONCURS', '🏆'], ['TÂRG', '🧺'], ['CARNAVAL', '🤡']], [['SPECTACOL', '🎤'], ['PICNIC', '🧺'], ['MECI', '⚽']]],
    },
    {
      instruction: 'Scrie afișul bibliotecii: la ce îi inviți pe ceilalți și în ce zi.',
      pictures: ['📢', '📚'],
      lines: [['VINO LA', BANK], ['DE LA BIBLIOTECĂ!'], ['ZIUA:', NAME], ['TE AȘTEPTĂM!']],
      draw: 'Desenează ce se va întâmpla la bibliotecă.',
      banks: [[['CONCURSUL', '🏆'], ['EXPOZIȚIA', '🖌️'], ['ATELIERUL', '✂️']], [['ÎNTÂLNIREA', '🤝'], ['JOCURILE', '🎲'], ['POVEȘTILE', '📖']]],
    },
  ],
  // Programul zilei
  9: [
    {
      instruction: 'Scrie programul tău de sâmbătă: ce faci dimineața, după-amiaza și seara.',
      pictures: ['🕒', '🚲'],
      lines: [['PROGRAMUL DE SÂMBĂTĂ'], ['DIMINEAȚA:', BANK], ['DUPĂ-AMIAZA:', BANK], ['SEARA:', BANK]],
      draw: 'Desenează ce îți place să faci sâmbăta.',
      banks: [[['PARC', '🏞️'], ['BUNICI', '👵'], ['FILM', '📺']], [['PIAȚĂ', '🧺'], ['BICICLETĂ', '🚲'], ['CARTE', '📖']]],
    },
    {
      instruction: 'Scrie ce faci după școală: lunea, miercurea și vinerea.',
      pictures: ['🕒', '🎒'],
      lines: [['DUPĂ ȘCOALĂ'], ['LUNI:', BANK], ['MIERCURI:', BANK], ['VINERI:', BANK]],
      draw: 'Desenează activitatea ta preferată.',
      banks: [[['FOTBAL', '⚽'], ['DESEN', '🖌️'], ['CHITARĂ', '🎸']], [['TOBĂ', '🥁'], ['VIOARĂ', '🎻'], ['SPORT', '🏃']]],
    },
    {
      instruction: 'Scrie ce faci dimineața: întâi, apoi, la sfârșit.',
      pictures: ['🌅', '🕒'],
      lines: [['DIMINEAȚA MEA'], ['ÎNTÂI:', BANK], ['APOI:', BANK], ['LA SFÂRȘIT:', BANK]],
      draw: 'Desenează-te dimineața, gata de plecare.',
      banks: [[['DUȘ', '🚿'], ['CEREALE', '🥣'], ['ȘCOALĂ', '🏫']], [['PERIUȚĂ', '🪥'], ['LAPTE', '🥛'], ['GHIOZDAN', '🎒']]],
    },
    {
      instruction: 'Scrie programul tău din vacanță: ce faci luni, marți și miercuri.',
      pictures: ['⛱️', '🕒'],
      lines: [['PROGRAMUL DE VACANȚĂ'], ['LUNI:', BANK], ['MARȚI:', BANK], ['MIERCURI:', BANK]],
      draw: 'Desenează locul preferat din vacanță.',
      banks: [[['MARE', '⛱️'], ['MUNTE', '⛰️'], ['BUNICI', '👵']], [['ZOO', '🦁'], ['CIRC', '🤡'], ['PARC', '🏞️']]],
    },
    {
      instruction: 'Scrie ce faci seara: întâi, apoi, la sfârșit.',
      pictures: ['🌙', '🕒'],
      lines: [['SEARA MEA'], ['ÎNTÂI:', BANK], ['APOI:', BANK], ['LA SFÂRȘIT:', BANK]],
      draw: 'Desenează-te seara, înainte de somn.',
      banks: [[['CINĂ', '🍲'], ['DUȘ', '🚿'], ['POVESTE', '📖']], [['TEME', '📝'], ['JOACĂ', '🧸'], ['SOMN', '🛏️']]],
    },
  ],
  // Rețeta
  10: [
    {
      instruction: 'Scrie rețeta salatei de legume: două legume alese de tine.',
      pictures: ['🥣', '🥒'],
      lines: [['SALATĂ DE LEGUME'], ['TAI O', BANK], ['ȘI UN', BANK, '.'], ['PUN SARE ȘI ULEI.'], ['POFTĂ BUNĂ!']],
      draw: 'Desenează salata ta de legume.',
      banks: [[['ROȘIE', '🍅'], ['MORCOV', '🥕'], ['ARDEI', '🫑']], [['CEAPĂ', '🧅'], ['ARDEI', '🫑'], ['ROȘIE', '🍅']]],
    },
    {
      instruction: 'Scrie rețeta sandvișului tău: ce pui pe pâine.',
      pictures: ['🍞', '🧈'],
      lines: [['SANDVIȘ'], ['PUN PE PÂINE UNT'], ['ȘI', BANK, '.'], ['DEASUPRA PUN', BANK, '.'], ['POFTĂ BUNĂ!']],
      draw: 'Desenează sandvișul tău.',
      banks: [[['BRÂNZĂ', '🧀'], ['ROȘII', '🍅'], ['CASTRAVEȚI', '🥒']], [['CAȘCAVAL', '🧀'], ['ROȘII', '🍅'], ['SALATĂ', '🥬']]],
    },
    {
      instruction: 'Scrie rețeta limonadei: ce storci și ce mai pui.',
      pictures: ['🍋', '🥄'],
      lines: [['LIMONADĂ'], ['STORC O', BANK, '.'], ['PUN APĂ ȘI', BANK, '.'], ['AMESTEC BINE.'], ['NOROC!']],
      draw: 'Desenează paharul cu limonadă.',
      banks: [[['LĂMÂIE', '🍋'], ['MIERE', '🍯'], ['GHEAȚĂ', '🧊']], [['LĂMÂIE', '🍋'], ['MENTĂ', '🌿'], ['MIERE', '🍯']]],
    },
    {
      instruction: 'Scrie rețeta micului tău dejun: ce pui în castron.',
      pictures: ['🥣', '🥛'],
      lines: [['MICUL DEJUN'], ['PUN ÎN CASTRON', BANK, '.'], ['ADAUG', BANK, '.'], ['MĂNÂNC CU LINGURA.'], ['POFTĂ BUNĂ!']],
      draw: 'Desenează micul tău dejun.',
      banks: [[['LAPTE', '🥛'], ['BANANĂ', '🍌'], ['CĂPȘUNI', '🍓']], [['LAPTE', '🥛'], ['MIERE', '🍯'], ['MERE', '🍎']]],
    },
    {
      instruction: 'Scrie rețeta pizzei tale: două lucruri pe care le pui pe aluat.',
      pictures: ['🍕', '🧀'],
      lines: [['PIZZA'], ['PUN PE ALUAT', BANK], ['ȘI', BANK, '.'], ['UN ADULT O COACE.'], ['POFTĂ BUNĂ!']],
      draw: 'Desenează pizza ta.',
      banks: [[['ROȘII', '🍅'], ['CAȘCAVAL', '🧀'], ['CIUPERCI', '🍄']], [['ARDEI', '🫑'], ['PORUMB', '🌽'], ['ROȘII', '🍅']]],
    },
  ],
};

/** The number of other cards a card has (its situations, each with its two banks). */
export function noteVariantCount(n: number): number {
  return NOTE_SITUATIONS[n].length * 2;
}

/** Card n, variant k (0 for the variant 2): the situations in turn, then the same with their second bank. */
export function noteVariant(base: NoteSet, n: number, k: number): NoteSet {
  const all = NOTE_SITUATIONS[n];
  const s = all[k % all.length];
  const bank = s.banks[Math.floor(k / all.length) % 2];
  return { title: base.title, instruction: s.instruction, pictures: s.pictures, lines: s.lines, bank, draw: s.draw };
}

// ───────────────────────── Citește mesajul (clasa a II-a) ─────────────────────────

type Rand = () => number;
interface Kid { name: string; dat: string; f: boolean }

const GIRLS: [string, string][] = [['Ioana', 'Ioanei'], ['Maria', 'Mariei'], ['Ilinca', 'Ilincăi'], ['Sara', 'Sarei'], ['Ana', 'Anei'], ['Bianca', 'Biancăi'], ['Irina', 'Irinei'], ['Eva', 'Evei'], ['Daria', 'Dariei'], ['Alesia', 'Alesiei']];
const BOYS: string[] = ['Andrei', 'Matei', 'Vlad', 'Tudor', 'Radu', 'Mihai', 'Luca', 'Darius', 'Victor', 'Sebastian'];
const KIDS: Kid[] = [...GIRLS.map(([name, dat]) => ({ name, dat, f: true })), ...BOYS.map((name) => ({ name, dat: `lui ${name}`, f: false }))];

const DAYS = ['luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă', 'duminică'];
const WEEKEND = ['vineri', 'sâmbătă', 'duminică'];
const ALL_MONTHS = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];

const pickOne = <T>(xs: readonly T[], rand: Rand): T => xs[Math.floor(rand() * xs.length)];
/** `n` different items of `xs`, none of them in `not`. */
const pickOthers = <T>(xs: readonly T[], not: readonly T[], n: number, rand: Rand): T[] => shuffle(xs.filter((x) => !not.includes(x)), rand).slice(0, n);
const cap = (s: string) => s.charAt(0).toLocaleUpperCase('ro') + s.slice(1);
const date = (rand: Rand) => 2 + Math.floor(rand() * 26);

/** A question and its answer; the wrong answers are drawn from `pool` (never the right one). */
interface Ask { q: string; right: string; pool: readonly string[] }

/**
 * The questions with their answers in places that differ (all three places among the four questions), the wrong answers
 * drawn from each pool.
 */
function questionsOf(asks: Ask[], rand: Rand): MessageQuestion[] {
  const places = shuffle([0, 1, 2, Math.floor(rand() * 3)], rand);
  return asks.map((a, i) => {
    const options = pickOthers(a.pool, [a.right], 2, rand);
    options.splice(places[i], 0, a.right);
    return { q: a.q, options: options as [string, string, string], answer: places[i] };
  });
}

// ── Invitația

interface Occasion { what: string; event: string; bare: string; months: string[]; places: number[]; hours: number[]; extra: string; picture: string }
const INVITE_PLACES: { text: string; short: string }[] = [
  { text: 'în curtea bunicilor mei, pe strada Florilor, numărul 7', short: 'în curtea bunicilor' },
  { text: 'în curtea blocului nostru, lângă leagăne', short: 'în curtea blocului' },
  { text: 'la mine acasă, pe strada Teilor, numărul 12', short: 'la mine acasă' },
  { text: 'în parcul din cartier, lângă fântână', short: 'în parc' },
  { text: 'în sala de festivități a școlii', short: 'în sala școlii' },
  { text: 'pe aleea de lângă lac', short: 'lângă lac' },
];
const OCCASIONS: Occasion[] = [
  { what: 'la ziua mea de naștere', event: 'petrecerea', bare: 'petrecere', months: ALL_MONTHS, places: [0, 1, 2], hours: [15, 16, 17], extra: 'Ne vom juca afară, așa că adu-ți haine comode!', picture: '🎈' },
  { what: 'la un picnic', event: 'picnicul', bare: 'picnic', months: ['mai', 'iunie'], places: [3, 5], hours: [10, 11, 12], extra: 'Adu, te rog, o pătură și o minge!', picture: '🧺' },
  { what: 'la spectacolul de teatru al clasei mele', event: 'spectacolul', bare: 'spectacol', months: ['martie', 'aprilie', 'mai'], places: [4], hours: [10, 11, 17], extra: 'Eu voi fi lupul din poveste!', picture: '⭐' },
  { what: 'la o plimbare cu bicicletele', event: 'plimbarea', bare: 'plimbare', months: ['aprilie', 'mai', 'iunie', 'septembrie'], places: [3, 5], hours: [10, 11, 16], extra: 'Nu uita casca și o sticlă cu apă!', picture: '🚲' },
  { what: 'la serbarea de Crăciun a școlii', event: 'serbarea', bare: 'serbare', months: ['decembrie'], places: [4], hours: [11, 17, 18], extra: 'Vom cânta colinde și va veni Moș Crăciun!', picture: '🎄' },
  { what: 'la un concurs de desene cu cretă', event: 'concursul', bare: 'concurs', months: ['mai', 'iunie', 'septembrie'], places: [1, 5], hours: [10, 11, 16], extra: 'Eu am cretele colorate, tu vino cu idei!', picture: '🖌️' },
  { what: 'la o după-amiază cu jocuri de societate', event: 'întâlnirea', bare: 'întâlnire', months: ALL_MONTHS, places: [2], hours: [15, 16, 17], extra: 'Pregătesc ceai și biscuiți!', picture: '🎲' },
];
const HOURS = [10, 11, 12, 15, 16, 17, 18];

function invitation(rand: Rand, k: number): MessageSet {
  const occ = OCCASIONS[k % OCCASIONS.length];
  const [from, to, other] = shuffle(KIDS, rand);
  const day = pickOne(WEEKEND, rand);
  const hour = pickOne(occ.hours, rand);
  const place = INVITE_PLACES[pickOne(occ.places, rand)];
  const lines = [
    `Dragă ${to.name},`,
    `Te invit ${occ.what}, ${day}, ${date(rand)} ${pickOne(occ.months, rand)}, la ora ${hour}. ${cap(occ.event)} va fi ${place.text}. ${occ.extra}`,
    'Te aștept cu drag,',
    from.name,
  ];
  const questions = questionsOf([
    { q: 'Cine a scris invitația?', right: from.name, pool: [to.name, other.name] },
    { q: `În ce zi este ${occ.event}?`, right: day, pool: DAYS },
    { q: `La ce oră începe ${occ.event}?`, right: `la ora ${hour}`, pool: HOURS.map((h) => `la ora ${h}`) },
    { q: `Unde va fi ${occ.event}?`, right: place.short, pool: INVITE_PLACES.map((p) => p.short) },
  ], rand);
  return { kind: 'invitatie', title: 'Invitația', picture: occ.picture, lines, questions, reply: `Răspunde-i ${from.dat}: scrie dacă vii la ${occ.bare}.` };
}

// ── Afișul

const THEMES = ['Animalele pădurii', 'Iarna în orașul meu', 'Vacanța de vară', 'Familia mea'];
const TALES = ['„Scufița Roșie”', '„Cenușăreasa”', '„Cei trei purceluși”', '„Ursul păcălit de vulpe”', '„Motanul încălțat”', '„Albă-ca-Zăpada”'];
const POSTER_PLACES: { text: string; short: string }[] = [
  { text: 'Sala de festivități a Școlii nr. 3', short: 'în sala școlii' },
  { text: 'Curtea Școlii Gimnaziale nr. 5', short: 'în curtea școlii' },
  { text: 'Parcul Central, lângă lac', short: 'în parc' },
  { text: 'Biblioteca orașului, etajul 1', short: 'la bibliotecă' },
  { text: 'Casa de Cultură a orașului', short: 'la Casa de Cultură' },
];
interface Poster { head: string; noun: string; subs: string[]; months: string[]; places: number[]; tickets: boolean; ask: (sub: string) => Ask; picture: string }
const POSTERS: Poster[] = [
  { head: 'SPECTACOL DE PĂPUȘI', noun: 'spectacolul', subs: TALES, months: ALL_MONTHS, places: [0, 3, 4], tickets: true, ask: (sub) => ({ q: 'Ce spectacol se joacă?', right: sub, pool: TALES }), picture: '🧸' },
  {
    head: 'CONCERT DE COLINDE', noun: 'concertul', subs: ['Cântă corul „Clopoțeii” al școlii'], months: ['decembrie'], places: [0, 4], tickets: true,
    ask: () => ({ q: 'Cine cântă la concert?', right: 'corul școlii', pool: ['părinții', 'o orchestră', 'profesorii'] }), picture: '🔔',
  },
  {
    head: 'EXPOZIȚIE DE DESENE', noun: 'expoziția', subs: THEMES.map((t) => `Tema: „${t}”`), months: ALL_MONTHS, places: [0, 3, 4], tickets: false,
    ask: (sub) => ({ q: 'Care este tema expoziției?', right: THEMES.find((t) => sub.includes(t))!, pool: THEMES }), picture: '🖌️',
  },
  {
    head: 'TÂRGUL DE TOAMNĂ', noun: 'târgul', subs: ['Fructe, legume și flori din grădina școlii'], months: ['septembrie', 'octombrie'], places: [1, 2], tickets: false,
    ask: () => ({ q: 'Ce se găsește la târg?', right: 'fructe, legume și flori', pool: ['jucării vechi', 'haine de iarnă', 'cărți de colorat'] }), picture: '🧺',
  },
  {
    head: 'CROSUL ȘCOLII', noun: 'crosul', subs: ['„Aleargă pentru sănătate!”'], months: ['aprilie', 'mai', 'septembrie', 'octombrie'], places: [1, 2], tickets: false,
    ask: () => ({ q: 'Ce fel de concurs este?', right: 'de alergare', pool: ['de înot', 'de desen', 'de cântat'] }), picture: '🏃',
  },
  {
    head: 'PARADA COSTUMELOR', noun: 'parada', subs: ['Vino costumat în personajul tău preferat!'], months: ['februarie', 'octombrie', 'iunie'], places: [1, 2], tickets: false,
    ask: () => ({ q: 'Cum trebuie să vii la paradă?', right: 'costumat', pool: ['în uniformă', 'cu bicicleta', 'cu un cadou'] }), picture: '🤡',
  },
  { head: 'TEATRU DE UMBRE', noun: 'spectacolul', subs: TALES, months: ALL_MONTHS, places: [0, 3, 4], tickets: true, ask: (sub) => ({ q: 'Ce poveste se joacă?', right: sub, pool: TALES }), picture: '🔦' },
  {
    head: 'ZIUA CĂRȚII', noun: 'Ziua Cărții', subs: ['Schimbă o carte citită cu una nouă!'], months: ['aprilie'], places: [0, 3], tickets: false,
    ask: () => ({ q: 'Ce poți face la Ziua Cărții?', right: 'să schimbi o carte', pool: ['să cumperi jucării', 'să înveți să înoți', 'să plantezi copaci'] }), picture: '📚',
  },
];
const TICKETS: [string, string][] = [['Bilet: 5 lei', '5 lei'], ['Bilet: 10 lei', '10 lei'], ['Bilet: 2 lei', '2 lei'], ['Intrarea este liberă!', 'nimic']];

function poster(rand: Rand, k: number): MessageSet {
  const p = POSTERS[k % POSTERS.length];
  const sub = pickOne(p.subs, rand);
  const day = pickOne(DAYS.slice(4), rand);
  const d = date(rand);
  const month = pickOne(p.months, rand);
  const hour = pickOne([10, 11, 12, 16, 17], rand);
  const place = POSTER_PLACES[pickOne(p.places, rand)];
  const ticket = p.tickets ? pickOne(TICKETS, rand) : TICKETS[3];
  const when = `${day}, ${d} ${month}`;
  const otherDay = pickOne(DAYS.filter((x) => x !== day), rand);
  const otherDate = d + (d > 15 ? -3 - Math.floor(rand() * 9) : 3 + Math.floor(rand() * 9));
  const noun = p.noun === 'Ziua Cărții' ? 'acțiunea' : p.noun;
  const lines = [p.head, sub, `${cap(day)}, ${d} ${month}, ora ${hour}`, place.text, ticket[0], pickOne(['Vă așteptăm cu drag!', 'Nu lipsiți!', 'Veniți cu toată familia!'], rand)];
  const asks: Ask[] = [
    p.ask(sub),
    { q: `Când are loc ${noun}?`, right: when, pool: [`${otherDay}, ${d} ${month}`, `${day}, ${otherDate} ${month}`] },
    { q: `Unde are loc ${noun}?`, right: place.short, pool: POSTER_PLACES.map((x) => x.short) },
    p.tickets ? { q: 'Cât costă intrarea?', right: ticket[1], pool: TICKETS.map((t) => t[1]) } : { q: `La ce oră începe ${noun}?`, right: `la ora ${hour}`, pool: HOURS.map((h) => `la ora ${h}`) },
  ];
  return { kind: 'afis', title: 'Afișul', picture: p.picture, lines, questions: questionsOf(asks, rand), reply: pickOne(['Scrie cu cine ai merge acolo.', 'Scrie de ce ți-ar plăcea să mergi.', 'Scrie ce ai face tu acolo.'], rand) };
}

// ── Biletul (de la mama, tata, bunica, bunicul)

const WRITERS: { name: string; low: string; dat: string }[] = [
  { name: 'Mama', low: 'mama', dat: 'mamei' }, { name: 'Tata', low: 'tata', dat: 'tatălui' }, { name: 'Bunica', low: 'bunica', dat: 'bunicii' }, { name: 'Bunicul', low: 'bunicul', dat: 'bunicului' },
];
const GONE: { text: string; short: string }[] = [
  { text: 'la piață să cumpăr fructe', short: 'la piață' },
  { text: 'la poștă să trimit un colet', short: 'la poștă' },
  { text: 'la bibliotecă să returnez două cărți', short: 'la bibliotecă' },
  { text: 'la doctor, pentru un control', short: 'la doctor' },
  { text: 'la magazin să cumpăr pâine', short: 'la magazin' },
  { text: 'la vecina noastră, doamna Elena', short: 'la vecină' },
];
const FOOD = ['în frigider', 'pe masă', 'în cuptor', 'pe aragaz'];
const TASKS: [string, string][] = [
  ['să-i dai de mâncare lui Pufi', 'să-l hrănească pe Pufi'],
  ['să uzi florile de pe balcon', 'să ude florile'],
  ['să-ți faci temele', 'să-și facă temele'],
  ['să strângi jucăriile', 'să strângă jucăriile'],
  ['să scoți câinele la plimbare', 'să plimbe câinele'],
  ['să citești o poveste', 'să citească o poveste'],
  ['să-ți pregătești ghiozdanul', 'să-și facă ghiozdanul'],
];

function parentNote(rand: Rand, k: number): MessageSet {
  const w = WRITERS[k % WRITERS.length];
  const [child, other] = shuffle(KIDS, rand);
  const gone = pickOne(GONE, rand);
  const food = pickOne(FOOD, rand);
  const [t1, t2, ...rest] = shuffle(TASKS, rand);
  const hour = 14 + Math.floor(rand() * 6);
  const lines = [`${child.name},`, `Am plecat ${gone.text}. Mâncarea este ${food}. După ce mănânci, te rog ${t1[0]} și ${t2[0]}. Mă întorc la ora ${hour}.`, w.name];
  const asks: Ask[] = [
    { q: `Cui îi scrie ${w.low}?`, right: child.dat, pool: [other.dat, 'vecinei'] },
    { q: `Unde a plecat ${w.low}?`, right: gone.short, pool: GONE.map((g) => g.short) },
    { q: 'Unde este mâncarea?', right: food, pool: FOOD },
    { q: `Când se întoarce ${w.low}?`, right: `la ora ${hour}`, pool: [12, 13, 14, 15, 16, 17, 18, 19, 20].map((h) => `la ora ${h}`) },
    { q: `Ce trebuie să facă ${child.name} după masă?`, right: t1[1], pool: rest.map((t) => t[1]) },
  ];
  // four of the five questions: the first one always, then the others in turn
  const skip = 1 + (k % 4);
  return {
    kind: 'bilet', title: 'Biletul', picture: '📝', lines,
    questions: questionsOf(asks.filter((_, i) => i !== skip), rand), reply: `Scrie-i ${w.dat} un bilet: ce ai făcut după masă.`,
  };
}

// ── Felicitarea

const RECIPIENTS: { voc: string; dat: string; f: boolean }[] = [
  { voc: 'bunico', dat: 'bunicii', f: true }, { voc: 'bunicule', dat: 'bunicului', f: false }, { voc: 'mamă', dat: 'mamei', f: true },
  { voc: 'tată', dat: 'tatălui', f: false }, { voc: 'mătușă', dat: 'mătușii', f: true }, { voc: 'unchiule', dat: 'unchiului', f: false },
];
const GREETINGS: { text: string; short: (dat: string) => string; women?: boolean; picture: string }[] = [
  { text: 'Îți urez „La mulți ani!” de ziua ta.', short: (dat) => `de ziua ${dat}`, picture: '🎂' },
  { text: 'Îți urez „Crăciun fericit!” și sărbători liniștite.', short: () => 'de Crăciun', picture: '🎄' },
  { text: 'De Paște, îți trimit cele mai frumoase gânduri.', short: () => 'de Paște', picture: '🐰' },
  { text: 'Îți urez „La mulți ani!” de Anul Nou.', short: () => 'de Anul Nou', picture: '🎉' },
  { text: 'Îți urez „La mulți ani!” de 8 Martie.', short: () => 'de 8 Martie', women: true, picture: '🌷' },
  { text: 'Îți urez „La mulți ani!” de ziua numelui tău.', short: () => 'de ziua numelui', picture: '⭐' },
];
const WISHES: { text: string; short: string }[] = [
  { text: 'multă sănătate și zile senine', short: 'multă sănătate' },
  { text: 'multă bucurie și multe zâmbete', short: 'multă bucurie' },
  { text: 'mult noroc și voie bună', short: 'mult noroc' },
  { text: 'zile frumoase și multe călătorii', short: 'multe călătorii' },
];
const PLANS: { text: string; ask: Ask }[] = [
  { text: 'Abia aștept să vin la tine în vacanța de vară, să culegem împreună cireșe.', ask: { q: 'Ce vor culege împreună în vacanță?', right: 'cireșe', pool: ['mere', 'struguri', 'prune'] } },
  { text: 'Abia aștept să mergem împreună la munte, cu bicicletele.', ask: { q: 'Unde vor merge împreună?', right: 'la munte', pool: ['la mare', 'la circ', 'la teatru'] } },
  { text: 'Abia aștept să plantăm împreună flori în grădină.', ask: { q: 'Ce vor planta împreună?', right: 'flori', pool: ['copaci', 'legume', 'căpșuni'] } },
  { text: 'Abia aștept să facem împreună un puzzle mare, cu o mie de piese.', ask: { q: 'Ce vor face împreună?', right: 'un puzzle', pool: ['o prăjitură', 'un zmeu', 'un desen'] } },
  { text: 'Abia aștept să ne plimbăm împreună prin parc, pe lângă lac.', ask: { q: 'Pe unde se vor plimba împreună?', right: 'prin parc', pool: ['prin pădure', 'pe plajă', 'prin oraș'] } },
  { text: 'Abia aștept să citim împreună cartea despre dinozauri.', ask: { q: 'Despre ce este cartea pe care o vor citi?', right: 'despre dinozauri', pool: ['despre pirați', 'despre stele', 'despre mașini'] } },
];

function greetingCard(rand: Rand, k: number): MessageSet {
  const g = GREETINGS[k % GREETINGS.length];
  const rec = pickOne(RECIPIENTS.filter((r) => !g.women || r.f), rand);
  const from = pickOne(KIDS, rand);
  const wish = pickOne(WISHES, rand);
  const plan = pickOne(PLANS, rand);
  const lines = [`Dragă ${rec.voc},`, `${g.text} Îți doresc ${wish.text}. ${plan.text}`, 'Cu drag,', from.name];
  const asks: Ask[] = [
    { q: `Cui îi scrie ${from.name}?`, right: rec.dat, pool: RECIPIENTS.map((r) => r.dat) },
    { q: 'Cu ce ocazie a scris felicitarea?', right: g.short(rec.dat), pool: [...GREETINGS.filter((x) => x !== g).map((x) => x.short(rec.dat)), 'de 1 Iunie'] },
    { q: `Ce îi dorește ${from.name}?`, right: wish.short, pool: [...WISHES.map((x) => x.short), 'multe cadouri', 'drum bun'] },
    plan.ask,
  ];
  return { kind: 'felicitare', title: 'Felicitarea', picture: g.picture, lines, questions: questionsOf(asks, rand), reply: pickOne(['Scrie o urare pentru cineva drag.', 'Scrie ce i-ai ura tu unui prieten.', 'Scrie o urare pentru bunici.'], rand) };
}

// ── Biletul de mulțumire

interface Gift { gift: string; got: string; did: string; fact: string; next: string; short: string; ask: (from: string) => Ask; picture: string }
const GIFTS: Gift[] = [
  {
    gift: 'jocul de construcții', got: 'pe care mi l-ai adus', did: 'Am construit deja un castel', fact: 'Are o sută de piese!', next: 'să construim ceva nou', short: 'un joc', picture: '🧱',
    ask: (from) => ({ q: `Ce a construit ${from}?`, right: 'un castel', pool: ['un pod', 'o rachetă', 'un tren'] }),
  },
  {
    gift: 'cartea cu povești', got: 'pe care mi-ai dăruit-o', did: 'Am citit deja trei povești', fact: 'Cea mai frumoasă este cea despre o broscuță curajoasă.', next: 'să citim împreună', short: 'o carte', picture: '📚',
    ask: (from) => ({ q: `Câte povești a citit ${from}?`, right: 'trei', pool: ['două', 'cinci', 'zece'] }),
  },
  {
    gift: 'mingea de fotbal', got: 'pe care mi-ai dăruit-o', did: 'Am jucat deja un meci în parc', fact: 'Am marcat două goluri!', next: 'să jucăm împreună', short: 'o minge', picture: '⚽',
    ask: (from) => ({ q: `Câte goluri a marcat ${from}?`, right: 'două', pool: ['unul', 'trei', 'patru'] }),
  },
  {
    gift: 'trusa de pictură', got: 'pe care mi-ai adus-o', did: 'Am pictat deja un curcubeu', fact: 'Tabloul stă acum pe peretele camerei mele.', next: 'să pictăm împreună', short: 'o trusă', picture: '🖌️',
    ask: (from) => ({ q: `Ce a pictat ${from}?`, right: 'un curcubeu', pool: ['o casă', 'o pisică', 'un copac'] }),
  },
  {
    gift: 'zmeul', got: 'pe care mi l-ai dăruit', did: 'L-am înălțat deja pe deal', fact: 'A zburat mai sus decât copacii!', next: 'să-l înălțăm împreună', short: 'un zmeu', picture: '🪁',
    ask: (from) => ({ q: `Unde a înălțat ${from} zmeul?`, right: 'pe deal', pool: ['pe plajă', 'în curtea școlii', 'pe stradă'] }),
  },
  {
    gift: 'puzzle-ul cu animale', got: 'pe care mi l-ai adus', did: 'L-am terminat deja', fact: 'Are două sute de piese!', next: 'să facem împreună altul', short: 'un puzzle', picture: '🧩',
    ask: () => ({ q: 'Câte piese are puzzle-ul?', right: 'două sute', pool: ['o sută', 'cincizeci', 'o mie'] }),
  },
  {
    gift: 'trotineta', got: 'pe care mi-ai adus-o', did: 'Am mers deja cu ea până la școală', fact: 'Este cea mai rapidă din cartier!', next: 'să mergem împreună în parc', short: 'o trotinetă', picture: '🛴',
    ask: (from) => ({ q: `Până unde a mers ${from} cu trotineta?`, right: 'până la școală', pool: ['până la bunici', 'până la piață', 'până la lac'] }),
  },
];

function thankYouNote(rand: Rand, k: number): MessageSet {
  const g = GIFTS[k % GIFTS.length];
  const [from, to, other] = shuffle(KIDS, rand);
  const day = pickOne(WEEKEND, rand);
  const who = pickOne(['tata', 'mama', 'sora mea', 'fratele meu', 'bunicul'], rand);
  const occ = pickOne(['de ziua mea', 'de Crăciun', 'de 1 Iunie'], rand);
  const lines = [`Dragă ${to.name},`, `Îți mulțumesc pentru ${g.gift} ${g.got} ${occ}. ${g.did}, împreună cu ${who}. ${g.fact} Te aștept ${day} ${g.next}.`, from.name];
  const asks: Ask[] = [
    { q: 'Cine a scris biletul?', right: from.name, pool: [to.name, other.name] },
    { q: `Pentru ce mulțumește ${from.name}?`, right: `pentru ${g.short}`, pool: GIFTS.map((x) => `pentru ${x.short}`) },
    g.ask(from.name),
    { q: `Când ${to.f ? 'o' : 'îl'} așteaptă ${from.name} pe ${to.name}?`, right: day, pool: DAYS },
  ];
  return { kind: 'bilet', title: 'Biletul de mulțumire', picture: g.picture, lines, questions: questionsOf(asks, rand), reply: pickOne(['Scrie un bilet de mulțumire pentru un coleg.', 'Scrie pentru ce i-ai mulțumi tu unui prieten.'], rand) };
}

// ── Anunțul

const CLUBS: { name: string; place: string; enroll: string; bring: string }[] = [
  { name: 'Cercul de șah', place: 'în sala de lectură', enroll: 'la doamna bibliotecară', bring: 'un caiet' },
  { name: 'Cercul de pictură', place: 'în sala de desen', enroll: 'la doamna învățătoare', bring: 'pensule și acuarele' },
  { name: 'Cercul de dans', place: 'în sala de sport', enroll: 'la profesorul de sport', bring: 'pantofi comozi' },
  { name: 'Cercul de teatru', place: 'în sala de festivități', enroll: 'la doamna învățătoare', bring: 'o poveste preferată' },
  { name: 'Cercul de grădinărit', place: 'în grădina școlii', enroll: 'la secretariat', bring: 'o pereche de mănuși' },
  { name: 'Corul școlii', place: 'în sala de muzică', enroll: 'la profesoara de muzică', bring: 'o sticlă cu apă' },
  { name: 'Cercul de robotică', place: 'în sala de calculatoare', enroll: 'la secretariat', bring: 'un caiet și un pix' },
  { name: 'Cercul de origami', place: 'în sala de lectură', enroll: 'la doamna bibliotecară', bring: 'hârtie colorată' },
];
const ENROLL = ['la doamna bibliotecară', 'la doamna învățătoare', 'la profesorul de sport', 'la secretariat', 'la profesoara de muzică', 'la domnul director'];
const CLUB_PLACES = ['în sala de lectură', 'în sala de desen', 'în sala de sport', 'în sala de festivități', 'în grădina școlii', 'în sala de muzică', 'în sala de calculatoare', 'în curtea școlii'];
const BRING = ['un caiet', 'pensule și acuarele', 'pantofi comozi', 'o poveste preferată', 'o pereche de mănuși', 'o sticlă cu apă', 'hârtie colorată', 'o minge', 'un ghiozdan gol'];

function announcement(rand: Rand, k: number): MessageSet {
  const c = CLUBS[k % CLUBS.length];
  const day = pickOne(DAYS.slice(0, 5), rand);
  const hour = pickOne([12, 13, 14, 15], rand);
  const lines = ['ANUNȚ', `${c.name} începe ${day}, ${date(rand)} ${pickOne(['septembrie', 'octombrie', 'februarie'], rand)}`, `Unde: ${c.place}`, `Când: în fiecare ${day}, de la ora ${hour}`, `Înscrieri: ${c.enroll}`, `Adu cu tine ${c.bring}!`];
  const club = c.name.charAt(0).toLocaleLowerCase('ro') + c.name.slice(1);
  const asks: Ask[] = [
    { q: c.name.startsWith('Cercul') ? 'Ce cerc începe?' : 'Ce începe?', right: club, pool: CLUBS.map((x) => x.name.charAt(0).toLocaleLowerCase('ro') + x.name.slice(1)) },
    { q: `În ce zi se ${c.name.startsWith('Corul') ? 'întâlnește corul' : 'ține cercul'}?`, right: day, pool: DAYS.slice(0, 5) },
    { q: `Unde se ${c.name.startsWith('Corul') ? 'întâlnește corul' : 'ține cercul'}?`, right: c.place, pool: CLUB_PLACES },
    k % 2 ? { q: 'Ce trebuie să aduci?', right: c.bring, pool: BRING } : { q: 'La cine te înscrii?', right: c.enroll, pool: ENROLL },
  ];
  return { kind: 'anunt', title: 'Anunțul', picture: '📢', lines, questions: questionsOf(asks, rand), reply: 'Scrie la ce cerc ți-ar plăcea să mergi și de ce.' };
}

// ── Lista de cumpărături

interface ListItem { line: string; ask?: Ask }
const kg = (name: string, rand: Rand): ListItem => {
  const n = 1 + Math.floor(rand() * 4);
  return { line: `– ${n} kg de ${name}`, ask: { q: `Câte kilograme de ${name} sunt pe listă?`, right: `${n} kg`, pool: [1, 2, 3, 4, 5].map((m) => `${m} kg`) } };
};
const count = (noun: string, ns: number[], rand: Rand): ListItem => {
  const n = pickOne(ns, rand);
  return { line: `– ${n} ${noun}`, ask: { q: `Câte ${noun} sunt pe listă?`, right: `${n}`, pool: [2, 3, 4, 5, 6, 8, 10, 12].map(String) } };
};
const litres = (name: string, rand: Rand): ListItem => {
  const n = 2 + Math.floor(rand() * 2);
  return { line: `– ${n} litri de ${name}`, ask: { q: `Câți litri de ${name} sunt pe listă?`, right: `${n} litri`, pool: ['2 litri', '3 litri', '5 litri', 'un litru'] } };
};
const inside = (box: string, q: string, choices: string[], rand: Rand): ListItem => {
  const right = pickOne(choices, rand);
  return { line: `– ${box} cu ${right}`, ask: { q, right, pool: choices } };
};
const LISTS: { head: string; items: (rand: Rand) => ListItem[]; picture: string }[] = [
  {
    head: 'De cumpărat de la piață', picture: '🧺',
    items: (r) => [kg('roșii', r), kg('cartofi', r), kg('mere', r), count('ouă', [6, 10, 12], r), inside('un borcan', 'Ce este în borcan?', ['miere', 'dulceață', 'zacuscă', 'murături'], r), { line: '– o legătură de pătrunjel' }],
  },
  {
    head: 'De cumpărat de la magazin', picture: '🛒',
    items: (r) => [count('pâini', [2, 3], r), litres('lapte', r), count('iaurturi', [4, 6], r), inside('o cutie', 'Ce este în cutie?', ['ceai', 'biscuiți', 'cereale', 'orez'], r), { line: '– un pachet de unt' }],
  },
  {
    head: 'Pentru excursia de sâmbătă', picture: '🎒',
    items: (r) => [count('sticle cu apă', [3, 4, 5], r), count('sandvișuri', [4, 6, 8], r), count('mere', [5, 6], r), inside('o pungă', 'Ce este în pungă?', ['biscuiți', 'covrigi', 'alune'], r), { line: '– o pătură pentru picnic' }],
  },
  {
    head: 'Pentru prăjitura de duminică', picture: '🍰',
    items: (r) => [count('ouă', [4, 6], r), kg('făină', r), inside('un borcan', 'Ce este în borcan?', ['gem de caise', 'miere', 'gem de prune'], r), { line: '– un pachet de unt' }, { line: '– un plic de praf de copt' }],
  },
  {
    head: 'Rechizite pentru școală', picture: '✏️',
    items: (r) => [count('caiete', [4, 5, 6], r), count('creioane', [2, 3, 4], r), inside('o cutie', 'Ce este în cutie?', ['acuarele', 'plastilină', 'cretă colorată'], r), { line: '– o riglă' }, { line: '– o radieră' }],
  },
];
const REMINDERS: [string, string][] = [['Nu uita sacoșa de pânză!', 'sacoșa de pânză'], ['Nu uita portofelul!', 'portofelul'], ['Nu uita să iei bonul!', 'bonul'], ['Nu uita umbrela, pentru că plouă!', 'umbrela']];

function shoppingList(rand: Rand, k: number): MessageSet {
  const l = LISTS[k % LISTS.length];
  const items = l.items(rand);
  const reminder = pickOne(REMINDERS, rand);
  const asked = shuffle(items.filter((i) => i.ask), rand).slice(0, 3).map((i) => i.ask!);
  const asks = [...asked, { q: 'Ce nu trebuie uitat?', right: reminder[1], pool: [...REMINDERS.map((r) => r[1]), 'cheile'] }];
  return {
    kind: 'lista', title: 'Lista de cumpărături', picture: l.picture, lines: [l.head, ...items.map((i) => i.line), reminder[0]],
    questions: questionsOf(asks, rand), reply: pickOne(['Scrie trei lucruri pe care le-ai cumpăra tu.', 'Scrie ce ai mai adăuga tu pe listă.'], rand),
  };
}

// ── Rețeta and Programul: written whole

const mq = (q: string, options: [string, string, string], answer: number): MessageQuestion => ({ q, options, answer });

export const MORE_RECIPES: MessageSet[] = [
  {
    kind: 'reteta', title: 'Rețeta', picture: '🍞', reply: 'Scrie ce ai mai pune tu pe un sandviș.',
    lines: ['Sandvișuri cu brânză', 'Ai nevoie de: pâine, unt, brânză și un castravete.', '1. Roagă un adult să taie pâinea felii.', '2. Unge feliile cu puțin unt.', '3. Pune deasupra brânză și felii de castravete.', '4. Așază sandvișurile pe o farfurie.', 'Poftă bună!'],
    questions: [
      mq('Ce se pregătește după această rețetă?', ['sandvișuri cu brânză', 'o supă', 'o salată de fructe'], 0),
      mq('Cine taie pâinea?', ['un copil', 'un adult', 'nimeni'], 1),
      mq('Cu ce se ung feliile?', ['cu miere', 'cu gem', 'cu unt'], 2),
      mq('Ce legumă se pune pe sandviș?', ['castravete', 'morcov', 'ardei'], 0),
    ],
  },
  {
    kind: 'reteta', title: 'Rețeta', picture: '🍋', reply: 'Scrie cu cine ai bea limonada.',
    lines: ['Limonadă cu miere', 'Ai nevoie de: două lămâi, un litru de apă, două linguri de miere și câteva frunze de mentă.', '1. Spală lămâile.', '2. Roagă un adult să le taie în jumătăți.', '3. Stoarce sucul într-o cană mare cu apă.', '4. Adaugă mierea și menta, apoi amestecă.', 'Noroc!'],
    questions: [
      mq('Ce se pregătește după această rețetă?', ['o limonadă', 'un ceai', 'o supă'], 0),
      mq('Câte lămâi îți trebuie?', ['una', 'două', 'cinci'], 1),
      mq('Cu ce se îndulcește limonada?', ['cu zahăr', 'cu sare', 'cu miere'], 2),
      mq('Ce se întâmplă cu lămâile după ce sunt spălate?', ['sunt tăiate în jumătăți', 'sunt puse la soare', 'sunt decojite'], 0),
    ],
  },
  {
    kind: 'reteta', title: 'Rețeta', picture: '🍓', reply: 'Scrie ce fructe ai pune tu în iaurt.',
    lines: ['Iaurt cu fructe', 'Ai nevoie de: un pahar de iaurt, o banană, cinci căpșuni și o linguriță de miere.', '1. Spală căpșunile și scoate-le codițele.', '2. Taie banana rondele, cu un cuțit de plastic.', '3. Pune iaurtul într-un bol și adaugă fructele.', '4. Toarnă mierea deasupra.', 'Poftă bună!'],
    questions: [
      mq('Ce se pregătește după această rețetă?', ['o prăjitură', 'iaurt cu fructe', 'o limonadă'], 1),
      mq('Câte căpșuni îți trebuie?', ['trei', 'zece', 'cinci'], 2),
      mq('Cu ce se taie banana?', ['cu un cuțit de plastic', 'cu foarfeca', 'cu lingura'], 0),
      mq('Ce pui la sfârșit deasupra?', ['zahăr', 'miere', 'ciocolată'], 1),
    ],
  },
  {
    kind: 'reteta', title: 'Rețeta', picture: '🍅', reply: 'Scrie ce legumă ai mai adăuga tu.',
    lines: ['Salată de roșii', 'Ai nevoie de: trei roșii, un castravete, o ceapă verde, ulei și puțină sare.', '1. Spală legumele cu apă rece.', '2. Roagă un adult să le taie bucăți.', '3. Pune-le într-un castron mare.', '4. Adaugă uleiul și sarea, apoi amestecă ușor.', 'Poftă bună!'],
    questions: [
      mq('Ce se pregătește după această rețetă?', ['o salată de roșii', 'o supă de legume', 'o pizza'], 0),
      mq('Câte roșii sunt în rețetă?', ['două', 'cinci', 'trei'], 2),
      mq('Cu ce apă se spală legumele?', ['cu apă caldă', 'cu apă rece', 'cu apă cu săpun'], 1),
      mq('Ce se adaugă la sfârșit?', ['miere', 'ulei și sare', 'lapte'], 1),
    ],
  },
  {
    kind: 'reteta', title: 'Rețeta', picture: '🥚', reply: 'Scrie cu ce ți-ar plăcea ție clătitele.',
    lines: ['Clătite', 'Ai nevoie de: două ouă, o cană de lapte, o cană de făină și puțin ulei.', '1. Bate ouăle într-un castron.', '2. Adaugă laptele și făina și amestecă bine.', '3. Un adult coace clătitele într-o tigaie.', '4. Unge-le cu gem și rulează-le.', 'Poftă bună!'],
    questions: [
      mq('Ce se pregătește după această rețetă?', ['un tort', 'o omletă', 'clătite'], 2),
      mq('Câte ouă îți trebuie?', ['două', 'patru', 'șase'], 0),
      mq('Cine coace clătitele?', ['cel mai mic copil', 'un adult', 'nimeni'], 1),
      mq('Cu ce se ung clătitele?', ['cu unt', 'cu brânză', 'cu gem'], 2),
    ],
  },
  {
    kind: 'reteta', title: 'Rețeta', picture: '🍯', reply: 'Scrie ce mănânci tu dimineața.',
    lines: ['Pâine prăjită cu miere', 'Ai nevoie de: patru felii de pâine, unt și miere.', '1. Un adult prăjește feliile de pâine.', '2. Lasă-le să se răcească puțin.', '3. Unge-le cu unt, apoi cu miere.', '4. Servește-le cu un pahar de lapte.', 'Poftă bună!'],
    questions: [
      mq('Ce se pregătește după această rețetă?', ['pâine prăjită cu miere', 'o salată', 'clătite'], 0),
      mq('Câte felii de pâine îți trebuie?', ['două', 'patru', 'zece'], 1),
      mq('Ce faci după ce pâinea este prăjită?', ['o pui în frigider', 'o tai mărunt', 'o lași să se răcească'], 2),
      mq('Cu ce se servește pâinea?', ['cu un pahar de lapte', 'cu un suc', 'cu o supă'], 0),
    ],
  },
  {
    kind: 'reteta', title: 'Rețeta', picture: '🫖', reply: 'Scrie când îți place să bei ceai.',
    lines: ['Ceai de tei', 'Ai nevoie de: o cană de apă, un plic de ceai de tei, o felie de lămâie și miere.', '1. Un adult fierbe apa.', '2. Pune plicul de ceai în cană și toarnă apa.', '3. Lasă ceaiul cinci minute, apoi scoate plicul.', '4. Adaugă lămâia și mierea când ceaiul este călduț.', 'Poftă bună!'],
    questions: [
      mq('Ce se pregătește după această rețetă?', ['un ceai de tei', 'o limonadă', 'o supă'], 0),
      mq('Cine fierbe apa?', ['un copil', 'nimeni', 'un adult'], 2),
      mq('Cât timp stă plicul în cană?', ['un minut', 'cinci minute', 'o oră'], 1),
      mq('Când se adaugă mierea?', ['când ceaiul este călduț', 'când apa fierbe', 'înainte de apă'], 0),
    ],
  },
  {
    kind: 'reteta', title: 'Rețeta', picture: '🥕', reply: 'Scrie ce salată îți place cel mai mult.',
    lines: ['Salată de morcovi cu mere', 'Ai nevoie de: doi morcovi, un măr, sucul de la o lămâie și o lingură de miere.', '1. Spală și curăță morcovii.', '2. Un adult rade morcovii și mărul.', '3. Pune totul într-un bol.', '4. Adaugă sucul de lămâie și mierea, apoi amestecă.', 'Poftă bună!'],
    questions: [
      mq('Ce se pregătește după această rețetă?', ['o supă', 'o salată de morcovi cu mere', 'un tort'], 1),
      mq('Câți morcovi îți trebuie?', ['doi', 'trei', 'cinci'], 0),
      mq('Ce face adultul?', ['spală morcovii', 'mănâncă salata', 'rade morcovii și mărul'], 2),
      mq('Ce se adaugă la sfârșit?', ['sare și ulei', 'suc de lămâie și miere', 'lapte'], 1),
    ],
  },
  {
    kind: 'reteta', title: 'Rețeta', picture: '🥣', reply: 'Scrie cui ai da să guste din biluțe.',
    lines: ['Biluțe de ovăz', 'Ai nevoie de: o cană de fulgi de ovăz, o banană coaptă și două linguri de cacao.', '1. Zdrobește banana cu o furculiță.', '2. Adaugă fulgii de ovăz și cacaoa.', '3. Amestecă și fă biluțe cu mâinile.', '4. Pune biluțele o oră în frigider.', 'Poftă bună!'],
    questions: [
      mq('Ce se pregătește după această rețetă?', ['biluțe de ovăz', 'clătite', 'o limonadă'], 0),
      mq('Cu ce zdrobești banana?', ['cu lingura', 'cu o furculiță', 'cu mâna'], 1),
      mq('Cum faci biluțele?', ['cu o mașină', 'cu un pahar', 'cu mâinile'], 2),
      mq('Cât timp stau biluțele în frigider?', ['o zi', 'o oră', 'un minut'], 1),
    ],
  },
];

export const MORE_PROGRAMS: MessageSet[] = [
  {
    kind: 'program', title: 'Programul', picture: '💧', reply: 'Scrie în ce zi ai merge tu la bazin.',
    lines: ['Programul bazinului de înot', 'Luni – vineri: 8–20', 'Sâmbătă: 9–14', 'Duminică: închis', 'Copiii sub 10 ani intră doar cu un adult.', 'Nu uitați casca de înot!'],
    questions: [
      mq('Al cui este programul?', ['al bazinului de înot', 'al bibliotecii', 'al parcului'], 0),
      mq('Până la ce oră este deschis sâmbăta?', ['până la 20', 'până la 9', 'până la 14'], 2),
      mq('Când este închis bazinul?', ['luni', 'duminică', 'sâmbătă'], 1),
      mq('Cu cine intră copiii sub 10 ani?', ['cu un adult', 'cu un prieten', 'singuri'], 0),
    ],
  },
  {
    kind: 'program', title: 'Programul', picture: '🏡', reply: 'Scrie cu cine ai merge la muzeu.',
    lines: ['Programul Muzeului Satului', 'Marți – duminică: 10–18', 'Luni: închis', 'Ultima intrare: ora 17', 'Copiii până la 7 ani intră gratuit.', 'Fotografiatul este permis!'],
    questions: [
      mq('Al cui este programul?', ['al grădinii zoologice', 'al muzeului', 'al școlii'], 1),
      mq('În ce zi este închis muzeul?', ['duminică', 'marți', 'luni'], 2),
      mq('Până la ce oră poți intra?', ['până la ora 17', 'până la ora 18', 'până la ora 10'], 0),
      mq('Cine intră gratuit?', ['toți elevii', 'copiii până la 7 ani', 'bunicii'], 1),
    ],
  },
  {
    kind: 'program', title: 'Programul', picture: '🦁', reply: 'Scrie ce animal ai vrea să vezi.',
    lines: ['Programul grădinii zoologice', 'Vara: în fiecare zi, 9–19', 'Iarna: în fiecare zi, 9–16', 'Hrănirea pinguinilor: la ora 11', 'Nu dați mâncare animalelor!', 'Vă mulțumim!'],
    questions: [
      mq('Al cui este programul?', ['al grădinii zoologice', 'al circului', 'al parcului'], 0),
      mq('Până la ce oră este deschis iarna?', ['până la 19', 'până la 16', 'până la 9'], 1),
      mq('Când sunt hrăniți pinguinii?', ['la ora 9', 'la ora 16', 'la ora 11'], 2),
      mq('Ce nu ai voie să faci?', ['să dai mâncare animalelor', 'să faci poze', 'să vorbești'], 0),
    ],
  },
  {
    kind: 'program', title: 'Programul', picture: '🩺', reply: 'Scrie când mergi la cabinetul medical.',
    lines: ['Programul cabinetului medical', 'Luni, miercuri, vineri: 8–12', 'Marți și joi: 12–16', 'Asistenta: doamna Popa', 'Dacă te doare ceva, anunță-ți învățătoarea!', 'Sănătate!'],
    questions: [
      mq('Al cui este programul?', ['al cantinei', 'al bibliotecii', 'al cabinetului medical'], 2),
      mq('Cum o cheamă pe asistentă?', ['doamna Popa', 'doamna Ionescu', 'doamna Marin'], 0),
      mq('Între ce ore este deschis marțea?', ['între 8 și 12', 'între 12 și 16', 'toată ziua'], 1),
      mq('Pe cine anunți dacă te doare ceva?', ['pe un coleg', 'pe învățătoare', 'pe portar'], 1),
    ],
  },
  {
    kind: 'program', title: 'Programul', picture: '🧸', reply: 'Scrie ce joc ai împrumuta tu.',
    lines: ['Programul ludotecii', 'Luni – joi: 14–18', 'Vineri: 14–20, seara jocurilor', 'Sâmbătă și duminică: închis', 'Un joc se împrumută pentru o săptămână.', 'Strânge piesele după ce te joci!'],
    questions: [
      mq('Al cui este programul?', ['al ludotecii', 'al bazinului', 'al cinematografului'], 0),
      mq('Până la ce oră este deschis vinerea?', ['până la 18', 'până la 14', 'până la 20'], 2),
      mq('Pentru cât timp se împrumută un joc?', ['o zi', 'o săptămână', 'o lună'], 1),
      mq('Ce trebuie să faci după ce te joci?', ['să strângi piesele', 'să pleci repede', 'să iei jocul acasă'], 0),
    ],
  },
  {
    kind: 'program', title: 'Programul', picture: '⛸️', reply: 'Scrie cu cine ai merge la patinoar.',
    lines: ['Programul patinoarului', 'Luni – vineri: 15–21', 'Sâmbătă și duminică: 10–22', 'Închirierea patinelor: 10 lei', 'Copiii poartă obligatoriu cască!', 'Distracție plăcută!'],
    questions: [
      mq('Al cui este programul?', ['al patinoarului', 'al pârtiei de schi', 'al bazinului'], 0),
      mq('De la ce oră este deschis de luni până vineri?', ['de la 10', 'de la 15', 'de la 21'], 1),
      mq('Cât costă închirierea patinelor?', ['5 lei', '22 de lei', '10 lei'], 2),
      mq('Ce poartă obligatoriu copiii?', ['mănuși', 'cască', 'fular'], 1),
    ],
  },
  {
    kind: 'program', title: 'Programul', picture: '🧺', reply: 'Scrie ce ai cumpăra tu de la piață.',
    lines: ['Programul pieței', 'Marți – sâmbătă: 7–14', 'Duminică: 7–12', 'Luni: închis pentru curățenie', 'Fructele și legumele vin direct de la fermieri.', 'Adu-ți sacoșa de acasă!'],
    questions: [
      mq('Al cui este programul?', ['al magazinului', 'al pieței', 'al școlii'], 1),
      mq('De ce este închisă piața lunea?', ['pentru curățenie', 'pentru că plouă', 'pentru că e sărbătoare'], 0),
      mq('Până la ce oră este deschisă duminica?', ['până la 14', 'până la 7', 'până la 12'], 2),
      mq('Ce trebuie să aduci de acasă?', ['un coș de picnic', 'sacoșa', 'umbrela'], 1),
    ],
  },
  {
    kind: 'program', title: 'Programul', picture: '⭐', reply: 'Scrie ce poveste ai vrea să vezi.',
    lines: ['Programul teatrului de păpuși', 'Spectacole: sâmbătă și duminică, la ora 11', 'Casa de bilete: marți – vineri, 10–16', 'Bilet pentru copii: 15 lei', 'Sala se deschide cu 15 minute înainte.', 'Vă rugăm să nu mâncați în sală!'],
    questions: [
      mq('Al cui este programul?', ['al teatrului de păpuși', 'al bibliotecii', 'al muzeului'], 0),
      mq('Când sunt spectacolele?', ['luni și marți', 'în fiecare zi', 'sâmbătă și duminică'], 2),
      mq('Cât costă biletul pentru copii?', ['11 lei', '15 lei', '16 lei'], 1),
      mq('Ce nu ai voie să faci în sală?', ['să aplauzi', 'să mănânci', 'să râzi'], 1),
    ],
  },
  {
    kind: 'program', title: 'Programul', picture: '📚', reply: 'Scrie ce carte ai împrumuta tu.',
    lines: ['Programul secției pentru copii', 'Luni – vineri: 10–18', 'Sâmbătă: 10–14', 'Ora de povești: miercuri, la ora 17', 'Poți împrumuta trei cărți o dată.', 'Păstrează cărțile curate!'],
    questions: [
      mq('Când este ora de povești?', ['miercuri, la ora 17', 'sâmbătă, la ora 10', 'vineri, la ora 18'], 0),
      mq('Până la ce oră este deschis sâmbăta?', ['până la 18', 'până la 14', 'până la 10'], 1),
      mq('Câte cărți poți împrumuta o dată?', ['una', 'cinci', 'trei'], 2),
      mq('Cum trebuie păstrate cărțile?', ['curate', 'în cutii', 'la soare'], 0),
    ],
  },
];

/** The message of „Citește mesajul” n for the variant k (0 for the variant 2), of the same form as set n. */
export function messageVariant(n: number, k: number, rand: Rand): MessageSet {
  switch (n) {
    case 1: return invitation(rand, k);
    case 2: return poster(rand, k);
    case 3: return parentNote(rand, k);
    case 4: return greetingCard(rand, k);
    case 5: return thankYouNote(rand, k);
    case 6: return announcement(rand, k);
    case 7: return shoppingList(rand, k);
    case 8: return MORE_RECIPES[k % MORE_RECIPES.length];
    default: return MORE_PROGRAMS[k % MORE_PROGRAMS.length];
  }
}
