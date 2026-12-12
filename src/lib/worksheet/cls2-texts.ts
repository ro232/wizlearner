/**
 * The texts of „Fișa textului” for clasa a II-a (cls2-data.ts draws the sheets from them). Every text, poem and dialogue is
 * this app's own, written for these sheets: none is taken from a textbook or from another site. The textbooks gave only
 * the kinds of exercise (questions, true / false, the order of events, characters, rhymes, the dialogue dash).
 *
 * What every entry promises (cls2.test.ts checks what can be checked):
 * - narrative texts: 80–125 words, three fragments, two characters who speak (the dialogue dash „— ”), at least one
 *   question and one exclamation; every answer is in the text word for word or follows plainly from it; `find` and the
 *   three sentences of `kinds` are copied from the text exactly; the words of `syn` / `ant` are in the text;
 * - informative texts: 60–110 words, facts a child of 8 can check in a book, no story;
 * - poems: two stanzas of four lines, the rhyming words at the end of the lines they name;
 * - dialogues: marks in [brackets] are the ones a pupil puts back (c2punct:1); the text without brackets is the dialogue.
 */

export interface Narr {
  title: string;
  /** The paragraphs; a line of dialogue starts with „— ”. */
  paragraphs: string[];
  /** The first paragraph of each of the three fragments. */
  frags: [number, number, number];
  /** The main idea of each fragment. */
  ideas: [string, string, string];
  who: string;
  where: string;
  when: string;
  /** What happened, in one sentence. */
  what: string;
  why: { q: string; a: string };
  tf: [string, boolean][];
  /** Four events, in the order they happen. */
  events: [string, string, string, string];
  /** Another title that fits, then two that do not. */
  titles: [string, string, string];
  /** Two characters: a trait shown by what they do (`proof`), and a trait that does not fit them. */
  chars: { name: string; trait: string; not: string; proof: string }[];
  /** Two lines of the dialogue and who says them. */
  lines: { line: string; who: string }[];
  /** A question whose answer is one sentence of the text, copied exactly. */
  find: { q: string; a: string };
  /** Words of the text with a word of similar meaning, and with a word of opposite meaning. */
  syn: [string, string][];
  ant: [string, string][];
  /** A word of the text, what it means (first) and two meanings that are wrong. */
  meaning: { word: string; options: [string, string, string] };
  /** A sentence that tells, one that asks, one that exclaims: copied from the text. */
  kinds: [string, string, string];
  opinion: string;
}

