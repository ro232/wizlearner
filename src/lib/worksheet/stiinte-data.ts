/**
 * The pools of the science sheets (stiinte-sets.ts lists them, stiinte-pages.ts draws them). Every fact was checked one by one
 * for a child of 6–8, and each pool keeps only what has one answer without arguing:
 *
 * - push and pull: no door that can go either way, no thing that is both pushed and pulled in the same sentence; the sentences
 *   never say the answer („împing”, „trag”);
 * - shape and movement: what changes shape when pressed (the sponge, the balloon, the plasticine) and what breaks when pulled
 *   hard (paper, a dry leaf, a biscuit); nothing that does both;
 * - falling: the pairs are a small compact thing and a light spread one (the apple and the feather, the crumpled and the
 *   flat sheet), the first always falls first in air;
 * - magnets: only things plainly of iron or steel (paper clip, nail, needle, safety pin, screw, the old iron key, the
 *   anchor) and things with no iron at all; never a coin (copper, aluminium, steel alike), a spoon (stainless steel is often
 *   not attracted), scissors or a pencil sharpener (made of two things);
 * - electricity: the appliances that need it are plain (the television, the printer, the fridge), the things that do not are
 *   plain (the book, the candle, the drum); no bicycle or scooter (electric ones exist), no clock that may be wound;
 *   battery or socket: the remote control and the wristwatch, the television and the washing machine; every sheet has
 *   rules of safety, and no sentence tells a child to try anything with the mains: circuits are made with a battery, with
 *   an adult;
 * - conductors: metal things (the coin conducts, as every metal) and things with no metal; never the pencil (its graphite
 *   conducts a little), never a wet thing;
 * - sounds: loud and quiet are things everyone hears so (the siren, the whisper); high and low are pairs a child knows
 *   (the bird and the bear, the violin and the big drum);
 * - relief: the forms of the programme of clasa a II-a (munți, dealuri, câmpii) and the waters of CP (râu, lac, mare);
 * - health: no numbers of a diet, no medicine taken alone; the doctor, the parent, the vaccine as the programme names
 *   prevention; the child is never named;
 * - the skeleton: „are oase” / „nu are oase” (the insects, the crab and the snail have a hard cover, not bones); breathing:
 *   the dolphin and the whale with lungs, the fish, the octopus and the crab with gills; legs: no butterfly (some show only
 *   four), no crab (are the claws legs?), no snail.
 *
 * Pictures are Twemoji (quoted here, so scripts/build-hint-icons.mjs draws them into icons.json); „#name” is a drawing of
 * stiinte-draw.ts (a nail, a wooden spoon, a remote control …), for things no emoji shows exactly. A third field is a tag:
 * things with the same tag never share a page.
 */

/** A picture (an emoji, or „#name” for a drawing) and its name as printed. */
export type Named = readonly [string, string, string?];
/** A picture, a sentence, and whether it is true (or right). */
export type Judged = readonly [string, string, boolean];
/** A sentence and whether it is true. */
export type Fact = readonly [string, boolean];
/** A picture, a sentence with „…”, the right word, the wrong word. */
export type Ask = readonly [string, string, string, string];
/** Two pictures: the one that is the answer to the question of the pool, then the other. */
export type Pair = readonly [Named, Named];

// ───────────────────────── forțe și mișcare (CP, I) ─────────────────────────

export const PUSH: Named[] = [
  ['🛒', 'Duc căruciorul de cumpărături în fața mea.'],
  ['⚽', 'Lovesc mingea cu piciorul.'],
  ['🎳', 'Rostogolesc bila spre popice.'],
  ['⛵', 'Vântul suflă în pânza bărcii.'],
  ['🛴', 'Dau din picior în pământ ca să meargă trotineta.'],
  ['🥏', 'Arunc discul zburător departe.'],
  ['📱', 'Apăs butonul telefonului.'],
  ['🛷', 'Colegul stă în sanie, iar eu o duc din spate.'],
  ['🥁', 'Bat toba cu bețele.'],
];
export const PULL: Named[] = [
  ['🛷', 'Duc sania după mine, de sfoară.'],
  ['🪁', 'Țin bine sfoara zmeului.'],
  ['🥕', 'Scot morcovul din pământ.'],
  ['🪣', 'Scot găleata din fântână, cu frânghia.'],
  ['🧳', 'Valiza pe roți vine după mine.'],
  ['🚜', 'Tractorul duce remorca după el.'],
  ['🐴', 'Calul duce căruța după el.'],
  ['🧦', 'Îmi pun șoseta în picior.'],
  ['🎒', 'Scot caietul din ghiozdan.'],
  ['🚪', 'Deschid ușa spre mine, de clanță.'],
];
export const FORCE_FACTS: Fact[] = [
  ['Dacă împing mingea, ea pornește.', true],
  ['O mașinuță oprită pornește singură, dacă nimeni nu o atinge.', false],
  ['Dacă împing mai tare mingea, ea merge mai departe.', true],
  ['Când trag sania, ea vine spre mine.', true],
  ['Când împing căruciorul, el se depărtează de mine.', true],
  ['Dacă prind mingea, ea se oprește.', true],
  ['Când trag de o frânghie, frânghia se depărtează de mine.', false],
  ['Mingea lovită ușor merge mai departe decât mingea lovită tare.', false],
  ['Vântul poate împinge o barcă cu pânze.', true],
];

