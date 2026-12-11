/**
 * Advance widths read straight from a TrueType file (cmap + hmtx), to know how wide a line of text
 * is in the embedded font without a canvas: the Word export (backends/docx.ts) sizes its text
 * frames with it, in the browser and in tests alike. No kerning, as jsPDF draws none either.
 */

export interface FontMetrics {
  /** Width of the text in em (multiply by the font size). */
  widthEm(text: string): number;
}

function u16(v: DataView, o: number) {
  return v.getUint16(o);
}

/** Parse the tables a width needs. Throws on a file that is not a TrueType/OpenType font. */
export function parseFontMetrics(bytes: Uint8Array): FontMetrics {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const numTables = u16(v, 4);
  const tables: Record<string, number> = {};
  for (let i = 0; i < numTables; i++) {
    const rec = 12 + i * 16;
    const tag = String.fromCharCode(bytes[rec], bytes[rec + 1], bytes[rec + 2], bytes[rec + 3]);
    tables[tag] = v.getUint32(rec + 8);
  }
  for (const t of ['head', 'hhea', 'hmtx', 'cmap']) if (tables[t] === undefined) throw new Error(`Font without ${t}`);
  const upm = u16(v, tables.head + 18);
  const numHMetrics = u16(v, tables.hhea + 34);
  const advance = (gid: number) => u16(v, tables.hmtx + 4 * Math.min(gid, numHMetrics - 1));

  // the Unicode subtable: format 12 (full range) when present, else format 4 (BMP)
  const cmap = tables.cmap;
  let f4 = -1;
  let f12 = -1;
  for (let i = 0; i < u16(v, cmap + 2); i++) {
    const rec = cmap + 4 + i * 8;
    const platform = u16(v, rec);
    const encoding = u16(v, rec + 2);
    const sub = cmap + v.getUint32(rec + 4);
    if (platform !== 0 && !(platform === 3 && (encoding === 1 || encoding === 10))) continue;
    const format = u16(v, sub);
    if (format === 12 && f12 < 0) f12 = sub;
    if (format === 4 && f4 < 0) f4 = sub;
  }
  const glyphOf = (code: number): number => {
    if (f12 >= 0) {
      const groups = v.getUint32(f12 + 12);
      for (let g = 0; g < groups; g++) {
        const o = f12 + 16 + g * 12;
        const start = v.getUint32(o);
        const end = v.getUint32(o + 4);
        if (code >= start && code <= end) return v.getUint32(o + 8) + code - start;
      }
      return 0;
    }
    if (f4 < 0 || code > 0xffff) return 0;
    const segX2 = u16(v, f4 + 6);
    const ends = f4 + 14;
    const starts = ends + segX2 + 2;
    const deltas = starts + segX2;
    const offsets = deltas + segX2;
    for (let s = 0; s < segX2; s += 2) {
      if (code > u16(v, ends + s)) continue;
      const start = u16(v, starts + s);
      if (code < start) return 0;
      const delta = v.getInt16(deltas + s);
      const ro = u16(v, offsets + s);
      if (!ro) return (code + delta) & 0xffff;
      const gid = u16(v, offsets + s + ro + 2 * (code - start));
      return gid ? (gid + delta) & 0xffff : 0;
    }
    return 0;
  };

  const cache = new Map<number, number>();
  return {
    widthEm(text: string) {
      let w = 0;
      for (const ch of text) {
        const code = ch.codePointAt(0)!;
        let a = cache.get(code);
        if (a === undefined) {
          a = advance(glyphOf(code)) / upm;
          cache.set(code, a);
        }
        w += a;
      }
      return w;
    },
  };
}
