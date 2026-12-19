/**
 * Faithful TypeScript port of the proprietary PDFX engine from pdf-emperator-v3.html.
 * Preserves:
 *  - TrueType glyph signature hashing (ttfGlyphSig) including compound glyphs
 *  - Built-in Persian glyph dictionary (BASE) + user-learned dictionary (hc_glyph)
 *  - Code 128 font-barcode decoding with mod-103 checksum & space reconstruction
 *  - Embedded cmap (format 0/4/6) & GSUB (lookup types 1/4/7) decoder + PUA ToUnicode patching
 *  - Visual-to-logical BiDi reordering preserving numeric order
 *  - Iranian postal receipt extraction, phone-in-name handling, parenthesis/ye normalization
 *  - Unknown glyph collection + high-res crop helper for interactive teaching
 *  - Image barcode scanning across PDF pages via BarcodeDetector
 */

import {
  loadPdfLib,
  type PdfjsV4Document,
  type PdfjsV4FontObj,
  type PdfjsV4Module,
  type PdfjsV4Page,
  type PdfjsV4Viewport,
} from './pdfxRuntime';

export interface PdfxRow {
  name: string;
  phone: string;
  city: string;
  barcode: string;
  page: number;
  box: [number, number, number, number];
  flags: string[];
  date: string;
}

export interface PdfxUnknownGlyph {
  sig: string;
  page: number;
  box: [number, number, number, number];
  row: number;
  n: number;
}

export interface PdfxReadResult {
  doc: PdfjsV4Document;
  rows: PdfxRow[];
  unk: PdfxUnknownGlyph[];
  date: string;
  lost: string[];
}

export interface PdfxTextLine {
  top: number;
  h: number;
  l: number;
  r: number;
  p: Array<{ l: number; w: number; s: string }>;
  fn: string;
  rtl: boolean;
  text: string;
}

export interface PdfxImageBarcode {
  page: number;
  format: string;
  value: string;
}

type FontCharMapper = ((c: string) => string | undefined) & { arabic?: boolean };

const GLYPH_STORAGE_KEY = 'hc_glyph';

const BASE_GLYPHS: Record<string, string> = {
  'ل': 'tpp71f 10pd5hy eton1l 1edf2qh 8uwono c0vxxa jtbhmh',
  'ا': 'tunmo7 1bh0u61 y1iv6u rwnxi1',
  'ی': '107aikn 1j1rxr4 1bluynn 12zjdw3 1bmaqef 1ikp8zt d8zkfn',
  'ر': 'akjnhe 5ye1ti d7ezqg',
  'غ': '9bqed9 ftl9wa 1r7pu8d',
  'ب': 'k1bjdp c9jrjb fjfu7r avr308 evj7i5 1m91bd3 etbmfr',
  'م': 'tiyyh9 1dwgon1 1nbtafo ryuf7n 13jr3lc vtgjbd 19k4cwk 1tcytz3',
  'ه': '17syvia 17p4tr9 1hq7qzy 1odf51j 1rwphut',
  'ت': '1mlu3ub zuyl75 3hw8qt 1g81bqw 1cirxg3 w7yyqt 7ykewo',
  'س': 'duudgs 110qwxh gwegfa s7zzkb 1fo718s pukd11',
  'ن': '1s47x67 1qh60jm 1nyzwqe 92zhv nbgeb3 3i4l7m 1rt9dg6 13d8xn7',
  'ز': '4wicm1 q0pk34 1u7tfi1 1lwbt3',
  'د': '19e1i5y 8xxwxb 1d4b57a 1f5ssp8',
  'ق': 'ifmgbz 181luu1 956trr deh6z4 1x0q8qz 9rkdyx 18iu11z',
  'ط': 'r15vy4 6zade2 eqpdnh qhygrg',
  'ح': '1pdjhf6 1p4v9l1 pv4xqz 1h5fghx',
  'پ': '1cnogbq 1ih1on9 rhm83h 1qq2a6a 1t4imal',
  'ش': '1femhez 4nywj0 15mkqjs c6ky4g 1rjvgq3 1koe7ud bo0tnk',
  'ظ': 'vlgy7d g6ng35',
  'و': '1j3j3g 1xni2l phsjdp',
  'ص': '56d8zz 2h6iwe',
  'ک': 'b0zfp2 1dv54gv 11o1dve 1nj7dun z5gtqd',
  'گ': '15bznh7 pv7iql pzq2j5 1h5dfv 1m64pzl',
  'ف': '1vwkcj6 e6lhu6 g07fp1 1a4p775 1c3vovi 1ws7zap',
  'آ': '14rbd94',
  'خ': '151h9zm qrk9hq gi3b51 9qtr8y rh9vd2',
  'ع': '727lfb gb65gv 1sfyct4 msj5ci ltyui7 10bm2ia',
  'ض': 'hh3zsr usebur',
  'لا': 'mlsmcm 3wnf7z jlbewz h12q6z',
  'ج': '7kjn1 1dse2x6 1d3vt3m w3wf4d 1d1fqp8 duso0z',
  'ث': 'vje177',
  'چ': '1fuffcx 1rc2sse',
  'ذ': '2s1yom nu3kqx',
  'ء': '1fytfmy 14cx9c5 djes8',
  '(': '1nanktj 3nek07',
  ')': 'd3da9n eh9rl6',
  'ژ': 'c24r8k',
  'ئ': '1q9tsc2',
};

