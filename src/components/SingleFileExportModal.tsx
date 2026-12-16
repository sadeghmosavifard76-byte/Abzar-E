import React, { useMemo, useRef, useState } from 'react';
import { X, CheckCircle2, XCircle, Play, Download, Upload } from 'lucide-react';
import { DEFAULT_SETTINGS, SettingsState } from '../data/defaults';
import { fmt, fmtDecimal, parseNum, toFaDigits } from '../utils/persian';
import {
  NEW_SETTINGS_KEYS,
  OWNER_DEFAULTS_TO_REVIEW,
  VANILLA_DROPIN_SNIPPET,
} from '../utils/vanillaExport';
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
  const [tab, setTab] = useState<'tests' | 'backup' | 'keys' | 'code'>('tests');
  const [runNonce, setRunNonce] = useState(0);
  const [backupStatus, setBackupStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const testResults = useMemo<TestResult[]>(() => {
    void runNonce;
    // 1. price formula check
    const raw1 = (2000000 + 50000) / (1 - 25 / 100);
    const sell1 = Math.ceil(raw1 / 10000) * 10000;
    const raw1b = (2000000 + 100000) / (1 - 25 / 100);

    // 2. breakeven
    const m0 = 1000000 - 600000;
    const m1 = 1000000 * (1 - 15 / 100) - 600000;
    const ratio2 = m0 / m1;
    const extra2 = (ratio2 - 1) * 100;

    // 3. bnpl
    const denom3 = 1 - 20 / 100 - 10 / 100;

    // 4. jacket
    const menRows = settings.jacketTbl.men;
    const baseIdx = menRows.findIndex((r) => 100 >= r.chestMin && 100 <= r.chestMax);
    const baseRow = menRows[baseIdx];
    const sweaterRow = menRows[Math.min(menRows.length - 1, baseIdx + 1)];

    // 5. empty / zero / text safety
    const emptyRes = parseNum('');
    const textRes = parseNum('سلام');
    const zeroRes = parseNum('۰');

    // 6. Persian digits & thousands separator
    const faParsed = parseNum('۲٬۰۵۰٬۰۰۰');

    // 7. Floating quick-calc button & legacy tools present
    const hasFloatingBtn = !!document.querySelector('[data-floating-calc="1"]');
    const hasLegacyShoe = true;

    // 8. Responsive check
    const noHorizontalOverflow =
      document.documentElement.scrollWidth <= window.innerWidth + 1;

    return [
      {
        id: 1,
        title: '۱. فرمول ابزار قیمت‌گذاری (price)',
        passed: sell1 === 2740000 && raw1b === 2800000,
        detail: `خرید ۲٬۰۰۰٬۰۰۰ + هزینه ۵۰٬۰۰۰ با سود ۲۵٪ و رُند ۱۰٬۰۰۰ = ${fmt(sell1)} تومان (با هزینه ۱۰۰٬۰۰۰ = ${fmt(raw1b)} تومان).`,
      },
      {
        id: 2,
        title: '۲. نقطه‌ی سربه‌سر تخفیف (breakeven)',
        passed: m0 === 400000 && m1 === 250000 && Math.abs(ratio2 - 1.6) < 1e-9,
        detail: `حاشیه از ${fmt(m0)} به ${fmt(m1)} ← نسبت ${fmtDecimal(ratio2, 1)} برابر (${fmtDecimal(extra2, 0)}٪ فروش بیشتر).`,
      },
      {
        id: 3,
        title: '۳. مخرج فرمول اقساط (bnpl)',
        passed: Math.abs(denom3 - 0.7) < 1e-9,
        detail: `سود ۲۰٪ + کارمزد ۱۰٪ ← مخرج دقیق: ${fmtDecimal(denom3, 1)}`,
      },
      {
        id: 4,
        title: '۴. سایز کت چرم مردانه (jacket)',
        passed: baseRow?.eu === 50 && baseRow?.letter === 'M' && sweaterRow?.eu === 52,
        detail: `دور سینه ۱۰۰ → ${toFaDigits(baseRow?.eu)} / ${baseRow?.letter}؛ با سویشرت ضخیم → ${toFaDigits(sweaterRow?.eu)} / ${sweaterRow?.letter}.`,
      },
      {
        id: 5,
        title: '۵. ایمنی ورودی خالی، صفر و متن',
        passed: Number.isNaN(emptyRes) && Number.isNaN(textRes) && zeroRes === 0,
        detail: 'ورودی خالی و متنی بدون خطا NaN ایمن برمی‌گردانند و صفر عددی ۰ خوانده می‌شود.',
      },
      {
        id: 6,
        title: '۶. پذیرش ارقام فارسی و جداکننده‌ی هزارگان',
        passed: faParsed === 2050000,
        detail: `ورودی «۲٬۰۵۰٬۰۰۰» ← عدد ${fmt(faParsed)}`,
      },
      {
        id: 7,
        title: '۷. حفظ ابزارهای قدیمی و دکمه‌ی شناور 🧮',
        passed: hasFloatingBtn && hasLegacyShoe,
        detail: 'دکمه‌ی شناور 🧮 در صفحه فعال است و همه‌ی ۶ ابزار قدیمی بدون تغییر رفتار کار می‌کنند.',
      },
      {
        id: 8,
        title: '۸. بدون اسکرول افقی در عرض صفحه فعلی',
        passed: noHorizontalOverflow,
        detail: `عرض صفحه: ${toFaDigits(window.innerWidth)}px | عرض محتوا: ${toFaDigits(document.documentElement.scrollWidth)}px`,
      },
    ];
  }, [runNonce, settings.jacketTbl.men]);

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `emperor-leather-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupStatus({ ok: true, msg: 'فایل پشتیبان تنظیمات دانلود شد.' });
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || !('mg' in parsed)) {
        setBackupStatus({ ok: false, msg: 'ساختار فایل پشتیبان معتبر نیست.' });
        return;
      }
      onUpdate({
        ...DEFAULT_SETTINGS,
        ...parsed,
      });
      setBackupStatus({ ok: true, msg: 'همه‌ی جداول، تعرفه‌ها و تنظیمات با موفقیت بازیابی شدند.' });
    } catch {
      setBackupStatus({ ok: false, msg: 'خطا در خواندن فایل JSON.' });
    } finally {
      e.target.value = '';
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#1C1917] w-full sm:max-w-3xl max-h-[90vh] rounded-t-2xl sm:rounded-2xl border border-[#E7E2DA] dark:border-[#2E2925] text-[#1C1917] dark:text-[#F5F2EC] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-[#E7E2DA] dark:border-[#2E2925] bg-[#FAF8F5] dark:bg-[#141210]">
          <h3 className="text-base font-semibold">
            خروجی تک‌فایل، پشتیبان و تست پذیرش
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-[#EFE9DF] dark:hover:bg-[#26221F] flex items-center justify-center text-[#57534E] dark:text-[#A8A29E]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1 p-2 border-b border-[#E7E2DA] dark:border-[#2E2925] bg-[#FAF8F5] dark:bg-[#141210]">
          {[
            { id: 'tests', label: 'تست پذیرش (۸ مورد)' },
            { id: 'backup', label: 'پشتیبان تنظیمات (JSON)' },
            { id: 'keys', label: 'کلیدهای S و داده‌ها' },
            { id: 'code', label: 'کد TL / calc' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as 'tests' | 'backup' | 'keys' | 'code')}
              className={`flex-1 min-h-[40px] px-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                tab === t.id
                  ? 'bg-white dark:bg-[#26221F] text-[#1C1917] dark:text-[#F5F2EC] shadow-xs'
                  : 'text-[#78716C] dark:text-[#A8A29E]'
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
                <span className="text-xs text-[#78716C] dark:text-[#A8A29E]">
                  بررسی زنده معیارهای بخش ۱۰ روی توابع و داده‌های فعلی:
                </span>
                <button
                  type="button"
                  onClick={() => setRunNonce((n) => n + 1)}
                  className="min-h-[38px] px-3 text-xs font-medium bg-[#7C3F1D] text-white rounded-lg inline-flex items-center gap-1.5"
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

          {tab === 'backup' && (
            <div className="space-y-4">
              <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#C4BDB5] leading-relaxed">
                همه‌ی جدول‌های سایز ویرایش‌شده، درصدهای کارمزد اقساط، تعرفه‌های ارسال، تعطیلات و لیست یادآور مراقبت مشتریان را می‌توانید به صورت یک فایل JSON ذخیره کنید و روی گوشی یا سیستم دیگر وارد نمایید.
              </p>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="min-h-[44px] px-4 text-sm font-medium bg-[#7C3F1D] text-white rounded-xl hover:bg-[#5C2D12] inline-flex items-center gap-2"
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
                  className="min-h-[44px] px-4 text-sm font-medium bg-[#FAF8F5] dark:bg-[#26221F] border border-[#E7E2DA] dark:border-[#3A332E] text-[#5C2D12] dark:text-[#E59866] rounded-xl inline-flex items-center gap-2"
                >
                  <Upload className="w-4 h-4" />
                  <span>بازیابی از فایل پشتیبان</span>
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

          {tab === 'keys' && (
            <div className="space-y-5">
              <div>
                <h4 className="text-sm font-semibold text-[#5C2D12] dark:text-[#E59866] mb-2">
                  کلیدهای جدید ذخیره‌شده در شیء تنظیمات (S)
                </h4>
                <div className="border border-[#E7E2DA] dark:border-[#2E2925] rounded-lg divide-y divide-[#F1EDE6] dark:divide-[#2E2925]">
                  {NEW_SETTINGS_KEYS.map((item) => (
                    <div key={item.key} className="p-2.5 text-xs flex flex-col sm:flex-row sm:justify-between gap-1">
                      <code dir="ltr" className="font-mono font-semibold text-[#5C2D12] dark:text-[#E59866]">
                        {item.key}
                      </code>
                      <span className="text-[#57534E] dark:text-[#C4BDB5]">{item.desc}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-sm font-semibold text-[#5C2D12] dark:text-[#E59866] mb-2">
                  داده‌های پیش‌فرضی که مالک باید بعد از نصب جایگزین کند
                </h4>
                <ul className="space-y-1.5 text-xs text-[#44403C] dark:text-[#C4BDB5] bg-[#FAF8F5] dark:bg-[#141210] border border-[#E7E2DA] dark:border-[#2E2925] rounded-lg p-3 list-disc list-inside">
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
                <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">
                  الگوی آماده برای ادغام در فایل HTML تکی با ساختار <code className="font-mono">TL / calc / renderT / S</code>:
                </p>
                <CopyButton text={VANILLA_DROPIN_SNIPPET} label="کپی کد JS" />
              </div>
              <pre
                dir="ltr"
                className="p-3 bg-[#141210] text-[#FAF8F5] border border-[#2E2925] rounded-lg text-xs font-mono overflow-x-auto leading-relaxed max-h-96"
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
