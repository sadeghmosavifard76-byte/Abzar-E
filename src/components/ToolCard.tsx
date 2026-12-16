import React, { useState } from 'react';
import { Star, RotateCcw, Copy, Check, SlidersHorizontal, AlertTriangle } from 'lucide-react';
import { copyText } from '../utils/persian';

interface ToolCardProps {
  id: string;
  title: string;
  icon: string;
  wide?: boolean;
  isFav: boolean;
  onToggleFav: (id: string) => void;
  onClear: () => void;
  onEditTable?: () => void;
  editLabel?: string;
  children: React.ReactNode;
}

export const ToolCard: React.FC<ToolCardProps> = ({
  id,
  title,
  icon,
  wide,
  isFav,
  onToggleFav,
  onClear,
  onEditTable,
  editLabel = 'ویرایش جدول',
  children,
}) => {
  return (
    <section
      id={`tool-${id}`}
      data-t={id}
      className={`bg-white dark:bg-[#1C1917] border border-[#E7E2DA] dark:border-[#2E2925] rounded-xl p-4 sm:p-5 flex flex-col gap-3.5 transition-colors ${
        wide ? 'lg:col-span-2' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2 border-b border-[#F1EDE6] dark:border-[#2E2925] pb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-lg shrink-0" aria-hidden="true">
            {icon}
          </span>
          <h3 className="text-[15px] sm:text-base font-semibold text-[#1C1917] dark:text-[#F5F2EC] leading-snug">
            {title}
          </h3>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {onEditTable && (
            <button
              type="button"
              onClick={onEditTable}
              title={editLabel}
              className="min-h-[40px] px-2.5 text-xs font-medium text-[#7C3F1D] dark:text-[#E59866] hover:bg-[#FAF5F0] dark:hover:bg-[#2A2420] rounded-lg flex items-center gap-1 transition-colors whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{editLabel}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClear}
            title="پاک‌کردن ورودی‌ها"
            className="min-h-[40px] min-w-[40px] px-2 text-xs text-[#78716C] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F5F2EC] hover:bg-[#FAF8F5] dark:hover:bg-[#2A2420] rounded-lg flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">پاک‌کردن</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleFav(id)}
            title={isFav ? 'حذف از برگزیده‌ها' : 'افزودن به برگزیده‌ها'}
            aria-label={isFav ? 'حذف از برگزیده‌ها' : 'افزودن به برگزیده‌ها'}
            className={`min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center transition-colors ${
              isFav
                ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-950'
                : 'text-[#A8A29E] hover:text-amber-500 hover:bg-[#FAF8F5] dark:hover:bg-[#2A2420]'
            }`}
          >
            <Star className={`w-4 h-4 ${isFav ? 'fill-amber-400' : ''}`} />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
};

export const CopyButton: React.FC<{ text: string; label?: string; className?: string }> = ({
  text,
  label = 'کپی نتیجه',
  className = '',
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!text) return;
    const ok = await copyText(text);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      disabled={!text}
      className={`min-h-[42px] px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed ${
        copied
          ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
          : 'bg-[#FAF8F5] dark:bg-[#26221F] border-[#E7E2DA] dark:border-[#3A332E] text-[#5C2D12] dark:text-[#E59866] hover:bg-[#F3EDE4] dark:hover:bg-[#312B27]'
      } ${className}`}
    >
      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
      <span>{copied ? 'کپی شد' : label}</span>
    </button>
  );
};

export const SizeWarning: React.FC = () => (
  <p className="text-xs text-[#78716C] dark:text-[#A8A29E] flex items-center gap-1.5 pt-2 border-t border-[#F1EDE6] dark:border-[#2E2925]">
    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
    <span>تقریبی است؛ جدول خود برند را ملاک بگیرید.</span>
  </p>
);

export const FieldLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <label className="block text-xs font-medium text-[#57534E] dark:text-[#C4BDB5] mb-1">
    {children}
  </label>
);

export const InputBox: React.FC<
  React.InputHTMLAttributes<HTMLInputElement> & { error?: boolean }
> = ({ className = '', error, ...props }) => (
  <input
    {...props}
    dir="auto"
    className={`w-full min-h-[44px] px-3 py-2 text-base bg-[#FAF8F5] dark:bg-[#141210] border rounded-lg text-[#1C1917] dark:text-[#F5F2EC] placeholder:text-[#A8A29E] dark:placeholder:text-[#78716C] focus:outline-none focus:ring-2 focus:ring-[#7C3F1D]/30 dark:focus:ring-[#D97736]/35 focus:border-[#7C3F1D] dark:focus:border-[#D97736] transition-colors tabular-nums ${
      error ? 'border-red-400' : 'border-[#E7E2DA] dark:border-[#3A332E]'
    } ${className}`}
  />
);

export const SelectBox: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = ({
  className = '',
  children,
  ...props
}) => (
  <select
    {...props}
    className={`w-full min-h-[44px] px-3 py-2 text-base bg-[#FAF8F5] dark:bg-[#141210] border border-[#E7E2DA] dark:border-[#3A332E] rounded-lg text-[#1C1917] dark:text-[#F5F2EC] focus:outline-none focus:ring-2 focus:ring-[#7C3F1D]/30 dark:focus:ring-[#D97736]/35 focus:border-[#7C3F1D] dark:focus:border-[#D97736] transition-colors ${className}`}
  >
    {children}
  </select>
);

export const OutputBox: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => (
  <div
    data-o="1"
    className={`bg-[#FAF8F5] dark:bg-[#141210] border border-[#E7E2DA] dark:border-[#2E2925] rounded-lg p-3.5 text-sm text-[#1C1917] dark:text-[#F5F2EC] tabular-nums ${className}`}
  >
    {children}
  </div>
);
