/**
 * „Citire și scriere”, „Altă variantă”: what was written after the sets of reading.ts, for the other variants of the
 * sheets (reading-variants.ts draws them, together with the words, phrases and sentences of the sets of the same
 * class). Written by hand for these sheets, under the same rules as reading.ts (the class of each list, one right
 * answer, Romanian with ș ț and ă â î); the texts are original, none is taken from a textbook.
 */

import type { FillSentence, ReadingText } from './reading';

// ───────────────────────── „Citește și desenează” ─────────────────────────

/**
 * More phrases to draw, per class; a variant puts in place of each phrase of the set one of the same length (two words,
 * three words, four or more: reading-variants.ts). No colour words. Clasa pregătitoare: words of one or two
 * syllables, no diphthong, hiatus or letter group, „un” / „o”, a size, two things.
 */
export const MORE_DRAW: Record<'CP' | 'I', string[]> = {
  CP: [
    'un cort', 'o rață', 'un urs', 'un os', 'un tren', 'un nas', 'o vacă', 'un pat', 'un fulg', 'un munte', 'un morcov',
    'un pantof', 'o scară', 'un cactus', 'o frunză', 'un vapor', 'un porc', 'o mână', 'o capră', 'un cal', 'un lup', 'o lampă',
    'un melc mic', 'o rață mică', 'un urs mare', 'un tren lung', 'un cort mic', 'o vacă mare', 'un morcov lung', 'un pat mic',
    'un bec mare', 'un coș mic', 'o tobă mare', 'un zar mare', 'o scară lungă', 'o frunză mare', 'un pantof mic', 'un cactus mic',
    'o cană mare', 'un copac mic',
    'un pom cu mere', 'o rață pe lac', 'un melc pe o frunză', 'o casă cu un pom', 'un urs și un brad', 'un pește în apă',
    'un pat cu o pernă', 'o masă cu un măr', 'un nor peste munte', 'un coș cu pere', 'un zar pe o masă', 'un melc și o rață',
    'o vacă lângă un pom', 'un bec și o lampă', 'un cal lângă un brad', 'o cană și un tort', 'un balon și un nor',
  ],
  I: [
    'două stele', 'patru mere', 'cinci cireșe', 'trei ciuperci', 'patru baloane', 'cinci pere', 'două case', 'trei brazi',
    'doi melci', 'patru frunze', 'o girafă', 'un dovleac', 'o chitară', 'un iepure', 'o umbrelă', 'un ghiozdan', 'o rachetă',
    'un curcubeu', 'o bufniță', 'șase cireșe',
    'o pisică mică', 'un brad înalt', 'o floare mare', 'un pește mare', 'o stea mică', 'trei mere mari', 'două mingi mici',
    'un nor mare', 'o casă înaltă', 'un ceas mare', 'o ciupercă mare', 'un zmeu mic',
    'un iepure lângă un brad', 'o floare cu cinci petale', 'doi melci pe o frunză', 'o pisică pe un scaun',
    'trei nori și un soare', 'un ghiozdan și o carte', 'o mașină cu patru roți', 'un copac cu trei frunze',
    'doi pești și o broască', 'o barcă cu un steag', 'un zmeu pe cer', 'un câine cu o minge', 'două ciuperci și un melc',
    'o casă cu un horn', 'trei pere într-un coș', 'un pom cu cinci mere', 'un ou într-un cuib', 'o lumânare pe un tort',
    'un arici sub un copac', 'două baloane și un cadou', 'o bufniță pe o creangă', 'un fluture lângă o floare',
  ],
};

// ───────────────────────── „Completează propoziția” ─────────────────────────

const fill = (rows: [string, string, string, string][]): FillSentence[] => rows.map(([text, answer, a, b]) => ({ text, answer, others: [a, b] }));

