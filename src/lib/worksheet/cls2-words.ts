/**
 * The pools of the clasa a II-a writing, word and spelling sheets (cls2-data.ts draws them). Everything here is this app's
 * own: the messages, themes, plans, word lists, short texts, dictionary entries and sentences were written for these
 * sheets; the textbooks gave only the kinds of exercise. No names of the pupils are ever printed: the signatures are
 * „(numele tău)”. Correct Romanian with ș ț (comma below).
 */

// ───────────────────────── c2scr — messages ─────────────────────────

export interface MsgKind {
  title: string;
  /** „biletului”: the genitive, for the headings. */
  of: string;
  /** The parts of the message, in order (the labels of the model and of the frame). */
  parts: string[];
  /** Model messages: one text for each part, in order. */
  models: string[][];
  /** The pupil's message: the situation, guiding questions, a bank of words, an example (one text per field). */
  situations: { text: string; questions: string[]; bank: string[]; example: string[] }[];
  /** The frame: a label and its tip II rows for each part. */
  fields: { label: string; rows: number }[];
  help: string;
}

export const MESSAGES2: MsgKind[] = [
  {
    title: 'Biletul',
    of: 'biletului',
    parts: ['formula de adresare', 'mesajul', 'formula de încheiere', 'semnătura'],
    models: [
      ['Dragă mamă,', 'Am plecat cu Ilinca la bibliotecă. Ne întoarcem la ora cinci.', 'Te pup,', 'Daria'],
      ['Dragă Vlad,', 'Îți mulțumesc pentru cartea cu dinozauri. Am citit-o într-o singură seară!', 'Cu drag,', 'Sergiu'],
      ['Doamnă învățătoare,', 'Vă rog să-i dați voie lui Paul să plece mai devreme, la ora 11. Are programare la dentist.', 'Cu stimă,', 'mama lui Paul'],
      ['Bunicule,', 'Am hrănit găinile și am închis poarta. Sunt la Matei, în curte.', 'Cu drag,', 'Petru'],
      ['Dragă Ema,', 'Mâine aducem fiecare câte o frunză pentru ierbar. Nu uita!', 'Pe mâine,', 'Sara'],
      ['Dragi părinți,', 'Vineri, elevii clasei a II-a merg la teatru. Plecăm de la școală la ora 10.', 'Vă mulțumim,', 'învățătoarea clasei'],
    ],
    situations: [
      { text: 'Scrie un bilet de mulțumire unui prieten care ți-a împrumutat o carte.', questions: ['Cui îi scrii?', 'Pentru ce îi mulțumești?', 'Cum încheii?'], bank: ['Dragă', 'îți mulțumesc', 'pentru cartea', 'mi-a plăcut', 'cu drag'], example: ['Dragă Andrei,', 'Îți mulțumesc pentru cartea cu povești. Mi-a plăcut mult!', 'Cu drag,', '(numele tău)'] },
      { text: 'Scrie un bilet pentru părinți: unde ești și când te întorci.', questions: ['Unde ești?', 'Cu cine ești?', 'La ce oră te întorci?'], bank: ['Dragă mamă', 'sunt la', 'cu', 'mă întorc', 'la ora'], example: ['Dragă mamă,', 'Sunt în parc cu Radu. Mă întorc la ora șase.', 'Te pup,', '(numele tău)'] },
      { text: 'Scrie un bilet prin care îi ceri unui coleg să-ți aducă înapoi rigla.', questions: ['Cui îi scrii?', 'Ce îi ceri?', 'Când ai nevoie de ea?'], bank: ['Dragă', 'te rog', 'să-mi aduci', 'rigla', 'mâine', 'mulțumesc'], example: ['Dragă Tudor,', 'Te rog să-mi aduci mâine rigla. Am nevoie de ea la matematică.', 'Mulțumesc,', '(numele tău)'] },
      { text: 'Scrie un bilet pentru bunica: ce ai făcut cât a fost plecată.', questions: ['Ce treburi ai făcut?', 'Unde te afli acum?', 'Cum încheii?'], bank: ['Bunico', 'am udat', 'am hrănit', 'florile', 'pisica', 'te aștept'], example: ['Bunico,', 'Am udat florile și am hrănit pisica. Te aștept să vii!', 'Cu drag,', '(numele tău)'] },
      { text: 'Scrie un bilet de mulțumire vecinei care ți-a adus mingea înapoi.', questions: ['Cui îi scrii?', 'Ce a făcut vecina?', 'Ce îi spui la sfârșit?'], bank: ['Dragă doamnă', 'vă mulțumesc', 'mingea', 'ați adus', 'cu respect'], example: ['Dragă doamnă vecină,', 'Vă mulțumesc că mi-ați adus mingea înapoi.', 'Cu respect,', '(numele tău)'] },
      { text: 'Scrie un bilet colegilor: ce trebuie să aducă la ora de arte.', questions: ['Cui îi scrii?', 'Ce trebuie să aducă?', 'Când?'], bank: ['Dragi colegi', 'mâine', 'aducem', 'foarfece', 'lipici', 'hârtie colorată'], example: ['Dragi colegi,', 'Mâine aducem foarfece, lipici și hârtie colorată.', 'Pe mâine,', '(numele tău)'] },
    ],
    fields: [{ label: 'Adresarea', rows: 1 }, { label: 'Mesajul', rows: 5 }, { label: 'Încheierea', rows: 1 }, { label: 'Semnătura', rows: 1 }],
    help: 'Biletul are: formula de adresare, mesajul, formula de încheiere și semnătura.',
  },
  {
    title: 'Invitația',
    of: 'invitației',
    parts: ['pe cine invităm', 'la ce', 'când și unde', 'cine invită'],
    models: [
      ['Dragă Clara,', 'Te invit la ziua mea de naștere!', 'Sâmbătă, 12 mai, la ora 16, în curtea casei mele.', 'Te aștept cu drag! Ilinca'],
      ['Dragi bunici,', 'Vă invit la serbarea de sfârșit de an a clasei a II-a.', 'Vineri, 14 iunie, la ora 10, în sala de festivități a școlii.', 'Vă aștept! Nepotul vostru, Dan'],
      ['Dragi colegi,', 'Vă invităm la expoziția noastră de desene „Culorile toamnei”.', 'Luni, la ora 12, pe holul școlii.', 'Elevii clasei a II-a B'],
      ['Dragă Paul,', 'Te invit la un picnic în parc, cu jocuri și cu mingea.', 'Duminică, la ora 11, lângă lacul din parc.', 'Prietenul tău, Mihai'],
      ['Dragi vecini,', 'Vă invităm la plantarea de flori din fața blocului.', 'Sâmbătă, la ora 9, în fața scării A.', 'Copiii de la blocul 7'],
      ['Dragă mătușă,', 'Te invit la spectacolul de teatru de păpuși al clasei mele.', 'Joi, la ora 17, la casa de cultură.', 'Cu drag, Elena'],
    ],
    situations: [
      { text: 'Invită-ți un prieten la ziua ta de naștere.', questions: ['Pe cine inviți?', 'Când este petrecerea?', 'Unde este petrecerea?'], bank: ['Dragă', 'te invit', 'la ziua mea', 'sâmbătă', 'la ora', 'te aștept'], example: ['Dragă Luca,', 'Te invit la ziua mea de naștere!', 'Sâmbătă, la ora 15, la mine acasă.', 'Te aștept! (numele tău)'] },
      { text: 'Invită-ți familia la serbarea clasei.', questions: ['Pe cine inviți?', 'La ce serbare?', 'Când și unde are loc?'], bank: ['Dragă familie', 'vă invit', 'la serbarea', 'vineri', 'în sala', 'vă aștept'], example: ['Dragă familie,', 'Vă invit la serbarea de Crăciun a clasei mele.', 'Vineri, la ora 11, în sala de festivități.', 'Vă aștept! (numele tău)'] },
      { text: 'Invită un coleg să mergeți împreună la bibliotecă.', questions: ['Pe cine inviți?', 'Ce faceți acolo?', 'Când vă întâlniți?'], bank: ['Dragă', 'hai cu mine', 'la bibliotecă', 'mâine', 'după ore', 'să alegem cărți'], example: ['Dragă Victor,', 'Hai cu mine la bibliotecă să alegem cărți!', 'Mâine, după ore, la intrarea în școală.', 'Colegul tău, (numele tău)'] },
      { text: 'Invită-i pe colegi la un concurs de desene.', questions: ['Pe cine inviți?', 'Ce concurs este?', 'Când și unde are loc?'], bank: ['Dragi colegi', 'vă invităm', 'la concursul', 'de desene', 'joi', 'în clasă'], example: ['Dragi colegi,', 'Vă invităm la concursul de desene „Iarna”.', 'Joi, la ora 12, în clasa noastră.', 'Elevii clasei a II-a'] },
      { text: 'Invită-ți bunicii la un picnic în parc.', questions: ['Pe cine inviți?', 'Ce veți face?', 'Când și unde vă vedeți?'], bank: ['Dragi bunici', 'vă invit', 'la un picnic', 'duminică', 'în parc', 'vă aștept'], example: ['Dragi bunici,', 'Vă invit la un picnic cu jocuri și povești.', 'Duminică, la ora 11, în parcul din oraș.', 'Cu drag, (numele tău)'] },
      { text: 'Invită un prieten la tine să faceți împreună un zmeu.', questions: ['Pe cine inviți?', 'Ce veți face?', 'Când vine?'], bank: ['Dragă', 'te invit', 'să facem', 'un zmeu', 'sâmbătă', 'la mine'], example: ['Dragă Sergiu,', 'Te invit să facem împreună un zmeu.', 'Sâmbătă, la ora 10, la mine acasă.', 'Prietenul tău, (numele tău)'] },
    ],
    fields: [{ label: 'Pe cine?', rows: 1 }, { label: 'La ce?', rows: 2 }, { label: 'Când?', rows: 1 }, { label: 'Unde?', rows: 1 }, { label: 'Cine invită?', rows: 1 }],
    help: 'Invitația spune pe cine invităm, la ce, când, unde și cine invită.',
  },
  {
    title: 'Felicitarea',
    of: 'felicitării',
    parts: ['formula de adresare', 'urarea', 'formula de încheiere', 'semnătura'],
    models: [
      ['Dragă bunico,', 'La mulți ani de ziua ta! Îți doresc sănătate, bucurie și multe flori în grădină.', 'Cu drag,', 'nepoata ta, Ema'],
      ['Dragă mamă,', 'La mulți ani de 8 Martie! Îți mulțumesc pentru tot ce faci pentru mine.', 'Te iubesc,', 'Matei'],
      ['Doamnă învățătoare,', 'Sărbători fericite! Vă dorim un an nou plin de bucurii.', 'Cu drag,', 'elevii clasei a II-a'],
      ['Dragă prietene,', 'Crăciun fericit! Să ai o vacanță cu multă zăpadă și cu daruri.', 'Prietenul tău,', 'Radu'],
      ['Dragi bunici,', 'Paște fericit! Vă doresc sănătate și zile cu soare.', 'Cu drag,', 'Irina'],
      ['Dragă tată,', 'La mulți ani de ziua ta! Îți doresc să zâmbești mereu.', 'Fiica ta,', 'Sofia'],
    ],
    situations: [
      { text: 'Scrie o felicitare de Crăciun pentru bunici.', questions: ['Cui îi scrii?', 'Ce le urezi?', 'Cum încheii?'], bank: ['Dragi bunici', 'Crăciun fericit', 'vă doresc', 'sănătate', 'bucurie', 'cu drag'], example: ['Dragi bunici,', 'Crăciun fericit! Vă doresc sănătate și bucurie.', 'Cu drag,', '(numele tău)'] },
      { text: 'Scrie o felicitare pentru mama, de 8 Martie.', questions: ['Cui îi scrii?', 'Ce îi urezi?', 'Pentru ce îi mulțumești?'], bank: ['Dragă mamă', 'La mulți ani', 'îți doresc', 'îți mulțumesc', 'te iubesc'], example: ['Dragă mamă,', 'La mulți ani de 8 Martie! Îți doresc multă bucurie.', 'Te iubesc,', '(numele tău)'] },
      { text: 'Scrie o felicitare de ziua unui prieten.', questions: ['Cui îi scrii?', 'Ce îi urezi?', 'Cum încheii?'], bank: ['Dragă', 'La mulți ani', 'îți doresc', 'sănătate', 'jocuri', 'prietenul tău'], example: ['Dragă Petru,', 'La mulți ani! Îți doresc sănătate și multe jocuri.', 'Prietenul tău,', '(numele tău)'] },
      { text: 'Scrie o felicitare de Anul Nou pentru doamna învățătoare.', questions: ['Cui îi scrii?', 'Ce îi urezi?', 'Cum încheii?'], bank: ['Doamnă învățătoare', 'La mulți ani', 'vă doresc', 'un an fericit', 'sănătate', 'cu drag'], example: ['Doamnă învățătoare,', 'La mulți ani! Vă doresc un an nou fericit.', 'Cu drag,', '(numele tău)'] },
      { text: 'Scrie o felicitare de Paște pentru o rudă.', questions: ['Cui îi scrii?', 'Ce îi urezi?', 'Cum încheii?'], bank: ['Dragă', 'Paște fericit', 'îți doresc', 'liniște', 'bucurie', 'cu drag'], example: ['Dragă mătușă,', 'Paște fericit! Îți doresc liniște și bucurie.', 'Cu drag,', '(numele tău)'] },
      { text: 'Scrie o felicitare de 1 Iunie pentru colegul de bancă.', questions: ['Cui îi scrii?', 'Ce îi urezi?', 'Cum încheii?'], bank: ['Dragă coleg', 'La mulți ani', 'de Ziua Copilului', 'vacanță', 'frumoasă', 'colegul tău'], example: ['Dragă coleg,', 'La mulți ani de Ziua Copilului! Să ai o vacanță frumoasă.', 'Colegul tău,', '(numele tău)'] },
    ],
    fields: [{ label: 'Adresarea', rows: 1 }, { label: 'Urarea', rows: 4 }, { label: 'Încheierea', rows: 1 }, { label: 'Semnătura', rows: 1 }],
    help: 'Felicitarea are: formula de adresare, urarea, formula de încheiere și semnătura.',
  },
  {
    title: 'Cartea poștală',
    of: 'cărții poștale',
    parts: ['locul și data', 'formula de adresare', 'mesajul', 'formula de încheiere și semnătura'],
    models: [
      ['Constanța, 15 iulie', 'Dragă bunico,', 'Suntem la mare de trei zile. Apa este caldă și am adunat multe scoici.', 'Te îmbrățișez, Clara'],
      ['Sibiu, 2 august', 'Dragă Mihai,', 'Am vizitat cetatea și am urcat în turnul cu ceas. Se vedea tot orașul!', 'Pe curând, Victor'],
      ['Brașov, 20 februarie', 'Dragi părinți,', 'La munte ninge mult. Am învățat să schiez și nu am căzut deloc.', 'Vă pup, Elena'],
      ['Suceava, 10 iunie', 'Dragă Daria,', 'Am fost în excursie cu clasa la mănăstiri. Ți-am cumpărat o carte poștală.', 'Cu drag, Ioana'],
      ['Tulcea, 5 august', 'Dragă bunicule,', 'Am mers cu barca prin Deltă și am văzut pelicani. Erau foarte mari!', 'Nepotul tău, Andrei'],
      ['Iași, 1 mai', 'Dragă Sergiu,', 'Am fost la Grădina Botanică. Am văzut flori de toate culorile.', 'Prietenul tău, Dan'],
    ],
    situations: [
      { text: 'Scrie o carte poștală unui prieten, din vacanța de vară.', questions: ['Unde ești și ce dată este?', 'Ce ai văzut?', 'Ce ți-a plăcut cel mai mult?'], bank: ['Dragă', 'sunt la', 'am văzut', 'mi-a plăcut', 'pe curând'], example: ['Constanța, 12 iulie', 'Dragă Radu,', 'Sunt la mare. Am văzut delfini și mi-a plăcut mult!', 'Pe curând, (numele tău)'] },
      { text: 'Scrie o carte poștală bunicilor, dintr-o excursie la munte.', questions: ['Unde ești și ce dată este?', 'Ce ai făcut?', 'Cum este vremea?'], bank: ['Dragi bunici', 'suntem la munte', 'am urcat', 'este frig', 'vă pup'], example: ['Sinaia, 3 august', 'Dragi bunici,', 'Suntem la munte. Am urcat pe un vârf înalt.', 'Vă pup, (numele tău)'] },
      { text: 'Scrie o carte poștală doamnei învățătoare, din vacanță.', questions: ['Unde ești și ce dată este?', 'Ce ai văzut sau ce ai citit?', 'Cum încheii?'], bank: ['Doamnă învățătoare', 'vă scriu', 'din', 'am citit', 'cu drag'], example: ['Sibiu, 20 iulie', 'Doamnă învățătoare,', 'Vă scriu din Sibiu. Am citit două cărți de povești.', 'Cu drag, (numele tău)'] },
      { text: 'Scrie o carte poștală părinților, din tabăra de iarnă.', questions: ['Unde ești și ce dată este?', 'Ce faci în tabără?', 'Ce le transmiți?'], bank: ['Dragi părinți', 'în tabără', 'ne dăm cu sania', 'mi-e dor', 'vă pup'], example: ['Brașov, 15 februarie', 'Dragi părinți,', 'În tabără ne dăm cu sania în fiecare zi. Mi-e dor de voi!', 'Vă pup, (numele tău)'] },
      { text: 'Scrie o carte poștală unei verișoare, de la bunici, de la țară.', questions: ['Unde ești și ce dată este?', 'Ce animale ai văzut?', 'Ce faci toată ziua?'], bank: ['Dragă', 'sunt la bunici', 'am văzut', 'mă joc', 'te aștept'], example: ['Vaslui, 8 iulie', 'Dragă Bianca,', 'Sunt la bunici. Am văzut un mânz și mă joc toată ziua în curte.', 'Te aștept, (numele tău)'] },
    ],
    fields: [{ label: 'Locul, data', rows: 1 }, { label: 'Adresarea', rows: 1 }, { label: 'Mesajul', rows: 4 }, { label: 'Încheierea și semnătura', rows: 1 }],
    help: 'Cartea poștală are: locul și data, formula de adresare, mesajul, încheierea și semnătura; în dreapta, adresa.',
  },
  {
    title: 'Anunțul',
    of: 'anunțului',
    parts: ['titlul', 'ce anunțăm', 'unde și când', 'cine anunță'],
    models: [
      ['S-a pierdut o pisică!', 'Pisica Pufi este albă, cu o pată neagră pe ureche.', 'S-a pierdut luni, lângă blocul 4.', 'Familia Ionescu, apartamentul 12'],
      ['Am găsit o geacă', 'Am găsit o geacă albastră de copil, cu glugă.', 'Era pe banca din curtea școlii, vineri.', 'Doamna de la secretariat'],
      ['Strângem cărți pentru bibliotecă', 'Aduceți cărți de povești pe care le-ați citit deja.', 'În clasa a II-a A, până pe 20 noiembrie.', 'Elevii clasei a II-a A'],
      ['Târg de jucării', 'Schimbăm jucării vechi, dar întregi, cu alți copii.', 'Sâmbătă, la ora 10, în curtea școlii.', 'Comitetul de părinți'],
      ['Concurs de șah', 'Toți elevii claselor I–IV se pot înscrie la concurs.', 'Miercuri, la ora 13, în sala de sport.', 'Profesorul de sport'],
      ['S-a găsit o cheie', 'Am găsit o cheie mică, cu un breloc în formă de stea.', 'Era pe scara blocului, marți seara.', 'Familia Popa, etajul 2'],
    ],
    situations: [
      { text: 'Scrie un anunț: ai găsit o minge în parc.', questions: ['Ce ai găsit?', 'Cum arată?', 'Unde și când ai găsit-o?'], bank: ['Am găsit', 'o minge', 'roșie', 'în parc', 'sâmbătă', 'la ușa nr.'], example: ['Am găsit o minge', 'Am găsit o minge roșie, cu buline albe.', 'Era în parc, lângă leagăne, sâmbătă.', '(numele tău), apartamentul 5'] },
      { text: 'Scrie un anunț: s-a pierdut cățelul tău.', questions: ['Cum se numește cățelul?', 'Cum arată?', 'Unde și când s-a pierdut?'], bank: ['S-a pierdut', 'cățelul', 'maro', 'cu zgardă', 'lângă', 'sunați la'], example: ['S-a pierdut un cățel!', 'Cățelul Grivei este maro, cu o zgardă verde.', 'S-a pierdut duminică, lângă parc.', 'Familia mea, telefon: …'] },
      { text: 'Scrie un anunț pentru colegi: strângem jucării pentru copiii dintr-un spital.', questions: ['Ce strângeți?', 'Unde le aduc colegii?', 'Până când?'], bank: ['Strângem', 'jucării', 'aduceți', 'în clasa', 'până vineri', 'vă mulțumim'], example: ['Strângem jucării', 'Aduceți jucării curate și întregi pentru copiii din spital.', 'În clasa noastră, până vineri.', 'Elevii clasei a II-a'] },
      { text: 'Scrie un anunț despre un spectacol al clasei.', questions: ['Ce spectacol este?', 'Unde are loc?', 'Când are loc?'], bank: ['Spectacol', 'de teatru', 'vă așteptăm', 'în sala', 'joi', 'la ora'], example: ['Spectacol de teatru', 'Elevii clasei a II-a joacă povestea „Ridichea uriașă”.', 'În sala de festivități, joi, la ora 12.', 'Elevii clasei a II-a'] },
      { text: 'Scrie un anunț: ai găsit un penar pe holul școlii.', questions: ['Ce ai găsit?', 'Cum arată?', 'Unde îl poate lua cel care l-a pierdut?'], bank: ['Am găsit', 'un penar', 'verde', 'pe hol', 'în clasa', 'poate fi luat'], example: ['Am găsit un penar', 'Am găsit un penar verde, cu creioane colorate.', 'Era pe holul de la etajul 1. Poate fi luat din clasa a II-a B.', '(numele tău)'] },
    ],
    fields: [{ label: 'Titlul', rows: 1 }, { label: 'Ce anunț?', rows: 3 }, { label: 'Unde, când?', rows: 2 }, { label: 'Cine anunță?', rows: 1 }],
    help: 'Anunțul este scurt și clar: un titlu, ce anunțăm, unde și când, cine anunță.',
  },
  {
    title: 'Afișul',
    of: 'afișului',
    parts: ['titlul', 'ce eveniment este', 'unde și când', 'cine organizează'],
    models: [
      ['Carnavalul toamnei', 'Costume din frunze, cântece și dansuri', 'Curtea școlii, vineri, 25 octombrie, ora 11', 'Elevii claselor primare'],
      ['Expoziție de desene', '„Iarna în culori”: desenele elevilor clasei a II-a', 'Holul școlii, 10–14 decembrie', 'Clasa a II-a B'],
      ['Ziua curățeniei', 'Strângem gunoaiele din parc și plantăm flori', 'Parcul din cartier, sâmbătă, ora 9', 'Copiii din cartier și părinții lor'],
      ['Spectacol de marionete', '„Capra cu trei iezi”, jucată de elevi', 'Sala de festivități, joi, ora 12', 'Cercul de teatru al școlii'],
      ['Crosul copiilor', 'Alergăm pentru sănătate! Medalii pentru toți', 'Stadionul orașului, duminică, ora 10', 'Clubul sportiv al orașului'],
      ['Târg de mărțișoare', 'Mărțișoare făcute de copii', 'Holul școlii, 28 februarie, ora 12', 'Clasa a II-a A'],
    ],
    situations: [
      { text: 'Fă un afiș pentru serbarea de Crăciun a clasei.', questions: ['Ce titlu are afișul?', 'Ce se întâmplă la serbare?', 'Unde și când are loc?'], bank: ['Serbarea de Crăciun', 'colinde', 'poezii', 'în sala', 'decembrie', 'ora'], example: ['Serbarea de Crăciun', 'Colinde, poezii și o vizită de la Moș Crăciun', 'Sala de festivități, 20 decembrie, ora 10', 'Clasa a II-a'] },
      { text: 'Fă un afiș pentru o expoziție de jucării făcute de mâna voastră.', questions: ['Ce titlu are afișul?', 'Ce pot vedea vizitatorii?', 'Unde și când?'], bank: ['Expoziție', 'jucării', 'făcute de copii', 'holul școlii', 'luni', 'ora'], example: ['Jucării din nimic', 'Jucării făcute de copii din cutii și sticle', 'Holul școlii, luni, ora 12', 'Clasa a II-a'] },
      { text: 'Fă un afiș pentru o zi de plantat copaci.', questions: ['Ce titlu are afișul?', 'Ce veți face?', 'Unde și când vă întâlniți?'], bank: ['Plantăm copaci', 'veniți', 'cu lopeți', 'parcul', 'sâmbătă', 'ora 9'], example: ['Plantăm copaci!', 'Veniți cu mănuși și cu lopeți mici', 'Parcul de lângă școală, sâmbătă, ora 9', 'Elevii școlii și părinții'] },
      { text: 'Fă un afiș pentru un concurs de citit povești.', questions: ['Ce titlu are afișul?', 'Cine se poate înscrie?', 'Unde și când are loc?'], bank: ['Concurs', 'de lectură', 'elevii claselor', 'biblioteca', 'miercuri', 'premii'], example: ['Cel mai bun cititor', 'Concurs de citit povești pentru clasele I–IV, cu premii', 'Biblioteca școlii, miercuri, ora 13', 'Doamna bibliotecară'] },
      { text: 'Fă un afiș pentru un meci de fotbal între clase.', questions: ['Ce titlu are afișul?', 'Cine joacă?', 'Unde și când este meciul?'], bank: ['Meci de fotbal', 'clasa a II-a A', 'clasa a II-a B', 'terenul', 'vineri', 'ora'], example: ['Marele meci', 'Clasa a II-a A joacă cu clasa a II-a B', 'Terenul de sport, vineri, ora 14', 'Profesorul de sport'] },
    ],
    fields: [{ label: 'Titlul', rows: 1 }, { label: 'Ce eveniment?', rows: 1 }, { label: 'Unde, când?', rows: 1 }, { label: 'Organizator', rows: 1 }],
    help: 'Afișul are un titlu mare, puține cuvinte și un desen care se vede de departe.',
  },
];

