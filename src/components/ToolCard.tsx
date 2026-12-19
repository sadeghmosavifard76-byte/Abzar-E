import React, { createContext, useContext, useState } from 'react';
import {
  Star,
  Copy,
  Check,
  SlidersHorizontal,
  AlertTriangle,
  ChevronRight,
  Trash2,
  HelpCircle,
} from 'lucide-react';
import { copyText } from '../utils/persian';
import { TOOLS_META } from '../data/defaults';
import { ToolHeroBanner, ToolSvgIcon } from './ToolVisuals';

export type ToolSkin = 'leather' | 'cream';

const ToolSkinContext = createContext<ToolSkin>('cream');
export const useToolSkin = () => useContext(ToolSkinContext);
export const ToolSkinProvider: React.FC<{ skin: ToolSkin; children: React.ReactNode }> = ({
  skin,
  children,
}) => <ToolSkinContext.Provider value={skin}>{children}</ToolSkinContext.Provider>;

interface ToolCardProps {
  id: string;
  title: string;
  icon: string;
  skin?: ToolSkin;
  wide?: boolean;
  isFav: boolean;
  onToggleFav: (id: string) => void;
  onClear: () => void;
  onEditTable?: () => void;
  editLabel?: string;
  onBack?: () => void;
  showHero?: boolean;
  children: React.ReactNode;
}