export const NARRATIVES: Narr[] = [
  {
    title: 'Zmeul lui Radu',
    paragraphs: [
      'Era o zi de toamnă cu vânt. Radu și sora lui, Ioana, au urcat pe dealul din spatele satului. Băiatul ducea un zmeu roșu, pe care îl făcuse cu bunicul.',
      '— Ține bine sfoara! a strigat Ioana.',
      'Zmeul s-a ridicat repede spre nori. Deodată, o pală de vânt l-a prins în ramurile unui nuc înalt. Radu s-a întristat.',
      '— Cum îl mai coborâm acum? a întrebat el.',
      'Ioana a alergat acasă și s-a întors cu bunicul. Acesta a adus o prăjină lungă și a desprins zmeul cu grijă. Copiii au râs de bucurie și au mai înălțat zmeul până seara.',
    ],
    frags: [0, 2, 4],
    ideas: ['Radu și Ioana urcă pe deal cu zmeul.', 'Zmeul se agață în ramurile unui nuc.', 'Bunicul coboară zmeul, iar copiii se bucură.'],
    who: 'Radu, Ioana și bunicul', where: 'pe dealul din spatele satului', when: 'într-o zi de toamnă cu vânt',
    what: 'Zmeul lui Radu s-a prins într-un nuc, iar bunicul l-a coborât.',
    why: { q: 'De ce s-a întristat Radu?', a: 'Pentru că zmeul s-a prins în ramurile unui nuc înalt.' },
    tf: [['Zmeul era roșu.', true], ['Radu făcuse zmeul cu tata.', false], ['Zmeul s-a prins într-un nuc.', true], ['Copiii au plecat acasă supărați.', false]],
    events: ['Copiii urcă pe deal cu zmeul.', 'Zmeul se ridică spre nori.', 'Vântul prinde zmeul într-un nuc.', 'Bunicul desprinde zmeul cu o prăjină.'],
    titles: ['Zmeul din nuc', 'Iarna la săniuș', 'Pisica rătăcită'],
    chars: [
      { name: 'Ioana', trait: 'săritoare', not: 'leneșă', proof: 'a alergat acasă după bunicul' },
      { name: 'bunicul', trait: 'priceput', not: 'neîndemânatic', proof: 'a desprins zmeul cu grijă' },
    ],
    lines: [{ line: 'Ține bine sfoara!', who: 'Ioana' }, { line: 'Cum îl mai coborâm acum?', who: 'Radu' }],
    find: { q: 'Transcrie enunțul din care afli cine a făcut zmeul.', a: 'Băiatul ducea un zmeu roșu, pe care îl făcuse cu bunicul.' },
    syn: [['repede', 'iute'], ['bucurie', 'veselie']],
    ant: [['înalt', 'scund'], ['lungă', 'scurtă']],
    meaning: { word: 'prăjină', options: ['un băț lung și subțire', 'o funie groasă', 'o scară mică'] },
    kinds: ['Zmeul s-a ridicat repede spre nori.', 'Cum îl mai coborâm acum?', 'Ține bine sfoara!'],
    opinion: 'Ce ai fi făcut tu în locul lui Radu?',
  },
  {
    title: 'Pisoiul din ghiozdan',
    paragraphs: [
      'Luni dimineață, Sofia a pornit spre școală. Pe drum, i s-a părut că ghiozdanul ei este mai greu ca de obicei. În clasă, când l-a deschis, a auzit un mieunat subțire.',
      '— Un pisoi! s-a mirat colega ei, Daria.',
      'Era Mustăcilă, pisoiul cel mic al familiei. Se ascunsese printre caiete, fiindcă îi plăcea să doarmă la căldură. Copiii s-au strâns în jurul băncii.',
      '— Ce facem cu el până la prânz? a întrebat Sofia.',
      'Doamna învățătoare a zâmbit și a sunat-o pe mama Sofiei. Până să vină mama, pisoiul a dormit liniștit într-o cutie cu un fular moale. De atunci, Sofia își verifică ghiozdanul înainte să plece de acasă.',
    ],
    frags: [0, 2, 4],
    ideas: ['Sofia aude un mieunat în ghiozdan.', 'Pisoiul se ascunsese printre caiete.', 'Mama vine după pisoi, iar Sofia învață ceva.'],
    who: 'Sofia, Daria, doamna învățătoare și pisoiul', where: 'în clasă, la școală', when: 'luni dimineață',
    what: 'Sofia a dus din greșeală un pisoi la școală, în ghiozdan.',
    why: { q: 'De ce se ascunsese pisoiul în ghiozdan?', a: 'Pentru că îi plăcea să doarmă la căldură.' },
    tf: [['Ghiozdanul i s-a părut Sofiei mai ușor.', false], ['Pisoiul se numea Mustăcilă.', true], ['Doamna învățătoare s-a supărat foarte tare.', false], ['Pisoiul a dormit într-o cutie.', true]],
    events: ['Sofia pornește spre școală.', 'În clasă se aude un mieunat.', 'Doamna învățătoare o sună pe mama.', 'Pisoiul doarme într-o cutie.'],
    titles: ['Un elev neobișnuit', 'Zmeul din nuc', 'La mare'],
    chars: [
      { name: 'Sofia', trait: 'grijulie', not: 'nepăsătoare', proof: 'își verifică acum ghiozdanul înainte să plece' },
      { name: 'doamna învățătoare', trait: 'calmă', not: 'nervoasă', proof: 'a zâmbit și a sunat-o pe mama Sofiei' },
    ],
    lines: [{ line: 'Un pisoi!', who: 'Daria' }, { line: 'Ce facem cu el până la prânz?', who: 'Sofia' }],
    find: { q: 'Transcrie enunțul din care afli unde a dormit pisoiul până a venit mama.', a: 'Până să vină mama, pisoiul a dormit liniștit într-o cutie cu un fular moale.' },
    syn: [['liniștit', 'calm'], ['a zâmbit', 'a surâs']],
    ant: [['greu', 'ușor'], ['moale', 'tare']],
    meaning: { word: 'mieunat', options: ['glasul pisicii', 'lătratul câinelui', 'cântecul păsării'] },
    kinds: ['Copiii s-au strâns în jurul băncii.', 'Ce facem cu el până la prânz?', 'Un pisoi!'],
    opinion: 'Ți s-a întâmplat vreodată să iei ceva cu tine fără să știi? Povestește.',
  },
  {
    title: 'Omul de zăpadă al lui Tudor',
    paragraphs: [
      'Peste noapte ninsese mult. Dimineața, Tudor a ieșit în curte îmbrăcat gros, cu mănuși și căciulă. Fratele lui mai mic, Vlad, l-a urmat în fugă.',
      '— Hai să facem cel mai mare om de zăpadă din sat! a strigat Tudor.',
      'Au rostogolit trei bulgări, unul mai mare decât altul. Vlad a adus doi cărbuni pentru ochi, iar Tudor i-a pus un morcov în loc de nas. Le lipsea însă ceva.',
      '— Nu-i e frig fără fular? a întrebat Vlad.',
      'Tudor a fugit în casă și s-a întors cu fularul lui vechi, cu dungi albastre. L-au înfășurat la gâtul omului de zăpadă. Bunica i-a privit pe geam și le-a făcut cu mâna. Era cel mai vesel om de zăpadă de pe uliță.',
    ],
    frags: [0, 2, 4],
    ideas: ['Tudor și Vlad ies în curtea plină de zăpadă.', 'Frații fac omul de zăpadă.', 'Omul de zăpadă primește un fular.'],
    who: 'Tudor, Vlad și bunica', where: 'în curtea casei', when: 'într-o dimineață de iarnă, după ninsoare',
    what: 'Tudor și Vlad au făcut un om de zăpadă și i-au pus un fular.',
    why: { q: 'De ce a fugit Tudor în casă?', a: 'Ca să aducă un fular pentru omul de zăpadă.' },
    tf: [['Peste noapte a plouat.', false], ['Vlad este fratele mai mic al lui Tudor.', true], ['Nasul omului de zăpadă era un morcov.', true], ['Fularul avea dungi roșii.', false]],
    events: ['Frații ies în curte.', 'Rostogolesc trei bulgări de zăpadă.', 'Îi pun ochi de cărbune și nas de morcov.', 'Îi înfășoară un fular la gât.'],
    titles: ['Fularul cu dungi', 'Ploaia de vară', 'Cartea pierdută'],
    chars: [
      { name: 'Tudor', trait: 'darnic', not: 'zgârcit', proof: 'și-a dat fularul omului de zăpadă' },
      { name: 'Vlad', trait: 'grijuliu', not: 'neatent', proof: 's-a gândit că omului de zăpadă îi e frig' },
    ],
    lines: [{ line: 'Hai să facem cel mai mare om de zăpadă din sat!', who: 'Tudor' }, { line: 'Nu-i e frig fără fular?', who: 'Vlad' }],
    find: { q: 'Transcrie enunțul din care afli ce a pus Tudor în loc de nas.', a: 'Vlad a adus doi cărbuni pentru ochi, iar Tudor i-a pus un morcov în loc de nas.' },
    syn: [['a fugit', 'a alergat'], ['vesel', 'bucuros']],
    ant: [['mare', 'mic'], ['frig', 'cald']],
    meaning: { word: 'uliță', options: ['stradă îngustă de sat', 'râu mic', 'grădină cu flori'] },
    kinds: ['Peste noapte ninsese mult.', 'Nu-i e frig fără fular?', 'Hai să facem cel mai mare om de zăpadă din sat!'],
    opinion: 'Cum ai împodobi tu un om de zăpadă?',
  },
  {
    title: 'Ghiveciul cu fasole',
    paragraphs: [
      'Primăvara, doamna învățătoare le-a dat elevilor câte o boabă de fasole. Fiecare copil a pus-o într-un ghiveci cu pământ. Maria a așezat ghiveciul ei pe pervaz, la soare.',
      '— O să crească repede? a întrebat Luca, colegul ei de bancă.',
      'Zile la rând, Maria a udat pământul puțin câte puțin. După o săptămână, din ghiveci a ieșit un fir verde. Ghiveciul lui Luca rămăsese însă gol. Băiatul îl uitase în dulap, la întuneric.',
      '— Planta are nevoie de lumină și de apă! i-a explicat Maria.',
      'Luca și-a mutat ghiveciul lângă fereastră. Peste câteva zile, a încolțit și fasolea lui. Cei doi au desenat împreună cum cresc plantele, zi de zi.',
    ],
    frags: [0, 2, 4],
    ideas: ['Copiii pun boabe de fasole în ghivece.', 'Fasolea Mariei răsare, a lui Luca nu.', 'Luca își mută ghiveciul la lumină și fasolea încolțește.'],
    who: 'Maria, Luca și doamna învățătoare', where: 'în clasă', when: 'primăvara',
    what: 'Fasolea lui Luca nu creștea în întuneric, dar a încolțit la lumină.',
    why: { q: 'De ce nu a crescut la început fasolea lui Luca?', a: 'Pentru că Luca uitase ghiveciul în dulap, la întuneric.' },
    tf: [['Maria a pus ghiveciul pe pervaz.', true], ['Luca este colegul de bancă al Mariei.', true], ['Fasolea Mariei a răsărit după o lună.', false], ['Luca și-a lăsat ghiveciul în dulap până la vară.', false]],
    events: ['Fiecare copil pune o boabă de fasole în ghiveci.', 'Din ghiveciul Mariei iese un fir verde.', 'Maria îi explică lui Luca ce îi trebuie plantei.', 'Fasolea lui Luca încolțește.'],
    titles: ['Planta are nevoie de lumină', 'Omul de zăpadă', 'Excursia la munte'],
    chars: [
      { name: 'Maria', trait: 'harnică', not: 'leneșă', proof: 'a udat pământul zile la rând' },
      { name: 'Luca', trait: 'curios', not: 'nepăsător', proof: 'a întrebat dacă planta crește repede' },
    ],
    lines: [{ line: 'O să crească repede?', who: 'Luca' }, { line: 'Planta are nevoie de lumină și de apă!', who: 'Maria' }],
    find: { q: 'Transcrie enunțul din care afli unde a pus Maria ghiveciul.', a: 'Maria a așezat ghiveciul ei pe pervaz, la soare.' },
    syn: [['repede', 'iute'], ['a explicat', 'a lămurit']],
    ant: [['întuneric', 'lumină'], ['puțin', 'mult']],
    meaning: { word: 'pervaz', options: ['marginea de jos a ferestrei', 'un vas de flori', 'o parte a ușii de la intrare'] },
    kinds: ['Primăvara, doamna învățătoare le-a dat elevilor câte o boabă de fasole.', 'O să crească repede?', 'Planta are nevoie de lumină și de apă!'],
    opinion: 'Ce plantă ai vrea să crești tu? Cum ai îngriji-o?',
  },
  {
    title: 'Mingea din lac',
    paragraphs: [
      'Într-o după-amiază de vară, Andrei și prietena lui, Clara, se jucau cu mingea în parc. Andrei a lovit-o prea tare. Mingea a zburat peste tufișuri și a căzut în lacul cu rațe.',
      '— Acum ce ne facem? a oftat Clara.',
      'Mingea plutea departe de mal. Andrei voia să intre în apă după ea, dar Clara l-a oprit. Lacul era adânc, iar copiii nu au voie să intre singuri în apă.',
      '— Să-l rugăm pe paznicul parcului! a spus ea.',
      'Paznicul a venit cu o plasă prinsă de o coadă lungă și a scos mingea. Copiii i-au mulțumit. Andrei a promis că de acum se va juca mai departe de lac.',
    ],
    frags: [0, 2, 4],
    ideas: ['Mingea copiilor cade în lac.', 'Clara îl oprește pe Andrei să intre în apă.', 'Paznicul scoate mingea din lac.'],
    who: 'Andrei, Clara și paznicul parcului', where: 'în parc, lângă lacul cu rațe', when: 'într-o după-amiază de vară',
    what: 'Mingea copiilor a căzut în lac, iar paznicul a scos-o cu o plasă.',
    why: { q: 'De ce l-a oprit Clara pe Andrei să intre în apă?', a: 'Pentru că lacul era adânc, iar copiii nu au voie să intre singuri în apă.' },
    tf: [['Copiii se jucau în curtea școlii.', false], ['Andrei a lovit mingea prea tare.', true], ['Clara a intrat în apă după minge.', false], ['Paznicul a scos mingea cu o plasă.', true]],
    events: ['Copiii se joacă cu mingea în parc.', 'Mingea cade în lac.', 'Clara îl roagă pe paznic să-i ajute.', 'Paznicul scoate mingea cu plasa.'],
    titles: ['Paznicul cel bun', 'Florile din grădină', 'Ziua de naștere'],
    chars: [
      { name: 'Clara', trait: 'prudentă', not: 'nesăbuită', proof: 'l-a oprit pe Andrei să intre în lac' },
      { name: 'Andrei', trait: 'neatent', not: 'răbdător', proof: 'a lovit mingea prea tare' },
    ],
    lines: [{ line: 'Acum ce ne facem?', who: 'Clara' }, { line: 'Să-l rugăm pe paznicul parcului!', who: 'Clara' }],
    find: { q: 'Transcrie enunțul din care afli unde a căzut mingea.', a: 'Mingea a zburat peste tufișuri și a căzut în lacul cu rațe.' },
    syn: [['tare', 'puternic'], ['a promis', 'a făgăduit']],
    ant: [['departe', 'aproape'], ['lungă', 'scurtă']],
    meaning: { word: 'paznic', options: ['omul care păzește un loc', 'omul care vinde înghețată', 'omul care conduce autobuzul'] },
    kinds: ['Copiii i-au mulțumit.', 'Acum ce ne facem?', 'Să-l rugăm pe paznicul parcului!'],
    opinion: 'Ce crezi, a procedat bine Clara? De ce?',
  },
  {
    title: 'Cartea cu file rupte',
    paragraphs: [
      'Vineri, Ștefan a împrumutat de la biblioteca școlii o carte cu povești despre animale. Acasă, a lăsat-o pe covor și a ieșit la joacă. Când s-a întors, cățelul Bombo rosese colțurile filelor.',
      '— Ce-o să spună doamna bibliotecară? s-a speriat Ștefan.',
      'Băiatul s-a gândit mult. Putea să ascundă cartea sub pat, dar asta nu ar fi fost cinstit. Așa că a luat bandă adezivă și a lipit cu grijă fiecare filă.',
      '— Îmi pare rău, am greșit! i-a spus el luni bibliotecarei.',
      'Doamna bibliotecară s-a uitat la carte și a zâmbit. I-a mulțumit pentru că a spus adevărul. Apoi i-a arătat cum se îmbracă o carte în folie, ca să nu se mai strice.',
    ],
    frags: [0, 2, 4],
    ideas: ['Cățelul roade cartea împrumutată de Ștefan.', 'Ștefan repară cartea și hotărăște să spună adevărul.', 'Bibliotecara îl laudă pe Ștefan pentru sinceritate.'],
    who: 'Ștefan, cățelul Bombo și doamna bibliotecară', where: 'acasă și la biblioteca școlii', when: 'de vineri până luni',
    what: 'Cățelul a stricat o carte, iar Ștefan a reparat-o și a spus adevărul.',
    why: { q: 'De ce i-a mulțumit bibliotecara lui Ștefan?', a: 'Pentru că a spus adevărul.' },
    tf: [['Cartea era despre animale.', true], ['Ștefan a ascuns cartea sub pat.', false], ['Ștefan a lipit filele cu bandă adezivă.', true], ['Bibliotecara l-a certat pe Ștefan.', false]],
    events: ['Ștefan împrumută o carte de la bibliotecă.', 'Cățelul roade colțurile filelor.', 'Ștefan lipește filele cu grijă.', 'Ștefan îi spune bibliotecarei adevărul.'],
    titles: ['Ștefan spune adevărul', 'Zmeul roșu', 'O zi la mare'],
    chars: [
      { name: 'Ștefan', trait: 'cinstit', not: 'mincinos', proof: 'a spus adevărul despre carte' },
      { name: 'doamna bibliotecară', trait: 'înțelegătoare', not: 'răutăcioasă', proof: 'a zâmbit și i-a arătat cum se îmbracă o carte' },
    ],
    lines: [{ line: 'Ce-o să spună doamna bibliotecară?', who: 'Ștefan' }, { line: 'Îmi pare rău, am greșit!', who: 'Ștefan' }],
    find: { q: 'Transcrie enunțul din care afli ce a făcut cățelul.', a: 'Când s-a întors, cățelul Bombo rosese colțurile filelor.' },
    syn: [['cinstit', 'corect'], ['s-a speriat', 's-a temut']],
    ant: [['adevărul', 'minciuna'], ['a împrumutat', 'a înapoiat']],
    meaning: { word: 'bibliotecară', options: ['doamna care are grijă de cărțile bibliotecii', 'doamna care vinde cărți', 'doamna care scrie cărți'] },
    kinds: ['Băiatul s-a gândit mult.', 'Ce-o să spună doamna bibliotecară?', 'Îmi pare rău, am greșit!'],
    opinion: 'De ce este bine să spunem adevărul, chiar și atunci când am greșit?',
  },
  {
    title: 'Puiul de vrabie',
    paragraphs: [
      'Era o dimineață caldă de mai. În curtea bunicilor, Ana a găsit sub cireș un pui de vrabie. Căzuse din cuib și ciripea speriat.',
      '— Bunicule, vino repede! a strigat fetița.',
      'Bunicul a adus o scară și a privit printre crengi. Cuibul era sus, aproape de vârf. Mama vrabie zbura neliniștită în jurul copacului.',
      '— Îl putem pune înapoi? a întrebat Ana.',
      'Bunicul a luat puiul cu grijă, într-o batistă, și l-a așezat în cuib. Vrabia s-a liniștit imediat și s-a așezat lângă puiul ei. Ana a zâmbit și a stat mult timp sub cireș, ascultând ciripitul păsărelelor.',
    ],
    frags: [0, 2, 4],
    ideas: ['Ana găsește un pui de vrabie căzut din cuib.', 'Bunicul caută cuibul în cireș.', 'Puiul ajunge înapoi în cuib, lângă mama lui.'],
    who: 'Ana, bunicul și vrăbiile', where: 'în curtea bunicilor, sub cireș', when: 'într-o dimineață caldă de mai',
    what: 'Ana și bunicul au pus înapoi în cuib un pui de vrabie căzut.',
    why: { q: 'De ce zbura vrabia neliniștită în jurul copacului?', a: 'Pentru că puiul ei căzuse din cuib.' },
    tf: [['Puiul era sub un măr.', false], ['Bunicul a adus o scară.', true], ['Cuibul era aproape de vârful copacului.', true], ['Ana a luat puiul acasă.', false]],
    events: ['Ana găsește puiul sub cireș.', 'Ana îl cheamă pe bunicul.', 'Bunicul urcă pe scară până la cuib.', 'Vrabia se așază lângă puiul ei.'],
    titles: ['Înapoi în cuib', 'Mingea din lac', 'Prima zi de școală'],
    chars: [
      { name: 'Ana', trait: 'miloasă', not: 'nepăsătoare', proof: 'l-a chemat pe bunicul să salveze puiul' },
      { name: 'bunicul', trait: 'blând', not: 'grăbit', proof: 'a luat puiul cu grijă, într-o batistă' },
    ],
    lines: [{ line: 'Bunicule, vino repede!', who: 'Ana' }, { line: 'Îl putem pune înapoi?', who: 'Ana' }],
    find: { q: 'Transcrie enunțul din care afli cum a luat bunicul puiul.', a: 'Bunicul a luat puiul cu grijă, într-o batistă, și l-a așezat în cuib.' },
    syn: [['speriat', 'înfricoșat'], ['imediat', 'îndată']],
    ant: [['sus', 'jos'], ['caldă', 'rece']],
    meaning: { word: 'cuib', options: ['căsuța pe care o face pasărea pentru pui', 'o cutie de scrisori', 'o creangă uscată'] },
    kinds: ['Era o dimineață caldă de mai.', 'Îl putem pune înapoi?', 'Bunicule, vino repede!'],
    opinion: 'Cum putem ajuta păsările iarna?',
  },
  {
    title: 'Ploaia de la serbare',
    paragraphs: [
      'În ultima zi de școală, clasa a II-a pregătise o serbare în curte. Eva avea de spus o poezie, iar Mihai trebuia să cânte la flaut. Scaunele pentru părinți erau deja așezate în rânduri.',
      '— Uite ce nori negri vin! a spus Mihai îngrijorat.',
      'Peste câteva minute, au căzut primii stropi de ploaie. Toată lumea a alergat în sala de sport. Copiii erau triști, fiindcă se gândeau că serbarea nu mai are loc.',
      '— De ce nu facem serbarea aici? a propus Eva.',
      'Părinții au adus scaunele înăuntru, iar copiii au urcat pe o bancă lungă, ca pe o scenă. Eva și-a spus poezia fără greșeală. Mihai a cântat la flaut, iar ploaia bătea în geamuri ca o tobă.',
    ],
    frags: [0, 2, 4],
    ideas: ['Clasa a II-a pregătește o serbare în curte.', 'Începe ploaia și toți fug în sala de sport.', 'Serbarea are loc în sala de sport.'],
    who: 'Eva, Mihai, copiii clasei a II-a și părinții', where: 'în curtea școlii, apoi în sala de sport', when: 'în ultima zi de școală',
    what: 'A început să plouă, iar serbarea s-a ținut în sala de sport.',
    why: { q: 'De ce au fost copiii triști?', a: 'Pentru că se gândeau că serbarea nu mai are loc.' },
    tf: [['Mihai trebuia să cânte la flaut.', true], ['Serbarea era în prima zi de școală.', false], ['Toată lumea a alergat în sala de sport.', true], ['Eva a uitat poezia.', false]],
    events: ['Copiii pregătesc serbarea în curte.', 'Pe cer apar nori negri.', 'Toată lumea fuge în sala de sport.', 'Eva își spune poezia.'],
    titles: ['Serbarea din sala de sport', 'Puiul de vrabie', 'Iarna la bunici'],
    chars: [
      { name: 'Eva', trait: 'isteață', not: 'fricoasă', proof: 'a găsit un loc nou pentru serbare' },
      { name: 'Mihai', trait: 'atent', not: 'neatent', proof: 'a văzut primul norii negri' },
    ],
    lines: [{ line: 'Uite ce nori negri vin!', who: 'Mihai' }, { line: 'De ce nu facem serbarea aici?', who: 'Eva' }],
    find: { q: 'Transcrie enunțul din care afli unde au urcat copiii, ca pe o scenă.', a: 'Părinții au adus scaunele înăuntru, iar copiii au urcat pe o bancă lungă, ca pe o scenă.' },
    syn: [['triști', 'supărați'], ['a alergat', 'a fugit']],
    ant: [['ultima', 'prima'], ['înăuntru', 'afară']],
    meaning: { word: 'serbare', options: ['o petrecere cu poezii și cântece', 'o lecție de matematică', 'o excursie la munte'] },
    kinds: ['Toată lumea a alergat în sala de sport.', 'De ce nu facem serbarea aici?', 'Uite ce nori negri vin!'],
    opinion: 'Ce ai face tu la o serbare a clasei?',
  },
  {
    title: 'Ariciul din grădină',
    paragraphs: [
      'Într-o seară de toamnă, Victor și tata strângeau frunzele din grădină. Sub o grămadă de frunze uscate, ceva s-a mișcat. Victor s-a aplecat și a văzut un arici mic, făcut ghem.',
      '— Tată, are țepi! a șoptit băiatul.',
      'Tata i-a explicat că ariciul își caută un loc ferit, ca să doarmă toată iarna. Dacă îl mută de acolo, ar putea să nu mai găsească alt adăpost.',
      '— Atunci îi lăsăm frunzele? a întrebat Victor.',
      'Au lăsat grămada de frunze neatinsă, în colțul grădinii. Victor a pus lângă ea o farfurioară cu apă. Toată iarna s-a gândit la micul lui vecin. Primăvara, l-a văzut pe arici plimbându-se printre straturile cu ceapă.',
    ],
    frags: [0, 2, 4],
    ideas: ['Victor găsește un arici sub frunze.', 'Tata îi explică de ce ariciul are nevoie de frunze.', 'Ariciul doarme toată iarna sub frunze.'],
    who: 'Victor, tata și ariciul', where: 'în grădină', when: 'într-o seară de toamnă',
    what: 'Victor a găsit un arici și i-a lăsat frunzele, ca să doarmă toată iarna.',
    why: { q: 'De ce nu au mutat ariciul de acolo?', a: 'Pentru că ar fi putut să nu mai găsească alt adăpost pentru iarnă.' },
    tf: [['Victor strângea frunze cu mama.', false], ['Ariciul doarme toată iarna.', true], ['Victor a pus lângă frunze o farfurioară cu apă.', true], ['Ariciul a plecat din grădină toamna.', false]],
    events: ['Victor și tata strâng frunzele.', 'Victor vede ariciul sub frunze.', 'Lasă frunzele neatinse în colțul grădinii.', 'Primăvara, ariciul se plimbă prin grădină.'],
    titles: ['Un vecin cu țepi', 'Cartea cu file rupte', 'La săniuș'],
    chars: [
      { name: 'Victor', trait: 'grijuliu', not: 'răutăcios', proof: 'a pus o farfurioară cu apă pentru arici' },
      { name: 'tata', trait: 'înțelept', not: 'nepriceput', proof: 'i-a explicat lui Victor ce îi trebuie ariciului' },
    ],
    lines: [{ line: 'Tată, are țepi!', who: 'Victor' }, { line: 'Atunci îi lăsăm frunzele?', who: 'Victor' }],
    find: { q: 'Transcrie enunțul din care afli unde au lăsat frunzele.', a: 'Au lăsat grămada de frunze neatinsă, în colțul grădinii.' },
    syn: [['mic', 'micuț'], ['adăpost', 'culcuș']],
    ant: [['uscate', 'ude'], ['toamnă', 'primăvară']],
    meaning: { word: 'ghem', options: ['strâns ca o minge', 'întins pe spate', 'ascuns într-o scorbură'] },
    kinds: ['Victor a pus lângă ea o farfurioară cu apă.', 'Atunci îi lăsăm frunzele?', 'Tată, are țepi!'],
    opinion: 'Ce animale ai vrea să ajuți tu? Cum?',
  },
  {
    title: 'Bicicleta nouă',
    paragraphs: [
      'De ziua ei, Bianca a primit o bicicletă albastră. Sâmbătă, a ieșit cu fratele ei, Cosmin, pe aleea din fața blocului. Bianca nu știa încă să-și țină echilibrul.',
      '— Mă ții bine? l-a întrebat ea.',
      'Cosmin a ținut-o de șa și a alergat lângă ea. De câteva ori, Bianca a căzut și și-a julit genunchiul. Voia să renunțe, dar Cosmin a încurajat-o.',
      '— Mai încearcă o dată, poți! i-a spus el.',
      'Bianca s-a urcat din nou pe bicicletă și a pedalat cu putere. De data aceasta, nu a mai căzut. Abia la capătul aleii a văzut că fratele ei rămăsese în urmă și îi făcea cu mâna, fericit.',
    ],
    frags: [0, 2, 4],
    ideas: ['Bianca primește o bicicletă nouă.', 'Bianca învață să meargă pe bicicletă și cade.', 'Bianca reușește să meargă singură.'],
    who: 'Bianca și fratele ei, Cosmin', where: 'pe aleea din fața blocului', when: 'sâmbătă, după ziua Biancăi',
    what: 'Bianca a învățat să meargă pe bicicletă cu ajutorul fratelui ei.',
    why: { q: 'De ce a vrut Bianca să renunțe?', a: 'Pentru că a căzut de câteva ori și și-a julit genunchiul.' },
    tf: [['Bicicleta era albastră.', true], ['Cosmin a ținut-o pe Bianca de mână.', false], ['Bianca a căzut de câteva ori.', true], ['La sfârșit, Bianca a renunțat.', false]],
    events: ['Bianca primește o bicicletă.', 'Cosmin o ține de șa.', 'Bianca își julește genunchiul.', 'Bianca pedalează singură până la capătul aleii.'],
    titles: ['Bianca a reușit', 'Ariciul din grădină', 'Serbarea'],
    chars: [
      { name: 'Bianca', trait: 'curajoasă', not: 'fricoasă', proof: 's-a urcat din nou pe bicicletă, deși căzuse' },
      { name: 'Cosmin', trait: 'răbdător', not: 'nervos', proof: 'a alergat lângă ea și a încurajat-o' },
    ],
    lines: [{ line: 'Mă ții bine?', who: 'Bianca' }, { line: 'Mai încearcă o dată, poți!', who: 'Cosmin' }],
    find: { q: 'Transcrie enunțul din care afli ce a primit Bianca de ziua ei.', a: 'De ziua ei, Bianca a primit o bicicletă albastră.' },
    syn: [['fericit', 'bucuros'], ['a încurajat-o', 'a îmbărbătat-o']],
    ant: [['s-a urcat', 's-a dat jos'], ['a căzut', 's-a ridicat']],
    meaning: { word: 'echilibru', options: ['să stai drept fără să cazi', 'să mergi foarte repede', 'să frânezi la timp'] },
    kinds: ['Cosmin a ținut-o de șa și a alergat lângă ea.', 'Mă ții bine?', 'Mai încearcă o dată, poți!'],
    opinion: 'Ce ai învățat tu greu, dar ai reușit până la urmă?',
  },
  {
    title: 'Vizita la bunica',
    paragraphs: [
      'În vacanța de iarnă, Irina a mers cu trenul la bunica ei, într-un sat de munte. Când a coborât în gară, totul era alb. Bunica o aștepta cu o sanie trasă de un cal.',
      '— Bine ai venit, puișor! a îmbrățișat-o bunica.',
      'Acasă, în soba de teracotă ardea focul. Pe masă aburea o cană cu ceai de mentă. Irina și-a încălzit mâinile și i-a povestit bunicii despre școală și despre colegii ei.',
      '— Mâine mergem la săniuș? a întrebat fetița.',
      'A doua zi, au urcat împreună pe dealul din spatele casei. Irina s-a dat cu sania până a obosit. Seara, au împletit împreună un fular roșu pentru mama.',
    ],
    frags: [0, 2, 4],
    ideas: ['Irina ajunge cu trenul la bunica ei.', 'Irina se încălzește lângă sobă și povestește.', 'Irina se dă cu sania și împletește un fular.'],
    who: 'Irina și bunica', where: 'într-un sat de munte, la bunica', when: 'în vacanța de iarnă',
    what: 'Irina și-a petrecut vacanța de iarnă la bunica, la munte.',
    why: { q: 'De ce și-a încălzit Irina mâinile?', a: 'Pentru că afară era iarnă și frig.' },
    tf: [['Irina a mers la bunica cu mașina.', false], ['Bunica o aștepta cu o sanie.', true], ['Pe masă era un ceai de mentă.', true], ['Seara au împletit un fular albastru.', false]],
    events: ['Irina coboară din tren.', 'Bunica o duce acasă cu sania.', 'Irina povestește despre școală.', 'Irina se dă cu sania pe deal.'],
    titles: ['Iarna la munte', 'Mingea din lac', 'Ghiveciul cu fasole'],
    chars: [
      { name: 'bunica', trait: 'iubitoare', not: 'rece', proof: 'a îmbrățișat-o pe Irina' },
      { name: 'Irina', trait: 'vorbăreață', not: 'tăcută', proof: 'i-a povestit bunicii despre școală și colegi' },
    ],
    lines: [{ line: 'Bine ai venit, puișor!', who: 'bunica' }, { line: 'Mâine mergem la săniuș?', who: 'Irina' }],
    find: { q: 'Transcrie enunțul din care afli cu ce o aștepta bunica.', a: 'Bunica o aștepta cu o sanie trasă de un cal.' },
    syn: [['a obosit', 's-a ostenit'], ['a povestit', 'a istorisit']],
    ant: [['a coborât', 'a urcat'], ['seara', 'dimineața']],
    meaning: { word: 'sobă', options: ['un loc în care se face focul, ca să fie cald în casă', 'un dulap pentru haine', 'un pat de lemn'] },
    kinds: ['Pe masă aburea o cană cu ceai de mentă.', 'Mâine mergem la săniuș?', 'Bine ai venit, puișor!'],
    opinion: 'Cum îți place să-ți petreci vacanța de iarnă?',
  },
  {
    title: 'Peștișorul clasei',
    paragraphs: [
      'În clasa a II-a, pe dulapul de lângă tablă, stătea un acvariu. În el înota Rubin, un peștișor portocaliu. În fiecare săptămână, alt elev avea grijă de el.',
      '— Săptămâna asta e rândul meu! a anunțat Matei, luni dimineață.',
      'Matei i-a dat peștișorului de mâncare în fiecare dimineață, câte puțin. Joi, Alexia i-a adus o pungă mare de mâncare pentru pești și voia să i-o dea pe toată.',
      '— Nu e prea multă? a întrebat Matei.',
      'Doamna învățătoare le-a spus că prea multă mâncare îi face rău peștișorului și murdărește apa. Copiii au scris pe un bilețel: „Câte un vârf de linguriță pe zi.” Bilețelul a fost lipit pe acvariu, ca să-l vadă toți.',
    ],
    frags: [0, 2, 4],
    ideas: ['În clasă este un acvariu cu un peștișor.', 'Matei are grijă de Rubin, iar Alexia aduce prea multă mâncare.', 'Copiii află cât trebuie să mănânce peștișorul.'],
    who: 'Matei, Alexia, doamna învățătoare și peștișorul Rubin', where: 'în clasa a II-a', when: 'într-o săptămână de școală, de luni până joi',
    what: 'Copiii au învățat cât trebuie să mănânce peștișorul clasei.',
    why: { q: 'De ce nu e bine să-i dai peștișorului prea multă mâncare?', a: 'Pentru că îi face rău și murdărește apa.' },
    tf: [['Peștișorul era portocaliu.', true], ['Acvariul stătea pe catedră.', false], ['Matei a hrănit peștișorul în fiecare dimineață.', true], ['Alexia i-a dat toată punga de mâncare.', false]],
    events: ['Matei anunță că e rândul lui.', 'Matei hrănește peștișorul câte puțin.', 'Alexia aduce o pungă mare de mâncare.', 'Copiii lipesc un bilețel pe acvariu.'],
    titles: ['Rubin, peștișorul portocaliu', 'Bicicleta nouă', 'Vacanța de vară'],
    chars: [
      { name: 'Matei', trait: 'chibzuit', not: 'risipitor', proof: 'a întrebat dacă mâncarea nu e prea multă' },
      { name: 'Alexia', trait: 'darnică', not: 'zgârcită', proof: 'a adus o pungă mare de mâncare pentru pești' },
    ],
    lines: [{ line: 'Săptămâna asta e rândul meu!', who: 'Matei' }, { line: 'Nu e prea multă?', who: 'Matei' }],
    find: { q: 'Transcrie enunțul din care afli unde stătea acvariul.', a: 'În clasa a II-a, pe dulapul de lângă tablă, stătea un acvariu.' },
    syn: [['a anunțat', 'a vestit'], ['lipit', 'prins']],
    ant: [['mare', 'mică'], ['multă', 'puțină']],
    meaning: { word: 'acvariu', options: ['un vas de sticlă cu apă, pentru pești', 'o cutie pentru creioane', 'un ghiveci pentru flori'] },
    kinds: ['În el înota Rubin, un peștișor portocaliu.', 'Nu e prea multă?', 'Săptămâna asta e rândul meu!'],
    opinion: 'Ce animal ai vrea să aveți în clasă? De ce?',
  },
];

