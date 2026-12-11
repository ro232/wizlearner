/**
 * Words and sentences for reading with „doar literele învățate” (taught.ts): what a clasa I pupil can read after the first
 * letters, written here for this app (none taken from a textbook). Pure data, without imports.
 *
 * - READ_WORDS: common words a child of 6–7 knows, each split into syllables by hand after the DOOM 3 rules (one consonant
 *   between vowels goes to the next syllable: ca-să; two are split: car-te, unless the second is l or r after b c d f g h p
 *   t v: ca-pră, cla-mă; of three, the first stays: tas-tă, ghioz-dan; ch and gh count as one consonant: u-re-che;
 *   the diphthongs ea, oa, ia, ie, ua, uă stay in one syllable: sea-ră, soa-re, ro-uă). Words with a doubtful hiatus
 *   (cutie, linie, găină, ziar …) are left out, so no split can be argued with. It is never computed; a test checks every
 *   split against the rules again. Many of them are made of the first letters of the year (a m u n i e r o c ă l), where
 *   the ready lists of the lessons have almost nothing.
 * - READ_NAMES: names of children for the sentences (a capital is read too); never a child's own name, never stored.
 * - READ_SENTENCES: short sentences (2 to 7 words), each ending in „.”, „?” or „!”, every word of them plain Romanian;
 *   the sheets keep those made only of the letters taught.
 */