export const ToolCard: React.FC<ToolCardProps> = ({
  id,
  title,
  skin = 'cream',
  wide,
  isFav,
  onToggleFav,
  onClear,
  onEditTable,
  editLabel = 'ویرایش جدول',
  onBack,
  showHero = true,
  children,
}) => {
  const isLeather = skin === 'leather';
  const [showHelp, setShowHelp] = useState(false);
  const meta = TOOLS_META.find((t) => t.id === id);

  return (
    <ToolSkinContext.Provider value={skin}>
      <section
        id={`tool-${id}`}
        data-t={id}
        className={`motion-enter rounded-3xl p-4 sm:p-5 flex flex-col gap-3.5 transition-all overflow-hidden ${
          isLeather
            ? 'leather-surface leather-stitch text-[var(--leather-text)]'
            : 'atelier-card shadow-[0_12px_30px_-12px_rgba(24,14,8,0.18)]'
        } ${wide ? 'lg:col-span-2' : ''}`}
      >
        {/* Mockup Top Bar: Right Back / Title / Left Utility Icon & Star */}
        <div
          className={`flex items-center justify-between gap-2 pb-2.5 border-b ${
            isLeather
              ? 'border-[var(--leather-border)]/80'
              : 'border-[var(--surface-border)]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="بازگشت به ابزارها"
                className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center transition-all active:scale-95 shrink-0 ${
                  isLeather
                    ? 'hover:bg-white/10 text-[var(--accent-hi)]'
                    : 'hover:bg-[var(--surface-alt)] atelier-accent-text'
                }`}
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
            <div className="w-8 h-8 rounded-xl border border-[var(--accent)]/45 flex items-center justify-center shrink-0"
              style={{
                background: 'linear-gradient(180deg, var(--leather-hi) 0%, var(--leather-lo) 100%)',
              }}
            >
              <ToolSvgIcon id={id} className="w-5 h-5" />
            </div>
            <h3
              className={`text-base sm:text-lg font-bold leading-snug truncate ${
                isLeather
                  ? 'text-[var(--leather-text)]'
                  : 'text-[var(--ink)]'
              }`}
            >
              {title}
            </h3>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {onEditTable && (
              <button
                type="button"
                onClick={onEditTable}
                title={editLabel}
                className={`min-h-[40px] px-2.5 text-xs font-medium rounded-xl flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  isLeather
                    ? 'bg-[#2C1C12] border border-[#5B3D28] text-[#E8BC70] hover:bg-[#3A2518]'
                    : 'bg-[#F2E7D8] dark:bg-[#2C1C12] border border-[#DEC9AE] dark:border-[#4C3424] text-[#5C3317] dark:text-[#E8BC70] hover:bg-[#EBDCC7]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{editLabel}</span>
              </button>
            )}
            {meta?.desc && (
              <button
                type="button"
                onClick={() => setShowHelp((v) => !v)}
                aria-label="راهنمای ابزار"
                title="راهنما و مثال"
                className={`min-h-[38px] min-w-[38px] px-2 text-xs font-medium rounded-xl flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                  showHelp
                    ? 'bg-[#E8B763]/20 text-[#9C5C1D] dark:text-[#F0C87D] border border-[#E8B763]/50'
                    : isLeather
                    ? 'text-[#C6B19A] hover:text-[#F8EBD7] hover:bg-[#2F1E14]'
                    : 'text-[#846C55] hover:text-[#4E2F1B] hover:bg-[#EFE4D4] dark:hover:bg-[#2C1C12]'
                }`}
              >
                <HelpCircle className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">راهنما</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onToggleFav(id)}
              title={isFav ? 'حذف از برگزیده‌ها' : 'افزودن به برگزیده‌ها'}
              aria-label={isFav ? 'حذف از برگزیده‌ها' : 'افزودن به برگزیده‌ها'}
              className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center transition-colors ${
                isFav
                  ? 'text-[#E8B763] bg-[#E8B763]/15 border border-[#E8B763]/40'
                  : isLeather
                  ? 'text-[#B59F89] hover:text-[#E8B763] hover:bg-[#2F1E14]'
                  : 'text-[#9C8874] hover:text-[#C5832B] hover:bg-[#EFE4D4] dark:hover:bg-[#2C1C12]'
              }`}
            >
              <Star className={`w-4 h-4 ${isFav ? 'fill-[#E8B763]' : ''}`} />
            </button>
          </div>
        </div>

        {showHero && <ToolHeroBanner toolId={id} dark={isLeather} />}

        {showHelp && meta?.desc && (
          <div
            className={`text-xs leading-relaxed px-3 py-2 rounded-xl border ${
              isLeather
                ? 'bg-[#170E09]/70 border-[#4A3222]/80 text-[#DFCBB4]'
                : 'bg-[#F3E9DB]/80 dark:bg-[#170E09]/70 border-[#E2D2BC] dark:border-[#3E2A1D] text-[#5B3A23] dark:text-[#D5C0A7]'
            }`}
          >
            <span>{meta.desc}</span>
            {meta.example && (
              <span
                className={`block mt-0.5 text-[11px] ${
                  isLeather ? 'text-[#E8BC70]' : 'text-[#8C521B] dark:text-[#E8BC70]'
                }`}
              >
                مثال: {meta.example}
              </span>
            )}
          </div>
        )}

        <div className="flex flex-col gap-3">{children}</div>

        {/* Bottom compact Clear action */}
        <div className="pt-0.5 flex justify-end">
          <button
            type="button"
            onClick={onClear}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              isLeather
                ? 'bg-[#170E09]/85 border border-[#5B3E28] text-[#DFCBB4] hover:bg-[#25170F]'
                : 'bg-[#F3E9DB] dark:bg-[#281A11] border border-[#DECBAE] dark:border-[#493223] text-[#5B3A23] dark:text-[#DFCBB4] hover:bg-[#EADBC7] dark:hover:bg-[#332116]'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>پاک کردن</span>
          </button>
        </div>
      </section>
    </ToolSkinContext.Provider>
  );
};

export const CopyButton: React.FC<{
  text: string;
  label?: string;
  className?: string;
  fullWidth?: boolean;
}> = ({ text, label = 'کپی نتیجه', className = '', fullWidth = false }) => {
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
      className={`${fullWidth ? 'w-full' : ''} min-h-[44px] px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed ${
        copied
          ? 'motion-pop bg-emerald-600 text-white shadow-sm'
          : 'gold-cta'
      } ${className}`}
    >
      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
      <span>{copied ? 'کپی شد' : label}</span>
    </button>
  );
};

