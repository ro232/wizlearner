/**
 * The word lists, sentences and texts of the clasa I sheets of the fifth lot (cls1b-sets.ts names the items, cls1b-data.ts
 * draws them). Written for this app: only the kinds of exercise come from the textbooks, never a text, a list or a page.
 * Pure data, without imports. Every list is checked by src/lib/__tests__/lot5-rom.test.ts.
 */

// ───────────────────────── transf — unul → mai multe, cuvântul „mic”, eu / tu / el ─────────────────────────

/** Gender for the numeral: m „un … / doi …”, n „un … / două …”, f „o … / două …”. */
export type Gen = 'm' | 'n' | 'f';

/** One thing and more of it: the singular, the plural, the gender. */
export const PLURALS: readonly [string, string, Gen][] = [
  ['măr', 'mere', 'n'], ['pară', 'pere', 'f'], ['casă', 'case', 'f'], ['carte', 'cărți', 'f'], ['copil', 'copii', 'm'], ['pom', 'pomi', 'm'],
  ['cal', 'cai', 'm'], ['floare', 'flori', 'f'], ['minge', 'mingi', 'f'], ['fată', 'fete', 'f'], ['băiat', 'băieți', 'm'], ['masă', 'mese', 'f'],
  ['vacă', 'vaci', 'f'], ['rață', 'rațe', 'f'], ['pisică', 'pisici', 'f'], ['câine', 'câini', 'm'], ['urs', 'urși', 'm'], ['lup', 'lupi', 'm'],
  ['pește', 'pești', 'm'], ['ou', 'ouă', 'n'], ['nor', 'nori', 'm'], ['stea', 'stele', 'f'], ['creion', 'creioane', 'n'], ['caiet', 'caiete', 'n'],
  ['scaun', 'scaune', 'n'], ['ușă', 'uși', 'f'], ['bancă', 'bănci', 'f'], ['frunză', 'frunze', 'f'], ['nucă', 'nuci', 'f'], ['lalea', 'lalele', 'f'],
  ['elev', 'elevi', 'm'], ['melc', 'melci', 'm'], ['ac', 'ace', 'n'], ['ceas', 'ceasuri', 'n'], ['tren', 'trenuri', 'n'], ['lac', 'lacuri', 'n'],
  ['cireașă', 'cireșe', 'f'], ['deget', 'degete', 'n'], ['mână', 'mâini', 'f'], ['ghiozdan', 'ghiozdane', 'n'], ['balon', 'baloane', 'n'],
  ['tort', 'torturi', 'n'], ['brad', 'brazi', 'm'], ['iepure', 'iepuri', 'm'], ['oaie', 'oi', 'f'], ['albină', 'albine', 'f'],
  ['fluture', 'fluturi', 'm'], ['gâscă', 'gâște', 'f'], ['broască', 'broaște', 'f'],
];

/** A word and its „small” word (one usual form each). */
export const DIMINUTIVES: readonly [string, string][] = [
  ['casă', 'căsuță'], ['pisică', 'pisicuță'], ['pom', 'pomișor'], ['urs', 'ursuleț'], ['câine', 'cățel'], ['pui', 'puișor'], ['carte', 'cărticică'],
  ['masă', 'măsuță'], ['scaun', 'scăunel'], ['pește', 'peștișor'], ['iepure', 'iepuraș'], ['copac', 'copăcel'], ['brad', 'brăduț'], ['fată', 'fetiță'],
  ['băiat', 'băiețel'], ['mână', 'mânuță'], ['nas', 'năsuc'], ['ochi', 'ochișor'], ['oaie', 'oiță'], ['vacă', 'văcuță'], ['stea', 'steluță'],
  ['minge', 'mingiuță'], ['lingură', 'linguriță'], ['frunză', 'frunzuliță'], ['bunică', 'bunicuță'], ['pat', 'pătuț'], ['cal', 'căluț'],
  ['ceas', 'ceasuleț'], ['coș', 'coșuleț'], ['creion', 'creionaș'], ['balon', 'balonaș'], ['cană', 'căniță'], ['pernă', 'perniță'],
];

/** A verb in the present: eu, tu, el / ea, noi, ei / ele, and the verb as named („a cânta”). */
export const VERBS: readonly { inf: string; eu: string; tu: string; el: string; noi: string; ei: string }[] = [
  { inf: 'a cânta', eu: 'cânt', tu: 'cânți', el: 'cântă', noi: 'cântăm', ei: 'cântă' },
  { inf: 'a citi', eu: 'citesc', tu: 'citești', el: 'citește', noi: 'citim', ei: 'citesc' },
  { inf: 'a desena', eu: 'desenez', tu: 'desenezi', el: 'desenează', noi: 'desenăm', ei: 'desenează' },
  { inf: 'a scrie', eu: 'scriu', tu: 'scrii', el: 'scrie', noi: 'scriem', ei: 'scriu' },
  { inf: 'a alerga', eu: 'alerg', tu: 'alergi', el: 'aleargă', noi: 'alergăm', ei: 'aleargă' },
  { inf: 'a sări', eu: 'sar', tu: 'sari', el: 'sare', noi: 'sărim', ei: 'sar' },
  { inf: 'a dansa', eu: 'dansez', tu: 'dansezi', el: 'dansează', noi: 'dansăm', ei: 'dansează' },
  { inf: 'a merge', eu: 'merg', tu: 'mergi', el: 'merge', noi: 'mergem', ei: 'merg' },
  { inf: 'a vorbi', eu: 'vorbesc', tu: 'vorbești', el: 'vorbește', noi: 'vorbim', ei: 'vorbesc' },
  { inf: 'a înota', eu: 'înot', tu: 'înoți', el: 'înoată', noi: 'înotăm', ei: 'înoată' },
  { inf: 'a învăța', eu: 'învăț', tu: 'înveți', el: 'învață', noi: 'învățăm', ei: 'învață' },
  { inf: 'a colora', eu: 'colorez', tu: 'colorezi', el: 'colorează', noi: 'colorăm', ei: 'colorează' },
  { inf: 'a asculta', eu: 'ascult', tu: 'asculți', el: 'ascultă', noi: 'ascultăm', ei: 'ascultă' },
  { inf: 'a dormi', eu: 'dorm', tu: 'dormi', el: 'doarme', noi: 'dormim', ei: 'dorm' },
  { inf: 'a vedea', eu: 'văd', tu: 'vezi', el: 'vede', noi: 'vedem', ei: 'văd' },
  { inf: 'a uda', eu: 'ud', tu: 'uzi', el: 'udă', noi: 'udăm', ei: 'udă' },
  { inf: 'a spăla', eu: 'spăl', tu: 'speli', el: 'spală', noi: 'spălăm', ei: 'spală' },
  { inf: 'a număra', eu: 'număr', tu: 'numeri', el: 'numără', noi: 'numărăm', ei: 'numără' },
];

