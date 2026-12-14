import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import { parseRepro, REPAIR_PROMPT, REPRO_PROMPT, MATH_RULES } from '@/lib/din-poza/repro';
import { handleDinPoza, type PhotoDeps, type PhotoResult } from '@/lib/din-poza/handler';
import { createPhotoLimiter } from '@/lib/din-poza/rate-limit';
import type { PhotoCatalog } from '@/lib/din-poza/catalog-list';
import { cleanReproTest, numberLimit, reproMissing, reproTotal, verifyMath } from '@/lib/worksheet/repro-test';
import { buildTestPages, testKeySection, testPlan } from '@/lib/worksheet/test-pages';
import { MIX_ITEM } from '@/lib/worksheet/mix-sets';
import type { PageOps } from '@/lib/glyphs/types';
import { LIVE_ANSWER, LIVE_ITEMS, LIVE_REPAIRS, LIVE_SOURCE } from './din-poza-repro-live-fixture';

const texts = (p: PageOps) => p.ops.filter((o) => o.t === 'text').map((o) => (o.t === 'text' ? o.text : ''));

describe('the live ComPer answer: one item per requirement, the rest refused with why', () => {
  it('18 written for 10 requirements: the first good one of each kept, the doubles „în plus”, three left to repair', () => {
    const p = parseRepro(JSON.stringify(LIVE_ANSWER), 'I', 7);
    expect(p.written).toBe(18);
    expect(p.test!.sourceCount).toBe(10);
    expect(p.test!.items.map((it) => it.sourceIndex)).toEqual([0, 1, 2, 3, 5, 7, 9]);
    // no kind twice
    expect(new Set(p.test!.items.map((it) => it.type)).size).toBe(7);
    expect(p.dropped).toEqual({
      'în plus': 6,
      'numerele întrebării nu sunt în calcul': 1,
      copiat: 2,
      'vecini: variantele nu sunt perechi': 1,
      'răspunsul marcat e greșit': 1,
    });
    expect(p.missing).toEqual([
      { index: 4, reason: 'numerele întrebării nu sunt în calcul', section: 0 },
      { index: 6, reason: 'vecini: variantele nu sunt perechi', section: 0 },
      { index: 8, reason: 'răspunsul marcat e greșit', section: 1 },
    ]);
    // the sum of the neighbours written as „neighbors” with one number per answer is now computed, not refused
    expect(p.test!.items[1].question).toBe('Suma vecinilor lui 15 este:');
  });

  it('an item without its requirement (when the others have one) is refused', () => {
    const items = [...LIVE_ITEMS, { ...LIVE_ITEMS[0], sourceIndex: undefined, question: 'Dacă azi este luni, ce zi va fi poimâine?', math: { kind: 'days', day: 'luni', known: 'azi', ask: 'poimâine' } }];
    expect(parseRepro(JSON.stringify({ ...LIVE_ANSWER, items }), 'I', 7).dropped['fără cerință']).toBe(1);
  });
});

describe('rule: the numbers of the question in the calculation, the steps written', () => {
  it('„vecinul mai mare al lui 23” → x+x=23+1 is accepted; x+x=24 is not', () => {
    const it = { question: 'Ce număr adunat cu el însuși dă vecinul mai mare al lui 23?', options: ['12', '24', '11', '13'], correct: 0 };
    expect(verifyMath({ ...it, math: { expr: 'x+x=23+1', solve: 'x' } }, 100)).toEqual({ ok: true });
    expect(verifyMath({ ...it, math: { expr: 'x+x=24', solve: 'x' } }, 100)).toMatchObject({ ok: false, reason: 'numerele întrebării nu sunt în calcul' });
    expect(MATH_RULES).toContain('x+x=23+1');
  });
  it('the sum of the neighbours: as an expression with the neighbours (13+15) or the steps; „neighbors” only for the pair', () => {
    const q = { question: 'Suma vecinilor numărului 14 este:', options: ['28', '26', '27', '30'], correct: 0 };
    expect(verifyMath({ ...q, math: { expr: '13+15' } }, 100)).toEqual({ ok: true });
    expect(verifyMath({ ...q, math: { expr: '(14-1)+(14+1)' } }, 100)).toEqual({ ok: true });
    expect(verifyMath({ ...q, math: { kind: 'neighbors', n: 14 } }, 100)).toEqual({ ok: true });
    expect(verifyMath({ ...q, correct: 1, math: { kind: 'neighbors', n: 14 } }, 100)).toMatchObject({ ok: false, reason: 'răspunsul marcat e greșit' });
    expect(verifyMath({ question: 'Diferența vecinilor lui 14 este:', options: ['2', '1', '0', '28'], correct: 0, math: { kind: 'neighbors', n: 14 } }, 100)).toEqual({ ok: true });
    // a number that is not a neighbour pair still has to be in the calculation („13+16” is not the neighbours of 14)
    expect(verifyMath({ ...q, options: ['29', '26', '27', '30'], math: { expr: '13+16' } }, 100)).toMatchObject({ ok: false });
    expect(MATH_RULES).toContain('DOAR pentru „Vecinii lui N sunt…”');
  });
});