const SIG_MAP: Record<string, string> = {};
for (const ch of Object.keys(BASE_GLYPHS)) {
  BASE_GLYPHS[ch].split(' ').forEach((sig) => {
    SIG_MAP[sig] = ch;
  });
}

let LEARNED_MAP: Record<string, string> = {};
try {
  const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(GLYPH_STORAGE_KEY) : null;
  if (saved) {
    const parsed = JSON.parse(saved);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      LEARNED_MAP = parsed as Record<string, string>;
    }
  }
} catch {
  LEARNED_MAP = {};
}

const CP1252_MAP: Record<string, number> = {
  '€': 128, '‚': 130, 'ƒ': 131, '„': 132, '…': 133, '†': 134, '‡': 135, 'ˆ': 136,
  '‰': 137, 'Š': 138, '‹': 139, 'Œ': 140, 'Ž': 142, '‘': 145, '’': 146, '“': 147,
  '”': 148, '•': 149, '–': 150, '—': 151, '˜': 152, '™': 153, 'š': 154, '›': 155,
  'œ': 156, 'ž': 158, 'Ÿ': 159,
};

const STOP_WORDS = new Set([
  'فروشگاه', 'چرم', 'آقای', 'اقای', 'خانم', 'اقایی', 'آقایی',
  'فرستنده', 'گیرنده', 'پیشتاز', 'عادی', 'شرکت',
]);

const TITLE_RE = /^(?:آقای|اقای|آقایی|اقایی|خانم|آقا|اقا)\s+/;
const ARABIC_RE = /[\u0600-\u06FF]/;

let activeGlyphMaps: Record<string, FontCharMapper> = {};

function fnv1aHash(s: string): string {
  let x = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    x ^= s.charCodeAt(i);
    x = Math.imul(x, 16777619) >>> 0;
  }
  return x.toString(36);
}

export function ttfGlyphSig(data: Uint8Array): ((fc: number) => string | null) | null {
  try {
    const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
    const tables: Record<string, { o: number; l: number }> = {};
    const numTables = dv.getUint16(4);
    for (let i = 0; i < numTables; i++) {
      const o = 12 + i * 16;
      const tag = String.fromCharCode(data[o], data[o + 1], data[o + 2], data[o + 3]);
      tables[tag] = { o: dv.getUint32(o + 8), l: dv.getUint32(o + 12) };
    }
    if (!tables.glyf || !tables.loca || !tables.cmap || !tables.head) return null;

    const locaFormat = dv.getInt16(tables.head.o + 50);
    const loca = (i: number) =>
      locaFormat ? dv.getUint32(tables.loca.o + i * 4) : dv.getUint16(tables.loca.o + i * 2) * 2;

    const cm = new Map<number, number>();
    const co = tables.cmap.o;
    const nt = dv.getUint16(co + 2);
    for (let t = 0; t < nt; t++) {
      const so = co + dv.getUint32(co + 4 + t * 8 + 4);
      const fmt = dv.getUint16(so);
      if (fmt === 4) {
        const sc = dv.getUint16(so + 6) / 2;
        const e = so + 14;
        const s = e + sc * 2 + 2;
        const d = s + sc * 2;
        const r = d + sc * 2;
        for (let k = 0; k < sc; k++) {
          const a = dv.getUint16(s + k * 2);
          const b = dv.getUint16(e + k * 2);
          const dl = dv.getInt16(d + k * 2);
          const ro = dv.getUint16(r + k * 2);
          for (let c = a; c <= b && c !== 0xffff; c++) {
            let g: number;
            if (!ro) {
              g = (c + dl) & 0xffff;
            } else {
              const p = r + k * 2 + ro + (c - a) * 2;
              g = dv.getUint16(p);
              if (g) g = (g + dl) & 0xffff;
            }
            if (!cm.has(c)) cm.set(c, g);
          }
        }
      } else if (fmt === 12) {
        const ng = dv.getUint32(so + 12);
        for (let k = 0; k < ng; k++) {
          const b = so + 16 + k * 12;
          const a = dv.getUint32(b);
          const z = dv.getUint32(b + 4);
          const g = dv.getUint32(b + 8);
          for (let c = a; c <= z; c++) {
            if (!cm.has(c)) cm.set(c, g + c - a);
          }
        }
      }
    }

    const memo: Record<number, string> = {};
    const glyphSig = (g: number, depth: number): string => {
      if (g in memo) return memo[g];
      if (depth > 6) return 'x';
      const a = loca(g);
      const b = loca(g + 1);
      if (b <= a) {
        memo[g] = 'E';
        return 'E';
      }
      const o = tables.glyf.o + a;
      const nc = dv.getInt16(o);
      let s: string;
      if (nc >= 0) {
        const ins = dv.getUint16(o + 10 + nc * 2);
        let str = 'S' + nc;
        for (let i = 0; i < 10 + nc * 2; i++) str += ',' + data[o + i];
        const st = o + 12 + nc * 2 + ins;
        for (let i = st; i < o + (b - a); i++) str += ',' + data[i];
        s = fnv1aHash(str);
      } else {
        let p = o + 10;
        let str = 'C';
        for (;;) {
          const fl = dv.getUint16(p);
          const gi = dv.getUint16(p + 2);
          p += 4;
          const al = fl & 1 ? 4 : 2;
          str += '|' + (fl & ~0x100) + ':' + glyphSig(gi, depth + 1) + ':';
          for (let i = 0; i < al; i++) str += data[p + i] + ',';
          p += al;
          const tl = fl & 8 ? 2 : fl & 0x40 ? 4 : fl & 0x80 ? 8 : 0;
          for (let i = 0; i < tl; i++) str += data[p + i] + ',';
          p += tl;
          if (!(fl & 0x20)) break;
        }
        s = fnv1aHash(str);
      }
      memo[g] = s;
      return s;
    };

    return (fc: number) => {
      const g = cm.get(fc);
      return g === undefined ? null : glyphSig(g, 0);
    };
  } catch {
    return null;
  }
}