/** What the force does to the shape: 0 it changes shape (se deformează), 1 it breaks. */
export const SHAPE_ROWS: (readonly [string, string, 0 | 1])[] = [
  ['🧽', 'Strâng buretele în mână.', 0],
  ['🎈', 'Apăs ușor cu degetul balonul umflat.', 0],
  ['🧸', 'Strâng ursulețul de pluș în brațe.', 0],
  ['🛏️', 'Mă așez pe saltea.', 0],
  ['🍞', 'Apăs cu degetul felia de pâine moale.', 0],
  ['#clay', 'Apăs bila de plastilină.', 0],
  ['📄', 'Trag tare de foaia de hârtie, din două părți.', 1],
  ['🧻', 'Trag tare de hârtia igienică.', 1],
  ['🍂', 'Strâng în pumn o frunză uscată.', 1],
  ['🍪', 'Apăs tare pe un biscuit.', 1],
  ['📰', 'Trag tare de ziar, din două părți.', 1],
];
export const SHAPE_WORDS = ['își schimbă forma', 'se rupe'] as const;

/** What the force does to the movement: 0 it starts moving, 1 it stops. */
export const MOTION_ROWS: (readonly [string, string, 0 | 1])[] = [
  ['⚽', 'Lovesc mingea care stă pe iarbă.', 0],
  ['🥅', 'Mingea intră în plasa porții.', 1],
  ['🚲', 'Apăs frâna bicicletei.', 1],
  ['🛴', 'Dau din picior pe trotineta oprită.', 0],
  ['🛒', 'Împing căruciorul care stătea pe loc.', 0],
  ['🛷', 'Sania intră într-un troian de zăpadă.', 1],
  ['⛵', 'Vântul începe să sufle în pânza bărcii.', 0],
  ['🚗', 'Mașinuța de jucărie se lovește de perete.', 1],
  ['🪁', 'Vântul ridică zmeul de pe iarbă.', 0],
  ['🚦', 'Mașina frânează la semaforul roșu.', 1],
];
export const MOTION_WORDS = ['pornește', 'se oprește'] as const;

/** Which falls faster in air: the first. */
export const FALL_PAIRS: Pair[] = [
  [['🍎', 'mărul'], ['🪶', 'pana']],
  [['⚽', 'mingea'], ['🍃', 'frunza']],
  [['🪨', 'piatra'], ['🪂', 'parașuta']],
  [['🔑', 'cheia'], ['❄️', 'fulgul de nea']],
  [['#paper-ball', 'foaia mototolită'], ['#paper-flat', 'foaia întinsă']],
  [['🌰', 'castana'], ['🍂', 'frunza uscată']],
  [['🥄', 'lingurița'], ['🎈', 'balonul umflat']],
];
export const FALL_FACTS: Fact[] = [
  ['Dacă scap mingea, ea cade în jos, spre pământ.', true],
  ['Mărul copt se desprinde din pom și cade pe pământ.', true],
  ['O piatră aruncată în sus se întoarce pe pământ.', true],
  ['Dacă îi dau drumul, creionul rămâne în aer.', false],
  ['Pământul atrage spre el lucrurile din jurul lui.', true],
  ['Toamna, frunzele uscate cad din copaci.', true],
  ['Ploaia cade de pe pământ spre nori.', false],
  ['Fulgii de zăpadă cad încet, plutind prin aer.', true],
  ['Dacă sar în sus, rămân sus, în aer.', false],
  ['Aerul încetinește căderea frunzelor și a penelor.', true],
];

// ───────────────────────── magneții (II) ─────────────────────────

