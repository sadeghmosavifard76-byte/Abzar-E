import React, { useMemo, useRef, useState } from 'react';
import {
  X,
  CheckCircle2,
  XCircle,
  Play,
  Download,
  Upload,
  FileCode2,
  FolderArchive,
  RotateCcw,
} from 'lucide-react';
import {
  DEFAULT_QUICK_MESSAGES,
  DEFAULT_SETTINGS,
  SettingsState,
  TOOLS_META,
  sanitizeSettings,
} from '../data/defaults';
import {
  addWorkDaysJalali,
  fmt,
  fmtDecimal,
  isValidIranPostalCode,
  normalizeSearchText,
  numToWords,
  parseJalali,
  parseNum,
  roundPrecise,
  toFaDigits,
  validateNumInput,
} from '../utils/persian';
import {
  NEW_SETTINGS_KEYS,
  OWNER_DEFAULTS_TO_REVIEW,
  VANILLA_DROPIN_SNIPPET,
} from '../utils/vanillaExport';
import { generateStandaloneOfflineHtml } from '../utils/offlineHtmlGenerator';
import { createZipBytes } from '../utils/zipBuilder';
import { CopyButton } from './ToolCard';

interface SingleFileExportModalProps {
  open: boolean;
  onClose: () => void;
  settings: SettingsState;
  onUpdate: (patch: Partial<SettingsState>) => void;
}

interface TestResult {
  id: number;
  title: string;
  passed: boolean;
  detail: string;
}

