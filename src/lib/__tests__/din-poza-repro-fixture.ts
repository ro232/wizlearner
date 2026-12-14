/**
 * A model's answer made after a contest test of clasa I (ComPer style: „Standard” 5p and „Excelență” 10p, four answers,
 * 100 points, no oficiu), with the kinds of questions the real photo had: the sum of the neighbours, odd numbers in an
 * interval, the days of the week, the double of a neighbour, a sum equal to a difference, problems in two or three steps,
 * an equality with drawings. Our own numbers and words; no photo, no real call. Used by the unit tests and the preview.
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
  { section: 0, type: 'suma vecinilor', question: 'Suma vecinilor numărului 36 este:', options: ['70', '72', '71', '74'], correct: 1, points: 5, math: { expr: '(36-1)+(36+1)' } },
  { section: 0, type: 'impare în interval', question: 'Câte numere impare sunt între 21 și 30?', options: ['4', '5', '3', '6'], correct: 0, points: 5, math: { kind: 'count', from: 21, to: 30, filter: 'odd', inclusive: false } },
  { section: 0, type: 'zilele săptămânii', question: 'Dacă ieri a fost joi, ce zi va fi poimâine?', options: ['sâmbătă', 'duminică', 'luni', 'vineri'], correct: 1, points: 5, math: { kind: 'days', day: 'joi', known: 'ieri', ask: 'poimâine' } },
  { section: 0, type: 'dublul vecinului', question: 'Dublul vecinului mai mare al numărului 14 este:', options: ['28', '30', '15', '32'], correct: 1, points: 5, math: { expr: '2*(14+1)' } },
  { section: 0, type: 'sumă = diferență', question: 'Ce număr lipsește?   18 + … = 45 − 20', options: ['7', '8', '25', '6'], correct: 0, points: 5, math: { expr: '18+x=45-20', solve: 'x' } },
  { section: 0, type: 'calcul', question: 'Calculează: 47 − 5 − 4 − 3 =', options: ['35', '36', '34', '45'], correct: 0, points: 5, math: { expr: '47-5-4-3' } },
  { section: 0, type: 'comparare', question: 'Ce semn pui între 25 + 13 și 50 − 12?', options: ['<', '>', '='], correct: 2, points: 5, math: { kind: 'compare', left: '25+13', right: '50-12' } },
  { section: 0, type: 'par impar', question: 'Care număr este impar?', options: ['24', '38', '57', '90'], correct: 2, points: 5, math: { kind: 'parity', want: 'odd' } },
  { section: 0, type: 'vecini', question: 'Vecinii numărului 60 sunt:', options: ['59 și 61', '58 și 62', '60 și 61', '59 și 60'], correct: 0, points: 5, math: { kind: 'neighbors', n: 60 } },
  { section: 0, type: 'animale', question: 'Care dintre aceste animale este domestic?', options: ['vaca', 'lupul', 'vulpea', 'ursul'], correct: 0, points: 5 },
  { section: 1, type: 'problemă în 3 pași', question: 'Mihai are 25 de timbre. Primește de la bunic 12 timbre, îi dă surorii lui 8 timbre și apoi mai cumpără 5. Câte timbre are acum?', options: ['34', '24', '40', '30'], correct: 0, points: 10, math: { expr: '25+12-8+5' } },
  { section: 1, type: 'problemă în 2 pași', question: 'Într-un coș sunt 18 mere, iar pere sunt cu 7 mai multe decât mere. Câte fructe sunt în coș?', options: ['25', '43', '42', '33'], correct: 1, points: 10, math: { expr: '18+(18+7)' } },
  { section: 1, type: 'egalitate cu desene', question: 'Știind că ■ + ■ = 16 și ■ + ▲ = 13, cât valorează ▲?', options: ['5', '8', '3', '6'], correct: 0, points: 10, math: { kind: 'symbols', equations: ['■ + ■ = 16', '■ + ▲ = 13'], ask: '▲' } },
  { section: 1, type: 'zilele săptămânii', question: 'Azi este marți. Ce zi va fi peste 9 zile?', options: ['joi', 'miercuri', 'vineri', 'marți'], correct: 0, points: 10, math: { kind: 'days', day: 'marți', known: 'azi', ask: 'azi', plus: 9 } },
  { section: 1, type: 'numărare', question: 'Câte numere sunt de la 85 la 99, inclusiv acestea?', options: ['15', '14', '16', '13'], correct: 0, points: 10, math: { kind: 'count', from: 85, to: 99, filter: 'all', inclusive: true } },
];

export const COMPER_ANSWER = {
  subject: 'Matematică și explorarea mediului',
  level: 'I',
  sections: [{ title: 'Standard', points: 5 }, { title: 'Excelență', points: 10 }],
  optionsCount: 4,
  letterStyle: 'upper',
  total: 100,
  oficiu: 0,
  story: null,
  items: COMPER_ITEMS,
  source: COMPER_SOURCE,
};
