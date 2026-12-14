/**
 * The model's answer on the live ComPer test of clasa I (the page with items 9–18: 8 Standard + 2 Excelență), rebuilt
 * after the live log: `written 18, kept 10, dropped {"numerele întrebării nu sunt în calcul":2, "copiat":2, "vecinii
 * corecți nu apar o dată":2, "răspunsul marcat e greșit":2}` — 18 items for 10 requirements, the hardest kinds lost
 * (the sum of the neighbours, „adunat cu el însuși dă vecinul”, „suma vecinilor = diferența”, the drawings) and pairs of
 * the easy ones (yesterday/tomorrow, „în total N”, „vrea să adune N”, even/odd from … to). Our own wording and numbers;
 * the requirements (`source`) are written in the photo's style, not copied from it.
 */
export const LIVE_SOURCE = [
  'Dacă ieri a fost luni, ce zi va fi mâine?',
  'Care este suma vecinilor numărului 17?',
  'Maria are în total 20 de baloane. 8 sunt roșii, iar restul sunt galbene. Câte baloane galbene are?',
  'Câte numere pare sunt de la 10 la 20?',
  'Ce număr adunat cu el însuși dă vecinul mai mare al lui 23?',
  'Ionel vrea să adune 30 de castane. A adunat deja 18. Câte castane mai are de adunat?',
  'Suma vecinilor numărului 11 este egală cu diferența dintre 30 și ce număr?',
  'Vecinii numărului 26 sunt:',
  'Dacă ■ + ■ = 14 și ■ + ▲ = 12, cât valorează ▲?',
  'Andrei are 12 timbre. Primește 6, apoi dă 4 fratelui său. Câte timbre are acum?',
];

const S = (sourceIndex: number, item: Record<string, unknown>) => ({ sourceIndex, section: sourceIndex >= 8 ? 1 : 0, points: sourceIndex >= 8 ? 10 : 5, ...item });