// ───────────────────────── informative texts ─────────────────────────

export interface Info {
  title: string;
  paragraphs: string[];
  tf: [string, boolean][];
  questions: { q: string; a: string }[];
  /** A sentence of the text copied exactly, and the question it answers. */
  find: { q: string; a: string };
  /** Sentences of the text with one word left out („{_}”), and the word. */
  gaps: [string, string][];
}

export const INFOS: Info[] = [
  {
    title: 'Ariciul',
    paragraphs: [
      'Ariciul este un animal mic, care trăiește în păduri, în parcuri și în grădini. Spatele lui este acoperit cu țepi. Când se sperie, ariciul se strânge ghem, iar țepii îl apără.',
      'Ariciul umblă mai ales noaptea. Se hrănește cu melci, râme și insecte. Toamna își face un culcuș din frunze uscate și doarme acolo toată iarna. Se trezește primăvara, când se încălzește vremea.',
    ],
    tf: [['Spatele ariciului este acoperit cu țepi.', true], ['Ariciul umblă mai ales ziua.', false], ['Ariciul doarme toată iarna.', true], ['Ariciul se hrănește cu nuci.', false]],
    questions: [{ q: 'Unde trăiește ariciul?', a: 'Ariciul trăiește în păduri, în parcuri și în grădini.' }, { q: 'Cu ce se hrănește ariciul?', a: 'Se hrănește cu melci, râme și insecte.' }],
    find: { q: 'Transcrie enunțul din care afli ce face ariciul când se sperie.', a: 'Când se sperie, ariciul se strânge ghem, iar țepii îl apără.' },
    gaps: [['Toamna își face un culcuș din frunze {_}.', 'uscate'], ['Ariciul se trezește {_}, când se încălzește vremea.', 'primăvara'], ['Spatele lui este acoperit cu {_}.', 'țepi']],
  },
  {
    title: 'Veverița',
    paragraphs: [
      'Veverița trăiește în pădure, în copaci. Are blana roșcată și o coadă lungă și stufoasă. Coada o ajută să-și păstreze echilibrul când sare de pe o creangă pe alta.',
      'Veverița mănâncă alune, nuci, ghinde și semințe de brad. Toamna, ascunde multe semințe în pământ sau în scorburi. Iarna le caută și le mănâncă. Unele semințe uitate încolțesc primăvara și din ele cresc copaci noi.',
    ],
    tf: [['Veverița are o coadă scurtă.', false], ['Veverița ascunde semințe toamna.', true], ['Din semințele uitate pot crește copaci noi.', true], ['Veverița trăiește în apă.', false]],
    questions: [{ q: 'Cum este blana veveriței?', a: 'Blana veveriței este roșcată.' }, { q: 'La ce îi folosește veveriței coada?', a: 'Coada o ajută să-și păstreze echilibrul când sare de pe o creangă pe alta.' }],
    find: { q: 'Transcrie enunțul din care afli ce mănâncă veverița.', a: 'Veverița mănâncă alune, nuci, ghinde și semințe de brad.' },
    gaps: [['Veverița trăiește în {_}, în copaci.', 'pădure'], ['Toamna, ascunde multe semințe în pământ sau în {_}.', 'scorburi'], ['Are o coadă lungă și {_}.', 'stufoasă']],
  },
  {
    title: 'Barza',
    paragraphs: [
      'Barza este o pasăre mare, cu pene albe și negre. Are picioare lungi și roșii și un cioc lung, tot roșu. Își face cuibul sus, pe acoperișuri sau pe stâlpi.',
      'Barza se hrănește cu broaște, pești mici și insecte, pe care le prinde în bălți și pe pajiști. Toamna pleacă în țările calde, unde iarna nu este frig. Primăvara se întoarce la același cuib.',
    ],
    tf: [['Barza are picioare scurte.', false], ['Barza își face cuibul sus.', true], ['Toamna, barza pleacă în țările calde.', true], ['Primăvara, barza își face mereu alt cuib.', false]],
    questions: [{ q: 'Ce culoare au penele berzei?', a: 'Penele berzei sunt albe și negre.' }, { q: 'Unde pleacă barza toamna?', a: 'Toamna, barza pleacă în țările calde.' }],
    find: { q: 'Transcrie enunțul din care afli unde își face barza cuibul.', a: 'Își face cuibul sus, pe acoperișuri sau pe stâlpi.' },
    gaps: [['Are picioare lungi și {_}.', 'roșii'], ['Primăvara se întoarce la același {_}.', 'cuib'], ['Barza prinde broaște în bălți și pe {_}.', 'pajiști']],
  },
  {
    title: 'Ghiocelul',
    paragraphs: [
      'Ghiocelul este una dintre primele flori ale primăverii. Uneori răsare chiar prin zăpadă, la sfârșitul iernii. De aceea, oamenii îl privesc ca pe un vestitor al primăverii.',
      'Floarea ghiocelului este albă și atârnă în jos, ca un clopoțel. Frunzele sunt lungi, înguste și verzi. Ghiocelul crește dintr-un bulb aflat în pământ. În multe locuri, ghioceii sălbatici sunt ocrotiți și nu au voie să fie culeși.',
    ],
    tf: [['Ghiocelul înflorește toamna.', false], ['Floarea ghiocelului este albă.', true], ['Ghiocelul crește dintr-un bulb.', true], ['Frunzele ghiocelului sunt late și rotunde.', false]],
    questions: [{ q: 'Cu ce seamănă floarea ghiocelului?', a: 'Floarea ghiocelului seamănă cu un clopoțel.' }, { q: 'Când răsare ghiocelul?', a: 'Ghiocelul răsare la sfârșitul iernii, la început de primăvară.' }],
    find: { q: 'Transcrie enunțul din care afli cum sunt frunzele ghiocelului.', a: 'Frunzele sunt lungi, înguste și verzi.' },
    gaps: [['Uneori răsare chiar prin {_}.', 'zăpadă'], ['Ghiocelul crește dintr-un {_} aflat în pământ.', 'bulb'], ['Floarea atârnă în jos, ca un {_}.', 'clopoțel']],
  },
  {
    title: 'Furnicile',
    paragraphs: [
      'Furnicile sunt insecte mici, care trăiesc în grupuri mari, numite colonii. Își fac locuința, numită mușuroi, în pământ sau sub pietre. Într-un mușuroi pot trăi mii de furnici.',
      'Furnicile sunt foarte harnice. Ele cară frunze, semințe și firimituri mult mai grele decât corpul lor. Fiecare furnică are o treabă: unele adună hrană, altele îngrijesc puii, iar altele apără mușuroiul.',
    ],
    tf: [['Furnicile trăiesc singure.', false], ['Locuința furnicilor se numește mușuroi.', true], ['Furnicile pot căra lucruri mai grele decât ele.', true], ['Toate furnicile au aceeași treabă.', false]],
    questions: [{ q: 'Unde își fac furnicile mușuroiul?', a: 'Își fac mușuroiul în pământ sau sub pietre.' }, { q: 'Ce cară furnicile?', a: 'Furnicile cară frunze, semințe și firimituri.' }],
    find: { q: 'Transcrie enunțul din care afli câte furnici pot trăi într-un mușuroi.', a: 'Într-un mușuroi pot trăi mii de furnici.' },
    gaps: [['Furnicile trăiesc în grupuri mari, numite {_}.', 'colonii'], ['Furnicile sunt foarte {_}.', 'harnice'], ['Unele furnici apără {_}.', 'mușuroiul']],
  },
  {
    title: 'Delfinul',
    paragraphs: [
      'Delfinul trăiește în mări și oceane, dar nu este pește. El respiră aer, ca oamenii. De aceea, iese des la suprafața apei, ca să respire printr-o deschizătură aflată în creștetul capului.',
      'Delfinii trăiesc în grupuri și se ajută între ei. Ei comunică prin fluierături și pocnituri. Sunt animale foarte istețe și jucăușe. Uneori înoată pe lângă bărci și sar deasupra valurilor.',
    ],
    tf: [['Delfinul este un pește.', false], ['Delfinul respiră aer.', true], ['Delfinii comunică prin fluierături.', true], ['Delfinii trăiesc mereu singuri.', false]],
    questions: [{ q: 'De ce iese delfinul la suprafața apei?', a: 'Iese la suprafața apei ca să respire.' }, { q: 'Cum comunică delfinii?', a: 'Delfinii comunică prin fluierături și pocnituri.' }],
    find: { q: 'Transcrie enunțul din care afli unde trăiește delfinul.', a: 'Delfinul trăiește în mări și oceane, dar nu este pește.' },
    gaps: [['Delfinii trăiesc în {_} și se ajută între ei.', 'grupuri'], ['Sunt animale foarte istețe și {_}.', 'jucăușe'], ['Uneori sar deasupra {_}.', 'valurilor']],
  },
  {
    title: 'Bradul',
    paragraphs: [
      'Bradul este un copac înalt, care crește mai ales la munte. Frunzele lui sunt subțiri ca acele și rămân verzi tot anul. De aceea spunem că bradul este mereu verde.',
      'Semințele bradului se află în conuri. Lemnul lui este ușor și se folosește la construcții și la mobilă. Iarna, multe familii împodobesc un brad de Crăciun cu globuri și beteală.',
    ],
    tf: [['Bradul crește mai ales la munte.', true], ['Frunzele bradului cad toamna.', false], ['Semințele bradului se află în conuri.', true], ['Lemnul bradului este foarte greu.', false]],
    questions: [{ q: 'Cum sunt frunzele bradului?', a: 'Frunzele bradului sunt subțiri ca acele și rămân verzi tot anul.' }, { q: 'La ce se folosește lemnul bradului?', a: 'Lemnul bradului se folosește la construcții și la mobilă.' }],
    find: { q: 'Transcrie enunțul din care afli cu ce împodobesc familiile bradul de Crăciun.', a: 'Iarna, multe familii împodobesc un brad de Crăciun cu globuri și beteală.' },
    gaps: [['Bradul este un copac {_}.', 'înalt'], ['Semințele bradului se află în {_}.', 'conuri'], ['Spunem că bradul este mereu {_}.', 'verde']],
  },
  {
    title: 'Fluturele',
    paragraphs: [
      'Fluturele nu arată așa de când se naște. Mai întâi, fluturele femelă depune ouă pe frunze. Din fiecare ou iese o omidă, care mănâncă frunze și crește repede.',
      'După un timp, omida se închide într-un înveliș, numit crisalidă. Acolo stă liniștită mai multe zile. Din crisalidă iese un fluture cu aripi colorate. Fluturii zboară din floare în floare și beau nectar.',
    ],
    tf: [['Din ou iese direct un fluture.', false], ['Omida mănâncă frunze.', true], ['Învelișul omizii se numește crisalidă.', true], ['Omida stă în crisalidă un singur minut.', false]],
    questions: [{ q: 'Ce iese din oul fluturelui?', a: 'Din oul fluturelui iese o omidă.' }, { q: 'Ce beau fluturii?', a: 'Fluturii beau nectar.' }],
    find: { q: 'Transcrie enunțul din care afli unde depune fluturele ouăle.', a: 'Mai întâi, fluturele femelă depune ouă pe frunze.' },
    gaps: [['Omida mănâncă frunze și crește {_}.', 'repede'], ['Din crisalidă iese un fluture cu aripi {_}.', 'colorate'], ['Fluturii zboară din floare în {_}.', 'floare']],
  },
  {
    title: 'Luna',
    paragraphs: [
      'Luna se învârte în jurul Pământului. Ea nu are lumină a ei. O vedem strălucind noaptea fiindcă este luminată de Soare.',
      'Luna nu arată mereu la fel. Uneori o vedem rotundă, ca un disc, alteori ca o seceră subțire. Pe Lună nu există aer, râuri sau plante. Primii oameni care au pășit pe Lună au ajuns acolo cu o navă spațială, acum mai bine de cincizeci de ani.',
    ],
    tf: [['Luna are lumină a ei.', false], ['Luna se învârte în jurul Pământului.', true], ['Pe Lună cresc plante.', false], ['Oamenii au ajuns pe Lună cu o navă spațială.', true]],
    questions: [{ q: 'De ce vedem Luna strălucind noaptea?', a: 'Pentru că este luminată de Soare.' }, { q: 'Ce nu există pe Lună?', a: 'Pe Lună nu există aer, râuri sau plante.' }],
    find: { q: 'Transcrie enunțul din care afli cum poate arăta Luna.', a: 'Uneori o vedem rotundă, ca un disc, alteori ca o seceră subțire.' },
    gaps: [['Luna se învârte în jurul {_}.', 'Pământului'], ['Luna este luminată de {_}.', 'Soare'], ['Uneori o vedem ca o {_} subțire.', 'seceră']],
  },
  {
    title: 'Castorul',
    paragraphs: [
      'Castorul este un animal care trăiește pe malul râurilor. Are blana deasă și maronie, iar coada lui este lată și turtită, ca o lopată. Este un înotător foarte bun.',
      'Castorul are dinți puternici, cu care roade trunchiurile copacilor. Din crengi, pietre și mâl, construiește baraje pe râu. În spatele barajului, apa se adună ca într-un lac, iar acolo castorul își face casa.',
    ],
    tf: [['Castorul trăiește pe malul râurilor.', true], ['Coada castorului este subțire și lungă.', false], ['Castorul roade copacii cu dinții.', true], ['Castorul își face casa într-o scorbură.', false]],
    questions: [{ q: 'Cum este coada castorului?', a: 'Coada castorului este lată și turtită, ca o lopată.' }, { q: 'Din ce construiește castorul barajele?', a: 'Din crengi, pietre și mâl.' }],
    find: { q: 'Transcrie enunțul din care afli cum este blana castorului.', a: 'Are blana deasă și maronie, iar coada lui este lată și turtită, ca o lopată.' },
    gaps: [['Castorul este un {_} foarte bun.', 'înotător'], ['Castorul are dinți {_}.', 'puternici'], ['În spatele barajului, apa se adună ca într-un {_}.', 'lac']],
  },
];

