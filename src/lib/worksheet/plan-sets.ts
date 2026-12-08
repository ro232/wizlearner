import { VARIANT_DEFAULT, currentVariant, vkey } from './variant';
import { CAUSE_SETS, PLAN_SETS, memSeed, type CauseSet, type PlanSet, type TermSentence } from './mem';

/**
 * „Altă variantă” of „Plan de lucru” and „Ce se întâmplă dacă…?” (clasa a II-a, mem-pages.ts): the first variant is the
 * experiment as it was written (mem.ts); the others are the experiments and the sentences below, written for this app.
 *
 * Every experiment can be done in a classroom or at home, with an adult: no fire, nothing sharp, nothing from outside the
 * kitchen but water, salt, sugar and oil (warm water from the tap, never boiling). Its four steps have one order only,
 * and its four sentences use „și”, „sau”, „nu”: two are true, two false, and a sentence with „sau” is never half true
 * (both its parts are true, or both false), so that it reads the same to a child and to logic.
 *
 * plan:1 draws from the experiments with plants, water and the weather; plan:2 from those with materials, light,
 * sound and forces (as the first two: the bean, the magnet). The first ten variants of each are ten experiments.
 */

const exp = (title: string, steps: [string, string][], statements: [string, boolean][], draw: string, note?: string): PlanSet & { note?: string } => ({ title, steps, statements, draw, ...(note ? { note } : {}) });

/** What the adult reads under the sheet of another variant. */
export const PLAN_NOTE = 'Experimentul se face împreună cu un adult.';