/** More sentences to complete: one word fits, the other two are plainly wrong in meaning. */
export const MORE_FILL: Record<'I' | 'II', FillSentence[]> = {
  I: fill([
    ['Pisoiul se joacă cu un ___.', 'ghem', 'nor', 'munte'],
    ['Peștișorul trăiește în ___.', 'acvariu', 'cuptor', 'dulap'],
    ['Iarna, copiii se dau cu ___.', 'sania', 'barca', 'umbrela'],
    ['Bunica pune florile în ___.', 'vază', 'pantof', 'ghiozdan'],
    ['Câinele dă din ___.', 'coadă', 'aripi', 'roți'],
    ['Girafa are gâtul ___.', 'lung', 'pătrat', 'scurt'],
    ['Cu foarfeca tai ___.', 'hârtie', 'apă', 'nori'],
    ['Morcovul crește în ___.', 'pământ', 'nori', 'apă'],
    ['Copiii se joacă în ___.', 'parc', 'cuptor', 'sertar'],
    ['Noaptea, pe cer sunt multe ___.', 'stele', 'mașini', 'flori'],
  ]),
  II: fill([
    ['Biblioteca școlii are rafturi pline cu ___.', 'cărți', 'farfurii', 'pantofi'],
    ['Când se face întuneric, aprindem ___.', 'lumina', 'apa', 'zăpada'],
    ['Brutarul coace pâinea în ___.', 'cuptor', 'frigider', 'dulap'],
    ['Pescarul a prins un pește cu ___.', 'undița', 'umbrela', 'perna'],
    ['Iarna, lacul din parc este acoperit de ___.', 'gheață', 'nisip', 'flori'],
    ['Croitorul coase nasturii cu ___ și cu ața.', 'acul', 'lingura', 'ciocanul'],
    ['Medicul veterinar are grijă de ___.', 'animale', 'mașini', 'clădiri'],
    ['Fotbaliștii aleargă pe teren după ___.', 'minge', 'pernă', 'umbrelă'],
    ['Când am febră, mama îmi pune ___.', 'termometrul', 'pălăria', 'penarul'],
    ['Ca să ajungă la ultimul raft, tata urcă pe o ___.', 'scară', 'pernă', 'farfurie'],
  ]),
};

// ───────────────────────── „Ordonează cuvintele” ─────────────────────────

/** More sentences to put in order: the only capital first, the only full stop last, no other order of the middle words. */
export const MORE_ORDER: Record<'I' | 'II', string[]> = {
  I: [
    'Iepurele sare peste gard.', 'Bunica tricotează un fular.', 'Mihai joacă fotbal.', 'Cățelul doarme în cușcă.', 'Ana citește o poveste.',
    'Melcul urcă încet.', 'Tata spală vasele.', 'Copiii aleargă prin parc.', 'Ploaia cade pe acoperiș.', 'Ursul caută miere.',
  ],
  II: [
    'Fetița a hrănit porumbeii din parc.', 'Elevii au vizitat grădina botanică.', 'Fratele meu construiește un robot.', 'Pisica se joacă cu un ghem.',
    'Vecina noastră udă florile din balcon.', 'Mama a pregătit o supă de legume.', 'Copiii au decorat clasa pentru serbare.',
    'Ursul a găsit un stup cu miere.', 'Ionuț și-a pierdut mănușa în zăpadă.', 'Bunicul a reparat roata de la căruță.',
  ],
};

// ───────────────────────── „Copiază” ─────────────────────────