export function code128Values(s: string): number[] {
  return [...s].map((c) => {
    const o = c.codePointAt(0) ?? 0;
    return o < 127 ? o - 32 : o - 100;
  });
}

export interface Code128Result {
  code: string;
  ok: boolean;
  fixed?: number;
}

export function checkCode128C(v: number[]): Code128Result | null {
  if (v.length < 4 || v[0] !== 105 || v[v.length - 1] !== 106) return null;
  const d = v.slice(1, -2);
  if (d.some((x) => x < 0 || x > 99)) return null;
  let sum = 105;
  d.forEach((x, i) => {
    sum += (i + 1) * x;
  });
  return {
    code: d.map((x) => String(x).padStart(2, '0')).join(''),
    ok: sum % 103 === v[v.length - 2],
  };
}

function decodeBarcodeParts0(parts: string[], known: Set<string>): Code128Result | null {
  if (parts.length === 1) return checkCode128C(code128Values(parts[0]));
  const a = parts[0];
  const b = parts.slice(1).join('');
  let best: Code128Result | null = null;
  for (let k = 0; k <= 10; k++) {
    const r = checkCode128C(code128Values(a + ' '.repeat(k) + b));
    if (r && r.ok) {
      if (known.has(r.code)) return { ...r, fixed: k };
      best = best || { ...r, fixed: k };
    }
  }
  return best || checkCode128C(code128Values(parts.join(' ')));
}

export function decodeCode128Parts(parts: string[], known: Set<string> = new Set()): Code128Result | null {
  const joined = parts.join('');
  if (joined.includes("''")) {
    const r = decodeBarcodeParts0(
      parts.map((p) => p.replace(/''/g, "'")),
      known
    );
    if (r && r.ok) return r;
  }
  return decodeBarcodeParts0(parts, known);
}

