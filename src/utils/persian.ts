// Persian & Arabic digit normalization, formatting, number-to-words, and offline Jalali calendar

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function toEnDigits(input: string | number | null | undefined): string {
  if (input === null || input === undefined) return '';
  return String(input)
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/[٫]/g, '.')
    .replace(/[,٬\s\u200c]/g, '');
}

export function parseNum(input: string | number | null | undefined): number {
  if (typeof input === 'number') return Number.isFinite(input) ? input : NaN;
  const cleaned = toEnDigits(input).trim();
  if (!cleaned || cleaned === '-' || cleaned === '.') return NaN;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : NaN;
}

export function toFaDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

export function fmt(n: number, maxDecimals = 0): string {
  if (!Number.isFinite(n)) return '—';
  const sign = n < 0 ? '−' : '';
  const abs = Math.abs(n);
  const fixed = maxDecimals > 0 ? Number(abs.toFixed(maxDecimals)) : Math.round(abs);
  const parts = String(fixed).split('.');
  const intFormatted = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
  const decPart = parts[1] ? '٫' + parts[1] : '';
  return sign + toFaDigits(intFormatted + decPart);
}

export function fmtDecimal(n: number, decimals = 1): string {
  if (!Number.isFinite(n)) return '—';
  const rounded = roundPrecise(n, decimals);
  return fmt(rounded, decimals);
}

export function roundPrecise(n: number, decimals = 2): number {
  if (!Number.isFinite(n)) return NaN;
  const factor = 10 ** Math.max(0, decimals);
  return Math.round((n + Math.sign(n) * Number.EPSILON) * factor) / factor;
}

export function formatLiveAmount(raw: string): string {
  if (!raw) return '';
  const hasFa = /[۰-۹]/.test(raw);
  const en = raw
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/٫/g, '.')
    .replace(/[^0-9.]/g, '');

  if (!en) return '';

  const dotIdx = en.indexOf('.');
  let intPart = dotIdx >= 0 ? en.slice(0, dotIdx) : en;
  const decPart = dotIdx >= 0 ? en.slice(dotIdx + 1).replace(/\./g, '') : null;

  // Strip excessive leading zeros unless value is literally "0"
  intPart = intPart.replace(/^0+(?=\d)/, '');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
  const combined = decPart !== null ? `${formattedInt}٫${decPart}` : formattedInt;
  return hasFa ? toFaDigits(combined) : combined;
}

export function normalizeSearchText(input: string): string {
  return toEnDigits(input)
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .trim()
    .toLowerCase();
}

export type NumValidationResult =
  | { ok: true; value: number }
  | { ok: false; reason: 'empty' | 'invalid' | 'negative' | 'zero' | 'range'; message: string };

export function validateNumInput(
  raw: string | number | null | undefined,
  opts: {
    label?: string;
    allowEmpty?: boolean;
    allowZero?: boolean;
    allowNegative?: boolean;
    min?: number;
    max?: number;
  } = {}
): NumValidationResult {
  const str = String(raw ?? '').trim();
  const lbl = opts.label ? `«${opts.label}» ` : '';
  if (!str) {
    if (opts.allowEmpty) return { ok: true, value: 0 };
    return { ok: false, reason: 'empty', message: `مقدار ${lbl}را وارد کنید.` };
  }
  const n = parseNum(str);
  if (!Number.isFinite(n)) {
    return { ok: false, reason: 'invalid', message: `مقدار ${lbl}معتبر نیست؛ فقط عدد وارد کنید.` };
  }
  if (!opts.allowNegative && n < 0) {
    return { ok: false, reason: 'negative', message: `مقدار ${lbl}نمی‌تواند منفی باشد.` };
  }
  if (!opts.allowZero && n === 0) {
    return { ok: false, reason: 'zero', message: `مقدار ${lbl}باید بزرگ‌تر از صفر باشد.` };
  }
  if (opts.min !== undefined && n < opts.min) {
    return {
      ok: false,
      reason: 'range',
      message: `مقدار ${lbl}نباید کمتر از ${fmtDecimal(opts.min, 2)} باشد.`,
    };
  }
  if (opts.max !== undefined && n > opts.max) {
    return {
      ok: false,
      reason: 'range',
      message: `مقدار ${lbl}نباید بیشتر از ${fmtDecimal(opts.max, 2)} باشد.`,
    };
  }
  return { ok: true, value: n };
}

export function isValidIranPostalCode(raw: string): boolean {
  const digits = toEnDigits(raw).replace(/\D/g, '');
  return /^\d{10}$/.test(digits);
}

const ONES = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه'];
const TEENS = ['ده', 'یازده', 'دوازده', 'سیزده', 'چهارده', 'پانزده', 'شانزده', 'هفده', 'هجده', 'نوزده'];
const TENS = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
const HUNDREDS = ['', 'یکصد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد'];
const SCALES = ['', 'هزار', 'میلیون', 'میلیارد', 'هزار میلیارد', 'میلیون میلیارد'];

function threeDigitsToWords(n: number): string {
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const t = Math.floor(rem / 10);
  const o = rem % 10;
  const parts: string[] = [];
  if (h > 0) parts.push(HUNDREDS[h]);
  if (rem >= 10 && rem <= 19) {
    parts.push(TEENS[rem - 10]);
  } else {
    if (t > 1) parts.push(TENS[t]);
    if (o > 0) parts.push(ONES[o]);
  }
  return parts.join(' و ');
}

