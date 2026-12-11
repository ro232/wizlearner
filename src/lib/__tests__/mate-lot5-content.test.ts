import { describe, expect, it } from 'vitest';
import { m5Items } from '@/lib/worksheet/mate5-sets';
import { m5Sheet } from '@/lib/worksheet/mate5-pages';
import { DAYS, MINUS, MONTHS, PROBLEM_COUNT, problemOf, type M5Task } from '@/lib/worksheet/mate5-data';
import { GRID_SHAPES, LETTER_LINES, corners, letterCounts } from '@/lib/worksheet/mate5-geo';
import { rng } from '@/lib/worksheet/page-kit';
import { hasIcon } from '@/lib/hints/icons';

/**
 * The content of the fifth lot of MEM sheets: every number of thirty variants recomputed from the page, the shapes closed,
 * the letters counted, the regions of the figures, the pictures in the set of icons.
 */

const MANY = Array.from({ length: 30 }, (_, i) => i + 1);
const ev = (a: number, op: string, b: number) => (op === '+' ? a + b : op === MINUS ? a - b : NaN);
const own = <T extends M5Task['t']>(item: string, t: T, v: number) => m5Sheet(item, v).tasks.filter((x): x is Extract<M5Task, { t: T }> => x.t === t);
const stiOf = (item: string, v: number) => m5Sheet(item, v).tasks.flatMap((x) => (x.t === 'sti' ? [x.task] : []));
const m4Of = (item: string, v: number) => m5Sheet(item, v).tasks.flatMap((x) => (x.t === 'm4' ? [x.task] : []));
const sign = (a: number, b: number) => (a < b ? '<' : a > b ? '>' : '=');

describe('comparisons with a choice', () => {
  it.each(['cmpa:1', 'cmpa:2'])('%s: the sign, the truth, the crossed numbers, the fitting numbers', (item) => {
    const max = item === 'cmpa:1' ? 20 : 100;
    for (const v of MANY) {
      const [signs, truth] = stiOf(item, v);
      if (signs.t !== 'rows' || truth.t !== 'rows') throw new Error('rows');
      for (const r of signs.rows) {
        const [a, b] = r.text.split('…').map((s) => Number(s.trim()));
        expect(a).toBeLessThanOrEqual(max);
        expect(r.options[r.answer], r.text).toBe(sign(a, b));
      }
      expect(new Set(truth.rows.map((r) => r.answer)).size, `${item} ${v}`).toBe(2);
      for (const r of truth.rows) {
        const [a, s, b] = r.text.split(' ');
        expect(r.answer, r.text).toBe(sign(Number(a), Number(b)) === s ? 0 : 1);
      }
      for (const p of own(item, 'pick', v)[0].items) {
        const m = /NU (.+)\.$/.exec(p.text)!;
        const cond = m[1];
        const fits = (n: number) => {
          let x: RegExpExecArray | null;
          if ((x = /^sunt mai mici decât (\d+)$/.exec(cond))) return n < Number(x[1]);
          if ((x = /^sunt mai mari decât (\d+)$/.exec(cond))) return n > Number(x[1]);
          if ((x = /^sunt cuprinse între (\d+) și (\d+)$/.exec(cond))) return n > Number(x[1]) && n < Number(x[2]);
          if ((x = /^au cifra zecilor (\d)$/.exec(cond))) return n >= 10 && Math.floor(n / 10) === Number(x[1]);
          if ((x = /^au cifra unităților (\d)$/.exec(cond))) return n % 10 === Number(x[1]);
          throw new Error(cond);
        };
        expect(p.answer, p.text).toEqual(p.nums.map((n, i) => (fits(n) ? -1 : i)).filter((i) => i >= 0));
        expect(p.answer.length).toBeGreaterThanOrEqual(2);
        expect(p.nums.length - p.answer.length).toBeGreaterThanOrEqual(2);
      }
      for (const f of own(item, 'fill', v)[0].items) {
        let x: RegExpExecArray | null;
        if ((x = /^\{\} ([<>]) (\d+)$/.exec(f.text)) || (x = /^(\d+) ([<>]) \{\}$/.exec(f.text))) {
          const [lo, hi] = /de la (\d+) la (\d+)/.exec(f.answers[0])!.slice(1).map(Number);
          const left = f.text.startsWith('{}');
          const s = left ? x[1] : x[2];
          const k = Number(left ? x[2] : x[1]);
          for (const n of [lo, hi]) expect(left ? sign(n, k) : sign(k, n), f.text).toBe(s);
          expect(left ? sign(lo - 1, k) === s && lo > 0 : false, f.text).toBe(false);
        } else if ((x = /^(\d)\{\} ([<>]) (\d+)$/.exec(f.text))) {
          const z = Number(x[1]), other = Number(x[3]);
          const digits = f.answers[0].match(/\d/g)!.map(Number);
          for (const u of [digits[0], digits[digits.length - 1]]) expect(sign(z * 10 + u, other), f.text).toBe(x[2]);
        } else {
          const n = Number(f.answers[0]);
          const d = Number(/(\d)\b: \{\}$/.exec(f.text)![1]);
          if (/zecilor/.test(f.text)) expect(Math.floor(n / 10)).toBe(d);
          else expect(n % 10).toBe(d);
          expect(n).toBeGreaterThanOrEqual(10);
          expect(n).toBeLessThanOrEqual(99);
          expect(n, f.text).toBe(/mare/.test(f.text) ? (/zecilor/.test(f.text) ? d * 10 + 9 : 90 + d) : /zecilor/.test(f.text) ? d * 10 : 10 + d);
        }
      }
    }
  });
});