/** Short fragments: from a story (literary) or giving facts (not literary). */
export const LITERARY: string[] = [
  'A fost odată un iepuraș care nu voia niciodată să doarmă.',
  'Vântul i-a șoptit frunzei: „Hai cu mine în lume!”',
  'Ursulețul Morocănosu s-a trezit supărat pe toată lumea.',
  'Într-o zi, o furnică mică a pornit să caute o boabă de grâu.',
  'Luna i-a zâmbit fetiței de după un nor pufos.',
  'Cățelul Azor visa în fiecare noapte că zboară.',
  'Melcul a pornit spre lac și a ajuns abia după o săptămână.',
  'Fulgii de zăpadă dansau și râdeau în aer.',
  'Bunica-Ploaie a bătut încet în geamul copiilor.',
  'Ariciul Ghimpișor își căuta prieteni prin pădure.',
  'Ghiocelul și-a scos căpșorul de sub zăpadă și a strănutat.',
  'Un pisoi curajos a plecat să vadă unde se termină drumul.',
];
export const NONLITERARY: string[] = [
  'Iepurele are urechi lungi și se hrănește cu plante.',
  'Programul bibliotecii: luni – vineri, de la ora 8 la ora 16.',
  'Se amestecă făina cu laptele și cu două ouă.',
  'Apa îngheață când este foarte frig.',
  'Pinguinii trăiesc în ținuturile reci din sudul Pământului.',
  'Biletul costă 5 lei pentru copii.',
  'Albinele fac mierea din nectarul florilor.',
  'Spectacolul începe la ora 17, în sala mare.',
  'Un an are douăsprezece luni.',
  'Trenul pleacă din gară la ora 9 și 15 minute.',
  'Morcovul este o rădăcină bogată în vitamine.',
  'Toamna, frunzele multor copaci se îngălbenesc și cad.',
];