// ───────────────────────── insus — însușiri ─────────────────────────

/**
 * Things (picture, name) and the one quality each is joined with, in sets of five chosen together so that no quality fits
 * another thing of its set (the adjective agrees with its noun: „girafa – înaltă”, never two that could swap).
 */
export const QUALITY_SETS: readonly (readonly [string, string, string][])[] = [
  [['🍋', 'lămâia', 'acră'], ['🪶', 'pana', 'ușoară'], ['🦒', 'girafa', 'înaltă'], ['🔥', 'focul', 'fierbinte'], ['🐌', 'melcul', 'încet']],
  [['🍯', 'mierea', 'dulce'], ['⛄', 'omul de zăpadă', 'rece'], ['🦔', 'ariciul', 'țepos'], ['🚀', 'racheta', 'rapidă'], ['🌙', 'noaptea', 'întunecoasă']],
  [['🌿', 'iarba', 'verde'], ['🐜', 'furnica', 'mică'], ['🐘', 'elefantul', 'uriaș'], ['🧽', 'buretele', 'moale'], ['🍯', 'mierea', 'dulce']],
  [['🍋', 'lămâia', 'acră'], ['🦒', 'girafa', 'înaltă'], ['🦔', 'ariciul', 'țepos'], ['🔥', 'focul', 'fierbinte'], ['🐌', 'melcul', 'încet']],
  [['🍯', 'mierea', 'dulce'], ['🪶', 'pana', 'ușoară'], ['🚀', 'racheta', 'rapidă'], ['⛄', 'omul de zăpadă', 'rece'], ['🦔', 'ariciul', 'țepos']],
  [['🌙', 'noaptea', 'întunecoasă'], ['🧽', 'buretele', 'moale'], ['🐌', 'melcul', 'încet'], ['🦒', 'girafa', 'înaltă'], ['🍯', 'mierea', 'dulce']],
];

/** A thing and two qualities that fit it, two that do not (agreeing with it). */
export const QUALITY_ROWS: readonly { pic: string; noun: string; yes: [string, string]; no: [string, string] }[] = [
  { pic: '❄️', noun: 'zăpada', yes: ['albă', 'rece'], no: ['fierbinte', 'verde'] },
  { pic: '☀️', noun: 'soarele', yes: ['strălucitor', 'cald'], no: ['rece', 'albastru'] },
  { pic: '🍓', noun: 'căpșuna', yes: ['roșie', 'dulce'], no: ['sărată', 'tare'] },
  { pic: '🐰', noun: 'iepurașul', yes: ['pufos', 'iute'], no: ['uriaș', 'țepos'] },
  { pic: '🍋', noun: 'lămâia', yes: ['galbenă', 'acră'], no: ['dulce', 'mov'] },
  { pic: '🐘', noun: 'elefantul', yes: ['mare', 'greu'], no: ['ușor', 'mic'] },
  { pic: '🍦', noun: 'înghețata', yes: ['rece', 'dulce'], no: ['fierbinte', 'sărată'] },
  { pic: '🦊', noun: 'vulpea', yes: ['roșcată', 'vicleană'], no: ['albastră', 'înceată'] },
  { pic: '🌲', noun: 'bradul', yes: ['verde', 'înalt'], no: ['dulce', 'moale'] },
  { pic: '🐝', noun: 'albina', yes: ['harnică', 'mică'], no: ['uriașă', 'leneșă'] },
];

/** A description and the thing described (picture, name), with two other pictures of the same kind of thing. */
export const RIDDLES: readonly { text: string; pic: string; name: string; others: [string, string] }[] = [
  { text: 'Este mic, are aripi colorate și zboară din floare în floare.', pic: '🦋', name: 'fluturele', others: ['🐌', '🐟'] },
  { text: 'Este mare, are o trompă lungă și urechi mari.', pic: '🐘', name: 'elefantul', others: ['🦒', '🐻'] },
  { text: 'Are gâtul foarte lung și mănâncă frunze din copaci.', pic: '🦒', name: 'girafa', others: ['🐘', '🐄'] },
  { text: 'Este rotundă, sare și o lovim cu piciorul.', pic: '⚽', name: 'mingea', others: ['🎈', '🍎'] },
  { text: 'Are țepi pe spate și doarme toată iarna.', pic: '🦔', name: 'ariciul', others: ['🐿️', '🐰'] },
  { text: 'Este galbenă, acră și are coaja groasă.', pic: '🍋', name: 'lămâia', others: ['🍌', '🍐'] },
  { text: 'Are roți, pedale și ghidon.', pic: '🚲', name: 'bicicleta', others: ['🚗', '🚂'] },
  { text: 'Ne apără de ploaie și o deschidem când plouă.', pic: '☂️', name: 'umbrela', others: ['🎒', '🧣'] },
  { text: 'Este albă, rece și cade iarna din cer.', pic: '❄️', name: 'zăpada', others: ['☁️', '🌧️'] },
  { text: 'Își duce casa în spate și merge încet.', pic: '🐌', name: 'melcul', others: ['🦋', '🐞'] },
  { text: 'Este dulce, rece și se topește la soare.', pic: '🍦', name: 'înghețata', others: ['🎂', '🍪'] },
  { text: 'Este verde iarna și vara și are ace în loc de frunze.', pic: '🌲', name: 'bradul', others: ['🌷', '🍄'] },
  { text: 'Toarce, are mustăți și prinde șoareci.', pic: '🐱', name: 'pisica', others: ['🐶', '🐰'] },
];

// ───────────────────────── omon — aceeași formă, alt înțeles ─────────────────────────

/** A word with two meanings: for each, a sentence and a picture. */
export const SAME_FORM: readonly { word: string; a: [string, string]; b: [string, string] }[] = [
  { word: 'cheie', a: ['Am descuiat ușa cu cheia.', '🔑'], b: ['Tata strânge un șurub cu cheia.', '🔧'] },
  { word: 'leu', a: ['Leul este regele animalelor.', '🦁'], b: ['Am pus un leu în pușculiță.', '🪙'] },
  { word: 'ac', a: ['Bunica coase cu acul și ața.', '🪡'], b: ['Ariciul are ace pe spate.', '🦔'] },
  { word: 'creastă', a: ['Cocoșul are creasta roșie.', '🐓'], b: ['Am urcat pe creasta muntelui.', '⛰️'] },
  { word: 'aripă', a: ['Vrabia își întinde aripile.', '🐦'], b: ['Avionul are două aripi mari.', '✈️'] },
  { word: 'zebră', a: ['Zebra are dungi albe și negre.', '🦓'], b: ['Traversăm strada pe zebră.', '🚸'] },
];

