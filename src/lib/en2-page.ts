/**
 * „Evaluarea Națională II” (/evaluare-nationala-clasa-a-2-a): the page of the three practice tests
 * for the end of clasa a II-a (worksheet/en2.ts). Only plain data here, so the sitemap, the menu and
 * the search can use it without the sheet engine.
 */
export const EN2_PATH = '/evaluare-nationala-clasa-a-2-a';

export interface En2Test {
  /** The ready-made sheet (curriculum/presets.ts); it turns the barem on (mathAnswers). */
  preset: 'test-en2-scris' | 'test-en2-citit' | 'test-en2-matematica';
  title: string;
  /** What the test has, in one or two sentences. */
  text: string;
  items: number;
}

export const EN2_TESTS: En2Test[] = [
  {
    preset: 'test-en2-scris',
    title: 'Limbă și comunicare – Scris',
    text: 'Transcrierea unui text scurt, cuvinte cu același înțeles și cu înțeles opus, forma corectă a cuvântului, semnele de punctuație, despărțirea în silabe.',
    items: 12,
  },
  {
    preset: 'test-en2-citit',
    title: 'Limbă și comunicare – Citit',
    text: 'Un text nou, de citit singur, și întrebări despre el: titlul și autorul, răspunsuri de încercuit, Da / Nu, completări, părerea copilului cu o explicație.',
    items: 15,
  },
  {
    preset: 'test-en2-matematica',
    title: 'Matematică și explorarea mediului',
    text: 'O poveste cu un tabel și itemi despre ea: numere până la 1 000, adunări și scăderi cu probă, o problemă cu bani, figuri, ceasul, unități de măsură, natura.',
    items: 18,
  },
];

/** The generator address of a test: the ready-made sheet, in clasa a II-a, with its barem. */
export const en2Href = (t: En2Test) => `/generator?fisa=${t.preset}&clasa=II`;
