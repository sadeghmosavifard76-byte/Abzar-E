import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUp,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FileUp,
  Layers,
  Loader2,
  MessageSquareText,
  Plus,
  RotateCcw,
  ScanBarcode,
  Search,
  Settings,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { copyText } from '../utils/persian';
import {
  getBarcodeDetectorCtor,
  PDFX,
  renderPdfCropDataUrl,
  type PdfxUnknownGlyph,
} from '../utils/pdfxEngine';
import { loadPdfjsV4, type PdfjsV4Document } from '../utils/pdfxRuntime';
import {
  applySmsTemplate,
  buildChannelUrl,
  buildDraftCsv,
  buildParcelBackupJson,
  buildRecordsCsv,
  DEFAULT_SMS_TEMPLATE,
  digitsOnly,
  downloadTextFile,
  formatGroupText,
  formatRecordText,
  formatReportText,
  getDayKey,
  getDraftIssues,
  getRecordDate,
  groupParcelRecords,
  isBlockingIssue,
  isRecordInPeriod,
  loadDraftRows,
  loadParcelRecords,
  loadReportPrefs,
  loadSmsQueue,
  loadStr,
  makeRowsFromText,
  normalizeIranMobile,
  normFa,
  openExternalUrl,
  PARCEL_KEYS,
  saveJson,
  saveStr,
  SEND_CHANNELS,
  toFaNum,
  uidParcel,
  type ParcelRecord,
  type ReportBasis,
  type ReportGroupMode,
  type ReportPeriod,
  type ReportPrefs,
  type SendChannelId,
  type SmsQueueItem,
} from '../utils/parcelStorage';
import { PdfxInspectorTab, type LoadedPdfSession } from './parcel/PdfxInspectorTab';

type ParcelTab = 'read' | 'list' | 'report' | 'sms' | 'tools';

interface BarcodeParcelCenterProps {
  onBack: () => void;
}

interface ConfirmDialogState {
  message: string;
  okLabel: string;
  onConfirm: () => void;
}

interface TeachGlyphItem {
  sig: string;
  n: number;
  name: string;
  city: string;
  cropUrl: string;
  value: string;
}

interface UndoSnapshot {
  records: ParcelRecord[];
  queue: SmsQueueItem[];
  draft: ParcelRecord[];
}

interface FloatingQueuePlugin {
  checkPermission: () => Promise<{ granted: boolean }>;
  requestPermission: () => Promise<void>;
  show: (opts: { items: Array<Record<string, string>> }) => Promise<void>;
  addListener: (event: string, cb: (e: { barcode?: string }) => void) => void;
}

function getFloatingQueuePlugin(): FloatingQueuePlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = window as unknown as {
    Capacitor?: { Plugins?: { FloatingQueue?: FloatingQueuePlugin } };
  };
  return cap.Capacitor?.Plugins?.FloatingQueue ?? null;
}