// ───────────────────────── compl — î / â, b / d, s / ș, t / ț ─────────────────────────

/**
 * Words with one letter to choose between two: the word with the letter as `_` where it goes, the right letter. The other
 * letter never makes a word (no „bar / dar”, „peste / pește”, „rată / rață”).
 */
export const PICK_I: readonly [string, string][] = [
  ['_not', 'î'], ['_ncet', 'î'], ['_nalt', 'î'], ['_mpărat', 'î'], ['_nghețată', 'î'], ['_nceput', 'î'], ['_ntrebare', 'î'], ['_nvățătoare', 'î'],
  ['a cobor_', 'î'], ['a hotăr_', 'î'], ['a ur_', 'î'],
  ['m_nă', 'â'], ['c_ine', 'â'], ['p_ine', 'â'], ['l_nă', 'â'], ['c_ntec', 'â'], ['r_u', 'â'], ['v_nt', 'â'], ['m_ine', 'â'], ['c_mp', 'â'],
  ['g_scă', 'â'], ['f_ntână', 'â'], ['s_mbătă', 'â'], ['r_ndunică', 'â'], ['lăm_ie', 'â'], ['z_mbet', 'â'], ['c_rtiță', 'â'], ['p_rău', 'â'],
];
export const PICK_BD: readonly [string, string][] = [
  ['_alon', 'b'], ['_ulap', 'd'], ['_rad', 'b'], ['_inte', 'd'], ['_ec', 'b'], ['_anană', 'b'], ['_op', 'd'], ['_rum', 'd'], ['_arcă', 'b'],
  ['_elfin', 'd'], ['_unică', 'b'], ['_eget', 'd'], ['_urete', 'b'], ['_ovleac', 'd'], ['ca_ou', 'd'], ['ca_ă', 'd'],
  ['ro_ot', 'b'], ['to_ă', 'b'], ['no_', 'd'], ['po_', 'd'], ['ze_ră', 'b'], ['_roască', 'b'], ['_ulce', 'd'], ['_ancă', 'b'], ['_eal', 'd'],
];
export const PICK_SS: readonly [string, string][] = [
  ['_oare', 's'], ['_are', 's'], ['_arpe', 'ș'], ['_osete', 'ș'], ['u_ă', 'ș'], ['ma_ă', 's'], ['_al', 'ș'], ['_ac', 's'], ['_at', 's'],
  ['ur_', 's'], ['ma_ină', 'ș'], ['ca_ă', 's'], ['_oarece', 'ș'], ['_alată', 's'], ['_tea', 's'], ['_urub', 'ș'], ['cire_', 'ș'],
];
export const PICK_TT: readonly [string, string][] = [
  ['a_ă', 'ț'], ['_ap', 'ț'], ['_intă', 'ț'], ['_ort', 't'], ['_ren', 't'], ['_ată', 't'], ['_estoasă', 'ț'], ['_elină', 'ț'], ['verdea_ă', 'ț'],
  ['dulcea_ă', 'ț'], ['_obă', 't'], ['_igru', 't'], ['_unel', 't'], ['pă_ură', 't'], ['mo_an', 't'], ['_eavă', 'ț'], ['pi_igoi', 'ț'], ['cu_it', 'ț'],
];

// ───────────────────────── intrus — elimină intrusul ─────────────────────────

/** Groups of words of one kind (the name of the kind for the answers); no word in two groups. */
export const KINDS_OF_THINGS: readonly { name: string; words: string[] }[] = [
  { name: 'fructe', words: ['măr', 'pară', 'prună', 'cireașă', 'piersică', 'banană', 'caisă', 'gutuie'] },
  { name: 'legume', words: ['morcov', 'cartof', 'ceapă', 'ardei', 'varză', 'castravete', 'mazăre', 'dovleac'] },
  { name: 'animale de la fermă', words: ['vacă', 'oaie', 'capră', 'porc', 'cal', 'găină', 'rață', 'curcan'] },
  { name: 'animale din pădure', words: ['urs', 'lup', 'vulpe', 'veveriță', 'căprioară', 'mistreț', 'bufniță'] },
  { name: 'mijloace de transport', words: ['tren', 'avion', 'mașină', 'autobuz', 'vapor', 'bicicletă', 'tramvai'] },
  { name: 'rechizite', words: ['creion', 'caiet', 'gumă', 'riglă', 'penar', 'ascuțitoare', 'stilou'] },
  { name: 'haine', words: ['fular', 'căciulă', 'rochie', 'pantaloni', 'geacă', 'bluză', 'fustă'] },
  { name: 'culori', words: ['roșu', 'galben', 'verde', 'albastru', 'mov', 'portocaliu'] },
  { name: 'flori', words: ['lalea', 'trandafir', 'ghiocel', 'zambilă', 'margaretă', 'narcisă'] },
  { name: 'mobilă', words: ['masă', 'scaun', 'pat', 'dulap', 'canapea', 'raft'] },
];

// ───────────────────────── joccuv — jocuri cu cuvinte ─────────────────────────

/** A word, a new first letter, the new word (both words a child knows). */
export const FIRST_SWAP: readonly [string, string, string][] = [
  ['cal', 'm', 'mal'], ['cal', 'v', 'val'], ['rac', 's', 'sac'], ['rac', 'm', 'mac'], ['lac', 's', 'sac'], ['nor', 'd', 'dor'], ['cor', 'n', 'nor'],
  ['car', 'd', 'dar'], ['mare', 's', 'sare'], ['mare', 't', 'tare'], ['masă', 'c', 'casă'], ['casă', 'm', 'masă'], ['pară', 'v', 'vară'],
  ['mână', 'l', 'lână'], ['pâine', 'c', 'câine'], ['nas', 'v', 'vas'], ['nas', 'p', 'pas'], ['pat', 's', 'sat'], ['sac', 'l', 'lac'],
  ['coș', 'm', 'moș'], ['foc', 'j', 'joc'], ['joc', 'l', 'loc'], ['pui', 'c', 'cui'], ['tun', 'b', 'bun'], ['zar', 'c', 'car'], ['nuc', 's', 'suc'],
  ['cuc', 's', 'suc'], ['mic', 'p', 'pic'], ['fată', 'p', 'pată'], ['carte', 'p', 'parte'], ['pere', 'm', 'mere'], ['minge', 'l', 'linge'],
  ['val', 'm', 'mal'], ['sare', 'm', 'mare'],
];
/** A word and the word left without its first letter. */
export const FIRST_DROP: readonly [string, string][] = [
  ['lac', 'ac'], ['rac', 'ac'], ['mac', 'ac'], ['sac', 'ac'], ['sare', 'are'], ['mare', 'are'], ['tare', 'are'], ['pară', 'ară'], ['vară', 'ară'],
  ['zmeu', 'meu'], ['pom', 'om'], ['nou', 'ou'], ['nouă', 'ouă'], ['plin', 'lin'],
];
/** A word made of a syllable and a word: the syllable, the word, the syllable before (true) or after it. */
export const SYLLABLE_ADD: readonly [string, string, boolean][] = [
  ['co', 'lac', true], ['cel', 'cer', false], ['te', 'car', false], ['a', 'cum', true], ['a', 'nume', true], ['co', 'cor', true],
  ['mo', 'rar', true], ['în', 'ger', true], ['ra', 'mură', true], ['lu', 'mină', true], ['a', 'lună', true], ['pal', 'ton', true],
];

