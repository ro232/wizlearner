/**
 * A model's answer made after a contest test of clasa I (ComPer style: „Standard” 5p and „Excelență” 10p, four answers,
 * 100 points, no oficiu), with the kinds of questions the real photo had: the sum of the neighbours, odd numbers in an
 * interval, the days of the week, the double of a neighbour, a sum equal to a difference, problems in two or three steps,
 * an equality with drawings — numbers up to ~31, as on the photo (December). Our own numbers and words; no photo, no real call. Used by the unit tests and the preview.
 */
export const COMPER_SOURCE = [
  'Care este suma vecinilor numărului 28',
  'Câte numere impare sunt cuprinse între 10 și 20',
  'Dacă mâine va fi miercuri ce zi a fost alaltăieri',
  'Dublul vecinului mai mic al numărului 9 este',
  'Ce număr trebuie pus în locul semnului întrebării',
  'Ana avea 30 de bomboane a dat 5 colegei',
];

export const COMPER_ITEMS = [
  { section: 0, type: 'suma vecinilor', question: 'Suma vecinilor numărului 14 este:', options: ['26', '28', '27', '30'], correct: 1, points: 5, math: { expr: '(14-1)+(14+1)' } },
  { section: 0, type: 'impare în interval', question: 'Câte numere impare sunt de la 11 la 20?', options: ['4', '5', '6', '10'], correct: 1, points: 5, math: { kind: 'count', from: 11, to: 20, filter: 'odd', inclusive: true } },
  { section: 0, type: 'zilele săptămânii', question: 'Dacă ieri a fost joi, ce zi va fi poimâine?', options: ['sâmbătă', 'duminică', 'luni', 'vineri'], correct: 1, points: 5, math: { kind: 'days', day: 'joi', known: 'ieri', ask: 'poimâine' } },
  { section: 0, type: 'dublul vecinului', question: 'Dublul vecinului mai mare al numărului 9 este:', options: ['18', '20', '10', '22'], correct: 1, points: 5, math: { expr: '2*(9+1)' } },
  { section: 0, type: 'sumă = diferență', question: 'Ce număr lipsește?   8 + … = 25 − 10', options: ['7', '8', '15', '6'], correct: 0, points: 5, math: { expr: '8+x=25-10', solve: 'x' } },
  { section: 0, type: 'calcul', question: 'Calculează: 27 − 2 − 4 − 3 =', options: ['18', '19', '17', '27'], correct: 0, points: 5, math: { expr: '27-2-4-3' } },
  { section: 0, type: 'comparare', question: 'Ce semn pui între 15 + 6 și 30 − 9?', options: ['<', '>', '='], correct: 2, points: 5, math: { kind: 'compare', left: '15+6', right: '30-9' } },
  { section: 0, type: 'par impar', question: 'Care număr este impar?', options: ['14', '18', '23', '30'], correct: 2, points: 5, math: { kind: 'parity', want: 'odd' } },
  { section: 0, type: 'vecini', question: 'Vecinii numărului 20 sunt:', options: ['19 și 21', '18 și 22', '20 și 21', '19 și 20'], correct: 0, points: 5, math: { kind: 'neighbors', n: 20 } },
  { section: 0, type: 'cu mai mult', question: 'Ce număr este cu 6 mai mare decât 19?', options: ['25', '13', '24', '26'], correct: 0, points: 5, math: { expr: '19+6' } },
  { section: 1, type: 'problemă în 3 pași', question: 'Mihai are 15 timbre. Primește de la bunic 9 timbre, îi dă surorii lui 6 timbre și apoi mai cumpără 4. Câte timbre are acum?', options: ['22', '14', '24', '18'], correct: 0, points: 10, math: { expr: '15+9-6+4' } },
  { section: 1, type: 'problemă în 2 pași', question: 'Într-un coș sunt 12 mere, iar pere sunt cu 5 mai multe decât mere. Câte fructe sunt în coș?', options: ['17', '29', '28', '22'], correct: 1, points: 10, math: { expr: '12+(12+5)' } },
  { section: 1, type: 'egalitate cu desene', question: 'Știind că ■ + ■ = 16 și ■ + ▲ = 13, cât valorează ▲?', options: ['5', '8', '3', '6'], correct: 0, points: 10, math: { kind: 'symbols', equations: ['■ + ■ = 16', '■ + ▲ = 13'], ask: '▲' } },
  { section: 1, type: 'zilele săptămânii', question: 'Azi este marți. Ce zi va fi peste 9 zile?', options: ['joi', 'miercuri', 'vineri', 'marți'], correct: 0, points: 10, math: { kind: 'days', day: 'marți', known: 'azi', ask: 'azi', plus: 9 } },
  { section: 1, type: 'numărare', question: 'Câte numere sunt de la 17 la 31, inclusiv acestea?', options: ['15', '14', '16', '13'], correct: 0, points: 10, math: { kind: 'count', from: 17, to: 31, filter: 'all', inclusive: true } },
];

/** An item of the environment the model must NOT add to a test of mathematics (the first ComPer render had one). */
export const ENV_ITEM = { section: 0, type: 'animale', question: 'Care dintre aceste animale este domestic?', options: ['vaca', 'lupul', 'vulpea', 'ursul'], correct: 0, points: 5 };

export const COMPER_ANSWER = {
  subject: 'Matematică',
  level: 'I',
  sections: [{ title: 'Standard', points: 5 }, { title: 'Excelență', points: 10 }],
  optionsCount: 4,
  letterStyle: 'upper',
  total: 100,
  oficiu: 0,
  maxNumber: 31,
  story: null,
  items: COMPER_ITEMS,
  source: COMPER_SOURCE,
};