export const ATTRACTED: Named[] = [
  ['📎', 'agrafa'],
  ['#nail', 'cuiul'],
  ['🪡', 'acul de cusut'],
  ['🧷', 'acul de siguranță'],
  ['🔩', 'șurubul cu piulița'],
  ['🗝️', 'cheia veche de fier'],
  ['⚓', 'ancora de fier'],
];
export const NOT_ATTRACTED: Named[] = [
  ['✏️', 'creionul'],
  ['📄', 'foaia de hârtie'],
  ['🪶', 'pana'],
  ['🧶', 'ghemul de lână'],
  ['🍃', 'frunza'],
  ['🧸', 'ursulețul de pluș'],
  ['🧽', 'buretele'],
  ['🎈', 'balonul'],
  ['🪵', 'bucata de lemn'],
  ['🧦', 'șoseta'],
  ['📕', 'cartea'],
  ['#wood-spoon', 'lingura de lemn'],
  ['🍎', 'mărul'],
];
export const MAGNET_FACTS: Fact[] = [
  ['Magnetul atrage obiectele din fier.', true],
  ['Magnetul atrage toate obiectele.', false],
  ['Magnetul atrage hârtia și lemnul.', false],
  ['Magnetul poate atrage o agrafă și printr-o foaie de hârtie.', true],
  ['Magnetul atrage o agrafă doar dacă o atinge.', false],
  ['Magnetul nu atrage obiectele de plastic.', true],
  ['Un magnet are doi poli: polul nord și polul sud.', true],
  ['Un magnet puternic atrage de mai departe decât unul slab.', true],
  ['Cu un magnet poți strânge acele căzute pe covor.', true],
];
/** Two plans of work (II 4.1 „Descrierea unui plan de lucru”), in their order. */
export const MAGNET_PLANS: { title: string; steps: Named[] }[] = [
  {
    title: 'Ce atrage magnetul?',
    steps: [['🧺', 'Adun câteva obiecte din clasă.'], ['🤔', 'Ghicesc ce va atrage magnetul.'], ['🧲', 'Apropii magnetul de fiecare obiect.'], ['📝', 'Scriu în tabel ce a fost atras.']],
  },
  {
    title: 'Atrage magnetul prin hârtie?',
    steps: [['📎', 'Pun o agrafă pe masă.'], ['📄', 'Acopăr agrafa cu o foaie de hârtie.'], ['🧲', 'Țin magnetul deasupra foii.'], ['📝', 'Scriu dacă agrafa a venit spre magnet.']],
  },
];
export const POLE_ROWS: Ask[] = [
  ['', 'Polul nord și polul sud …', 'se atrag', 'se resping'],
  ['', 'Doi poli nord …', 'se resping', 'se atrag'],
  ['', 'Doi poli sud …', 'se resping', 'se atrag'],
  ['', 'Un magnet are … poli.', 'doi', 'patru'],
  ['', 'Polii de același fel …', 'se resping', 'se atrag'],
  ['', 'Polii diferiți …', 'se atrag', 'se resping'],
  ['', 'Magnetul atrage cel mai tare la …', 'poli', 'mijloc'],
  ['', 'Polul nord al unui magnet atrage polul … al altui magnet.', 'sud', 'nord'],
];

// ───────────────────────── electricitatea (CP, I, II) ─────────────────────────

