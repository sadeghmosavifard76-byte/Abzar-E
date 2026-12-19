import React, { useState } from 'react';
import { X, MessageSquareText } from 'lucide-react';
import { DEFAULT_QUICK_MESSAGES, SettingsState } from '../data/defaults';
import { fmt, formatLiveAmount, parseNum, toFaDigits } from '../utils/persian';
import { CopyButton, FieldLabel, InputBox, SelectBox } from './ToolCard';
import { QuickMessagesToolInner } from './tools/QuickMessagesTool';

interface QuickMessagesModalProps {
  open: boolean;
  onClose: () => void;
  settings: SettingsState;
  onUpdate: (patch: Partial<SettingsState>) => void;
}

export const QuickMessagesModal: React.FC<QuickMessagesModalProps> = ({
  open,
  onClose,
  settings,
  onUpdate,
}) => {
  const [tab, setTab] = useState<'templates' | 'quote'>('templates');

  // Instant quote formatter (does not store personal customer records)
  const [custName, setCustName] = useState('');
  const [prodName, setProdName] = useState('');
  const [prodSize, setProdSize] = useState('');
  const [priceStr, setPriceStr] = useState('');
  const [depStr, setDepStr] = useState('');
  const [shipStr, setShipStr] = useState('');
  const [etaStr, setEtaStr] = useState('۲ تا ۴ روز کاری');
  const [payMethod, setPayMethod] = useState('نقدی / کارت به کارت');

  if (!open) return null;

  const p = parseNum(priceStr);
  const d = parseNum(depStr);
  const s = parseNum(shipStr);

  const lines: string[] = [];
  lines.push(`${custName.trim() ? `سلام ${custName.trim()} عزیز،` : 'سلام وقت‌بخیر،'}`);
  lines.push(`پیش‌فاکتور سفارش شما از «امپراطور چرم»:`);
  if (prodName.trim()) {
    lines.push(`• محصول: ${prodName.trim()}${prodSize.trim() ? ` (سایز ${prodSize.trim()})` : ''}`);
  }
  if (Number.isFinite(p) && p > 0) {
    lines.push(`• قیمت کالا: ${fmt(p)} تومان`);
  }
  if (Number.isFinite(s) && s > 0) {
    lines.push(`• هزینه ارسال: ${fmt(s)} تومان`);
  }
  if (Number.isFinite(p) && p > 0) {
    const total = p + (Number.isFinite(s) && s > 0 ? s : 0);
    lines.push(`• جمع کل: ${fmt(total)} تومان`);
    if (Number.isFinite(d) && d > 0 && d < total) {
      lines.push(`• بیعانه ثبت سفارش: ${fmt(d)} تومان`);
      lines.push(`• مانده قابل پرداخت: ${fmt(total - d)} تومان`);
    }
  }
  lines.push(`• روش پرداخت: ${payMethod}`);
  if (etaStr.trim()) {
    lines.push(`• زمان تحویل تقریبی: ${etaStr.trim()}`);
  }
  lines.push(`در صورت تایید، لطفاً نام، شماره تماس و آدرس دقیق را ارسال بفرمایید.`);

  const unifiedQuote = lines.join('\n');
  const msgCount = (settings.quickMsgs || DEFAULT_QUICK_MESSAGES).length;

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
          <h3 className="text-base font-bold flex items-center gap-2 text-[#F9D896]">
            <MessageSquareText className="w-4 h-4 text-[#EAB967]" />
            <span>پیام‌های آماده و سازنده پیش‌فاکتور</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-[#3A2519] flex items-center justify-center text-[#EAB967]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex gap-1.5 p-2 border-b border-[#E6D8C5] dark:border-[#3E2A1D] bg-[#F4EBDD] dark:bg-[#170F0A]">
          <button
            type="button"
            onClick={() => setTab('templates')}
            className={`flex-1 min-h-[40px] text-xs sm:text-sm font-bold rounded-xl transition-colors ${
              tab === 'templates'
                ? 'gold-cta'
                : 'text-[#6A523F] dark:text-[#C6B19A]'
            }`}
          >
            پیام‌های آماده و قابل ویرایش ({toFaDigits(msgCount)})
          </button>
          <button
            type="button"
            onClick={() => setTab('quote')}
            className={`flex-1 min-h-[40px] text-xs sm:text-sm font-bold rounded-xl transition-colors ${
              tab === 'quote'
                ? 'gold-cta'
                : 'text-[#6A523F] dark:text-[#C6B19A]'
            }`}
          >
            سازنده‌ی پیش‌فاکتور متنی
          </button>
        </div>

        <div className="p-4 overflow-y-auto flex-1 space-y-4">
          {tab === 'templates' ? (
            <QuickMessagesToolInner settings={settings} onUpdate={onUpdate} />
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <FieldLabel>عنوان خطاب (اختیاری)</FieldLabel>
                  <InputBox value={custName} onChange={(e) => setCustName(e.target.value)} placeholder="مثلاً آقای رضایی" />
                </div>
                <div>
                  <FieldLabel>نام محصول</FieldLabel>
                  <InputBox value={prodName} onChange={(e) => setProdName(e.target.value)} placeholder="مثلاً کت چرم بره" />
                </div>
                <div>
                  <FieldLabel>سایز انتخابی</FieldLabel>
                  <InputBox value={prodSize} onChange={(e) => setProdSize(e.target.value)} placeholder="مثلاً ۵۰ / M" />
                </div>
                <div>
                  <FieldLabel>قیمت کالا (تومان)</FieldLabel>
                  <InputBox value={priceStr} onChange={(e) => setPriceStr(formatLiveAmount(e.target.value))} placeholder="مثلاً ۵٬۸۰۰٬۰۰۰" />
                </div>
                <div>
                  <FieldLabel>بیعانه (اختیاری - تومان)</FieldLabel>
                  <InputBox value={depStr} onChange={(e) => setDepStr(formatLiveAmount(e.target.value))} placeholder="مثلاً ۱٬۵۰۰٬۰۰۰" />
                </div>
                <div>
                  <FieldLabel>هزینه ارسال (تومان)</FieldLabel>
                  <InputBox value={shipStr} onChange={(e) => setShipStr(formatLiveAmount(e.target.value))} placeholder="مثلاً ۹۵٬۰۰۰" />
                </div>
                <div>
                  <FieldLabel>روش پرداخت</FieldLabel>
                  <SelectBox value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
                    <option value="نقدی / کارت به کارت">نقدی / کارت به کارت</option>
                    <option value="اقساطی اسنپ‌پی">اقساطی اسنپ‌پی</option>
                    <option value="اقساطی دیجی‌پی">اقساطی دیجی‌پی</option>
                    <option value="اقساطی ترب‌پی">اقساطی ترب‌پی</option>
                    <option value="بیعانه + تسویه زمان ارسال">بیعانه + تسویه زمان ارسال</option>
                  </SelectBox>
                </div>
                <div>
                  <FieldLabel>زمان تحویل</FieldLabel>
                  <InputBox value={etaStr} onChange={(e) => setEtaStr(e.target.value)} />
                </div>
              </div>

              <div className="bg-[#FFFDF9] dark:bg-[#140C08] border border-[#E1D0BA] dark:border-[#493223] rounded-2xl p-3.5 text-xs sm:text-sm whitespace-pre-line leading-relaxed">
                {unifiedQuote}
              </div>
              <CopyButton text={unifiedQuote} label="کپی پیام کامل" fullWidth />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
