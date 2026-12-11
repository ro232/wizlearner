import { describe, expect, it } from 'vitest';
import type { PageOps } from '@/lib/glyphs/types';
import { MARKER_COLOR, PEN_COLORS, boardPages, drawStrokes, fitPage, strokeWidthPx, swipeDirection, toPagePoint, type Stroke } from '@/lib/clasa/whiteboard-ink';

/** „Deschide fișa pe tablă” (lib/clasa/whiteboard-ink.ts): what is drawn on the board, the pages, the fit, the swipe. */

const A4: PageOps = { width: 210, height: 297, ops: [] };

describe('points and lines', () => {
  it('a point is a fraction of the page, kept inside it', () => {
    const rect = { left: 100, top: 50, width: 400, height: 600 };
    expect(toPagePoint(300, 350, rect)).toEqual({ x: 0.5, y: 0.5 });
    expect(toPagePoint(0, 9999, rect)).toEqual({ x: 0, y: 1 });
  });
  it('lines keep their thickness on the page at any size, never thinner than a few pixels', () => {
    expect(strokeWidthPx('pen', 1000)).toBeCloseTo(4);
    expect(strokeWidthPx('pen', 200)).toBe(2);
    expect(strokeWidthPx('marker', 1000)).toBeGreaterThan(strokeWidthPx('pen', 1000) * 4);
    expect(strokeWidthPx('eraser', 1000)).toBeGreaterThan(strokeWidthPx('marker', 1000));
  });
  it('four pen colours, a yellow highlighter', () => {
    expect(PEN_COLORS.map((c) => c.label)).toEqual(['Albastru', 'Roșu', 'Verde', 'Negru']);
    expect(MARKER_COLOR).toMatch(/^#/);
  });
});

describe('drawing', () => {
  it('clears and draws the strokes in order, the eraser rubbing out, the marker see-through', () => {
    const calls: string[] = [];
    const ctx = new Proxy(
      { globalCompositeOperation: 'source-over', globalAlpha: 1 } as Record<string, unknown>,
      {
        get(target, key: string) {
          if (key in target) return target[key];
          return (...args: unknown[]) => calls.push(`${key}(${args.map((a) => (typeof a === 'number' ? Math.round(a) : a)).join(',')})`);
        },
        set(target, key: string, value) {
          target[key] = value;
          if (key === 'globalCompositeOperation' || key === 'globalAlpha' || key === 'strokeStyle') calls.push(`${key}=${value}`);
          return true;
        },
      },
    ) as unknown as CanvasRenderingContext2D;
    const strokes: Stroke[] = [
      { tool: 'pen', color: '#1d4ed8', points: [{ x: 0, y: 0 }, { x: 0.5, y: 0.5 }] },
      { tool: 'marker', color: MARKER_COLOR, points: [{ x: 0.1, y: 0.1 }, { x: 0.9, y: 0.1 }] },
      { tool: 'eraser', color: '', points: [{ x: 0.2, y: 0.2 }] },
    ];
    drawStrokes(ctx, strokes, 400, 600);
    expect(calls[0]).toBe('clearRect(0,0,400,600)');
    expect(calls).toContain('lineTo(200,300)');
    expect(calls).toContain('strokeStyle=#1d4ed8');
    expect(calls).toContain('globalAlpha=0.38');
    expect(calls).toContain('globalCompositeOperation=destination-out');
    expect(calls.filter((c) => c === 'stroke()')).toHaveLength(3);
  });
});

describe('pages on the board', () => {
  it('answers after the pupils’ pages only while asked for, with keys that do not change', () => {
    const pupil = [A4, A4];
    const answers = [A4];
    expect(boardPages(pupil, answers, false).map((p) => p.key)).toEqual(['p0', 'p1']);
    const all = boardPages(pupil, answers, true);
    expect(all.map((p) => p.key)).toEqual(['p0', 'p1', 'r0']);
    expect(all.map((p) => p.answer)).toEqual([false, false, true]);
  });

  it('the whole page fits the screen, or its width does', () => {
    const page = fitPage(A4, 1920, 1000, 'page');
    expect(page.h).toBeLessThanOrEqual(1000 - 32);
    expect(page.w / page.h).toBeCloseTo(210 / 297, 2);
    const wide = fitPage(A4, 1920, 1000, 'width');
    expect(wide.w).toBe(1920 - 32);
    expect(wide.h).toBeGreaterThan(1000);
    // a phone: the width limits it
    expect(fitPage(A4, 360, 640, 'page').w).toBe(360 - 32);
  });

  it('a long flat swipe turns the page; a short or steep one does not', () => {
    expect(swipeDirection(-120, 10)).toBe(1);
    expect(swipeDirection(120, -20)).toBe(-1);
    expect(swipeDirection(-30, 0)).toBe(0);
    expect(swipeDirection(-100, 90)).toBe(0);
  });
});