export function numToWords(num: number): string {
  if (!Number.isFinite(num)) return '';
  const n = Math.floor(Math.abs(num));
  if (n === 0) return 'صفر';
  if (n >= 1e18) return 'عدد بسیار بزرگ است';

  const groups: number[] = [];
  let temp = n;
  while (temp > 0) {
    groups.push(temp % 1000);
    temp = Math.floor(temp / 1000);
  }

  const parts: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (g === 0) continue;
    const w = threeDigitsToWords(g);
    const scale = SCALES[i];
    parts.push(scale ? `${w} ${scale}` : w);
  }
  const prefix = num < 0 ? 'منفی ' : '';
  return prefix + parts.join(' و ');
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

// Offline Jalali (Solar Hijri) Calendar Utilities
export interface JalaliDate {
  jy: number;
  jm: number;
  jd: number;
}

export function gregorianToJalali(gy: number, gm: number, gd: number): JalaliDate {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    355666 +
    365 * gy +
    Math.floor((gy2 + 3) / 4) -
    Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) +
    gd +
    g_d_m[gm - 1];
  let jy = -1595 + 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return { jy, jm, jd };
}

export function jalaliToGregorian(jy: number, jm: number, jd: number): Date {
  const jy2 = jy + 1595;
  let days =
    -355668 +
    365 * jy2 +
    Math.floor(jy2 / 33) * 8 +
    Math.floor(((jy2 % 33) + 3) / 4) +
    jd +
    (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
  let gy = 400 * Math.floor(days / 146097);
  days %= 146097;
  if (days > 36524) {
    gy += 100 * Math.floor(--days / 36524);
    days %= 36524;
    if (days >= 365) days++;
  }
  gy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let gd = days + 1;
  const sal_a = [0, 31, (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 0;
  for (gm = 0; gm < 13 && gd > sal_a[gm]; gm++) gd -= sal_a[gm];
  return new Date(gy, gm - 1, gd, 12, 0, 0);
}

export function formatJalaliEn(j: JalaliDate): string {
  const mm = String(j.jm).padStart(2, '0');
  const dd = String(j.jd).padStart(2, '0');
  return `${j.jy}/${mm}/${dd}`;
}

export function formatJalaliFa(j: JalaliDate): string {
  return toFaDigits(formatJalaliEn(j));
}

export function todayJalali(): string {
  const now = new Date();
  return formatJalaliEn(gregorianToJalali(now.getFullYear(), now.getMonth() + 1, now.getDate()));
}

export function parseJalali(str: string): JalaliDate | null {
  const en = toEnDigits(str).replace(/[-.]/g, '/').trim();
  const m = en.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
  if (!m) return null;
  const jy = Number(m[1]);
  const jm = Number(m[2]);
  const jd = Number(m[3]);
  if (jy < 1300 || jy > 1500 || jm < 1 || jm > 12 || jd < 1 || jd > 31) return null;
  if (jm > 6 && jd > 30) return null;
  return { jy, jm, jd };
}

const WEEKDAYS_FA = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'];
const MONTHS_FA = [
  '',
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

export function jalaliWeekday(j: JalaliDate): string {
  const d = jalaliToGregorian(j.jy, j.jm, j.jd);
  return WEEKDAYS_FA[d.getDay()];
}

export function jalaliNice(j: JalaliDate): string {
  return `${jalaliWeekday(j)} ${toFaDigits(j.jd)} ${MONTHS_FA[j.jm]} ${toFaDigits(j.jy)}`;
}

export function addDaysJalali(j: JalaliDate, days: number): JalaliDate {
  const d = jalaliToGregorian(j.jy, j.jm, j.jd);
  d.setDate(d.getDate() + days);
  return gregorianToJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

export function addWorkDaysJalali(
  j: JalaliDate,
  workDays: number,
  holidaysEn: string[],
  skipThursday = false
): JalaliDate {
  const holidaySet = new Set(holidaysEn.map((h) => toEnDigits(h).trim()));
  let cur = jalaliToGregorian(j.jy, j.jm, j.jd);
  let remaining = Math.max(0, Math.round(workDays));
  let guard = 0;
  while (remaining > 0 && guard < 365) {
    guard++;
    cur.setDate(cur.getDate() + 1);
    const dow = cur.getDay(); // 5 = Friday
    const jCur = gregorianToJalali(cur.getFullYear(), cur.getMonth() + 1, cur.getDate());
    const key = formatJalaliEn(jCur);
    if (dow === 5) continue;
    if (skipThursday && dow === 4) continue;
    if (holidaySet.has(key)) continue;
    remaining--;
  }
  return gregorianToJalali(cur.getFullYear(), cur.getMonth() + 1, cur.getDate());
}

export function addMonthsJalali(j: JalaliDate, months: number): JalaliDate {
  let jy = j.jy;
  let jm = j.jm + months;
  while (jm > 12) {
    jm -= 12;
    jy++;
  }
  const maxD = jm <= 6 ? 31 : jm <= 11 ? 30 : 29;
  const jd = Math.min(j.jd, maxD);
  return { jy, jm, jd };
}

export function compareJalali(a: JalaliDate, b: JalaliDate): number {
  if (a.jy !== b.jy) return a.jy - b.jy;
  if (a.jm !== b.jm) return a.jm - b.jm;
  return a.jd - b.jd;
}