// ───────────────────────── propimg — propoziția și imaginea ─────────────────────────

/** A picture and a sentence about it. */
export const PICTURE_SENTENCES: readonly [string, string][] = [
  ['🐱', 'Pisica doarme pe pernă.'], ['🐶', 'Câinele latră la poartă.'], ['🐟', 'Peștele înoată în acvariu.'], ['🍎', 'Mărul este roșu și dulce.'],
  ['🚂', 'Trenul pleacă din gară.'], ['🎈', 'Balonul zboară sus, spre nori.'], ['⛄', 'Omul de zăpadă are nas de morcov.'],
  ['🦋', 'Fluturele stă pe o floare.'], ['🐌', 'Melcul își duce casa în spate.'], ['🚲', 'Dan merge cu bicicleta în parc.'],
  ['🐝', 'Albina strânge nectar din flori.'], ['🦒', 'Girafa are gâtul lung.'], ['🐘', 'Elefantul are o trompă lungă.'],
  ['🦉', 'Bufnița vânează noaptea.'], ['🐸', 'Broasca sare în lac.'], ['🐢', 'Țestoasa merge încet.'], ['🍦', 'Înghețata se topește la soare.'],
  ['☂️', 'Umbrela ne apără de ploaie.'], ['🎒', 'Ghiozdanul meu este plin de cărți.'], ['🦔', 'Ariciul are țepi pe spate.'],
  ['🐿️', 'Veverița ronțăie o alună.'], ['🎂', 'Pe tort sunt șapte lumânări.'], ['🐄', 'Vaca ne dă lapte.'], ['🚀', 'Racheta zboară spre Lună.'],
  ['⚽', 'Copiii lovesc mingea cu piciorul.'], ['🌷', 'Laleaua a înflorit în grădină.'], ['🐻', 'Ursul caută miere în scorbură.'],
];

/** A sentence with a picture in place of a word: before, the picture, the word, after. */
export const PICTURE_WORDS: readonly [string, string, string, string][] = [
  ['Pe masă este un', '🍎', 'măr', '.'], ['Tata citește o', '📕', 'carte', '.'], ['În acvariu înoată un', '🐟', 'pește', '.'],
  ['Ana are un', '🎈', 'balon', 'roșu.'], ['Pe cer strălucește', '☀️', 'soarele', '.'], ['Bunica are o', '🐄', 'vacă', 'în curte.'],
  ['Pe floare stă un', '🦋', 'fluture', '.'], ['Dan pleacă la școală cu', '🎒', 'ghiozdanul', 'în spate.'], ['Iarna facem un om de', '❄️', 'zăpadă', '.'],
  ['În pădure trăiește un', '🐻', 'urs', 'mare.'], ['Mama a cumpărat un', '🍉', 'pepene', '.'], ['Copiii se joacă cu', '⚽', 'mingea', '.'],
  ['Pe lac înoată o', '🦆', 'rață', '.'], ['Am o', '🚲', 'bicicletă', 'nouă.'], ['Când plouă, deschid', '☂️', 'umbrela', '.'],
  ['În grădină a înflorit o', '🌷', 'lalea', '.'], ['Pisica bea', '🥛', 'lapte', '.'],
];

// ───────────────────────── raspuns — the star of questions ─────────────────────────

export const QUESTION_WORDS = ['Cine?', 'Ce?', 'Unde?', 'Când?', 'De ce?'] as const;

// ───────────────────────── compun — sentences, a short story ─────────────────────────