function buildFontMap(d: Uint8Array, cid: boolean): FontCharMapper | null {
  try {
    const v = new DataView(d.buffer, d.byteOffset, d.byteLength);
    const u = (o: number) => v.getUint16(o);
    const U = (o: number) => v.getUint32(o);
    const T: Record<string, number> = {};
    for (let i = 0; i < u(4); i++) {
      const o = 12 + i * 16;
      T[String.fromCharCode(...d.subarray(o, o + 4))] = U(o + 8);
    }
    if (T.cmap === undefined) return null;

    const g = new Map<number, string>();
    const codes: Record<number, Map<number, number>> = {};
    for (let t = 0; t < u(T.cmap + 2); t++) {
      const e = T.cmap + 4 + t * 8;
      const pid = u(e);
      const o = T.cmap + U(e + 4);
      const f = u(o);
      const m = codes[pid] || (codes[pid] = new Map<number, number>());
      if (f === 4) {
        const n = u(o + 6) / 2;
        for (let k = 0; k < n; k++) {
          const end = u(o + 14 + k * 2);
          const st = u(o + 16 + n * 2 + k * 2);
          const dl = u(o + 16 + n * 4 + k * 2);
          const rp = o + 16 + n * 6 + k * 2;
          const ro = u(rp);
          for (let c = st; c <= end && c < 0xffff; c++) {
            let x = ro ? u(rp + ro + (c - st) * 2) : c;
            if (!ro || x) x = (x + dl) & 0xffff;
            if (x) m.set(c, x);
          }
        }
      } else if (f === 0) {
        for (let c = 0; c < 256; c++) {
          if (d[o + 6 + c]) m.set(c, d[o + 6 + c]);
        }
      } else if (f === 6) {
        for (let k = 0; k < u(o + 8); k++) {
          m.set(u(o + 6) + k, u(o + 10 + k * 2));
        }
      }
    }

    const uni = codes[3] || codes[0];
    if (!uni) return null;
    [...uni]
      .sort((a, b) => a[0] - b[0])
      .forEach(([c, x]) => {
        if (!g.has(x)) g.set(x, String.fromCharCode(c).normalize('NFKC'));
      });

    if (T.GSUB !== undefined) {
      const cov = (o: number): number[] => {
        const r: number[] = [];
        if (u(o) === 1) {
          for (let i = 0; i < u(o + 2); i++) r.push(u(o + 4 + i * 2));
        } else {
          for (let i = 0; i < u(o + 2); i++) {
            const p = o + 4 + i * 6;
            for (let x = u(p); x <= u(p + 2); x++) r.push(x);
          }
        }
        return r;
      };
      const L = T.GSUB + u(T.GSUB + 8);
      const subs: Array<[number, number]> = [];
      for (let i = 0; i < u(L); i++) {
        const l = L + u(L + 2 + i * 2);
        for (let j = 0; j < u(l + 4); j++) {
          let o = l + u(l + 6 + j * 2);
          let ty = u(l);
          if (ty === 7) {
            ty = u(o + 2);
            o += U(o + 4);
          }
          subs.push([ty, o]);
        }
      }
      for (let pass = 0; pass < 3; pass++) {
        for (const [ty, o] of subs) {
          if (ty === 1) {
            cov(o + u(o + 2)).forEach((x, i) => {
              const y = u(o) === 1 ? (x + u(o + 4)) & 0xffff : u(o + 6 + i * 2);
              if (g.has(x) && !g.has(y)) g.set(y, g.get(x)!);
            });
          } else if (ty === 4) {
            cov(o + u(o + 2)).forEach((first, i) => {
              const set = o + u(o + 6 + i * 2);
              for (let k = 0; k < u(set); k++) {
                const lg = set + u(set + 2 + k * 2);
                const y = u(lg);
                const n = u(lg + 2);
                const p = [first];
                for (let q = 0; q < n - 1; q++) p.push(u(lg + 4 + q * 2));
                if (!g.has(y) && p.every((x) => g.has(x))) {
                  g.set(y, p.map((x) => g.get(x)!).join(''));
                }
              }
            });
          }
        }
      }
    }

    if (cid) {
      const h: FontCharMapper = (c: string) => g.get(c.charCodeAt(0) - 0xe000);
      h.arabic = [...g.values()].some((x) => ARABIC_RE.test(x));
      return h;
    }
    return (c: string) => {
      const n = c.charCodeAt(0) - 0xe000;
      if (n >= 0 && n < 6144) return g.get(n);
      const code = CP1252_MAP[c] ?? c.charCodeAt(0);
      const x = uni.get(c.charCodeAt(0)) ?? (codes[1] && codes[1].get(code)) ?? code;
      return g.get(x);
    };
  } catch {
    return null;
  }
}

function puaCMap(): string {
  const h = (n: number) => n.toString(16).padStart(4, '0');
  const r: string[] = [];
  for (let i = 0; i < 24; i++) {
    r.push(`<${h(i * 256)}> <${h(i * 256 + 255)}> <${h(0xe000 + i * 256)}>`);
  }
  return (
    '/CIDInit /ProcSet findresource begin 12 dict begin begincmap ' +
    '/CMapName /Adobe-Identity-UCS def /CMapType 2 def 1 begincodespacerange ' +
    '<0000> <FFFF> endcodespacerange ' +
    r.length +
    ' beginbfrange ' +
    r.join(' ') +
    ' endbfrange endcmap CMapName currentdict /CMap defineresource pop end end'
  );
}

function getFontMapper(fo: PdfjsV4FontObj | null | undefined): FontCharMapper | null {
  if (!fo || !fo.name) return null;
  return activeGlyphMaps[(fo.composite ? 'C:' : 'S:') + fo.name] ?? null;
}

function visualToLogical(f: FontCharMapper, s: string, alt: (c: string) => string): string {
  const a = [...s].map((c) => (c === ' ' ? ' ' : (f(c) ?? alt(c))));
  if (!a.some((x) => /[\u0621-\u064A\u066E-\u06D3]/.test(x))) return a.join('');
  const o = a.reverse().join('');
  return o.replace(/[0-9۰-۹٠-٩]+/g, (m) => [...m].reverse().join(''));
}