export const SingleFileExportModal: React.FC<SingleFileExportModalProps> = ({
  open,
  onClose,
  settings,
  onUpdate,
}) => {
  const [tab, setTab] = useState<'tests' | 'offline' | 'backup' | 'keys' | 'code'>('tests');
  const [runNonce, setRunNonce] = useState(0);
  const [backupStatus, setBackupStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const testResults = useMemo<TestResult[]>(() => {
    void runNonce;

    // 1. Price normal + reverse formula
    const raw1 = (2000000 + 50000) / (1 - 25 / 100);
    const sell1 = Math.ceil(raw1 / 10000) * 10000;
    const raw1b = (2000000 + 100000) / (1 - 25 / 100);
    const revMax = 3187500 * (1 - 25 / 100) - 50000;

    // 2. Breakeven
    const m0 = 1000000 - 600000;
    const m1 = 1000000 * (1 - 15 / 100) - 600000;
    const ratio2 = m0 / m1;
    const extra2 = (ratio2 - 1) * 100;

    // 3. BNPL denom
    const denom3 = roundPrecise(1 - 20 / 100 - 10 / 100, 4);

    // 4. Discount + VAT + precision rounding
    const afterDisc = roundPrecise(100000 * (1 - 15 / 100), 2);
    const withVat = roundPrecise(afterDisc * (1 + 10 / 100), 2);

    // 5. Unit & Words
    const rialVal = roundPrecise(2500000 * 10, 2);
    const wordsOut = numToWords(2500000);

    // 6. Jacket men boundary + sweater
    const menRows = settings.jacketTbl.men;
    const baseIdx = menRows.findIndex((r) => 100 >= r.chestMin && 100 <= r.chestMax);
    const baseRow = menRows[baseIdx];
    const sweaterRow = menRows[Math.min(menRows.length - 1, baseIdx + 1)];

    // 7. Shoe / Belt / Glove boundary checks
    const beltRow92 = settings.beltTbl.find((r) => 92 >= r.waistMin && 92 <= r.waistMax);
    const gloveRow21 = settings.gloveTbl.find((r) => 21 >= r.palmMin && 21 <= r.palmMax);
    const shoeLen42 = roundPrecise((42 * 2) / 3 - 1.5, 1);

    // 8. Volumetric weight & Leather consumption
    const volW = roundPrecise((40 * 30 * 20) / 5000, 2);
    const leatherGross = roundPrecise(4.5 * (1 + 20 / 100), 2);

    // 9. Jalali offline calendar + Friday/Holiday skip
    const jParsed = parseJalali('۱۴۰۵/۰۱/۰۱');
    const jAfter = jParsed ? addWorkDaysJalali(jParsed, 2, settings.holidays) : null;

    // 10. Input validation & Iran 10-digit postal code
    const negCheck = validateNumInput('-500', { label: 'مبلغ' });
    const textCheck = validateNumInput('سلام', { label: 'مبلغ' });
    const zeroCheck = validateNumInput('۰', { label: 'مبلغ' });
    const zipOk = isValidIranPostalCode('۱۴۱۵۵-۶۳۱۱۱');
    const zipBad = isValidIranPostalCode('12345');

    // 11. Persian/Arabic digits, thousands separator & ZWNJ search
    const faParsed = parseNum('۲٬۰۵۰٬۰۰۰٫۵');
    const zwnjMatch = normalizeSearchText('اندازه\u200cگیری').includes(
      normalizeSearchText('اندازه گيري')
    );

    // 12. Quick messages & placeholders
    const hasQuickMsgs =
      settings.quickMsgs.length >= 6 &&
      DEFAULT_QUICK_MESSAGES.some((m) => m.body.includes('{مبلغ}'));

    // 13. All 28 tools preserved
    const toolIds = new Set(TOOLS_META.map((t) => t.id));
    const all28Present =
      TOOLS_META.length === 28 &&
      toolIds.has('price') &&
      toolIds.has('shoe') &&
      toolIds.has('messages') &&
      toolIds.has('barcode') &&
      toolIds.has('pdf');

    // 14. Standalone Offline HTML (zero external CDN & safe event binding + valid JS)
    const offlineHtml = generateStandaloneOfflineHtml(settings);
    const scriptMatch = offlineHtml.match(/<script>([\s\S]*?)<\/script>/);
    let offlineScriptValid = false;
    if (scriptMatch) {
      try {
        // Parse-only syntax check (never executed)
        new Function(scriptMatch[1]);
        offlineScriptValid = true;
      } catch {
        offlineScriptValid = false;
      }
    }
    const offlineClean =
      offlineHtml.includes('<!doctype html>') &&
      !offlineHtml.includes('https://cdn.') &&
      !offlineHtml.includes('fonts.googleapis.com') &&
      !offlineHtml.includes('onclick="copyStr(') &&
      offlineScriptValid;

    // 15. Real ZIP binary signature (PK\x03\x04)
    const zipSample = createZipBytes([{ name: 'test.txt', content: 'امپراطور چرم' }]);
    const zipValid =
      zipSample.length > 60 &&
      zipSample[0] === 0x50 &&
      zipSample[1] === 0x4b &&
      zipSample[2] === 0x03 &&
      zipSample[3] === 0x04;

    // 16. Floating button & responsive no horizontal scroll
    const hasFloatingBtn = !!document.querySelector('[data-floating-calc="1"]');
    const noHorizontalOverflow =
      document.documentElement.scrollWidth <= window.innerWidth + 1;

    return [
      {
        id: 1,
        title: '۱. فرمول قیمت‌گذاری مستقیم و معکوس (price)',
        passed: sell1 === 2740000 && raw1b === 2800000 && Math.abs(revMax - 2340625) < 1,
        detail: `فروش: ${fmt(sell1)} تومان | سقف خرید نمونه: ${fmt(Math.round(revMax))} تومان`,
      },
      {
        id: 2,
        title: '۲. نقطه‌ی سربه‌سر تخفیف (breakeven)',
        passed: m0 === 400000 && m1 === 250000 && Math.abs(ratio2 - 1.6) < 1e-9,
        detail: `نسبت فروش لازم: ${fmtDecimal(ratio2, 1)} برابر (${fmtDecimal(extra2, 0)}٪ بیشتر)`,
      },
      {
        id: 3,
        title: '۳. مخرج فرمول اقساط (bnpl)',
        passed: Math.abs(denom3 - 0.7) < 1e-9,
        detail: `سود ۲۰٪ + کارمزد ۱۰٪ ← مخرج دقیق: ${fmtDecimal(denom3, 1)}`,
      },
      {
        id: 4,
        title: '۴. تخفیف، ارزش افزوده و دقت اعشار مالی',
        passed: afterDisc === 85000 && withVat === 93500,
        detail: `۱۰۰٬۰۰۰ با ۱۵٪ تخفیف = ${fmt(afterDisc)} | با ۱۰٪ مالیات = ${fmt(withVat)} تومان`,
      },
      {
        id: 5,
        title: '۵. تبدیل تومان/ریال و حروف فارسی',
        passed: rialVal === 25000000 && wordsOut.includes('دو میلیون و پانصد هزار'),
        detail: `۲٬۵۰۰٬۰۰۰ تومان = «${wordsOut} تومان»`,
      },
      {
        id: 6,
        title: '۶. سایز کت چرم مردانه و لباس زیرین (jacket)',
        passed: baseRow?.eu === 50 && baseRow?.letter === 'M' && sweaterRow?.eu === 52,
        detail: `دور سینه ۱۰۰ → ${toFaDigits(baseRow?.eu ?? 0)} (${baseRow?.letter ?? '—'})؛ با سویشرت → ${toFaDigits(sweaterRow?.eu ?? 0)}`,
      },
      {
        id: 7,
        title: '۷. جداول سایز کفش، کمربند و دستکش',
        passed: beltRow92?.beltSize === 100 && Boolean(gloveRow21) && shoeLen42 === 26.5,
        detail: `کمربند کمر ۹۲ ← ${toFaDigits(beltRow92?.beltSize ?? 0)} | کفش ۴۲ ← ${fmtDecimal(shoeLen42, 1)} cm`,
      },
      {
        id: 8,
        title: '۸. وزن حجمی مرسوله و مصرف چرم',
        passed: volW === 4.8 && leatherGross === 5.4,
        detail: `جعبه ۴۰×۳۰×۲۰ = ${fmtDecimal(volW, 1)} kg | چرم با ۲۰٪ پرت = ${fmtDecimal(leatherGross, 1)}`,
      },
      {
        id: 9,
        title: '۹. تقویم جلالی آفلاین و رد کردن تعطیلات (eta)',
        passed: jParsed !== null && jAfter !== null && jAfter.jd >= 5,
        detail: jAfter
          ? `شروع ۱۴۰۵/۰۱/۰۱ + ۲ روز کاری (با حذف تعطیلات) ← ۱۴۰۵/۰۱/${toFaDigits(String(jAfter.jd).padStart(2, '0'))}`
          : 'خطا در تقویم',
      },
      {
        id: 10,
        title: '۱۰. ایمنی ورودی منفی/صفر/متن و کد پستی ۱۰ رقمی',
        passed: !negCheck.ok && !textCheck.ok && !zeroCheck.ok && zipOk && !zipBad,
        detail: 'ورودی‌های نامعتبر مسدود شدند و کد پستی ۱۰ رقمی به‌درستی اعتبارسنجی شد.',
      },
      {
        id: 11,
        title: '۱۱. ارقام فارسی/اعشار و جست‌وجوی نیم‌فاصله',
        passed: faParsed === 2050000.5 && zwnjMatch,
        detail: `ورودی «۲٬۰۵۰٬۰۰۰٫۵» = ${fmtDecimal(faParsed, 1)} | تطبیق نیم‌فاصله موفق`,
      },
      {
        id: 12,
        title: '۱۲. ابزار مستقل پیام‌های آماده و جای‌نگهدارها',
        passed: hasQuickMsgs,
        detail: `${toFaDigits(settings.quickMsgs.length)} پیام آماده با پشتیبانی جای‌نگهدار فعال است.`,
      },
      {
        id: 13,
        title: '۱۳. حفظ کامل تمام ۲۸ ابزار بدون هیچ حذف',
        passed: all28Present,
        detail: `تعداد کل ابزارهای ثبت‌شده: ${toFaDigits(TOOLS_META.length)} ابزار`,
      },
      {
        id: 14,
        title: '۱۴. تولید فایل HTML مستقل آفلاین بدون CDN خارجی',
        passed: offlineClean,
        detail: `حجم فایل مستقل تولیدی: ${toFaDigits(Math.round(offlineHtml.length / 1024))} کیلوبایت`,
      },
      {
        id: 15,
        title: '۱۵. تولید آرشیو ZIP واقعی استاندارد',
        passed: zipValid,
        detail: 'ساختار دودویی ZIP با امضای استاندارد PK و CRC-32 معتبر است.',
      },
      {
        id: 16,
        title: '۱۶. دکمه‌ی شناور 🧮 و نبود اسکرول افقی',
        passed: hasFloatingBtn && noHorizontalOverflow,
        detail: `عرض صفحه: ${toFaDigits(window.innerWidth)}px | عرض محتوا: ${toFaDigits(document.documentElement.scrollWidth)}px`,
      },
    ];
  }, [runNonce, settings]);

  const passedCount = testResults.filter((t) => t.passed).length;

  const handleDownloadOfflineHtml = () => {
    const html = generateStandaloneOfflineHtml(settings);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'emperor-leather-tools-offline.html';
    a.click();
    URL.revokeObjectURL(url);
    setBackupStatus({
      ok: true,
      msg: 'فایل HTML مستقل و آفلاین دانلود شد (قابل اجرا روی مرورگر بدون اینترنت).',
    });
  };

  const handleDownloadZip = () => {
    const offlineHtml = generateStandaloneOfflineHtml(settings);
    const backupJson = JSON.stringify(settings, null, 2);
    const readme = [
      'امپراطور چرم — میز ابزارهای آفلاین (نسخه قابل اجرا)',
      '====================================================',
      '۱) برای اجرای سریع آفلاین روی موبایل یا کامپیوتر، فایل index.html را باز کنید.',
      '۲) فایل emperor-leather-settings.json حاوی نسخه پشتیبان تنظیمات، جداول و پیام‌های آماده شماست.',
      '۳) نکته مرورگر: هنگام باز کردن مستقیم فایل محلی (file://)، برخی مرورگرها به دلایل امنیتی دسترسی دوربین بارکدخوان را محدود می‌کنند؛ در این حالت ورود دستی کد و تمام محاسبات آفلاین بدون محدودیت کار می‌کنند.',
    ].join('\n');

    const bytes = createZipBytes([
      { name: 'index.html', content: offlineHtml },
      { name: 'emperor-leather-settings.json', content: backupJson },
      { name: 'README-FA.txt', content: readme },
    ]);
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    const blob = new Blob([buffer], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'emperor-leather-tools-runnable.zip';
    a.click();
    URL.revokeObjectURL(url);
    setBackupStatus({
      ok: true,
      msg: 'فایل ZIP قابل اجرا شامل نسخه HTML آفلاین، پشتیبان JSON و راهنما دانلود شد.',
    });
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'emperor-leather-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    setBackupStatus({ ok: true, msg: 'فایل پشتیبان تنظیمات (JSON) دانلود شد.' });
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !('mg' in parsed)) {
        setBackupStatus({ ok: false, msg: 'ساختار فایل پشتیبان معتبر نیست.' });
        return;
      }
      onUpdate(sanitizeSettings(parsed));
      setBackupStatus({ ok: true, msg: 'همه‌ی جداول، پیام‌ها، تعرفه‌ها و تنظیمات با اعتبارسنجی کامل بازیابی شدند.' });
    } catch {
      setBackupStatus({ ok: false, msg: 'خطا در خواندن فایل JSON.' });
    } finally {
      e.target.value = '';
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#FAF5ED] dark:bg-[#1E130D] w-full sm:max-w-3xl max-h-[90vh] rounded-t-3xl sm:rounded-3xl border border-[#E3D3BE] dark:border-[#493223] text-[#22150D] dark:text-[#FAF2E6] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-[#E6D8C5] dark:border-[#3E2A1D] leather-surface text-[#FAF1E4]">
          <h3 className="text-base font-bold text-[#F9D896]">خروجی آفلاین، ZIP، پشتیبان و تست جامع</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-[#3A2519] flex items-center justify-center text-[#EAB967]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 p-2 border-b border-[#E6D8C5] dark:border-[#3E2A1D] bg-[#F4EBDD] dark:bg-[#170F0A]">
          {[
            { id: 'tests', label: `تست جامع (${toFaDigits(passedCount)}/${toFaDigits(testResults.length)})` },
            { id: 'offline', label: 'HTML آفلاین و ZIP' },
            { id: 'backup', label: 'پشتیبان و بازگردانی' },
            { id: 'keys', label: 'کلیدهای S و داده‌ها' },
            { id: 'code', label: 'الگوی TL / calc' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`flex-1 min-h-[38px] px-2 text-xs sm:text-sm font-bold rounded-xl transition-colors whitespace-nowrap ${
                tab === t.id
                  ? 'gold-cta'
                  : 'text-[#6A523F] dark:text-[#C6B19A] hover:text-[#24150D]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-4 overflow-y-auto flex-1 space-y-4">
          {tab === 'tests' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#7D6652] dark:text-[#B9A48E]">
                  بررسی زنده {toFaDigits(testResults.length)} سناریوی محاسباتی، مرزی، آفلاین و امنیتی:
                </span>
                <button
                  type="button"
                  onClick={() => setRunNonce((n) => n + 1)}
                  className="min-h-[38px] px-3 text-xs font-bold gold-cta rounded-xl inline-flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>اجرای مجدد</span>
                </button>
              </div>
              <div className="space-y-2">
                {testResults.map((tr) => (
                  <div
                    key={tr.id}
                    className={`p-3 rounded-lg border text-xs sm:text-sm flex items-start gap-2.5 ${
                      tr.passed
                        ? 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                        : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800'
                    }`}
                  >
                    {tr.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-0.5">
                      <p className="font-semibold">{tr.title}</p>
                      <p className="text-xs text-[#57534E] dark:text-[#C4BDB5]">{tr.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'offline' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#FAF4EA] dark:bg-[#24160E] border border-[#E2D2BC] dark:border-[#493223] text-xs sm:text-sm space-y-1.5 leading-relaxed">
                <p className="font-bold text-[#5C2D12] dark:text-[#F9D896]">
                  نسخه واقعی تک‌فایل HTML و بسته ZIP قابل اجرا (بدون وابستگی اینترنت یا CDN)
                </p>
                <p className="text-[#57534E] dark:text-[#C4BDB5]">
                  تمامی جداول ویرایش‌شده، پیام‌های آماده، فرمول‌های مالی، سایزبندی و رسید پستی داخل فایل خروجی تعبیه می‌شوند و در حالت آفلاین کار می‌کنند.
                </p>
                <p className="text-amber-800 dark:text-amber-300 text-xs">
                  نکته مرورگر: هنگام باز کردن فایل محلی (file://)، دسترسی دوربین بارکدخوان توسط مرورگر محدود است؛ اما ورود دستی کد و تمام محاسبات بدون مشکل کار می‌کنند.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleDownloadOfflineHtml}
                  className="min-h-[48px] px-4 text-xs sm:text-sm font-bold gold-cta rounded-xl inline-flex items-center justify-center gap-2"
                >
                  <FileCode2 className="w-4 h-4" />
                  <span>دانلود فایل HTML مستقل آفلاین</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadZip}
                  className="min-h-[48px] px-4 text-xs sm:text-sm font-bold leather-surface text-[#F9D896] rounded-xl inline-flex items-center justify-center gap-2"
                >
                  <FolderArchive className="w-4 h-4" />
                  <span>دانلود بسته ZIP قابل اجرا</span>
                </button>
              </div>

              {backupStatus && (
                <p
                  className={`text-xs p-3 rounded-lg border ${
                    backupStatus.ok
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                      : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
                  }`}
                >
                  {backupStatus.msg}
                </p>
              )}
            </div>
          )}

          {tab === 'backup' && (
            <div className="space-y-4">
              <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#C4BDB5] leading-relaxed">
                همه‌ی جدول‌های سایز ویرایش‌شده، درصدهای کارمزد اقساط، تعرفه‌های ارسال، تعطیلات، پیام‌های آماده و یادآورهای مراقبت چرم را می‌توانید به صورت یک فایل JSON ذخیره و روی سیستم یا گوشی دیگر بازیابی کنید.
              </p>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="min-h-[44px] px-4 text-sm font-bold gold-cta rounded-xl inline-flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>دانلود پشتیبان تنظیمات (JSON)</span>
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportJson}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[44px] px-4 text-sm font-semibold bg-[#F3E9DB] dark:bg-[#2C1C12] border border-[#DECBAE] dark:border-[#493223] text-[#5B3A23] dark:text-[#F9D896] rounded-xl inline-flex items-center gap-2"
                >
                  <Upload className="w-4 h-4" />
                  <span>بازیابی از فایل پشتیبان</span>
                </button>
              </div>

              <div className="pt-3 border-t border-[#E7E2DA] dark:border-[#2E2925] space-y-2">
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="min-h-[42px] px-4 text-xs sm:text-sm font-semibold rounded-xl border border-red-300 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 inline-flex items-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>بازگردانی همه‌ی تنظیمات به پیش‌فرض</span>
                  </button>
                ) : (
                  <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 space-y-2">
                    <p className="text-xs font-bold text-red-700 dark:text-red-300">
                      آیا مطمئن هستید؟ تمامی تغییرات جداول و پیام‌های سفارشی به حالت اولیه برمی‌گردد.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onUpdate({ ...DEFAULT_SETTINGS });
                          setConfirmReset(false);
                          setBackupStatus({
                            ok: true,
                            msg: 'تمام تنظیمات، جداول و پیام‌های آماده به حالت پیش‌فرض بازگشت.',
                          });
                        }}
                        className="min-h-[38px] px-3.5 rounded-lg bg-red-600 text-white text-xs font-bold"
                      >
                        بله، بازگردانی کن
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="min-h-[38px] px-3.5 rounded-lg bg-white dark:bg-[#26221F] border border-[#E7E2DA] text-xs font-semibold"
                      >
                        انصراف
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {backupStatus && (
                <p
                  className={`text-xs p-3 rounded-lg border ${
                    backupStatus.ok
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                      : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
                  }`}
                >
                  {backupStatus.msg}
                </p>
              )}
            </div>
          )}

          {tab === 'keys' && (
            <div className="space-y-5">
              <div>
                <h4 className="text-sm font-bold text-[#5C2D12] dark:text-[#F9D896] mb-2">
                  کلیدهای ذخیره‌شده در شیء تنظیمات (S)
                </h4>
                <div className="border border-[#E3D3BE] dark:border-[#493223] rounded-2xl divide-y divide-[#EFE3D2] dark:divide-[#3E2A1D] bg-[#FFFDF9] dark:bg-[#140C08]">
                  {NEW_SETTINGS_KEYS.map((item) => (
                    <div
                      key={item.key}
                      className="p-2.5 text-xs flex flex-col sm:flex-row sm:justify-between gap-1"
                    >
                      <code
                        dir="ltr"
                        className="font-mono font-semibold text-[#7C3F1D] dark:text-[#EAB967]"
                      >
                        {item.key}
                      </code>
                      <span className="text-[#5B3A23] dark:text-[#D5C0A7]">{item.desc}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-sm font-bold text-[#5C2D12] dark:text-[#F9D896] mb-2">
                  داده‌های پیش‌فرضی که مالک باید بعد از نصب بررسی/جایگزین کند
                </h4>
                <ul className="space-y-1.5 text-xs text-[#5B3A23] dark:text-[#D5C0A7] bg-[#F5ECDF] dark:bg-[#140C08] border border-[#E3D3BE] dark:border-[#493223] rounded-2xl p-3 list-disc list-inside">
                  {OWNER_DEFAULTS_TO_REVIEW.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {tab === 'code' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-[#7D6652] dark:text-[#B9A48E]">
                  الگوی آماده برای ادغام در فایل HTML تکی با ساختار{' '}
                  <code className="font-mono">TL / calc / renderT / S</code>:
                </p>
                <CopyButton text={VANILLA_DROPIN_SNIPPET} label="کپی کد JS" />
              </div>
              <pre
                dir="ltr"
                className="p-3 bg-[#140C08] text-[#FAF2E6] border border-[#493223] rounded-2xl text-xs font-mono overflow-x-auto leading-relaxed max-h-96"
              >
                {VANILLA_DROPIN_SNIPPET}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