/** More sets of sentences to copy, each a whole (a short story): clasa I five, at most 30 words; clasa a II-a four, at most 50. */
export const MORE_COPY: Record<'I' | 'II', string[][]> = {
  I: [
    ['A venit iarna.', 'Afară ninge mult.', 'Dan face un om de zăpadă.', 'Ana îi pune un fular.', 'Omul de zăpadă zâmbește.'],
    ['Azi mergem la grădina zoologică.', 'Vedem un leu mare.', 'Girafa mănâncă frunze.', 'Maimuța sare din pom.', 'Ne place mult aici.'],
    ['Cerul s-a înnorat.', 'Picăturile bat în geam.', 'Maria stă la fereastră.', 'Ea desenează un curcubeu.', 'Ploaia se oprește.'],
    ['Bunica are o grădină.', 'Acolo cresc roșii și ardei.', 'Eu ud straturile.', 'Bunicul culege ceapă.', 'Seara mâncăm salată.'],
    ['Azi împlinesc șapte ani.', 'Mama face un tort.', 'Vin colegii mei.', 'Primesc o carte nouă.', 'Suflu în lumânări.'],
    ['Ora de sport e veselă.', 'Noi alergăm în curte.', 'Mara sare cu coarda.', 'Băieții joacă fotbal.', 'Toți suntem obosiți.'],
  ],
  II: [
    ['Vara trecută am fost la mare.', 'Dimineața construiam castele de nisip.', 'După-amiaza căutam scoici pe plajă.', 'Seara priveam apusul de pe dig.'],
    ['Duminică am mers cu bicicleta în parc.', 'Tata m-a învățat să pedalez.', 'La început am căzut de două ori.', 'Până seara, am pedalat singur.'],
    ['În clasa noastră avem un acvariu.', 'În el înoată trei peștișori aurii.', 'Fiecare elev are grijă de ei.', 'Săptămâna aceasta le dau eu mâncare.'],
    ['Primăvara, parcul se trezește.', 'Copacii înmuguresc și iarba crește.', 'Pe bănci, bunicii citesc la soare.', 'Copiii aleargă după porumbei.'],
    ['Ieri am vizitat muzeul de științe.', 'Am văzut scheletul unui dinozaur.', 'Ghidul ne-a arătat fluturi rari.', 'Acasă am desenat ce mi-a plăcut.'],
    ['Bunicul are un stup în livadă.', 'Albinele zboară din floare în floare.', 'Din nectarul florilor fac miere.', 'Toamna primim un borcan cu miere.'],
  ],
};

// ───────────────────────── „Citește și răspunde” ─────────────────────────

/**
 * More texts with their questions, for the other variants of „Citește și răspunde”: clasa I three to five short
 * sentences, clasa a II-a five to eight. Three questions to circle (the right option in the three places) and one
 * Da / Nu; every right option is word for word in the text, the others are not.
 */