/** c2scr:7 — what to say politely: the situation, the polite answer (first), two that do not fit. */
export const POLITE: [string, string, string, string][] = [
  ['Intri dimineața în clasă. Ce spui?', 'Bună dimineața!', 'Ce vrei?', 'La revedere!'],
  ['Colegul îți împrumută o radieră. Ce spui?', 'Mulțumesc!', 'Dă-mi-o!', 'Noapte bună!'],
  ['L-ai călcat din greșeală pe cineva pe picior. Ce spui?', 'Îmi cer scuze!', 'Ce stai acolo?', 'Poftă bună!'],
  ['Vrei să treci printre doi oameni care vorbesc. Ce spui?', 'Vă rog să mă scuzați, pot să trec?', 'Dați-vă la o parte!', 'Bună seara!'],
  ['Pleci de la bunica acasă. Ce spui?', 'La revedere, bunico!', 'Gata, am plecat.', 'Bună ziua!'],
  ['Vrei să afli unde este biblioteca. Ce o întrebi pe doamna de pe hol?', 'Vă rog, unde este biblioteca?', 'Unde-i biblioteca?', 'Mulțumesc, la revedere!'],
  ['Un prieten îți spune că și-a pierdut cățelul. Ce îi spui?', 'Îmi pare rău! Te ajut să-l cauți?', 'Treaba ta!', 'Felicitări!'],
  ['Mama ți-a pregătit masa. Ce îi spui după ce mănânci?', 'Mulțumesc, a fost foarte bună!', 'Altceva nu era?', 'Bună dimineața!'],
  ['Te prezinți unui copil nou din clasă. Ce spui?', 'Bună! Eu sunt Ana. Tu cum te numești?', 'Tu cine ești?', 'Pa!'],
  ['Vrei să împrumuți creionul unei colege. Ce îi spui?', 'Te rog, îmi împrumuți creionul?', 'Dă-mi creionul!', 'Mulțumesc, nu!'],
  ['Seara, înainte de culcare, le spui părinților:', 'Noapte bună!', 'Bună dimineața!', 'Poftă bună!'],
  ['Cineva te întreabă cât este ceasul și tu știi. Ce spui?', 'Este ora trei.', 'Nu te privește!', 'Mulțumesc!'],
  ['Ai întârziat la oră. Ce îi spui doamnei învățătoare?', 'Îmi cer scuze că am întârziat!', 'Am venit.', 'La revedere!'],
  ['Un coleg te felicită pentru desenul tău. Ce îi spui?', 'Mulțumesc, mă bucur că îți place!', 'Știu.', 'Scuze!'],
];

