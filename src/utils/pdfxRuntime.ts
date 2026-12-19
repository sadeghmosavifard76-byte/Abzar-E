/**
 * Lazy offline loader for the PDFX runtime libraries extracted from
 * pdf-emperator-v3.html into /public/vendor/.
 *
 * Why separate from Emperor Tools' pdfjs-dist 6.x:
 * pdfjs-dist 6.x removed `toUnicode` from FontFaceObject exported extra properties,
 * which PDFX requires to reverse-map PUA/custom glyph signatures in Iranian postal receipts.
 * Keeping pdfjs-v4 + pdf-lib in /public/vendor preserves 100% PDFX fidelity with zero
 * new npm packages and full offline PWA / GitHub Pages / Capacitor APK compatibility.
 */

export interface PdfLibGlobal {
  PDFDocument: {
    load: (data: Uint8Array, options?: { ignoreEncryption?: boolean }) => Promise<PdfLibDocument>;
  };
  PDFName: {
    of: (name: string) => unknown;
  };
  PDFDict: new (...args: unknown[]) => PdfLibDict;
  decodePDFRawStream: (stream: unknown) => { decode: () => Uint8Array };
  rgb: (r: number, g: number, b: number) => unknown;
  degrees: (angle: number) => unknown;
}

export interface PdfLibDict {
  get: (key: unknown) => unknown;
  lookup: (key: unknown) => unknown;
  set: (key: unknown, value: unknown) => void;
}

export interface PdfLibPage {
  drawRectangle: (opts: Record<string, unknown>) => void;
  drawImage: (img: unknown, opts: Record<string, unknown>) => void;
  getRotation: () => { angle: number };
  setRotation: (deg: unknown) => void;
}

export interface PdfLibDocument {
  context: {
    enumerateIndirectObjects: () => Iterable<[unknown, unknown]>;
    register: (obj: unknown) => unknown;
    flateStream: (data: string) => unknown;
  };
  save: () => Promise<Uint8Array>;
  getPages: () => PdfLibPage[];
  removePage: (index: number) => void;
  embedPng: (dataUrl: string) => Promise<unknown>;
  embedJpg: (dataUrl: string) => Promise<unknown>;
  getTitle: () => string | undefined;
  getAuthor: () => string | undefined;
}

export interface PdfjsV4FontObj {
  name?: string;
  composite?: boolean;
  data?: Uint8Array;
  toUnicode?: { _map?: Array<string | undefined> };
  toFontChar?: Record<number | string, number>;
  _sig?: ((fc: number) => string | null) | null;
  _rev?: Map<string, number>;
  _pua?: boolean;
}

export interface PdfjsV4TextItem {
  str: string;
  transform: number[];
  width: number;
  fontName: string;
}

export interface PdfjsV4Viewport {
  width: number;
  height: number;
  scale: number;
  transform: number[];
  convertToViewportPoint: (x: number, y: number) => [number, number];
  convertToViewportRectangle: (rect: [number, number, number, number]) => [number, number, number, number];
  convertToPdfPoint: (x: number, y: number) => [number, number];
}

export interface PdfjsV4Page {
  getTextContent: (opts?: { disableNormalization?: boolean }) => Promise<{ items: PdfjsV4TextItem[] }>;
  getOperatorList: () => Promise<unknown>;
  getViewport: (opts: { scale: number }) => PdfjsV4Viewport;
  render: (opts: { canvasContext: CanvasRenderingContext2D; viewport: PdfjsV4Viewport }) => {
    promise: Promise<void>;
    cancel?: () => void;
  };
  commonObjs: {
    get: (name: string) => PdfjsV4FontObj | null;
  };
}

export interface PdfjsV4Document {
  numPages: number;
  getPage: (pageNumber: number) => Promise<PdfjsV4Page>;
  destroy: () => Promise<void> | void;
}

export interface PdfjsV4Module {
  GlobalWorkerOptions: { workerSrc: string };
  Util: {
    transform: (m1: number[], m2: number[]) => number[];
  };
  getDocument: (params: {
    data: Uint8Array;
    fontExtraProperties?: boolean;
    isEvalSupported?: boolean;
    stopAtErrors?: boolean;
  }) => { promise: Promise<PdfjsV4Document> };
}

function resolveVendorUrl(filename: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return new URL(`${normalizedBase}vendor/${filename}`, window.location.href).href;
}

let pdfLibPromise: Promise<PdfLibGlobal> | null = null;
let pdfjsPromise: Promise<PdfjsV4Module> | null = null;

export function loadPdfLib(): Promise<PdfLibGlobal> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('PDFLib تنها در مرورگر قابل بارگذاری است.'));
  }
  const existing = (window as unknown as { PDFLib?: PdfLibGlobal }).PDFLib;
  if (existing) return Promise.resolve(existing);
  if (pdfLibPromise) return pdfLibPromise;

  pdfLibPromise = new Promise<PdfLibGlobal>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = resolveVendorUrl('pdf-lib.min.js');
    script.async = true;
    script.onload = () => {
      const lib = (window as unknown as { PDFLib?: PdfLibGlobal }).PDFLib;
      if (lib) {
        resolve(lib);
      } else {
        pdfLibPromise = null;
        reject(new Error('موتور PDFLib پس از بارگذاری یافت نشد.'));
      }
    };
    script.onerror = () => {
      pdfLibPromise = null;
      reject(new Error('بارگذاری pdf-lib.min.js ناموفق بود.'));
    };
    document.head.appendChild(script);
  });

  return pdfLibPromise;
}

export function loadPdfjsV4(): Promise<PdfjsV4Module> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('PDF.js تنها در مرورگر قابل بارگذاری است.'));
  }
  if (pdfjsPromise) return pdfjsPromise;

  pdfjsPromise = (async () => {
    const moduleUrl = resolveVendorUrl('pdfjs-v4.min.mjs');
    const workerUrl = resolveVendorUrl('pdfjs-v4.worker.min.mjs');
    const mod = (await import(/* @vite-ignore */ moduleUrl)) as PdfjsV4Module;
    mod.GlobalWorkerOptions.workerSrc = workerUrl;
    return mod;
  })().catch((err) => {
    pdfjsPromise = null;
    throw err;
  });

  return pdfjsPromise;
}