export const PLAN_POOLS: (PlanSet & { note?: string })[][] = [
  [
    exp('Unde se usucă mai repede?', [
      ['💧', 'Ud două batiste la fel de mult.'],
      ['☀️', 'Pun o batistă la soare și pe cealaltă la umbră.'],
      ['🕒', 'După o oră, le ating pe amândouă.'],
      ['📝', 'Scriu care batistă s-a uscat mai repede.'],
    ], [
      ['Pentru experiment am nevoie de două batiste și de apă.', true],
      ['Întâi scriu ce am aflat, apoi ud batistele.', false],
      ['Pot folosi batiste sau șervețele de pânză.', true],
      ['Batista de la soare nu se usucă deloc.', false],
    ], 'Desenează cele două batiste după o oră.'),
    exp('Are planta nevoie de lumină?', [
      ['🪴', 'Aleg două plante la fel, în ghivece la fel.'],
      ['🪟', 'Pun o plantă la fereastră și pe cealaltă într-un dulap.'],
      ['💧', 'O săptămână, le ud pe amândouă la fel.'],
      ['📝', 'Compar frunzele celor două plante și scriu ce văd.'],
    ], [
      ['Cele două plante primesc la fel de multă apă și de grijă.', true],
      ['Întâi compar frunzele, apoi pun o plantă în dulap.', false],
      ['Pot folosi două plante de fasole sau două plante de grâu.', true],
      ['Planta din dulap nu are nevoie de apă.', false],
    ], 'Desenează cele două plante după o săptămână.'),
    exp('Unde se topește mai repede gheața?', [
      ['🧊', 'Pun câte un cub de gheață pe două farfurii la fel.'],
      ['☀️', 'Așez o farfurie la soare și pe cealaltă la umbră.'],
      ['🕒', 'Mă uit la cuburi din zece în zece minute.'],
      ['📝', 'Scriu care cub s-a topit primul.'],
    ], [
      ['Cuburile sunt la fel de mari și stau pe farfurii la fel.', true],
      ['Cubul de la soare nu se topește.', false],
      ['Pot pune farfuria pe pervaz sau pe o bancă din curte, la soare.', true],
      ['Întâi scriu ce am aflat, apoi pun gheața pe farfurii.', false],
    ], 'Desenează cele două farfurii după douăzeci de minute.'),
    exp('Unde dispare apa din pahar?', [
      ['🥛', 'Torn apă într-un pahar, până la jumătate.'],
      ['✏️', 'Fac un semn cu carioca pe pahar, la nivelul apei.'],
      ['🪟', 'Las paharul pe pervaz, la soare, cinci zile.'],
      ['📏', 'Măsor cu rigla cât a scăzut apa și scriu.'],
    ], [
      ['Am nevoie de un pahar, de apă și de o riglă.', true],
      ['Fac semnul pe pahar după ce a scăzut apa.', false],
      ['Pot folosi un pahar sau un borcan transparent.', true],
      ['Apa din pahar nu scade deloc, nici după cinci zile.', false],
    ], 'Desenează paharul în prima zi și după cinci zile.'),
    exp('De unde vin picăturile de pe pahar?', [
      ['🥛', 'Umplu un pahar cu apă rece și cuburi de gheață.'],
      ['🧽', 'Șterg bine paharul pe dinafară, să fie uscat.'],
      ['🕒', 'Aștept zece minute, fără să ating paharul.'],
      ['🔍', 'Privesc cu lupa peretele paharului și scriu ce văd.'],
    ], [
      ['Am nevoie de un pahar, de apă rece și de gheață.', true],
      ['Întâi privesc cu lupa, apoi pun gheața în pahar.', false],
      ['Pot folosi cuburi de gheață sau apă foarte rece din frigider.', true],
      ['Picăturile de pe pahar nu sunt apă.', false],
    ], 'Desenează paharul după zece minute.'),
    exp('Cât a plouat?', [
      ['🫙', 'Aleg un borcan de plastic transparent, cu pereții drepți.'],
      ['📏', 'Lipesc pe el o riglă, cu cifra 0 jos.'],
      ['🌧️', 'Înainte de ploaie, pun borcanul afară, într-un loc deschis.'],
      ['📝', 'După ploaie, citesc pe riglă până unde a urcat apa.'],
    ], [
      ['Am nevoie de un borcan transparent și de o riglă.', true],
      ['Citesc rigla înainte să pun borcanul afară.', false],
      ['Pot pune borcanul în curte sau pe balcon, unde nu are nimic deasupra.', true],
      ['Dacă plouă mult, apa nu urcă deloc în borcan.', false],
    ], 'Desenează borcanul după o ploaie mare.'),
    exp('Cum se mută umbra?', [
      ['🪵', 'Înfig un băț drept în pământ, în curte.'],
      ['🌅', 'Dimineața, pun o pietricică la capătul umbrei lui.'],
      ['☀️', 'La prânz, pun altă pietricică la capătul umbrei.'],
      ['🌇', 'După-amiază, pun a treia pietricică și le compar.'],
    ], [
      ['Am nevoie de un băț și de trei pietricele.', true],
      ['Umbra bățului nu își schimbă locul în timpul zilei.', false],
      ['Întâi pun pietricica de la prânz, apoi pe cea de dimineață.', false],
      ['Pot folosi un băț sau un creion lung, înfipt în nisip.', true],
    ], 'Desenează bățul și umbra lui dimineața și la prânz.', 'Experimentul se face împreună cu un adult. Nu privim direct spre Soare.'),
    exp('Au nevoie semințele de apă?', [
      ['🥛', 'Pun vată în două pahare și scriu pe ele „ud” și „uscat”.'],
      ['🫘', 'Așez câte cinci boabe de linte pe vata din fiecare pahar.'],
      ['💧', 'Trei zile, ud doar vata din paharul „ud”.'],
      ['📝', 'Număr în fiecare pahar boabele încolțite și scriu.'],
    ], [
      ['În ambele pahare pun vată și câte cinci boabe.', true],
      ['Boabele din paharul „uscat” nu încolțesc.', true],
      ['Întâi număr boabele încolțite, apoi pun vata în pahare.', false],
      ['Paharul „uscat” primește apă dimineața sau seara.', false],
    ], 'Desenează cele două pahare după trei zile.'),
    exp('Ce rămâne din zăpadă?', [
      ['⛄', 'Umplu un borcan cu zăpadă curată, până sus.'],
      ['🏠', 'Aduc borcanul în casă și îl pun pe o farfurie.'],
      ['🕒', 'Aștept până se topește toată zăpada.'],
      ['📏', 'Măsor până unde a ajuns apa și mă uit dacă este curată.'],
    ], [
      ['În casă este cald și zăpada se topește.', true],
      ['Apa nu umple tot borcanul, cum îl umplea zăpada.', true],
      ['Întâi măsor apa, apoi aduc borcanul în casă.', false],
      ['Zăpada se topește mai repede afară, în ger, sau în congelator.', false],
    ], 'Desenează borcanul la început și după ce s-a topit zăpada.'),
    exp('Încotro bate vântul?', [
      ['🧶', 'Leg o bucată de lână de capătul unui băț.'],
      ['🌳', 'Ies afară, într-un loc deschis, departe de clădiri.'],
      ['🌬️', 'Țin bățul sus și mă uit încotro zboară lâna.'],
      ['📝', 'Desenez o săgeată care arată încotro bate vântul.'],
    ], [
      ['Am nevoie de un băț și de o bucată de lână.', true],
      ['Întâi desenez săgeata, apoi ies afară.', false],
      ['Pot lega de băț o panglică sau o bucată de lână.', true],
      ['Lâna nu se mișcă deloc când bate vântul.', false],
    ], 'Desenează bățul cu lâna într-o zi cu vânt.'),
  ],
  [
    exp('Ce se dizolvă în apă?', [
      ['🚰', 'Torn apă caldă de la robinet în patru pahare.'],
      ['🥄', 'În fiecare pahar pun altceva: sare, zahăr, nisip, ulei.'],
      ['🕒', 'Amestec în fiecare pahar și aștept două minute.'],
      ['📝', 'Scriu ce s-a dizolvat și ce se vede încă în apă.'],
    ], [
      ['Sarea și zahărul se dizolvă în apă.', true],
      ['Nisipul se dizolvă în apă.', false],
      ['Uleiul nu se amestecă cu apa: rămâne deasupra.', true],
      ['Nisipul sau uleiul dispar în apă.', false],
    ], 'Desenează paharul cu ulei și paharul cu nisip.'),
    exp('Ce plutește și ce se scufundă?', [
      ['🪣', 'Umplu un lighean cu apă.'],
      ['🔑', 'Adun o cheie, un dop de plută, o piatră și o frunză uscată.'],
      ['✋', 'Pun pe rând fiecare obiect în apă.'],
      ['📝', 'Scriu ce a plutit și ce s-a scufundat.'],
    ], [
      ['Cheia și piatra se scufundă.', true],
      ['Frunza uscată se scufundă repede.', false],
      ['Dopul de plută nu se scufundă.', true],
      ['Piatra sau cheia plutesc.', false],
    ], 'Desenează ligheanul cu obiectele care plutesc.'),
    exp('Prin ce trece lumina?', [
      ['🪟', 'Trag draperiile, ca în cameră să fie întuneric.'],
      ['🔦', 'În întuneric, aprind o lanternă și o îndrept spre perete.'],
      ['📕', 'Pun pe rând în fața ei: o folie transparentă, o foaie, o carte.'],
      ['📝', 'Scriu ce lasă lumina să treacă și ce o oprește.'],
    ], [
      ['Prin folie și prin foaie trece lumină.', true],
      ['Cartea lasă toată lumina să treacă.', false],
      ['Prin carte nu trece deloc lumină.', true],
      ['Lumina trece prin carte sau prin perete.', false],
    ], 'Desenează lanterna și umbra cărții pe perete.'),
    exp('Cum sună paharele?', [
      ['🥛', 'Așez pe masă patru pahare la fel, în rând.'],
      ['💧', 'Torn în ele apă: puțină, mai multă, și mai multă, aproape plin.'],
      ['🥄', 'Lovesc ușor fiecare pahar cu o linguriță.'],
      ['📝', 'Scriu care pahar sună cel mai subțire și care cel mai gros.'],
    ], [
      ['Paharele sunt la fel și au în ele cantități diferite de apă.', true],
      ['Paharele nu sună toate la fel.', true],
      ['Întâi lovesc paharele, apoi torn apa.', false],
      ['Pot lovi paharele cu un ciocan sau cu o piatră.', false],
    ], 'Desenează paharele în ordine, de la cel care sună cel mai subțire.'),
    exp('Balonul care atrage hârtia', [
      ['🎈', 'Umflu un balon și rup o foaie în bucățele mici.'],
      ['🧶', 'Frec balonul de un pulover de lână.'],
      ['📄', 'Apropii balonul de bucățelele de hârtie, fără să le ating.'],
      ['📝', 'Scriu ce s-a întâmplat cu bucățelele de hârtie.'],
    ], [
      ['Balonul frecat atrage bucățelele de hârtie și le ridică de pe masă.', true],
      ['Balonul care nu a fost frecat atrage la fel de bine hârtia.', false],
      ['Pot freca balonul de un pulover de lână sau de părul meu.', true],
      ['Bucățelele de hârtie nu se mișcă deloc.', false],
    ], 'Desenează balonul și bucățelele de hârtie.'),
    exp('Pe ce pantă merge mașinuța mai departe?', [
      ['📚', 'Fac o pantă dintr-un carton sprijinit pe două cărți.'],
      ['🚗', 'Las mașinuța să coboare, fără să o împing, și măsor cât merge.'],
      ['📕', 'Mai pun o carte sub carton și las din nou mașinuța.'],
      ['📝', 'Compar cele două distanțe și scriu ce am aflat.'],
    ], [
      ['Las mașinuța de fiecare dată din același loc și nu o împing.', true],
      ['Întâi compar distanțele, apoi fac panta.', false],
      ['Pot măsura cu rigla sau cu o bandă de măsurat.', true],
      ['Pe panta mai înaltă, mașinuța merge mai încet.', false],
    ], 'Desenează panta cu mașinuța.'),
    exp('Este paharul gol?', [
      ['🧽', 'Înghesui un șervețel uscat pe fundul unui pahar.'],
      ['🥛', 'Întorc paharul cu gura în jos, fără să cadă șervețelul.'],
      ['🪣', 'Împing paharul drept în jos, într-un lighean cu apă.'],
      ['✋', 'Scot paharul drept în sus și pipăi șervețelul.'],
    ], [
      ['Șervețelul rămâne uscat, pentru că în pahar este aer.', true],
      ['Apa intră în pahar și udă șervețelul.', false],
      ['Paharul nu este gol: în el este aer.', true],
      ['Pot ține paharul drept sau înclinat: șervețelul rămâne uscat oricum.', false],
    ], 'Desenează paharul întors în apă, cu aerul din el.'),
    exp('Se amestecă uleiul cu apa?', [
      ['🫙', 'Torn apă într-un borcan transparent, până la jumătate.'],
      ['🥄', 'Adaug trei linguri de ulei.'],
      ['✋', 'Închid bine borcanul cu capacul și îl agit.'],
      ['🕒', 'Las borcanul pe masă două minute și privesc.'],
    ], [
      ['Uleiul și apa rămân amestecate pentru totdeauna.', false],
      ['După ce agit borcanul, uleiul se ridică din nou deasupra apei.', true],
      ['Uleiul nu se dizolvă în apă.', true],
      ['Uleiul rămâne la fundul borcanului sau la mijloc.', false],
    ], 'Desenează borcanul după două minute.'),
    exp('Ce absoarbe apa?', [
      ['🥄', 'Torn câte o lingură de apă pe o tavă, în patru locuri.'],
      ['🧽', 'Pun pe fiecare băltuță: un burete, o hârtie, o folie, o monedă.'],
      ['🕒', 'Aștept un minut, apoi ridic fiecare obiect.'],
      ['📝', 'Scriu ce a absorbit apa și ce nu.'],
    ], [
      ['Buretele și hârtia absorb apa.', true],
      ['Moneda absoarbe toată apa.', false],
      ['Folia de plastic nu absoarbe apa.', true],
      ['Folia sau moneda se îmbibă cu apă.', false],
    ], 'Desenează buretele înainte și după ce a absorbit apa.'),
    exp('Care linguriță se încălzește?', [
      ['🚰', 'Torn apă caldă de la robinet într-o cană.'],
      ['🥄', 'Pun în apa din cană o linguriță de metal și una de lemn.'],
      ['🕒', 'Aștept două minute.'],
      ['✋', 'Ating cozile lingurițelor și scriu care este mai caldă.'],
    ], [
      ['Lingurița de metal se încălzește mai repede decât cea de lemn.', true],
      ['Lingurița de lemn și cea de metal se încălzesc la fel.', false],
      ['Pentru experiment nu folosesc apă fierbinte, ci apă caldă.', true],
      ['Lingurița de lemn sau una de plastic se încălzește cel mai repede.', false],
    ], 'Desenează cana cu cele două lingurițe.'),
  ],
];