/** c2scr:7 — dialogues with two lines to write: the place, the lines (null: the pupil writes it), an example for each blank. */
export const DIALOGUE_FRAMES: { place: string; lines: [string, string | null][]; examples: string[] }[] = [
  { place: 'La bibliotecă', lines: [['Elevul', 'Bună ziua! Aș vrea o carte cu povești.'], ['Bibliotecara', null], ['Elevul', null], ['Bibliotecara', 'Cu plăcere! O aduci înapoi peste o săptămână.']], examples: ['Bună ziua! Uite o carte cu povești despre animale.', 'Vă mulțumesc! Pot s-o iau acasă?'] },
  { place: 'În curtea școlii', lines: [['Un copil nou', 'Bună! Sunt nou în școală.'], ['Tu', null], ['Copilul nou', 'Eu sunt Luca. Vrei să ne jucăm?'], ['Tu', null]], examples: ['Bună! Eu sunt Radu. Tu cum te numești?', 'Da, hai să ne jucăm cu mingea!'] },
  { place: 'Pe stradă', lines: [['Un domn', 'Bună ziua! Unde este poșta, te rog?'], ['Tu', null], ['Domnul', 'Mulțumesc frumos!'], ['Tu', null]], examples: ['Bună ziua! Poșta este după colț, lângă parc.', 'Cu plăcere! La revedere!'] },
  { place: 'La telefon', lines: [['Bunica', 'Alo! Bună seara, puiule!'], ['Tu', null], ['Bunica', 'Bine, mulțumesc! Ce ai făcut azi la școală?'], ['Tu', null]], examples: ['Bună seara, bunico! Ce mai faci?', 'Am citit o poveste și am desenat un copac.'] },
  { place: 'La magazinul de jucării', lines: [['Vânzătoarea', 'Bună ziua! Cu ce te pot ajuta?'], ['Tu', null], ['Vânzătoarea', 'Costă douăzeci de lei.'], ['Tu', null]], examples: ['Bună ziua! Cât costă mingea aceasta?', 'Mulțumesc! O cumpăr.'] },
  { place: 'La medic', lines: [['Doamna doctor', 'Bună ziua! Ce te doare?'], ['Tu', null], ['Doamna doctor', 'Bei ceai cald și te odihnești. O să-ți treacă.'], ['Tu', null]], examples: ['Bună ziua! Mă doare gâtul.', 'Vă mulțumesc! La revedere!'] },
  { place: 'În clasă', lines: [['Colega', 'Mi-am uitat creioanele colorate acasă.'], ['Tu', null], ['Colega', 'Mulțumesc! Ți le dau înapoi după oră.'], ['Tu', null]], examples: ['Nu-i nimic, poți să le folosești pe ale mele.', 'Cu plăcere!'] },
  { place: 'La vecini', lines: [['Vecina', 'Bună ziua! Ce te aduce la noi?'], ['Tu', null], ['Vecina', 'Sigur, uite mingea! Era în grădina mea.'], ['Tu', null]], examples: ['Bună ziua! Mi-a căzut mingea peste gard. Mi-o dați, vă rog?', 'Vă mulțumesc mult!'] },
  { place: 'În autobuz', lines: [['O bătrânică', 'Of, ce aglomerat e azi!'], ['Tu', null], ['Bătrânica', 'Mulțumesc, ești un copil bine crescut!'], ['Tu', null]], examples: ['Poftiți, luați locul meu!', 'Cu plăcere!'] },
  { place: 'La ziua unui prieten', lines: [['Tu', null], ['Prietenul', 'Mulțumesc! Ce frumos e cadoul!'], ['Tu', null], ['Prietenul', 'Hai înăuntru, începem jocurile!']], examples: ['La mulți ani! Îți doresc multă sănătate!', 'Mă bucur că îți place!'] },
];

