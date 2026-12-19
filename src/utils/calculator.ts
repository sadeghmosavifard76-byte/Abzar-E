// Precision-safe, standalone general calculator engine for Emperor Tools.
// Zero external dependencies; normalizes Persian, Arabic, and English digits.

export type CalcOperator = '+' | '-' | '*' | '/';

export interface CalcState {
  /** Canonical English numeric string currently shown on the display (e.g. "0", "-12.5", "12."). */
  display: string;
  /** Left-hand operand waiting for the pending operator. */
  accumulator: number | null;
  /** Pending binary operator. */
  operator: CalcOperator | null;
  /** When true, next digit replaces `display` instead of appending. */
  waitingForOperand: boolean;
  /** Last evaluated binary operator (for repeated `=` presses). */
  lastOperator: CalcOperator | null;
  /** Last evaluated right-hand operand (for repeated `=` presses). */
  lastOperand: number | null;
  /** Human-readable expression trail shown above the main display. */
  expression: string;
  /** Localized error message (e.g. division by zero), or null. */
  error: string | null;
}

export const INITIAL_CALC_STATE: CalcState = {
  display: '0',
  accumulator: null,
  operator: null,
  waitingForOperand: false,
  lastOperator: null,
  lastOperand: null,
  expression: '',
  error: null,
};

export const CALC_STORAGE_KEY = 'emperor_calc_state_v1';
const MAX_INPUT_DIGITS = 15;
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export const OPERATOR_SYMBOL: Record<CalcOperator, string> = {
  '+': '+',
  '-': '−',
  '*': '×',
  '/': '÷',
};

/** Normalize Persian/Arabic digits and separators to canonical English numeric chars. */
export function normalizeCalcDigits(raw: string): string {
  return String(raw ?? '')
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/[٫]/g, '.')
    .replace(/[−–—]/g, '-')
    .replace(/[×xX]/g, '*')
    .replace(/[÷]/g, '/');
}