export const ELECTRIC: Named[] = [
  ['💡', 'becul'],
  ['📺', 'televizorul'],
  ['💻', 'laptopul'],
  ['📱', 'telefonul'],
  ['🔦', 'lanterna'],
  ['🚦', 'semaforul'],
  ['📻', 'radioul'],
  ['🖨️', 'imprimanta'],
  ['📷', 'aparatul foto'],
  ['#fridge', 'frigiderul'],
  ['#washer', 'mașina de spălat'],
];
export const NOT_ELECTRIC: Named[] = [
  ['📖', 'cartea'],
  ['🕯️', 'lumânarea'],
  ['✂️', 'foarfeca'],
  ['🧸', 'ursulețul'],
  ['🪁', 'zmeul'],
  ['🧹', 'mătura'],
  ['🥁', 'toba'],
  ['✏️', 'creionul'],
  ['🛷', 'sania'],
  ['⚽', 'mingea'],
  ['🧩', 'puzzle-ul'],
  ['🎒', 'ghiozdanul'],
  ['🖌️', 'pensula'],
];
/** The safety rules of clasa pregătitoare: right or wrong. */
export const SAFETY_CP: Judged[] = [
  ['🔌', 'Nu bag niciodată degetele sau obiecte în priză.', true],
  ['💧', 'Ating aparatele electrice cu mâinile ude.', false],
  ['⚡', 'Dacă văd un fir electric rupt, nu îl ating și chem un adult.', true],
  ['🪁', 'Înalț zmeul departe de stâlpi și de firele electrice.', true],
  ['📺', 'Trag de fir ca să scot ștecherul din priză.', false],
  ['🔌', 'Mă joc cu prelungitorul și cu prizele.', false],
  ['💡', 'Sting lumina când ies din cameră.', true],
  ['📱', 'Las telefonul la încărcat sub pernă.', false],
  ['🙋', 'Cer ajutorul unui adult ca să pornesc un aparat.', true],
  ['🚿', 'Folosesc uscătorul de păr lângă cada plină cu apă.', false],
];
export const BATTERY: Named[] = [
  ['🔦', 'lanterna'],
  ['⌚', 'ceasul de mână'],
  ['📷', 'aparatul foto'],
  ['#remote', 'telecomanda'],
  ['🤖', 'robotul de jucărie'],
];
export const SOCKET: Named[] = [
  ['📺', 'televizorul'],
  ['🖨️', 'imprimanta'],
  ['🖥️', 'calculatorul'],
  ['#fridge', 'frigiderul'],
  ['#washer', 'mașina de spălat'],
];
export const ENERGY_FACTS: Fact[] = [
  ['Soarele ne dă lumină și căldură.', true],
  ['Vântul învârte eolienele, care fac electricitate.', true],
  ['Apa care curge poate face electricitate la hidrocentrală.', true],
  ['Bateria unei lanterne nu se termină niciodată.', false],
  ['Lumânarea dă lumină fără electricitate.', true],
  ['Panourile solare fac electricitate din lumina Soarelui.', true],
  ['Bateriile folosite se aruncă la gunoi, cu resturile de mâncare.', false],
  ['Becul aprins dă lumină și puțină căldură.', true],
  ['Cărbunii și petrolul se ard ca să facă electricitate.', true],
];
/** The safety rules of clasa I: right or wrong. */
export const SAFETY_I: Judged[] = [
  ['🔋', 'Duc bateriile folosite la un punct de colectare.', true],
  ['🔌', 'Nu bag obiecte de metal în priză.', true],
  ['💧', 'Îmi șterg mâinile ude înainte să aprind lumina.', true],
  ['🌩️', 'Pe furtună, mă adăpostesc sub un copac înalt.', false],
  ['🪁', 'Înalț zmeul lângă firele electrice.', false],
  ['🔥', 'Arunc bateriile în foc.', false],
  ['🙋', 'Dacă un aparat scoate scântei, chem imediat un adult.', true],
  ['👅', 'Ling bateria ca să văd dacă mai merge.', false],
];
/** About the circuit of clasa a II-a; `safe` marks the rules of safety (one of them is on every sheet). */
export const CIRCUIT_FACTS: (readonly [string, boolean, boolean?])[] = [
  ['Becul se aprinde doar dacă circuitul este închis.', true],
  ['Într-un circuit deschis, electricitatea nu ajunge la bec.', true],
  ['Întrerupătorul deschide și închide circuitul.', true],
  ['Becul se aprinde chiar dacă un fir nu atinge bateria.', false],
  ['Ca să se aprindă becul, ajunge un singur fir.', false],
  ['Facem circuite doar cu baterii, niciodată cu electricitatea din priză.', true, true],
  ['Pot face un circuit cu firele de la priză.', false, true],
  ['Bateriile nu se pun în gură și nu se aruncă în foc.', true, true],
  ['Lucrez cu bateria și becul doar împreună cu un adult.', true, true],
];
export const CONDUCTORS: Named[] = [
  ['📎', 'agrafa'],
  ['#nail', 'cuiul'],
  ['🔑', 'cheia'],
  ['🥄', 'lingurița de metal'],
  ['🪡', 'acul'],
  ['🔩', 'șurubul'],
  ['🪙', 'moneda'],
];
export const INSULATORS: Named[] = [
  ['📄', 'hârtia'],
  ['🧶', 'ghemul de lână'],
  ['🪵', 'bucata de lemn'],
  ['🧽', 'buretele uscat'],
  ['🎈', 'balonul'],
  ['🪶', 'pana'],
  ['📏', 'rigla de plastic'],
  ['#wood-spoon', 'lingura de lemn'],
  ['🧦', 'șoseta'],
];
/** The sentences of „Conduce electricitatea?”; the third field marks a rule of safety (one of them on every sheet). */
export const CONDUCT_ROWS: (readonly [string, string, string, boolean?])[] = [
  ['Metalele … electricitatea.', 'conduc', 'nu conduc'],
  ['Plasticul … electricitatea.', 'nu conduce', 'conduce'],
  ['Lemnul uscat … electricitatea.', 'nu conduce', 'conduce'],
  ['Cauciucul … electricitatea.', 'nu conduce', 'conduce'],
  ['Firele electrice sunt făcute din …', 'metal', 'hârtie'],
  ['Firele sunt învelite în plastic ca să ne …', 'apere', 'lumineze'],
  ['Apa … electricitatea: nu atingem aparatele cu mâinile ude.', 'conduce', 'nu conduce', true],
  ['Corpul omului … electricitatea: de aceea este periculoasă.', 'conduce', 'nu conduce', true],
];

// ───────────────────────── sunetele (CP, I, II) ─────────────────────────