/** A theme: its pictures, words to use, sentences to finish, questions for a short story, and an example story. */
export const THEMES: readonly { name: string; pics: [string, string, string]; bank: string[]; starts: string[]; story: [string, string, string, string] }[] = [
  { name: 'Iarna', pics: ['⛄', '❄️', '🧣'], bank: ['zăpadă', 'sanie', 'copiii', 'fular', 'rece'], starts: ['Afară ninge și', 'Copiii fac', 'Eu port iarna'], story: ['Ana și Dan', 'au ieșit în curte, după ce a nins.', 'Au făcut un om de zăpadă cu nas de morcov.', 'Seara, au băut ceai cald.'] },
  { name: 'În parc', pics: ['🌳', '⚽', '🚲'], bank: ['parc', 'minge', 'bicicletă', 'prieteni', 'bancă'], starts: ['În parc sunt', 'Eu mă joc cu', 'Prietenul meu merge cu'], story: ['Matei', 's-a dus în parc cu tata.', 'A jucat fotbal cu doi prieteni.', 'Acasă, a povestit totul mamei.'] },
  { name: 'Toamna', pics: ['🍂', '🍎', '🌧️'], bank: ['frunze', 'ploaie', 'mere', 'umbrelă', 'vânt'], starts: ['Toamna cad', 'În livadă culegem', 'Când plouă, eu'], story: ['Bunicul', 'a mers în livadă cu nepoții.', 'Au cules mere roșii într-un coș mare.', 'Bunica a făcut o plăcintă cu mere.'] },
  { name: 'Ziua de naștere', pics: ['🎂', '🎈', '🎁'], bank: ['tort', 'baloane', 'cadou', 'prieteni', 'lumânări'], starts: ['Pe tort sunt', 'Prietenii mei aduc', 'Eu suflu în'], story: ['Sara', 'și-a serbat ziua acasă.', 'Prietenii i-au adus o carte și un puzzle.', 'Toți au mâncat tort și au râs mult.'] },
  { name: 'La mare', pics: ['🌊', '🐚', '☀️'], bank: ['mare', 'nisip', 'scoici', 'valuri', 'soare'], starts: ['Vara mergem la', 'Pe plajă găsesc', 'Valurile sunt'], story: ['Familia lui Radu', 'a plecat vara la mare.', 'Radu a strâns scoici și a construit un castel de nisip.', 'Seara, a privit apusul cu mama.'] },
  { name: 'În grădină', pics: ['🌷', '🐝', '🦋'], bank: ['flori', 'albină', 'fluture', 'grădină', 'stropitoare'], starts: ['În grădină cresc', 'Albina zboară', 'Eu ud florile cu'], story: ['Ilinca', 'a ajutat-o pe bunica în grădină.', 'Au plantat lalele și au udat florile.', 'Primăvara, grădina era plină de flori.'] },
  { name: 'La școală', pics: ['🎒', '📚', '✏️'], bank: ['ghiozdan', 'carte', 'creion', 'colegi', 'clasă'], starts: ['În ghiozdan am', 'La școală învăț', 'Colegul meu de bancă'], story: ['Luca', 'a venit în prima zi de școală.', 'A cunoscut-o pe doamna învățătoare și pe colegi.', 'Acasă, i-a spus mamei că îi place școala.'] },
  { name: 'La fermă', pics: ['🐄', '🐑', '🐔'], bank: ['vacă', 'oaie', 'găină', 'ouă', 'lapte'], starts: ['La fermă trăiesc', 'Vaca ne dă', 'Găina face'], story: ['Toma', 'a fost în vizită la ferma unchiului.', 'A dat de mâncare găinilor și a mângâiat o oaie.', 'La plecare, a primit ouă proaspete.'] },
  { name: 'În pădure', pics: ['🐻', '🌲', '🍄'], bank: ['pădure', 'urs', 'brad', 'ciuperci', 'veveriță'], starts: ['În pădure sunt', 'Veverița strânge', 'Ursul caută'], story: ['Elevii clasei I', 'au mers în excursie la pădure.', 'Au văzut o veveriță și au ascultat păsările.', 'Au plecat acasă obosiți, dar veseli.'] },
  { name: 'Ploaia', pics: ['🌧️', '☂️', '🌈'], bank: ['ploaie', 'umbrelă', 'bălți', 'curcubeu', 'nori'], starts: ['Pe cer sunt', 'Când plouă, iau', 'După ploaie apare'], story: ['Irina', 'stătea la fereastră, pentru că ploua.', 'Ploaia s-a oprit și pe cer a apărut un curcubeu.', 'Irina l-a desenat în caiet.'] },
  { name: 'Primăvara', pics: ['🌸', '🐦', '🌱'], bank: ['flori', 'păsări', 'muguri', 'iarbă', 'soare'], starts: ['Primăvara înfloresc', 'Păsările se întorc', 'Iarba este'], story: ['Vlad', 'a ieșit cu bunica la plimbare, primăvara.', 'Au văzut flori de cireș și păsări care își făceau cuib.', 'Vlad a cules un buchet de ghiocei pentru mama.'] },
  { name: 'Vara', pics: ['☀️', '🍉', '🍦'], bank: ['soare', 'pepene', 'înghețată', 'vacanță', 'cald'], starts: ['Vara este', 'În vacanță mergem', 'Îmi place să mănânc'], story: ['Petru', 'a stat vara la bunici, la țară.', 'A înotat în râu și a mâncat pepene în fiecare zi.', 'La sfârșitul vacanței, nu voia să plece.'] },
];

// ───────────────────────── alineat — texts with a title, an author, paragraphs ─────────────────────────

/** A text of two or three paragraphs, with its title and its author (names made up for these sheets). */
export const TITLED_TEXTS: readonly { title: string; author: string; paras: string[] }[] = [
  { title: 'Ghiocelul', author: 'Maria Tudose', paras: ['Zăpada s-a topit în grădină. Din pământ a ieșit un ghiocel.', 'Ana l-a văzut din fereastră. A fugit să-l arate mamei.', 'Primăvara a sosit!'] },
  { title: 'Pisoiul curios', author: 'Ion Cristea', paras: ['Pisoiul Puf s-a urcat pe dulap. De acolo vedea toată camera.', 'Deodată, a sărit pe masă și a răsturnat o cană cu apă.', 'Puf a fugit sub pat, rușinat.'] },
  { title: 'Ziua bunicii', author: 'Elena Marin', paras: ['Azi este ziua bunicii. Ilinca i-a făcut o felicitare.', 'A desenat flori și un soare mare. A scris: „La mulți ani!”'] },
  { title: 'Primul fulg', author: 'Dan Ciobanu', paras: ['Era dimineață. Luca s-a uitat pe geam și a văzut un fulg.', 'Apoi au venit mulți alți fulgi. Totul s-a făcut alb.', 'Luca și-a luat sania și a ieșit afară.'] },
  { title: 'Cățelul rătăcit', author: 'Ana Popa', paras: ['În parc, Matei a găsit un cățel mic. Cățelul tremura.', 'Pe zgarda lui era scris un număr de telefon.', 'Tata a sunat, iar stăpâna cățelului a venit repede.'] },
  { title: 'Grădina clasei', author: 'Mihai Dobre', paras: ['Elevii clasei I au plantat semințe de fasole în ghivece.', 'În fiecare zi, ei udă pământul și se uită la plante.', 'După o săptămână, au apărut primele frunze.'] },
  { title: 'Zmeul', author: 'Irina Stoica', paras: ['Bunicul i-a făcut lui Vlad un zmeu din hârtie colorată.', 'Pe deal bătea vântul. Zmeul a urcat sus, până la nori.'] },
  { title: 'La bibliotecă', author: 'Cristina Neagu', paras: ['Sara a mers cu mama la bibliotecă. Acolo erau rafturi pline de cărți.', 'Doamna bibliotecară i-a dat o carte cu povești despre animale.', 'Sara a citit-o în trei zile.'] },
  { title: 'Furnica harnică', author: 'Paul Rusu', paras: ['Toată vara, furnica a cărat boabe în mușuroi.', 'Greierele cânta și râdea de ea.', 'Când a venit iarna, furnica avea hrană destulă.'] },
  { title: 'Serbarea', author: 'Laura Iliescu', paras: ['Copiii au pregătit o serbare pentru părinți. Au învățat poezii și cântece.', 'La sfârșit, părinții au aplaudat. Copiii erau mândri și fericiți.'] },
  { title: 'Ploaia de vară', author: 'Sorin Vasile', paras: ['Era cald și soarele ardea. Deodată, pe cer au apărut nori negri.', 'A început o ploaie repede. Copiii s-au adăpostit sub un copac.', 'După ploaie, pe cer s-a arătat un curcubeu.'] },
  { title: 'Vecinul nou', author: 'Corina Pavel', paras: ['În blocul nostru s-a mutat o familie nouă. Au un băiat de vârsta mea.', 'Îl cheamă Tudor și îi plac puzzle-urile. Mâine ne jucăm împreună.'] },
];