export function toFaCalcDigits(str: string): string {
  return String(str).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

function decimalPlaces(n: number): number {
  if (!Number.isFinite(n)) return 0;
  const s = n.toString().toLowerCase();
  if (s.includes('e-')) {
    const [base, expStr] = s.split('e-');
    const exp = Number(expStr) || 0;
    const baseDec = (base.split('.')[1] || '').length;
    return baseDec + exp;
  }
  const idx = s.indexOf('.');
  return idx >= 0 ? s.length - idx - 1 : 0;
}

/** Eliminate IEEE-754 floating-point drift (e.g. 0.1 + 0.2 -> 0.3). */
export function cleanFloat(n: number): number {
  if (!Number.isFinite(n)) return n;
  if (Object.is(n, -0) || Math.abs(n) === 0) return 0;
  // Strip tiny drift beyond 12 significant digits
  const rounded = Number.parseFloat(n.toPrecision(12));
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function evaluateBinary(
  left: number,
  right: number,
  op: CalcOperator
): { ok: true; value: number } | { ok: false; error: string } {
  let raw: number;

  switch (op) {
    case '+': {
      const dec = Math.min(10, Math.max(decimalPlaces(left), decimalPlaces(right)));
      if (dec > 0 && Math.max(Math.abs(left), Math.abs(right)) * 10 ** dec < 1e14) {
        const factor = 10 ** dec;
        raw = (Math.round(left * factor) + Math.round(right * factor)) / factor;
      } else {
        raw = left + right;
      }
      break;
    }
    case '-': {
      const dec = Math.min(10, Math.max(decimalPlaces(left), decimalPlaces(right)));
      if (dec > 0 && Math.max(Math.abs(left), Math.abs(right)) * 10 ** dec < 1e14) {
        const factor = 10 ** dec;
        raw = (Math.round(left * factor) - Math.round(right * factor)) / factor;
      } else {
        raw = left - right;
      }
      break;
    }
    case '*': {
      const dec = Math.min(12, decimalPlaces(left) + decimalPlaces(right));
      const factor = 10 ** dec;
      const aDec = decimalPlaces(left);
      const bDec = decimalPlaces(right);
      if (
        dec > 0 &&
        aDec <= 6 &&
        bDec <= 6 &&
        Math.abs(left * 10 ** aDec) * Math.abs(right * 10 ** bDec) < 1e15
      ) {
        raw =
          (Math.round(left * 10 ** aDec) * Math.round(right * 10 ** bDec)) / factor;
      } else {
        raw = left * right;
      }
      break;
    }
    case '/': {
      if (right === 0) {
        return { ok: false, error: 'تقسیم بر صفر مجاز نیست' };
      }
      raw = left / right;
      break;
    }
  }

  const cleaned = cleanFloat(raw);
  if (!Number.isFinite(cleaned)) {
    return { ok: false, error: 'نتیجه خارج از محدوده است' };
  }
  return { ok: true, value: cleaned };
}

/** Convert a finite number into a clean canonical string without scientific noise for normal ranges. */
export function numberToDisplayString(n: number): string {
  const cleaned = cleanFloat(n);
  if (!Number.isFinite(cleaned)) return '0';
  if (cleaned === 0) return '0';

  const abs = Math.abs(cleaned);
  if (abs >= 1e-9 && abs < 1e15) {
    // Expand scientific notation cleanly if JS chose it for small decimals like 1e-7
    const str = String(cleaned);
    if (!str.includes('e') && !str.includes('E')) return str;
    const fixed = cleaned.toFixed(12).replace(/\.?0+$/, '');
    return fixed === '-0' ? '0' : fixed;
  }

  return cleaned.toExponential(6).replace(/\.?0+e/, 'e');
}

export function getDisplayNumber(display: string): number {
  const n = Number(display);
  return Number.isFinite(n) ? n : 0;
}

/** Format canonical display string with thousands separators and optional Persian digits. */
export function formatCalcDisplay(
  display: string,
  digitMode: 'fa' | 'en' = 'fa'
): string {
  if (!display) return digitMode === 'fa' ? '۰' : '0';

  // Scientific notation stays readable without comma grouping inside exponent
  if (display.includes('e') || display.includes('E')) {
    const out = display.replace('-', '−');
    return digitMode === 'fa' ? toFaCalcDigits(out) : out;
  }

  const isNeg = display.startsWith('-');
  const unsigned = isNeg ? display.slice(1) : display;
  const dotIdx = unsigned.indexOf('.');
  const intPart = dotIdx >= 0 ? unsigned.slice(0, dotIdx) : unsigned;
  const decPart = dotIdx >= 0 ? unsigned.slice(dotIdx + 1) : null;

  const groupSep = digitMode === 'fa' ? '٬' : ',';
  const groupedInt = (intPart || '0').replace(/\B(?=(\d{3})+(?!\d))/g, groupSep);
  const sep = digitMode === 'fa' ? '٫' : '.';
  const sign = isNeg ? '−' : '';
  const combined = decPart !== null ? `${sign}${groupedInt}${sep}${decPart}` : `${sign}${groupedInt}`;
  return digitMode === 'fa' ? toFaCalcDigits(combined) : combined;
}

export function formatNumberInline(n: number, digitMode: 'fa' | 'en' = 'fa'): string {
  return formatCalcDisplay(numberToDisplayString(n), digitMode);
}

export function getCopyableValue(state: CalcState): string {
  if (state.error) return '';
  const n = getDisplayNumber(state.display);
  return numberToDisplayString(n);
}

function countDigits(s: string): number {
  return s.replace(/\D/g, '').length;
}

export function inputDigit(state: CalcState, rawDigit: string): CalcState {
  const norm = normalizeCalcDigits(rawDigit);
  if (!/^\d$/.test(norm)) return state;

  if (state.error) {
    return {
      ...INITIAL_CALC_STATE,
      display: norm,
    };
  }

  if (state.waitingForOperand) {
    // If previous action was "=" (no pending operator), start a brand-new expression trail
    const nextExpression = state.operator === null ? '' : state.expression;
    return {
      ...state,
      display: norm,
      waitingForOperand: false,
      expression: nextExpression,
    };
  }

  if (state.display === '0') {
    return { ...state, display: norm };
  }
  if (state.display === '-0') {
    return { ...state, display: `-${norm}` };
  }

  if (countDigits(state.display) >= MAX_INPUT_DIGITS) {
    return state;
  }

  return {
    ...state,
    display: state.display + norm,
  };
}

export function inputDecimal(state: CalcState): CalcState {
  if (state.error) {
    return {
      ...INITIAL_CALC_STATE,
      display: '0.',
    };
  }

  if (state.waitingForOperand) {
    const nextExpression = state.operator === null ? '' : state.expression;
    return {
      ...state,
      display: '0.',
      waitingForOperand: false,
      expression: nextExpression,
    };
  }

  if (state.display.includes('.')) return state;
  return {
    ...state,
    display: `${state.display}.`,
  };
}

export function inputOperator(
  state: CalcState,
  nextOp: CalcOperator,
  digitMode: 'fa' | 'en' = 'fa'
): CalcState {
  if (state.error) return state;

  const current = getDisplayNumber(state.display);

  // User changed mind on operator right after pressing another operator
  if (state.operator !== null && state.waitingForOperand) {
    return {
      ...state,
      operator: nextOp,
      expression: `${formatNumberInline(state.accumulator ?? current, digitMode)} ${OPERATOR_SYMBOL[nextOp]}`,
    };
  }

  // First operator in chain
  if (state.accumulator === null) {
    return {
      ...state,
      accumulator: current,
      operator: nextOp,
      waitingForOperand: true,
      lastOperator: null,
      lastOperand: null,
      expression: `${formatNumberInline(current, digitMode)} ${OPERATOR_SYMBOL[nextOp]}`,
    };
  }

  // Pending operator exists: evaluate immediately (chained calculation)
  if (state.operator !== null) {
    const result = evaluateBinary(state.accumulator, current, state.operator);
    if (!result.ok) {
      return {
        ...INITIAL_CALC_STATE,
        display: '0',
        error: result.error,
        expression: `${formatNumberInline(state.accumulator, digitMode)} ${OPERATOR_SYMBOL[state.operator]} ${formatNumberInline(current, digitMode)}`,
      };
    }

    return {
      ...state,
      display: numberToDisplayString(result.value),
      accumulator: result.value,
      operator: nextOp,
      waitingForOperand: true,
      lastOperator: null,
      lastOperand: null,
      expression: `${formatNumberInline(result.value, digitMode)} ${OPERATOR_SYMBOL[nextOp]}`,
    };
  }

  return {
    ...state,
    accumulator: current,
    operator: nextOp,
    waitingForOperand: true,
    expression: `${formatNumberInline(current, digitMode)} ${OPERATOR_SYMBOL[nextOp]}`,
  };
}

export function calculateEquals(
  state: CalcState,
  digitMode: 'fa' | 'en' = 'fa'
): CalcState {
  if (state.error) return state;

  const current = getDisplayNumber(state.display);

  // Case 1: Active pending operation
  if (state.operator !== null && state.accumulator !== null) {
    const result = evaluateBinary(state.accumulator, current, state.operator);
    if (!result.ok) {
      return {
        ...INITIAL_CALC_STATE,
        display: '0',
        error: result.error,
        expression: `${formatNumberInline(state.accumulator, digitMode)} ${OPERATOR_SYMBOL[state.operator]} ${formatNumberInline(current, digitMode)} =`,
      };
    }

    return {
      display: numberToDisplayString(result.value),
      accumulator: null,
      operator: null,
      waitingForOperand: true,
      lastOperator: state.operator,
      lastOperand: current,
      expression: `${formatNumberInline(state.accumulator, digitMode)} ${OPERATOR_SYMBOL[state.operator]} ${formatNumberInline(current, digitMode)} =`,
      error: null,
    };
  }

  // Case 2: Repeated `=` repeats the last operation with the current result
  if (state.lastOperator !== null && state.lastOperand !== null) {
    const result = evaluateBinary(current, state.lastOperand, state.lastOperator);
    if (!result.ok) {
      return {
        ...INITIAL_CALC_STATE,
        display: '0',
        error: result.error,
        expression: `${formatNumberInline(current, digitMode)} ${OPERATOR_SYMBOL[state.lastOperator]} ${formatNumberInline(state.lastOperand, digitMode)} =`,
      };
    }

    return {
      display: numberToDisplayString(result.value),
      accumulator: null,
      operator: null,
      waitingForOperand: true,
      lastOperator: state.lastOperator,
      lastOperand: state.lastOperand,
      expression: `${formatNumberInline(current, digitMode)} ${OPERATOR_SYMBOL[state.lastOperator]} ${formatNumberInline(state.lastOperand, digitMode)} =`,
      error: null,
    };
  }

  return {
    ...state,
    display: numberToDisplayString(current),
    waitingForOperand: true,
    expression: `${formatNumberInline(current, digitMode)} =`,
  };
}

/**
 * Standard financial/retail percentage behavior:
 * - Standalone `x %` -> `x / 100`
 * - `A + B %` or `A - B %` -> right operand becomes `(A * B) / 100` (e.g. `5000000 + 10% = 5500000`)
 * - `A × B %` or `A ÷ B %` -> right operand becomes `B / 100` (e.g. `5000000 × 10% = 500000`)
 */
export function applyPercent(
  state: CalcState,
  digitMode: 'fa' | 'en' = 'fa'
): CalcState {
  if (state.error) return state;

  const current = getDisplayNumber(state.display);
  const pctLabel = digitMode === 'fa' ? '٪' : '%';

  if (state.accumulator !== null && state.operator !== null) {
    if (state.operator === '+' || state.operator === '-') {
      const part = cleanFloat((state.accumulator * current) / 100);
      return {
        ...state,
        display: numberToDisplayString(part),
        waitingForOperand: false,
        expression: `${formatNumberInline(state.accumulator, digitMode)} ${OPERATOR_SYMBOL[state.operator]} ${formatNumberInline(current, digitMode)}${pctLabel}`,
      };
    }
    const factor = cleanFloat(current / 100);
    return {
      ...state,
      display: numberToDisplayString(factor),
      waitingForOperand: false,
      expression: `${formatNumberInline(state.accumulator, digitMode)} ${OPERATOR_SYMBOL[state.operator]} ${formatNumberInline(current, digitMode)}${pctLabel}`,
    };
  }

  const value = cleanFloat(current / 100);
  return {
    ...state,
    display: numberToDisplayString(value),
    waitingForOperand: true,
    expression: `${formatNumberInline(current, digitMode)}${pctLabel}`,
  };
}

export function toggleSign(state: CalcState): CalcState {
  if (state.error) return state;
  if (state.display === '0' || state.display === '0.') {
    return state;
  }
  const nextDisplay = state.display.startsWith('-')
    ? state.display.slice(1)
    : `-${state.display}`;

  return {
    ...state,
    display: nextDisplay,
    // Allow keeping the negated number as active entry for next operation
    waitingForOperand: state.operator === null ? false : state.waitingForOperand,
  };
}

export function backspace(state: CalcState): CalcState {
  if (state.error) {
    return { ...INITIAL_CALC_STATE };
  }
  if (state.waitingForOperand) {
    return state;
  }
  if (state.display.length <= 1 || (state.display.startsWith('-') && state.display.length === 2)) {
    return { ...state, display: '0' };
  }
  return {
    ...state,
    display: state.display.slice(0, -1),
  };
}

export function clearEntry(state: CalcState): CalcState {
  if (state.error) {
    return { ...INITIAL_CALC_STATE };
  }
  return {
    ...state,
    display: '0',
    waitingForOperand: false,
  };
}

export function clearAll(): CalcState {
  return { ...INITIAL_CALC_STATE };
}

/** Parse pasted text containing Persian/Arabic/English digits and optional separators into current display. */
export function applyPastedValue(state: CalcState, rawText: string): CalcState {
  const normalized = normalizeCalcDigits(rawText).replace(/[,٬\s\u200c]/g, '');
  if (!normalized) return state;

  // Match a valid signed decimal number
  const match = normalized.match(/^-?\d*(?:\.\d*)?$/);
  if (!match || normalized === '-' || normalized === '.') return state;

  const num = Number(normalized);
  if (!Number.isFinite(num)) return state;

  const digits = numberToDisplayString(num);
  return {
    ...state,
    display: digits,
    waitingForOperand: false,
    error: null,
  };
}

/** Load persisted state safely from localStorage. */
export function loadCalcState(): CalcState {
  try {
    const raw = localStorage.getItem(CALC_STORAGE_KEY);
    if (!raw) return { ...INITIAL_CALC_STATE };
    const parsed = JSON.parse(raw) as Partial<CalcState>;
    const validOp = (v: unknown): v is CalcOperator | null =>
      v === null || v === '+' || v === '-' || v === '*' || v === '/';

    return {
      display:
        typeof parsed.display === 'string' && parsed.display.length > 0 && parsed.display.length <= 30
          ? parsed.display
          : '0',
      accumulator:
        typeof parsed.accumulator === 'number' && Number.isFinite(parsed.accumulator)
          ? parsed.accumulator
          : null,
      operator: validOp(parsed.operator) ? parsed.operator : null,
      waitingForOperand: Boolean(parsed.waitingForOperand),
      lastOperator: validOp(parsed.lastOperator) ? parsed.lastOperator : null,
      lastOperand:
        typeof parsed.lastOperand === 'number' && Number.isFinite(parsed.lastOperand)
          ? parsed.lastOperand
          : null,
      expression: typeof parsed.expression === 'string' ? parsed.expression.slice(0, 120) : '',
      error: typeof parsed.error === 'string' ? parsed.error : null,
    };
  } catch {
    return { ...INITIAL_CALC_STATE };
  }
}

export function saveCalcState(state: CalcState): void {
  try {
    localStorage.setItem(CALC_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / private mode failures
  }
}