export function latinDigits(s: string): string {
  return String(s)
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

export function cleanName(n: string): string {
  return String(n || '')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .split(/\s+/)
    .filter((t) => t && !STOP_WORDS.has(t))
    .join(' ');
}

function prepFontObj(fo: PdfjsV4FontObj | null | undefined): PdfjsV4FontObj | null | undefined {
  if (fo && fo.data && !fo._sig) {
    try {
      fo._sig = ttfGlyphSig(fo.data);
      const m = fo.toUnicode && fo.toUnicode._map;
      fo._rev = new Map<string, number>();
      fo._pua = false;
      if (Array.isArray(m)) {
        m.forEach((u, i) => {
          if (u && !fo._rev!.has(u)) fo._rev!.set(u, i);
          if (u && /[\uE000-\uF8FF]/.test(u)) fo._pua = true;
        });
      }
    } catch {
      // ignore font parse failure
    }
  }
  return fo;
}

export const PDFX = {
  learn(sig: string, ch: string): void {
    if (ch) LEARNED_MAP[sig] = ch;
    else delete LEARNED_MAP[sig];
    try {
      localStorage.setItem(GLYPH_STORAGE_KEY, JSON.stringify(LEARNED_MAP));
    } catch {
      // ignore storage quota errors
    }
  },

  learnedCount(): number {
    return Object.keys(LEARNED_MAP).length;
  },

  dump(): string {
    return JSON.stringify(LEARNED_MAP);
  },

  load(t: string): number {
    if (typeof t !== 'string' || t.length > 200000) throw new Error('size');
    const o = JSON.parse(t);
    if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('format');
    for (const [k, v] of Object.entries(o)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      if (k.length > 80 || typeof v !== 'string' || [...v].length > 4) continue;
      LEARNED_MAP[k] = v;
    }
    try {
      localStorage.setItem(GLYPH_STORAGE_KEY, JSON.stringify(LEARNED_MAP));
    } catch {
      // ignore
    }
    return Object.keys(LEARNED_MAP).length;
  },

  cleanName,

  async prepare(data: Uint8Array): Promise<Uint8Array> {
    activeGlyphMaps = {};
    let changed = false;
    try {
      const PDFLib = await loadPdfLib();
      const { PDFDocument, PDFName, PDFDict, decodePDFRawStream } = PDFLib;
      const N = (k: string) => PDFName.of(k);
      const pd = await PDFDocument.load(data, { ignoreEncryption: true });

      for (const [, o] of pd.context.enumerateIndirectObjects()) {
        if (!(o instanceof PDFDict)) continue;
        const sub = String(o.get(N('Subtype')));
        const cid = sub === '/Type0';
        if (!cid && sub !== '/TrueType') continue;
        try {
          const tu = o.lookup(N('ToUnicode'));
          let d: typeof o = o;
          if (cid) {
            if (tu) {
              const tuDecoded = new TextDecoder('latin1').decode(decodePDFRawStream(tu).decode());
              if (/<(0[67][0-9a-f]{2}|F[B-E][0-9a-f]{2}|E[0-9a-f]{3}|F[0-8][0-9a-f]{2})>/i.test(tuDecoded)) {
                continue;
              }
            }
            const descArr = o.lookup(N('DescendantFonts')) as { lookup: (idx: number) => unknown };
            const descObj = descArr.lookup(0);
            if (!(descObj instanceof PDFDict)) continue;
            d = descObj;
            const m = d.get(N('CIDToGIDMap'));
            if (m && String(m) !== '/Identity') continue;
          } else if (tu) {
            continue;
          }

          const fontDesc = d.lookup(N('FontDescriptor')) as { lookup: (k: unknown) => unknown };
          const g = decodePDFRawStream(fontDesc.lookup(N('FontFile2'))).decode();
          const f = buildFontMap(g, cid);
          const baseFontObj = o.get(N('BaseFont')) as { decodeText?: () => string };
          const baseFontStr = String(baseFontObj);
          if (!f || (cid && (/CODE128/i.test(baseFontStr) || !f.arabic))) continue;

          const baseName = typeof baseFontObj?.decodeText === 'function'
            ? baseFontObj.decodeText()
            : baseFontStr.replace(/^\//, '');
          activeGlyphMaps[(cid ? 'C:' : 'S:') + baseName] = f;

          if (cid) {
            o.set(N('ToUnicode'), pd.context.register(pd.context.flateStream(puaCMap())));
            changed = true;
          }
        } catch {
          // ignore individual font entry error
        }
      }

      if (changed) {
        return await pd.save();
      }
    } catch {
      activeGlyphMaps = {};
    }
    return data;
  },

  fix(fo: PdfjsV4FontObj | null | undefined, s: string): string {
    const gm = getFontMapper(fo);
    if (gm) return visualToLogical(gm, s, (c) => c);
    if (!/[\uE000-\uF8FF]/.test(s)) {
      return /[\uFB50-\uFDFF\uFE70-\uFEFF]/.test(s) ? s.normalize('NFKC') : s;
    }
    prepFontObj(fo);
    let o = '';
    for (const c of [...s].reverse()) {
      const u = c.codePointAt(0) ?? 0;
      if (c === ' ') {
        o += ' ';
        continue;
      }
      let sg: string | null = null;
      if (fo && fo._sig && fo._rev) {
        const cid = fo._rev.has(c) ? fo._rev.get(c)! : u;
        const fc = fo.toFontChar && fo.toFontChar[cid];
        if (fc !== undefined) sg = fo._sig(fc);
      }
      const m = sg ? (LEARNED_MAP[sg] ?? SIG_MAP[sg]) : undefined;
      if (m !== undefined && m !== null) {
        o += m;
        continue;
      }
      o += u >= 0xe000 && u <= 0xf8ff ? '\uFFFD' : c;
    }
    return o;
  },

  async read(lib: PdfjsV4Module, inputData: Uint8Array): Promise<PdfxReadResult> {
    const data = await PDFX.prepare(inputData.slice());
    const doc = await lib.getDocument({
      data,
      fontExtraProperties: true,
      isEvalSupported: false,
    }).promise;

    interface RawEntry {
      near: string[];
      ps: string[];
      fa: Array<{
        s: string;
        x: number;
        y: number;
        w: number;
        h: number;
        fo: PdfjsV4FontObj | null;
        fn: string;
      }>;
      page: number;
      y: number;
      bx: number;
      dec: (
        item: {
          s: string;
          x: number;
          y: number;
          w: number;
          h: number;
          fo: PdfjsV4FontObj | null;
          fn: string;
        },
        row: number
      ) => string;
    }

    const raw: RawEntry[] = [];
    const unk = new Map<string, PdfxUnknownGlyph>();
    let PUA = false;
    let date = '';
    const digits = new Set<string>();

    for (let pn = 1; pn <= doc.numPages; pn++) {
      const pg = await doc.getPage(pn);
      const tc = await pg.getTextContent({ disableNormalization: true });
      await pg.getOperatorList();

      const F: Record<string, PdfjsV4FontObj | null> = {};
      const getFont = (n: string): PdfjsV4FontObj | null => {
        if (!(n in F)) {
          let fo: PdfjsV4FontObj | null = null;
          try {
            fo = pg.commonObjs.get(n);
          } catch {
            fo = null;
          }
          F[n] = fo;
          prepFontObj(fo);
        }
        return F[n];
      };

      const it = tc.items
        .filter((item) => item.str)
        .map((item) => {
          const fo = getFont(item.fontName);
          return {
            s: item.str,
            x: item.transform[4],
            y: item.transform[5],
            w: item.width,
            h: Math.abs(item.transform[3]) || 8,
            fo,
            fn: (fo && fo.name) || '',
          };
        });

      if (!date) {
        const L: Record<number, Map<string, (typeof it)[number] & { t: string }>> = {};
        it.forEach((item) => {
          const fixed = PDFX.fix(item.fo, item.s);
          if (/\uFFFD/.test(fixed)) return;
          const k = Math.round(item.y);
          if (!L[k]) L[k] = new Map();
          L[k].set(item.x.toFixed(1) + item.s, { ...item, t: latinDigits(fixed) });
        });
        for (const k of Object.keys(L)) {
          const lineStr = [...L[Number(k)].values()]
            .sort((a, b) => a.x - b.x)
            .filter((item, n, arr) => !(n && arr[n - 1].t === item.t && item.x - arr[n - 1].x < 1))
            .map((item) => item.t.replace(/\uFFFD/g, ''))
            .join('');
          const m = lineStr.match(/14\d\d\/\d\d\/\d\d/);
          if (m) {
            date = m[0];
            break;
          }
        }
      }

      if (
        !PUA &&
        it.some(
          (item) =>
            !getFontMapper(item.fo) && /Nazanin/i.test(item.fn) && /[\uE000-\uF8FF]/.test(item.s)
        )
      ) {
        PUA = true;
      }

      it.forEach((item) => {
        const t = latinDigits(PDFX.fix(item.fo, item.s)).trim();
        if (/^\d{24}$/.test(t)) digits.add(t);
      });

      const dec = (item: (typeof it)[number], row: number): string => {
        const gm = getFontMapper(item.fo);
        if (gm) return visualToLogical(gm, item.s, () => '\uFFFD');
        let o = '';
        for (const c of [...item.s].reverse()) {
          const u = c.codePointAt(0) ?? 0;
          if (c === ' ') {
            o += ' ';
            continue;
          }
          if (PUA && !(u >= 0xe000 && u <= 0xf8ff)) {
            o += c;
            continue;
          }
          let sg: string | null = null;
          if (item.fo && item.fo._sig) {
            const cid = item.fo._rev?.has(c) ? item.fo._rev.get(c)! : u;
            const fc = item.fo.toFontChar && item.fo.toFontChar[cid];
            if (fc !== undefined) sg = item.fo._sig(fc);
          }
          const m = sg ? (LEARNED_MAP[sg] ?? SIG_MAP[sg]) : undefined;
          if (m !== undefined && m !== null) {
            o += m;
            continue;
          }
          if ((u >= 0xe000 && u <= 0xf8ff) || /[A-Za-z]/.test(c) || u >= 0x7f) {
            const k = sg || 'c' + u;
            if (!unk.has(k)) {
              unk.set(k, {
                sig: k,
                page: pn,
                box: [item.x, item.y, item.w, item.h],
                row,
                n: 0,
              });
            }
            unk.get(k)!.n += 1;
            o += '\uFFFD';
          } else {
            o += c;
          }
        }
        return o;
      };

      const bi = it.filter((item) => /CODE128/i.test(item.fn) && item.s.trim());
      const ys: number[] = [];
      bi.forEach((item) => {
        if (!ys.some((y) => Math.abs(y - item.y) < 1.5)) ys.push(item.y);
      });

      for (const y of ys) {
        const ps = bi.filter((item) => Math.abs(item.y - y) < 1.5).sort((a, b) => a.x - b.x);
        const bx = ps[0].x;
        const fa = it
          .filter(
            (item) =>
              /Nazanin/i.test(item.fn) &&
              item.s.trim() &&
              item.x > 455 &&
              item.x + item.w < bx - 2 &&
              item.y - y < 14 &&
              item.y - y > -22 &&
              !/\d\d:\d\d/.test(item.s)
          )
          .sort((a, b) => (Math.abs(a.y - b.y) > 3 ? b.y - a.y : b.x - a.x));

        const lines: Array<typeof it> = [];
        it.filter(
          (item) =>
            /Nazanin/i.test(item.fn) &&
            item.x > 220 &&
            item.x < 330 &&
            item.y < y - 62 &&
            item.y > y - 150
        )
          .sort((a, b) => b.y - a.y || b.x - a.x)
          .forEach((item) => {
            const line = lines.find((q) => Math.abs(q[0].y - item.y) < 3);
            if (line) line.push(item);
            else lines.push([item]);
          });

        const near = lines
          .map((line) =>
            line
              .sort((a, b) => b.x - a.x)
              .map(
                (item, k) =>
                  (k && line[k - 1].x - (item.x + item.w) > 1 ? ' ' : '') +
                  PDFX.fix(item.fo, item.s)
              )
              .join('')
              .replace(/\s+/g, ' ')
              .trim()
          )
          .filter((t) => t && t !== '/');

        raw.push({ near, ps: ps.map((p) => p.s.trim()), fa, page: pn, y, bx, dec });
      }
    }

    const rows: PdfxRow[] = [];
    for (const r of raw) {
      const d = decodeCode128Parts(r.ps, digits);
      const rowIdx = rows.length;
      const cityParts: typeof r.fa = [];
      const nameParts: typeof r.fa = [];
      r.fa.forEach((item) => (item.x + item.w > 530 ? nameParts : cityParts).push(item));

      let one: string[] | null = null;
      if (!r.fa.length && raw.length === 1 && r.near.length) {
        one = r.near;
      }

      let ct = cityParts
        .map((item) => r.dec(item, rowIdx))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      let nm = nameParts
        .map((item) => r.dec(item, rowIdx))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(TITLE_RE, '');

      if (one) {
        nm = one[0] || '';
        ct = one[1] || '';
      }

      // Emperor rules: mobile-in-name, reversed parens, detached ye
      let phone = '';
      let nm2 = cleanName(nm).replace(/ ی(?= |$)/g, 'ی');
      const lat = latinDigits(nm2).replace(/\s/g, '');
      const en = latinDigits(nm2);
      const pm = en.match(/09(?:\s?\d){9}/);
      if (pm && pm.index !== undefined) {
        phone = pm[0].replace(/\s/g, '');
        nm2 = (nm2.slice(0, pm.index) + ' ' + nm2.slice(pm.index + pm[0].length))
          .replace(/\s+/g, ' ')
          .trim();
      } else if (/^\d{11}$/.test(lat)) {
        const rev = [...lat].reverse().join('');
        if (rev.startsWith('09')) {
          phone = rev;
          nm2 = '';
        }
      }

      const ct2 = ct
        .replace(/[()]/g, (c) => (c === '(' ? ')' : '('))
        .replace(/\s+\)/g, ')')
        .replace(/آباد?\s*د\)/, 'آباد)');

      const o: PdfxRow = {
        name: nm2,
        phone,
        city: ct2,
        barcode: d ? d.code : '',
        page: r.page,
        box: [455, r.y - 4, r.bx + 90 - 455, 22],
        flags: [],
        date,
      };

      if (!d) {
        o.flags.push('بارکد خوانده نشد');
      } else {
        if (!d.ok) o.flags.push('چک‌سام نادرست');
        if (d.code.length !== 24) o.flags.push('بارکد ' + d.code.length + ' رقمی');
        if (digits.size && !digits.has(d.code)) o.flags.push('در فهرست چاپی نیست');
      }
      if (/\uFFFD/.test(nm + ct)) o.flags.push('حرف ناشناخته');
      if (!nm2) o.flags.push(phone ? 'نام ندارد (موبایل ' + phone + ')' : 'نام ندارد');

      rows.push(o);
    }

    const seen = new Set<string>();
    const out: PdfxRow[] = [];
    rows.forEach((r) => {
      if (r.barcode && seen.has(r.barcode)) return;
      if (r.barcode) seen.add(r.barcode);
      r.date = date;
      out.push(r);
    });
    const lost = [...digits].filter((x) => !seen.has(x));

    return { doc, rows: out, unk: [...unk.values()], date, lost };
  },
};