export const NATURE_SOUNDS: Named[] = [
  ['🌩️', 'tunetul'],
  ['🐝', 'albina'],
  ['🐶', 'câinele'],
  ['🌧️', 'ploaia'],
  ['🐦', 'pasărea'],
  ['🦁', 'leul'],
  ['🐸', 'broasca'],
  ['🌬️', 'vântul'],
  ['🐄', 'vaca'],
];
export const THING_SOUNDS: Named[] = [
  ['🔔', 'clopoțelul'],
  ['🥁', 'toba'],
  ['🎺', 'trompeta'],
  ['🎸', 'chitara'],
  ['🚑', 'ambulanța'],
  ['📱', 'telefonul'],
  ['🚂', 'trenul'],
  ['📢', 'megafonul'],
  ['🎻', 'vioara'],
  ['⏰', 'ceasul deșteptător'],
];
/** How each instrument makes its sound: the way of the instrument; a row offers it and one way of another. */
export const PLAY_WAYS = ['lovești', 'sufli', 'ciupești corzile', 'scuturi', 'freci corzile cu arcușul'] as const;
/** The ways never offered as the wrong one beside a way: a bell is also struck, a violin also plucked, a flute is not bowed. */
export const PLAY_NOT_WITH: Record<(typeof PLAY_WAYS)[number], (typeof PLAY_WAYS)[number][]> = {
  lovești: [],
  sufli: ['freci corzile cu arcușul'],
  'ciupești corzile': ['freci corzile cu arcușul', 'lovești'],
  scuturi: ['lovești'],
  'freci corzile cu arcușul': ['ciupești corzile', 'lovești'],
};
export const PLAY_ROWS: (readonly [string, string, (typeof PLAY_WAYS)[number]])[] = [
  ['🥁', 'Cum cânți la tobă?', 'lovești'],
  ['🎺', 'Cum cânți la trompetă?', 'sufli'],
  ['🎸', 'Cum cânți la chitară?', 'ciupești corzile'],
  ['🔔', 'Cum suni clopoțelul?', 'scuturi'],
  ['🎻', 'Cum cânți la vioară?', 'freci corzile cu arcușul'],
  ['🪈', 'Cum cânți la flaut?', 'sufli'],
];
export const LOUD: Named[] = [
  ['🚑', 'sirena ambulanței', 'siren'],
  ['🚒', 'sirena pompierilor', 'siren'],
  ['🌩️', 'tunetul'],
  ['🦁', 'leul care rage'],
  ['✈️', 'avionul care decolează'],
  ['🚂', 'trenul care trece'],
  ['📢', 'megafonul'],
];
export const QUIET: Named[] = [
  ['🐭', 'șoarecele'],
  ['🍃', 'foșnetul frunzelor'],
  ['🤫', 'șoapta'],
  ['🕒', 'ticăitul ceasului'],
  ['💧', 'picătura de apă'],
  ['🐱', 'pisica care toarce'],
];
/** The higher sound first. */
export const PITCH_PAIRS: Pair[] = [
  [['🐦', 'ciripitul păsării'], ['🐻', 'mormăitul ursului']],
  [['🐭', 'chițăitul șoarecelui'], ['🐄', 'mugetul vacii']],
  [['🎻', 'vioara'], ['🥁', 'toba mare']],
  [['👧', 'vocea unei fetițe'], ['👴', 'vocea bunicului']],
  [['🪈', 'flautul'], ['🚢', 'sirena vaporului']],
  [['🐥', 'piuitul puiului'], ['🦁', 'răgetul leului']],
];
export const SOUND_FACTS_I: Fact[] = [
  ['Sunetul se aude mai încet când suntem mai departe de el.', true],
  ['Sunetul trece prin aer, prin apă și chiar prin perete.', true],
  ['Sunetul apare când ceva vibrează (tremură).', true],
  ['Fulgerul se vede înainte să se audă tunetul.', true],
  ['Muzica foarte tare ne poate răni urechile.', true],
  ['Îmi curăț urechile cu un creion.', false],
  ['Ascult muzica în căști cât mai tare.', false],
  ['Sunetul nu poate trece prin apă.', false],
  ['O tobă lovită nu vibrează.', false],
];
/** From the quietest to the loudest: three groups, a picture never in two. */
export const LOUDNESS: Named[][] = [
  [['🍃', 'foșnetul frunzelor'], ['🤫', 'șoapta'], ['🕒', 'ticăitul ceasului'], ['🐱', 'torsul pisicii']],
  [['🗣️', 'vorbitul obișnuit'], ['🐦', 'cântecul unei păsări']],
  [['✈️', 'avionul care decolează'], ['🌩️', 'tunetul de aproape'], ['🚑', 'sirena ambulanței'], ['🚂', 'trenul care trece']],
];
export const EARS: Judged[] = [
  ['🎧', 'Ascult muzica în căști foarte tare, ore întregi.', false],
  ['👂', 'Când e mult zgomot, îmi acopăr urechile.', true],
  ['✏️', 'Îmi curăț urechile cu creionul.', false],
  ['🙋', 'În clasă vorbim pe rând, fără să strigăm.', true],
  ['📢', 'Strig în urechea colegului.', false],
  ['🧑‍⚕️', 'Dacă mă doare urechea, spun unui adult.', true],
  ['📺', 'Dau televizorul cât mai tare.', false],
];
export const LOUDNESS_FACTS: Fact[] = [
  ['Cu cât lovești toba mai tare, cu atât sunetul este mai tare.', true],
  ['Un sunet se aude tot mai încet când mă depărtez de el.', true],
  ['Șoapta este un sunet tare.', false],
  ['Sunetele foarte tari pot răni urechile.', true],
  ['Dacă bat încet din palme, sunetul este mai tare.', false],
  ['Zgomotul puternic ne obosește și ne încurcă la învățat.', true],
  ['Sunetul nu poate trece prin perete.', false],
];

// ───────────────────────── formele de relief (II) ─────────────────────────