// ───────────────────────── c2comp — compositions ─────────────────────────

/** c2comp:4 — a story after a chain of questions. */
export const QUESTION_THEMES: { title: string; questions: string[]; bank: string[] }[] = [
  { title: 'O zi la bunici', questions: ['Când ai mers la bunici?', 'Cu cine ai mers?', 'Ce ai făcut acolo?', 'Ce ți-a plăcut cel mai mult?', 'Cum te-ai simțit când ai plecat?'], bank: ['într-o zi', 'la țară', 'în curte', 'apoi', 'mi-a plăcut', 'la sfârșit'] },
  { title: 'Prima zăpadă', questions: ['Când a nins prima dată?', 'Ce ai văzut pe fereastră?', 'Ce ai făcut afară?', 'Cu cine te-ai jucat?', 'Ce ai simțit?'], bank: ['dimineața', 'fulgi', 'alb', 'bulgări', 'sanie', 'veselie'] },
  { title: 'Un prieten nou', questions: ['Unde l-ai cunoscut?', 'Cum se numește?', 'Ce v-ați spus prima dată?', 'Ce v-ați jucat?', 'De ce vă înțelegeți bine?'], bank: ['în parc', 'la școală', 'ne-am jucat', 'împreună', 'prieteni'] },
  { title: 'O excursie cu clasa', questions: ['Unde ați mers?', 'Cum ați călătorit?', 'Ce ați văzut?', 'Ce s-a întâmplat interesant?', 'Ce ai povestit acasă?'], bank: ['autocar', 'doamna învățătoare', 'colegii', 'am văzut', 'la întoarcere'] },
  { title: 'Ziua mea de naștere', questions: ['Când este ziua ta?', 'Pe cine ai invitat?', 'Ce cadou ai primit?', 'Ce jocuri ați făcut?', 'Ce dorință ți-ai pus?'], bank: ['tort', 'lumânări', 'cadouri', 'prietenii', 'baloane', 'bucurie'] },
  { title: 'Un animal pe care l-am ajutat', questions: ['Ce animal ai găsit?', 'Unde era?', 'De ce avea nevoie de ajutor?', 'Ce ai făcut?', 'Ce s-a întâmplat cu el?'], bank: ['speriat', 'flămând', 'cu grijă', 'apă', 'un adăpost', 'în siguranță'] },
  { title: 'O zi de ploaie', questions: ['Ce ai văzut când te-ai trezit?', 'Ce ai făcut în casă?', 'Cu cine ai stat?', 'Ce ai observat când s-a oprit ploaia?', 'Ți-a plăcut ziua? De ce?'], bank: ['picături', 'fereastră', 'jocuri', 'bălți', 'curcubeu', 'umbrelă'] },
  { title: 'Cum am învățat ceva nou', questions: ['Ce ai vrut să înveți?', 'Cine te-a ajutat?', 'A fost greu la început?', 'Ce ai făcut ca să reușești?', 'Cum te-ai simțit la sfârșit?'], bank: ['la început', 'am încercat', 'din nou', 'răbdare', 'am reușit', 'mândru'] },
  { title: 'O zi în parc', questions: ['Când ai mers în parc?', 'Cu cine ai mers?', 'Ce ai văzut acolo?', 'Ce te-ai jucat?', 'Ce ai simțit când ai plecat acasă?'], bank: ['leagăne', 'tobogan', 'copaci', 'porumbei', 'ne-am jucat', 'obosit'] },
  { title: 'Serbarea clasei', questions: ['Ce serbare ați avut?', 'Cum v-ați pregătit?', 'Ce ai spus sau ce ai cântat tu?', 'Cine a venit să vă vadă?', 'Cum s-a terminat serbarea?'], bank: ['poezie', 'cântec', 'costum', 'emoție', 'părinții', 'aplauze'] },
  { title: 'Primăvara în grădină', questions: ['Ce ai văzut în grădină primăvara?', 'Ce ai plantat?', 'Cine te-a ajutat?', 'Cum ai îngrijit plantele?', 'Ce a crescut?'], bank: ['semințe', 'stropitoare', 'flori', 'răsaduri', 'soare', 'muguri'] },
];

/** c2comp:5 — the beginning of a story, guiding questions for the rest, a bank of words. */
export const STORY_STARTS: { start: string; questions: string[]; bank: string[] }[] = [
  { start: 'Într-o dimineață, Paul a găsit în fața ușii o cutie legată cu o fundă roșie. Pe cutie scria: „Pentru cel mai curajos copil”.', questions: ['Ce era în cutie?', 'Ce a făcut Paul cu ea?', 'Cum s-a terminat întâmplarea?'], bank: ['a deschis', 'deodată', 'surprins', 'apoi', 'în cele din urmă'] },
  { start: 'Elena se plimba prin pădure cu bunicul. Deodată, a auzit un scâncet subțire din spatele unui tufiș.', questions: ['Cine scâncea acolo?', 'Ce au făcut Elena și bunicul?', 'Cum s-a terminat povestea?'], bank: ['s-a apropiat', 'cu grijă', 'pui', 'a ajutat', 'fericit'] },
  { start: 'În noaptea de Crăciun, Matei nu putea să doarmă. A coborât încet scările și a văzut o lumină ciudată lângă brad.', questions: ['Ce era lumina?', 'Ce a văzut sau ce a auzit Matei?', 'Ce s-a întâmplat dimineața?'], bank: ['în vârful picioarelor', 'strălucea', 'Moș Crăciun', 'daruri', 'dimineața'] },
  { start: 'Ilinca și-a pierdut mănușa roșie în drum spre școală. Seara, a găsit-o agățată de gardul casei, cu un bilețel în ea.', questions: ['Ce scria pe bilețel?', 'Cine o găsise?', 'Ce a făcut Ilinca a doua zi?'], bank: ['a citit', 'vecinul', 'a mulțumit', 'bucuroasă', 'prieteni'] },
  { start: 'Pisica Miți s-a urcat în cel mai înalt copac din curte. Acum mieuna speriată și nu mai știa să coboare.', questions: ['Cine a auzit-o?', 'Cum au coborât-o?', 'Ce a învățat pisica?'], bank: ['scară', 'creangă', 'cu grijă', 'în brațe', 'de atunci'] },
  { start: 'Radu a primit de ziua lui o cutie cu semințe fermecate. Pe plic scria: „Plantează-mă și udă-mă trei zile!”', questions: ['Unde a plantat semințele?', 'Ce a crescut după trei zile?', 'Ce a făcut Radu cu ce a crescut?'], bank: ['ghiveci', 'a udat', 'a crescut', 'uimit', 'a împărțit'] },
  { start: 'În prima zi de vacanță, Sara și fratele ei au găsit în pod o hartă veche, desenată de mână.', questions: ['Unde arăta harta?', 'Ce au găsit copiii acolo?', 'Cum s-a încheiat aventura?'], bank: ['comoară', 'au pornit', 'au săpat', 'surpriză', 'acasă'] },
  { start: 'Melcul Leneș voia să ajungă la serbarea de primăvară din poiană. Toți prietenii lui plecaseră de dimineață.', questions: ['Pe cine a întâlnit pe drum?', 'Cine l-a ajutat?', 'A ajuns la timp? Ce s-a întâmplat acolo?'], bank: ['încet', 'pe spatele', 'buburuză', 'a ajuns', 'a dansat'] },
  { start: 'Bunicul i-a dăruit lui Tudor un zmeu vechi, făcut chiar de el, când era copil. Zmeul avea o coadă lungă și colorată.', questions: ['Unde a mers Tudor să înalțe zmeul?', 'Ce s-a întâmplat cu zmeul?', 'Ce i-a povestit apoi bunicului?'], bank: ['vânt', 'sfoară', 'sus', 'a coborât', 'a povestit'] },
  { start: 'Într-o zi de iarnă, Bianca a făcut un om de zăpadă. Seara, i s-a părut că omul de zăpadă îi face cu mâna.', questions: ['Ce s-a întâmplat noaptea?', 'Ce și-au spus Bianca și omul de zăpadă?', 'Ce a găsit Bianca dimineața?'], bank: ['noaptea', 'a vorbit', 'prieten', 'fulgi', 'dimineața'] },
  { start: 'Clasa a II-a a primit un pachet de la o școală din alt oraș. În pachet erau desene și o scrisoare.', questions: ['Ce scria în scrisoare?', 'Ce au hotărât copiii să facă?', 'Ce au trimis înapoi?'], bank: ['scrisoare', 'prieteni', 'am hotărât', 'desene', 'am trimis'] },
];