describe('the tables of numbers', () => {
  it('1–30 and the hundred table: hidden cells, neighbours, pieces, the nearest ten', () => {
    for (const v of MANY) {
      const t1 = own('suta:1', 'hundred', v)[0];
      expect(t1.hidden.filter(Boolean)).toHaveLength(10);
      expect(t1.hidden[0]).toBe(false);
      const [nb, wr] = m4Of('suta:1', v);
      if (nb.t !== 'eq' || wr.t !== 'write') throw new Error('tasks');
      for (const e of nb.items) {
        const k = Number(e.text.split(' ')[1]);
        expect(e.answers).toEqual([k - 1, k + 1]);
      }
      for (const it of wr.items) for (const a of it.answers) expect(a >= 1 && a <= 30).toBe(true);
      const t2 = own('suta:2', 'hundred', v)[0];
      expect(t2.hidden.filter(Boolean)).toHaveLength(16);
      for (const c of own('suta:2', 'cross', v)[0].centres) {
        expect(c % 10 > 1 && c > 11 && c < 90, String(c)).toBe(true);
      }
      for (const f of own('suta:2', 'fill', v)[0].items) {
        const n = Number(f.text.split(' ')[0]);
        expect(n % 10 === 5 || n % 10 === 0).toBe(false);
        expect(Number(f.answers[0])).toBe(Math.round(n / 10) * 10);
      }
    }
  });
});

describe('the family of operations', () => {
  it.each(['famop:1', 'famop:2'])('%s: the triangles, the table, the magic square', (item) => {
    const max = item === 'famop:1' ? 20 : 100;
    for (const v of MANY) {
      for (const f of own(item, 'family', v)[0].items) {
        expect(f.a + f.b).toBe(f.c);
        expect(f.c).toBeLessThanOrEqual(max);
        expect(f.a).not.toBe(f.b);
        expect(Math.min(f.a, f.b)).toBeGreaterThanOrEqual(2);
      }
      const t = own(item, 'table2', v)[0];
      for (const a of t.rows) for (const b of t.cols) {
        const r = ev(a, t.op, b);
        expect(r >= 0 && r <= max, `${a} ${t.op} ${b}`).toBe(true);
      }
      expect(t.hidden.flat().filter(Boolean).length).toBe(11);
      const m = own(item, 'magic', v)[0].items[0];
      const L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
      for (const line of L) expect(line.reduce((s, i) => s + m.cells[i], 0)).toBe(m.sum);
      expect(m.sum).toBeLessThanOrEqual(max);
      expect(new Set(m.cells).size).toBe(9);
      expect(m.shown.filter(Boolean)).toHaveLength(5);
    }
  });
});

describe('the unknown', () => {
  it.each(['necun:1', 'necun:2'])('%s: the letter makes the equation true; the pictures', (item) => {
    const max = item === 'necun:1' ? 20 : 100;
    for (const v of MANY) {
      const u = own(item, 'unknown', v)[0].items;
      expect(u).toHaveLength(4);
      const places = new Set(u.map((x) => `${x.op}${x.a === null ? 'a' : 'b'}`));
      expect(places.size).toBe(4);
      for (const x of u) {
        const a = x.a ?? x.x, b = x.b ?? x.x;
        expect(ev(a, x.op, b), JSON.stringify(x)).toBe(x.r);
        for (const n of [a, b, x.r]) expect(n >= 0 && n <= max).toBe(true);
      }
      const s = own(item, 'symbols', v)[0].item;
      const value = new Map(s.pics.map((p) => [p.pic, p.value]));
      for (const e of s.eqs) {
        const [p, op, q] = e.left as string[];
        expect(ev(value.get(p)!, op, value.get(q)!)).toBe(e.r);
        expect(e.r > 0 && e.r <= max).toBe(true);
      }
      expect(new Set(s.pics.map((p) => p.value)).size).toBe(3);
      for (const p of s.pics) expect(hasIcon(p.pic), p.pic).toBe(true);
    }
  });
});