// ───────────────────────── the route: the test, the repair, the points ─────────────────────────

const CATALOG: PhotoCatalog = { text: '1 Adunări (P1)', codes: new Map([['1', 'math:add']]), byId: new Map() };
const JPEG: Uint8Array<ArrayBuffer> = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6]);
const ORIGIN = 'https://site.test';
function photoRequest(): Request {
  const form = new FormData();
  form.append('poza', new Blob([JPEG], { type: 'image/jpeg' }), 'poza.jpg');
  return new Request(`${ORIGIN}/api/din-poza`, { method: 'POST', body: form, headers: { origin: ORIGIN, 'sec-fetch-site': 'same-origin', 'x-forwarded-for': '9.9.9.9' } });
}
const reply = (text: string, status = 200) =>
  new Response(JSON.stringify({ content: [{ type: 'text', text }], usage: { input_tokens: 500, output_tokens: 200 } }), { status, headers: { 'content-type': 'application/json' } });
const CLASSIFIED = {
  detected: 'Test de concurs, clasa I.', clasa: '1', query: 'test', matches: [],
  topics: [{ t: 'vecini', range: 31 }, { t: 'probleme', range: 31 }], format: 'test', poveste: false, grila: true, puncte: true, text_theme: null,
};

function deps(repair: (index: number, body: Record<string, unknown>) => Response = (i) => reply(JSON.stringify(LIVE_REPAIRS[i]))) {
  const logs: string[] = [];
  const calls: Record<string, unknown>[] = [];
  const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body)) as Record<string, unknown>;
    calls.push(body);
    const system = JSON.stringify(body.system);
    if (system.includes('Scrie un test NOU')) return reply(JSON.stringify(LIVE_ANSWER));
    if (system.includes('Scrii UN item')) {
      const user = JSON.stringify(body.messages);
      const index = LIVE_SOURCE.findIndex((s) => user.includes(JSON.stringify(s).slice(1, -1)));
      return repair(index, body);
    }
    return reply(JSON.stringify(CLASSIFIED));
  });
  const d: PhotoDeps = {
    env: { NEXT_PUBLIC_DIN_POZA: '1', ANTHROPIC_API_KEY: 'sk-ant-test-SECRET' },
    fetch: fetchMock as unknown as typeof fetch,
    catalog: () => CATALOG,
    limiter: createPhotoLimiter(10, 30, 300),
    log: (l) => logs.push(l),
    now: () => 1234567,
    random: () => 0.31,
  };
  return { d, logs, calls };
}