/** Words that link the sentences of a story, for every story frame. */
export const LINKS = ['Într-o zi', 'La început', 'Apoi', 'După aceea', 'Deodată', 'La sfârșit'];

/** c2comp:1 and c2punct:3 — short texts of 25–45 words with the spellings of clasa a II-a: copied, or dictated. */
export const SHORT_TEXTS: { title: string; text: string }[] = [
  { title: 'În grădină', text: 'Primăvara, bunicul a semănat ceapă și morcovi într-un strat. Eu am udat răsadurile cu stropitoarea. Ce bucurie a fost când au răsărit primele fire verzi!' },
  { title: 'Ghiocelul', text: 'Un ghiocel a ieșit dintr-o pată de zăpadă. S-a uitat în jur și a zâmbit soarelui. Copiii l-au privit, dar nu l-au rupt. Au vrut să rămână în pădure.' },
  { title: 'Excursia', text: 'Vineri, elevii clasei a II-a au mers într-o excursie la munte. Au văzut brazi înalți și un pârâu limpede. Seara, s-au întors obosiți, dar fericiți.' },
  { title: 'Pisica', text: 'Pisica noastră se numește Pufi. Ea doarme toată ziua pe pernă. Când aude ușa, sare și vine în fugă. Ce pisică curioasă!' },
  { title: 'Prietenii', text: 'Sara și Ilinca sunt prietene bune. Ele stau în aceeași bancă. Ieri, Sara și-a uitat creioanele. Ilinca i-a dat cutia ei. Așa fac prietenii adevărați.' },
  { title: 'Iarna', text: 'Afară ninge cu fulgi mari. Copiii s-au strâns în curte. Unii fac un om de zăpadă, alții se dau cu sania. Câinele aleargă prin zăpadă după ei.' },
  { title: 'La bibliotecă', text: 'Azi am fost la biblioteca școlii. Am ales o carte cu povești despre animale. Doamna bibliotecară mi-a spus să o aduc înapoi peste o săptămână.' },
  { title: 'Ploaia', text: 'Norii negri au acoperit cerul. Au început să cadă picături mari de ploaie. Copiii s-au ascuns sub umbrele. După ploaie, pe cer s-a ivit un curcubeu.' },
  { title: 'Toamna', text: 'Toamna, frunzele se îngălbenesc și cad. Păsările călătoare pleacă în țările calde. În livadă, merele și perele s-au copt. Bunica face gem de gutui.' },
  { title: 'Vizita', text: 'Duminică, unchiul și mătușa au venit la noi. Mi-au adus o carte și un puzzle mare. Am făcut împreună puzzle-ul până seara. Ce zi frumoasă!' },
  { title: 'Cățelul', text: 'Tobi este un cățel mic și jucăuș. El aleargă după minge și o aduce înapoi. Când vin de la școală, mă așteaptă la poartă și dă din coadă.' },
  { title: 'Marea', text: 'Vara, am fost la mare cu părinții mei. Am făcut castele din nisip și am adunat scoici. Seara, ne plimbam pe faleză și ascultam valurile.' },
];

// ───────────────────────── c2desc — descriptions ─────────────────────────

export interface DescTheme { title: string; icon?: string; plan: string[]; bank: string[] }

export const DESC_OBJECTS: DescTheme[] = [
  { title: 'Ghiozdanul meu', icon: '🎒', plan: ['Ce culoare are?', 'Ce formă și ce mărime are?', 'Din ce este făcut?', 'Ce ții în el?', 'De ce îți place?'], bank: ['încăpător', 'colorat', 'ușor', 'rezistent', 'buzunare', 'fermoar'] },
  { title: 'Mingea', icon: '⚽', plan: ['Ce formă are?', 'Ce culoare are?', 'Este mare sau mică, ușoară sau grea?', 'Cum te joci cu ea?', 'Cu cine te joci?'], bank: ['rotundă', 'albă', 'neagră', 'ușoară', 'sare', 'se rostogolește'] },
  { title: 'Ursulețul de pluș', icon: '🧸', plan: ['Cum arată?', 'Cum este blana lui?', 'Ce mărime are?', 'De la cine l-ai primit?', 'Ce faci cu el?'], bank: ['pufos', 'moale', 'maro', 'ochi rotunzi', 'drăgălaș', 'îl îmbrățișez'] },
  { title: 'Umbrela', icon: '☂️', plan: ['Ce culoare are?', 'Ce formă are când este deschisă?', 'Din ce este făcută?', 'Când o folosești?', 'Cum te apără?'], bank: ['colorată', 'rotundă', 'mâner', 'ploaie', 'uscat', 'se deschide'] },
  { title: 'Bicicleta', icon: '🚲', plan: ['Ce culoare are?', 'Ce părți are?', 'Cum merge?', 'Unde mergi cu ea?', 'De ce îți place?'], bank: ['roți', 'pedale', 'ghidon', 'sonerie', 'rapidă', 'strălucitoare'] },
  { title: 'Lampa de pe birou', icon: '💡', plan: ['Ce formă are?', 'Ce culoare are?', 'Cum se aprinde?', 'Când o folosești?', 'Cum te ajută?'], bank: ['luminoasă', 'înaltă', 'bec', 'buton', 'seara', 'citesc'] },
  { title: 'Cana mea', icon: '☕', plan: ['Ce formă are?', 'Ce culoare și ce desen are?', 'Din ce este făcută?', 'Ce bei din ea?', 'De ce este specială?'], bank: ['rotundă', 'toartă', 'albă', 'desen', 'ceai cald', 'lapte'] },
  { title: 'Păpușa', icon: '🪆', plan: ['Cum arată?', 'Ce haine are?', 'Ce mărime are?', 'Cum o îngrijești?', 'De ce îți este dragă?'], bank: ['frumoasă', 'colorată', 'rochiță', 'basma', 'mică', 'veselă'] },
  { title: 'Ceasul deșteptător', icon: '⏰', plan: ['Ce formă are?', 'Ce culoare are?', 'Ce are pe cadran?', 'Cum sună?', 'Când te trezește?'], bank: ['rotund', 'cifre', 'limbi', 'ticăie', 'sună tare', 'dimineața'] },
  { title: 'Penarul', icon: '✏️', plan: ['Ce formă și ce culoare are?', 'Din ce este făcut?', 'Ce ții în el?', 'Cum îl închizi?', 'Cum îl păstrezi în ordine?'], bank: ['creioane', 'radieră', 'ascuțitoare', 'fermoar', 'ordonat', 'colorat'] },
  { title: 'Zmeul', icon: '🪁', plan: ['Ce formă are?', 'Ce culori are?', 'Din ce este făcut?', 'Cum zboară?', 'Unde îl înalți?'], bank: ['coadă', 'sfoară', 'colorat', 'ușor', 'vânt', 'sus'] },
  { title: 'Sania', icon: '🛷', plan: ['Din ce este făcută?', 'Ce formă are?', 'Ce culoare are?', 'Unde te dai cu ea?', 'Cu cine te dai?'], bank: ['lemn', 'tălpici', 'sfoară', 'rapidă', 'deal', 'zăpadă'] },
];

export const DESC_ANIMALS: DescTheme[] = [
  { title: 'Pisica', icon: '🐱', plan: ['Cum arată?', 'Cum este blana ei?', 'Ce face toată ziua?', 'Ce mănâncă?', 'De ce îți place?'], bank: ['pufoasă', 'mustăți', 'gheare', 'toarce', 'jucăușă', 'leneșă'] },
  { title: 'Câinele', icon: '🐶', plan: ['Cum arată?', 'Ce culoare are blana?', 'Ce face?', 'Ce mănâncă?', 'Cum îl îngrijești?'], bank: ['credincios', 'latră', 'coadă', 'jucăuș', 'blană deasă', 'prieten'] },
  { title: 'Iepurele', icon: '🐰', plan: ['Cum arată?', 'Cum sunt urechile lui?', 'Unde trăiește?', 'Ce mănâncă?', 'Cum se mișcă?'], bank: ['urechi lungi', 'pufos', 'fricos', 'sare', 'morcovi', 'iarbă'] },
  { title: 'Veverița', icon: '🐿️', plan: ['Cum arată?', 'Cum este coada ei?', 'Unde trăiește?', 'Ce mănâncă?', 'Ce face toamna?'], bank: ['roșcată', 'coadă stufoasă', 'sprintenă', 'alune', 'copaci', 'scorbură'] },
  { title: 'Ursul', icon: '🐻', plan: ['Cum arată?', 'Cum este blana lui?', 'Unde trăiește?', 'Ce mănâncă?', 'Ce face iarna?'], bank: ['mare', 'puternic', 'maro', 'miere', 'pădure', 'bârlog'] },
  { title: 'Vulpea', icon: '🦊', plan: ['Cum arată?', 'Ce culoare are blana?', 'Unde trăiește?', 'Ce mănâncă?', 'Ce se spune despre ea în povești?'], bank: ['roșcată', 'șireată', 'coadă lungă', 'vizuină', 'pădure', 'isteață'] },
  { title: 'Ariciul', icon: '🦔', plan: ['Cum arată?', 'Ce are pe spate?', 'Unde trăiește?', 'Ce mănâncă?', 'Ce face când se sperie?'], bank: ['țepi', 'mic', 'ghem', 'frunze', 'noaptea', 'insecte'] },
  { title: 'Rața', icon: '🦆', plan: ['Cum arată?', 'Ce culoare au penele?', 'Unde trăiește?', 'Ce face toată ziua?', 'Ce sunet scoate?'], bank: ['pene', 'cioc lat', 'înoată', 'lac', 'măcăie', 'boboci'] },
  { title: 'Calul', icon: '🐴', plan: ['Cum arată?', 'Cum este coama lui?', 'Unde trăiește?', 'Ce mănâncă?', 'Cum îl ajută pe om?'], bank: ['puternic', 'coamă', 'copite', 'fân', 'aleargă', 'nechează'] },
  { title: 'Fluturele', icon: '🦋', plan: ['Cum arată?', 'Ce culori au aripile?', 'Unde îl vezi?', 'Ce face?', 'Ce îți place la el?'], bank: ['aripi', 'colorat', 'ușor', 'flori', 'zboară', 'gingaș'] },
  { title: 'Broasca', icon: '🐸', plan: ['Cum arată?', 'Ce culoare are?', 'Unde trăiește?', 'Ce mănâncă?', 'Cum se mișcă?'], bank: ['verde', 'ochi bulbucați', 'sare', 'lac', 'orăcăie', 'insecte'] },
  { title: 'Bufnița', icon: '🦉', plan: ['Cum arată?', 'Cum sunt ochii ei?', 'Unde trăiește?', 'Când vânează?', 'Ce sunet scoate?'], bank: ['ochi mari', 'pene', 'noaptea', 'scorbură', 'înțeleaptă', 'tăcută'] },
];