export function lineifyPdfPage(
  lib: PdfjsV4Module,
  tc: { items: Array<{ str: string; transform: number[]; width: number; fontName: string }> },
  viewport: PdfjsV4Viewport,
  page: PdfjsV4Page
): PdfxTextLine[] {
  const lines: PdfxTextLine[] = [];
  for (const t of tc.items) {
    if (!t.str || !t.str.trim()) continue;
    let fo: PdfjsV4FontObj | null = null;
    try {
      fo = page.commonObjs.get(t.fontName);
    } catch {
      fo = null;
    }
    const str = PDFX.fix(fo, t.str);
    if (!str.trim()) continue;
    const x = lib.Util.transform(viewport.transform, t.transform);
    const h = Math.hypot(x[2], x[3]) || 8;
    const l = x[4];
    const w = t.width * viewport.scale;
    const top = x[5] - h;
    const existing = lines.find(
      (a) => Math.abs(a.top - top) < h * 0.45 && l < a.r + h * 1.2 && l + w > a.l - h * 1.2
    );
    const pt = { l, w, s: str };
    if (existing) {
      existing.p.push(pt);
      existing.l = Math.min(existing.l, l);
      existing.r = Math.max(existing.r, l + w);
      existing.h = Math.max(existing.h, h);
    } else {
      lines.push({
        top,
        h,
        l,
        r: l + w,
        p: [pt],
        fn: (fo && fo.name) || '',
        rtl: false,
        text: '',
      });
    }
  }

  for (const a of lines) {
    a.rtl = ARABIC_RE.test(a.p.map((q) => q.s).join(''));
    a.p.sort((m, n) => (a.rtl ? n.l - m.l : m.l - n.l));
    let s = '';
    a.p.forEach((q, k) => {
      if (k) {
        const pr = a.p[k - 1];
        const gap = a.rtl ? pr.l - (q.l + q.w) : q.l - (pr.l + pr.w);
        if (gap > a.h * 0.15 && !/\s$/.test(s)) s += ' ';
      }
      s += q.s;
    });
    a.text = s.replace(/\uFFFD/g, '؟').replace(/\s+/g, ' ').trim();
  }
  return lines.sort((a, b) => a.top - b.top);
}