// ───────────────────────── poems ─────────────────────────

export interface Poem {
  title: string;
  stanzas: [string[], string[]];
  /** The rhyming words at the ends of the lines (each pair in one stanza). */
  rhymes: [string, string][];
  /** What the poem is about (first), and two things it is not about. */
  about: [string, string, string];
  /** A word of the poem and a word that tells what it is like, as in the poem. */
  traits: [string, string][];
  tf: [string, boolean][];
}


/** Ten poems written for these sheets: the second and the fourth line of each stanza rhyme. */
export const POEMS: Poem[] = [
  {
    title: 'Toamna darnică',
    stanzas: [
      ['Vine toamna pe cărare,', 'Cu-n coș plin de mere coapte,', 'Frunze galbene și roșii', 'Cad încet din zi în noapte.'],
      ['Struguri dulci are-n cămară,', 'Nuci și pere aurii.', 'Toamnă bună, mulțumim', 'Pentru tot, de la copii!'],
    ],
    rhymes: [['coapte', 'noapte'], ['aurii', 'copii']],
    about: ['toamna și darurile ei', 'o zi de iarnă', 'o vacanță la mare'],
    traits: [['mere', 'coapte'], ['frunze', 'galbene']],
    tf: [['Toamna vine cu un coș de mere.', true], ['Frunzele cad repede, dintr-odată.', false], ['În cămară sunt struguri dulci.', true]],
  },
  {
    title: 'Fulgul',
    stanzas: [
      ['Ninge liniștit afară,', 'Fulgii cad încet, încet,', 'Se așază pe căciulă', 'Și pe nasul meu cochet.'],
      ['Prind un fulg în palma mică:', 'Albă stea, ușoară, fină.', 'Se topește-ndată-n palmă,', 'Picătură cristalină.'],
    ],
    rhymes: [['încet', 'cochet'], ['fină', 'cristalină']],
    about: ['fulgii de zăpadă', 'florile de primăvară', 'o zi la mare'],
    traits: [['stea', 'albă'], ['palma', 'mică']],
    tf: [['Fulgii cad încet.', true], ['Fulgul nu se topește în palmă.', false], ['Copilul prinde un fulg în palmă.', true]],
  },
  {
    title: 'A sosit primăvara',
    stanzas: [
      ['A sosit iar primăvara,', 'Florile au răsărit,', 'Rândunica-n zbor ne spune', 'Că e totul înflorit.'],
      ['Muguri verzi pe ramuri cresc,', 'Iarba-i moale, verde, deasă,', 'Iar copiii, puși pe joacă,', 'Ies cu zâmbete din casă.'],
    ],
    rhymes: [['răsărit', 'înflorit'], ['deasă', 'casă']],
    about: ['venirea primăverii', 'căderea frunzelor', 'iarna la munte'],
    traits: [['muguri', 'verzi'], ['iarba', 'moale']],
    tf: [['Florile au răsărit.', true], ['Copiii stau în casă.', false], ['Iarba este deasă.', true]],
  },
  {
    title: 'Vara la mare',
    stanzas: [
      ['Soarele pe cer zâmbește,', 'Marea-i caldă și albastră,', 'Construim castele mari', 'Lângă umbreluța noastră.'],
      ['Valurile vin și pleacă,', 'Adunăm scoici, mii și mii,', 'Toată ziua ne jucăm:', 'Vara-i vremea de copii!'],
    ],
    rhymes: [['albastră', 'noastră'], ['mii', 'copii']],
    about: ['o zi de vară la mare', 'o zi de școală', 'o seară de iarnă'],
    traits: [['castele', 'mari'], ['marea', 'caldă']],
    tf: [['Marea este rece.', false], ['Copiii construiesc castele.', true], ['Valurile vin și pleacă.', true]],
  },
  {
    title: 'Pisica mea',
    stanzas: [
      ['Pisicuța mea pufoasă,', 'Cu ochi verzi și blană sură,', 'Doarme lângă sobă-ntruna', 'Și se linge pe la gură.'],
      ['Când zărește-un ghem de lână,', 'Sare iute, îl pândește,', 'Prinde ghemul cu lăbuța', 'Și apoi se odihnește.'],
    ],
    rhymes: [['sură', 'gură'], ['pândește', 'odihnește']],
    about: ['o pisică jucăușă', 'un câine de pază', 'o pasăre călătoare'],
    traits: [['pisicuța', 'pufoasă'], ['ochi', 'verzi']],
    tf: [['Pisica are ochi albaștri.', false], ['Pisica doarme lângă sobă.', true], ['Pisica prinde ghemul cu lăbuța.', true]],
  },
  {
    title: 'Ghiozdanul meu',
    stanzas: [
      ['Noul meu ghiozdan, frumos,', 'Are cărți și un penar,', 'Gumă albă, riglă dreaptă', 'Și creioane-n buzunar.'],
      ['Dimineața-l iau în spate,', 'Merg cu el, cu drag, la carte,', 'Calc pe frunze, fluier vesel:', 'Nu e școala mea departe.'],
    ],
    rhymes: [['penar', 'buzunar'], ['carte', 'departe']],
    about: ['ghiozdanul și drumul spre școală', 'o zi la mare', 'bradul de Crăciun'],
    traits: [['ghiozdan', 'nou'], ['gumă', 'albă']],
    tf: [['Ghiozdanul este vechi.', false], ['În ghiozdan este un penar.', true], ['Școala este foarte departe.', false]],
  },
  {
    title: 'Bradul de Crăciun',
    stanzas: [
      ['În sufragerie, bradul', 'Poartă globuri colorate,', 'Are crengi verzi și pufoase', 'Și steluțe argintate.'],
      ['Sub el stau cutii cu fundă,', 'Daruri de la Moș Crăciun,', 'Noi cântăm colinde dragi', 'Ne urăm un an mai bun.'],
    ],
    rhymes: [['colorate', 'argintate'], ['Crăciun', 'bun']],
    about: ['bradul de Crăciun', 'o zi de vară', 'o grădină cu legume'],
    traits: [['crengi', 'verzi'], ['colinde', 'dragi']],
    tf: [['Bradul este în sufragerie.', true], ['Sub brad sunt cutii cu fundă.', true], ['Copiii plâng lângă brad.', false]],
  },
  {
    title: 'Ploaia',
    stanzas: [
      ['Picături mărunte cad,', 'Ploaia bate în ferești,', 'Bate-ncet, apoi mai tare,', 'Parcă-mi spune noi povești.'],
      ['Florile beau apă rece,', 'Melcul iese la plimbare,', 'Iar când ploaia se oprește,', 'Curcubeul sus apare.'],
    ],
    rhymes: [['ferești', 'povești'], ['plimbare', 'apare']],
    about: ['ploaia', 'zăpada', 'o zi de școală'],
    traits: [['picături', 'mărunte'], ['apă', 'rece']],
    tf: [['Ploaia bate în ferești.', true], ['Melcul se ascunde în căsuță.', false], ['După ploaie apare curcubeul.', true]],
  },
  {
    title: 'Grădina bunicului',
    stanzas: [
      ['În grădină, la bunicul,', 'Cresc și roșii, și ardei,', 'Udă straturile lungi', 'Și se bucură de ei.'],
      ['Stropitoarea mea e mică,', 'Ud și eu, pe rând, pe rând,', 'Iar bunicul îmi zâmbește:', '„Harnic ești!” îmi spune blând.'],
    ],
    rhymes: [['ardei', 'ei'], ['rând', 'blând']],
    about: ['bunicul și grădina lui', 'o excursie la munte', 'iarna în pădure'],
    traits: [['straturile', 'lungi'], ['stropitoarea', 'mică']],
    tf: [['În grădină sunt roșii și ardei.', true], ['Copilul udă cu o stropitoare mare.', false], ['Bunicul îi spune copilului că este harnic.', true]],
  },
  {
    title: 'Cățelul meu',
    stanzas: [
      ['Am acasă un cățel,', 'Are blana ca de nea,', 'Latră vesel când mă vede', 'Și se joacă-n curtea mea.'],
      ['Îi arunc o minge mică,', 'Fuge după ea voios,', 'Mi-o aduce și-l mângâi', 'Pe cățelul credincios.'],
    ],
    rhymes: [['nea', 'mea'], ['voios', 'credincios']],
    about: ['un cățel jucăuș', 'o pisică leneșă', 'o zi de școală'],
    traits: [['cățelul', 'credincios'], ['minge', 'mică']],
    tf: [['Cățelul latră vesel.', true], ['Cățelul are blana neagră.', false], ['Cățelul aduce mingea înapoi.', true]],
  },
];