export type ReliefForm = 'munte' | 'deal' | 'câmpie' | 'râu' | 'lac' | 'mare';
export const RELIEF_FORMS: ReliefForm[] = ['munte', 'deal', 'câmpie', 'râu', 'lac', 'mare'];
/** The word written on the drawing. */
export const RELIEF_WORD: Record<ReliefForm, string> = { munte: 'MUNTE', deal: 'DEAL', câmpie: 'CÂMPIE', râu: 'RÂU', lac: 'LAC', mare: 'MARE' };
export const RELIEF_SAY: Record<ReliefForm, string[]> = {
  munte: ['Este foarte înalt, cu vârfuri ascuțite și zăpadă.', 'Pe el cresc brazi, iar iarna se schiază.'],
  deal: ['Este mai jos decât muntele, cu vârful rotunjit.', 'Pe el sunt adesea vii și livezi.'],
  câmpie: ['Este un loc întins și neted, fără înălțimi.', 'Aici cresc lanuri mari de grâu și porumb.'],
  râu: ['Este o apă care curge între două maluri.', 'Apa lui curge de la munte spre câmpie.'],
  lac: ['Este o apă care stă, cu uscat de jur împrejur.', 'Pe malul lui cresc trestii; e mai mic decât marea.'],
  mare: ['Este o apă sărată, foarte întinsă.', 'Pe malul ei sunt plaje cu nisip.'],
};
export const RELIEF_WHERE: Ask[] = [
  ['', 'Grâul și porumbul cresc mai ales la …', 'câmpie', 'munte'],
  ['', 'Iarna, oamenii schiază pe …', 'munte', 'câmpie'],
  ['', 'Viile și livezile sunt adesea pe …', 'dealuri', 'mare'],
  ['', 'Delfinii trăiesc în …', 'mare', 'râu'],
  ['', 'Mai înalt este …', 'muntele', 'dealul'],
  ['', 'Râurile curg de la munte spre …', 'câmpie', 'vârf'],
  ['', 'Dunărea se varsă în …', 'Marea Neagră', 'lacul de munte'],
  ['', 'Apa mării este …', 'sărată', 'dulce'],
];
export const RELIEF_FACTS: Fact[] = [
  ['Munții Carpați sunt în România.', true],
  ['Dealurile sunt mai înalte decât munții.', false],
  ['Câmpia este un loc neted și întins.', true],
  ['Râurile curg de la câmpie spre munte.', false],
  ['Marea Neagră are apă sărată.', true],
  ['Pe vârful muntelui este mai cald decât la câmpie.', false],
  ['Dunărea se varsă în Marea Neagră.', true],
  ['Lacul este o apă înconjurată de uscat.', true],
  ['Pe câmpie sunt vârfuri ascuțite, cu zăpadă.', false],
];

// ───────────────────────── sănătatea (CP, II) ─────────────────────────