/** Words split into syllables („ma-ma”); joined without the hyphens they give the word. */
export const READ_WORDS: readonly string[] = [
  // a m u n i e
  'ma-ma', 'ma-mi', 'na-ni', 'a-ni', 'u-nu', 'un', 'nu', 'mai', 'nai', 'ne-ne', 'nu-me', 'mi-ne', 'a-nu-me', 'mea', 'eu', 'ea', 'nea',
  // r o
  'ma-re', 'me-re', 'ra-me', 'rar', 'a-mar', 'iar', 'iar-na', 'om', 'ou', 'nou', 'nor', 'nori', 'noi', 'o-ra', 'o-rar',
  'mo-rar', 'no-roi', 'oa-ie', 'ma-ri-nar', 'o-ri-ce',
  // c ă l
  'car', 'cor', 'cuc', 'rac', 'mac', 'nuc', 'ac', 'a-cum', 'co-cor', 'ca-me-ra', 'mă-rar', 'măr', 'ca-nă', 'ma-mă', 'că-ma-ră',
  'ro-uă', 'no-uă', 'cu-nu-nă', 'mă-mi-că', 'ra-mă', 'o-ră', 'lac', 'cal', 'lu-nă', 'la-lea', 'leu', 'melc', 'lemn', 'mal', 'co-lac',
  'i-nel', 'la-le-le', 'cla-mă', 'clar', 'cu-loa-re', 'oa-lă', 'moa-le', 'nu-că', 'lu-mi-nă', 'ca-lul',
  'ra-mu-ră', 'moa-ră', 'ca-ră', 'ră-coa-re', 'u-li-ță', 'co-roa-nă', 'lu-cru',
  // ce t s
  'ceai', 'cer', 'cerc', 'cer-cel', 'cea-ră', 're-ce', 'a-ce-le', 'ce-re-re', 'ta-ta', 'ta-tă', 'tort', 'tren', 'tun', 'ta-re',
  'toam-nă', 'trei', 'trac-tor', 'tea-tru', 'tu-net', 'car-te', 'te-ren', 'to-ma-tă', 'tu-nel', 'mo-tor',
  'sa-re', 'sac', 'sat', 'soa-re', 'ca-să', 'ma-să', 'nas', 'os', 'urs', 'sa-la-tă', 'stea', 'ceas', 'sus', 'mers', 'so-ră',
  'sea-ră', 'su-tă', 'tas-tă', 'cos-tum', 'stol', 'sce-nă', 'cer-nea-lă', 'lis-tă', 'cas-tel',
  // p v ci
  'pom', 'pat', 'pui', 'pa-ră', 'pe-re', 'ploa-ie', 'pa-puc', 'plop', 'cea-pă', 'lap-te', 'per-nă', 'a-pă', 'pa-tru', 'lup',
  'cap', 'pe-ta-lă', 'poar-tă', 'pal-ma', 'plu-tă', 'pes-te', 'pă-pu-șă',
  'va-că', 'val', 'vas', 'va-ră', 'vul-pe', 'va-por', 'e-lev', 'co-vor', 'vo-ce', 'vre-me',
  'cinci', 'cio-rap', 'a-rici', 'ci-nă', 'ciu-per-că', 'cioa-ră', 'cio-can', 'pi-si-că', 've-cin', 'a-ici', 'nuci', 'cioc', 'pici',
  'ci-ne', 'cio-co-la-tă', 'circ', 'tri-ci-cle-tă',
  // d ș î â b
  'dop', 'dar', 'du-lap', 'deal', 'doi', 'drum', 'nod', 'sud', 'din-te', 'do-vleac', 'dans', 'pod', 'la-dă', 'ca-dou', 'un-de',
  'ver-de', 'dul-ce', 'de-ge-te', 'de-sen', 'nas-tu-re', 'do-mi-no',
  'șoa-re-ce', 'școa-lă', 'coș', 'u-șă', 'șa-se', 'peș-te', 'ma-și-nă', 'șal', 'ci-reș', 'șo-se-te', 'mu-șe-țel',
  'în', 'î-not', 'îm-pă-rat', 'în-că', 'î-nalt', 'în-ce-put', 'în-cet',
  'mâ-nă', 'câi-ne', 'pâi-ne', 'lâ-nă', 'râu', 'vânt', 'cân-tec', 'mâi-ne', 'câmp', 'ro-mân', 'lu-mâ-na-re', 'în-tâi', 'stân-că',
  'bec', 'ba-lon', 'bar-că', 'ban-că', 'brad', 'al-bi-nă', 'ba-na-nă', 'bun', 'cub', 'bom-boa-nă', 'bu-re-te',
  'le-bă-dă', 'roa-bă', 'bi-ci-cle-tă', 'bu-nic', 'bu-ni-că', 'ti-gru', 'cio-bă-nel',
  // j h g ge ț z gi
  'joc', 'jar', 'a-ju-tor', 'jos', 'ju-mă-ta-te', 'je-leu', 'vră-ji-tor', 'pi-ja-ma', 'joi', 'jur-nal', 'jder',
  'har-tă', 'hai-nă', 'ha-mac', 'ho-ră', 'ham-bar', 'hra-nă', 'pa-har', 'har-nic',
  'gard', 'gol', 'gu-mă', 'gâs-că', 'gră-di-nă', 'drag', 'lung', 'o-gor', 'grâu', 'ga-ta', 'glob', 'go-goa-șă', 'gu-ră', 'gât', 'stra-dă',
  'gem', 'ger', 'geam', 'gean-tă', 'măr-ge-le', 'în-ger',
  'ra-ță', 'a-ță', 'țap', 'ța-ră', 'țin-tă', 'cea-ță', 'dul-cea-ță', 'țea-vă', 'pia-ță', 'pi-ți-goi', 'ver-dea-ță', 'mă-tu-ră',
  'zar', 'zi', 'zid', 'ze-bră', 'zmeu', 'va-ză', 'brân-ză', 'ză-pa-dă', 'za-hăr', 'o-rez', 'zâ-nă', 'zam-bi-lă', 'bu-ză', 'zum-zet',
  're-gi-nă', 'pa-gi-nă', 'mingi', 'ar-gint', 'gim-nas-ti-că',
  // f che chi
  'foc', 'fa-tă', 'fra-te', 'fu-lar', 'flu-tu-re', 'gi-ra-fă', 'frun-ză', 'fag', 'fum', 'fir', 'floa-re', 'fe-reas-tră', 'fer-mă',
  'te-le-fon', 'fruct',
  'che-ie', 'u-re-che', 'o-che-lari', 'pe-re-che', 'ri-di-che', 'chec', 'bu-chet', 've-che',
  'ochi', 'unchi', 'chi-ta-ră', 'chi-flă', 'u-rechi', 'ge-nunchi', 'chioșc',
  // x ghe ghi k
  'ta-xi', 'pix', 'xi-lo-fon', 'sa-xo-fon', 'fix',
  'ghea-ță', 'ghe-te', 'ghem', 'ghea-ră', 'în-ghe-ța-tă', 'ghe-pard',
  'ghin-dă', 'ghi-o-cel', 'ghioz-dan', 'ghim-pe', 'ghi-don', 'ghi-ci-toa-re',
  'ki-wi', 'ka-ra-te', 'ki-lo-gram', 'ki-lo-me-tru', 'ki-mo-no',
];

/** Children's names for the sentences (read with their capital). */
export const READ_NAMES: readonly string[] = ['Ana', 'Mimi', 'Nina', 'Ina', 'Mara', 'Maria', 'Rareș', 'Radu', 'Oana', 'Ionel', 'Elena', 'Matei', 'Sara', 'Tudor', 'Petru', 'Vlad', 'Dan', 'Bogdan', 'Ilinca', 'Luca', 'Irina', 'Toma'];

