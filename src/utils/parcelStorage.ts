/**
 * Isolated storage, validation, Jalali reporting, CSV export, SMS queue & external
 * link utilities for the integrated Barcode & Postal Parcel Center.
 *
 * Uses separate LocalStorage keys from Emperor Tools' `emperor_leather_S_v1` so
 * existing user settings and tools are never affected, while keeping 100%
 * compatibility with `pdf-emperator-v3.html`.
 */

export const PARCEL_KEYS = {
  records: 'pdfReaderPostalRecords_v1',
  sms: 'pdfReaderPostalSms_v1',
  draft: 'pdfReaderPostalDraft',
  prefs: 'pdfReaderPostalReportPrefs',
  template: 'pdfReaderPostalTemplate',
  channel: 'pdfReaderDefaultChannel',
} as const;

export const DEFAULT_SMS_TEMPLATE =
  'سلام {name} عزیز، بسته شما با شماره مرسوله {barcode} ارسال شد. برای پیگیری می‌توانید از سامانه رهگیری پست استفاده کنید. سپاس از خرید شما 🌷';

export type ParcelStatus = 'pending' | 'confirmed' | 'deleted';

export interface ParcelRecord {
  id: string;
  name: string;
  city: string;
  phone: string;
  barcode: string;
  status: ParcelStatus;
  source: string;
  date: string; // ISO string
  postDate?: string;
  flags?: string[];
  edited?: boolean;
}

export interface SmsQueueItem {
  name: string;
  city: string;
  barcode: string;
  phone: string;
  custom?: string;
  via?: SendChannelId;
  done?: boolean;
}

export type ReportGroupMode = 'day' | 'month' | 'city' | 'status';
export type ReportBasis = 'receipt' | 'reg';
export type ReportPeriod = 'all' | 'today' | 'yesterday' | 'week' | 'month';

export interface ReportPrefs {
  group: ReportGroupMode;
  basis: ReportBasis;
  period: ReportPeriod;
}

export type SendChannelId =
  | 'sms'
  | 'whatsapp'
  | 'telegram'
  | 'bale'
  | 'eitaa'
  | 'rubika'
  | 'instagram';

export const SEND_CHANNELS: Array<{ id: SendChannelId; label: string; color: string }> = [
  { id: 'sms', label: 'پیامک', color: '#1f7a4d' },
  { id: 'whatsapp', label: 'واتساپ', color: '#128c4a' },
  { id: 'telegram', label: 'تلگرام', color: '#1c7fc0' },
  { id: 'bale', label: 'بله', color: '#0f8f7e' },
  { id: 'eitaa', label: 'ایتا', color: '#c25e00' },
  { id: 'rubika', label: 'روبیکا', color: '#6b3fa0' },
  { id: 'instagram', label: 'اینستا', color: '#b02a6f' },
];

export const KNOWN_IRAN_CITIES = [
  'تهران', 'کرج', 'مشهد', 'اصفهان', 'شیراز', 'تبریز', 'قم', 'اهواز', 'رشت', 'یزد',
  'کرمان', 'اراک', 'قزوین', 'ساری', 'گرگان', 'بندرعباس', 'زنجان', 'همدان', 'اردبیل',
  'خرم‌آباد', 'بوشهر', 'کاشان', 'آمل', 'قائم‌شهر', 'شاهین‌شهر',
];

export const DEFAULT_REPORT_PREFS: ReportPrefs = {
  group: 'day',
  basis: 'receipt',
  period: 'all',
};