export const WASH_YES: Named[] = [
  ['🚽', 'după ce merg la toaletă'],
  ['🍎', 'înainte să mănânc'],
  ['🐕', 'după ce mă joc cu câinele'],
  ['🤧', 'după ce strănut'],
  ['🌱', 'după ce lucrez în grădină'],
  ['🗑️', 'după ce duc gunoiul'],
  ['🏃', 'când vin de afară'],
];
export const WASH_NO: Named[] = [
  ['📺', 'când mă uit la desene'],
  ['👂', 'când ascult o poveste'],
  ['🎤', 'când cânt'],
  ['😴', 'când dorm'],
  ['🌙', 'când mă uit la Lună'],
];
export const WASH_STEPS: Named[] = [
  ['🚰', 'Îmi ud mâinile cu apă.'],
  ['🧼', 'Pun săpun pe mâini.'],
  ['✋', 'Frec bine palmele, degetele și unghiile.'],
  ['💧', 'Clătesc mâinile cu apă.'],
  ['🧻', 'Îmi șterg mâinile cu un șervețel de hârtie.'],
];
export const HYGIENE_CP: Judged[] = [
  ['🪥', 'Mă spăl pe dinți dimineața și seara.', true],
  ['🦷', 'Folosesc periuța de dinți a fratelui.', false],
  ['🤧', 'Strănut în cot sau în șervețel.', true],
  ['✋', 'Strănut în palmă și apoi dau mâna cu colegii.', false],
  ['🍎', 'Spăl fructele înainte să le mănânc.', true],
  ['🧦', 'Port aceleași șosete toată săptămâna.', false],
  ['🚿', 'Fac baie sau duș des.', true],
  ['✂️', 'Îmi tai unghiile cu ajutorul unui adult.', true],
  ['🪮', 'Folosesc pieptenele altui copil.', false],
];
export const HEALTHY: Named[] = [
  ['🥦', 'mănânc legume'],
  ['🍎', 'mănânc fructe'],
  ['🚲', 'merg cu bicicleta'],
  ['🏃', 'alerg în parc'],
  ['⚽', 'joc fotbal cu prietenii'],
  ['🛏️', 'dorm destul noaptea'],
  ['💧', 'beau apă'],
  ['🪥', 'mă spăl pe dinți'],
  ['🥣', 'iau micul dejun'],
];
export const UNHEALTHY: Named[] = [
  ['🍭', 'mănânc multe dulciuri'],
  ['🍟', 'mănânc des cartofi prăjiți'],
  ['🥤', 'beau des suc acidulat'],
  ['📱', 'stau ore întregi pe telefon'],
  ['📺', 'mă uit la televizor până târziu', 'late'],
  ['🍩', 'mănânc gogoși în fiecare zi'],
  ['🌙', 'mă culc foarte târziu', 'late'],
  ['🚗', 'merg peste tot doar cu mașina'],
];
/** The healthier snack first. */
export const SNACKS: Pair[] = [
  [['🍎', 'mărul'], ['🍭', 'acadeaua']],
  [['🥕', 'morcovul'], ['🍩', 'gogoașa']],
  [['💧', 'apa'], ['🥤', 'sucul acidulat']],
  [['🍌', 'banana'], ['🍫', 'ciocolata']],
  [['🧀', 'brânza'], ['🍟', 'cartofii prăjiți']],
  [['🥛', 'laptele'], ['🍬', 'bomboanele']],
  [['🥗', 'salata'], ['🍰', 'prăjitura']],
];
export const VIRUS_FACTS: Fact[] = [
  ['Microbii sunt atât de mici, încât nu îi vedem cu ochiul liber.', true],
  ['Răceala și gripa sunt boli date de virusuri.', true],
  ['Virusurile trec de la un om la altul când strănutăm sau tușim.', true],
  ['Ne ferim de boli dacă ne spălăm des pe mâini cu apă și săpun.', true],
  ['Vaccinurile ne ajută să ne ferim de unele boli.', true],
  ['Aerisim des clasa și camera.', true],
  ['Când sunt bolnav, e bine să merg la școală.', false],
  ['Medicamentele le iau singur, când vreau.', false],
  ['Toți microbii sunt răi.', false],
  ['Pot bea din același pahar cu un coleg răcit.', false],
];
export const PROTECT_YES: Named[] = [
  ['🧼', 'spălatul mâinilor cu săpun'],
  ['🤧', 'strănutul în șervețel'],
  ['😷', 'masca, atunci când tușești'],
  ['🥦', 'fructele și legumele'],
  ['🛏️', 'somnul și odihna'],
  ['🪟', 'aerisirea camerei'],
  ['💉', 'vaccinul'],
];
export const PROTECT_NO: Named[] = [
  ['🥛', 'paharul unui coleg răcit'],
  ['👁️', 'mâinile murdare duse la ochi'],
  ['🪥', 'periuța de dinți împrumutată'],
  ['🍭', 'dulciurile multe'],
];
export const WHEN_SICK: Judged[] = [
  ['🛏️', 'Stau în pat și mă odihnesc.', true],
  ['🧑‍⚕️', 'Merg la medic împreună cu un părinte.', true],
  ['🌡️', 'Un adult îmi măsoară temperatura.', true],
  ['💊', 'Iau singur medicamente din dulap.', false],
  ['💧', 'Beau multă apă și ceai cald.', true],
  ['🏫', 'Merg la școală cu febră.', false],
  ['🚪', 'Strănut în palmă și apoi ating clanța.', false],
  ['😷', 'Port mască dacă tușesc, ca să nu-i îmbolnăvesc pe alții.', true],
];

// ───────────────────────── scheletul și corpul animalelor (I) ─────────────────────────

