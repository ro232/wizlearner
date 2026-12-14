import { describe, expect, it, vi } from 'vitest';
import { handleDinPoza, requestBody, SYSTEM_PROMPT, type PhotoDeps, type PhotoResult } from '@/lib/din-poza/handler';
import { createPhotoLimiter } from '@/lib/din-poza/rate-limit';
import type { PhotoCatalog } from '@/lib/din-poza/catalog-list';
import { MAX_PHOTOS } from '@/lib/din-poza/flag';
import { parseAnswer } from '@/lib/din-poza/answer';
import { MIX_MAX, MIX_PHOTO_MAX } from '@/lib/worksheet/mix-sets';
import { chosenTopics, commonRange, oneRange, rowsOf } from '@/lib/worksheet/mix-edit';

// Two or three photos (pages of one lesson) → ONE model call → one merged list of topics → one sheet.

const CATALOG: PhotoCatalog = { text: '1 Adunări (P1)', codes: new Map([['1', 'math:add']]), byId: new Map() };
const ORIGIN = 'https://site.test';
const jpeg = (n = 10, fill = 1) => {
  const b = new Uint8Array(n).fill(fill);
  b.set([0xff, 0xd8, 0xff, 0xe0]);
  return b;
};

function request(photos: Uint8Array<ArrayBuffer>[], type = 'image/jpeg'): Request {
  const form = new FormData();
  photos.forEach((p, i) => form.append('poza', new Blob([p], { type }), `poza-${i + 1}.jpg`));
  return new Request(`${ORIGIN}/api/din-poza`, { method: 'POST', body: form, headers: { origin: ORIGIN, 'sec-fetch-site': 'same-origin', 'x-forwarded-for': '7.7.7.7' } });
}

const MERGED = {
  detected: 'Numerele până la 20 și sunetul M, pe trei pagini.',
  clasa: '1', query: 'numere', matches: [],
  // more than six types across the pages, one twice
  topics: [
    { t: 'vecini', range: 20 }, { t: 'sir', range: 20 }, { t: 'compara', range: 20 }, { t: 'adunari', range: 20 }, { t: 'sir', range: 20 },
    { t: 'scaderi', range: 100 }, { t: 'sunetinitial', letter: 'M' }, { t: 'silabe' }, { t: 'pare', range: 20 },
  ],
  format: 'test', poveste: false,
};

function deps(answer: unknown = MERGED) {
  const logs: string[] = [];
  const fetchMock = vi.fn(async () => new Response(JSON.stringify({ content: [{ type: 'text', text: JSON.stringify(answer) }], usage: { input_tokens: 5000, output_tokens: 200 } }), { headers: { 'content-type': 'application/json' } }));
  const d: PhotoDeps = {
    env: { NEXT_PUBLIC_DIN_POZA: '1', ANTHROPIC_API_KEY: 'sk-ant-test' },
    fetch: fetchMock as unknown as typeof fetch,
    catalog: () => CATALOG,
    limiter: createPhotoLimiter(10, 30, 300),
    log: (l) => logs.push(l),
  };
  return { d, logs, fetchMock };
}

describe('two or three photos, one call, one sheet', () => {
  it('sends every photo as an image of ONE call and counts one request', async () => {
    const { d, logs, fetchMock } = deps();
    const res = await handleDinPoza(request([jpeg(10, 1), jpeg(12, 2), jpeg(14, 3)]), d);
    expect(res.status).toBe(200);
    // the classification is ONE call with every photo; a test is then written again („Test reprodus”, repro.ts): one more
    const bodies = fetchMock.mock.calls.map((c) => JSON.parse(String((c as unknown as [string, RequestInit])[1].body)));
    expect(bodies.filter((b) => !JSON.stringify(b.system).includes('Scrie un test NOU'))).toHaveLength(1);
    const sent = bodies[0];
    const content = sent.messages[0].content;
    expect(content.filter((c: { type: string }) => c.type === 'image')).toHaveLength(3);
    expect(content[1].source.data).toBe(Buffer.from(jpeg(12, 2)).toString('base64'));
    expect(content.at(-1).text).toContain('3 poze');
    // the log: the count of photos and the tokens, nothing of the photos
    const line = JSON.parse(logs[0]);
    expect(line).toMatchObject({ photos: 3, in: 5000, out: 200 });
    expect(logs[0]).not.toMatch(/\/9j|base64/);
    // one request for the limit, whatever the number of photos
    const l = createPhotoLimiter(1, 30, 300);
    const one = { ...d, limiter: l };
    expect((await handleDinPoza(request([jpeg(), jpeg()]), one)).status).toBe(200);
    expect((await handleDinPoza(request([jpeg()]), one)).status).toBe(429);
  });

  it('the merged list: each type once, more than six kept for the checklist, six ticked, one range', async () => {
    const { d } = deps();
    const body = (await (await handleDinPoza(request([jpeg(), jpeg()]), d)).json()) as PhotoResult;
    expect(body.topics.map((t) => t.t)).toEqual(['vecini', 'sir', 'compara', 'adunari', 'scaderi', 'sunetinitial', 'silabe', 'pare']);
    expect(body.topics.length).toBeLessThanOrEqual(MIX_PHOTO_MAX);
    expect(body.format).toBe('test');
    const rows = oneRange(rowsOf(body.topics), body.level);
    expect(rows.filter((r) => r.on)).toHaveLength(MIX_MAX);
    expect(chosenTopics(rows)).toHaveLength(MIX_MAX);
    expect(commonRange(rows)).toBe(20);
    expect(new Set(rows.filter((r) => r.topic.range).map((r) => r.topic.range))).toEqual(new Set([20]));
    // one photo: at most six, as before
    expect(parseAnswer(JSON.stringify(MERGED), CATALOG)!.topics).toHaveLength(MIX_MAX);
  });

  it('refuses a fourth photo, one over 2 MB, more than 5 MB together, a fake among them', async () => {
    const { d, fetchMock } = deps();
    expect((await handleDinPoza(request(Array.from({ length: MAX_PHOTOS + 1 }, () => jpeg())), d)).status).toBe(400);
    expect((await handleDinPoza(request([jpeg(), jpeg(2 * 1024 * 1024 + 10)]), d)).status).toBe(413);
    const near = 1.9 * 1024 * 1024;
    expect((await handleDinPoza(request([jpeg(near), jpeg(near), jpeg(near)]), d)).status).toBe(413);
    const fake = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
    expect((await handleDinPoza(request([jpeg(), fake]), d)).status).toBe(415);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('the instructions say how to merge pages', () => {
    expect(SYSTEM_PROMPT).toContain('2–3 poze');
    expect(SYSTEM_PROMPT).toContain('fiecare tip o singură dată');
    const one = requestBody('m', 'x', [{ mediaType: 'image/jpeg', base64: 'AA' }]);
    expect(one.messages[0].content).toHaveLength(2);
  });
});