describe('two-step problems', () => {
  it('every kind of problem: the operations hold, the numbers in range, the answer of a) used at b)', () => {
    for (const max of [20, 100]) for (let k = 0; k < PROBLEM_COUNT; k++) for (const seed of MANY) {
      const p = problemOf(rng(seed * 7919 + k), k, max);
      for (const q of p.qs) {
        expect(ev(q.a, q.op, q.b), p.text).toBe(q.r);
        for (const n of [q.a, q.b, q.r]) expect(n >= 1 && n <= max, `${p.text} ${q.q}`).toBe(true);
      }
      expect(p.qs[1].a === p.qs[0].r || p.qs[1].b === p.qs[0].r || p.qs.length === 3, p.text).toBe(true);
      if (p.qs.length === 3) expect(p.qs[2].a === p.qs[1].r || p.qs[2].b === p.qs[1].r).toBe(true);
      expect(p.text).not.toMatch(/\b1 (lei|ouă|copaci|cărți|mere|bomboane|flori|găini|rațe|pagini)\b/);
    }
  });
});

describe('money', () => {
  const COIN = new Set([1, 5, 10, 50]);
  it.each(['banim:1', 'banim:2', 'banim:3'])('%s: the sums, the coins, the change', (item) => {
    for (const v of MANY) {
      for (const t of own(item, 'coins', v)) for (const it of t.items) {
        if (it.mode === 'count') {
          const total = it.money.reduce((a, b) => a + b, 0);
          if (item === 'banim:1') {
            expect(it.money.every((c) => COIN.has(c))).toBe(true);
            expect(total).toBeLessThan(100);
          } else {
            expect(total % 100).toBeGreaterThan(0);
            expect(total).toBeLessThanOrEqual(item === 'banim:2' ? 10000 : 100000);
          }
          expect(it.money.length).toBeLessThanOrEqual(8);
        } else if (it.mode === 'compare') {
          expect(it.left.join()).not.toBe(it.right.join());
        } else {
          expect(it.answer.reduce((s, k) => s + it.money[k], 0)).toBe(it.target);
        }
      }
      for (const t of m4Of(item, v)) if (t.t === 'sent') for (const s of t.items) {
        expect(s.a - s.b).toBe(s.r);
        expect(s.r).toBeGreaterThan(0);
      }
    }
  });
});

describe('durations', () => {
  it('the units, the days and the months, the dates, the timetable, the hours', () => {
    for (const v of MANY) {
      for (const f of own('durata:1', 'fill', v).flatMap((t) => t.items)) {
        for (const a of f.answers) expect(a.length).toBeGreaterThan(0);
        if (/Peste \d+|Acum \d+|Ieri|o zi|o lună/.test(f.text) && !/data/.test(f.text)) expect([...DAYS, ...MONTHS]).toContain(f.answers[0]);
      }
      for (const r of own('durata:2', 'sched', v)[0].rows) {
        expect(r.to - r.from).toBeGreaterThanOrEqual(1);
        expect(r.to).toBeLessThanOrEqual(21);
      }
      for (const f of own('durata:2', 'fill', v).flatMap((t) => t.items)) {
        const nums = f.text.replace('o oră', '1 oră').match(/\d+/g)!.map(Number);
        const a = Number(f.answers[0]);
        if (/se mai spune/.test(f.text)) expect(a).toBe(nums[0] - 12);
        else if (/este ora \{\}/.test(f.text)) expect(a).toBe(nums[0] + 12);
        else if (/Peste/.test(f.text) || /Se termină/.test(f.text)) expect(a).toBe(nums[0] + nums[1]);
        else if (/Am lipsit/.test(f.text)) expect(a).toBe(nums[1] - nums[0]);
        expect(a).toBeLessThanOrEqual(24);
      }
    }
  });
});

