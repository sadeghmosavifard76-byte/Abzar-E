import React, { useEffect, useRef, useState } from 'react';
import { Calculator, Check, Copy, Delete, X } from 'lucide-react';
import {
  applyPastedValue,
  applyPercent,
  backspace,
  CalcOperator,
  CalcState,
  calculateEquals,
  clearAll,
  clearEntry,
  formatCalcDisplay,
  getCopyableValue,
  inputDecimal,
  inputDigit,
  inputOperator,
  loadCalcState,
  normalizeCalcDigits,
  saveCalcState,
  toggleSign,
} from '../utils/calculator';
import { copyText } from '../utils/persian';

interface FloatingCalculatorProps {
  open: boolean;
  onClose: () => void;
}

const CALC_DIGIT_MODE_KEY = 'emperor_calc_digits_v1';

function isEditableOutside(target: EventTarget | null, container: HTMLElement | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (container && container.contains(target)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable;
}

function hasBlockingModalOpen(): boolean {
  // Other app modals use z-50 fixed full-screen overlays; skip global keys when one is open.
  return !!document.querySelector('.fixed.inset-0.z-50');
}

export const FloatingCalculator: React.FC<FloatingCalculatorProps> = ({ open, onClose }) => {
  const [state, setState] = useState<CalcState>(() => loadCalcState());
  const [digitMode, setDigitMode] = useState<'fa' | 'en'>(() => {
    try {
      return localStorage.getItem(CALC_DIGIT_MODE_KEY) === 'en' ? 'en' : 'fa';
    } catch {
      return 'fa';
    }
  });
  const [copied, setCopied] = useState(false);
  const [kbBuffer, setKbBuffer] = useState('');
  const panelRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    saveCalcState(state);
  }, [state]);

  useEffect(() => {
    try {
      localStorage.setItem(CALC_DIGIT_MODE_KEY, digitMode);
    } catch {
      // Ignore storage errors
    }
  }, [digitMode]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    const val = getCopyableValue(state);
    if (!val) return;
    const ok = await copyText(val);
    if (!ok) return;
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1400);
  };

  const applyChar = (rawChar: string) => {
    const norm = normalizeCalcDigits(rawChar);
    if (/^\d$/.test(norm)) {
      setState((prev) => inputDigit(prev, norm));
      return;
    }
    if (norm === '.') {
      setState((prev) => inputDecimal(prev));
      return;
    }
    if (norm === '+' || norm === '-' || norm === '*' || norm === '/') {
      setState((prev) => inputOperator(prev, norm as CalcOperator, digitMode));
      return;
    }
    if (norm === '%') {
      setState((prev) => applyPercent(prev, digitMode));
      return;
    }
    if (norm === '=' || norm === '\n') {
      setState((prev) => calculateEquals(prev, digitMode));
    }
  };

  // Physical keyboard support (isolated from other modals & external form fields)
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (hasBlockingModalOpen()) return;
      if (isEditableOutside(e.target, panelRef.current)) return;

      // Allow standard Ctrl/Cmd+C and Ctrl/Cmd+V shortcuts
      if (e.ctrlKey || e.metaKey || e.altKey) {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && !window.getSelection()?.toString()) {
          e.preventDefault();
          void handleCopy();
        }
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        setState((prev) => calculateEquals(prev, digitMode));
        return;
      }

      if (e.key === 'Backspace') {
        e.preventDefault();
        setState((prev) => backspace(prev));
        return;
      }

      if (e.key === 'Delete') {
        e.preventDefault();
        setState((prev) => clearEntry(prev));
        return;
      }

      const norm = normalizeCalcDigits(e.key);
      if (
        /^\d$/.test(norm) ||
        norm === '.' ||
        norm === '+' ||
        norm === '-' ||
        norm === '*' ||
        norm === '/' ||
        norm === '%'
      ) {
        e.preventDefault();
        applyChar(e.key);
      }
    };

    const onPaste = (e: ClipboardEvent) => {
      if (hasBlockingModalOpen()) return;
      if (isEditableOutside(e.target, panelRef.current)) return;
      const text = e.clipboardData?.getData('text/plain') || '';
      if (!text) return;
      e.preventDefault();
      setState((prev) => applyPastedValue(prev, text));
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('paste', onPaste);
    };
  });

  if (!open) return null;

  const formattedMain = state.error
    ? state.error
    : formatCalcDisplay(state.display, digitMode);

  const rawLen = formattedMain.length;
  const displaySizeClass = state.error
    ? 'text-base sm:text-lg font-bold text-rose-400'
    : rawLen > 17
      ? 'text-lg sm:text-xl font-extrabold'
      : rawLen > 12
        ? 'text-2xl font-extrabold'
        : 'text-[28px] sm:text-3xl font-extrabold';

  const digitBtnClass =
    'h-[46px] rounded-xl text-base sm:text-lg font-extrabold bg-[var(--surface-alt)] text-[var(--ink)] border border-[var(--surface-border)] hover:border-[var(--accent)]/60 hover:brightness-98 active:scale-[0.95] transition-all flex items-center justify-center select-none cursor-pointer tabular-nums';
  const utilityBtnClass =
    'h-[42px] rounded-xl text-xs sm:text-sm font-extrabold bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)] border border-[var(--surface-border)] hover:border-[var(--accent)]/55 active:scale-[0.95] transition-all flex items-center justify-center select-none cursor-pointer';
  const opBtnBaseClass =
    'h-[46px] rounded-xl text-lg font-extrabold border active:scale-[0.95] transition-all flex items-center justify-center select-none cursor-pointer';

  const getOpBtnClass = (op: CalcOperator) => {
    const isActive = state.operator === op && state.waitingForOperand && !state.error;
    return isActive
      ? `${opBtnBaseClass} gold-cta border-white/40 ring-2 ring-[var(--accent)]/50`
      : `${opBtnBaseClass} bg-[var(--accent-soft)] text-[var(--ink)] border-[var(--accent)]/40 hover:border-[var(--accent)]`;
  };

  const displayDigits = digitMode === 'fa'
    ? ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']
    : ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

  const handleMobileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (!val) return;
    for (const ch of val) {
      applyChar(ch);
    }
    setKbBuffer('');
  };

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="ماشین‌حساب"
      aria-modal="false"
      data-floating-calc-panel="1"
      onClick={(e) => e.stopPropagation()}
      className="motion-modal-in fixed z-[45] left-3 right-3 sm:right-auto sm:left-5 bottom-[calc(7.5rem+env(safe-area-inset-bottom))] sm:w-[324px] max-w-[360px] mx-auto sm:mx-0 max-h-[calc(100svh-8.5rem-env(safe-area-inset-bottom))] overflow-y-auto rounded-3xl atelier-card border border-[var(--surface-border)] shadow-[0_22px_50px_-12px_rgba(12,6,2,0.55)]"
    >
      {/* Compact Leather Header */}
      <div className="leather-surface px-3.5 py-2.5 flex items-center justify-between gap-2 border-b border-[var(--leather-border)]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-black/25 border border-[var(--accent)]/45 flex items-center justify-center text-[var(--accent-hi)] shrink-0">
            <Calculator className="w-4 h-4" />
          </span>
          <h3 className="text-sm font-extrabold text-[var(--leather-text)] truncate">
            ماشین‌حساب
          </h3>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setDigitMode((m) => (m === 'fa' ? 'en' : 'fa'))}
            title="تغییر نوع ارقام (فارسی / انگلیسی)"
            aria-label="تغییر نوع ارقام"
            className="h-7 px-2 rounded-lg bg-black/25 border border-[var(--accent)]/35 text-[11px] font-bold text-[var(--accent-hi)] hover:bg-black/40 transition-colors cursor-pointer"
          >
            {digitMode === 'fa' ? 'فارسی' : 'EN'}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن ماشین‌حساب"
            title="بستن"
            className="w-7 h-7 rounded-lg bg-black/25 border border-white/10 text-[var(--leather-text)] hover:text-[var(--accent-hi)] hover:bg-black/40 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Display Screen (tap directly to open mobile numeric keyboard if desired) */}
      <div className="p-3 space-y-2.5">
        <div
          className="relative rounded-2xl px-3.5 py-2.5 border border-[var(--accent)]/35 overflow-hidden"
          style={{
            background:
              'linear-gradient(180deg, color-mix(in srgb, var(--leather-lo) 92%, black) 0%, color-mix(in srgb, var(--leather-mid) 88%, black) 100%)',
          }}
        >
          {/* Hidden-visual input stays available for paste/hardware focus without popping mobile keyboard on display tap */}
          <input
            ref={inputRef}
            type="text"
            inputMode="decimal"
            value={kbBuffer}
            onChange={handleMobileInputChange}
            aria-label="ورود عدد با صفحه‌کلید"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="absolute inset-0 w-full h-full opacity-0 pointer-events-none"
            tabIndex={-1}
          />

          {/* Top Row: Fixed-height Expression Trail & Copy Button */}
          <div className="flex items-center justify-between gap-2 h-[22px]">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                void handleCopy();
              }}
              disabled={!!state.error}
              aria-label="کپی نتیجه"
              title="کپی نتیجه"
              className={`h-6 px-2 rounded-md text-[10px] font-bold inline-flex items-center gap-1 transition-all shrink-0 cursor-pointer disabled:opacity-40 ${
                copied
                  ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                  : 'bg-white/10 text-[var(--accent-hi)] hover:bg-white/20 border border-white/10'
              }`}
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'کپی شد' : 'کپی'}</span>
            </button>

            <span
              dir="ltr"
              className="text-[11px] text-[var(--leather-sub)] truncate tabular-nums min-w-0 text-left"
            >
              {state.expression || ''}
            </span>
          </div>

          {/* Main Result Number: Fixed height so panel never shifts while typing or showing errors */}
          <div
            dir={state.error ? 'rtl' : 'ltr'}
            aria-live="polite"
            className={`mt-1.5 h-[44px] flex items-center overflow-x-auto whitespace-nowrap tracking-tight tabular-nums select-text ${
              state.error ? 'text-right justify-start' : 'justify-end text-right text-[var(--leather-text)]'
            } ${displaySizeClass}`}
          >
            {formattedMain}
          </div>
        </div>

        {/* Keypad — Always LTR for muscle-memory accuracy */}
        <div dir="ltr" className="grid grid-cols-4 gap-2">
          {/* Row 1: Utility */}
          <button
            type="button"
            onClick={() => setState(clearAll())}
            aria-label="پاک کردن کامل"
            title="پاک کردن کامل"
            className={`${utilityBtnClass} text-rose-600 dark:text-rose-400`}
          >
            C
          </button>
          <button
            type="button"
            onClick={() => setState((prev) => clearEntry(prev))}
            aria-label="پاک کردن ورودی جاری"
            title="پاک کردن ورودی جاری (Delete)"
            className={utilityBtnClass}
          >
            CE
          </button>
          <button
            type="button"
            onClick={() => setState((prev) => backspace(prev))}
            aria-label="حذف آخرین رقم"
            title="حذف آخرین رقم (Backspace)"
            className={utilityBtnClass}
          >
            <Delete className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setState((prev) => inputOperator(prev, '/', digitMode))}
            aria-label="تقسیم"
            className={getOpBtnClass('/')}
          >
            ÷
          </button>

          {/* Row 2: 7 8 9 × */}
          {(['7', '8', '9'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setState((prev) => inputDigit(prev, d))}
              className={digitBtnClass}
            >
              {displayDigits[Number(d)]}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setState((prev) => inputOperator(prev, '*', digitMode))}
            aria-label="ضرب"
            className={getOpBtnClass('*')}
          >
            ×
          </button>

          {/* Row 3: 4 5 6 − */}
          {(['4', '5', '6'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setState((prev) => inputDigit(prev, d))}
              className={digitBtnClass}
            >
              {displayDigits[Number(d)]}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setState((prev) => inputOperator(prev, '-', digitMode))}
            aria-label="تفریق"
            className={getOpBtnClass('-')}
          >
            −
          </button>

          {/* Row 4: 1 2 3 + */}
          {(['1', '2', '3'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setState((prev) => inputDigit(prev, d))}
              className={digitBtnClass}
            >
              {displayDigits[Number(d)]}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setState((prev) => inputOperator(prev, '+', digitMode))}
            aria-label="جمع"
            className={getOpBtnClass('+')}
          >
            +
          </button>

          {/* Row 5: ± 0 . % */}
          <button
            type="button"
            onClick={() => setState((prev) => toggleSign(prev))}
            aria-label="تغییر علامت مثبت و منفی"
            className={digitBtnClass}
          >
            ±
          </button>
          <button
            type="button"
            onClick={() => setState((prev) => inputDigit(prev, '0'))}
            className={digitBtnClass}
          >
            {displayDigits[0]}
          </button>
          <button
            type="button"
            onClick={() => setState((prev) => inputDecimal(prev))}
            aria-label="ممیز اعشار"
            className={digitBtnClass}
          >
            {digitMode === 'fa' ? '٫' : '.'}
          </button>
          <button
            type="button"
            onClick={() => setState((prev) => applyPercent(prev, digitMode))}
            aria-label="درصد"
            className={`${opBtnBaseClass} bg-[var(--accent-soft)] text-[var(--ink)] border-[var(--accent)]/40 hover:border-[var(--accent)] text-base`}
          >
            {digitMode === 'fa' ? '٪' : '%'}
          </button>

          {/* Row 6: Prominent Equals */}
          <button
            type="button"
            onClick={() => setState((prev) => calculateEquals(prev, digitMode))}
            aria-label="مساوی"
            className="col-span-4 h-[46px] rounded-xl gold-cta text-xl font-extrabold flex items-center justify-center active:scale-[0.97] transition-all cursor-pointer border border-white/35"
          >
            =
          </button>
        </div>
      </div>
    </div>
  );
};