export const LIVE_ITEMS = [
  // 0: the days — twice
  S(0, { type: 'zilele săptămânii', question: 'Dacă ieri a fost miercuri, ce zi va fi mâine?', options: ['joi', 'vineri', 'marți', 'sâmbătă'], correct: 1, math: { kind: 'days', day: 'miercuri', known: 'ieri', ask: 'mâine' } }),
  S(0, { type: 'zilele săptămânii', question: 'Mâine va fi sâmbătă. Ce zi a fost ieri?', options: ['joi', 'vineri', 'miercuri', 'duminică'], correct: 0, math: { kind: 'days', day: 'sâmbătă', known: 'mâine', ask: 'ieri' } }),
  // 1: the sum of the neighbours — as „neighbors” (one number per answer), then an expression without the question's number
  S(1, { type: 'suma vecinilor', question: 'Suma vecinilor lui 15 este:', options: ['30', '28', '32', '31'], correct: 0, math: { kind: 'neighbors', n: 15 } }),
  S(1, { type: 'suma vecinilor', question: 'Cât face suma vecinilor numărului 13?', options: ['26', '24', '27', '28'], correct: 0, math: { expr: '12+14' } }),
  // 2: „în total N, câte are X” — twice
  S(2, { type: 'total și parte', question: 'Radu are în total 25 de bile. 9 sunt albe, iar restul sunt negre. Câte bile negre are?', options: ['16', '34', '15', '17'], correct: 0, math: { expr: '25-9' } }),
  S(2, { type: 'total și parte', question: 'Într-un coș sunt în total 22 de mere. 7 sunt verzi, restul sunt roșii. Câte mere roșii sunt?', options: ['15', '29', '14', '16'], correct: 0, math: { expr: '22-7' } }),
  // 3: even/odd from … to — twice
  S(3, { type: 'numărare', question: 'Câte numere impare sunt de la 11 la 21?', options: ['5', '6', '10', '11'], correct: 1, math: { kind: 'count', from: 11, to: 21, filter: 'odd', inclusive: true } }),
  S(3, { type: 'numărare', question: 'Câte numere pare sunt de la 4 la 16?', options: ['7', '6', '12', '8'], correct: 0, math: { kind: 'count', from: 4, to: 16, filter: 'even', inclusive: true } }),
  // 4: „adunat cu el însuși dă vecinul” — the result in the calculation instead of the question's number, then a copy
  S(4, { type: 'număr adunat cu el însuși', question: 'Care număr, adunat cu el însuși, dă vecinul mai mic al lui 25?', options: ['12', '13', '24', '11'], correct: 0, math: { expr: 'x+x=24', solve: 'x' } }),
  S(4, { type: 'număr adunat cu el însuși', question: 'Ce număr adunat cu el însuși dă vecinul mai mare al lui 19?', options: ['10', '9', '20', '11'], correct: 0, math: { expr: 'x+x=19+1', solve: 'x' } }),
  // 5: „vrea să adune N, a adunat M” — twice
  S(5, { type: 'cât mai lipsește', question: 'Ana vrea să strângă 28 de timbre. A strâns deja 15. Câte timbre mai are de strâns?', options: ['13', '12', '14', '3'], correct: 0, math: { expr: '28-15' } }),
  S(5, { type: 'cât mai lipsește', question: 'Mihai vrea să citească 30 de pagini. A citit 12. Câte pagini mai are de citit?', options: ['18', '17', '19', '12'], correct: 0, math: { expr: '30-12' } }),
  // 6: „suma vecinilor = …” — as „neighbors” with the wrong answer marked, then a copy
  S(6, { type: 'suma vecinilor egală', question: 'Suma vecinilor lui 12 este egală cu dublul cărui număr?', options: ['24', '12', '11', '13'], correct: 0, math: { kind: 'neighbors', n: 12 } }),
  S(6, { type: 'suma vecinilor egală', question: 'Suma vecinilor numărului 13 este egală cu diferența dintre 30 și ce număr?', options: ['4', '26', '5', '3'], correct: 0, math: { expr: '(13-1)+(13+1)=30-x', solve: 'x' } }),
  // 7: the neighbours
  S(7, { type: 'vecini', question: 'Vecinii numărului 18 sunt:', options: ['17 și 19', '16 și 20', '18 și 19', '17 și 18'], correct: 0, math: { kind: 'neighbors', n: 18 } }),
  // 8: the drawings — the wrong answer marked
  S(8, { type: 'egalitate cu desene', question: 'Știind că ■ + ■ = 10 și ■ + ▲ = 9, cât valorează ▲?', options: ['4', '5', '3', '6'], correct: 1, math: { kind: 'symbols', equations: ['■ + ■ = 10', '■ + ▲ = 9'], ask: '▲' } }),
  // 9: a problem in steps, then another with the wrong answer marked
  S(9, { type: 'problemă în pași', question: 'Elena are 14 nasturi. Primește 7, apoi dă 5 surorii ei. Câte nasturi are acum?', options: ['16', '26', '12', '15'], correct: 0, math: { expr: '14+7-5' } }),
  S(9, { type: 'problemă în pași', question: 'Victor are 10 bile. Primește 8, apoi pierde 3. Câte bile are acum?', options: ['15', '21', '13', '16'], correct: 1, math: { expr: '10+8-3' } }),
];

export const LIVE_ANSWER = {
  subject: 'Matematică',
  level: 'I',
  sections: [{ title: 'Standard', points: 5 }, { title: 'Excelență', points: 10 }],
  optionsCount: 4,
  letterStyle: 'upper',
  total: 100,
  oficiu: 0,
  maxNumber: 30,
  story: null,
  items: LIVE_ITEMS,
  source: LIVE_SOURCE,
};

/** The repair calls: requirement 4 and 6 written right; requirement 8 wrong again (it stays out). */
export const LIVE_REPAIRS: Record<number, unknown> = {
  4: { type: 'număr adunat cu el însuși', question: 'Ce număr trebuie adunat cu el însuși ca să obții vecinul mai mic al lui 29?', options: ['14', '15', '28', '13'], correct: 0, math: { expr: 'x+x=29-1', solve: 'x' } },
  6: { type: 'suma vecinilor egală', question: 'Suma vecinilor lui 9 este egală cu diferența dintre 25 și un număr. Care este acest număr?', options: ['7', '18', '8', '6'], correct: 0, math: { expr: '(9-1)+(9+1)=25-x', solve: 'x' } },
  8: { type: 'egalitate cu desene', question: 'Știind că ■ + ■ = 12 și ■ + ▲ = 10, cât valorează ▲?', options: ['4', '6', '3', '5'], correct: 1, math: { kind: 'symbols', equations: ['■ + ■ = 12', '■ + ▲ = 10'], ask: '▲' } },
};