export function uidParcel(): string {
  return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function normFa(s: string | undefined | null): string {
  return String(s || '')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .trim();
}

export function digitsOnly(v: string | undefined | null): string {
  return normFa(v).replace(/\D/g, '');
}

export function toFaNum(v: string | number): string {
  return String(v).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
}

export function normalizeIranMobile(v: string | undefined | null): string {
  let d = digitsOnly(v).replace(/^0098|^98/, '');
  if (d.length === 10 && d[0] === '9') d = '0' + d;
  return /^09\d{9}$/.test(d) ? d : '';
}

export function shortCustomerName(n: string): string {
  return String(n || '')
    .replace(/(^|\s)(فروشگاه|چرم)(?=\s|$)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function applySmsTemplate(tpl: string, item: { name?: string; barcode?: string }): string {
  const base = tpl || DEFAULT_SMS_TEMPLATE;
  return base
    .replaceAll('{name}', item.name || 'مشتری')
    .replaceAll('{barcode}', item.barcode || '');
}

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJson(key: string, val: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore quota errors
  }
}

export function loadStr(key: string, fallback = ''): string {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v;
  } catch {
    return fallback;
  }
}

export function saveStr(key: string, val: string): void {
  try {
    localStorage.setItem(key, val);
  } catch {
    // ignore
  }
}

export function loadParcelRecords(): ParcelRecord[] {
  const arr = loadJson<unknown[]>(PARCEL_KEYS.records, []);
  return Array.isArray(arr) ? (arr as ParcelRecord[]) : [];
}

export function loadSmsQueue(): SmsQueueItem[] {
  const arr = loadJson<unknown[]>(PARCEL_KEYS.sms, []);
  if (!Array.isArray(arr)) return [];
  return (arr as Array<SmsQueueItem & { message?: string }>).map((x) => {
    if (x.message !== undefined) {
      const copy: SmsQueueItem = {
        name: shortCustomerName(x.name),
        city: x.city || '',
        barcode: x.barcode || '',
        phone: x.phone || '',
        via: x.via,
        done: x.done,
        custom: x.custom,
      };
      return copy;
    }
    return x;
  });
}

export function loadDraftRows(): ParcelRecord[] {
  const arr = loadJson<unknown[]>(PARCEL_KEYS.draft, []);
  return Array.isArray(arr) ? (arr as ParcelRecord[]) : [];
}

export function loadReportPrefs(): ReportPrefs {
  const saved = loadJson<Partial<ReportPrefs>>(PARCEL_KEYS.prefs, {});
  return {
    group: saved.group && ['day', 'month', 'city', 'status'].includes(saved.group)
      ? saved.group
      : 'day',
    basis: saved.basis && ['receipt', 'reg'].includes(saved.basis) ? saved.basis : 'receipt',
    period:
      saved.period && ['all', 'today', 'yesterday', 'week', 'month'].includes(saved.period)
        ? saved.period
        : 'all',
  };
}

export function makeRowsFromText(text: string): ParcelRecord[] {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);
  const out: ParcelRecord[] = [];
  const bcRe = /(?<!\d)(\d[\d\s\-]{21,30}\d)(?!\d)/g;

  for (let i = 0; i < lines.length; i++) {
    const normLine = normFa(lines[i]);
    bcRe.lastIndex = 0;
    const found: string[] = [];
    let m: RegExpExecArray | null;
    while ((m = bcRe.exec(normLine)) !== null) {
      const code = digitsOnly(m[1]);
      if (code.length === 24) found.push(code);
    }
    for (const code of found) {
      const sameLineClean = normLine
        .replace(bcRe, ' ')
        .replace(/[,;\t]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      const prev = lines.slice(Math.max(0, i - 3), i).join(' ').replace(/\s+/g, ' ').trim();
      const next = lines.slice(i + 1, i + 4).join(' ').replace(/\s+/g, ' ').trim();
      const context = prev + ' ' + next;
      const city =
        KNOWN_IRAN_CITIES.find((c) => sameLineClean.includes(c)) ||
        KNOWN_IRAN_CITIES.find((c) => context.includes(c)) ||
        '';
      const phoneMatch =
        normFa(sameLineClean).match(/09\d{9}/) || normFa(context).match(/09\d{9}/);
      const rawName = (sameLineClean || prev || next)
        .replace(/09\d{9}/g, ' ')
        .replace(/\u06F0\u06F9[\u06F0-\u06F9]{9}/g, ' ')
        .replace(/\b\d{5,}\b/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      out.push({
        id: uidParcel(),
        name: rawName.slice(0, 90),
        city,
        phone: phoneMatch ? phoneMatch[0] : '',
        barcode: code,
        status: 'pending',
        source: 'متن',
        date: new Date().toISOString(),
      });
    }
  }
  return out;
}

export function getDraftIssues(
  r: ParcelRecord,
  records: ParcelRecord[],
  draft: ParcelRecord[]
): string[] {
  const c = digitsOnly(r.barcode);
  const out: string[] = [];
  if (!r.name.trim()) out.push('نام ندارد');
  if (c.length !== 24) {
    out.push('بارکد ۲۴ رقمی نیست');
  } else {
    if (records.some((x) => x.status !== 'deleted' && digitsOnly(x.barcode) === c)) {
      out.push('قبلاً ثبت شده');
    }
    if (draft.filter((x) => digitsOnly(x.barcode) === c).length > 1) {
      out.push('تکراری در همین فهرست');
    }
  }
  (r.flags || []).forEach((f) => {
    if (/چک|ناشناخته|چاپی/.test(f) && !r.edited) out.push(f);
  });
  return out;
}

export function isBlockingIssue(issue: string): boolean {
  return issue !== 'تکراری در همین فهرست' && !/چک|ناشناخته|چاپی/.test(issue);
}

// Jalali calendar helpers matching pdf-emperator-v3.html
const JF = new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-latn', {
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
});
const WD = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { weekday: 'long' });
const MONTH_NAMES = [
  '', 'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
];