/** Words that rhyme, two by two (the rhyme heard from the stressed vowel on). */
export const RHYME_PAIRS: [string, string][] = [
  ['soare', 'floare'], ['carte', 'departe'], ['vânt', 'pământ'], ['zăpadă', 'grămadă'], ['stea', 'mea'], ['lună', 'bună'],
  ['nor', 'zbor'], ['cățel', 'purcel'], ['pisică', 'furnică'], ['munte', 'punte'], ['școală', 'goală'], ['mic', 'nimic'],
  ['ger', 'cer'], ['vară', 'afară'], ['toamnă', 'doamnă'], ['lac', 'rac'], ['pom', 'om'], ['pădure', 'mure'],
  ['iepuraș', 'oraș'], ['bunică', 'mică'], ['ploaie', 'bălaie'], ['grădină', 'lumină'],
];

// ───────────────────────── dialogues ─────────────────────────

export interface Dialogue {
  title: string;
  /** The two speakers, as the questions name them. */
  speakers: [string, string];
  /**
   * The lines: `s` the speaker (null: the narrator). The marks a pupil puts back (c2punct:1) are in [brackets]: the dialogue
   * dash, the colon before the words of someone, the comma of the one called by name or of an enumeration, the full stop,
   * the question mark, the exclamation mark.
   */
  lines: { s: string | null; t: string }[];
  /** Two questions on the dialogue, with their answers. */
  qa: { q: string; a: string }[];
}