export const DESC_SEASONS: DescTheme[] = [
  { title: 'Toamna în parc', plan: ['Ce vezi?', 'Ce auzi?', 'Ce simți?', 'Ce faci?', 'Ce îți place la toamnă?'], bank: ['frunze ruginii', 'foșnet', 'vânt rece', 'castane', 'covor de frunze', 'ceață'] },
  { title: 'Toamna în livadă', plan: ['Ce vezi în pomi?', 'Ce culori are livada?', 'Ce auzi?', 'Ce faceți cu fructele?', 'Cum te simți?'], bank: ['mere coapte', 'pere', 'gutui', 'coșuri', 'roade', 'galben'] },
  { title: 'O zi ploioasă de toamnă', plan: ['Cum este cerul?', 'Ce auzi?', 'Ce porți pe tine?', 'Ce faci în casă?', 'Cum te simți?'], bank: ['nori cenușii', 'picături', 'umbrelă', 'cizme', 'bălți', 'ceai cald'] },
  { title: 'Iarna în sat', plan: ['Ce vezi pe uliță?', 'Cum arată casele?', 'Ce auzi?', 'Ce fac copiii?', 'Ce simți?'], bank: ['zăpadă', 'fum', 'hornuri', 'țurțuri', 'sănii', 'ger'] },
  { title: 'O zi de iarnă la săniuș', plan: ['Unde mergi?', 'Ce vezi în jur?', 'Ce auzi?', 'Ce simți?', 'Ce faci la sfârșitul zilei?'], bank: ['deal', 'sanie', 'fulgi', 'obraji roșii', 'râsete', 'mănuși'] },
  { title: 'Iarna în pădure', plan: ['Cum arată copacii?', 'Ce animale vezi?', 'Ce auzi?', 'Ce urme vezi pe zăpadă?', 'Ce simți?'], bank: ['brazi', 'liniște', 'urme', 'iepure', 'zăpadă albă', 'frig'] },
  { title: 'Primăvara în grădină', plan: ['Ce flori vezi?', 'Ce s-a schimbat la pomi?', 'Ce auzi?', 'Ce faci în grădină?', 'Cum te simți?'], bank: ['ghiocei', 'lalele', 'muguri', 'albine', 'soare cald', 'răsaduri'] },
  { title: 'Primăvara în parc', plan: ['Ce vezi?', 'Ce auzi?', 'Ce miros simți?', 'Ce fac oamenii?', 'Ce îți place?'], bank: ['iarbă verde', 'flori', 'ciripit', 'copii la joacă', 'parfum', 'adiere'] },
  { title: 'Vara la mare', plan: ['Ce vezi?', 'Ce auzi?', 'Ce simți?', 'Ce faci?', 'Ce îți place cel mai mult?'], bank: ['valuri', 'nisip fierbinte', 'scoici', 'pescăruși', 'soare', 'castele'] },
  { title: 'Vara la bunici', plan: ['Ce vezi în curte?', 'Ce animale sunt acolo?', 'Ce auzi?', 'Ce faci toată ziua?', 'Ce simți seara?'], bank: ['livadă', 'cireșe', 'găini', 'greieri', 'căldură', 'liniște'] },
  { title: 'Vara în pădure', plan: ['Cum arată pădurea?', 'Ce auzi?', 'Ce miros simți?', 'Ce găsești?', 'Cum te simți?'], bank: ['umbră', 'răcoare', 'păsări', 'zmeură', 'ciuperci', 'pârâu'] },
  { title: 'O seară de vară', plan: ['Cum arată cerul?', 'Ce auzi?', 'Ce simți?', 'Ce faci?', 'Ce îți place?'], bank: ['stele', 'lună', 'greieri', 'răcoare', 'licurici', 'liniște'] },
];

export const DESC_PEOPLE: DescTheme[] = [
  { title: 'Mama', plan: ['Cum arată (păr, ochi, statură)?', 'Cum este ea?', 'Ce îi place să facă?', 'Ce faceți împreună?', 'De ce o iubești?'], bank: ['blândă', 'harnică', 'veselă', 'ochi căprui', 'zâmbet', 'grijulie'] },
  { title: 'Tata', plan: ['Cum arată?', 'Cum este el?', 'Ce meserie are?', 'Ce faceți împreună?', 'Ce prețuiești la el?'], bank: ['înalt', 'puternic', 'glumeț', 'răbdător', 'muncitor', 'bun'] },
  { title: 'Bunica', plan: ['Cum arată?', 'Cum este ea?', 'Ce îi place să facă?', 'Ce povești îți spune?', 'De ce îți este dragă?'], bank: ['blândă', 'părul alb', 'ochelari', 'harnică', 'povești', 'înțeleaptă'] },
  { title: 'Bunicul', plan: ['Cum arată?', 'Cum este el?', 'Ce îi place să facă?', 'Ce te învață?', 'De ce îți este drag?'], bank: ['mustață', 'priceput', 'glumeț', 'grădina', 'răbdător', 'înțelept'] },
  { title: 'Cel mai bun prieten', plan: ['Cum îl cheamă și cum arată?', 'Cum este el?', 'Ce vă place să faceți împreună?', 'Cum te-a ajutat?', 'De ce sunteți prieteni?'], bank: ['vesel', 'sincer', 'curajos', 'săritor', 'ne jucăm', 'împreună'] },
  { title: 'Doamna învățătoare', plan: ['Cum arată?', 'Cum este ea?', 'Ce vă învață?', 'Ce faceți la ore?', 'Ce îți place la ea?'], bank: ['blândă', 'răbdătoare', 'pricepută', 'zâmbitoare', 'ne ajută', 'povești'] },
  { title: 'Fratele sau sora', plan: ['Cum îl cheamă (sau o cheamă)?', 'Cum arată?', 'Cum este?', 'Ce faceți împreună?', 'Ce îți place la el (sau la ea)?'], bank: ['mai mic', 'mai mare', 'jucăuș', 'vesel', 'ne certăm rar', 'ne ajutăm'] },
  { title: 'Colegul de bancă', plan: ['Cum îl cheamă și cum arată?', 'Cum este el?', 'La ce materie se pricepe?', 'Cum vă ajutați?', 'Ce faceți în pauză?'], bank: ['atent', 'prietenos', 'harnic', 'glumeț', 'ne ajutăm', 'pauză'] },
  { title: 'Un vecin', plan: ['Cum îl cheamă și cum arată?', 'Cum este el?', 'Ce face în fiecare zi?', 'Cum te-a ajutat?', 'Ce crezi despre el?'], bank: ['amabil', 'săritor', 'politicos', 'grădină', 'câine', 'salută'] },
  { title: 'Un personaj îndrăgit', plan: ['Cum se numește și din ce poveste este?', 'Cum arată?', 'Cum este?', 'Ce faptă a făcut?', 'De ce îți place?'], bank: ['curajos', 'isteț', 'bun', 'năzdrăvan', 'a ajutat', 'poveste'] },
  { title: 'Medicul de familie', plan: ['Cum arată?', 'Ce poartă la cabinet?', 'Cum este?', 'Cum te ajută?', 'Ce crezi despre meseria lui?'], bank: ['halat alb', 'stetoscop', 'blând', 'atent', 'sănătate', 'grijuliu'] },
];

// ───────────────────────── c2gram — the word (no terminology) ─────────────────────────

/** Words that name beings (people and animals), things, and phenomena of nature. */
export const NAMING: { fiinte: string[]; lucruri: string[]; fenomene: string[] } = {
  fiinte: ['copil', 'bunică', 'elev', 'pisică', 'vulpe', 'cal', 'albină', 'vrabie', 'medic', 'fluture', 'urs', 'fetiță', 'pescar', 'veveriță', 'miel'],
  lucruri: ['caiet', 'masă', 'minge', 'creion', 'ghiozdan', 'cană', 'scaun', 'umbrelă', 'carte', 'fereastră', 'bicicletă', 'lingură', 'ceas', 'pahar', 'perie'],
  fenomene: ['ploaie', 'ninsoare', 'vânt', 'fulger', 'ceață', 'grindină', 'tunet', 'curcubeu', 'brumă', 'furtună', 'rouă', 'polei', 'viscol'],
};