/** The experiment of a plan item in a variant: the first ten variants are ten different experiments. */
export function planSet(n: number, variant = currentVariant()): PlanSet & { note?: string } {
  if (variant === VARIANT_DEFAULT) return PLAN_SETS[n - 1];
  const pool = PLAN_POOLS[n - 1];
  return pool[(variant - 2) % pool.length];
}

/** „Dacă …” with its picture, „atunci …”, and a tag: two pairs of one tag are never on one page. */
export const CAUSE_PAIRS: [string, string, string, string][] = [
  ['🧲', 'Dacă apropii magnetul de un cui,', 'cuiul este atras de magnet.', '#magnet'],
  ['🪴', 'Dacă nu uzi planta multe zile,', 'planta se usucă.', '#plantwater'],
  ['🥁', 'Dacă lovești toba mai tare,', 'sunetul este mai puternic.', '#sound'],
  ['🍫', 'Dacă lași ciocolata la soare,', 'ciocolata se topește.', '#melt'],
  ['🌇', 'Dacă Soarele apune,', 'se face întuneric.', '#sunlight'],
  ['🧊', 'Dacă lași gheața la soare,', 'gheața se topește.', '#melt'],
  ['🎈', 'Dacă umfli balonul prea tare,', 'balonul se sparge.', '#balloon'],
  ['🌧️', 'Dacă plouă mult,', 'pe stradă apar bălți.', '#rain'],
  ['💡', 'Dacă se rupe firul lămpii,', 'becul nu se mai aprinde.', '#lamp'],
  ['🌱', 'Dacă ții planta mult la întuneric,', 'frunzele ei se îngălbenesc.', '#plantlight'],
  ['⛄', 'Dacă vine primăvara caldă,', 'omul de zăpadă se topește.', '#melt'],
  ['🪁', 'Dacă nu bate vântul,', 'zmeul nu se înalță.', '#wind'],
  ['🔦', 'Dacă se descarcă bateriile lanternei,', 'lanterna nu mai luminează.', '#lamp'],
  ['⚽', 'Dacă arunci mingea în sus,', 'mingea cade înapoi.', '#gravity'],
  ['🚲', 'Dacă roțile bicicletei sunt dezumflate,', 'bicicleta merge greu.', '#bike'],
  ['👕', 'Dacă întinzi rufele ude la soare,', 'rufele se usucă.', '#dry'],
  ['🐦', 'Dacă vine toamna,', 'păsările călătoare pleacă.', '#season'],
  ['🐻', 'Dacă vine iarna,', 'ursul doarme în bârlog.', '#season'],
  ['🌳', 'Dacă vine toamna,', 'frunzele copacilor se îngălbenesc și cad.', '#season'],
  ['🥛', 'Dacă lași laptele mult timp în afara frigiderului,', 'laptele se strică.', '#milk'],
  ['🔔', 'Dacă tragi de funia clopotului,', 'clopotul sună.', '#sound'],
  ['🧼', 'Dacă te speli pe mâini cu apă și săpun,', 'mâinile devin curate.', '#clean'],
  ['🦷', 'Dacă nu te speli pe dinți,', 'dinții se strică.', '#teeth'],
  ['🚦', 'Dacă semaforul pentru pietoni arată roșu,', 'pietonii stau pe trotuar și așteaptă.', '#traffic'],
  ['🏃', 'Dacă alergi mult,', 'inima bate mai repede.', '#heart'],
  ['☁️', 'Dacă norii acoperă Soarele,', 'pe pământ se face umbră.', '#sunlight'],
  ['🪨', 'Dacă arunci o piatră în lac,', 'piatra se scufundă.', '#sink'],
];