export const MORE_TEXTS: Record<'I' | 'II', ReadingText[]> = {
  I: [
    {
      title: 'Zmeul lui Dan',
      picture: '🪁',
      sentences: ['Este o zi cu vânt.', 'Dan și tata merg pe deal cu un zmeu nou.', 'Zmeul are o coadă lungă, cu funde.', 'Tata ține sfoara, iar Dan aleargă.', 'Zmeul urcă sus, până la nori.'],
      questions: [
        { q: 'Cum este ziua?', options: ['cu ploaie', 'cu vânt', 'cu soare'], answer: 1 },
        { q: 'Unde merg Dan și tata?', options: ['pe deal', 'în parc', 'la mare'], answer: 0 },
        { q: 'Cine ține sfoara?', options: ['bunicul', 'mama', 'tata'], answer: 2 },
        { q: 'Zmeul are o coadă scurtă.', answer: 1 },
      ],
    },
    {
      title: 'Veverița',
      picture: '🌰',
      sentences: ['În parc trăiește o veveriță.', 'Ea are coada stufoasă.', 'Toamna, veverița strânge alune.', 'Le ascunde într-o scorbură.', 'Iarna, are ce mânca.'],
      questions: [
        { q: 'Unde trăiește veverița?', options: ['în pădure', 'în parc', 'în grădină'], answer: 1 },
        { q: 'Ce strânge veverița toamna?', options: ['nuci', 'ghinde', 'alune'], answer: 2 },
        { q: 'Unde ascunde veverița alunele?', options: ['într-o scorbură', 'sub o piatră', 'într-un cuib'], answer: 0 },
        { q: 'Veverița are coada stufoasă.', answer: 0 },
      ],
    },
    {
      title: 'Albina harnică',
      picture: '🐝',
      sentences: ['Albina zboară din floare în floare.', 'Ea adună nectar.', 'Apoi îl duce la stup.', 'Din nectar, albinele fac miere.'],
      questions: [
        { q: 'Ce adună albina?', options: ['polen', 'nectar', 'apă'], answer: 1 },
        { q: 'Unde duce albina nectarul?', options: ['la stup', 'la cuib', 'acasă'], answer: 0 },
        { q: 'Ce fac albinele din nectar?', options: ['ceară', 'zahăr', 'miere'], answer: 2 },
        { q: 'Albina doarme toată ziua.', answer: 1 },
      ],
    },
    {
      title: 'Omul de zăpadă',
      picture: '⛄',
      sentences: ['Peste noapte a nins.', 'Matei și Ioana fac un om de zăpadă în curte.', 'Ei îi pun un morcov în loc de nas.', 'Pe cap îi pun o căciulă veche.', 'Bunica le face o poză.'],
      questions: [
        { q: 'Unde fac copiii omul de zăpadă?', options: ['în parc', 'în curte', 'pe deal'], answer: 1 },
        { q: 'Ce îi pun copiii în loc de nas?', options: ['un morcov', 'un nasture', 'o piatră'], answer: 0 },
        { q: 'Ce îi pun pe cap?', options: ['o pălărie', 'o oală', 'o căciulă'], answer: 2 },
        { q: 'Bunica le face o poză.', answer: 0 },
      ],
    },
    {
      title: 'Bicicleta nouă',
      picture: '🚲',
      sentences: ['Ioana a primit o bicicletă nouă.', 'Bicicleta are un coș în față.', 'Ioana pune în coș o sticlă cu apă.', 'Ea merge cu bicicleta pe aleea din parc.', 'Mama merge pe jos lângă ea.'],
      questions: [
        { q: 'Ce a primit Ioana?', options: ['o trotinetă', 'o bicicletă', 'o minge'], answer: 1 },
        { q: 'Ce are bicicleta în față?', options: ['un coș', 'o lanternă', 'un clopoțel'], answer: 0 },
        { q: 'Ce pune Ioana în coș?', options: ['o carte', 'un măr', 'o sticlă cu apă'], answer: 2 },
        { q: 'Mama merge tot cu bicicleta.', answer: 1 },
      ],
    },
    {
      title: 'Bufnița',
      picture: '🦉',
      sentences: ['Bufnița doarme ziua într-un copac.', 'Noaptea, ea se trezește.', 'Bufnița vede foarte bine pe întuneric.', 'Ea vânează șoareci.'],
      questions: [
        { q: 'Când doarme bufnița?', options: ['dimineața', 'ziua', 'seara'], answer: 1 },
        { q: 'Unde doarme bufnița?', options: ['într-un copac', 'într-o peșteră', 'pe acoperiș'], answer: 0 },
        { q: 'Ce vânează bufnița?', options: ['pești', 'fluturi', 'șoareci'], answer: 2 },
        { q: 'Bufnița vede bine pe întuneric.', answer: 0 },
      ],
    },
    {
      title: 'Prima zi de școală',
      picture: '🎒',
      sentences: ['Azi este prima zi de școală.', 'Luca are un ghiozdan nou, cu un dinozaur pe el.', 'Luca îi dă doamnei învățătoare o floare.', 'În clasă, el stă în bancă lângă Maria.'],
      questions: [
        { q: 'Ce are Luca pe ghiozdan?', options: ['o mașină', 'un dinozaur', 'o rachetă'], answer: 1 },
        { q: 'Ce îi dă Luca doamnei învățătoare?', options: ['o floare', 'o carte', 'un desen'], answer: 0 },
        { q: 'Lângă cine stă Luca?', options: ['lângă Ana', 'lângă Dan', 'lângă Maria'], answer: 2 },
        { q: 'Ghiozdanul lui Luca este vechi.', answer: 1 },
      ],
    },
    {
      title: 'La mare',
      picture: '☀️',
      sentences: ['Vara, Sara merge la mare cu părinții.', 'Ea face un castel din nisip ud.', 'Tata o duce în brațe până la valuri.', 'Pe plajă, Sara găsește o scoică.'],
      questions: [
        { q: 'Cu cine merge Sara la mare?', options: ['cu bunicii', 'cu părinții', 'cu sora ei'], answer: 1 },
        { q: 'Din ce face Sara castelul?', options: ['din nisip ud', 'din pietre', 'din lemn'], answer: 0 },
        { q: 'Ce găsește Sara pe plajă?', options: ['o minge', 'o stea de mare', 'o scoică'], answer: 2 },
        { q: 'Mama o duce pe Sara până la valuri.', answer: 1 },
      ],
    },
    {
      title: 'Cățelul Rex',
      picture: '🐕',
      sentences: ['Rex este cățelul lui Victor.', 'Are blana maro și urechi lungi.', 'În fiecare dimineață, Rex aduce ziarul.', 'Seara, Victor îl plimbă prin cartier.', 'Rex latră vesel când vede o pisică.'],
      questions: [
        { q: 'Ce culoare are blana lui Rex?', options: ['neagră', 'albă', 'maro'], answer: 2 },
        { q: 'Ce aduce Rex dimineața?', options: ['ziarul', 'mingea', 'papucii'], answer: 0 },
        { q: 'Când îl plimbă Victor pe Rex?', options: ['la prânz', 'seara', 'noaptea'], answer: 1 },
        { q: 'Rex are urechi scurte.', answer: 1 },
      ],
    },
    {
      title: 'Fluturele',
      sentences: ['Pe o frunză stătea o omidă mică.', 'Ea mânca frunze toată ziua.', 'Într-o zi, omida s-a prins de o crenguță și s-a făcut crisalidă.', 'După câteva zile, din crisalidă a ieșit un fluture.', 'Fluturele avea aripi colorate.'],
      questions: [
        { q: 'Ce mânca omida?', options: ['flori', 'frunze', 'iarbă'], answer: 1 },
        { q: 'De ce s-a prins omida?', options: ['de o crenguță', 'de o piatră', 'de o floare'], answer: 0 },
        { q: 'Ce a ieșit din crisalidă?', options: ['o albină', 'o buburuză', 'un fluture'], answer: 2 },
        { q: 'Omida era foarte mare.', answer: 1 },
      ],
    },
    {
      title: 'Darul pentru mama',
      picture: '🎁',
      sentences: ['Mâine este ziua mamei.', 'Ana și tata fac o felicitare.', 'Ana desenează pe ea trei lalele.', 'Tata scrie cu litere mari: „La mulți ani!”', 'Dimineața, mama găsește felicitarea pe masă.'],
      questions: [
        { q: 'Ce fac Ana și tata?', options: ['un tort', 'o felicitare', 'un colier'], answer: 1 },
        { q: 'Ce desenează Ana?', options: ['trei lalele', 'doi fluturi', 'o inimă'], answer: 0 },
        { q: 'Unde găsește mama felicitarea?', options: ['pe pat', 'în cutia poștală', 'pe masă'], answer: 2 },
        { q: 'Mama a făcut felicitarea.', answer: 1 },
      ],
    },
    {
      title: 'Fasolea din ghiveci',
      picture: '🌱',
      sentences: ['Irina pune o sămânță de fasole într-un ghiveci.', 'Ea udă pământul în fiecare zi.', 'După o săptămână, apare o plantă mică.', 'Planta crește spre fereastră, spre lumină.'],
      questions: [
        { q: 'Ce sămânță pune Irina în ghiveci?', options: ['de dovleac', 'de fasole', 'de floarea-soarelui'], answer: 1 },
        { q: 'Ce face Irina în fiecare zi?', options: ['udă pământul', 'cântă', 'citește'], answer: 0 },
        { q: 'Spre ce crește planta?', options: ['spre ușă', 'spre pământ', 'spre lumină'], answer: 2 },
        { q: 'Planta apare după o săptămână.', answer: 0 },
      ],
    },
  ],
  II: [
    {
      title: 'Concursul de desen',
      sentences: [
        'Școala noastră a organizat un concurs de desen despre primăvară.',
        'Fiecare elev a primit o foaie mare și acuarele.',
        'Mara a pictat o livadă cu pomi înfloriți și un stup de albine.',
        'Colegul ei, Andrei, a desenat un cuib cu trei pui de barză.',
        'Desenele au fost expuse pe holul școlii o săptămână întreagă.',
        'La final, Mara a primit o diplomă pentru cel mai vesel desen.',
      ],
      questions: [
        { q: 'Despre ce a fost concursul de desen?', options: ['despre iarnă', 'despre primăvară', 'despre vară'], answer: 1 },
        { q: 'Ce a pictat Mara?', options: ['o livadă cu pomi înfloriți', 'un lac cu rațe', 'o grădină cu flori'], answer: 0 },
        { q: 'Ce a primit Mara la final?', options: ['o medalie', 'o carte', 'o diplomă'], answer: 2 },
        { q: 'Andrei a desenat un cuib de barză.', answer: 0 },
      ],
    },
    {
      title: 'Bradul de Crăciun',
      picture: '🎄',
      sentences: [
        'Cu o săptămână înainte de Crăciun, tata a adus acasă un brad.',
        'L-am pus în sufragerie, lângă fereastră.',
        'Eu și sora mea am agățat globuri roșii și aurii.',
        'Mama a pus beculețele, iar tata a urcat pe scaun să așeze steaua în vârf.',
        'Seara am stins lumina mare și am privit bradul luminat.',
        'Toată camera mirosea a cetină.',
      ],
      questions: [
        { q: 'Unde au pus bradul?', options: ['în sufragerie', 'în bucătărie', 'pe balcon'], answer: 0 },
        { q: 'Ce a așezat tata în vârful bradului?', options: ['un glob', 'steaua', 'o fundă'], answer: 1 },
        { q: 'A ce mirosea camera?', options: ['a portocale', 'a cozonac', 'a cetină'], answer: 2 },
        { q: 'Mama a urcat pe scaun.', answer: 1 },
      ],
    },
    {
      title: 'Vizita la fermă',
      picture: '🐄',
      sentences: [
        'Vineri, clasa noastră a vizitat o fermă de lângă oraș.',
        'Fermierul ne-a arătat grajdul cu vaci și cotețul găinilor.',
        'Am aflat că o vacă bea zilnic multă apă.',
        'Fiecare copil a hrănit iezii cu fân.',
        'Apoi am adunat ouă dintr-un coș cu paie.',
        'La plecare, fermierul ne-a dăruit câte o sticlă cu lapte proaspăt.',
      ],
      questions: [
        { q: 'În ce zi a vizitat clasa ferma?', options: ['marți', 'joi', 'vineri'], answer: 2 },
        { q: 'Cu ce au hrănit copiii iezii?', options: ['cu fân', 'cu morcovi', 'cu porumb'], answer: 0 },
        { q: 'Ce le-a dăruit fermierul copiilor?', options: ['brânză', 'lapte proaspăt', 'miere'], answer: 1 },
        { q: 'Copiii au adunat ouă.', answer: 0 },
      ],
    },
    {
      title: 'Ursul brun',
      picture: '🐻',
      sentences: [
        'Ursul brun trăiește în pădurile de munte.',
        'El este un animal mare și puternic, dar se cațără ușor în copaci.',
        'Ursul mănâncă fructe de pădure, rădăcini, miere și pește.',
        'Toamna mănâncă mult, ca să adune grăsime.',
        'Iarna doarme în bârlog, iar primăvara iese cu puii lui.',
        'Dacă întâlnim un urs, nu trebuie să fugim, ci să ne îndepărtăm încet.',
      ],
      questions: [
        { q: 'Unde trăiește ursul brun?', options: ['în pădurile de munte', 'lângă mare', 'în deșert'], answer: 0 },
        { q: 'De ce mănâncă ursul mult toamna?', options: ['ca să crească înalt', 'ca să adune grăsime', 'ca să alerge repede'], answer: 1 },
        { q: 'Unde doarme ursul iarna?', options: ['într-o peșteră de gheață', 'într-un copac', 'în bârlog'], answer: 2 },
        { q: 'Dacă întâlnim un urs, trebuie să fugim.', answer: 1 },
      ],
    },
    {
      title: 'Drumul pâinii',
      picture: '🍞',
      sentences: [
        'Pâinea ajunge pe masa noastră după un drum lung.',
        'Toamna, fermierul seamănă grâul pe câmp.',
        'Vara, spicele se coc și devin aurii.',
        'Combina strânge boabele, iar la moară acestea sunt măcinate.',
        'Din făină, apă, sare și drojdie, brutarul frământă aluatul.',
        'Apoi îl coace în cuptor până se rumenește.',
      ],
      questions: [
        { q: 'Când seamănă fermierul grâul?', options: ['primăvara', 'toamna', 'iarna'], answer: 1 },
        { q: 'Unde sunt măcinate boabele?', options: ['la brutărie', 'la fabrică', 'la moară'], answer: 2 },
        { q: 'Ce frământă brutarul?', options: ['aluatul', 'nisipul', 'lutul'], answer: 0 },
        { q: 'Vara, spicele devin aurii.', answer: 0 },
      ],
    },
    {
      title: 'Noua colegă',
      picture: '🏫',
      sentences: [
        'Luni, în clasa noastră a venit o fetiță nouă.',
        'Doamna învățătoare ne-a spus că o cheamă Elena și că vine din alt oraș.',
        'Elena stătea singură în pauză și părea tristă.',
        'Ioana s-a apropiat de ea și a invitat-o să joace șotron cu noi.',
        'Elena a zâmbit și a acceptat.',
        'Până la sfârșitul zilei, toată clasa aflase că ei îi place să cânte la pian.',
      ],
      questions: [
        { q: 'Când a venit Elena în clasă?', options: ['luni', 'marți', 'miercuri'], answer: 0 },
        { q: 'Cum părea Elena în pauză?', options: ['veselă', 'tristă', 'supărată'], answer: 1 },
        { q: 'La ce îi place Elenei să cânte?', options: ['la chitară', 'la vioară', 'la pian'], answer: 2 },
        { q: 'Ioana a invitat-o pe Elena la joacă.', answer: 0 },
      ],
    },
    {
      title: 'Furtuna',
      picture: '🌧️',
      sentences: [
        'După-amiază, cerul s-a întunecat dintr-odată.',
        'Un vânt puternic a început să scuture copacii.',
        'Au urmat fulgere și tunete, apoi o ploaie răpăitoare.',
        'Bunica a închis repede ferestrele, iar noi am adus rufele de pe sârmă.',
        'După o jumătate de oră, furtuna s-a oprit.',
        'Pe cer a apărut soarele, iar aerul mirosea a iarbă udă.',
      ],
      questions: [
        { q: 'Ce a închis bunica?', options: ['ușa', 'ferestrele', 'poarta'], answer: 1 },
        { q: 'Ce au adus copiii de pe sârmă?', options: ['rufele', 'păsările', 'florile'], answer: 0 },
        { q: 'Cât a ținut furtuna?', options: ['o oră', 'o zi', 'o jumătate de oră'], answer: 2 },
        { q: 'După furtună, a nins.', answer: 1 },
      ],
    },
    {
      title: 'Ziua Pământului',
      picture: '🌍',
      sentences: [
        'În luna aprilie se sărbătorește Ziua Pământului.',
        'Anul acesta, elevii școlii noastre au plantat zece puieți de tei în curte.',
        'Unii copii au săpat gropile, alții au cărat apă cu stropitorile.',
        'Apoi am făcut afișe despre reciclare și le-am lipit pe holuri.',
        'Am învățat că o sticlă de plastic aruncată în natură rezistă sute de ani.',
        'De atunci, la noi în clasă sunt trei coșuri pentru deșeuri.',
      ],
      questions: [
        { q: 'Ce au plantat elevii?', options: ['puieți de brad', 'puieți de tei', 'flori'], answer: 1 },
        { q: 'Cu ce au cărat copiii apă?', options: ['cu stropitorile', 'cu găleți', 'cu sticle'], answer: 0 },
        { q: 'Câte coșuri pentru deșeuri sunt în clasă?', options: ['două', 'patru', 'trei'], answer: 2 },
        { q: 'O sticlă de plastic rezistă în natură doar o lună.', answer: 1 },
      ],
    },
    {
      title: 'Telescopul',
      picture: '🌙',
      sentences: [
        'De ziua lui, Radu a primit un telescop.',
        'În prima seară senină, el și tata au urcat pe terasa blocului.',
        'Mai întâi au privit Luna și au văzut pe ea cratere mari.',
        'Apoi tata i-a arătat o stea foarte strălucitoare.',
        'Radu a aflat că, de fapt, era planeta Venus.',
        'De atunci, își notează într-un caiet tot ce vede pe cer.',
      ],
      questions: [
        { q: 'Ce a primit Radu de ziua lui?', options: ['un telescop', 'o lupă', 'un binoclu'], answer: 0 },
        { q: 'Ce au văzut pe Lună?', options: ['munți de gheață', 'cratere mari', 'lacuri'], answer: 1 },
        { q: 'Ce era, de fapt, steaua strălucitoare?', options: ['o cometă', 'un avion', 'planeta Venus'], answer: 2 },
        { q: 'Radu notează într-un caiet ce vede pe cer.', answer: 0 },
      ],
    },
    {
      title: 'Lecția de înot',
      sentences: [
        'Vara aceasta, Ilinca a învățat să înoate.',
        'În fiecare dimineață mergea la bazin cu fratele ei mai mare.',
        'La început îi era frică de apă și se ținea strâns de margine.',
        'Antrenorul i-a dat o placă de plutire și a învățat-o să bată din picioare.',
        'După două săptămâni, Ilinca a traversat bazinul fără ajutor.',
        'Fratele ei a aplaudat-o de pe margine.',
      ],
      questions: [
        { q: 'Cu cine mergea Ilinca la bazin?', options: ['cu mama', 'cu fratele ei', 'cu o prietenă'], answer: 1 },
        { q: 'Ce i-a dat antrenorul?', options: ['o placă de plutire', 'un colac', 'o minge'], answer: 0 },
        { q: 'După cât timp a traversat Ilinca bazinul?', options: ['după o zi', 'după o lună', 'după două săptămâni'], answer: 2 },
        { q: 'La început, Ilinca nu se temea de apă.', answer: 1 },
      ],
    },
    {
      title: 'Hrănitoarea pentru păsări',
      picture: '🐦',
      sentences: [
        'Iarna, păsările găsesc greu hrană.',
        'De aceea, Tudor și bunicul au construit o hrănitoare din lemn.',
        'Au prins-o de o creangă a nucului din curte.',
        'Tudor a pus în ea semințe de floarea-soarelui și bucățele de slănină.',
        'Chiar a doua zi au venit pițigoi și vrăbii.',
        'Tudor le privea de la fereastră și le număra în fiecare dimineață.',
      ],
      questions: [
        { q: 'Din ce au construit hrănitoarea?', options: ['din lemn', 'din carton', 'din plastic'], answer: 0 },
        { q: 'Unde au prins hrănitoarea?', options: ['de streașină', 'de gard', 'de o creangă a nucului'], answer: 2 },
        { q: 'Ce păsări au venit a doua zi?', options: ['porumbei și ciori', 'pițigoi și vrăbii', 'rândunele și berze'], answer: 1 },
        { q: 'Tudor a pus în hrănitoare semințe.', answer: 0 },
      ],
    },
    {
      title: 'La teatrul de păpuși',
      sentences: [
        'Sâmbătă, toată familia a mers la teatrul de păpuși.',
        'Piesa se numea „Iepurașul curajos”.',
        'Iepurașul trebuia să-și salveze prietenii de o vulpe vicleană.',
        'Păpușile erau mânuite de actori ascunși după o cortină neagră.',
        'Copiii din sală strigau ca să-l avertizeze pe iepuraș.',
        'La final, actorii au ieșit în fața cortinei, iar publicul a aplaudat îndelung.',
      ],
      questions: [
        { q: 'Unde a mers familia sâmbătă?', options: ['la cinema', 'la teatrul de păpuși', 'la circ'], answer: 1 },
        { q: 'De cine trebuia iepurașul să-și salveze prietenii?', options: ['de o vulpe vicleană', 'de un lup', 'de un urs'], answer: 0 },
        { q: 'Ce culoare avea cortina?', options: ['roșie', 'albastră', 'neagră'], answer: 2 },
        { q: 'Publicul a plecat fără să aplaude.', answer: 1 },
      ],
    },
  ],
};