export async function renderPdfCropDataUrl(
  doc: PdfjsV4Document,
  pageNumber: number,
  bx: [number, number, number, number],
  highlight?: [number, number, number, number]
): Promise<string> {
  const pg = await doc.getPage(pageNumber);
  const vp = pg.getViewport({ scale: 3 });
  const p1 = vp.convertToViewportPoint(bx[0], bx[1] - 8);
  const p2 = vp.convertToViewportPoint(bx[0] + bx[2], bx[1] + bx[3]);
  const x = Math.max(0, Math.min(p1[0], p2[0]));
  const y = Math.max(0, Math.min(p1[1], p2[1]));
  const w = Math.max(40, Math.abs(p2[0] - p1[0]));
  const h = Math.max(24, Math.abs(p2[1] - p1[1]));

  const full = document.createElement('canvas');
  full.width = vp.width;
  full.height = vp.height;
  const fullCtx = full.getContext('2d');
  if (!fullCtx) return '';
  await pg.render({ canvasContext: fullCtx, viewport: vp }).promise;

  const crop = document.createElement('canvas');
  crop.width = w;
  crop.height = h;
  const g = crop.getContext('2d');
  if (!g) return '';
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, w, h);
  g.drawImage(full, x, y, w, h, 0, 0, w, h);

  if (highlight) {
    const q = vp.convertToViewportRectangle([
      highlight[0],
      highlight[1] - 2,
      highlight[0] + highlight[2],
      highlight[1] + highlight[3],
    ]);
    g.strokeStyle = '#e11d48';
    g.lineWidth = 3;
    g.strokeRect(
      Math.min(q[0], q[2]) - x,
      Math.min(q[1], q[3]) - y,
      Math.abs(q[2] - q[0]),
      Math.abs(q[3] - q[1])
    );
  }
  return crop.toDataURL('image/png');
}

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue: string; format: string }>>;
}