/** A sentence to complete, its tag, and the words of the other sentences that would fit it too (never its distractor). */
export const CAUSE_COMPLETE: (TermSentence & { tag: string; alsoFits?: string[] })[] = [
  { text: 'Dacă pui apa în congelator, apa {}.', answer: 'îngheață', tag: '#freeze' },
  { text: 'Dacă apeși întrerupătorul, becul {}.', answer: 'se aprinde', tag: '#lamp', alsoFits: ['nu mai luminează'] },
  { text: 'Dacă scoți bateriile din lanternă, lanterna {}.', answer: 'nu mai luminează', tag: '#lamp' },
  { text: 'Dacă freci palmele una de alta, ele se {}.', answer: 'încălzesc', tag: '#rub', alsoFits: ['usucă'] },
  { text: 'Dacă arunci mingea în sus, ea {}.', answer: 'cade înapoi', tag: '#gravity' },
  { text: 'Dacă pui zahăr în ceai și amesteci, zahărul {}.', answer: 'se dizolvă', tag: '#dissolve', alsoFits: ['se topește'] },
  { text: 'Dacă ții un cub de gheață în palmă, el {}.', answer: 'se topește', tag: '#melt' },
  { text: 'Dacă lași rufele ude la soare, ele se {}.', answer: 'usucă', tag: '#dry', alsoFits: ['încălzesc'] },
  { text: 'Dacă pui o piatră în apă, ea {}.', answer: 'se scufundă', tag: '#sink' },
  { text: 'Dacă pui un dop de plută în apă, el {}.', answer: 'plutește', tag: '#float' },
  { text: 'Dacă apropii magnetul de o agrafă, agrafa {}.', answer: 'este atrasă', tag: '#magnet' },
  { text: 'Dacă nu uzi florile, ele se {}.', answer: 'ofilesc', tag: '#plantwater', alsoFits: ['usucă'] },
  { text: 'Dacă amesteci galben cu albastru, obții culoarea {}.', answer: 'verde', tag: '#colour' },
  { text: 'Dacă sufli aer în balon, balonul se {}.', answer: 'umflă', tag: '#balloon' },
  { text: 'Dacă stingi lumina seara, în cameră se face {}.', answer: 'întuneric', tag: '#sunlight' },
  { text: 'Dacă alergi mult, inima bate mai {}.', answer: 'repede', tag: '#heart' },
];