export const DIALOGUES: Dialogue[] = [
  {
    title: 'La bibliotecă',
    speakers: ['Ana', 'doamna bibliotecară'],
    lines: [
      { s: null, t: 'Ana intră în biblioteca școlii și spune[:]' },
      { s: 'Ana', t: '[—] Bună ziua[,] doamnă bibliotecară[!]' },
      { s: 'doamna bibliotecară', t: '[—] Bună ziua[,] Ana[!] Cu ce te pot ajuta[?]' },
      { s: 'Ana', t: '[—] Aș vrea o carte cu povești despre animale[.]' },
      { s: 'doamna bibliotecară', t: '[—] Uite una despre un arici[.] Îți place[?]' },
      { s: 'Ana', t: '[—] Îmi place mult[!] Vă mulțumesc[!]' },
    ],
    qa: [{ q: 'Unde are loc dialogul?', a: 'Dialogul are loc în biblioteca școlii.' }, { q: 'Ce carte vrea Ana?', a: 'Ana vrea o carte cu povești despre animale.' }],
  },
  {
    title: 'În parc',
    speakers: ['Mihai', 'Radu'],
    lines: [
      { s: null, t: 'Mihai îl vede pe Radu în parc și îl strigă[:]' },
      { s: 'Mihai', t: '[—] Radu[,] vii să jucăm fotbal[?]' },
      { s: 'Radu', t: '[—] Vin[!] De ce avem nevoie[?]' },
      { s: 'Mihai', t: '[—] Avem minge[,] apă și o porțiță[.]' },
      { s: 'Radu', t: '[—] Atunci hai să-i chemăm și pe Luca[,] pe Tudor și pe Vlad[!]' },
      { s: 'Mihai', t: '[—] Bună idee[!] Mergem la ei acum[.]' },
    ],
    qa: [{ q: 'Ce vor să joace băieții?', a: 'Băieții vor să joace fotbal.' }, { q: 'Pe cine vor să cheme la joc?', a: 'Pe Luca, pe Tudor și pe Vlad.' }],
  },
  {
    title: 'La piață',
    speakers: ['Ioana', 'mama'],
    lines: [
      { s: null, t: 'Sâmbătă dimineață, Ioana merge cu mama la piață. Fetița întreabă[:]' },
      { s: 'Ioana', t: '[—] Mamă[,] ce cumpărăm azi[?]' },
      { s: 'mama', t: '[—] Cumpărăm mere[,] pere[,] cartofi și ceapă[.]' },
      { s: 'Ioana', t: '[—] Pot să aleg eu merele[?]' },
      { s: 'mama', t: '[—] Sigur că poți[!] Alege-le pe cele roșii[.]' },
      { s: 'Ioana', t: '[—] Uite[,] mamă[,] acestea sunt cele mai frumoase[!]' },
    ],
    qa: [{ q: 'Când merg Ioana și mama la piață?', a: 'Sâmbătă dimineață.' }, { q: 'Ce fructe alege Ioana?', a: 'Ioana alege merele.' }],
  },
  {
    title: 'La telefon',
    speakers: ['Luca', 'bunica'],
    lines: [
      { s: null, t: 'Luca o sună pe bunica lui și îi spune[:]' },
      { s: 'Luca', t: '[—] Bună seara[,] bunico[!] Ce faci[?]' },
      { s: 'bunica', t: '[—] Bună seara[,] dragul meu[!] Fac plăcintă cu mere[.]' },
      { s: 'Luca', t: '[—] Pot să vin mâine la tine[?]' },
      { s: 'bunica', t: '[—] Te aștept cu drag[!] Adu-ți și cartea de povești[.]' },
      { s: 'Luca', t: '[—] O aduc[!] Noapte bună[,] bunico[!]' },
    ],
    qa: [{ q: 'Ce face bunica?', a: 'Bunica face plăcintă cu mere.' }, { q: 'Ce trebuie să aducă Luca?', a: 'Luca trebuie să aducă cartea de povești.' }],
  },
  {
    title: 'La doctor',
    speakers: ['Sofia', 'doamna doctor'],
    lines: [
      { s: null, t: 'Sofia intră în cabinet împreună cu tata. Doamna doctor o întreabă[:]' },
      { s: 'doamna doctor', t: '[—] Ce te doare[,] Sofia[?]' },
      { s: 'Sofia', t: '[—] Mă doare gâtul și am tușit toată noaptea[.]' },
      { s: 'doamna doctor', t: '[—] Deschide gura și spune „aaa”[!]' },
      { s: 'Sofia', t: '[—] Aaa[!] E grav[?]' },
      { s: 'doamna doctor', t: '[—] Nu e grav[.] Bei ceai cald[,] te odihnești și te faci bine[.]' },
    ],
    qa: [{ q: 'Cu cine a venit Sofia la doctor?', a: 'Sofia a venit cu tata.' }, { q: 'Ce o doare pe Sofia?', a: 'Pe Sofia o doare gâtul.' }],
  },
  {
    title: 'Penarul pierdut',
    speakers: ['Tudor', 'Eva'],
    lines: [
      { s: null, t: 'În pauză, Tudor își caută penarul. El o întreabă pe colega lui[:]' },
      { s: 'Tudor', t: '[—] Eva[,] ai văzut penarul meu verde[?]' },
      { s: 'Eva', t: '[—] Nu l-am văzut[.] Unde l-ai pus ultima dată[?]' },
      { s: 'Tudor', t: '[—] Pe bancă[,] lângă caietul de matematică[.]' },
      { s: 'Eva', t: '[—] Uite-l[!] A căzut sub scaun[.]' },
      { s: 'Tudor', t: '[—] Mulțumesc[,] Eva[!] Ești o colegă bună[!]' },
    ],
    qa: [{ q: 'Ce culoare are penarul lui Tudor?', a: 'Penarul lui Tudor este verde.' }, { q: 'Unde era penarul?', a: 'Penarul căzuse sub scaun.' }],
  },
  {
    title: 'Pregătiri de excursie',
    speakers: ['Maria', 'tata'],
    lines: [
      { s: null, t: 'Seara, înainte de excursie, Maria își face rucsacul. Tata o întreabă[:]' },
      { s: 'tata', t: '[—] Ai pus tot ce îți trebuie[,] Maria[?]' },
      { s: 'Maria', t: '[—] Am pus apă[,] un sandviș[,] două mere și o pelerină[.]' },
      { s: 'tata', t: '[—] De ce iei pelerina[?]' },
      { s: 'Maria', t: '[—] Pentru că la munte poate să plouă[!]' },
      { s: 'tata', t: '[—] Bravo, ești pregătită[!] Acum la culcare[!]' },
    ],
    qa: [{ q: 'Unde merge Maria în excursie?', a: 'Maria merge în excursie la munte.' }, { q: 'De ce ia Maria pelerina?', a: 'Pentru că la munte poate să plouă.' }],
  },
  {
    title: 'La grădina zoologică',
    speakers: ['Andrei', 'Clara'],
    lines: [
      { s: null, t: 'Andrei și sora lui, Clara, se plimbă prin grădina zoologică. Andrei strigă[:]' },
      { s: 'Andrei', t: '[—] Clara[,] uite girafa[!]' },
      { s: 'Clara', t: '[—] Ce gât lung are[!] Ce mănâncă[?]' },
      { s: 'Andrei', t: '[—] Mănâncă frunze din vârful copacilor[.]' },
      { s: 'Clara', t: '[—] Hai să vedem și leii[,] zebrele și maimuțele[!]' },
      { s: 'Andrei', t: '[—] Mergem[!] Dar întâi le facem o poză girafelor[.]' },
    ],
    qa: [{ q: 'Ce animal vede întâi Andrei?', a: 'Andrei vede întâi girafa.' }, { q: 'Ce mănâncă girafa?', a: 'Girafa mănâncă frunze din vârful copacilor.' }],
  },
  {
    title: 'Invitația Biancăi',
    speakers: ['Bianca', 'Cosmin'],
    lines: [
      { s: null, t: 'Bianca îl întâlnește pe Cosmin în curtea școlii și îi spune[:]' },
      { s: 'Bianca', t: '[—] Cosmin[,] sâmbătă îmi serbez ziua[!] Vii[?]' },
      { s: 'Cosmin', t: '[—] Sigur că vin[!] La ce oră[?]' },
      { s: 'Bianca', t: '[—] La ora patru[,] la mine acasă[.]' },
      { s: 'Cosmin', t: '[—] Ce jocuri vom face[?]' },
      { s: 'Bianca', t: '[—] Vom juca șotron[,] de-a v-ați ascunselea și leapșa[!]' },
    ],
    qa: [{ q: 'Când își serbează Bianca ziua?', a: 'Bianca își serbează ziua sâmbătă.' }, { q: 'La ce oră începe petrecerea?', a: 'Petrecerea începe la ora patru.' }],
  },
  {
    title: 'Vecina și cățelul',
    speakers: ['Victor', 'vecina'],
    lines: [
      { s: null, t: 'Victor găsește un cățel pe scara blocului. Sună la ușa vecinei și o întreabă[:]' },
      { s: 'Victor', t: '[—] Bună ziua[,] doamnă[!] Este cățelul dumneavoastră[?]' },
      { s: 'vecina', t: '[—] Da[!] Îl caut de o oră[.] Unde l-ai găsit[?]' },
      { s: 'Victor', t: '[—] Era pe scară[,] lângă cutiile poștale[.]' },
      { s: 'vecina', t: '[—] Îți mulțumesc din suflet[,] Victor[!]' },
      { s: 'Victor', t: '[—] Cu plăcere[!] La revedere[!]' },
    ],
    qa: [{ q: 'Unde a găsit Victor cățelul?', a: 'Pe scara blocului, lângă cutiile poștale.' }, { q: 'De cât timp își căuta vecina cățelul?', a: 'Vecina își căuta cățelul de o oră.' }],
  },
];

/** A line of a dialogue as printed (the marks in place). */
export const plainLine = (t: string) => t.replace(/[[\]]/g, '');
/** The marks a pupil puts back, in order. */
export const lineMarks = (t: string) => [...t.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]);
