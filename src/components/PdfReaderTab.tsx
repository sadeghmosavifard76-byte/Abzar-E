import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FileUp,
  ChevronRight,
  ChevronLeft,
  ZoomIn,
  ZoomOut,
  Search,
  Sparkles,
  Trash2,
  AlertTriangle,
  Loader2,
  FileText,
  Table2,
  Download,
  Copy,
  Check,
  Eye,
  MessageSquareText,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { copyText, fmt, normalizeSearchText, toFaDigits } from '../utils/persian';
import {
  PdfPageData,
  PostalShipmentRow,
  buildShipmentCsv,
  parsePostalReceiptPages,
} from '../utils/postReceiptParser';
import { CopyButton } from './ToolCard';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfReaderTabProps {
  onSendTextToReceipt: (text: string) => void;
  clearNonce?: number;
}

interface LoadedFileInfo {
  name: string;
  sizeKb: number;
  pageCount: number;
  date: string;
  senderCount: number;
  rowCount: number;
  buffer: ArrayBuffer;
  rawText: string;
}

export const PdfReaderTab: React.FC<PdfReaderTabProps> = ({
  onSendTextToReceipt,
  clearNonce = 0,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const renderTaskRef = useRef<{ cancel?: () => void } | null>(null);

  const [files, setFiles] = useState<LoadedFileInfo[]>([]);
  const [activeFileIdx, setActiveFileIdx] = useState(0);
  const [shipments, setShipments] = useState<PostalShipmentRow[]>([]);
  const [viewMode, setViewMode] = useState<'list' | 'preview' | 'raw'>('list');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(1.1);

  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('all');
  const [senderFilter, setSenderFilter] = useState('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const destroyDoc = () => {
    try {
      renderTaskRef.current?.cancel?.();
    } catch {
      // ignore
    }
    renderTaskRef.current = null;
    if (pdfDocRef.current) {
      pdfDocRef.current.cleanup().catch(() => {});
      pdfDocRef.current = null;
    }
  };

  const clearAll = () => {
    destroyDoc();
    setFiles([]);
    setActiveFileIdx(0);
    setShipments([]);
    setLoading(false);
    setErrorMsg('');
    setNumPages(0);
    setCurrentPage(1);
    setSearchTerm('');
    setDateFilter('all');
    setSenderFilter('all');
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  useEffect(() => {
    if (clearNonce > 0) clearAll();
  }, [clearNonce]);

  useEffect(() => {
    return () => destroyDoc();
  }, []);

  // Open selected file for canvas preview when user switches to 'preview' mode
  useEffect(() => {
    if (viewMode !== 'preview' || !files[activeFileIdx]) return;
    let cancelled = false;
    const loadPreviewDoc = async () => {
      destroyDoc();
      try {
        const bufCopy = files[activeFileIdx].buffer.slice(0);
        const doc = await pdfjsLib.getDocument({
          data: new Uint8Array(bufCopy),
          useSystemFonts: true,
        }).promise;
        if (cancelled) {
          doc.cleanup().catch(() => {});
          return;
        }
        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
        setCurrentPage(1);
      } catch {
        if (!cancelled) {
          setErrorMsg('خطا در بازکردن پیش‌نمایش صفحه PDF.');
        }
      }
    };
    loadPreviewDoc();
    return () => {
      cancelled = true;
    };
  }, [viewMode, activeFileIdx, files]);

  // Render active page to canvas
  useEffect(() => {
    if (viewMode !== 'preview') return;
    let cancelled = false;
    const renderPage = async () => {
      const doc = pdfDocRef.current;
      const canvas = canvasRef.current;
      if (!doc || !canvas || currentPage < 1 || currentPage > doc.numPages) return;

      try {
        renderTaskRef.current?.cancel?.();
      } catch {
        // ignore
      }

      try {
        const page = await doc.getPage(currentPage);
        if (cancelled) return;
        const viewport = page.getViewport({ scale: zoom });
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const task = page.render({ canvasContext: ctx, viewport, canvas });
        renderTaskRef.current = task;
        await task.promise;
      } catch (err: unknown) {
        const name = err && typeof err === 'object' && 'name' in err ? String(err.name) : '';
        if (name !== 'RenderingCancelledException' && !cancelled) {
          setErrorMsg('خطا در نمایش صفحه PDF.');
        }
      }
    };
    renderPage();
    return () => {
      cancelled = true;
    };
  }, [viewMode, numPages, currentPage, zoom]);

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    if (selected.length === 0) return;

    destroyDoc();
    setErrorMsg('');
    setLoading(true);

    const newFileInfos: LoadedFileInfo[] = [];
    const newShipments: PostalShipmentRow[] = [];
    const seenBarcodes = new Set<string>(shipments.map((s) => s.barcode).filter(Boolean));

    try {
      for (const file of selected) {
        const buffer = await file.arrayBuffer();
        const doc = await pdfjsLib.getDocument({
          data: new Uint8Array(buffer.slice(0)),
          useSystemFonts: true,
        }).promise;

        const pagesData: PdfPageData[] = [];
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i);
          const content = await page.getTextContent();
          const items = (content.items as Array<{
            str?: string;
            transform?: number[];
            width?: number;
            height?: number;
          }>).map((it) => ({
            str: it.str ?? '',
            x: Array.isArray(it.transform) ? it.transform[4] : 0,
            y: Array.isArray(it.transform) ? it.transform[5] : 0,
            width: typeof it.width === 'number' ? it.width : 0,
            height: typeof it.height === 'number' ? it.height : 0,
          }));
          pagesData.push({ pageNumber: i, items });
        }

        const parsed = parsePostalReceiptPages(pagesData, file.name);
        const sendersSet = new Set(parsed.shipments.map((s) => s.sender).filter(Boolean));

        newFileInfos.push({
          name: file.name,
          sizeKb: Math.max(1, Math.round(file.size / 1024)),
          pageCount: doc.numPages,
          date: parsed.meta.reportDate,
          senderCount: sendersSet.size,
          rowCount: parsed.shipments.length,
          buffer,
          rawText: parsed.rawText,
        });

        for (const row of parsed.shipments) {
          if (row.barcode && seenBarcodes.has(row.barcode)) continue;
          if (row.barcode) seenBarcodes.add(row.barcode);
          newShipments.push(row);
        }

        await doc.cleanup().catch(() => {});
      }

      const mergedFiles = [...files, ...newFileInfos];
      const mergedShipments = [...shipments, ...newShipments];

      setFiles(mergedFiles);
      setShipments(mergedShipments);
      setActiveFileIdx(mergedFiles.length - 1);
      setViewMode(mergedShipments.length > 0 ? 'list' : 'raw');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (/password/i.test(msg)) {
        setErrorMsg('یکی از فایل‌های PDF رمز عبور دارد و در حالت آفلاین قابل باز شدن نیست.');
      } else {
        setErrorMsg('خواندن فایل PDF ناموفق بود. مطمئن شوید فایل سالم و با پسوند .pdf است.');
      }
    } finally {
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const uniqueDates = useMemo(
    () => Array.from(new Set(shipments.map((s) => s.date).filter(Boolean))),
    [shipments]
  );
  const uniqueSenders = useMemo(
    () => Array.from(new Set(shipments.map((s) => s.sender).filter(Boolean))),
    [shipments]
  );

  const filteredShipments = useMemo(() => {
    const q = normalizeSearchText(searchTerm);
    return shipments.filter((s) => {
      if (dateFilter !== 'all' && s.date !== dateFilter) return false;
      if (senderFilter !== 'all' && s.sender !== senderFilter) return false;
      if (!q) return true;
      const hay = normalizeSearchText(
        `${s.recipient} ${s.phone} ${s.barcode} ${s.city} ${s.destCode} ${s.sender} ${s.date} ${s.content}`
      );
      return hay.includes(q);
    });
  }, [shipments, dateFilter, senderFilter, searchTerm]);

  const totalAmountRial = useMemo(
    () =>
      filteredShipments.reduce((sum, s) => {
        const n = Number(s.amountRial);
        return sum + (Number.isFinite(n) ? n : 0);
      }, 0),
    [filteredShipments]
  );

  const copyOne = async (id: string, text: string) => {
    const ok = await copyText(text);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
    }
  };

  const handleDownloadCsv = () => {
    if (filteredShipments.length === 0) return;
    const csv = buildShipmentCsv(filteredShipments);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `post-receipts-${dateFilter !== 'all' ? dateFilter.replace(/\//g, '-') : 'all'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const fullListCopyText = useMemo(() => {
    return filteredShipments
      .map((s, i) => {
        const parts = [
          `${toFaDigits(i + 1)}) ${s.recipient || s.phone || '—'}`,
          s.phone && s.recipient ? `تلفن/کد: ${s.phone}` : '',
          s.city ? `شهر: ${s.city}` : '',
          s.barcode ? `بارکد: ${s.barcode}` : '',
          s.date ? `تاریخ: ${toFaDigits(s.date)}` : '',
          s.sender ? `فرستنده: ${s.sender}` : '',
          s.content ? `محتوا: ${s.content}` : '',
        ].filter(Boolean);
        return parts.join(' | ');
      })
      .join('\n');
  }, [filteredShipments]);

  const whatsappListCopyText = useMemo(() => {
    return filteredShipments
      .map((s) => {
        const lines = [
          `مشتری: ${s.recipient || s.phone || '—'}${s.phone && s.recipient ? ` (${s.phone})` : ''}`,
          `شهر: ${s.city || '—'} | فرستنده: ${s.sender || '—'} | تاریخ: ${toFaDigits(s.date || '—')}`,
          `بارکد رهگیری: ${s.barcode || '—'}`,
        ];
        return lines.join('\n');
      })
      .join('\n\n');
  }, [filteredShipments]);

  const activeRawText = files[activeFileIdx]?.rawText ?? '';

  return (
    <div className="space-y-3">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="application/pdf,.pdf"
        onChange={handleFilesSelected}
        className="hidden"
      />

      {/* Upload / Add More Action Row */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={loading}
          className="flex-1 min-h-[46px] px-4 rounded-xl gold-cta text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>در حال استخراج لیست مرسوله‌ها...</span>
            </>
          ) : (
            <>
              <FileUp className="w-4 h-4" />
              <span>
                {files.length > 0
                  ? 'افزودن فایل‌های PDF بیشتر'
                  : 'انتخاب فایل PDF رسید پستی (تکی یا چندتایی)'}
              </span>
            </>
          )}
        </button>

        {files.length > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="min-h-[46px] px-3 rounded-xl border border-[#DECBAE] dark:border-[#493223] bg-[#F3E9DB] dark:bg-[#281A11] text-[#5B3A23] dark:text-[#DFCBB4] inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" />
            <span>پاک کردن همه</span>
          </button>
        )}
      </div>

      {/* Empty State */}
      {files.length === 0 && !loading && !errorMsg && (
        <div
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
          }}
          className="cursor-pointer rounded-2xl border-2 border-dashed border-[#D6C1A8] dark:border-[#533927] bg-[#F7EFE3] dark:bg-[#170F0A] p-6 text-center space-y-2 hover:border-[#C5832B] transition-colors"
        >
          <FileText className="w-9 h-9 mx-auto text-[#9C5C1D] dark:text-[#E8B763]" />
          <p className="text-sm font-bold text-[#2A190E] dark:text-[#F8EBD7]">
            فایل‌های PDF «رسید مرسولات انبوه پیشتاز» را انتخاب کنید
          </p>
          <p className="text-xs text-[#7D6652] dark:text-[#B9A48E] leading-relaxed">
            به‌طور خودکار <strong>نام مشتری</strong>، <strong>تلفن/کد</strong>،{' '}
            <strong>بارکد دقیق ۲۴ رقمی</strong>، <strong>شهر مقصد</strong>،{' '}
            <strong>تاریخ</strong>، <strong>فرستنده</strong> و <strong>محتوا</strong> را استخراج و
            یکجا لیست می‌کند (کاملاً آفلاین و بدون ارسال به سرور).
          </p>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl p-3 border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {files.length > 0 && (
        <div className="space-y-3">
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="rounded-2xl bg-[#F5ECDF] dark:bg-[#170F0A] border border-[#E0CEB6] dark:border-[#493223] p-2.5 text-center">
              <span className="block text-[11px] text-[#7D6652] dark:text-[#B9A48E]">کل مرسوله‌ها</span>
              <strong className="text-base font-extrabold text-[#5C2D12] dark:text-[#F9D896] tabular-nums">
                {toFaDigits(filteredShipments.length)}
              </strong>
            </div>
            <div className="rounded-2xl bg-[#F5ECDF] dark:bg-[#170F0A] border border-[#E0CEB6] dark:border-[#493223] p-2.5 text-center">
              <span className="block text-[11px] text-[#7D6652] dark:text-[#B9A48E]">فایل‌های خوانده‌شده</span>
              <strong className="text-base font-extrabold text-[#5C2D12] dark:text-[#F9D896] tabular-nums">
                {toFaDigits(files.length)}
              </strong>
            </div>
            <div className="rounded-2xl bg-[#F5ECDF] dark:bg-[#170F0A] border border-[#E0CEB6] dark:border-[#493223] p-2.5 text-center">
              <span className="block text-[11px] text-[#7D6652] dark:text-[#B9A48E]">فرستنده‌ها</span>
              <strong className="text-sm font-bold text-[#2A190E] dark:text-[#FAF2E6] truncate block">
                {uniqueSenders.length === 1
                  ? uniqueSenders[0]
                  : `${toFaDigits(uniqueSenders.length)} فرستنده`}
              </strong>
            </div>
            <div className="rounded-2xl bg-[#F5ECDF] dark:bg-[#170F0A] border border-[#E0CEB6] dark:border-[#493223] p-2.5 text-center">
              <span className="block text-[11px] text-[#7D6652] dark:text-[#B9A48E]">جمع هزینه پست</span>
              <strong className="text-xs sm:text-sm font-bold text-[#2A190E] dark:text-[#FAF2E6] tabular-nums">
                {totalAmountRial > 0 ? `${fmt(totalAmountRial)} ریال` : '—'}
              </strong>
            </div>
          </div>

          {/* Sub-view Tabs: List | PDF Preview | Raw Text */}
          <div className="flex gap-1.5 p-1 rounded-xl bg-[#F0E5D5] dark:bg-[#140C07] border border-[#E0CEB6] dark:border-[#442E20]">
            {[
              { id: 'list' as const, label: `لیست مرسوله‌ها (${toFaDigits(filteredShipments.length)})`, icon: Table2 },
              { id: 'preview' as const, label: 'نمایش فایل PDF', icon: Eye },
              { id: 'raw' as const, label: 'متن خام', icon: FileText },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setViewMode(t.id)}
                  className={`flex-1 min-h-[38px] px-2 rounded-lg text-[11px] sm:text-xs font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap ${
                    viewMode === t.id
                      ? 'gold-cta'
                      : 'text-[#6A523F] dark:text-[#C6B19A] hover:text-[#24150D]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* VIEW 1: Exact Structured Shipments List */}
          {viewMode === 'list' && (
            <div className="space-y-3">
              {/* Search & Filters */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="relative sm:col-span-6">
                  <Search className="w-4 h-4 text-[#846C55] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="جستجو نام مشتری، بارکد، شهر یا فرستنده..."
                    className="w-full min-h-[42px] pr-3 pl-9 rounded-xl border border-[#E0CEB6] dark:border-[#493223] bg-[#FFFDF9] dark:bg-[#140C08] text-sm"
                  />
                </div>
                {uniqueDates.length > 0 && (
                  <select
                    aria-label="فیلتر تاریخ"
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                    className="sm:col-span-3 min-h-[42px] px-2.5 rounded-xl border border-[#E0CEB6] dark:border-[#493223] bg-[#FFFDF9] dark:bg-[#140C08] text-xs font-semibold"
                  >
                    <option value="all">همه تاریخ‌ها</option>
                    {uniqueDates.map((d) => (
                      <option key={d} value={d}>
                        {toFaDigits(d)}
                      </option>
                    ))}
                  </select>
                )}
                {uniqueSenders.length > 0 && (
                  <select
                    aria-label="فیلتر فرستنده"
                    value={senderFilter}
                    onChange={(e) => setSenderFilter(e.target.value)}
                    className="sm:col-span-3 min-h-[42px] px-2.5 rounded-xl border border-[#E0CEB6] dark:border-[#493223] bg-[#FFFDF9] dark:bg-[#140C08] text-xs font-semibold"
                  >
                    <option value="all">همه فرستنده‌ها</option>
                    {uniqueSenders.map((sn) => (
                      <option key={sn} value={sn}>
                        {sn}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Bulk Export / Copy Actions */}
              {filteredShipments.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadCsv}
                    className="min-h-[40px] px-3 rounded-xl leather-surface text-[#F9D896] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <Download className="w-4 h-4 text-[#EAB967]" />
                    <span>دانلود اکسل (CSV)</span>
                  </button>
                  <CopyButton text={fullListCopyText} label="کپی جدول متنی" fullWidth className="!min-h-[40px] !text-xs" />
                  <CopyButton text={whatsappListCopyText} label="کپی برای پیام/واتساپ" fullWidth className="!min-h-[40px] !text-xs" />
                </div>
              )}

              {filteredShipments.length === 0 ? (
                <div className="rounded-2xl border border-[#E0CEB6] dark:border-[#493223] bg-[#FAF4EA] dark:bg-[#170F0A] p-5 text-center text-xs text-[#7D6652] dark:text-[#B9A48E]">
                  {shipments.length === 0
                    ? 'ساختار جدولی رسید پستی در این فایل شناسایی نشد. می‌توانید تب «متن خام» یا «نمایش فایل PDF» را بررسی کنید.'
                    : 'مرسوله‌ای با این جستجو یا فیلتر پیدا نشد.'}
                </div>
              ) : (
                <>
                  {/* Desktop Data Table */}
                  <div className="hidden md:block overflow-x-auto rounded-2xl border border-[#E0CEB6] dark:border-[#493223] bg-[#FFFDF9] dark:bg-[#140C08]">
                    <table className="w-full text-xs text-right border-collapse">
                      <thead>
                        <tr className="bg-[#F3E9DB] dark:bg-[#23160E] border-b border-[#E0CEB6] dark:border-[#493223] text-[#5C2D12] dark:text-[#F9D896]">
                          <th className="py-2.5 px-2 font-bold">#</th>
                          <th className="py-2.5 px-2 font-bold">مشتری (گیرنده)</th>
                          <th className="py-2.5 px-2 font-bold">تلفن / کد</th>
                          <th className="py-2.5 px-2 font-bold">بارکد دقیق ۲۴ رقمی</th>
                          <th className="py-2.5 px-2 font-bold">شهر مقصد</th>
                          <th className="py-2.5 px-2 font-bold">تاریخ</th>
                          <th className="py-2.5 px-2 font-bold">فرستنده</th>
                          <th className="py-2.5 px-2 font-bold text-center">اقدام</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredShipments.map((s, idx) => {
                          const trackingMsg = `سلام ${s.recipient ? `${s.recipient} عزیز،` : 'وقت‌بخیر،'}\nسفارش شما به مقصد «${s.city || '—'}» در تاریخ ${toFaDigits(s.date || '—')} تحویل پست پیشتاز شد.\nکد رهگیری مرسوله:\n${s.barcode || '—'}\nفرستنده: ${s.sender || 'امپراطور چرم'}`;
                          return (
                            <tr
                              key={s.id}
                              className="border-b border-[#EFE3D2] dark:border-[#2C1E14] last:border-0 hover:bg-[#FAF4EA] dark:hover:bg-[#1E130D]"
                            >
                              <td className="py-2 px-2 text-[#7D6652] dark:text-[#B9A48E] tabular-nums">
                                {toFaDigits(s.rowNo || idx + 1)}
                              </td>
                              <td className="py-2 px-2 font-bold text-[#22150D] dark:text-[#FAF2E6]">
                                {s.recipient || '—'}
                                {s.content && (
                                  <span className="block text-[10px] font-normal text-[#846C55] dark:text-[#B9A48E]">
                                    {s.content}
                                  </span>
                                )}
                              </td>
                              <td className="py-2 px-2 font-mono text-[11px] tabular-nums text-[#5B3A23] dark:text-[#E8BC70]">
                                {s.phone || (s.destCode ? `کد ${s.destCode}` : '—')}
                              </td>
                              <td className="py-2 px-2">
                                <button
                                  type="button"
                                  dir="ltr"
                                  onClick={() => copyOne(`bc-${s.id}`, s.barcode)}
                                  title="کلیک برای کپی بارکد"
                                  className="font-mono text-[11px] font-semibold tracking-tight text-[#22150D] dark:text-[#F9D896] hover:underline inline-flex items-center gap-1 tabular-nums"
                                >
                                  <span>{s.barcode || '—'}</span>
                                  {copiedId === `bc-${s.id}` ? (
                                    <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                                  ) : (
                                    <Copy className="w-3 h-3 opacity-50 shrink-0" />
                                  )}
                                </button>
                              </td>
                              <td className="py-2 px-2 font-medium">{s.city || '—'}</td>
                              <td className="py-2 px-2 tabular-nums whitespace-nowrap">
                                {toFaDigits(s.date || '—')}
                                {s.time && (
                                  <span className="block text-[10px] text-[#846C55] dark:text-[#B9A48E]">
                                    {toFaDigits(s.time)}
                                  </span>
                                )}
                              </td>
                              <td className="py-2 px-2 text-[#5B3A23] dark:text-[#DFCBB4]">
                                {s.sender || '—'}
                              </td>
                              <td className="py-2 px-2">
                                <div className="flex items-center justify-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => copyOne(`msg-${s.id}`, trackingMsg)}
                                    title="کپی پیام رهگیری مشتری"
                                    className="min-h-[30px] px-2 rounded-lg border border-[#DEC9AE] dark:border-[#493223] bg-[#F5ECDF] dark:bg-[#23160E] text-[10px] font-bold text-[#5C2D12] dark:text-[#F9D896] inline-flex items-center gap-1 whitespace-nowrap"
                                  >
                                    {copiedId === `msg-${s.id}` ? (
                                      <Check className="w-3 h-3 text-emerald-600" />
                                    ) : (
                                      <MessageSquareText className="w-3 h-3" />
                                    )}
                                    <span>پیام</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onSendTextToReceipt(
                                        `گیرنده: ${s.recipient || '—'}\nموبایل: ${s.phone || ''}\nآدرس: ${s.city || ''}\nکد رهگیری: ${s.barcode || ''}`
                                      )
                                    }
                                    title="ارسال به فرم رسید پستی"
                                    className="min-h-[30px] px-2 rounded-lg border border-[#DEC9AE] dark:border-[#493223] bg-[#F5ECDF] dark:bg-[#23160E] text-[10px] font-bold text-[#5C2D12] dark:text-[#F9D896] inline-flex items-center"
                                  >
                                    <Sparkles className="w-3 h-3" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Compact Shipment Cards */}
                  <div className="md:hidden space-y-2">
                    {filteredShipments.map((s, idx) => {
                      const trackingMsg = `سلام ${s.recipient ? `${s.recipient} عزیز،` : 'وقت‌بخیر،'}\nسفارش شما به مقصد «${s.city || '—'}» در تاریخ ${toFaDigits(s.date || '—')} تحویل پست پیشتاز شد.\nکد رهگیری مرسوله:\n${s.barcode || '—'}\nفرستنده: ${s.sender || 'امپراطور چرم'}`;
                      return (
                        <div
                          key={s.id}
                          className="rounded-2xl border border-[#E0CEB6] dark:border-[#493223] bg-[#FFFDF9] dark:bg-[#140C08] p-3 space-y-2 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <strong className="text-sm font-bold text-[#22150D] dark:text-[#FAF2E6] block truncate">
                                {toFaDigits(s.rowNo || idx + 1)}. {s.recipient || s.phone || '—'}
                              </strong>
                              <span className="text-[11px] text-[#7D6652] dark:text-[#B9A48E]">
                                {s.city || '—'} · {s.sender || '—'}
                                {s.content ? ` · ${s.content}` : ''}
                              </span>
                            </div>
                            <span className="text-[11px] font-semibold text-[#5C2D12] dark:text-[#F9D896] tabular-nums shrink-0">
                              {toFaDigits(s.date || '—')}
                            </span>
                          </div>

                          {(s.phone || s.destCode) && (
                            <div className="text-[11px] text-[#5B3A23] dark:text-[#E8BC70] tabular-nums">
                              {s.phone ? `تلفن/کد: ${s.phone}` : ''}
                              {s.phone && s.destCode ? ' · ' : ''}
                              {s.destCode ? `کد مقصد: ${s.destCode}` : ''}
                            </div>
                          )}

                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#EFE3D2] dark:border-[#2C1E14]">
                            <button
                              type="button"
                              dir="ltr"
                              onClick={() => copyOne(`mbc-${s.id}`, s.barcode)}
                              className="font-mono text-[11px] font-bold text-[#5C2D12] dark:text-[#F9D896] truncate inline-flex items-center gap-1 tabular-nums"
                            >
                              <span>{s.barcode || '—'}</span>
                              {copiedId === `mbc-${s.id}` ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              ) : (
                                <Copy className="w-3.5 h-3.5 opacity-60 shrink-0" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => copyOne(`mmsg-${s.id}`, trackingMsg)}
                              className="min-h-[34px] px-2.5 rounded-lg gold-cta text-[11px] font-bold inline-flex items-center gap-1 shrink-0"
                            >
                              {copiedId === `mmsg-${s.id}` ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <MessageSquareText className="w-3.5 h-3.5" />
                              )}
                              <span>{copiedId === `mmsg-${s.id}` ? 'کپی شد' : 'پیام رهگیری'}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {/* VIEW 2: PDF Page Canvas Preview */}
          {viewMode === 'preview' && (
            <div className="space-y-2.5">
              {files.length > 1 && (
                <select
                  aria-label="انتخاب فایل برای نمایش"
                  value={activeFileIdx}
                  onChange={(e) => setActiveFileIdx(Number(e.target.value))}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#E0CEB6] dark:border-[#493223] bg-[#FFFDF9] dark:bg-[#140C08] text-xs font-semibold"
                >
                  {files.map((f, i) => (
                    <option key={`${f.name}-${i}`} value={i}>
                      {f.name} ({toFaDigits(f.rowCount)} مرسوله)
                    </option>
                  ))}
                </select>
              )}

              <div className="rounded-2xl border border-[#E0CEB6] dark:border-[#493223] bg-[#F5ECDF] dark:bg-[#170F0A] p-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold truncate max-w-[220px]">
                  {files[activeFileIdx]?.name}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    aria-label="صفحه قبل"
                    className="min-h-[34px] min-w-[34px] rounded-lg border border-[#DEC9AE] dark:border-[#4C3424] bg-[#FFFDF9] dark:bg-[#140C08] flex items-center justify-center disabled:opacity-40"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-bold px-1 tabular-nums">
                    {toFaDigits(currentPage)} / {toFaDigits(numPages || files[activeFileIdx]?.pageCount || 1)}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= numPages}
                    onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
                    aria-label="صفحه بعد"
                    className="min-h-[34px] min-w-[34px] rounded-lg border border-[#DEC9AE] dark:border-[#4C3424] bg-[#FFFDF9] dark:bg-[#140C08] flex items-center justify-center disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="w-px h-5 bg-[#DEC9AE] dark:bg-[#4C3424]" />
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.2).toFixed(1))))}
                    aria-label="کوچک‌نمایی"
                    className="min-h-[34px] min-w-[34px] rounded-lg border border-[#DEC9AE] dark:border-[#4C3424] bg-[#FFFDF9] dark:bg-[#140C08] flex items-center justify-center"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.2).toFixed(1))))}
                    aria-label="بزرگ‌نمایی"
                    className="min-h-[34px] min-w-[34px] rounded-lg border border-[#DEC9AE] dark:border-[#4C3424] bg-[#FFFDF9] dark:bg-[#140C08] flex items-center justify-center"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E0CEB6] dark:border-[#493223] bg-[#E8DDD0] dark:bg-[#120B07] p-2.5 overflow-auto max-h-[480px] flex justify-center">
                <canvas ref={canvasRef} className="rounded-lg shadow-sm bg-white max-w-none" />
              </div>
            </div>
          )}

          {/* VIEW 3: Raw Extracted Text */}
          {viewMode === 'raw' && (
            <div className="space-y-2.5">
              {files.length > 1 && (
                <select
                  aria-label="انتخاب فایل متن خام"
                  value={activeFileIdx}
                  onChange={(e) => setActiveFileIdx(Number(e.target.value))}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#E0CEB6] dark:border-[#493223] bg-[#FFFDF9] dark:bg-[#140C08] text-xs font-semibold"
                >
                  {files.map((f, i) => (
                    <option key={`${f.name}-${i}`} value={i}>
                      {f.name}
                    </option>
                  ))}
                </select>
              )}
              <textarea
                readOnly
                rows={12}
                dir="auto"
                value={activeRawText || 'متن قابل استخراجی در این فایل پیدا نشد.'}
                className="w-full p-3 rounded-2xl border border-[#E0CEB6] dark:border-[#493223] bg-[#FFFDF9] dark:bg-[#140C08] text-xs sm:text-sm leading-relaxed focus:outline-none"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!activeRawText}
                  onClick={() => onSendTextToReceipt(activeRawText)}
                  className="min-h-[42px] px-3 rounded-xl leather-surface text-[#F9D896] text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <Sparkles className="w-4 h-4 text-[#EAB967]" />
                  <span>ارسال به فرم رسید پستی</span>
                </button>
                <CopyButton text={activeRawText} label="کپی متن خام" fullWidth />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