export const SegmentedToggle: React.FC<{
  options: { value: string; label: string }[];
  value: string;
  onChange: (val: string) => void;
}> = ({ options, value, onChange }) => {
  const skin = useToolSkin();
  const isLeather = skin === 'leather';

  return (
    <div
      className={`flex gap-1.5 p-1 rounded-xl border ${
        isLeather
          ? 'bg-[var(--leather-lo)]/80 border-[var(--leather-border)]'
          : 'bg-[var(--surface-alt)] border-[var(--surface-border)]'
      }`}
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`flex-1 min-h-[40px] px-2 text-xs sm:text-sm font-semibold rounded-lg transition-all whitespace-nowrap ${
              active
                ? 'gold-cta'
                : isLeather
                ? 'text-[var(--leather-sub)] hover:text-[var(--leather-text)]'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
};

export const SizeWarning: React.FC<{ customText?: string }> = ({
  customText = 'چرم طبیعی کش نمی‌آید؛ تقریبی است و جدول خود برند را ملاک بگیرید.',
}) => {
  const skin = useToolSkin();
  const isLeather = skin === 'leather';

  return (
    <div
      className={`text-xs flex items-center gap-2 rounded-xl px-3 py-2.5 border ${
        isLeather
          ? 'bg-[#2C1C10] border-[#6A4A28] text-[#F0C87D]'
          : 'bg-[#FCEAC6] dark:bg-[#2F2010] border-[#E7BC6C] dark:border-[#765224] text-[#5B3510] dark:text-[#F0C87D]'
      }`}
    >
      <AlertTriangle className="w-4 h-4 text-[#C57D1E] dark:text-[#EBB760] shrink-0" />
      <span className="leading-relaxed">{customText}</span>
    </div>
  );
};

export const FieldLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const skin = useToolSkin();
  const isLeather = skin === 'leather';

  return (
    <label
      className={`block text-xs font-semibold mb-1 ${
        isLeather
          ? 'text-[#E7D4BD]'
          : 'text-[#553B28] dark:text-[#DFCBB4]'
      }`}
    >
      {children}
    </label>
  );
};

export const InputBox: React.FC<
  React.InputHTMLAttributes<HTMLInputElement> & { error?: boolean; unit?: string }
> = ({ className = '', error, unit, ...props }) => {
  const skin = useToolSkin();
  const isLeather = skin === 'leather';

  const inputEl = (
    <input
      {...props}
      dir="auto"
      className={`w-full min-h-[44px] ${unit ? 'pl-14 pr-3' : 'px-3'} py-2 text-base border rounded-xl focus:outline-none focus:ring-2 transition-colors tabular-nums ${
        isLeather
          ? 'bg-[#140C08] text-[#FAF2E6] placeholder:text-[#7E6753] focus:ring-[#D99F45]/35 focus:border-[#D99F45]'
          : 'bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6] placeholder:text-[#A4907B] dark:placeholder:text-[#7E6753] focus:ring-[#C5832B]/30 focus:border-[#C5832B]'
      } ${
        error
          ? 'border-red-400'
          : isLeather
          ? 'border-[#4D3423]'
          : 'border-[#E0CEB6] dark:border-[#493223]'
      } ${className}`}
    />
  );

  if (!unit) return inputEl;

  return (
    <div className="relative">
      {inputEl}
      <span
        className={`absolute left-3 top-1/2 -translate-y-1/2 text-xs pointer-events-none ${
          isLeather ? 'text-[#B59C82]' : 'text-[#846C55]'
        }`}
      >
        {unit}
      </span>
    </div>
  );
};

export const SelectBox: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = ({
  className = '',
  children,
  ...props
}) => {
  const skin = useToolSkin();
  const isLeather = skin === 'leather';

  return (
    <select
      {...props}
      className={`w-full min-h-[44px] px-3 py-2 text-base border rounded-xl focus:outline-none focus:ring-2 transition-colors ${
        isLeather
          ? 'bg-[#140C08] border-[#4D3423] text-[#FAF2E6] focus:ring-[#D99F45]/35 focus:border-[#D99F45]'
          : 'bg-[#FFFDF9] dark:bg-[#140C08] border-[#E0CEB6] dark:border-[#493223] text-[#22150D] dark:text-[#FAF2E6] focus:ring-[#C5832B]/30 focus:border-[#C5832B]'
      } ${className}`}
    >
      {children}
    </select>
  );
};

export const OutputBox: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  const skin = useToolSkin();
  const isLeather = skin === 'leather';

  return (
    <div
      data-o="1"
      className={`rounded-2xl p-4 text-sm tabular-nums ${
        isLeather
          ? 'gold-result-panel text-[var(--leather-text)]'
          : 'bg-[#FFFDF9] dark:bg-[var(--leather-lo)] border border-[var(--surface-border)] text-[var(--ink)] shadow-xs'
      } ${className}`}
    >
      {children}
    </div>
  );
};