interface BarcodeDetectorCtorLike {
  new (opts?: { formats?: string[] }): BarcodeDetectorLike;
  getSupportedFormats?: () => Promise<string[]>;
}

export function getBarcodeDetectorCtor(): BarcodeDetectorCtorLike | null {
  if (typeof window === 'undefined') return null;
  return (
    (window as unknown as { BarcodeDetector?: BarcodeDetectorCtorLike }).BarcodeDetector ?? null
  );
}

export async function scanPdfImageBarcodes(doc: PdfjsV4Document): Promise<{
  supported: boolean;
  results: PdfxImageBarcode[];
}> {
  const Ctor = getBarcodeDetectorCtor();
  if (!Ctor) return { supported: false, results: [] };

  let formats = [
    'code_128', 'qr_code', 'ean_13', 'ean_8', 'code_39',
    'itf', 'codabar', 'upc_a', 'data_matrix', 'pdf417',
  ];
  try {
    if (Ctor.getSupportedFormats) {
      const supported = await Ctor.getSupportedFormats();
      const filtered = formats.filter((f) => supported.includes(f));
      if (filtered.length) formats = filtered;
    }
  } catch {
    // keep default formats
  }

  const detector = new Ctor({ formats });
  const results: PdfxImageBarcode[] = [];
  const seen = new Set<string>();

  for (let i = 1; i <= doc.numPages; i++) {
    const p = await doc.getPage(i);
    const v = p.getViewport({ scale: 2.5 });
    const c = document.createElement('canvas');
    c.width = v.width;
    c.height = v.height;
    const ctx = c.getContext('2d');
    if (!ctx) continue;
    await p.render({ canvasContext: ctx, viewport: v }).promise;
    try {
      const found = await detector.detect(c);
      for (const b of found) {
        const key = b.format + b.rawValue;
        if (!seen.has(key)) {
          seen.add(key);
          results.push({ page: i, format: b.format, value: b.rawValue });
        }
      }
    } catch {
      // continue scanning other pages
    }
  }

  return { supported: true, results };
}
