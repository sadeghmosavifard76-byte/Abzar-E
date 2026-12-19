import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  Check,
  CheckCircle2,
  Copy,
  FileSearch,
  ImageUp,
  Keyboard,
  Loader2,
  Plus,
  ScanBarcode,
  Search,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { copyText } from '../../utils/persian';
import {
  getBarcodeDetectorCtor,
  lineifyPdfPage,
  PDFX,
  scanPdfImageBarcodes,
  type PdfxImageBarcode,
} from '../../utils/pdfxEngine';
import { loadPdfLib, loadPdfjsV4, type PdfjsV4Document, type PdfjsV4Module } from '../../utils/pdfxRuntime';
import { digitsOnly, toFaNum } from '../../utils/parcelStorage';

export interface LoadedPdfSession {
  name: string;
  bytes: Uint8Array;
  numPages: number;
}

interface PdfxInspectorTabProps {
  loadedPdf: LoadedPdfSession | null;
  onAddBarcodeToDraft: (code: string, source: string) => void;
  onSearchBarcodeInList: (code: string) => void;
  onLoadPdfForInspect: (file: File) => void;
  onToast: (msg: string) => void;
}

interface InspectedPage {
  page: number;
  text: string;
}

export const PdfxInspectorTab: React.FC<PdfxInspectorTabProps> = ({
  loadedPdf,
  onAddBarcodeToDraft,
  onSearchBarcodeInList,
  onLoadPdfForInspect,
  onToast,
}) => {
  const [subMode, setSubMode] = useState<'scanner' | 'viewer' | 'inspect'>('scanner');

  // Camera / Image / Manual Scanner
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const imgInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);

  const [scanning, setScanning] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [detectedCode, setDetectedCode] = useState('');
  const [detectedFormat, setDetectedFormat] = useState('');
  const [scanError, setScanError] = useState('');
  const [sessionCodes, setSessionCodes] = useState<Array<{ code: string; format: string; source: string }>>([]);

  // PDF Viewer / Inspector
  const [pdfDoc, setPdfDoc] = useState<PdfjsV4Document | null>(null);
  const [pdfLibMod, setPdfLibMod] = useState<PdfjsV4Module | null>(null);
  const [zoom, setZoom] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [jumpInput, setJumpInput] = useState('1');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Array<{ page: number; context: string }>>([]);
  const [searching, setSearching] = useState(false);
  const [viewerLoading, setViewerLoading] = useState(false);
  const [renderingPage, setRenderingPage] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Inspect & image barcode scan
  const [fonts, setFonts] = useState<string[]>([]);
  const [pdfMeta, setPdfMeta] = useState<{ title?: string; author?: string }>({});
  const [inspectedPages, setInspectedPages] = useState<InspectedPage[]>([]);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [imgBarcodes, setImgBarcodes] = useState<PdfxImageBarcode[]>([]);
  const [imgScanStatus, setImgScanStatus] = useState('');
  const [imgScanning, setImgScanning] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const stopCamera = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (mountedRef.current) setScanning(false);
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopCamera();
    };
  }, []);

  // Load pdfDoc lazily whenever loadedPdf changes and viewer/inspect is opened
  useEffect(() => {
    let cancelled = false;
    let localDoc: PdfjsV4Document | null = null;
    if (!loadedPdf || (subMode !== 'viewer' && subMode !== 'inspect')) return;

    const load = async () => {
      setViewerLoading(true);
      try {
        const lib = await loadPdfjsV4();
        const prepared = await PDFX.prepare(loadedPdf.bytes.slice());
        const doc = await lib.getDocument({
          data: prepared,
          fontExtraProperties: true,
          isEvalSupported: false,
        }).promise;
        if (cancelled) {
          try {
            await doc.destroy();
          } catch {
            // ignore
          }
          return;
        }
        localDoc = doc;
        setPdfLibMod(lib);
        setPdfDoc(doc);
        setCurrentPage(1);
        setJumpInput('1');
        setSearchResults([]);
        setInspectedPages([]);
        setImgBarcodes([]);
        setImgScanStatus('');
      } catch {
        if (!cancelled) onToast('باز کردن نمایشگر PDF ناموفق بود.');
      } finally {
        if (!cancelled) setViewerLoading(false);
      }
    };
    load();

    return () => {
      cancelled = true;
      if (localDoc) {
        try {
          Promise.resolve(localDoc.destroy()).catch(() => {});
        } catch {
          // ignore
        }
      }
    };
  }, [loadedPdf, subMode]);

  // Render active PDF page to canvas
  useEffect(() => {
    if (subMode !== 'viewer' || !pdfDoc || !canvasRef.current) return;
    let cancelled = false;
    const render = async () => {
      setRenderingPage(true);
      try {
        const page = await pdfDoc.getPage(currentPage);
        if (cancelled || !canvasRef.current) return;
        const containerW = Math.min(window.innerWidth - 40, 820) * zoom;
        const baseVp = page.getViewport({ scale: 1 });
        const scale = containerW / baseVp.width;
        const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
        const vp = page.getViewport({ scale: scale * dpr });
        const canvas = canvasRef.current;
        canvas.width = vp.width;
        canvas.height = vp.height;
        canvas.style.width = `${Math.floor(baseVp.width * scale)}px`;
        canvas.style.height = `${Math.floor(baseVp.height * scale)}px`;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
      } catch {
        // ignore cancelled render
      } finally {
        if (!cancelled) setRenderingPage(false);
      }
    };
    render();
    return () => {
      cancelled = true;
    };
  }, [subMode, pdfDoc, currentPage, zoom]);

  // Run font + text inspection when inspect mode is active
  useEffect(() => {
    if (subMode !== 'inspect' || !pdfDoc || !pdfLibMod || !loadedPdf) return;
    let cancelled = false;

    const runInspect = async () => {
      setInspectLoading(true);
      const foundFonts = new Set<string>();
      const meta: { title?: string; author?: string } = {};
      try {
        const PDFLib = await loadPdfLib();
        const pd = await PDFLib.PDFDocument.load(loadedPdf.bytes.slice(), { ignoreEncryption: true });
        for (const [, o] of pd.context.enumerateIndirectObjects()) {
          if (o instanceof PDFLib.PDFDict && String(o.get(PDFLib.PDFName.of('Type'))) === '/Font') {
            const f = o.get(PDFLib.PDFName.of('BaseFont'));
            if (f) {
              foundFonts.add(
                String(f)
                  .slice(1)
                  .replace(/^[A-Z]{6}\+/, '')
                  .replace(/#20/g, ' ')
              );
            }
          }
        }
        meta.title = pd.getTitle();
        meta.author = pd.getAuthor();
      } catch {
        // ignore font metadata error
      }

      const pages: InspectedPage[] = [];
      for (let i = 1; i <= pdfDoc.numPages; i++) {
        if (cancelled) return;
        try {
          const p = await pdfDoc.getPage(i);
          const tc = await p.getTextContent({ disableNormalization: true });
          await p.getOperatorList();
          const vp = p.getViewport({ scale: 1 });
          const text = lineifyPdfPage(pdfLibMod, tc, vp, p)
            .map((l) => l.text)
            .join('\n');
          pages.push({ page: i, text });
        } catch {
          pages.push({ page: i, text: '' });
        }
      }
      if (!cancelled) {
        setFonts([...foundFonts]);
        setPdfMeta(meta);
        setInspectedPages(pages);
        setInspectLoading(false);
      }
    };
    runInspect();
    return () => {
      cancelled = true;
    };
  }, [subMode, pdfDoc, pdfLibMod, loadedPdf]);

  const classify = (raw: string): string => {
    const en = digitsOnly(raw);
    if (/^https?:\/\//i.test(raw.trim())) return 'لینک / QR وب';
    if (en.length === 24) return 'بارکد پستی ۲۴ رقمی';
    if (/^\d{13}$/.test(en)) return 'بارکد EAN-13';
    if (/^\d{12}$/.test(en)) return 'بارکد UPC-A';
    if (/^\d{8}$/.test(en)) return 'بارکد EAN-8';
    return 'کد محصول / QR';
  };

  const recordDetected = (raw: string, format: string, source: string) => {
    const clean = raw.trim();
    if (!clean) return;
    setDetectedCode(clean);
    setDetectedFormat(format || classify(clean));
    setScanError('');
    setSessionCodes((prev) =>
      prev[0]?.code === clean ? prev : [{ code: clean, format: format || classify(clean), source }, ...prev.slice(0, 14)]
    );
    onToast('کد خوانده شد.');
  };

  const startCamera = async () => {
    setScanError('');
    const hasMedia =
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
    if (!hasMedia) {
      setScanError('مرورگر فعلی دسترسی به دوربین ندارد. از انتخاب تصویر یا ورود دستی استفاده کنید.');
      return;
    }
    const Ctor = getBarcodeDetectorCtor();
    if (!Ctor) {
      setScanError('تشخیص خودکار بارکد از دوربین (BarcodeDetector) در این مرورگر فعال نیست. از ورود دستی استفاده کنید.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      if (!mountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      setScanning(true);

      timerRef.current = window.setTimeout(async () => {
        timerRef.current = null;
        const video = videoRef.current;
        if (!mountedRef.current || !streamRef.current || !video) return;
        video.srcObject = stream;
        await video.play().catch(() => {});
        const detector = new Ctor();
        let lastCheck = 0;

        const tick = async (ts: number) => {
          if (!mountedRef.current || !streamRef.current) return;
          if (ts - lastCheck > 260 && video.readyState >= 2) {
            lastCheck = ts;
            try {
              const found = await detector.detect(video);
              if (!mountedRef.current || !streamRef.current) return;
              if (found && found.length > 0 && found[0].rawValue) {
                recordDetected(found[0].rawValue, found[0].format, 'دوربین');
                stopCamera();
                return;
              }
            } catch {
              // continue
            }
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      }, 60);
    } catch {
      stopCamera();
      setScanError('اجازه دسترسی به دوربین داده نشد یا دوربین در این دستگاه در دسترس نیست.');
    }
  };

  const handleImageScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setScanError('');
    const Ctor = getBarcodeDetectorCtor();
    if (!Ctor) {
      setScanError('تشخیص خودکار بارکد از تصویر در این مرورگر پشتیبانی نمی‌شود. کد را دستی وارد کنید.');
      return;
    }
    try {
      const bmp = await createImageBitmap(file);
      const detector = new Ctor();
      const found = await detector.detect(bmp);
      bmp.close?.();
      if (found && found.length > 0 && found[0].rawValue) {
        recordDetected(found[0].rawValue, found[0].format, 'تصویر');
      } else {
        setScanError('بارکد خوانایی در این تصویر پیدا نشد.');
      }
    } catch {
      setScanError('خواندن تصویر انتخاب‌شده ناموفق بود.');
    }
  };

  const handleManual = () => {
    const clean = manualCode.trim();
    if (clean.length < 3) {
      setScanError('کد بارکد یا شماره رهگیری معتبر (حداقل ۳ کاراکتر) وارد کنید.');
      return;
    }
    recordDetected(clean, classify(clean), 'دستی');
  };

  const handlePdfTextSearch = async () => {
    if (!pdfDoc) return;
    const q = searchQuery.trim();
    if (!q) {
      onToast('عبارت جست‌وجو را وارد کنید.');
      return;
    }
    setSearching(true);
    const hits: Array<{ page: number; context: string }> = [];
    try {
      for (let i = 1; i <= pdfDoc.numPages; i++) {
        const pg = await pdfDoc.getPage(i);
        const tc = await pg.getTextContent({ disableNormalization: true });
        await pg.getOperatorList();
        const txt = tc.items
          .map((item) => {
            let fo = null;
            try {
              fo = pg.commonObjs.get(item.fontName);
            } catch {
              fo = null;
            }
            return PDFX.fix(fo, item.str || '');
          })
          .join(' ');
        const at = txt.toLocaleLowerCase().indexOf(q.toLocaleLowerCase());
        if (at >= 0) {
          hits.push({
            page: i,
            context: txt.slice(Math.max(0, at - 30), Math.min(txt.length, at + q.length + 50)),
          });
        }
      }
      setSearchResults(hits);
      onToast(`${toFaNum(hits.length)} نتیجه پیدا شد.`);
    } catch {
      onToast('جست‌وجو در متن PDF انجام نشد.');
    } finally {
      setSearching(false);
    }
  };

  const handleScanPdfImages = async () => {
    if (!pdfDoc) {
      onToast('ابتدا یک فایل PDF باز کنید.');
      return;
    }
    setImgScanning(true);
    setImgScanStatus('در حال اسکن بارکدهای تصویری صفحات…');
    try {
      const res = await scanPdfImageBarcodes(pdfDoc);
      if (!res.supported) {
        setImgScanStatus('این مرورگر بارکدخوان تصویری (BarcodeDetector) ندارد. بارکدهای فونتی بدون آن خوانده می‌شوند.');
        setImgBarcodes([]);
      } else if (!res.results.length) {
        setImgScanStatus('بارکد تصویری در صفحات PDF پیدا نشد.');
        setImgBarcodes([]);
      } else {
        setImgBarcodes(res.results);
        setImgScanStatus(`${toFaNum(res.results.length)} بارکد تصویری پیدا شد.`);
      }
    } catch {
      setImgScanStatus('اسکن بارکدهای تصویری انجام نشد.');
    } finally {
      setImgScanning(false);
    }
  };

  const doCopy = async (key: string, value: string) => {
    const ok = await copyText(value);
    if (ok) {
      setCopiedKey(key);
      onToast('کپی شد.');
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
    }
  };

  return (
    <div className="space-y-3">
      {/* Sub-mode switcher */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl atelier-card">
        {[
          { id: 'scanner' as const, label: 'اسکن دوربین/تصویر' },
          { id: 'viewer' as const, label: 'نمایش صفحات PDF' },
          { id: 'inspect' as const, label: 'فونت و بارکد تصویری' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              if (t.id !== 'scanner') stopCamera();
              setSubMode(t.id);
            }}
            className={`min-h-[40px] px-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              subMode === t.id ? 'gold-cta' : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* MODE 1: Live Camera, Image & Manual Scanner */}
      {subMode === 'scanner' && (
        <div className="atelier-card rounded-3xl p-4 space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {!scanning ? (
              <button
                type="button"
                onClick={startCamera}
                className="min-h-[44px] px-4 rounded-xl gold-cta text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                <Camera className="w-4 h-4" />
                <span>شروع اسکن با دوربین</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="min-h-[44px] px-4 rounded-xl bg-red-600 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                <CameraOff className="w-4 h-4" />
                <span>توقف دوربین</span>
              </button>
            )}

            <input
              ref={imgInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageScan}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => imgInputRef.current?.click()}
              className="min-h-[44px] px-4 rounded-xl leather-surface text-[var(--accent-hi)] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2"
            >
              <ImageUp className="w-4 h-4" />
              <span>خواندن بارکد از تصویر</span>
            </button>
          </div>

          {scanning && (
            <div className="relative rounded-2xl overflow-hidden border-2 border-[var(--accent)] bg-black">
              <video ref={videoRef} playsInline muted className="w-full max-h-64 object-cover" />
              <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 h-0.5 bg-[var(--accent-hi)] shadow-[0_0_12px_var(--accent-hi)] pointer-events-none" />
              <p className="text-[11px] text-center text-[#FAF2E6] bg-black/70 py-1.5">
                بارکد یا کد QR را مقابل کادر دوربین قرار دهید…
              </p>
            </div>
          )}

          <div className="p-3 rounded-2xl bg-[var(--surface-alt)] border border-[var(--surface-border)] space-y-2">
            <label className="block text-xs font-bold text-[var(--ink)]">
              ورود دستی بارکد ۲۴ رقمی یا کد رهگیری
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                dir="ltr"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleManual();
                }}
                placeholder="مثلاً 123456789012345678901234"
                className="flex-1 min-h-[44px] px-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] text-[var(--ink)] font-mono"
              />
              <button
                type="button"
                onClick={handleManual}
                className="min-h-[44px] px-3.5 rounded-xl leather-surface text-[var(--accent-hi)] text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
              >
                <Keyboard className="w-4 h-4" />
                <span>ثبت</span>
              </button>
            </div>
          </div>

          {scanError && (
            <div className="rounded-2xl p-3 border border-amber-400/60 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{scanError}</span>
            </div>
          )}

          {detectedCode && (
            <div className="rounded-2xl p-3.5 border border-[var(--accent)]/50 bg-[var(--surface-alt)] space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{detectedFormat}</span>
                </span>
                <span className="text-[var(--ink-muted)]">
                  {toFaNum(detectedCode.length)} کاراکتر
                </span>
              </div>
              <div
                dir="ltr"
                className="p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--surface-border)] font-mono text-sm font-bold text-center break-all select-all"
              >
                {detectedCode}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => doCopy('det', detectedCode)}
                  className="min-h-[40px] px-3 rounded-xl gold-cta text-xs font-bold inline-flex items-center justify-center gap-1.5"
                >
                  {copiedKey === 'det' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedKey === 'det' ? 'کپی شد' : 'کپی کد'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAddBarcodeToDraft(digitsOnly(detectedCode) || detectedCode, 'اسکنر')}
                  className="min-h-[40px] px-3 rounded-xl leather-surface text-[var(--accent-hi)] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>افزودن به پیش‌نویس</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSearchBarcodeInList(digitsOnly(detectedCode) || detectedCode)}
                  className="min-h-[40px] px-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <Search className="w-4 h-4" />
                  <span>جستجو در مرسولات</span>
                </button>
              </div>
            </div>
          )}

          {sessionCodes.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-[var(--surface-border)]">
              <p className="text-[11px] font-bold text-[var(--ink-muted)]">
                کدهای خوانده‌شده در این نشست:
              </p>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {sessionCodes.map((entry, idx) => (
                  <div
                    key={`${entry.code}-${idx}`}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--surface-alt)] border border-[var(--surface-border)] text-xs"
                  >
                    <div className="min-w-0">
                      <code dir="ltr" className="font-mono font-bold block truncate">
                        {entry.code}
                      </code>
                      <span className="text-[10px] text-[var(--ink-muted)]">
                        {entry.source} · {entry.format}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => doCopy(`sc-${idx}`, entry.code)}
                      className="min-h-[32px] px-2.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] text-[11px] font-bold shrink-0"
                    >
                      {copiedKey === `sc-${idx}` ? 'کپی شد' : 'کپی'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODE 2: PDF Viewer with PDFX Text Search */}
      {subMode === 'viewer' && (
        <div className="atelier-card rounded-3xl p-4 space-y-3">
          {!loadedPdf ? (
            <div className="text-center py-8 space-y-3">
              <FileSearch className="w-10 h-10 mx-auto atelier-accent-text opacity-80" />
              <p className="text-sm font-bold">هنوز فایل PDF برای نمایش باز نشده است.</p>
              <input
                ref={pdfInputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) onLoadPdfForInspect(f);
                }}
              />
              <button
                type="button"
                onClick={() => pdfInputRef.current?.click()}
                className="min-h-[42px] px-5 rounded-xl gold-cta text-xs font-bold"
              >
                انتخاب فایل PDF
              </button>
            </div>
          ) : viewerLoading ? (
            <div className="py-10 text-center text-xs text-[var(--ink-muted)] flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>در حال آماده‌سازی نمایشگر PDFX…</span>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <strong className="truncate max-w-[240px]">{loadedPdf.name}</strong>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.5, Number((z / 1.2).toFixed(2))))}
                    aria-label="کوچک‌نمایی"
                    className="w-9 h-9 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] flex items-center justify-center"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <span className="text-[11px] font-bold min-w-[40px] text-center">
                    {toFaNum(Math.round(zoom * 100))}٪
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(3, Number((z * 1.2).toFixed(2))))}
                    aria-label="بزرگ‌نمایی"
                    className="w-9 h-9 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] flex items-center justify-center"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Search & Page Jump */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-7 flex gap-1.5">
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handlePdfTextSearch();
                    }}
                    placeholder="جست‌وجو در متن PDF…"
                    className="flex-1 min-h-[40px] px-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs"
                  />
                  <button
                    type="button"
                    onClick={handlePdfTextSearch}
                    disabled={searching}
                    className="min-h-[40px] px-3 rounded-xl leather-surface text-[var(--accent-hi)] text-xs font-bold shrink-0"
                  >
                    {searching ? '…' : 'جست‌وجو'}
                  </button>
                </div>
                <div className="sm:col-span-5 flex items-center gap-1.5">
                  <span className="text-xs text-[var(--ink-muted)] shrink-0">صفحه</span>
                  <input
                    type="number"
                    min={1}
                    max={loadedPdf.numPages}
                    value={jumpInput}
                    onChange={(e) => setJumpInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        const n = Math.max(1, Math.min(loadedPdf.numPages, Number(jumpInput) || 1));
                        setCurrentPage(n);
                        setJumpInput(String(n));
                      }
                    }}
                    className="w-16 min-h-[40px] px-2 text-center rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const n = Math.max(1, Math.min(loadedPdf.numPages, Number(jumpInput) || 1));
                      setCurrentPage(n);
                      setJumpInput(String(n));
                    }}
                    className="min-h-[40px] px-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs font-bold"
                  >
                    برو
                  </button>
                  <span className="text-[11px] text-[var(--ink-muted)] whitespace-nowrap">
                    از {toFaNum(loadedPdf.numPages)}
                  </span>
                </div>
              </div>

              {searchResults.length > 0 && (
                <div className="rounded-2xl p-2.5 bg-[var(--surface-alt)] border border-[var(--surface-border)] space-y-1.5 max-h-40 overflow-y-auto">
                  <p className="text-[11px] font-bold atelier-accent-text">
                    {toFaNum(searchResults.length)} نتیجه پیدا شد:
                  </p>
                  {searchResults.map((hit, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setCurrentPage(hit.page);
                        setJumpInput(String(hit.page));
                      }}
                      className="w-full text-right text-xs px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--surface-border)] hover:border-[var(--accent)]"
                    >
                      <strong>صفحه {toFaNum(hit.page)}:</strong> {hit.context}
                    </button>
                  ))}
                </div>
              )}

              <div className="rounded-2xl border border-[var(--surface-border)] bg-[#e5dcd0] dark:bg-[#100a06] p-2 overflow-auto max-h-[62vh] flex justify-center relative">
                {renderingPage && (
                  <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-black/70 text-white text-[11px]">
                    در حال رسم صفحه…
                  </div>
                )}
                <canvas ref={canvasRef} className="rounded-lg shadow-sm bg-white max-w-none" />
              </div>
            </>
          )}
        </div>
      )}

      {/* MODE 3: PDF Font Inspection, Decoded Text & Image Barcode Scan */}
      {subMode === 'inspect' && (
        <div className="atelier-card rounded-3xl p-4 space-y-3.5">
          {!loadedPdf ? (
            <div className="text-center py-8 space-y-3">
              <ScanBarcode className="w-10 h-10 mx-auto atelier-accent-text opacity-80" />
              <p className="text-sm font-bold">برای بررسی فونت‌ها و اسکن بارکدهای تصویری، یک PDF انتخاب کنید.</p>
              <input
                ref={pdfInputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) onLoadPdfForInspect(f);
                }}
              />
              <button
                type="button"
                onClick={() => pdfInputRef.current?.click()}
                className="min-h-[42px] px-5 rounded-xl gold-cta text-xs font-bold"
              >
                انتخاب فایل PDF
              </button>
            </div>
          ) : inspectLoading ? (
            <div className="py-10 text-center text-xs text-[var(--ink-muted)] flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>در حال استخراج فونت‌ها و رمزگشایی متن صفحات با PDFX…</span>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs space-y-0.5">
                  <strong className="block">{loadedPdf.name}</strong>
                  <span className="text-[var(--ink-muted)]">
                    {toFaNum(loadedPdf.numPages)} صفحه
                    {pdfMeta.title ? ` · عنوان: ${pdfMeta.title}` : ''}
                    {pdfMeta.author ? ` · نویسنده: ${pdfMeta.author}` : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleScanPdfImages}
                  disabled={imgScanning}
                  className="min-h-[40px] px-3.5 rounded-xl gold-cta text-xs font-bold inline-flex items-center gap-1.5"
                >
                  {imgScanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanBarcode className="w-4 h-4" />}
                  <span>اسکن بارکدهای تصویری</span>
                </button>
              </div>

              {imgScanStatus && (
                <div className="rounded-xl p-2.5 bg-[var(--surface-alt)] border border-[var(--surface-border)] text-xs">
                  {imgScanStatus}
                </div>
              )}

              {imgBarcodes.length > 0 && (
                <div className="rounded-2xl border border-[var(--surface-border)] overflow-hidden">
                  <div className="px-3 py-2 bg-[var(--surface-alt)] flex items-center justify-between text-xs font-bold">
                    <span>بارکدهای تصویری ({toFaNum(imgBarcodes.length)})</span>
                    <button
                      type="button"
                      onClick={() => doCopy('all-img-bc', imgBarcodes.map((x) => x.value).join('\n'))}
                      className="text-[11px] atelier-accent-text underline"
                    >
                      کپی همه
                    </button>
                  </div>
                  <div className="divide-y divide-[var(--surface-border)] text-xs">
                    {imgBarcodes.map((bc, idx) => (
                      <div key={idx} className="p-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <code dir="ltr" className="font-mono font-bold block truncate">
                            {bc.value}
                          </code>
                          <span className="text-[10px] text-[var(--ink-muted)]">
                            صفحه {toFaNum(bc.page)} · {bc.format}
                          </span>
                        </div>
                        <div className="flex gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => doCopy(`ib-${idx}`, bc.value)}
                            className="min-h-[30px] px-2 rounded-lg border border-[var(--surface-border)] text-[11px] font-bold"
                          >
                            کپی
                          </button>
                          <button
                            type="button"
                            onClick={() => onAddBarcodeToDraft(digitsOnly(bc.value) || bc.value, 'بارکد تصویری')}
                            className="min-h-[30px] px-2 rounded-lg gold-cta text-[11px] font-bold"
                          >
                            افزودن
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {fonts.length > 0 && (
                <div className="rounded-2xl p-3 bg-[var(--surface-alt)] border border-[var(--surface-border)] space-y-1.5">
                  <h4 className="text-xs font-bold">فونت‌های استفاده‌شده در فایل ({toFaNum(fonts.length)})</h4>
                  <ul className="text-[11px] text-[var(--ink-muted)] space-y-0.5 max-h-32 overflow-y-auto font-mono" dir="ltr">
                    {fonts.map((f, i) => (
                      <li key={i}>• {f}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="space-y-2">
                <h4 className="text-xs font-bold">متن رمزگشایی‌شده صفحات</h4>
                {inspectedPages.map((pg) => (
                  <details
                    key={pg.page}
                    open={pg.page === 1}
                    className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-alt)] overflow-hidden"
                  >
                    <summary className="px-3 py-2.5 text-xs font-bold cursor-pointer flex items-center justify-between">
                      <span>صفحه {toFaNum(pg.page)}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          doCopy(`pg-${pg.page}`, pg.text);
                        }}
                        className="text-[11px] atelier-accent-text underline"
                      >
                        کپی متن
                      </button>
                    </summary>
                    <pre className="p-3 text-xs leading-relaxed whitespace-pre-wrap break-words bg-[var(--surface)] border-t border-[var(--surface-border)] max-h-56 overflow-y-auto font-sans">
                      {pg.text || '(متنی استخراج نشد — احتمالاً تصویر اسکن‌شده است)'}
                    </pre>
                  </details>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