/** A word and two words that tell what it is like (both fit it as written), and one that does not fit. */
export const TRAITS: { word: string; good: [string, string]; bad: string }[] = [
  { word: 'măr', good: ['roșu', 'zemos'], bad: 'ascuțit' },
  { word: 'zăpadă', good: ['albă', 'rece'], bad: 'fierbinte' },
  { word: 'pisică', good: ['pufoasă', 'jucăușă'], bad: 'pătrată' },
  { word: 'soare', good: ['strălucitor', 'cald'], bad: 'umed' },
  { word: 'iepure', good: ['fricos', 'sprinten'], bad: 'lent' },
  { word: 'floare', good: ['parfumată', 'gingașă'], bad: 'zgomotoasă' },
  { word: 'munte', good: ['înalt', 'stâncos'], bad: 'adânc' },
  { word: 'lămâie', good: ['galbenă', 'acră'], bad: 'dulce' },
  { word: 'ursuleț', good: ['moale', 'pufos'], bad: 'tăios' },
  { word: 'cer', good: ['senin', 'albastru'], bad: 'pufos' },
  { word: 'elev', good: ['harnic', 'atent'], bad: 'pătrat' },
  { word: 'drum', good: ['lung', 'pietruit'], bad: 'zemos' },
  { word: 'vulpe', good: ['roșcată', 'șireată'], bad: 'cuminte' },
  { word: 'ceai', good: ['cald', 'aromat'], bad: 'pufos' },
  { word: 'fluture', good: ['colorat', 'ușor'], bad: 'greoi' },
  { word: 'pâine', good: ['caldă', 'pufoasă'], bad: 'ascuțită' },
];

/** Comparisons said this way: the word, „ca”, what it is compared with. One word of a sheet never fits another one. */
export const COMPARISONS: [string, string][] = [
  ['alb', 'zăpada'], ['harnic', 'albina'], ['șiret', 'vulpea'], ['tare', 'piatra'], ['ușor', 'fulgul'], ['negru', 'tăciunele'],
  ['iute', 'vântul'], ['dulce', 'mierea'], ['rece', 'gheața'], ['blând', 'un miel'], ['curajos', 'un leu'], ['galben', 'lămâia'],
  ['înalt', 'bradul'], ['roșu', 'focul'], ['încet', 'melcul'],
];

/** Beings and the action they do, in a sentence: the sentence with a gap, the action. */
export const ACTIONS: [string, string][] = [
  ['Câinele {_} la poartă.', 'latră'], ['Pisica {_} lângă sobă.', 'toarce'], ['Albina {_} din floare în floare.', 'zboară'], ['Cocoșul {_} dimineața.', 'cântă'],
  ['Vaca {_} în grajd.', 'mugește'], ['Calul {_} pe pajiște.', 'aleargă'], ['Rața {_} pe lac.', 'înoată'], ['Elevul {_} în caiet.', 'scrie'],
  ['Bunica {_} un fular.', 'tricotează'], ['Broasca {_} în baltă.', 'orăcăie'], ['Ursul {_} toată iarna.', 'doarme'], ['Veverița {_} alune.', 'adună'],
  ['Mama {_} o poveste.', 'citește'], ['Grădinarul {_} florile.', 'udă'],
];

/** Words that tell an action, and words that do not (they name, or tell what something is like). */
export const ACTION_WORDS = ['citește', 'scrie', 'aleargă', 'cântă', 'doarme', 'sare', 'înoată', 'desenează', 'zboară', 'mănâncă', 'râde', 'spală', 'udă', 'construiește', 'ascultă', 'plantează'];
export const NOT_ACTIONS = ['carte', 'frumos', 'masă', 'verde', 'minge', 'mic', 'școală', 'rapid', 'floare', 'vesel', 'creion', 'înalt', 'grădină', 'dulce', 'nor', 'harnic'];
/** Words that tell what something is like (for the sorting of c2gram:4). */
export const TRAIT_WORDS = ['frumos', 'verde', 'mic', 'rapid', 'vesel', 'înalt', 'dulce', 'harnic', 'rotund', 'curajos', 'blând', 'cald'];

/** Sentences of four or five words, a word of each kind: [sentence, the naming word, the trait word, the action word]. */
export const SORT_SENTENCES: [string, string, string, string][] = [
  ['Fetița harnică udă florile.', 'Fetița', 'harnică', 'udă'],
  ['Câinele vesel aleargă prin curte.', 'Câinele', 'vesel', 'aleargă'],
  ['Pisica albă doarme pe pernă.', 'Pisica', 'albă', 'doarme'],
  ['Băiatul curajos sare peste pârâu.', 'Băiatul', 'curajos', 'sare'],
  ['Vrabia mică ciugulește semințe.', 'Vrabia', 'mică', 'ciugulește'],
  ['Bunicul înțelept spune o poveste.', 'Bunicul', 'înțelept', 'spune'],
  ['Trenul lung trece peste pod.', 'Trenul', 'lung', 'trece'],
  ['Elevul atent citește o carte.', 'Elevul', 'atent', 'citește'],
  ['Ursul flămând caută miere.', 'Ursul', 'flămând', 'caută'],
  ['Fluturele colorat zboară spre floare.', 'Fluturele', 'colorat', 'zboară'],
];

/** One – many, written out by hand: [one, many]. */
export const PLURALS: [string, string][] = [
  ['o carte', 'două cărți'], ['un copil', 'doi copii'], ['un creion', 'două creioane'], ['o floare', 'două flori'], ['un măr', 'două mere'],
  ['o pisică', 'două pisici'], ['un câine', 'doi câini'], ['o minge', 'două mingi'], ['un caiet', 'două caiete'], ['o casă', 'două case'],
  ['un copac', 'doi copaci'], ['o stea', 'două stele'], ['un ou', 'două ouă'], ['o frunză', 'două frunze'], ['un nor', 'doi nori'],
  ['o bancă', 'două bănci'], ['un elev', 'doi elevi'], ['o fereastră', 'două ferestre'], ['un scaun', 'două scaune'], ['o masă', 'două mese'],
  ['un pom', 'doi pomi'], ['o lingură', 'două linguri'], ['un ac', 'două ace'], ['o rață', 'două rațe'], ['un cal', 'doi cai'],
  ['o vacă', 'două vaci'], ['un urs', 'doi urși'], ['o barcă', 'două bărci'], ['un deget', 'două degete'], ['o rochie', 'două rochii'],
  ['un pește', 'doi pești'], ['o ladă', 'două lăzi'], ['un ochi', 'doi ochi'], ['o pară', 'două pere'], ['un iepure', 'doi iepuri'],
  ['o mănușă', 'două mănuși'], ['un tren', 'două trenuri'], ['o roată', 'două roți'], ['un drum', 'două drumuri'], ['o școală', 'două școli'],
];

/** One – many in a sentence (the action changes too): [one, many]. */
export const PLURAL_SENTENCES: [string, string][] = [
  ['Pisica doarme.', 'Pisicile dorm.'], ['Copilul cântă.', 'Copiii cântă.'], ['Floarea s-a deschis.', 'Florile s-au deschis.'],
  ['Pasărea zboară.', 'Păsările zboară.'], ['Elevul scrie.', 'Elevii scriu.'], ['Câinele latră.', 'Câinii latră.'],
  ['Frunza cade.', 'Frunzele cad.'], ['Mărul este copt.', 'Merele sunt coapte.'], ['Fata citește.', 'Fetele citesc.'],
  ['Trenul pleacă.', 'Trenurile pleacă.'], ['Steaua strălucește.', 'Stelele strălucesc.'], ['Ursul doarme.', 'Urșii dorm.'],
];

/** The right form of the word: a sentence with a gap, the form that fits, the form that does not. */
export const AGREEMENT: [string, string, string][] = [
  ['Florile din grădină sunt {}.', 'frumoase', 'frumos'], ['Mărul de pe masă este {}.', 'roșu', 'roșii'], ['Pisicile sunt {}.', 'jucăușe', 'jucăușă'],
  ['Copiii sunt {}.', 'veseli', 'vesel'], ['Zăpada este {}.', 'albă', 'albi'], ['Merele sunt {}.', 'coapte', 'copt'],
  ['Băiatul este {}.', 'înalt', 'înaltă'], ['Fetița este {}.', 'harnică', 'harnic'], ['Caietele sunt {}.', 'noi', 'nou'],
  ['Frunzele sunt {}.', 'galbene', 'galben'], ['Cerul este {}.', 'senin', 'senină'], ['Stelele sunt {}.', 'strălucitoare', 'strălucitor'],
  ['Ursul este {}.', 'puternic', 'puternici'], ['Prăjitura este {}.', 'dulce', 'dulci'], ['Ghioceii sunt {}.', 'albi', 'alb'],
  ['Mașina este {}.', 'rapidă', 'rapid'], ['Iepurii sunt {}.', 'fricoși', 'fricos'], ['Vântul este {}.', 'rece', 'reci'],
];

/** Sentences with their end mark: telling (.), asking (?), exclaiming (!). Never one that could take another mark. */
export const SENTENCE_KINDS: { '.': string[]; '?': string[]; '!': string[] } = {
  '.': ['Ana citește o poveste', 'Afară plouă de dimineață', 'Bunicul lucrează în grădină', 'Trenul pleacă la ora opt', 'Vrabia stă pe gard', 'Am terminat temele la matematică', 'Toamna cad frunzele', 'Pisica bea lapte din castron', 'Mâine mergem la bibliotecă', 'Copiii fac un om de zăpadă'],
  '?': ['Unde este ghiozdanul meu', 'Cine a desenat acest curcubeu', 'Când începe vacanța', 'Câte mere ai cules', 'De ce plânge puiul', 'Ce faci după școală', 'Cum se numește cățelul tău', 'Cine bate la ușă', 'Unde ai pus cheile', 'Ce carte citești acum'],
  '!': ['Ce frumos ninge', 'Ura, a venit vacanța', 'Vai, mi-am uitat caietul', 'Bravo, ai câștigat', 'Ce mare a crescut bradul', 'Ce dulci sunt cireșele', 'Vai, ce frig e afară', 'Ura, am reușit', 'Ce bucurie mi-ai făcut', 'Ce cățel jucăuș'],
};

/** Statements to turn into questions: the statement, the question word, an example question. */
export const TO_QUESTIONS: [string, string, string][] = [
  ['Mihai merge la școală.', 'Unde?', 'Unde merge Mihai?'], ['Bunica face plăcinte.', 'Ce?', 'Ce face bunica?'],
  ['Ana citește dimineața.', 'Când?', 'Când citește Ana?'], ['Câinele latră la poștaș.', 'La cine?', 'La cine latră câinele?'],
  ['Tata repară bicicleta.', 'Cine?', 'Cine repară bicicleta?'], ['Vrabia stă pe gard.', 'Unde?', 'Unde stă vrabia?'],
  ['Copiii s-au bucurat de zăpadă.', 'De ce?', 'De ce s-au bucurat copiii?'], ['Sara a cules zece mere.', 'Câte?', 'Câte mere a cules Sara?'],
  ['Trenul pleacă la ora opt.', 'Când?', 'Când pleacă trenul?'], ['Luca desenează un castel.', 'Ce?', 'Ce desenează Luca?'],
];