/** Short sentences to read, with their mark at the end. */
export const READ_SENTENCES: readonly string[] = [
  // a m u n i e r o
  'Ea e mama mea.', 'Mimi e a mea.', 'Nu mai iau.', 'Ana e aici.', 'Eu am un nume.', 'Mama are mere.',
  'Ana are mere.', 'Marea e mare.', 'Mara are un ou.', 'Noi avem mere.', 'Iarna e rece.', 'Eu am mere.',
  'Ana e mare.', 'Mama nu e acum aici.', 'Ana are o oaie.', 'Oana are un ou.', 'Noi nu mai avem mere.',
  // c ă l
  'Racul e mic.', 'Calul e mare.', 'Mara are un cal.', 'Ana are o cană.', 'Mama are un măr.', 'Luna e mare.', 'Lacul e mare.',
  'Mama are un inel.', 'Cucul cântă.', 'Melcul e mic.', 'Ana are lalele.', 'Calul are coamă.', 'Oana are o cameră mare.',
  'Ilinca are mere.', 'Mama are o oală mare.', 'Cocorul e acolo.', 'Nucul e mare.', 'Ana are un colac.', 'Elena are un mac.',
  // ce t s
  'Cerul e senin.', 'Ceaiul e cald.', 'Tata are un tractor.', 'Trenul e lung.', 'Tata citește o carte.', 'Toamna e aici.',
  'Soarele e sus.', 'Sara are o casă.', 'Ursul e mare.', 'Seara e rece.', 'Sara are o soră.', 'Masa e mare.', 'Tudor are un ceas.',
  'Steaua e sus.', 'Ceasul sună.', 'Tata e acasă.', 'Matei are un cerc.', 'Sora mea cântă.', 'Satul e mic.', 'Ana are un cercel.',
  // p v ci
  'Pomul e mare.', 'Puiul e mic.', 'Petru are o pară.', 'Plouă tare.', 'Ana are pere.', 'Lupul e în pădure.', 'Apa e rece.',
  'Vaca are lapte.', 'Vara e frumoasă.', 'Vlad are un vapor.', 'Vulpea e roșcată.', 'Valul e mare.', 'Elevul scrie.',
  'Ariciul are ace.', 'Pisica toarce.', 'Am cinci nuci.', 'Cioara e pe pom.', 'Ciuperca e sub pom.', 'Vecinul are o pisică.',
  // d ș î â b
  'Dan are un dulap.', 'Dealul e verde.', 'Drumul e lung.', 'Dinții sunt albi.', 'Ușa e deschisă.', 'Școala e aproape.',
  'Peștele înoată.', 'Mașina e roșie.', 'Șoricelul e mic.', 'Câinele latră.', 'Pâinea e caldă.', 'Bate vântul.',
  'Râul e lung.', 'Mâna mea e mică.', 'Bunica face pâine.', 'Bradul e verde.', 'Barca e pe lac.', 'Balonul e mare.',
  'Bogdan are o bicicletă.', 'Albina e pe floare.', 'Bunicul are o barcă.', 'Îmi place să înot.', 'Împăratul are o coroană.',
  // j h g ge ț z gi
  'Jocul e frumos.', 'Ionel joacă un joc.', 'Hamacul e în curte.', 'Harta e mare.', 'Grădina e verde.', 'Gâsca e albă.',
  'Gura e mică.', 'Geamul e curat.', 'E ger afară.', 'Geanta e grea.', 'Rața înoată.', 'Ceața e deasă.', 'Țara mea e frumoasă.',
  'Zebra are dungi.', 'Zmeul zboară sus.', 'Vaza e pe masă.', 'Zăpada e albă.', 'Regina are o coroană.', 'Pagina e albă.',
  // f che chi
  'Fata are un fular.', 'Fluturele zboară.', 'Focul e cald.', 'Frunza e verde.', 'Floarea e roșie.', 'Fratele meu e mic.',
  'Cheia e pe masă.', 'Ochelarii sunt noi.', 'Am o pereche de ghete.', 'Unchiul meu cântă la chitară.', 'Ochii ei sunt verzi.',
  // x ghe ghi k
  'Taxiul e galben.', 'Am un pix nou.', 'Gheața e rece.', 'Ghiocelul e alb.', 'Ghiozdanul e greu.', 'Ghinda e sub stejar.',
  'Kiwi e un fruct.',
];