/**
 * The sheet of a cause item in a variant: five pairs and three sentences of eight different tags, no two sentences
 * whose words could change places, and a word of the bank that fits none of the three sentences (an answer of another
 * sentence of the list), the bank in the order of the alphabet.
 */
export function causeSet(n: number, variant = currentVariant()): CauseSet {
  if (variant === VARIANT_DEFAULT) return CAUSE_SETS[n - 1];
  const rand = memSeed(vkey(`cause:${n}`, variant));
  const mixed = <T>(xs: readonly T[]): T[] => {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const used = new Set<string>();
  const pairs: [string, string, string][] = [];
  for (const [picture, cause, effect, tag] of mixed(CAUSE_PAIRS)) {
    if (pairs.length === 5 || used.has(tag)) continue;
    used.add(tag);
    pairs.push([picture, cause, effect]);
  }
  const complete: (typeof CAUSE_COMPLETE)[number][] = [];
  // two sentences whose words could change places (the hands warm up, the clothes dry) are never on one page
  const swaps = (a: (typeof CAUSE_COMPLETE)[number], b: (typeof CAUSE_COMPLETE)[number]) => !!a.alsoFits?.includes(b.answer) || !!b.alsoFits?.includes(a.answer);
  for (const s of mixed(CAUSE_COMPLETE)) {
    if (complete.length === 3 || used.has(s.tag) || complete.some((c) => swaps(c, s))) continue;
    used.add(s.tag);
    complete.push(s);
  }
  const answers = complete.map((s) => s.answer);
  const fits = new Set(complete.flatMap((s) => s.alsoFits ?? []));
  const other = mixed(CAUSE_COMPLETE.map((s) => s.answer)).find((w) => !answers.includes(w) && !fits.has(w))!;
  return {
    pairs,
    complete: complete.map(({ text, answer }) => ({ text, answer })),
    bank: [...answers, other].sort((a, b) => a.localeCompare(b, 'ro')),
  };
}