// ───────────────────────── c2dic — alphabetical order, the dictionary ─────────────────────────

/** The Romanian alphabet, in order. */
export const RO_ALPHABET = ['a', 'ă', 'â', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'î', 'j', 'k', 'l', 'm', 'n', 'o', 'p', 'q', 'r', 's', 'ș', 't', 'ț', 'u', 'v', 'w', 'x', 'y', 'z'];

/** Compares two words letter by letter in the order of the Romanian alphabet (not by the computer's order). */
export function roCompare(a: string, b: string): number {
  const x = [...a.toLocaleLowerCase('ro')], y = [...b.toLocaleLowerCase('ro')];
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    const d = RO_ALPHABET.indexOf(x[i]) - RO_ALPHABET.indexOf(y[i]);
    if (d) return d;
  }
  return x.length - y.length;
}

/** Words of clasa a II-a grouped by their first letter (for the order by the second letter): different second letters. */
export const SAME_FIRST: string[][] = [
  ['albină', 'arici', 'avion', 'ac', 'amic'],
  ['banană', 'bec', 'bicicletă', 'bomboană', 'buză', 'brad'],
  ['cal', 'cerc', 'cireașă', 'copac', 'cuib', 'creion'],
  ['dans', 'deal', 'dinte', 'dop', 'dulap', 'drum'],
  ['fată', 'fereastră', 'fir', 'foc', 'frunză', 'fluture'],
  ['gard', 'ger', 'ghiozdan', 'gol', 'gutuie', 'grădină'],
  ['lac', 'lebădă', 'lift', 'lopată', 'lună', 'lămâie'],
  ['mamă', 'mere', 'minge', 'morcov', 'munte', 'mătură'],
  ['nas', 'nea', 'nisip', 'nor', 'nucă'],
  ['pară', 'pește', 'pisică', 'pom', 'pui', 'plantă'],
  ['rac', 'rece', 'rinocer', 'roată', 'rufe', 'rândunică'],
  ['sare', 'seară', 'sită', 'soare', 'sus', 'stea'],
  ['tată', 'tren', 'tigru', 'tobă', 'tunel', 'tăiței'],
  ['vară', 'vecin', 'vis', 'vulpe', 'vrabie', 'vânt'],
];

/** Words with different first letters (for the order by the first letter). */
export const ORDER_WORDS = ['albină', 'balon', 'caiet', 'deal', 'elefant', 'floare', 'găină', 'haină', 'iepure', 'înghețată', 'joc', 'lapte', 'masă', 'nor', 'oaie', 'pâine', 'rață', 'soare', 'școală', 'tren', 'țară', 'urs', 'vulpe', 'zăpadă'];

/** The entries of the little dictionary, in alphabetical order: the word and what it means, in words of clasa a II-a. */
export const DICTIONARY: [string, string][] = [
  ['adăpost', 'loc unde te ascunzi de ploaie, de frig sau de pericol'],
  ['alee', 'drum îngust, cu copaci sau flori pe margine, într-un parc sau într-o grădină'],
  ['bârlog', 'locul în care doarme ursul iarna'],
  ['brumă', 'strat subțire și alb de gheață care se așază toamna pe iarbă, dimineața'],
  ['cărare', 'drum foarte îngust, făcut de pașii oamenilor sau ai animalelor'],
  ['cuib', 'căsuța pe care o face pasărea pentru ouă și pui'],
  ['fagure', 'bucată de ceară cu multe căsuțe în care albinele pun mierea'],
  ['fântână', 'groapă adâncă din care se scoate apă'],
  ['ghindă', 'fructul stejarului'],
  ['grajd', 'clădire în care stau vacile sau caii'],
  ['iarmaroc', 'târg mare, cu multe lucruri de vânzare și cu distracții'],
  ['izvor', 'locul de unde apa iese din pământ'],
  ['livadă', 'loc cu mulți pomi fructiferi'],
  ['lizieră', 'marginea pădurii'],
  ['mușuroi', 'grămăjoara de pământ în care trăiesc furnicile'],
  ['ogradă', 'curtea casei, la țară'],
  ['pajiște', 'loc cu iarbă și flori, unde pasc animalele'],
  ['pârâu', 'apă curgătoare mică'],
  ['poiană', 'loc fără copaci în mijlocul pădurii'],
  ['scorbură', 'gaură mare în trunchiul unui copac'],
  ['stup', 'căsuța albinelor'],
  ['șopron', 'acoperiș sprijinit pe stâlpi, sub care se țin unelte sau lemne'],
  ['țurțure', 'bucată lungă de gheață care atârnă de streașină iarna'],
  ['uliță', 'stradă îngustă, la țară'],
  ['vizuină', 'gaura din pământ în care trăiește un animal, de exemplu vulpea'],
  ['zăvoi', 'pădure mică de pe malul unei ape'],
];

// ───────────────────────── c2carte — the table of contents ─────────────────────────

/** Books: a title and story titles (a sheet takes six of them, in a drawn order, with page numbers). */
export const BOOKS: { title: string; stories: string[] }[] = [
  { title: 'Povești din pădure', stories: ['Ariciul curajos', 'Vulpea și corbul cel vesel', 'Iepurașul care nu dormea', 'Ursul și albinele', 'Veverița grăbită', 'Bufnița înțeleaptă', 'Lupul cel bun', 'Căprioara rătăcită'] },
  { title: 'Întâmplări din școală', stories: ['Prima zi de școală', 'Penarul fermecat', 'Excursia clasei', 'Serbarea de iarnă', 'Colegul nou', 'Concursul de desene', 'Peștișorul clasei', 'Ultima zi de școală'] },
  { title: 'Anotimpurile copilăriei', stories: ['Ghiocelul grăbit', 'Ploaia de vară', 'Frunza călătoare', 'Primul fulg', 'Rândunica întoarsă', 'Cireșul din curte', 'Omul de zăpadă vesel', 'Toamna darnică'] },
  { title: 'Prietenii mei, animalele', stories: ['Cățelul Tobi', 'Pisica Pufi', 'Calul bunicului', 'Rățuștele din lac', 'Papagalul vorbăreț', 'Iepurașul din grădină', 'Vrabia de la fereastră', 'Broscuța cântăreață'] },
  { title: 'Călătorii minunate', stories: ['Spre munte', 'La mare', 'Cu trenul prin țară', 'Balonul zburător', 'Pe râu, cu barca', 'Orașul de pe hartă', 'Drumul spre bunici', 'Acasă, din nou'] },
  { title: 'Povești de seară', stories: ['Luna somnoroasă', 'Steaua căzătoare', 'Ursulețul de pluș', 'Visul lui Matei', 'Lanterna fermecată', 'Noaptea în pădure', 'Greierele cântăreț', 'Somn ușor, Ilinca'] },
];

// ───────────────────────── c2punct — spelling and punctuation ─────────────────────────

/** Sentences that need capitals (names of people, places, pets; the first word): written right. */
export const CAPITALS: string[] = [
  'Maria locuiește în Brașov.', 'Câinele nostru se numește Grivei.', 'Bunicii mei stau lângă Suceava.', 'Râul Olt curge prin județul Sibiu.',
  'Vlad și Sofia merg la Constanța.', 'Pisica Pufi doarme pe pernă.', 'Bucegii sunt munți foarte înalți.', 'Ana i-a scris lui Petru o scrisoare.',
  'Fluviul Dunărea se varsă în Marea Neagră.', 'Doamna Popescu este vecina noastră.', 'Eu și Radu am fost la Iași.', 'Calul bunicului se numește Fulger.',
  'Clara și-a dorit un hamster pe nume Bob.', 'Râul Mureș curge pe lângă Arad.', 'Mâine vine verișoara mea, Ilinca.', 'Orașul Galați este pe malul Dunării.',
];

/** „se …” turned into „s-a …” (one) or „s-au …” (many): [who (one), who (many), now (one), now (many), done, the rest]. */
export const SE_VERBS: [string, string, string, string, string, string][] = [
  ['Fetița', 'Fetițele', 'se joacă', 'se joacă', 'jucat', 'în curte'],
  ['Băiatul', 'Băieții', 'se spală', 'se spală', 'spălat', 'pe mâini'],
  ['Copilul', 'Copiii', 'se îmbracă', 'se îmbracă', 'îmbrăcat', 'gros'],
  ['Pisica', 'Pisicile', 'se ascunde', 'se ascund', 'ascuns', 'sub pat'],
  ['Elevul', 'Elevii', 'se bucură', 'se bucură', 'bucurat', 'de vacanță'],
  ['Trenul', 'Trenurile', 'se oprește', 'se opresc', 'oprit', 'în gară'],
  ['Vrabia', 'Vrăbiile', 'se așază', 'se așază', 'așezat', 'pe gard'],
  ['Bunicul', 'Bunicii', 'se plimbă', 'se plimbă', 'plimbat', 'prin parc'],
  ['Fratele meu', 'Frații mei', 'se trezește', 'se trezesc', 'trezit', 'devreme'],
  ['Mingea', 'Mingile', 'se rostogolește', 'se rostogolesc', 'rostogolit', 'pe pantă'],
  ['Colega mea', 'Colegele mele', 'se uită', 'se uită', 'uitat', 'pe fereastră'],
  ['Ursul', 'Urșii', 'se întoarce', 'se întorc', 'întors', 'în bârlog'],
  ['Pescarul', 'Pescarii', 'se urcă', 'se urcă', 'urcat', 'în barcă'],
  ['Sora mea', 'Surorile mele', 'se pieptănă', 'se pieptănă', 'pieptănat', 'în fața oglinzii'],
  ['Câinele', 'Câinii', 'se odihnește', 'se odihnesc', 'odihnit', 'la umbră'],
  ['Vecinul', 'Vecinii', 'se mută', 'se mută', 'mutat', 'în alt oraș'],
];