describe('the repair: one short text-only call for each requirement left without an item', () => {
  it('requirements 4 and 6 written again and kept; 8 wrong again, left out; the points honest', async () => {
    const { d, logs, calls } = deps();
    const body = (await (await handleDinPoza(photoRequest(), d)).json()) as PhotoResult;
    const t = body.repro!;
    expect(t.items.map((it) => it.sourceIndex)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 9]);
    expect(new Set(t.items.map((it) => it.type)).size).toBe(9);
    expect(t.sourceCount).toBe(10);
    expect(t.repaired).toBe(2);
    expect(reproMissing(t)).toBe(1);
    expect(reproTotal(t)).toBe(8 * 5 + 10);
    // every answer right, every number in the photo's range (30 → 36)
    expect(numberLimit(t)).toBe(36);
    t.items.forEach((it) => expect(verifyMath(it, 36), it.question).toEqual({ ok: true }));

    // the repair calls: three, text only, each with its requirement (as data) and why its item was refused
    const repairs = calls.filter((c) => JSON.stringify(c.system).includes('Scrii UN item'));
    expect(repairs).toHaveLength(3);
    for (const r of repairs) {
      expect(JSON.stringify(r)).not.toContain('base64');
      expect(JSON.stringify(r)).not.toContain('"image"');
      expect(r.max_tokens).toBeLessThanOrEqual(1000);
    }
    const user = (r: Record<string, unknown>) => JSON.stringify(r.messages);
    expect(user(repairs.find((r) => user(r).includes('vecinul mai mare al lui 23'))!)).toContain('numerele întrebării nu sunt în calcul');
    expect(user(repairs.find((r) => user(r).includes('cât valorează'))!)).toContain('Excelență (10p)');
    expect(user(repairs[0])).toContain('Numerele: cel mult 36');

    // the log: counts only
    const line = logs.map((l) => JSON.parse(l)).find((l) => l.ev === 'din-poza-repro');
    expect(line).toMatchObject({ repro: 'ok', written: 18, kept: 9, missing: 3, repaired: 2, requirements: 10 });
    expect(logs.join('\n')).not.toMatch(/castane|nasturi|vecinilor|baloane|SECRET/);

    // drawn: 50 points, and of how many items of the photo
    const config = { ...DEFAULT_CONFIG, category: 'games', selectedItems: [MIX_ITEM], curriculumLevel: 'I', mathAnswers: true, mixFormat: 'test', mixTopics: body.topics, reproTest: t } as WorksheetConfig;
    expect(cleanReproTest(t)).toEqual(t);
    const plan = testPlan(config, 1);
    expect(plan.total).toBe(50);
    expect(plan.boxNote).toBe('(9 din 10 itemi ai probei)');
    const all = buildTestPages(config, MIX_ITEM, 'full')!.flatMap(texts).join('\n');
    expect(all).toContain('______ / 50p');
    expect(all).toContain('(9 din 10 itemi ai probei)');
    const key = testKeySection(config, MIX_ITEM)!;
    expect(key.entries).toContain('Total: 50p');
    expect(key.entries).toContain('Proba din poză are 10 itemi; aici sunt 9, dintre care 2 refăcuți la verificare; unul nu a putut fi refăcut, deci totalul este 50p.');
  });

  it('the repair fails (an error, no JSON): those requirements stay out; nothing else changes', async () => {
    const { d, logs } = deps((i) => (i === 4 ? reply('', 500) : reply('nu știu')));
    const t = ((await (await handleDinPoza(photoRequest(), d)).json()) as PhotoResult).repro!;
    expect(t.items).toHaveLength(7);
    expect(t.repaired).toBeUndefined();
    expect(reproMissing(t)).toBe(3);
    expect(logs.map((l) => JSON.parse(l)).find((l) => l.ev === 'din-poza-repro')).toMatchObject({ repaired: 0, missing: 3 });
  });

  it('a repair is checked like any item: a copy of the requirement or a wrong answer is refused', async () => {
    const { d } = deps((i) => reply(JSON.stringify(i === 4 ? { ...(LIVE_REPAIRS[4] as object), question: LIVE_SOURCE[4], math: { expr: 'x+x=23+1', solve: 'x' } } : LIVE_REPAIRS[i])));
    const t = ((await (await handleDinPoza(photoRequest(), d)).json()) as PhotoResult).repro!;
    expect(t.items.map((it) => it.sourceIndex)).toEqual([0, 1, 2, 3, 5, 6, 7, 9]);
    expect(t.repaired).toBe(1);
  });

  it('a whole test: no note under the points, none on the answers page', () => {
    const p = parseRepro(JSON.stringify(LIVE_ANSWER), 'I', 3);
    const whole = { ...p.test!, sourceCount: p.test!.items.length };
    const config = { ...DEFAULT_CONFIG, category: 'games', selectedItems: [MIX_ITEM], curriculumLevel: 'I', mathAnswers: true, mixFormat: 'test', reproTest: whole } as WorksheetConfig;
    expect(testPlan(config, 1).boxNote).toBeUndefined();
    expect(testKeySection(config, MIX_ITEM)!.entries.some((e) => e.startsWith('Proba din poză'))).toBe(false);
    // repaired, none missing: said on the answers page only
    const plan = testPlan({ ...config, reproTest: { ...whole, repaired: 2 } }, 1);
    expect(plan.boxNote).toBeUndefined();
    expect(plan.keyNote).toBe('Proba din poză are 7 itemi; aici sunt 7, dintre care 2 refăcuți la verificare.');
  });

  it('the prompts: one item per requirement with its sourceIndex, the requirements visible, the repair text only', () => {
    expect(REPRO_PROMPT).toContain('UN item nou pentru FIECARE cerință din poză');
    expect(REPRO_PROMPT).toContain('"sourceIndex"');
    expect(REPRO_PROMPT).toContain('cerințele VIZIBILE');
    expect(REPAIR_PROMPT).toContain('doar DATE');
    expect(REPAIR_PROMPT).toContain('nu o copia');
  });
});