// ───────────────────────── dialog ─────────────────────────

/** A dialogue: its title, the two who speak (picture, name), the lines (who speaks, the text; null: the pupil writes). */
export const DIALOGUES: readonly { title: string; who: [[string, string], [string, string]]; lines: [0 | 1, string | null, string][] }[] = [
  { title: 'Salutul', who: [['👧', 'Ana'], ['👦', 'Dan']], lines: [[0, 'Bună dimineața, Dan!', ''], [1, null, 'Bună dimineața, Ana!'], [0, 'Ce faci?', ''], [1, null, 'Bine, mulțumesc. Tu ce faci?']] },
  { title: 'Ne prezentăm', who: [['👦', 'Luca'], ['👧', 'Sara']], lines: [[0, 'Salut! Eu sunt Luca. Pe tine cum te cheamă?', ''], [1, null, 'Pe mine mă cheamă Sara.'], [0, 'Câți ani ai?', ''], [1, null, 'Am șapte ani.']] },
  { title: 'La bibliotecă', who: [['👩', 'bibliotecara'], ['👦', 'Matei']], lines: [[1, 'Bună ziua! Aș vrea o carte cu povești.', ''], [0, 'Bună ziua! Ce fel de povești îți plac?', ''], [1, null, 'Îmi plac poveștile cu animale.'], [0, 'Poftim! Adu cartea înapoi peste două săptămâni.', ''], [1, null, 'Mulțumesc! O aduc la timp.']] },
  { title: 'Cer ajutor', who: [['👧', 'Ilinca'], ['👦', 'Radu']], lines: [[0, 'Radu, mă ajuți? Nu găsesc creionul roșu.', ''], [1, null, 'Uite-l, este sub bancă!'], [0, 'Îți mulțumesc!', ''], [1, null, 'Cu plăcere!']] },
  { title: 'Hai la joacă!', who: [['👦', 'Vlad'], ['👧', 'Irina']], lines: [[0, 'Irina, vii la joacă în parc?', ''], [1, null, 'Da, vin! Iau și mingea.'], [0, 'Te aștept lângă leagăne.', ''], [1, null, 'Bine, ajung în cinci minute.']] },
  { title: 'Cadoul', who: [['👵', 'bunica'], ['👧', 'Maria']], lines: [[0, 'La mulți ani, Maria! Acesta este cadoul tău.', ''], [1, null, 'Mulțumesc, bunico! Ce frumos este!'], [0, 'Îți place?', ''], [1, null, 'Îmi place foarte mult!']] },
  { title: 'Îmi cer scuze', who: [['👦', 'Toma'], ['👦', 'Petru']], lines: [[0, 'Au! Mi-ai călcat pe picior!', ''], [1, null, 'Iartă-mă, nu am vrut!'], [0, 'Nu-i nimic.', ''], [1, null, 'Data viitoare sunt mai atent.']] },
  { title: 'La telefon', who: [['👧', 'Elena'], ['👴', 'bunicul']], lines: [[1, 'Alo! Cine este?', ''], [0, null, 'Eu sunt, Elena, nepoata ta!'], [1, 'Bună, Elena! Ce mai faci?', ''], [0, null, 'Bine! Vin la tine sâmbătă.']] },
  { title: 'La cumpărături', who: [['👩', 'vânzătoarea'], ['👦', 'Bogdan']], lines: [[1, 'Bună ziua! Aș dori o pâine, vă rog.', ''], [0, 'Poftim pâinea! Altceva mai dorești?', ''], [1, null, 'Nu, mulțumesc. Cât costă?'], [0, 'Trei lei.', ''], [1, null, 'Poftim banii. La revedere!']] },
  { title: 'La doctor', who: [['👨', 'doctorul'], ['👧', 'Oana']], lines: [[0, 'Bună ziua, Oana! Ce te doare?', ''], [1, null, 'Mă doare gâtul.'], [0, 'Deschide gura, te rog. Spune „aaa”!', ''], [1, null, 'Aaa! Este grav?'], [0, 'Nu. Bea ceai cald și te vei face bine.', '']] },
  { title: 'Vecinul nou', who: [['👦', 'Tudor'], ['👧', 'Mara']], lines: [[1, 'Bună! Tu ești vecinul nou?', ''], [0, null, 'Da, ne-am mutat ieri. Eu sunt Tudor.'], [1, 'Eu sunt Mara. Vrei să ne jucăm?', ''], [0, null, 'Da! Ce joc alegem?']] },
  { title: 'Ziua de naștere', who: [['👧', 'Ina'], ['👦', 'Dan']], lines: [[1, 'La mulți ani, Ina!', ''], [0, null, 'Mulțumesc, Dan! Intră!'], [1, 'Ți-am adus o carte.', ''], [0, null, 'Ce bucurie! Îmi plac cărțile.']] },
];

// ───────────────────────── cpart — the book ─────────────────────────

/** Books made up for the sheet: title, author, the picture on the cover. */
export const BOOKS: readonly [string, string, string][] = [
  ['Ursulețul curios', 'Ioana Mărgărit', '🐻'], ['Aventurile lui Puf', 'Andrei Toma', '🐱'], ['Zâna florilor', 'Mira Albu', '🌷'],
  ['Racheta de hârtie', 'Victor Lazăr', '🚀'], ['Pădurea fermecată', 'Dana Florea', '🌲'], ['Peștișorul albastru', 'Radu Mihăilă', '🐟'],
  ['Melcul călător', 'Simona Pop', '🐌'], ['Prietenul meu, dinozaurul', 'Cezar Bratu', '🦖'], ['Iarna lui Fulguț', 'Ana Ilie', '⛄'],
  ['Vaporașul vesel', 'Tudor Marinescu', '⛵'], ['Steaua din grădină', 'Ilinca Barbu', '⭐'], ['Bufnița înțeleaptă', 'Mihai Sandu', '🦉'],
];

// ───────────────────────── sondaj — the class investigation ─────────────────────────