export const BarcodeParcelCenter: React.FC<BarcodeParcelCenterProps> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState<ParcelTab>('read');

  // Persisted core datasets (isolated LocalStorage keys)
  const [records, setRecords] = useState<ParcelRecord[]>(() => loadParcelRecords());
  const [smsQueue, setSmsQueue] = useState<SmsQueueItem[]>(() => loadSmsQueue());
  const [draft, setDraft] = useState<ParcelRecord[]>(() => loadDraftRows());
  const [reportPrefs, setReportPrefs] = useState<ReportPrefs>(() => loadReportPrefs());
  const [smsTemplate, setSmsTemplate] = useState<string>(() =>
    loadStr(PARCEL_KEYS.template, DEFAULT_SMS_TEMPLATE)
  );
  const [defaultChannel, setDefaultChannel] = useState<string>(() =>
    loadStr(PARCEL_KEYS.channel, '')
  );

  // Read / Draft state
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const txtInputRef = useRef<HTMLInputElement | null>(null);
  const draftScanRef = useRef<HTMLInputElement | null>(null);

  const [rawText, setRawText] = useState('');
  const [parseStatus, setParseStatus] = useState(
    'رسیدها قبل از ثبت نهایی قابل بررسی و ویرایش هستند.'
  );
  const [parsing, setParsing] = useState(false);
  const [draftFilter, setDraftFilter] = useState<'all' | 'ok' | 'bad'>('all');
  const [draftQuery, setDraftQuery] = useState('');
  const [draftSelected, setDraftSelected] = useState<Set<string>>(new Set());
  const [undoSnap, setUndoSnap] = useState<UndoSnapshot | null>(null);
  const [lastLostBarcodes, setLastLostBarcodes] = useState<string[]>([]);

  // Loaded PDF for inspection / unknown glyph teaching
  const [loadedPdf, setLoadedPdf] = useState<LoadedPdfSession | null>(null);
  const [pendingTeachUnk, setPendingTeachUnk] = useState<PdfxUnknownGlyph[]>([]);
  const [teachItems, setTeachItems] = useState<TeachGlyphItem[] | null>(null);
  const [teachLoading, setTeachLoading] = useState(false);

  // List filters
  const [listSearch, setListSearch] = useState('');
  const [listCity, setListCity] = useState('');
  const [listStatus, setListStatus] = useState<'all' | 'confirmed' | 'pending' | 'deleted'>('all');

  // SMS queue filters & in-app floating queue panel
  const [queueFilter, setQueueFilter] = useState<'wait' | 'done' | 'all'>('wait');
  const [floatOpen, setFloatOpen] = useState(false);
  const [floatMinimized, setFloatMinimized] = useState(false);
  const [floatIdx, setFloatIdx] = useState(0);
  const [floatPos, setFloatPos] = useState<{ left: number; top: number } | null>(null);
  const dragRef = useRef<{ dx: number; dy: number; w: number } | null>(null);
  const floatCardRef = useRef<HTMLDivElement | null>(null);

  // Modals & Toast
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [glyphImportOpen, setGlyphImportOpen] = useState(false);
  const [glyphImportText, setGlyphImportText] = useState('');
  const [backupRestoreText, setBackupRestoreText] = useState('');
  const [backupRestoreOpen, setBackupRestoreOpen] = useState(false);
  const [fqStatusText, setFqStatusText] = useState('در حال بررسی…');
  const [confirmDlg, setConfirmDlg] = useState<ConfirmDialogState | null>(null);
  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(''), 2800);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Persist changes to isolated LocalStorage keys
  useEffect(() => saveJson(PARCEL_KEYS.records, records), [records]);
  useEffect(() => saveJson(PARCEL_KEYS.sms, smsQueue), [smsQueue]);
  useEffect(() => saveJson(PARCEL_KEYS.draft, draft), [draft]);
  useEffect(() => saveJson(PARCEL_KEYS.prefs, reportPrefs), [reportPrefs]);

  // Listen for native Android FloatingQueue completion events
  useEffect(() => {
    const FQ = getFloatingQueuePlugin();
    if (!FQ) return;
    const win = window as unknown as { __emperorFqListenerBound?: boolean };
    if (win.__emperorFqListenerBound) return;
    win.__emperorFqListenerBound = true;
    try {
      FQ.addListener('floatingDone', (e) => {
        const bc = e?.barcode;
        if (!bc) return;
        setSmsQueue((prev) =>
          prev.map((x) => (x.barcode === bc ? { ...x, done: true } : x))
        );
      });
    } catch {
      // ignore if listener unsupported
    }
  }, []);

  const askConfirm = (message: string, okLabel: string, onConfirm: () => void) => {
    setConfirmDlg({ message, okLabel, onConfirm });
  };

  const refreshFqStatus = async () => {
    const FQ = getFloatingQueuePlugin();
    if (!FQ) {
      setFqStatusText('افزونهٔ دکمه شناور روی سایر برنامه‌ها نصب نیست؛ پنل شناور داخل برنامه فعال است.');
      return;
    }
    try {
      const s = await FQ.checkPermission();
      setFqStatusText(
        s.granted
          ? 'مجوز «نمایش روی سایر برنامه‌ها» فعال است.'
          : 'مجوز «نمایش روی سایر برنامه‌ها» هنوز داده نشده است.'
      );
    } catch {
      setFqStatusText('وضعیت مجوز خوانده نشد.');
    }
  };

  useEffect(() => {
    if (settingsOpen) refreshFqStatus();
  }, [settingsOpen]);

  // Helper: parse single PDF file via PDFX engine
  const parseSinglePdfWithPdfx = async (
    file: File
  ): Promise<{
    rows: ParcelRecord[];
    unk: PdfxUnknownGlyph[];
    lost: string[];
    bytes: Uint8Array;
    numPages: number;
    error?: string;
  }> => {
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const lib = await loadPdfjsV4();
    let resDoc: PdfjsV4Document | null = null;
    try {
      const parsed = await PDFX.read(lib, bytes.slice());
      resDoc = parsed.doc;
      const mappedRows: ParcelRecord[] = parsed.rows.map((r) => ({
        id: uidParcel(),
        name: r.name || '',
        city: r.city || '',
        phone: r.phone || '',
        barcode: r.barcode || '',
        status: 'pending',
        source: file.name,
        date: new Date().toISOString(),
        postDate: r.date || '',
        flags: r.flags || [],
      }));
      return {
        rows: mappedRows,
        unk: parsed.unk,
        lost: parsed.lost,
        bytes,
        numPages: parsed.doc.numPages,
      };
    } catch (e) {
      return {
        rows: [],
        unk: [],
        lost: [],
        bytes,
        numPages: 0,
        error: e instanceof Error ? e.message : String(e),
      };
    } finally {
      if (resDoc) {
        try {
          await resDoc.destroy();
        } catch {
          // ignore
        }
      }
    }
  };

  const handlePdfFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (!files.length) return;
    await processPdfFiles(files);
  };

  const processPdfFiles = async (files: File[]) => {
    setParsing(true);
    setParseStatus(`در حال خواندن ${toFaNum(files.length)} فایل PDF با موتور PDFX…`);
    const allRows: ParcelRecord[] = [];
    const failed: string[] = [];
    const allLost: string[] = [];
    let lastUnk: PdfxUnknownGlyph[] = [];
    let lastSession: LoadedPdfSession | null = null;

    for (const f of files) {
      const result = await parseSinglePdfWithPdfx(f);
      if (result.bytes.length && result.numPages > 0) {
        lastSession = { name: f.name, bytes: result.bytes, numPages: result.numPages };
      }
      if (result.error || !result.rows.length) {
        failed.push(f.name);
      } else {
        allRows.push(...result.rows);
        if (result.lost.length) allLost.push(...result.lost);
        if (result.unk.length) lastUnk = result.unk;
      }
    }

    const seen = new Set<string>();
    const deduped = allRows.filter((r) => {
      const c = digitsOnly(r.barcode);
      if (!c) return true;
      if (seen.has(c)) return false;
      seen.add(c);
      return true;
    });

    if (lastSession) setLoadedPdf(lastSession);
    setDraft(deduped);
    setDraftSelected(new Set());
    setPendingTeachUnk(lastUnk);
    setLastLostBarcodes([...new Set(allLost)]);
    setParsing(false);

    const statusParts = [
      `${toFaNum(deduped.length)} ردیف از ${toFaNum(files.length)} فایل خوانده شد.`,
    ];
    if (failed.length) statusParts.push(`خوانده نشد: ${failed.join('، ')}`);
    if (lastUnk.length) statusParts.push(`${toFaNum(lastUnk.length)} حرف ناشناخته قابل آموزش است.`);
    setParseStatus(statusParts.join(' '));
    showToast(
      deduped.length
        ? `${toFaNum(deduped.length)} مرسوله استخراج شد.`
        : 'مرسوله فونتی پیدا نشد؛ متن یا اسکن تصویری را امتحان کنید.'
    );
  };

  const handleLoadPdfForInspect = async (file: File) => {
    await processPdfFiles([file]);
    setActiveTab('tools');
  };

  const handleTextFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const text = await f.text();
      setRawText(text);
      const parsed = makeRowsFromText(text).map((r) => ({ ...r, source: f.name }));
      setDraft(parsed);
      setDraftSelected(new Set());
      setParseStatus(`${toFaNum(parsed.length)} بارکد ۲۴ رقمی از فایل پیدا شد؛ اطلاعات را بررسی کنید.`);
      showToast(`${toFaNum(parsed.length)} مرسوله استخراج شد.`);
    } catch {
      showToast('خواندن فایل متنی/CSV ناموفق بود.');
    }
  };

  const handleParseRawText = () => {
    const parsed = makeRowsFromText(rawText);
    setDraft(parsed);
    setDraftSelected(new Set());
    setParseStatus(
      `${toFaNum(parsed.length)} بارکد ۲۴ رقمی پیدا شد. نام و شهر به‌صورت پیشنهادی استخراج شده و باید بررسی شوند.`
    );
    showToast(`${toFaNum(parsed.length)} بارکد پیدا شد.`);
  };

  const handleDraftImageSearch = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const Ctor = getBarcodeDetectorCtor();
    if (!Ctor) {
      showToast('تشخیص بارکد از تصویر در این مرورگر پشتیبانی نمی‌شود.');
      return;
    }
    try {
      const bmp = await createImageBitmap(f);
      const found = await new Ctor().detect(bmp);
      bmp.close?.();
      if (!found.length) {
        showToast('بارکدی در عکس پیدا نشد.');
        return;
      }
      setDraftQuery(digitsOnly(found[0].rawValue) || found[0].rawValue);
      setDraftFilter('all');
      showToast('بارکد در جست‌وجو قرار گرفت.');
    } catch {
      showToast('خواندن بارکد ممکن نشد.');
    }
  };

  const openGlyphTeaching = async () => {
    if (!loadedPdf || !pendingTeachUnk.length) return;
    setTeachLoading(true);
    setTeachItems([]);
    let doc: PdfjsV4Document | null = null;
    try {
      const lib = await loadPdfjsV4();
      const prepared = await PDFX.prepare(loadedPdf.bytes.slice());
      doc = await lib.getDocument({
        data: prepared,
        fontExtraProperties: true,
        isEvalSupported: false,
      }).promise;

      const items: TeachGlyphItem[] = [];
      for (const u of pendingTeachUnk) {
        const row = draft[u.row];
        let cropUrl = '';
        try {
          cropUrl = await renderPdfCropDataUrl(doc, u.page, [455, u.box[1] - 6, 340, u.box[3] + 10], u.box);
        } catch {
          cropUrl = '';
        }
        items.push({
          sig: u.sig,
          n: u.n,
          name: row?.name || '',
          city: row?.city || '',
          cropUrl,
          value: '',
        });
      }
      setTeachItems(items);
    } catch {
      setTeachItems(null);
      showToast('باز کردن تصویر حرف ناشناخته ممکن نشد.');
    } finally {
      setTeachLoading(false);
      if (doc) {
        try {
          await doc.destroy();
        } catch {
          // ignore
        }
      }
    }
  };

  const saveLearnedGlyphsAndReread = async () => {
    if (!teachItems || !loadedPdf) return;
    let learnedCount = 0;
    teachItems.forEach((item) => {
      const v = item.value.trim();
      if (v) {
        PDFX.learn(item.sig, v);
        learnedCount++;
      }
    });
    setTeachItems(null);
    if (learnedCount > 0) {
      const file = new File([loadedPdf.bytes.slice()], loadedPdf.name, {
        type: 'application/pdf',
      });
      await processPdfFiles([file]);
      showToast(`${toFaNum(learnedCount)} حرف یاد گرفته شد و PDF دوباره خوانده شد.`);
    }
  };

  // Draft derived metrics
  const draftBadCount = useMemo(
    () => draft.filter((r) => getDraftIssues(r, records, draft).length > 0).length,
    [draft, records]
  );

  const visibleDraft = useMemo(() => {
    const q = draftQuery.trim();
    const qDigits = digitsOnly(q);
    return draft.filter((r) => {
      const hasIssues = getDraftIssues(r, records, draft).length > 0;
      if (draftFilter === 'bad' && !hasIssues) return false;
      if (draftFilter === 'ok' && hasIssues) return false;
      if (!q) return true;
      const hay = [r.name, r.city, r.barcode, r.phone].join(' ');
      return (
        hay.includes(q) ||
        normFa(hay).toLowerCase().includes(normFa(q).toLowerCase()) ||
        (qDigits.length > 3 && digitsOnly(r.barcode).includes(qDigits))
      );
    });
  }, [draft, records, draftFilter, draftQuery]);

  const approveRows = (list: ParcelRecord[], toQueue: boolean) => {
    if (!list.length) return;
    const before: UndoSnapshot = {
      records: records.map((x) => ({ ...x })),
      queue: smsQueue.map((x) => ({ ...x })),
      draft: draft.map((x) => ({ ...x })),
    };

    const nextRecords = [...records];
    const nextQueue = [...smsQueue];
    const approvedIds = new Set<string>();
    const existingCodes = new Set(
      nextRecords.filter((x) => x.status !== 'deleted').map((x) => digitsOnly(x.barcode))
    );
    let ok = 0;

    for (const r of list) {
      const isList = getDraftIssues(r, records, draft);
      if (isList.some(isBlockingIssue)) continue;
      const c = digitsOnly(r.barcode);
      if (existingCodes.has(c)) continue;
      existingCodes.add(c);
      const rec: ParcelRecord = { ...r, barcode: c, status: 'confirmed' };
      nextRecords.unshift(rec);
      approvedIds.add(r.id);
      ok++;
      if (toQueue && !nextQueue.some((x) => digitsOnly(x.barcode) === c)) {
        nextQueue.push({
          name: rec.name,
          city: rec.city,
          barcode: c,
          phone: rec.phone || '',
        });
      }
    }

    if (ok > 0) {
      setUndoSnap(before);
      setRecords(nextRecords);
      setSmsQueue(nextQueue);
      setDraft((prev) => prev.filter((r) => !approvedIds.has(r.id)));
      setDraftSelected((prev) => {
        const next = new Set(prev);
        approvedIds.forEach((id) => next.delete(id));
        return next;
      });
    }
    showToast(
      `${toFaNum(ok)} مورد تأیید شد` +
        (list.length - ok > 0 ? `؛ ${toFaNum(list.length - ok)} مورد نیاز به اصلاح دارد.` : '.')
    );
  };

  const handleUndoApprove = () => {
    if (!undoSnap) return;
    setRecords(undoSnap.records);
    setSmsQueue(undoSnap.queue);
    setDraft(undoSnap.draft);
    setUndoSnap(null);
    showToast('آخرین تأیید برگردانده شد.');
  };

  const getDraftBatchTarget = () => {
    const picked = draft.filter((r) => draftSelected.has(r.id));
    return picked.length ? picked : visibleDraft;
  };

  const updateDraftField = (id: string, key: 'name' | 'city' | 'phone' | 'barcode', val: string) => {
    setDraft((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [key]: val, edited: true } : r))
    );
  };

  // List derived metrics & filtering
  const activeRecords = useMemo(() => records.filter((r) => r.status !== 'deleted'), [records]);
  const confirmedCount = useMemo(
    () => activeRecords.filter((r) => r.status === 'confirmed').length,
    [activeRecords]
  );
  const cityOptions = useMemo(
    () =>
      [...new Set(activeRecords.map((r) => r.city).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b, 'fa')
      ),
    [activeRecords]
  );

  const filteredRecords = useMemo(() => {
    const q = normFa(listSearch).toLowerCase();
    return records.filter((r) => {
      const matchQ =
        !q ||
        [r.name, r.city, r.barcode, r.phone].some((x) => normFa(x).toLowerCase().includes(q));
      const matchCity = !listCity || r.city === listCity;
      const matchStatus = listStatus === 'all' || r.status === listStatus;
      const matchPeriod = isRecordInPeriod(r, reportPrefs.period, reportPrefs.basis);
      return matchQ && matchCity && matchStatus && matchPeriod;
    });
  }, [records, listSearch, listCity, listStatus, reportPrefs.period, reportPrefs.basis]);

  // Report derived metrics
  const reportRecords = useMemo(
    () => activeRecords.filter((r) => isRecordInPeriod(r, reportPrefs.period, reportPrefs.basis)),
    [activeRecords, reportPrefs.period, reportPrefs.basis]
  );
  const reportGroups = useMemo(
    () => groupParcelRecords(reportRecords, reportPrefs),
    [reportRecords, reportPrefs]
  );
  const reportCityCount = useMemo(
    () => new Set(reportRecords.map((r) => r.city || 'نامشخص')).size,
    [reportRecords]
  );
  const reportConfirmedCount = useMemo(
    () => reportRecords.filter((r) => r.status === 'confirmed').length,
    [reportRecords]
  );

  // SMS queue helpers
  const queueDoneCount = useMemo(() => smsQueue.filter((x) => x.done).length, [smsQueue]);
  const visibleQueue = useMemo(
    () =>
      smsQueue.filter((x) =>
        queueFilter === 'all' ? true : queueFilter === 'done' ? Boolean(x.done) : !x.done
      ),
    [smsQueue, queueFilter]
  );
  const waitingQueue = useMemo(() => smsQueue.filter((x) => !x.done), [smsQueue]);

  const sortedChannels = useMemo(() => {
    return [...SEND_CHANNELS].sort(
      (a, b) => Number(b.id === defaultChannel) - Number(a.id === defaultChannel)
    );
  }, [defaultChannel]);

  const getQueueMessage = (x: SmsQueueItem) => x.custom ?? applySmsTemplate(smsTemplate, x);

  const enqueueRecord = (rec: ParcelRecord) => {
    setSmsQueue((prev) => {
      if (prev.some((x) => x.barcode && x.barcode === rec.barcode)) return prev;
      return [
        ...prev,
        {
          name: rec.name,
          city: rec.city,
          barcode: rec.barcode,
          phone: rec.phone || '',
        },
      ];
    });
    showToast('به صف ارسال اضافه شد.');
  };

  const handleBulkEnqueue = () => {
    const arr = filteredRecords.filter((r) => r.status === 'confirmed');
    if (!arr.length) {
      showToast('مرسوله تأییدشده‌ای در فهرست فیلترشده نیست.');
      return;
    }
    setSmsQueue((prev) => {
      const existing = new Set(prev.map((x) => x.barcode).filter(Boolean));
      const additions: SmsQueueItem[] = [];
      for (const r of arr) {
        if (!r.barcode || existing.has(r.barcode)) continue;
        existing.add(r.barcode);
        additions.push({ name: r.name, city: r.city, barcode: r.barcode, phone: r.phone || '' });
      }
      return [...prev, ...additions];
    });
    showToast(`${toFaNum(arr.length)} مرسوله تأییدشده در صف ارسال بررسی/افزوده شد.`);
  };

  const handleSendViaChannel = async (item: SmsQueueItem, channel: SendChannelId) => {
    const phone = normalizeIranMobile(item.phone);
    const text = getQueueMessage(item);
    if (!phone && (channel === 'sms' || channel === 'whatsapp' || channel === 'telegram')) {
      showToast('ابتدا شماره موبایل معتبر وارد کنید (۰۹…).');
      return;
    }
    if (channel !== 'sms') {
      await copyText(text);
    }
    const url = buildChannelUrl(channel, phone, text);
    if (url) openExternalUrl(url);
    if (channel !== 'sms' && channel !== 'whatsapp') {
      showToast('متن پیام کپی شد؛ در گفت‌وگو بچسبانید.');
    }
    setSmsQueue((prev) =>
      prev.map((x) => (x === item ? { ...x, via: channel } : x))
    );
  };

  const handleUpdateQueueItem = (
    idxInAll: number,
    key: 'name' | 'city' | 'phone' | 'barcode' | 'custom',
    val: string
  ) => {
    const target = smsQueue[idxInAll];
    if (!target) return;
    setSmsQueue((prev) => {
      if (!prev[idxInAll]) return prev;
      const next = prev.slice();
      next[idxInAll] = { ...prev[idxInAll], [key]: val };
      return next;
    });
    if (key !== 'custom' && target.barcode) {
      const targetBarcode = target.barcode;
      setRecords((recs) =>
        recs.map((r) => (r.barcode === targetBarcode ? { ...r, [key]: val } : r))
      );
    }
  };

  const handleStartFloating = async () => {
    const FQ = getFloatingQueuePlugin();
    if (!FQ) {
      setFloatOpen(true);
      showToast('پنل شناور داخل برنامه باز شد.');
      return;
    }
    try {
      const st = await FQ.checkPermission();
      if (!st.granted) {
        askConfirm(
          'برای نمایش دکمهٔ شناور روی تلگرام و واتساپ، اندروید باید اجازهٔ «نمایش روی سایر برنامه‌ها» را بگیرد. تنظیمات باز شود؟',
          'باز کردن تنظیمات',
          async () => {
            try {
              await FQ.requestPermission();
              showToast('مجوز را فعال کنید و دوباره «پنل شناور» را بزنید.');
            } catch {
              showToast('باز کردن تنظیمات ممکن نشد.');
            }
          }
        );
        return;
      }
      const items = waitingQueue.map((x) => ({
        name: x.name || '',
        city: x.city || '',
        barcode: x.barcode || '',
        phone: normalizeIranMobile(x.phone) || '',
        text: getQueueMessage(x),
      }));
      if (!items.length) {
        showToast('صف ارسال خالی است.');
        return;
      }
      await FQ.show({ items });
      showToast('دکمهٔ شناور فعال شد؛ می‌توانید به تلگرام یا واتساپ بروید.');
    } catch {
      setFloatOpen(true);
      showToast('دکمهٔ شناور اندروید در دسترس نیست؛ پنل داخل برنامه باز شد.');
    }
  };

  // Drag handler for in-app floating queue
  const onFloatPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const card = floatCardRef.current;
    if (!card) return;
    const r = card.getBoundingClientRect();
    dragRef.current = { dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onFloatPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const { dx, dy, w } = dragRef.current;
    setFloatPos({
      left: Math.max(8, Math.min(window.innerWidth - w - 8, e.clientX - dx)),
      top: Math.max(8, Math.min(window.innerHeight - 60, e.clientY - dy)),
    });
  };
  const onFloatPointerUp = () => {
    dragRef.current = null;
  };

  // Helper chips row
  const periodOptions: Array<{ v: ReportPeriod; label: string }> = [
    { v: 'all', label: 'همه' },
    { v: 'today', label: 'امروز' },
    { v: 'yesterday', label: 'دیروز' },
    { v: 'week', label: '۷ روز اخیر' },
    { v: 'month', label: 'این ماه' },
  ];

  const renderPeriodChips = () => (
    <div className="flex flex-wrap gap-1.5">
      {periodOptions.map((opt) => (
        <button
          key={opt.v}
          type="button"
          onClick={() => setReportPrefs((p) => ({ ...p, period: opt.v }))}
          className={`min-h-[36px] px-3 rounded-xl text-xs font-bold transition-all ${
            reportPrefs.period === opt.v
              ? 'gold-cta'
              : 'border border-[var(--surface-border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );

  const safeFloatIdx = Math.max(0, Math.min(floatIdx, Math.max(0, waitingQueue.length - 1)));
  const currentFloatItem = waitingQueue[safeFloatIdx] ?? null;

  return (
    <div
      dir="rtl"
      className="ambient-canvas fixed inset-0 z-50 overflow-y-auto text-[var(--ink)]"
    >
      {/* Ambient orbs consistent with Emperor Tools */}
      <div className="ambient-orb ambient-orb-1" aria-hidden="true" />
      <div className="ambient-orb ambient-orb-2" aria-hidden="true" />

      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 leather-surface border-b border-[var(--leather-border)] px-3 sm:px-5 pt-[max(0.6rem,env(safe-area-inset-top))] pb-2.5 shadow-md">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="بازگشت به منوی اصلی"
              className="min-h-[40px] px-3 rounded-xl bg-black/30 border border-[var(--accent)]/45 text-[var(--accent-hi)] text-xs font-bold inline-flex items-center gap-1 hover:bg-black/45 active:scale-95 transition-all shrink-0"
            >
              <ChevronRight className="w-4 h-4" />
              <span>بازگشت</span>
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold text-[var(--leather-text)] leading-tight truncate">
                بارکدخوان و مدیریت مرسولات
              </h1>
              <p className="text-[11px] text-[var(--leather-sub)] truncate">
                موتور PDFX · {toFaNum(activeRecords.length)} مرسوله ثبت‌شده · {toFaNum(waitingQueue.length)} در صف ارسال
                {draft.length > 0 ? ` · ${toFaNum(draft.length)} پیش‌نویس` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="تنظیمات و پشتیبان"
            title="تنظیمات و پشتیبان"
            className="w-10 h-10 rounded-xl bg-black/30 border border-[var(--accent)]/45 text-[var(--accent-hi)] flex items-center justify-center hover:bg-black/45 active:scale-95 transition-all shrink-0"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-6xl mx-auto px-3 sm:px-5 pt-3 pb-24 space-y-3">
        {/* Top Tab Navigation */}
        <nav
          aria-label="بخش‌های مرکز رسیدهای پستی"
          className="grid grid-cols-5 gap-1 p-1.5 rounded-2xl atelier-card shadow-sm sticky top-[68px] z-20"
        >
          {[
            { id: 'read' as ParcelTab, label: 'خواندن رسید', icon: FileUp, badge: draft.length },
            { id: 'list' as ParcelTab, label: 'مرسوله‌ها', icon: ClipboardList, badge: activeRecords.length },
            { id: 'report' as ParcelTab, label: 'گزارش', icon: BarChart3, badge: 0 },
            { id: 'sms' as ParcelTab, label: 'صف ارسال', icon: MessageSquareText, badge: waitingQueue.length },
            { id: 'tools' as ParcelTab, label: 'اسکن و PDF', icon: ScanBarcode, badge: 0 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[46px] px-1 rounded-xl flex flex-col sm:flex-row items-center justify-center gap-1 text-[10px] sm:text-xs font-bold transition-all ${
                  active
                    ? 'gold-cta shadow-sm'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-alt)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{tab.label}</span>
                {tab.badge > 0 && (
                  <span
                    className={`hidden md:inline-flex min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-extrabold items-center justify-center ${
                      active ? 'bg-black/20 text-[var(--accent-ink)]' : 'bg-[var(--surface-alt)] text-[var(--ink)]'
                    }`}
                  >
                    {toFaNum(tab.badge)}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* ========== TAB 1: READ & DRAFT REVIEW ========== */}
        {activeTab === 'read' && (
          <div className="motion-enter space-y-3">
            {/* Upload card */}
            <div className="atelier-card rounded-3xl p-4 sm:p-5 space-y-3">
              <input
                ref={pdfInputRef}
                type="file"
                multiple
                accept="application/pdf,.pdf"
                hidden
                onChange={handlePdfFilesChange}
              />
              <input
                ref={txtInputRef}
                type="file"
                accept=".csv,.txt,text/plain,text/csv"
                hidden
                onChange={handleTextFileChange}
              />

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold">ورود فایل رسید پستی</h2>
                  <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                    یک یا چند PDF رسید انبوه پست (موتور اختصاصی PDFX + رمزگشایی بارکد فونتی Code 128) یا فایل TXT / CSV
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={parsing}
                    onClick={() => pdfInputRef.current?.click()}
                    className="min-h-[44px] px-4 rounded-xl gold-cta text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {parsing ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileUp className="w-4 h-4" />}
                    <span>انتخاب PDF (تکی/چندتایی)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => txtInputRef.current?.click()}
                    className="min-h-[44px] px-4 rounded-xl leather-surface text-[var(--accent-hi)] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2"
                  >
                    <FileText className="w-4 h-4" />
                    <span>ورود CSV / TXT</span>
                  </button>
                </div>
              </div>

              {/* Collapsible Paste Text */}
              <details className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-alt)] p-3">
                <summary className="text-xs font-bold cursor-pointer select-none">
                  یا متن کپی‌شده از رسید PDF را بچسبانید
                </summary>
                <div className="mt-2.5 space-y-2">
                  <textarea
                    rows={4}
                    value={rawText}
                    onChange={(e) => setRawText(e.target.value)}
                    placeholder="متن رسیدها، نام گیرنده، شهر و بارکد ۲۴ رقمی را اینجا بچسبانید…"
                    className="w-full p-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] text-[var(--ink)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleParseRawText}
                      className="min-h-[40px] px-4 rounded-xl gold-cta text-xs font-bold"
                    >
                      استخراج مرسوله‌ها
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRawText('');
                        setDraft([]);
                        setDraftSelected(new Set());
                        setParseStatus('متن و پیش‌نویس پاک شدند.');
                      }}
                      className="min-h-[40px] px-4 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] text-xs font-bold"
                    >
                      پاک کردن متن
                    </button>
                  </div>
                </div>
              </details>

              {/* Status bar */}
              <div className="rounded-2xl px-3.5 py-2.5 bg-[var(--surface-alt)] border border-[var(--surface-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="leading-relaxed">{parseStatus}</span>
                <div className="flex flex-wrap items-center gap-2">
                  {pendingTeachUnk.length > 0 && loadedPdf && (
                    <button
                      type="button"
                      onClick={openGlyphTeaching}
                      className="min-h-[34px] px-3 rounded-lg bg-amber-500 text-[#1b100a] text-[11px] font-extrabold"
                    >
                      آموزش {toFaNum(pendingTeachUnk.length)} حرف ناشناخته
                    </button>
                  )}
                  {loadedPdf && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('tools')}
                      className="min-h-[34px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] text-[11px] font-bold"
                    >
                      نمایش PDF / بارکد تصویری
                    </button>
                  )}
                </div>
              </div>

              {lastLostBarcodes.length > 0 && (
                <div className="rounded-2xl p-3 border border-amber-400/60 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 text-xs space-y-1">
                  <strong className="inline-flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    <span>{toFaNum(lastLostBarcodes.length)} بارکد چاپی در لیست فونت بارکد پیدا نشد:</span>
                  </strong>
                  <div dir="ltr" className="font-mono text-[11px] break-all">
                    {lastLostBarcodes.join(' , ')}
                  </div>
                </div>
              )}
            </div>

            {/* Draft Review Section */}
            <div className="atelier-card rounded-3xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm sm:text-base font-extrabold">
                  پیش‌نمایش و بررسی قبل از ثبت ({toFaNum(draft.length)})
                </h3>
                {undoSnap && (
                  <button
                    type="button"
                    onClick={handleUndoApprove}
                    className="min-h-[36px] px-3 rounded-xl border border-[var(--accent)]/60 bg-[var(--surface-alt)] text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span>برگرداندن آخرین تأیید</span>
                  </button>
                )}
              </div>

              {draft.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--surface-border)] bg-[var(--surface-alt)] py-8 px-4 text-center text-xs text-[var(--ink-muted)] space-y-2">
                  <Layers className="w-8 h-8 mx-auto opacity-50" />
                  <p>رسیدی برای بررسی نیست. یک فایل PDF، TXT/CSV یا متن رسید را وارد کنید.</p>
                </div>
              ) : (
                <>
                  {/* Filter, search & bulk actions toolbar */}
                  <div className="rounded-2xl bg-[var(--surface-alt)] border border-[var(--surface-border)] p-3 space-y-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: 'all' as const, label: 'همه', count: draft.length },
                        { id: 'ok' as const, label: 'آماده', count: draft.length - draftBadCount },
                        { id: 'bad' as const, label: 'نیاز به بررسی', count: draftBadCount },
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => {
                            setDraftFilter(f.id);
                            setDraftSelected(new Set());
                          }}
                          className={`min-h-[36px] px-3 rounded-xl text-xs font-bold ${
                            draftFilter === f.id
                              ? 'gold-cta'
                              : 'border border-[var(--surface-border)] bg-[var(--surface)] text-[var(--ink-muted)]'
                          }`}
                        >
                          {f.label} ({toFaNum(f.count)})
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-2 items-center">
                      <div className="relative flex-1 min-w-[200px]">
                        <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={draftQuery}
                          onChange={(e) => {
                            setDraftQuery(e.target.value);
                            setDraftSelected(new Set());
                          }}
                          placeholder="جست‌وجوی نام، شهر، بارکد…"
                          className="w-full min-h-[40px] pr-3 pl-9 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] text-xs"
                        />
                      </div>
                      {Boolean(getBarcodeDetectorCtor()) && (
                        <>
                          <input
                            ref={draftScanRef}
                            type="file"
                            accept="image/*"
                            capture="environment"
                            hidden
                            onChange={handleDraftImageSearch}
                          />
                          <button
                            type="button"
                            onClick={() => draftScanRef.current?.click()}
                            className="min-h-[40px] px-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] text-xs font-bold inline-flex items-center gap-1.5"
                          >
                            <ScanBarcode className="w-4 h-4" />
                            <span>اسکن بارکد</span>
                          </button>
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          className="w-4 h-4 accent-[var(--accent)]"
                          checked={
                            visibleDraft.length > 0 &&
                            visibleDraft.every((r) => draftSelected.has(r.id))
                          }
                          onChange={(e) => {
                            if (e.target.checked) {
                              setDraftSelected(new Set(visibleDraft.map((r) => r.id)));
                            } else {
                              setDraftSelected(new Set());
                            }
                          }}
                        />
                        <span>انتخاب همه ({toFaNum(draftSelected.size)} انتخاب‌شده)</span>
                      </label>
                      <span className="text-[11px] text-[var(--ink-muted)]">
                        اگر موردی انتخاب نشده باشد، عملیات روی همه موارد نمایش‌داده‌شده اعمال می‌شود.
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => approveRows(getDraftBatchTarget(), false)}
                        className="min-h-[38px] px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>تأیید گروهی</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => approveRows(getDraftBatchTarget(), true)}
                        className="min-h-[38px] px-3 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold inline-flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>تأیید و صف ارسال</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const t = getDraftBatchTarget()
                            .map((r) => [r.name, r.city, r.phone || '', r.barcode].join('\t'))
                            .join('\n');
                          await copyText(t);
                          showToast('کپی شد.');
                        }}
                        className="min-h-[38px] px-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] text-xs font-bold"
                      >
                        کپی جدول
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          downloadTextFile(
                            'رسیدها.csv',
                            buildDraftCsv(getDraftBatchTarget()),
                            'text/csv;charset=utf-8'
                          );
                          showToast('فایل CSV آماده شد.');
                        }}
                        className="min-h-[38px] px-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] text-xs font-bold"
                      >
                        خروجی CSV
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const target = getDraftBatchTarget();
                          if (!target.length) return;
                          askConfirm(
                            `${toFaNum(target.length)} ردیف از پیش‌نویس حذف شود؟`,
                            'حذف',
                            () => {
                              const ids = new Set(target.map((x) => x.id));
                              setDraft((prev) => prev.filter((r) => !ids.has(r.id)));
                              setDraftSelected(new Set());
                              showToast('ردیف‌ها حذف شدند.');
                            }
                          );
                        }}
                        className="min-h-[38px] px-3 rounded-xl border border-red-400/50 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 text-xs font-bold"
                      >
                        حذف
                      </button>
                    </div>
                  </div>

                  {/* Draft Cards */}
                  <div className="space-y-2.5">
                    {visibleDraft.map((r) => {
                      const rowIssues = getDraftIssues(r, records, draft);
                      const hasIssue = rowIssues.length > 0;
                      const checked = draftSelected.has(r.id);

                      return (
                        <article
                          key={r.id}
                          className={`rounded-2xl border p-3 flex gap-2.5 bg-[var(--surface)] transition-colors ${
                            hasIssue
                              ? 'border-amber-500/70 border-r-4 border-r-amber-500'
                              : 'border-[var(--surface-border)] border-r-4 border-r-emerald-600'
                          }`}
                        >
                          <input
                            type="checkbox"
                            aria-label="انتخاب ردیف"
                            checked={checked}
                            onChange={(e) => {
                              setDraftSelected((prev) => {
                                const next = new Set(prev);
                                if (e.target.checked) next.add(r.id);
                                else next.delete(r.id);
                                return next;
                              });
                            }}
                            className="w-5 h-5 mt-1 accent-[var(--accent)] shrink-0"
                          />
                          <div className="flex-1 min-w-0 space-y-2">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <input
                                type="text"
                                aria-label="نام"
                                placeholder="نام مشتری"
                                value={r.name}
                                onChange={(e) => updateDraftField(r.id, 'name', e.target.value)}
                                className="min-h-[40px] px-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs font-semibold"
                              />
                              <input
                                type="text"
                                aria-label="شهر"
                                placeholder="شهر"
                                value={r.city}
                                onChange={(e) => updateDraftField(r.id, 'city', e.target.value)}
                                className="min-h-[40px] px-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs"
                              />
                              <input
                                type="tel"
                                dir="ltr"
                                aria-label="موبایل"
                                placeholder="09xxxxxxxxx"
                                value={r.phone}
                                onChange={(e) => updateDraftField(r.id, 'phone', e.target.value)}
                                className="min-h-[40px] px-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs font-mono"
                              />
                            </div>
                            <input
                              type="text"
                              dir="ltr"
                              inputMode="numeric"
                              aria-label="بارکد ۲۴ رقمی"
                              placeholder="بارکد ۲۴ رقمی"
                              value={r.barcode}
                              onChange={(e) => updateDraftField(r.id, 'barcode', e.target.value)}
                              className="w-full min-h-[40px] px-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs font-mono font-bold tracking-wide"
                            />
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span
                                className={`text-[11px] font-bold ${
                                  hasIssue
                                    ? 'text-amber-700 dark:text-amber-400'
                                    : 'text-emerald-700 dark:text-emerald-400'
                                }`}
                              >
                                {hasIssue ? `⚠ ${rowIssues.join('، ')}` : '✔ آماده تأیید'}
                                {r.postDate ? ` · تاریخ رسید: ${toFaNum(r.postDate)}` : ''}
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => approveRows([r], false)}
                                  className="min-h-[34px] px-3 rounded-lg bg-emerald-700 text-white text-[11px] font-bold"
                                >
                                  تأیید
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await copyText(digitsOnly(r.barcode));
                                    showToast('بارکد کپی شد؛ سامانه رهگیری باز می‌شود.');
                                    openExternalUrl('https://tracking.post.ir/');
                                  }}
                                  className="min-h-[34px] px-2.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-alt)] text-[11px] font-bold inline-flex items-center gap-1"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  <span>رهگیری</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await copyText(formatRecordText(r));
                                    showToast('کپی شد.');
                                  }}
                                  className="min-h-[34px] px-2.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-alt)] text-[11px] font-bold"
                                >
                                  کپی
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDraft((prev) => prev.filter((x) => x.id !== r.id));
                                    setDraftSelected((prev) => {
                                      const next = new Set(prev);
                                      next.delete(r.id);
                                      return next;
                                    });
                                  }}
                                  className="min-h-[34px] px-2.5 rounded-lg border border-red-400/40 text-red-600 dark:text-red-400 text-[11px] font-bold"
                                >
                                  حذف
                                </button>
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* ========== TAB 2: SHIPMENTS LIST ========== */}
        {activeTab === 'list' && (
          <div className="motion-enter space-y-3">
            {/* Summary KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { label: 'کل مرسوله‌ها', value: activeRecords.length },
                { label: 'تأییدشده', value: confirmedCount },
                { label: 'در انتظار', value: activeRecords.length - confirmedCount },
                { label: 'تعداد شهرها', value: cityOptions.length },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="atelier-card rounded-2xl p-3 text-center"
                >
                  <strong className="block text-xl font-extrabold atelier-accent-text tabular-nums">
                    {toFaNum(stat.value)}
                  </strong>
                  <span className="text-[11px] text-[var(--ink-muted)] font-semibold">
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>

            <div className="atelier-card rounded-3xl p-4 space-y-3">
              {renderPeriodChips()}

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="relative sm:col-span-6">
                  <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={listSearch}
                    onChange={(e) => setListSearch(e.target.value)}
                    placeholder="جست‌وجوی نام، بارکد، شهر یا موبایل…"
                    className="w-full min-h-[42px] pr-3 pl-9 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs"
                  />
                </div>
                <select
                  aria-label="فیلتر شهر"
                  value={listCity}
                  onChange={(e) => setListCity(e.target.value)}
                  className="sm:col-span-3 min-h-[42px] px-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs font-semibold"
                >
                  <option value="">همه شهرها</option>
                  {cityOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="فیلتر وضعیت"
                  value={listStatus}
                  onChange={(e) =>
                    setListStatus(e.target.value as 'all' | 'confirmed' | 'pending' | 'deleted')
                  }
                  className="sm:col-span-3 min-h-[42px] px-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs font-semibold"
                >
                  <option value="all">همه وضعیت‌ها</option>
                  <option value="confirmed">تأییدشده</option>
                  <option value="pending">در انتظار تأیید</option>
                  <option value="deleted">حذف‌شده</option>
                </select>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await copyText(filteredRecords.map(formatRecordText).join('\n\n'));
                    showToast('فهرست فیلترشده کپی شد.');
                  }}
                  className="min-h-[40px] px-3.5 rounded-xl gold-cta text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>کپی فهرست فیلترشده</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    downloadTextFile(
                      'مرسوله‌ها.csv',
                      buildRecordsCsv(filteredRecords),
                      'text/csv;charset=utf-8'
                    );
                    showToast('خروجی CSV آماده شد.');
                  }}
                  className="min-h-[40px] px-3.5 rounded-xl leather-surface text-[var(--accent-hi)] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>خروجی CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleBulkEnqueue}
                  className="min-h-[40px] px-3.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <MessageSquareText className="w-3.5 h-3.5" />
                  <span>افزودن تأییدشده‌ها به صف ارسال</span>
                </button>
              </div>

              <div className="space-y-2">
                {filteredRecords.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[var(--surface-border)] bg-[var(--surface-alt)] py-8 text-center text-xs text-[var(--ink-muted)]">
                    موردی با این فیلتر پیدا نشد.
                  </div>
                ) : (
                  filteredRecords.map((r) => (
                    <div
                      key={r.id}
                      className={`rounded-2xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-[var(--surface)] ${
                        r.status === 'deleted'
                          ? 'opacity-70 border-red-400/50'
                          : r.status === 'confirmed'
                          ? 'border-[var(--surface-border)] border-r-4 border-r-emerald-600'
                          : 'border-[var(--surface-border)] border-r-4 border-r-amber-500'
                      }`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <strong className="text-sm font-bold block truncate">
                          {r.name || 'نام ثبت نشده'} — {r.city || 'شهر نامشخص'}
                        </strong>
                        <div className="text-[11px] text-[var(--ink-muted)] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <code dir="ltr" className="font-mono font-bold text-[var(--ink)]">
                            {r.barcode}
                          </code>
                          <span>·</span>
                          <span>
                            {r.status === 'confirmed'
                              ? 'تأییدشده'
                              : r.status === 'deleted'
                              ? 'حذف‌شده'
                              : 'در انتظار تأیید'}
                          </span>
                          <span>·</span>
                          <span>{getDayKey(getRecordDate(r, reportPrefs.basis))[1]}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            await copyText(formatRecordText(r));
                            showToast('کپی شد.');
                          }}
                          className="min-h-[34px] px-2.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-alt)] text-[11px] font-bold"
                        >
                          کپی
                        </button>
                        {r.status !== 'deleted' ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setRecords((prev) =>
                                  prev.map((x) =>
                                    x.id === r.id
                                      ? {
                                          ...x,
                                          status: x.status === 'confirmed' ? 'pending' : 'confirmed',
                                        }
                                      : x
                                  )
                                )
                              }
                              className="min-h-[34px] px-2.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-alt)] text-[11px] font-bold"
                            >
                              {r.status === 'confirmed' ? 'لغو تأیید' : 'تأیید'}
                            </button>
                            <button
                              type="button"
                              onClick={() => enqueueRecord(r)}
                              className="min-h-[34px] px-2.5 rounded-lg gold-cta text-[11px] font-bold"
                            >
                              ارسال پیام
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setRecords((prev) =>
                                  prev.map((x) => (x.id === r.id ? { ...x, status: 'deleted' } : x))
                                )
                              }
                              className="min-h-[34px] px-2.5 rounded-lg border border-red-400/40 text-red-600 dark:text-red-400 text-[11px] font-bold"
                            >
                              حذف
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setRecords((prev) =>
                                prev.map((x) => (x.id === r.id ? { ...x, status: 'pending' } : x))
                              )
                            }
                            className="min-h-[34px] px-3 rounded-lg bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>بازگردانی</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* ========== TAB 3: REPORT & EXPORTS ========== */}
        {activeTab === 'report' && (
          <div className="motion-enter space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { label: 'کل', value: reportRecords.length },
                { label: 'تأیید', value: reportConfirmedCount },
                { label: 'در انتظار', value: reportRecords.length - reportConfirmedCount },
                { label: 'شهرها', value: reportCityCount },
              ].map((s) => (
                <div key={s.label} className="atelier-card rounded-2xl p-3 text-center">
                  <strong className="block text-xl font-extrabold atelier-accent-text tabular-nums">
                    {toFaNum(s.value)}
                  </strong>
                  <span className="text-[11px] text-[var(--ink-muted)] font-semibold">{s.label}</span>
                </div>
              ))}
            </div>

            <div className="atelier-card rounded-3xl p-4 space-y-3">
              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-[var(--ink-muted)]">دسته‌بندی بر اساس</span>
                <div className="flex flex-wrap gap-1.5">
                  {([
                    { v: 'day', label: 'روز' },
                    { v: 'month', label: 'ماه' },
                    { v: 'city', label: 'شهر' },
                    { v: 'status', label: 'وضعیت' },
                  ] as Array<{ v: ReportGroupMode; label: string }>).map((o) => (
                    <button
                      key={o.v}
                      type="button"
                      onClick={() => setReportPrefs((p) => ({ ...p, group: o.v }))}
                      className={`min-h-[36px] px-3 rounded-xl text-xs font-bold ${
                        reportPrefs.group === o.v
                          ? 'gold-cta'
                          : 'border border-[var(--surface-border)] bg-[var(--surface-alt)] text-[var(--ink-muted)]'
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-[var(--ink-muted)]">تاریخ بر اساس</span>
                <div className="flex flex-wrap gap-1.5">
                  {([
                    { v: 'receipt', label: 'تاریخ رسید' },
                    { v: 'reg', label: 'تاریخ ثبت' },
                  ] as Array<{ v: ReportBasis; label: string }>).map((o) => (
                    <button
                      key={o.v}
                      type="button"
                      onClick={() => setReportPrefs((p) => ({ ...p, basis: o.v }))}
                      className={`min-h-[36px] px-3 rounded-xl text-xs font-bold ${
                        reportPrefs.basis === o.v
                          ? 'gold-cta'
                          : 'border border-[var(--surface-border)] bg-[var(--surface-alt)] text-[var(--ink-muted)]'
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-[var(--ink-muted)]">بازه زمانی</span>
                {renderPeriodChips()}
              </div>

              <div className="space-y-2 pt-2">
                {reportGroups.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[var(--surface-border)] bg-[var(--surface-alt)] py-8 text-center text-xs text-[var(--ink-muted)]">
                    در این بازه داده‌ای ثبت نشده است.
                  </div>
                ) : (
                  reportGroups.map((g, i) => (
                    <details
                      key={g.k || i}
                      open={i < 2}
                      className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-alt)] overflow-hidden"
                    >
                      <summary className="px-3.5 py-3 text-xs sm:text-sm font-bold cursor-pointer flex flex-wrap items-center justify-between gap-2">
                        <span>{g.l}</span>
                        <span className="text-[11px] font-semibold text-[var(--ink-muted)]">
                          {toFaNum(g.rows.length)} مرسوله ·{' '}
                          {toFaNum(g.rows.filter((r) => r.status === 'confirmed').length)} تأییدشده
                        </span>
                      </summary>
                      <div className="px-3.5 pb-3 pt-1 bg-[var(--surface)] border-t border-[var(--surface-border)] space-y-2">
                        {g.rows.map((r) => (
                          <div
                            key={r.id}
                            className="flex flex-wrap items-center justify-between gap-2 text-xs py-1.5 border-b border-[var(--surface-border)] last:border-0"
                          >
                            <span className="font-semibold">
                              {r.name || 'بدون نام'} — {r.city || 'نامشخص'}
                            </span>
                            <code dir="ltr" className="font-mono text-[11px] text-[var(--ink-muted)]">
                              {r.barcode}
                            </code>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={async () => {
                            await copyText(formatGroupText(g));
                            showToast('این گروه کپی شد.');
                          }}
                          className="min-h-[34px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-alt)] text-[11px] font-bold"
                        >
                          کپی این گروه
                        </button>
                      </div>
                    </details>
                  ))
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={async () => {
                    await copyText(formatReportText(reportGroups));
                    showToast('گزارش کلی کپی شد.');
                  }}
                  className="min-h-[42px] px-4 rounded-xl gold-cta text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Copy className="w-4 h-4" />
                  <span>کپی گزارش کلی</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    downloadTextFile(
                      'گزارش-رسیدها.txt',
                      formatReportText(reportGroups),
                      'text/plain;charset=utf-8'
                    );
                    showToast('گزارش متنی دانلود شد.');
                  }}
                  className="min-h-[42px] px-4 rounded-xl leather-surface text-[var(--accent-hi)] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>دانلود گزارش متنی</span>
                </button>
              </div>
            </div>

            {/* SMS Template Editor */}
            <div className="atelier-card rounded-3xl p-4 space-y-2.5">
              <h3 className="text-sm font-extrabold">قالب پیام به مشتری</h3>
              <p className="text-[11px] text-[var(--ink-muted)]">
                از <code dir="ltr">{'{name}'}</code> برای نام مشتری و <code dir="ltr">{'{barcode}'}</code> برای شماره مرسوله استفاده کنید.
              </p>
              <textarea
                rows={3}
                value={smsTemplate}
                onChange={(e) => setSmsTemplate(e.target.value)}
                className="w-full p-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-sm"
              />
              <button
                type="button"
                onClick={() => {
                  saveStr(PARCEL_KEYS.template, smsTemplate);
                  showToast('قالب پیام ذخیره شد.');
                }}
                className="min-h-[40px] px-4 rounded-xl leather-surface text-[var(--accent-hi)] text-xs font-bold"
              >
                ذخیره قالب پیام
              </button>
            </div>
          </div>
        )}

        {/* ========== TAB 4: SMS & MESSENGER QUEUE ========== */}
        {activeTab === 'sms' && (
          <div className="motion-enter atelier-card rounded-3xl p-4 space-y-3">
            <div>
              <h2 className="text-base font-extrabold">صف ارسال پیام به مشتریان</h2>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                همه فیلدها و متن هر نفر قابل ویرایش است. واتساپ و پیامک با متن آماده باز می‌شوند؛ در بقیه متن کپی می‌شود.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'wait' as const, label: 'در انتظار', count: smsQueue.length - queueDoneCount },
                { id: 'done' as const, label: 'ارسال‌شده', count: queueDoneCount },
                { id: 'all' as const, label: 'همه', count: smsQueue.length },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setQueueFilter(f.id)}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-bold ${
                    queueFilter === f.id
                      ? 'gold-cta'
                      : 'border border-[var(--surface-border)] bg-[var(--surface-alt)] text-[var(--ink-muted)]'
                  }`}
                >
                  {f.label} ({toFaNum(f.count)})
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setSmsQueue((prev) => [{ name: '', city: '', phone: '', barcode: '' }, ...prev]);
                  setQueueFilter('wait');
                }}
                className="min-h-[38px] px-3 rounded-xl leather-surface text-[var(--accent-hi)] text-xs font-bold inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>گیرنده دستی</span>
              </button>
              <button
                type="button"
                onClick={handleStartFloating}
                className="min-h-[38px] px-3 rounded-xl border border-[var(--accent)]/60 bg-[var(--surface-alt)] text-xs font-bold"
              >
                پنل شناور
              </button>
            </div>

            {visibleQueue.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--surface-border)] bg-[var(--surface-alt)] py-8 text-center text-xs text-[var(--ink-muted)]">
                موردی در این بخش نیست. مرسوله‌ها را از فهرست اضافه کنید یا گیرنده دستی بسازید.
              </div>
            ) : (
              <div className="space-y-3">
                {visibleQueue.map((item) => {
                  const realIdx = smsQueue.indexOf(item);
                  return (
                    <article
                      key={`${item.barcode}-${realIdx}`}
                      className="rounded-2xl border border-[var(--surface-border)] border-r-4 border-r-[var(--accent)] bg-[var(--surface)] p-3 space-y-2.5"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                        <label className="text-[11px] text-[var(--ink-muted)] space-y-1">
                          <span>نام</span>
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) => handleUpdateQueueItem(realIdx, 'name', e.target.value)}
                            className="w-full min-h-[38px] px-2.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-[var(--ink)] text-xs"
                          />
                        </label>
                        <label className="text-[11px] text-[var(--ink-muted)] space-y-1">
                          <span>شهر</span>
                          <input
                            type="text"
                            value={item.city}
                            onChange={(e) => handleUpdateQueueItem(realIdx, 'city', e.target.value)}
                            className="w-full min-h-[38px] px-2.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-[var(--ink)] text-xs"
                          />
                        </label>
                        <label className="text-[11px] text-[var(--ink-muted)] space-y-1">
                          <span>موبایل</span>
                          <input
                            type="tel"
                            dir="ltr"
                            value={item.phone}
                            onChange={(e) => handleUpdateQueueItem(realIdx, 'phone', e.target.value)}
                            placeholder="09xxxxxxxxx"
                            className="w-full min-h-[38px] px-2.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-[var(--ink)] text-xs font-mono"
                          />
                        </label>
                        <label className="text-[11px] text-[var(--ink-muted)] space-y-1">
                          <span>بارکد</span>
                          <input
                            type="text"
                            dir="ltr"
                            value={item.barcode}
                            onChange={(e) =>
                              handleUpdateQueueItem(realIdx, 'barcode', e.target.value)
                            }
                            className="w-full min-h-[38px] px-2.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-[var(--ink)] text-xs font-mono"
                          />
                        </label>
                      </div>

                      <label className="block text-[11px] text-[var(--ink-muted)] space-y-1">
                        <span>متن پیام</span>
                        <textarea
                          rows={3}
                          value={getQueueMessage(item)}
                          onChange={(e) => handleUpdateQueueItem(realIdx, 'custom', e.target.value)}
                          className="w-full p-2.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-[var(--ink)] text-xs leading-relaxed"
                        />
                      </label>

                      <div className="flex flex-wrap gap-1.5">
                        {sortedChannels.map((ch) => (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => handleSendViaChannel(item, ch.id)}
                            className="min-h-[36px] px-2.5 rounded-xl text-white text-[11px] font-bold flex-1 min-w-[68px] transition-opacity hover:opacity-90"
                            style={{ backgroundColor: ch.color }}
                          >
                            {ch.id === defaultChannel ? '★ ' : ''}
                            {ch.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={async () => {
                              const p = normalizeIranMobile(item.phone);
                              if (!p) return showToast('شماره معتبر وارد نشده است.');
                              await copyText(p);
                              showToast('شماره کپی شد.');
                            }}
                            className="min-h-[34px] px-2.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-alt)] text-[11px] font-bold"
                          >
                            کپی شماره
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await copyText(getQueueMessage(item));
                              showToast('متن پیام کپی شد.');
                            }}
                            className="min-h-[34px] px-2.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-alt)] text-[11px] font-bold"
                          >
                            کپی متن
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setSmsQueue((prev) =>
                                prev.map((x, idx) =>
                                  idx === realIdx ? { ...x, custom: undefined } : x
                                )
                              )
                            }
                            className="min-h-[34px] px-2.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-alt)] text-[11px] font-bold"
                          >
                            متن قالب
                          </button>
                          <button
                            type="button"
                            disabled={realIdx <= 0}
                            onClick={() => {
                              if (realIdx <= 0) return;
                              setSmsQueue((prev) => {
                                const next = prev.slice();
                                [next[realIdx - 1], next[realIdx]] = [next[realIdx], next[realIdx - 1]];
                                return next;
                              });
                            }}
                            className="min-h-[34px] px-2.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-alt)] text-[11px] font-bold disabled:opacity-40 inline-flex items-center gap-0.5"
                          >
                            <ArrowUp className="w-3 h-3" />
                            <span>بالا</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setSmsQueue((prev) =>
                                prev.map((x, idx) =>
                                  idx === realIdx ? { ...x, done: !x.done } : x
                                )
                              )
                            }
                            className="min-h-[34px] px-2.5 rounded-lg bg-emerald-700 text-white text-[11px] font-bold"
                          >
                            {item.done ? 'برگشت به صف' : '✓ ارسال شد'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              askConfirm('این مورد از صف ارسال حذف شود؟', 'حذف', () => {
                                setSmsQueue((prev) => prev.filter((_, idx) => idx !== realIdx));
                              })
                            }
                            className="min-h-[34px] px-2.5 rounded-lg border border-red-400/40 text-red-600 dark:text-red-400 text-[11px] font-bold"
                          >
                            حذف
                          </button>
                        </div>

                        {item.via && (
                          <span className="text-[10px] text-[var(--ink-muted)]">
                            آخرین ارسال از{' '}
                            {SEND_CHANNELS.find((c) => c.id === item.via)?.label || item.via}
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {smsQueue.length > 0 && (
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    askConfirm('کل صف پیامک پاک شود؟', 'پاک شود', () => {
                      setSmsQueue([]);
                      showToast('صف ارسال پاک شد.');
                    })
                  }
                  className="min-h-[38px] px-4 rounded-xl border border-red-400/50 text-red-600 dark:text-red-400 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>پاک کردن صف</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* ========== TAB 5: CAMERA/IMAGE SCANNER & PDFX INSPECTOR ========== */}
        {activeTab === 'tools' && (
          <div className="motion-enter">
            <PdfxInspectorTab
              loadedPdf={loadedPdf}
              onToast={showToast}
              onLoadPdfForInspect={handleLoadPdfForInspect}
              onAddBarcodeToDraft={(code, source) => {
                setDraft((prev) => [
                  {
                    id: uidParcel(),
                    name: '',
                    city: '',
                    phone: '',
                    barcode: code,
                    status: 'pending',
                    source,
                    date: new Date().toISOString(),
                  },
                  ...prev,
                ]);
                setActiveTab('read');
                showToast('بارکد به پیش‌نویس اضافه شد.');
              }}
              onSearchBarcodeInList={(code) => {
                setListSearch(code);
                setListStatus('all');
                setActiveTab('list');
              }}
            />
          </div>
        )}
      </main>

      {/* In-app draggable Floating Queue Panel */}
      {floatOpen && (
        <div
          ref={floatCardRef}
          style={
            floatPos
              ? { left: floatPos.left, top: floatPos.top }
              : { left: 12, bottom: 16 }
          }
          className={`fixed z-[60] ${
            floatMinimized ? 'w-[240px]' : 'w-[min(340px,calc(100vw-24px))]'
          } max-h-[75vh] overflow-auto rounded-2xl atelier-card border-2 border-[var(--accent)] shadow-2xl`}
        >
          <div
            onPointerDown={onFloatPointerDown}
            onPointerMove={onFloatPointerMove}
            onPointerUp={onFloatPointerUp}
            className="leather-surface px-3 py-2 flex items-center justify-between gap-2 cursor-move select-none touch-none"
          >
            <strong className="text-xs text-[var(--accent-hi)] flex-1">
              {currentFloatItem
                ? `${toFaNum(safeFloatIdx + 1)} از ${toFaNum(waitingQueue.length)}`
                : 'صف خالی است'}
            </strong>
            <button
              type="button"
              onClick={() => setFloatMinimized((v) => !v)}
              className="px-2 py-1 rounded-lg bg-black/30 text-[10px] font-bold text-[var(--leather-text)]"
            >
              {floatMinimized ? 'بزرگ' : 'کوچک'}
            </button>
            <button
              type="button"
              onClick={() => setFloatOpen(false)}
              className="px-2 py-1 rounded-lg bg-black/30 text-[10px] font-bold text-[var(--leather-text)]"
            >
              بستن
            </button>
          </div>
          {!floatMinimized && currentFloatItem && (
            <div className="p-3 space-y-2 text-xs">
              <p className="font-bold">
                {currentFloatItem.name || 'بدون نام'} {currentFloatItem.city}
              </p>
              <input
                type="tel"
                dir="ltr"
                placeholder="09…"
                value={currentFloatItem.phone}
                onChange={(e) => {
                  const realIdx = smsQueue.indexOf(currentFloatItem);
                  handleUpdateQueueItem(realIdx, 'phone', e.target.value);
                }}
                className="w-full min-h-[38px] px-2.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] font-mono"
              />
              <div className="flex flex-wrap gap-1">
                {sortedChannels.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => handleSendViaChannel(currentFloatItem, ch.id)}
                    className="min-h-[32px] px-2 rounded-lg text-white text-[10px] font-bold flex-1 min-w-[60px]"
                    style={{ backgroundColor: ch.color }}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setFloatIdx((i) => Math.max(0, i - 1))}
                  className="min-h-[32px] px-2.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-alt)] font-bold"
                >
                  قبلی
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFloatIdx((i) => Math.min(Math.max(0, waitingQueue.length - 1), i + 1))
                  }
                  className="min-h-[32px] px-2.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-alt)] font-bold"
                >
                  بعدی
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const realIdx = smsQueue.indexOf(currentFloatItem);
                    setSmsQueue((prev) =>
                      prev.map((x, idx) => (idx === realIdx ? { ...x, done: true } : x))
                    );
                  }}
                  className="min-h-[32px] px-2.5 rounded-lg bg-emerald-700 text-white font-bold flex-1"
                >
                  ✓ ارسال شد
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Unknown Glyph Teaching Modal */}
      {(teachLoading || teachItems) && (
        <div className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="atelier-card rounded-3xl w-full max-w-lg max-h-[88vh] overflow-y-auto p-4 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--surface-border)]">
              <h3 className="text-sm font-extrabold">آموزش حروف ناشناخته (PDFX)</h3>
              <button
                type="button"
                onClick={() => setTeachItems(null)}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[var(--surface-alt)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              کادر قرمز را ببینید و فقط حرفی را که با علامت «؟» نشان داده شده بنویسید (مثلاً ک). یک بار یاد می‌گیرد و دفعات بعد خودکار تشخیص می‌دهد.
            </p>
            {teachLoading ? (
              <div className="py-6 text-center text-xs flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>در حال برش تصویر حروف از PDF…</span>
              </div>
            ) : (
              <div className="space-y-3">
                {teachItems?.map((item, idx) => (
                  <div
                    key={item.sig}
                    className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-alt)] p-3 space-y-2"
                  >
                    <div className="text-xs font-bold">
                      {item.name || '—'} — {item.city || '—'}{' '}
                      <span className="text-[var(--ink-muted)]">({toFaNum(item.n)} بار)</span>
                    </div>
                    {item.cropUrl && (
                      <img
                        src={item.cropUrl}
                        alt="حرف ناشناخته"
                        className="max-w-full rounded-lg border border-[var(--surface-border)] bg-white"
                      />
                    )}
                    <input
                      type="text"
                      maxLength={3}
                      placeholder="حرف"
                      value={item.value}
                      onChange={(e) => {
                        const v = e.target.value;
                        setTeachItems((prev) =>
                          prev ? prev.map((x, i) => (i === idx ? { ...x, value: v } : x)) : prev
                        );
                      }}
                      className="w-24 min-h-[42px] text-center text-lg font-bold rounded-xl border border-[var(--surface-border)] bg-[var(--surface)]"
                    />
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={saveLearnedGlyphsAndReread}
                className="flex-1 min-h-[42px] rounded-xl gold-cta text-xs font-bold"
              >
                ✔ یاد بگیر و دوباره بخوان
              </button>
              <button
                type="button"
                onClick={() => setTeachItems(null)}
                className="min-h-[42px] px-4 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs font-bold"
              >
                رد کردن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settings & Backup Modal */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSettingsOpen(false);
          }}
        >
          <div className="atelier-card rounded-3xl w-full max-w-lg max-h-[88vh] overflow-y-auto p-4 sm:p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--surface-border)]">
              <h2 className="text-base font-extrabold">تنظیمات و پشتیبان مرسولات</h2>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="min-h-[34px] px-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs font-bold"
              >
                بستن
              </button>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-extrabold atelier-accent-text">پیام به مشتری</h3>
              <textarea
                rows={3}
                value={smsTemplate}
                onChange={(e) => setSmsTemplate(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold">کانال پیش‌فرض ارسال</span>
                <select
                  value={defaultChannel}
                  onChange={(e) => {
                    setDefaultChannel(e.target.value);
                    saveStr(PARCEL_KEYS.channel, e.target.value);
                    showToast('کانال پیش‌فرض ذخیره شد.');
                  }}
                  className="min-h-[38px] px-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs font-semibold"
                >
                  <option value="">بدون پیش‌فرض</option>
                  {SEND_CHANNELS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => {
                  saveStr(PARCEL_KEYS.template, smsTemplate);
                  showToast('متن پیام ذخیره شد.');
                }}
                className="w-full min-h-[40px] rounded-xl gold-cta text-xs font-bold"
              >
                ذخیره متن پیام
              </button>
            </div>

            <div className="space-y-2 pt-2 border-t border-[var(--surface-border)]">
              <h3 className="text-xs font-extrabold atelier-accent-text">دکمه شناور اندروید</h3>
              <p className="text-xs text-[var(--ink-muted)]">{fqStatusText}</p>
              <button
                type="button"
                onClick={async () => {
                  const FQ = getFloatingQueuePlugin();
                  if (!FQ) {
                    showToast(fqStatusText);
                    return;
                  }
                  const st = await FQ.checkPermission();
                  if (st.granted) {
                    showToast('مجوز فعال است. از «صف ارسال ← پنل شناور» استفاده کنید.');
                    return;
                  }
                  askConfirm(
                    'صفحه تنظیمات «نمایش روی سایر برنامه‌ها» در اندروید باز شود؟',
                    'باز کردن تنظیمات',
                    async () => {
                      try {
                        await FQ.requestPermission();
                      } catch {
                        showToast('باز کردن تنظیمات ممکن نشد.');
                      }
                    }
                  );
                }}
                className="w-full min-h-[40px] rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs font-bold"
              >
                بررسی / درخواست مجوز دکمه شناور
              </button>
            </div>

            <div className="space-y-2 pt-2 border-t border-[var(--surface-border)]">
              <h3 className="text-xs font-extrabold atelier-accent-text">
                حروف یادگرفته‌شده PDFX ({toFaNum(PDFX.learnedCount())})
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await copyText(PDFX.dump());
                    showToast('حروف یادگرفته‌شده کپی شد.');
                  }}
                  className="min-h-[38px] rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs font-bold"
                >
                  کپی حروف
                </button>
                <button
                  type="button"
                  onClick={() => setGlyphImportOpen((v) => !v)}
                  className="min-h-[38px] rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs font-bold"
                >
                  وارد کردن حروف
                </button>
              </div>
              {glyphImportOpen && (
                <div className="space-y-2 pt-1">
                  <textarea
                    rows={2}
                    dir="ltr"
                    value={glyphImportText}
                    onChange={(e) => setGlyphImportText(e.target.value)}
                    placeholder='{"sig":"ک"}'
                    className="w-full p-2 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        const count = PDFX.load(glyphImportText);
                        setGlyphImportText('');
                        setGlyphImportOpen(false);
                        showToast(`${toFaNum(count)} حرف در حافظه است.`);
                      } catch {
                        showToast('متن حروف معتبر نبود.');
                      }
                    }}
                    className="w-full min-h-[38px] rounded-xl leather-surface text-[var(--accent-hi)] text-xs font-bold"
                  >
                    ثبت حروف
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-2 pt-2 border-t border-[var(--surface-border)]">
              <h3 className="text-xs font-extrabold atelier-accent-text">پشتیبان‌گیری و پاکسازی</h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const data = buildParcelBackupJson(records, smsQueue, smsTemplate, PDFX.dump());
                    await copyText(data);
                    showToast('پشتیبان کپی شد.');
                  }}
                  className="min-h-[40px] rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs font-bold"
                >
                  کپی پشتیبان (JSON)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const data = buildParcelBackupJson(records, smsQueue, smsTemplate, PDFX.dump());
                    downloadTextFile('پشتیبان-رسیدها.json', data, 'application/json;charset=utf-8');
                    showToast('فایل پشتیبان دانلود شد.');
                  }}
                  className="min-h-[40px] rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs font-bold"
                >
                  دانلود پشتیبان
                </button>
              </div>
              <button
                type="button"
                onClick={() => setBackupRestoreOpen((v) => !v)}
                className="w-full min-h-[40px] rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs font-bold"
              >
                بازگردانی از پشتیبان (JSON)
              </button>
              {backupRestoreOpen && (
                <div className="space-y-2">
                  <textarea
                    rows={3}
                    dir="ltr"
                    value={backupRestoreText}
                    onChange={(e) => setBackupRestoreText(e.target.value)}
                    placeholder="متن JSON پشتیبان را بچسبانید…"
                    className="w-full p-2 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        const parsed = JSON.parse(backupRestoreText);
                        const rec = typeof parsed.records === 'string' ? JSON.parse(parsed.records) : parsed.records;
                        const que = typeof parsed.queue === 'string' ? JSON.parse(parsed.queue) : parsed.queue;
                        if (Array.isArray(rec)) setRecords(rec);
                        if (Array.isArray(que)) setSmsQueue(que);
                        if (typeof parsed.template === 'string') {
                          setSmsTemplate(parsed.template);
                          saveStr(PARCEL_KEYS.template, parsed.template);
                        }
                        if (typeof parsed.glyphs === 'string' && parsed.glyphs.trim()) {
                          PDFX.load(parsed.glyphs);
                        }
                        setBackupRestoreText('');
                        setBackupRestoreOpen(false);
                        showToast('پشتیبان با موفقیت بازگردانی شد.');
                      } catch {
                        showToast('فایل یا متن پشتیبان معتبر نیست.');
                      }
                    }}
                    className="w-full min-h-[38px] rounded-xl leather-surface text-[var(--accent-hi)] text-xs font-bold"
                  >
                    اعمال بازگردانی
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() =>
                  askConfirm(
                    'همهٔ رسیدهای ثبت‌شده، پیش‌نویس و صف ارسال پاک شوند؟ این کار برگشت ندارد.',
                    'پاک شود',
                    () => {
                      setRecords([]);
                      setSmsQueue([]);
                      setDraft([]);
                      setDraftSelected(new Set());
                      setUndoSnap(null);
                      try {
                        localStorage.removeItem(PARCEL_KEYS.records);
                        localStorage.removeItem(PARCEL_KEYS.sms);
                        localStorage.removeItem(PARCEL_KEYS.draft);
                      } catch {
                        // ignore
                      }
                      setSettingsOpen(false);
                      showToast('همهٔ داده‌های رسید پستی پاک شدند.');
                    }
                  )
                }
                className="w-full min-h-[40px] rounded-xl border border-red-500/50 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs font-bold"
              >
                پاک کردن همهٔ رسیدها و صف ارسال
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-app Confirmation Dialog (never window.confirm) */}
      {confirmDlg && (
        <div
          className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDlg(null);
          }}
        >
          <div className="atelier-card rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <p className="text-sm font-semibold leading-relaxed">{confirmDlg.message}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const fn = confirmDlg.onConfirm;
                  setConfirmDlg(null);
                  fn();
                }}
                className="flex-1 min-h-[42px] rounded-xl gold-cta text-xs font-bold"
              >
                {confirmDlg.okLabel}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDlg(null)}
                className="flex-1 min-h-[42px] rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs font-bold"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification (never window.alert) */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[90] px-4 py-2.5 rounded-2xl leather-surface border border-[var(--accent)]/60 text-[var(--leather-text)] text-xs font-bold shadow-xl max-w-[90vw] text-center"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
};
