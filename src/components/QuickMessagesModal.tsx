import React, { useState } from 'react';
import { X, MessageSquareText } from 'lucide-react';
import { fmt, parseNum, toFaDigits } from '../utils/persian';
import { CopyButton, FieldLabel, InputBox, SelectBox } from './ToolCard';

interface QuickMessagesModalProps {
  open: boolean;
  onClose: () => void;
}

export const QuickMessagesModal: React.FC<QuickMessagesModalProps> = ({ open, onClose }) => {
  const [tab, setTab] = useState<'quote' | 'templates'>('quote');

  // Unified quote builder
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

  const quickTemplates = [
    {
      title: 'اندازه‌گیری دقیق پا (کفش چرم)',
      text: `راهنمای اندازه‌گیری پا (امپراطور چرم):\n۱) روی برگ کاغذ کنار دیوار بایستید و پاشنه تا نوک بلندترین انگشت را علامت بزنید.\n۲) عصر اندازه بگیرید و هر دو پا را بسنجید (پای بزرگ‌تر ملاک است).\n۳) ۰٫۵ تا ۱ سانتی‌متر اضافه کنید؛ بین دو سایز، سایز بزرگ‌تر را انتخاب کنید.`,
    },
    {
      title: 'اندازه‌گیری سایز کت و لباس چرم',
      text: `برای انتخاب دقیق سایز کت/لباس چرم، لطفاً این ۴ اندازه را روی لباس نازک بگیرید و بفرستید:\n۱) دور سینه (cm)\n۲) دور کمر (cm)\n۳) قد لباس (cm)\n۴) قد آستین (cm)`,
    },
    {
      title: 'اطلاعات ارسال و ثبت سفارش',
      text: `لطفاً برای ثبت و ارسال بسته، این مشخصات را ارسال کنید:\n• نام و نام خانوادگی\n• شماره موبایل در دسترس\n• آدرس دقیق پستی\n• کد پستی ۱۰ رقمی`,
    },
    {
      title: 'توصیه نگهداری و واکس چرم طبیعی',
      text: `نکته نگهداری از چرم طبیعی: پس از استفاده در رطوبت، چرم را در دمای اتاق خشک کنید (نه کنار بخاری). هر ۳ تا ۴ ماه یک‌بار با کرم یا واکس مخصوص چرم تغذیه کنید تا نرم و بدون ترک بماند.`,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#1C1917] w-full sm:max-w-2xl max-h-[90vh] rounded-t-2xl sm:rounded-2xl border border-[#E7E2DA] dark:border-[#2E2925] text-[#1C1917] dark:text-[#F5F2EC] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-[#E7E2DA] dark:border-[#2E2925] bg-[#FAF8F5] dark:bg-[#141210]">
          <h3 className="text-base font-semibold flex items-center gap-2">
            <MessageSquareText className="w-4 h-4 text-[#7C3F1D] dark:text-[#E59866]" />
            <span>پیام‌های آماده و پیش‌فاکتور مشتری</span>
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

        <div className="flex gap-1 p-2 border-b border-[#E7E2DA] dark:border-[#2E2925] bg-[#FAF8F5] dark:bg-[#141210]">
          <button
            type="button"
            onClick={() => setTab('quote')}
            className={`flex-1 min-h-[40px] text-xs sm:text-sm font-medium rounded-lg ${
              tab === 'quote'
                ? 'bg-white dark:bg-[#26221F] text-[#1C1917] dark:text-[#F5F2EC] shadow-xs'
                : 'text-[#78716C] dark:text-[#A8A29E]'
            }`}
          >
            سازنده‌ی پیش‌فاکتور پیامکی
          </button>
          <button
            type="button"
            onClick={() => setTab('templates')}
            className={`flex-1 min-h-[40px] text-xs sm:text-sm font-medium rounded-lg ${
              tab === 'templates'
                ? 'bg-white dark:bg-[#26221F] text-[#1C1917] dark:text-[#F5F2EC] shadow-xs'
                : 'text-[#78716C] dark:text-[#A8A29E]'
            }`}
          >
            پیام‌های پرکاربرد دایرکت ({toFaDigits(quickTemplates.length)})
          </button>
        </div>

        <div className="p-4 overflow-y-auto flex-1 space-y-4">
          {tab === 'quote' ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <FieldLabel>نام مشتری</FieldLabel>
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
                  <InputBox value={priceStr} onChange={(e) => setPriceStr(e.target.value)} placeholder="مثلاً ۵٬۸۰۰٬۰۰۰" />
                </div>
                <div>
                  <FieldLabel>بیعانه (اختیاری - تومان)</FieldLabel>
                  <InputBox value={depStr} onChange={(e) => setDepStr(e.target.value)} placeholder="مثلاً ۱٬۵۰۰٬۰۰۰" />
                </div>
                <div>
                  <FieldLabel>هزینه ارسال (تومان)</FieldLabel>
                  <InputBox value={shipStr} onChange={(e) => setShipStr(e.target.value)} placeholder="مثلاً ۹۵٬۰۰۰" />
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

              <div className="bg-[#FAF8F5] dark:bg-[#141210] border border-[#E7E2DA] dark:border-[#2E2925] rounded-lg p-3 text-xs sm:text-sm whitespace-pre-line leading-relaxed">
                {unifiedQuote}
              </div>
              <CopyButton text={unifiedQuote} label="کپی پیام کامل برای ارسال به مشتری" />
            </div>
          ) : (
            <div className="space-y-3">
              {quickTemplates.map((tpl) => (
                <div
                  key={tpl.title}
                  className="p-3 bg-[#FAF8F5] dark:bg-[#141210] border border-[#E7E2DA] dark:border-[#2E2925] rounded-xl space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-[#5C2D12] dark:text-[#E59866]">
                      {tpl.title}
                    </h4>
                    <CopyButton text={tpl.text} label="کپی پیام" className="!min-h-[36px] !px-2.5 !text-xs" />
                  </div>
                  <p className="text-xs text-[#44403C] dark:text-[#C4BDB5] whitespace-pre-line leading-relaxed">
                    {tpl.text}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