function toJalaliTuple(d: Date): [number, number, number] {
  const o: Record<string, string> = {};
  JF.formatToParts(d).forEach((x) => {
    o[x.type] = x.value;
  });
  return [Number(o.year), Number(o.month), Number(o.day)];
}

function jalaliToDate(y: number, m: number, d: number): Date {
  const t = new Date(y + 621, 2, 21, 12);
  t.setDate(t.getDate() + (m <= 6 ? (m - 1) * 31 + d : 186 + (m - 7) * 30 + d) - 1);
  for (let i = 0; i < 5; i++) {
    const j = toJalaliTuple(t);
    const df = (j[0] - y) * 372 + (j[1] - m) * 31 + (j[2] - d);
    if (!df) break;
    t.setDate(t.getDate() + (df > 0 ? -1 : 1));
  }
  return t;
}

export function getRecordDate(r: ParcelRecord, basis: ReportBasis): Date | null {
  if (basis === 'receipt' && r.postDate) {
    const m = normFa(r.postDate).match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
    if (m) {
      const y = Number(m[1]);
      const mo = Number(m[2]);
      const d = Number(m[3]);
      if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
        if (y > 1300 && y < 1600) return jalaliToDate(y, mo, d);
        if (y > 1900 && y < 2200) return new Date(y, mo - 1, d, 12);
      }
    }
  }
  const d = new Date(r.date);
  return Number.isNaN(d.getTime()) ? null : d;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

export function getDayKey(d: Date | null): [string, string] {
  if (!d) return ['', 'بدون تاریخ'];
  const [j, m, dd] = toJalaliTuple(d);
  const key = `${j}/${pad2(m)}/${pad2(dd)}`;
  return [key, `${WD.format(d)} ${toFaNum(key)}`];
}

export function getMonthKey(d: Date | null): [string, string] {
  if (!d) return ['', 'بدون تاریخ'];
  const [j, m] = toJalaliTuple(d);
  return [`${j}/${pad2(m)}`, `${MONTH_NAMES[m] || ''} ${toFaNum(j)}`];
}

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function isRecordInPeriod(
  r: ParcelRecord,
  period: ReportPeriod,
  basis: ReportBasis
): boolean {
  if (period === 'all') return true;
  const d = getRecordDate(r, basis);
  if (!d) return false;
  const t = startOfDay(new Date());
  const days = Math.round((t.getTime() - startOfDay(d).getTime()) / 864e5);
  if (period === 'today') return days === 0;
  if (period === 'yesterday') return days === 1;
  if (period === 'week') return days >= 0 && days < 7;
  if (period === 'month') {
    const a = toJalaliTuple(d);
    const b = toJalaliTuple(t);
    return a[0] === b[0] && a[1] === b[1];
  }
  return true;
}

export interface ReportGroup {
  k: string;
  l: string;
  rows: ParcelRecord[];
}

export function groupParcelRecords(arr: ParcelRecord[], prefs: ReportPrefs): ReportGroup[] {
  const m = new Map<string, ReportGroup>();
  arr.forEach((r) => {
    let k: string;
    let l: string;
    if (prefs.group === 'day') {
      [k, l] = getDayKey(getRecordDate(r, prefs.basis));
    } else if (prefs.group === 'month') {
      [k, l] = getMonthKey(getRecordDate(r, prefs.basis));
    } else if (prefs.group === 'city') {
      k = l = r.city || 'نامشخص';
    } else {
      k = r.status === 'confirmed' ? '1' : '0';
      l = r.status === 'confirmed' ? 'تأییدشده' : 'در انتظار تأیید';
    }
    if (!m.has(k)) m.set(k, { k, l, rows: [] });
    m.get(k)!.rows.push(r);
  });

  const g = [...m.values()];
  if (prefs.group === 'day' || prefs.group === 'month') {
    g.sort((a, b) => b.k.localeCompare(a.k));
  } else if (prefs.group === 'city') {
    g.sort((a, b) => b.rows.length - a.rows.length);
  } else {
    g.sort((a, b) => a.k.localeCompare(b.k));
  }
  return g;
}