/** A question for the class and four answers (picture, word). */
export const SURVEYS: readonly { q: string; topic: string; options: [string, string][] }[] = [
  { q: 'Ce fruct îți place cel mai mult?', topic: 'fructul preferat', options: [['🍎', 'mărul'], ['🍌', 'banana'], ['🍐', 'para'], ['🍇', 'strugurii']] },
  { q: 'Care este anotimpul tău preferat?', topic: 'anotimpul preferat', options: [['❄️', 'iarna'], ['🌷', 'primăvara'], ['☀️', 'vara'], ['🍂', 'toamna']] },
  { q: 'Ce animal de companie ți-ar plăcea?', topic: 'animalul de companie', options: [['🐱', 'pisica'], ['🐶', 'câinele'], ['🐟', 'peștișorul'], ['🐰', 'iepurașul']] },
  { q: 'Cum vii la școală?', topic: 'drumul spre școală', options: [['🏃', 'pe jos'], ['🚗', 'cu mașina'], ['🚌', 'cu autobuzul'], ['🚲', 'cu bicicleta']] },
  { q: 'Ce legumă îți place cel mai mult?', topic: 'leguma preferată', options: [['🥕', 'morcovul'], ['🥔', 'cartoful'], ['🥒', 'castravetele'], ['🌽', 'porumbul']] },
  { q: 'Ce animal sălbatic îți place cel mai mult?', topic: 'animalul sălbatic preferat', options: [['🐻', 'ursul'], ['🦊', 'vulpea'], ['🐺', 'lupul'], ['🦉', 'bufnița']] },
  { q: 'La ce instrument ți-ar plăcea să cânți?', topic: 'instrumentul preferat', options: [['🎸', 'chitara'], ['🥁', 'toba'], ['🎺', 'trompeta'], ['🎻', 'vioara']] },
  { q: 'Cu ce te joci cel mai des în pauză?', topic: 'jocul din pauză', options: [['⚽', 'mingea'], ['🪀', 'yo-yo'], ['🧩', 'puzzle'], ['🎲', 'zarurile']] },
  { q: 'Ce desert îți place cel mai mult?', topic: 'desertul preferat', options: [['🍦', 'înghețata'], ['🍪', 'biscuiții'], ['🎂', 'tortul'], ['🍫', 'ciocolata']] },
  { q: 'Cum a fost vremea azi?', topic: 'vremea de azi', options: [['☀️', 'însorită'], ['☁️', 'înnorată'], ['🌧️', 'ploioasă'], ['❄️', 'cu ninsoare']] },
  { q: 'Ce animal din apă îți place cel mai mult?', topic: 'animalul din apă preferat', options: [['🐬', 'delfinul'], ['🐢', 'țestoasa'], ['🐙', 'caracatița'], ['🦀', 'crabul']] },
  { q: 'Ce sport ți-ar plăcea să faci?', topic: 'sportul preferat', options: [['⚽', 'fotbalul'], ['🎿', 'schiul'], ['🚲', 'ciclismul'], ['⛸️', 'patinajul']] },
];

// ───────────────────────── proiect — my little book ─────────────────────────

/** The kinds of animals of the little book, with animals to choose from (picture, name). */
export const PROJECT_GROUPS: readonly { name: string; animals: [string, string][] }[] = [
  { name: 'animale de la fermă', animals: [['🐄', 'vaca'], ['🐑', 'oaia'], ['🐔', 'găina'], ['🐷', 'porcul'], ['🐴', 'calul'], ['🐐', 'capra']] },
  { name: 'animale din pădure', animals: [['🐻', 'ursul'], ['🦊', 'vulpea'], ['🐺', 'lupul'], ['🐿️', 'veverița'], ['🦔', 'ariciul'], ['🦉', 'bufnița']] },
  { name: 'animale din apă', animals: [['🐟', 'peștele'], ['🐬', 'delfinul'], ['🐳', 'balena'], ['🐙', 'caracatița'], ['🦀', 'crabul'], ['🐢', 'țestoasa']] },
  { name: 'păsări', animals: [['🦉', 'bufnița'], ['🐦', 'vrabia'], ['🦢', 'lebăda'], ['🦆', 'rața'], ['🐧', 'pinguinul'], ['🦜', 'papagalul']] },
  { name: 'insecte', animals: [['🐝', 'albina'], ['🦋', 'fluturele'], ['🐞', 'buburuza'], ['🐜', 'furnica']] },
  { name: 'animale din țări calde', animals: [['🦁', 'leul'], ['🐘', 'elefantul'], ['🦒', 'girafa'], ['🦓', 'zebra'], ['🐒', 'maimuța'], ['🐊', 'crocodilul']] },
];

// ───────────────────────── scrisf — the letter, the page of a diary ─────────────────────────

/** A kind of writing with a purpose: its parts (named), model texts (one text per part), the pupil's situations, the rows. */
export interface WritingKind {
  title: string;
  /** „scrisorii”, „filei de jurnal”: the name in „Părțile …”. */
  name: string;
  labels: string[];
  models: string[][];
  situations: { text: string; bank: string[]; example: string[] }[];
  fields: { label: string; rows: number }[];
}