export type Bone = 'craniu' | 'coloana' | 'coaste' | 'bazin' | 'brat' | 'picior';
export const BONES: Bone[] = ['craniu', 'coloana', 'coaste', 'bazin', 'brat', 'picior'];
export const BONE_WORD: Record<Bone, string> = {
  craniu: 'CRANIUL', coloana: 'COLOANA VERTEBRALĂ', coaste: 'COASTELE', bazin: 'BAZINUL', brat: 'OASELE MÂINII', picior: 'OASELE PICIORULUI',
};
/** What each bone does (the pelvis has no sentence a child of clasa I says). */
export const BONE_ROLE: Partial<Record<Bone, string>> = {
  craniu: 'apără creierul.',
  coaste: 'apără inima și plămânii.',
  coloana: 'ține corpul drept.',
  picior: 'ne ajută să mergem și să alergăm.',
  brat: 'ne ajută să apucăm lucrurile.',
};
export const SKELETON_FACTS: Fact[] = [
  ['Scheletul susține corpul.', true],
  ['Oasele sunt moi, ca plastilina.', false],
  ['Avem oase și în degete.', true],
  ['Când creștem, cresc și oasele.', true],
  ['Craniul este osul capului.', true],
  ['Coloana vertebrală este un singur os.', false],
  ['Scheletul se vede prin piele.', false],
  ['Purtăm cască pe bicicletă ca să ne apărăm capul.', true],
  ['Mișcarea și hrana sănătoasă ne ajută oasele.', true],
];
export const WITH_BONES: Named[] = [
  ['🐟', 'peștele'],
  ['🐦', 'pasărea'],
  ['🐸', 'broasca'],
  ['🐍', 'șarpele'],
  ['🐕', 'câinele'],
  ['🐎', 'calul'],
  ['🐈', 'pisica'],
  ['🐄', 'vaca'],
  ['🦎', 'șopârla'],
  ['🐬', 'delfinul'],
  ['🦉', 'bufnița'],
  ['🐭', 'șoarecele'],
];
export const NO_BONES: Named[] = [
  ['🐌', 'melcul'],
  ['🪱', 'râma'],
  ['🐙', 'caracatița'],
  ['🪼', 'meduza'],
  ['🦋', 'fluturele'],
  ['🐝', 'albina'],
  ['🐜', 'furnica'],
  ['🦀', 'crabul'],
  ['🐛', 'omida'],
  ['🕷️', 'păianjenul'],
  ['🦞', 'racul'],
  ['🪰', 'musca'],
];
/** Lungs (plămâni) or gills (branhii). */
export const BREATH_ROWS: (readonly [string, string, 'plămâni' | 'branhii'])[] = [
  ['🐟', 'Peștele respiră cu …', 'branhii'],
  ['🐕', 'Câinele respiră cu …', 'plămâni'],
  ['🐬', 'Delfinul respiră cu …', 'plămâni'],
  ['🐳', 'Balena respiră cu …', 'plămâni'],
  ['🐦', 'Pasărea respiră cu …', 'plămâni'],
  ['🐙', 'Caracatița respiră cu …', 'branhii'],
  ['🦀', 'Crabul respiră cu …', 'branhii'],
  ['🐄', 'Vaca respiră cu …', 'plămâni'],
];
export const ANIMAL_FACTS: Fact[] = [
  ['Multe animale au creier, inimă și stomac, ca și oamenii.', true],
  ['Peștii respiră cu plămânii.', false],
  ['Melcul are oase în cochilie.', false],
  ['Păsările au oase ușoare, care le ajută să zboare.', true],
  ['Șarpele are multe oase și multe coaste.', true],
  ['Râma are un schelet din oase.', false],
  ['Coaja tare a crabului îi apără corpul moale.', true],
  ['Delfinul iese la suprafața apei ca să respire.', true],
];
/** Legs: [picture, name, how many]. */
export const LEGS: (readonly [string, string, number])[] = [
  ['🐦', 'pasărea', 2],
  ['🐕', 'câinele', 4],
  ['🐜', 'furnica', 6],
  ['🕷️', 'păianjenul', 8],
  ['🐍', 'șarpele', 0],
  ['🐟', 'peștele', 0],
  ['🐄', 'vaca', 4],
  ['🐥', 'puiul de găină', 2],
  ['🐝', 'albina', 6],
  ['🪱', 'râma', 0],
  ['🐈', 'pisica', 4],
  ['🐧', 'pinguinul', 2],
  ['🦎', 'șopârla', 4],
  ['🐘', 'elefantul', 4],
  ['🦉', 'bufnița', 2],
  ['🪰', 'musca', 6],
];
/** An animal and what tells it apart; the groups say which may not share a page (the fish and the snake both have scales; the dog, the cat and the hedgehog all have fur and four legs). */
export const BODY_DESC: (readonly [string, string, string, string])[] = [
  ['🐦', 'pasărea', 'Are pene, aripi și cioc.', 'bird'],
  ['🐟', 'peștele', 'Are solzi și înotătoare.', 'scales'],
  ['🐍', 'șarpele', 'Are solzi și nu are picioare.', 'scales'],
  ['🐕', 'câinele', 'Are blană și patru picioare.', 'fur'],
  ['🐈', 'pisica', 'Are blană și patru picioare.', 'fur'],
  ['🐌', 'melcul', 'Are corpul moale și o cochilie.', 'snail'],
  ['🐝', 'albina', 'Are șase picioare și aripi.', 'insect'],
  ['🕷️', 'păianjenul', 'Are opt picioare.', 'spider'],
  ['🐸', 'broasca', 'Are pielea netedă și umedă și sare.', 'frog'],
  ['🐢', 'țestoasa', 'Are o carapace tare, în care își ascunde capul.', 'shell'],
  // with the furred animals: a hedgehog also has fur (on its belly) and four legs, „blană și patru picioare” would fit it too
  ['🦔', 'ariciul', 'Are spatele acoperit cu țepi.', 'fur'],
];
export const BODY_PARTS: Ask[] = [
  ['🐘', 'Elefantul ia apa cu …', 'trompa', 'coada'],
  ['🦔', 'Ariciul se apără cu …', 'țepii', 'aripile'],
  ['🐢', 'Țestoasa își ascunde capul în …', 'carapace', 'cuib'],
  ['🦅', 'Vulturul prinde prada cu …', 'ghearele', 'înotătoarele'],
  ['🐕', 'Câinele simte mirosurile cu …', 'nasul', 'coada'],
  ['🦒', 'Girafa ajunge la frunzele de sus cu …', 'gâtul lung', 'coada'],
  ['🐟', 'Peștele înoată cu ajutorul …', 'înotătoarelor', 'aripilor'],
  ['🦋', 'Fluturele are … aripi.', 'patru', 'două'],
];