export function formatRecordText(r: ParcelRecord): string {
  return `نام: ${r.name || '—'}\nشهر: ${r.city || '—'}\nبارکد پستی: ${r.barcode || '—'}`;
}

export function formatGroupText(g: ReportGroup): string {
  return (
    `${g.l} — ${toFaNum(g.rows.length)} مرسوله\n` +
    g.rows.map((r) => `${r.name || 'بدون نام'} | ${r.city || '—'} | ${r.barcode}`).join('\n')
  );
}

export function formatReportText(groups: ReportGroup[]): string {
  return 'گزارش رسیدهای پستی\n\n' + groups.map(formatGroupText).join('\n\n');
}

export function csvCell(v: unknown): string {
  return '"' + String(v ?? '').replace(/"/g, '""') + '"';
}

export function buildDraftCsv(rows: ParcelRecord[]): string {
  return (
    '\uFEFF' +
    rows
      .map((r) =>
        [r.name.replace(/\uFFFD/g, '؟'), r.city.replace(/\uFFFD/g, '؟'), r.phone || '', `="${digitsOnly(r.barcode)}"`]
          .map(csvCell)
          .join(',')
      )
      .join('\r\n')
  );
}

export function buildRecordsCsv(rows: ParcelRecord[]): string {
  const header = ['نام مشتری', 'شهر', 'شماره تماس', 'بارکد پستی', 'وضعیت', 'تاریخ رسید', 'تاریخ ثبت'];
  const lines = [
    header,
    ...rows.map((r) => [
      r.name,
      r.city,
      r.phone || '',
      `="${r.barcode}"`,
      r.status === 'confirmed' ? 'تأیید' : r.status === 'deleted' ? 'حذف‌شده' : 'در انتظار',
      r.postDate || '',
      getDayKey(new Date(r.date))[0],
    ]),
  ];
  return '\uFEFF' + lines.map((row) => row.map(csvCell).join(',')).join('\r\n');
}

export function downloadTextFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 3000);
}

export function openExternalUrl(url: string): boolean {
  try {
    const cap = (window as unknown as {
      Capacitor?: {
        Plugins?: {
          Browser?: { open?: (opts: { url: string }) => void };
          AppLauncher?: { openUrl?: (opts: { url: string }) => void };
        };
      };
      AndroidBridge?: { openUrl?: (url: string) => void };
    });
    if (cap.Capacitor?.Plugins?.Browser?.open) {
      cap.Capacitor.Plugins.Browser.open({ url });
      return true;
    }
    if (cap.Capacitor?.Plugins?.AppLauncher?.openUrl) {
      cap.Capacitor.Plugins.AppLauncher.openUrl({ url });
      return true;
    }
    if (cap.AndroidBridge?.openUrl) {
      cap.AndroidBridge.openUrl(url);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    if (!/^https?:/i.test(url)) {
      window.location.href = url;
      return true;
    }
  } catch {
    // fallback below
  }
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();
  return true;
}

export function buildChannelUrl(
  channel: SendChannelId,
  phone: string,
  text: string
): string | null {
  const intl = phone ? '98' + phone.slice(1) : '';
  switch (channel) {
    case 'sms':
      return phone ? `sms:${phone}?body=${encodeURIComponent(text)}` : null;
    case 'whatsapp':
      return phone ? `https://wa.me/${intl}?text=${encodeURIComponent(text)}` : null;
    case 'telegram':
      return phone ? `https://t.me/+${intl}` : null;
    case 'bale':
      return 'https://web.bale.ai/';
    case 'eitaa':
      return 'https://web.eitaa.com/';
    case 'rubika':
      return 'https://web.rubika.ir/';
    case 'instagram':
      return 'https://www.instagram.com/direct/inbox/';
  }
}

export function buildParcelBackupJson(
  records: ParcelRecord[],
  queue: SmsQueueItem[],
  template: string,
  glyphDump: string
): string {
  return JSON.stringify({
    version: 1,
    records,
    queue,
    template,
    glyphs: glyphDump,
    exportedAt: new Date().toISOString(),
  });
}