describe('orientation and figures', () => {
  it('every shape of the code is closed and drawn inside its grid', () => {
    for (const s of GRID_SHAPES) {
      const c = corners(s.moves);
      expect(c[c.length - 1], s.name).toEqual({ x: 0, y: 0 });
    }
    for (const item of ['sageti:1', 'sageti:2', 'evor:1']) for (const v of MANY) for (const t of own(item, 'gridDraw', v)) for (const it of t.items) {
      for (const p of corners(it.moves)) {
        const x = it.start.x + p.x, y = it.start.y + p.y;
        expect(x >= 0 && x <= it.cols && y >= 0 && y <= it.rows, `${item} ${v} ${it.name}`).toBe(true);
      }
    }
  });

  it('the lines of each letter, as a child counts them', () => {
    const want: Record<string, [number, number, number]> = {
      E: [1, 3, 0], F: [1, 2, 0], H: [2, 1, 0], T: [1, 1, 0], L: [1, 1, 0], A: [0, 1, 2], N: [2, 0, 1], M: [2, 0, 2], K: [1, 0, 2], V: [0, 0, 2], Z: [0, 2, 1], X: [0, 0, 2], Y: [1, 0, 2], W: [0, 0, 4],
    };
    expect(Object.keys(LETTER_LINES).sort()).toEqual(Object.keys(want).sort());
    for (const [ch, [vv, h, o]] of Object.entries(want)) expect(letterCounts(ch), ch).toEqual({ v: vv, h, o });
    for (const v of MANY) {
      const segs = own('liniio:1', 'segs', v)[0].segs;
      for (const k of ['v', 'h', 'o'] as const) expect(segs.filter((s) => s.kind === k).length).toBeGreaterThanOrEqual(3);
    }
  });

  it('interior and exterior: every number in its region, away from the lines; the answers from the drawing', () => {
    for (const v of MANY) {
      const venn = own('intext:1', 'venn', v)[0].venn;
      for (const p of venn.nums) {
        expect(Math.hypot(p.x - venn.circle.cx, p.y - venn.circle.cy) < venn.circle.r).toBe(p.inC);
        expect(p.x > venn.square.x && p.x < venn.square.x + venn.square.s && p.y > venn.square.y && p.y < venn.square.y + venn.square.s).toBe(p.inS);
        expect(Math.abs(Math.hypot(p.x - venn.circle.cx, p.y - venn.circle.cy) - venn.circle.r)).toBeGreaterThan(5);
      }
      for (const reg of [[true, false], [false, true], [true, true], [false, false]]) expect(venn.nums.some((p) => p.inC === reg[0] && p.inS === reg[1])).toBe(true);
      expect(new Set(venn.nums.map((p) => p.v)).size).toBe(venn.nums.length);
    }
  });

  it('the points to join make the figure named', () => {
    for (const v of MANY) for (const it of own('figpct:1', 'dotgrid', v)[0].items) {
      const pts = it.join.map((l) => it.points.find((p) => p.label === l)!);
      expect(it.join).toEqual(['A', 'B', 'C', 'D'].slice(0, pts.length));
      if (it.shape === 'triunghi') {
        expect(pts).toHaveLength(3);
        const [a, b, c] = pts;
        expect((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)).not.toBe(0);
      } else {
        const w = Math.abs(pts[1].x - pts[0].x), h = Math.abs(pts[2].y - pts[1].y);
        expect(pts[0].y).toBe(pts[1].y);
        expect(pts[1].x).toBe(pts[2].x);
        expect(pts[2].y).toBe(pts[3].y);
        expect(pts[3].x).toBe(pts[0].x);
        expect(w === h).toBe(it.shape === 'pătrat');
      }
      for (const p of it.points) expect(p.x >= 0 && p.x < it.cols && p.y >= 0 && p.y < it.rows).toBe(true);
    }
  });

  it('left and right: the questions follow the row of pictures', () => {
    for (const v of MANY) {
      const row = own('stdr:1', 'lineup', v)[0].pics.map((p) => p.name);
      const rows = stiOf('stdr:1', v)[0];
      if (rows.t !== 'rows') throw new Error('rows');
      for (const r of rows.rows) {
        const right = /dreapta/.test(r.text);
        const at = row.indexOf(r.options[r.answer]);
        const other = row.indexOf(r.options[1 - r.answer]);
        expect(Math.abs(at - other)).toBe(2);
        // the answer is the picture next to the one asked about, on the side asked
        expect(right ? at > other : at < other, r.text).toBe(true);
      }
      for (const f of own('stdr:1', 'fill', v)[0].items) {
        const name = /, (\S+) este/.exec(f.text)![1];
        const i = row.indexOf(name);
        expect(Number(f.answers[0])).toBe(/stânga/.test(f.text) ? i + 1 : row.length - i);
      }
    }
  });
});

describe('the pictures', () => {
  it('every picture of the sheets is in the set of icons', () => {
    for (const item of m5Items()) for (const v of MANY.slice(0, 12)) {
      for (const t of m5Sheet(item, v).tasks) {
        if (t.t === 'lineup') for (const p of t.pics) expect(hasIcon(p.pic), p.pic).toBe(true);
        if (t.t === 'sti' && t.task.t === 'grid') for (const c of t.task.cells) if (typeof c.pic.art === 'string') expect(hasIcon(c.pic.art), c.pic.art).toBe(true);
        if (t.t === 'sti' && t.task.t === 'rows') for (const r of t.task.rows) if (r.pic) expect(hasIcon(r.pic), r.pic).toBe(true);
      }
    }
  });
});