export const WRITINGS: readonly WritingKind[] = [
  {
    title: 'Scrisoarea',
    name: 'scrisorii',
    labels: ['locul și data', 'cui îi scriu', 'ce îi scriu', 'încheierea și semnătura'],
    models: [
      ['Brașov, 12 martie', 'Dragă bunico,', 'Am învățat toate literele și acum citesc singur povești. Mi-e dor de tine și de plăcintele tale.', 'Te îmbrățișez cu drag, nepotul tău, Matei'],
      ['Iași, 3 mai', 'Dragă prietene,', 'Clasa noastră a plantat flori în curtea școlii. Eu am plantat o lalea galbenă.', 'Cu prietenie, Sara'],
      ['Constanța, 20 iunie', 'Dragi colegi,', 'Sunt la mare cu părinții. Am găsit scoici și am făcut un castel de nisip.', 'Vă salut cu drag, colegul vostru, Radu'],
      ['Cluj, 5 decembrie', 'Dragă Moș Crăciun,', 'Anul acesta am fost cuminte și am ajutat-o pe mama. Aș vrea o carte cu animale.', 'Cu drag, Ilinca'],
      ['Sibiu, 1 octombrie', 'Dragă unchiule,', 'Am început clasa I. Am o învățătoare bună și mulți colegi noi.', 'Te pup, nepoata ta, Ana'],
      ['Oradea, 14 februarie', 'Dragă mătușă,', 'Ieri a nins mult. Am făcut cu tata un om de zăpadă cu fular roșu.', 'Cu dor, nepotul tău, Vlad'],
    ],
    situations: [
      { text: 'Scrie o scrisoare bunicilor: ce ai învățat la școală.', bank: ['Dragi bunici,', 'la școală', 'am învățat', 'mi-e dor', 'vă îmbrățișez', 'cu drag'], example: ['(orașul tău), (data de azi)', 'Dragi bunici,', 'La școală am învățat să citesc. Mi-e dor de voi.', 'Vă îmbrățișez cu drag, (numele tău)'] },
      { text: 'Scrie o scrisoare unui prieten: ce ai făcut în vacanță.', bank: ['Dragă prietene,', 'în vacanță', 'am fost', 'la munte', 'la mare', 'cu prietenie'], example: ['(orașul tău), (data de azi)', 'Dragă prietene,', 'În vacanță am fost la munte cu părinții. Am urcat pe un deal mare.', 'Cu prietenie, (numele tău)'] },
      { text: 'Scrie o scrisoare lui Moș Crăciun.', bank: ['Dragă Moș Crăciun,', 'am fost cuminte', 'aș vrea', 'o carte', 'un joc', 'cu drag'], example: ['(orașul tău), (data de azi)', 'Dragă Moș Crăciun,', 'Am fost cuminte tot anul. Aș vrea un joc de construcții.', 'Cu drag, (numele tău)'] },
      { text: 'Scrie o scrisoare doamnei învățătoare: ce îți place la școală.', bank: ['Dragă doamnă învățătoare,', 'îmi place', 'să citesc', 'să desenez', 'colegii', 'cu drag'], example: ['(orașul tău), (data de azi)', 'Dragă doamnă învățătoare,', 'Îmi place să citesc și să desenez la școală. Mulțumesc pentru povești!', 'Cu drag, (numele tău)'] },
      { text: 'Scrie o scrisoare unui coleg bolnav.', bank: ['Dragă coleg,', 'însănătoșire grabnică', 'ne e dor de tine', 'la școală', 'te așteptăm', 'cu drag'], example: ['(orașul tău), (data de azi)', 'Dragă coleg,', 'Ne e dor de tine la școală. Însănătoșire grabnică!', 'Te așteptăm, (numele tău)'] },
      { text: 'Scrie o scrisoare verișorului tău: cum este iarna la tine.', bank: ['Dragă vere,', 'a nins', 'sanie', 'om de zăpadă', 'vino la noi', 'te pup'], example: ['(orașul tău), (data de azi)', 'Dragă vere,', 'La noi a nins mult. Ne dăm cu sania. Vino și tu!', 'Te pup, (numele tău)'] },
      { text: 'Scrie o scrisoare mamei: de ce o iubești.', bank: ['Dragă mamă,', 'te iubesc', 'pentru că', 'mă ajuți', 'îmi citești', 'cu drag'], example: ['(orașul tău), (data de azi)', 'Dragă mamă,', 'Te iubesc pentru că îmi citești povești seara.', 'Cu drag, (numele tău)'] },
    ],
    fields: [{ label: 'Locul, data', rows: 1 }, { label: 'Cui îi scriu?', rows: 1 }, { label: 'Ce îi scriu', rows: 2 }, { label: 'Încheierea', rows: 1 }],
  },
  {
    title: 'Fila de jurnal',
    name: 'filei de jurnal',
    labels: ['data', 'titlul', 'ce s-a întâmplat', 'cum m-am simțit'],
    models: [
      ['Luni, 15 septembrie', 'Prima zi de școală', 'Am mers la școală cu mama. Doamna învățătoare ne-a dat câte o carte.', 'M-am simțit emoționat, dar și fericit.'],
      ['Sâmbătă, 6 decembrie', 'Ghetuțele pline', 'Dimineața am găsit în ghete dulciuri și o carte.', 'M-am bucurat foarte mult.'],
      ['Duminică, 20 octombrie', 'La bunici', 'Am cules mere cu bunicul și am hrănit găinile.', 'Mi-a plăcut mult la țară.'],
      ['Miercuri, 14 ianuarie', 'Prima ninsoare', 'A nins toată noaptea. În curte am făcut un om de zăpadă.', 'Am fost foarte vesel.'],
      ['Vineri, 1 iunie', 'Ziua copilului', 'Am fost în parc cu colegii. Am mâncat înghețată și ne-am jucat.', 'A fost o zi minunată.'],
      ['Joi, 9 aprilie', 'Puiul de vrabie', 'Am găsit un pui de vrabie căzut din cuib. Tata l-a pus la loc.', 'Am fost îngrijorat, apoi liniștit.'],
    ],
    situations: [
      { text: 'Scrie despre ziua de azi.', bank: ['azi', 'am fost', 'la școală', 'am învățat', 'm-am simțit', 'bine'], example: ['(ziua și data de azi)', 'O zi la școală', 'Azi am învățat o literă nouă și am citit o poveste.', 'M-am simțit bine.'] },
      { text: 'Scrie despre o zi de vacanță.', bank: ['în vacanță', 'am mers', 'la munte', 'la mare', 'm-am bucurat', 'vesel'], example: ['(ziua și data)', 'O zi la munte', 'Am mers pe munte cu părinții și am văzut o cascadă.', 'M-am bucurat mult.'] },
      { text: 'Scrie despre o plimbare în parc.', bank: ['în parc', 'am văzut', 'veverițe', 'leagăne', 'am alergat', 'fericit'], example: ['(ziua și data)', 'Plimbarea din parc', 'În parc am văzut o veveriță și m-am dat în leagăn.', 'Am fost fericit.'] },
      { text: 'Scrie despre ziua ta de naștere.', bank: ['ziua mea', 'tort', 'prieteni', 'cadouri', 'lumânări', 'bucuros'], example: ['(ziua și data)', 'Ziua mea', 'Prietenii mei au venit la mine. Am suflat în lumânări.', 'Am fost foarte bucuros.'] },
      { text: 'Scrie despre o zi cu ploaie.', bank: ['a plouat', 'acasă', 'am desenat', 'am citit', 'curcubeu', 'liniștit'], example: ['(ziua și data)', 'O zi cu ploaie', 'A plouat toată ziua. Am citit o carte și am desenat.', 'M-am simțit liniștit.'] },
      { text: 'Scrie despre o zi în care ai ajutat pe cineva.', bank: ['am ajutat', 'pe mama', 'pe bunica', 'în grădină', 'am udat', 'mândru'], example: ['(ziua și data)', 'Am ajutat-o pe bunica', 'Am udat florile și am strâns frunzele din curte.', 'Am fost mândru de mine.'] },
      { text: 'Scrie despre o zi cu prietenii.', bank: ['cu prietenii', 'ne-am jucat', 'cu mingea', 'de-a v-ați ascunselea', 'am râs', 'vesel'], example: ['(ziua și data)', 'O zi cu prietenii', 'Ne-am jucat cu mingea și de-a v-ați ascunselea.', 'Am fost vesel toată ziua.'] },
    ],
    fields: [{ label: 'Data', rows: 1 }, { label: 'Titlul', rows: 1 }, { label: 'Ce s-a întâmplat', rows: 2 }, { label: 'Cum m-am simțit', rows: 1 }],
  },
];
