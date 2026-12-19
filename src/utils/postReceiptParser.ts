import { toEnDigits } from './persian';

export interface PdfTextItem {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PdfPageData {
  pageNumber: number;
  items: PdfTextItem[];
}

export interface PostalShipmentRow {
  id: string;
  rowNo: string;
  recipient: string;
  phone: string;
  destCode: string;
  barcode: string;
  city: string;
  date: string;
  time: string;
  sender: string;
  content: string;
  weightGrams: string;
  amountRial: string;
  postOffice: string;
  sourceFile: string;
}

export interface ParsedReceiptMeta {
  reportDate: string;
  reportTime: string;
  postOffice: string;
  operator: string;
  isBulkReceipt: boolean;
}

export interface ParsedReceiptResult {
  meta: ParsedReceiptMeta;
  shipments: PostalShipmentRow[];
  rawText: string;
}

const PERSIAN_LETTERS_RE = /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

export function cleanPdfPersian(raw: string): string {
  if (!raw) return '';
  return raw
    .normalize('NFKC')
    .replace(/\u200b|\u200e|\u200f|\ufeff/g, '')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanDigitsOnly(raw: string): string {
  return toEnDigits(cleanPdfPersian(raw)).replace(/\D/g, '');
}

function extractPhoneFromText(raw: string): { phone: string; remaining: string } {
  const normalized = toEnDigits(cleanPdfPersian(raw));
  const m = normalized.match(/(?:\+?98[\s\-]?|0)9\d{2}[\s\-]?\d{3}[\s\-]?\d{4}/);
  if (m) {
    const digits = m[0].replace(/\D/g, '');
    const phone = digits.startsWith('98') ? `0${digits.slice(2)}` : digits;
    const remaining = normalized.replace(m[0], '').replace(/\s{2,}/g, ' ').trim();
    return { phone, remaining };
  }
  // Sometimes a 9-11 digit phone/code appears alone inside the recipient column (e.g. 09355231151)
  const bareDigits = normalized.replace(/[\s\-]/g, '');
  if (/^\d{8,12}$/.test(bareDigits)) {
    return { phone: bareDigits, remaining: '' };
  }
  return { phone: '', remaining: cleanPdfPersian(raw) };
}

function extractBarcode24(raw: string): string {
  const normalized = toEnDigits(cleanPdfPersian(raw));
  // 1) Prefer an exact standalone 24-digit barcode token (never merge adjacent rowNo like "2 0525...")
  const exact24 = normalized.match(/(?<!\d)(\d{24})(?!\d)/);
  if (exact24) return exact24[1];
  // 2) Next prefer standalone 20-23 digit Iran Post barcode token
  const exact20 = normalized.match(/(?<!\d)(\d{20,23})(?!\d)/);
  if (exact20) return exact20[1];
  // 3) Fallback for barcodes split by spaces/hyphens only when the whole string is short enough to be a barcode
  const compact = normalized.replace(/[\s\-]/g, '');
  if (/^\d{20,24}$/.test(compact)) return compact;
  return '';
}

function findBarcodeInItems(items: PdfTextItem[]): string {
  for (const it of items) {
    const bc = extractBarcode24(it.str);
    if (bc) return bc;
  }
  return extractBarcode24(items.map((i) => i.str).join(' '));
}

interface TextRow {
  y: number;
  items: PdfTextItem[];
}

function groupIntoRows(items: PdfTextItem[], yTolerance = 6): TextRow[] {
  const rows: TextRow[] = [];
  for (const item of items) {
    if (!item.str || !item.str.trim()) continue;
    let row = rows.find((r) => Math.abs(r.y - item.y) <= yTolerance);
    if (!row) {
      row = { y: item.y, items: [] };
      rows.push(row);
    }
    row.items.push(item);
  }
  rows.sort((a, b) => b.y - a.y); // top-to-bottom
  return rows;
}

function joinCellsRtl(items: PdfTextItem[]): string {
  if (items.length === 0) return '';
  const sample = items.map((i) => i.str).join(' ');
  const hasRtl = PERSIAN_LETTERS_RE.test(sample);
  // Preserve multi-line top-to-bottom order inside wrapped cells (e.g. "جاجرود(خسروآبا" + "د)")
  const lineGroups: TextRow[] = [];
  for (const it of items) {
    if (!it.str || !it.str.trim()) continue;
    let grp = lineGroups.find((g) => Math.abs(g.y - it.y) <= 4);
    if (!grp) {
      grp = { y: it.y, items: [] };
      lineGroups.push(grp);
    }
    grp.items.push(it);
  }
  lineGroups.sort((a, b) => b.y - a.y);

  const lines = lineGroups.map((grp) => {
    const sorted = [...grp.items].sort((a, b) => (hasRtl ? b.x - a.x : a.x - b.x));
    return cleanPdfPersian(sorted.map((i) => cleanPdfPersian(i.str)).join(' '));
  }).filter(Boolean);

  if (lines.length <= 1) return lines[0] ?? '';
  // Join broken short word/paren tail (e.g. "د)") cleanly without an extra space
  return lines.reduce((acc, next) => {
    if (!acc) return next;
    if (/^[آ-ی\u064b-\u0652)]{1,2}$/.test(next) && acc.length > 0 && !acc.endsWith(' ')) {
      return `${acc}${next}`;
    }
    return `${acc} ${next}`;
  }, '');
}

interface ColumnBounds {
  key: 'rowNo' | 'barcode' | 'sender' | 'recipient' | 'city' | 'time' | 'destCode' | 'weight' | 'amount';
  minX: number;
  maxX: number;
}

function findItemCenter(item: PdfTextItem): number {
  return item.x + (item.width ? item.width / 2 : 0);
}

function detectHeaderBounds(rows: TextRow[]): { headerY: number; columns: ColumnBounds[] } | null {
  for (const row of rows) {
    const lineText = cleanPdfPersian(
      [...row.items]
        .sort((a, b) => b.x - a.x)
        .map((i) => i.str)
        .join(' ')
    );

    const hasRowNo = lineText.includes('ردیف');
    const hasBarcode = lineText.includes('مرسوله') || lineText.includes('شماره');
    const hasRecipient = lineText.includes('گیرنده');
    const hasCity = lineText.includes('مقصد');

    if (hasRowNo && hasBarcode && (hasRecipient || hasCity)) {
      const sorted = [...row.items].sort((a, b) => findItemCenter(b) - findItemCenter(a)); // rightmost first
      const anchors: Array<{ key: ColumnBounds['key']; cx: number }> = [];

      const pickX = (patterns: RegExp[]): number | null => {
        for (const pat of patterns) {
          // Exact single item match first
          const exact = sorted.find((it) => pat.test(cleanPdfPersian(it.str)));
          if (exact) return findItemCenter(exact);
        }
        // Try adjacent pairs (for 2-word headers like "شماره مرسوله", "کد مقصد", "مبلغ ریال")
        for (const pat of patterns) {
          for (let i = 0; i < sorted.length - 1; i++) {
            const pair = cleanPdfPersian(`${sorted[i].str} ${sorted[i + 1].str}`);
            if (pat.test(pair)) {
              return (findItemCenter(sorted[i]) + findItemCenter(sorted[i + 1])) / 2;
            }
          }
        }
        return null;
      };

      const maybeAdd = (key: ColumnBounds['key'], patterns: RegExp[]) => {
        const cx = pickX(patterns);
        if (cx !== null) anchors.push({ key, cx });
      };

      maybeAdd('rowNo', [/^ردیف$/]);
      maybeAdd('barcode', [/شماره\s*مرسوله/, /^شماره$/, /^مرسوله$/]);
      maybeAdd('sender', [/^فرستنده$/]);
      maybeAdd('recipient', [/^گیرنده$/]);
      maybeAdd('city', [/^مقصد$/]);
      maybeAdd('time', [/^زمان$/]);
      maybeAdd('destCode', [/کد\s*مقصد/]);
      maybeAdd('weight', [/^وزن$/]);
      maybeAdd('amount', [/مبلغ\s*ریال/, /مبلغ/]);

      // Remove duplicate anchors that fell on the same X
      const deduped: typeof anchors = [];
      for (const a of anchors.sort((u, v) => v.cx - u.cx)) {
        if (!deduped.some((d) => Math.abs(d.cx - a.cx) < 8 || d.key === a.key)) {
          deduped.push(a);
        }
      }

      if (deduped.length < 4) continue;

      // Also include unparsed columns like "حق مقر" / "د" / "بیمه" so city/weight don't bleed into them
      const allColCenters = [...new Set(
        sorted
          .filter((it) => {
            const t = cleanPdfPersian(it.str);
            return t.length > 0 && t !== 'بندی';
          })
          .map((it) => Math.round(findItemCenter(it)))
      )].sort((a, b) => b - a);

      const columns: ColumnBounds[] = [];
      for (const anchor of deduped) {
        // Compute neighbor boundaries from all detected header items or deduped anchors
        const useCenters = allColCenters.length >= deduped.length ? allColCenters : deduped.map((d) => d.cx);
        let nearestIdx = 0;
        let bestDist = Infinity;
        useCenters.forEach((c, i) => {
          const d = Math.abs(c - anchor.cx);
          if (d < bestDist) {
            bestDist = d;
            nearestIdx = i;
          }
        });

        const rightNeighbor = nearestIdx > 0 ? useCenters[nearestIdx - 1] : anchor.cx + 80;
        const leftNeighbor =
          nearestIdx < useCenters.length - 1 ? useCenters[nearestIdx + 1] : anchor.cx - 80;

        // If header is "مقصد" and left neighbor is "زمان", keep midpoint tight
        const maxX = (anchor.cx + rightNeighbor) / 2;
        const minX = (anchor.cx + leftNeighbor) / 2;
        columns.push({ key: anchor.key, minX, maxX });
      }

      return { headerY: row.y, columns };
    }
  }
  return null;
}

function detectExplicitColumnBoundaries(
  rows: TextRow[]
): { headerY: number; cols: Record<string, { minX: number; maxX: number }> } | null {
  for (const row of rows) {
    const lineText = cleanPdfPersian(
      [...row.items]
        .sort((a, b) => b.x - a.x)
        .map((i) => i.str)
        .join(' ')
    );
    if (!lineText.includes('ردیف') || !lineText.includes('گیرنده') || !lineText.includes('مقصد')) {
      continue;
    }

    // Build visual header tokens merged by close X proximity (within 40px for 2-word headers? Better: exact keyword match)
    const items = [...row.items]
      .map((i) => ({ ...i, clean: cleanPdfPersian(i.str), cx: findItemCenter(i) }))
      .filter((i) => i.clean.length > 0)
      .sort((a, b) => b.cx - a.cx);

    const findAnchorX = (pred: (s: string) => boolean): number | null => {
      const hit = items.find((i) => pred(i.clean));
      return hit ? hit.cx : null;
    };

    const rowNoX = findAnchorX((s) => s === 'ردیف');
    const combinedBarcodeX = findAnchorX((s) => s.includes('شماره') && s.includes('مرسوله'));
    const barcodeRight = findAnchorX((s) => s === 'شماره');
    const barcodeLeft = findAnchorX((s) => s === 'مرسوله');
    const barcodeX =
      combinedBarcodeX ??
      (barcodeRight !== null && barcodeLeft !== null
        ? (barcodeRight + barcodeLeft) / 2
        : barcodeRight ?? barcodeLeft);
    const senderX = findAnchorX((s) => s === 'فرستنده');
    const recipientX = findAnchorX((s) => s === 'گیرنده');

    // Specifically separate "مقصد" (city) from "کد مقصد" (destCode) — city is ALWAYS to the RIGHT of "زمان"
    const timeX = findAnchorX((s) => s === 'زمان');
    const combinedDestCode = items.find((i) => i.clean.includes('کد') && i.clean.includes('مقصد'))?.cx ?? null;
    const cityCandidates = items.filter((i) => i.clean === 'مقصد');
    const cityX =
      cityCandidates.length > 0
        ? [...cityCandidates].sort((a, b) => b.cx - a.cx)[0].cx // rightmost "مقصد"
        : null;

    const haqMogharrarX =
      items.find((i) => i.clean === 'مقر' || (i.clean.includes('حق') && i.clean.includes('مقر')))?.cx ?? null;
    const destCodeX =
      combinedDestCode ??
      (cityCandidates.length > 1
        ? [...cityCandidates].sort((a, b) => a.cx - b.cx)[0].cx // leftmost "مقصد"
        : items.find((i) => i.clean === 'کد')?.cx ?? null);
    const dalX = items.find((i) => i.clean === 'د')?.cx ?? null;
    const weightX = findAnchorX((s) => s === 'وزن');
    // Disambiguate "مبلغ ریال" (leftmost) from "مبلغ اظهار شده" (middle)
    const amountCandidates = items.filter((i) => i.clean === 'ریال' || i.clean.includes('مبلغ'));
    const amountX =
      items.find((i) => i.clean.includes('ریال'))?.cx ??
      (amountCandidates.length > 0 ? amountCandidates[amountCandidates.length - 1].cx : null);

    if (rowNoX === null || senderX === null || recipientX === null || cityX === null) {
      continue;
    }

    const cols: Record<string, { minX: number; maxX: number }> = {};
    const mid = (a: number, b: number) => (a + b) / 2;

    // Rightmost: rowNo
    const bRowBar = barcodeX !== null ? mid(rowNoX, barcodeX) : rowNoX - 30;
    cols.rowNo = { minX: bRowBar, maxX: rowNoX + 45 };

    // Barcode
    const bBarSend = barcodeX !== null ? mid(barcodeX, senderX) : mid(rowNoX - 40, senderX);
    cols.barcode = { minX: bBarSend, maxX: bRowBar };

    // Sender
    const bSendRec = mid(senderX, recipientX);
    cols.sender = { minX: bSendRec, maxX: bBarSend };

    // Recipient
    const bRecCity = mid(recipientX, cityX);
    cols.recipient = { minX: bRecCity, maxX: bSendRec };

    // City (bounded on left by timeX if present, else haqMogharrarX, else destCodeX)
    const cityLeftRef = timeX ?? haqMogharrarX ?? destCodeX ?? cityX - 55;
    const bCityLeft = mid(cityX, cityLeftRef);
    cols.city = { minX: bCityLeft, maxX: bRecCity };

    // Time
    if (timeX !== null) {
      const timeLeftRef = haqMogharrarX ?? destCodeX ?? timeX - 45;
      cols.time = { minX: mid(timeX, timeLeftRef), maxX: bCityLeft };
    }

    // Dest code
    if (destCodeX !== null) {
      const rightRef = haqMogharrarX ?? timeX ?? cityX;
      const leftRef = dalX ?? weightX ?? destCodeX - 45;
      cols.destCode = { minX: mid(destCodeX, leftRef), maxX: mid(rightRef, destCodeX) };
    }

    // Weight
    if (weightX !== null) {
      const rightRef = dalX ?? destCodeX ?? weightX + 35;
      const leftRef = weightX - 32;
      cols.weight = { minX: leftRef, maxX: mid(rightRef, weightX) };
    }

    // Amount (leftmost column)
    if (amountX !== null) {
      cols.amount = { minX: -100, maxX: amountX + 48 };
    }

    return { headerY: row.y, cols };
  }
  return null;
}

function extractMeta(pages: PdfPageData[]): ParsedReceiptMeta {
  let reportDate = '';
  let reportTime = '';
  let postOffice = '';
  let operator = '';
  let isBulkReceipt = false;

  const firstItems = pages[0]?.items ?? [];
  const rows = groupIntoRows(firstItems, 6);

  for (const row of rows) {
    const line = cleanPdfPersian(
      [...row.items]
        .sort((a, b) => b.x - a.x)
        .map((i) => i.str)
        .join(' ')
    );
    const enLine = toEnDigits(line);

    if (line.includes('رسید مرسولات انبوه') || (line.includes('گیرنده') && line.includes('شماره مرسوله'))) {
      isBulkReceipt = true;
    }

    if (!reportDate) {
      const dateMatch = enLine.match(/(14\d{2}\/\d{1,2}\/\d{1,2})/);
      if (dateMatch) {
        reportDate = dateMatch[1];
      }
    }

    if (!reportTime && (line.includes('ساعت') || line.includes('گزارش'))) {
      const tm = enLine.match(/\b([0-2]?\d:[0-5]\d)(?::[0-5]\d)?\b/);
      if (tm) reportTime = tm[1];
    }

    if (!postOffice && line.includes('دفتر پستی')) {
      const m = line.match(/نام\s*دفتر\s*پستی\s*[:\-]?\s*(.+?)(?:رسید|$)/);
      if (m && m[1].trim()) {
        postOffice = m[1].trim();
      } else {
        const m2 = line.match(/(دفتر\s*پیشخوان[^\n]{0,30})/);
        if (m2) postOffice = m2[1].trim();
      }
    }

    if (!operator && line.includes('کاربر')) {
      const m = line.match(/کاربر\s*[:\-]?\s*(.+?)(?:صفحه|$)/);
      if (m && m[1].trim()) operator = m[1].trim();
    }
  }

  return { reportDate, reportTime, postOffice, operator, isBulkReceipt };
}

function parseContentsTable(pages: PdfPageData[]): {
  byBarcode: Map<string, string>;
  byRowNo: Map<string, { barcode: string; content: string }>;
} {
  const byBarcode = new Map<string, string>();
  const byRowNo = new Map<string, { barcode: string; content: string }>();
  let inContentsSection = false;
  let contentColMinX = 150;
  let contentColMaxX = 520;
  let barcodeColMinX = 520;
  let barcodeColMaxX = 760;
  let rowNoColMinX = 740;

  for (const page of pages) {
    const rows = groupIntoRows(page.items, 6);
    for (const row of rows) {
      const line = cleanPdfPersian(
        [...row.items]
          .sort((a, b) => b.x - a.x)
          .map((i) => i.str)
          .join(' ')
      );
      if (line.includes('محتوی مرسوله') || line.includes('در ذیل ذکر نگردیده')) {
        inContentsSection = true;
        // Dynamically refine X ranges from the contents header row
        const hdrItems = row.items.map((it) => ({
          clean: cleanPdfPersian(it.str),
          cx: findItemCenter(it),
        }));
        const rNo = hdrItems.find((h) => h.clean === 'ردیف')?.cx;
        const bc = hdrItems.find((h) => h.clean.includes('شماره') || h.clean === 'مرسوله')?.cx;
        const ct = hdrItems.find((h) => h.clean.includes('محتوی'))?.cx;
        const val = hdrItems.find((h) => h.clean.includes('ارزش') || h.clean.includes('اظهار'))?.cx;
        if (rNo && bc && ct) {
          rowNoColMinX = (rNo + bc) / 2;
          barcodeColMaxX = rowNoColMinX;
          barcodeColMinX = (bc + ct) / 2;
          contentColMaxX = barcodeColMinX;
          contentColMinX = val ? (ct + val) / 2 : ct - 160;
        }
        continue;
      }

      if (!inContentsSection) continue;
      if (line.includes('کاربر') || line.includes('صفحه') || line.startsWith('جمع')) continue;

      const barcodeItems = row.items.filter((i) => {
        const cx = findItemCenter(i);
        return cx >= barcodeColMinX && cx < barcodeColMaxX;
      });
      const bc = findBarcodeInItems(barcodeItems) || findBarcodeInItems(row.items);
      if (!bc) continue;

      const rNoItems = row.items.filter((i) => findItemCenter(i) >= rowNoColMinX);
      const contentItems = row.items.filter((i) => {
        const cx = findItemCenter(i);
        return cx >= contentColMinX && cx < contentColMaxX;
      });
      const rNo = cleanDigitsOnly(joinCellsRtl(rNoItems));
      const content = joinCellsRtl(contentItems);

      if (content && !/^\d+$/.test(content)) {
        byBarcode.set(bc, content);
      }
      if (rNo) {
        byRowNo.set(rNo, { barcode: bc, content });
      }
    }
  }

  return { byBarcode, byRowNo };
}

export function buildRawTextFromPages(pages: PdfPageData[]): string {
  return pages
    .map((p) => {
      const rows = groupIntoRows(p.items, 6);
      const text = rows
        .map((r) => joinCellsRtl(r.items))
        .filter(Boolean)
        .join('\n');
      return pages.length > 1 ? `--- صفحه ${p.pageNumber} ---\n${text}` : text;
    })
    .join('\n\n')
    .trim();
}

export function parsePostalReceiptPages(
  pages: PdfPageData[],
  sourceFile = ''
): ParsedReceiptResult {
  const rawText = buildRawTextFromPages(pages);
  const meta = extractMeta(pages);
  const contentsMap = parseContentsTable(pages);

  // Detect column geometry from page 1 (or fallback to any page having the main table header)
  let mainCols: Record<string, { minX: number; maxX: number }> | null = null;
  let mainHeaderY = Infinity;
  let headerPageNum = 1;

  for (const page of pages) {
    const rows = groupIntoRows(page.items, 6);
    const detected = detectExplicitColumnBoundaries(rows);
    if (detected) {
      mainCols = detected.cols;
      mainHeaderY = detected.headerY;
      headerPageNum = page.pageNumber;
      meta.isBulkReceipt = true;
      break;
    }
    const fallback = detectHeaderBounds(rows);
    if (fallback && !mainCols) {
      const record: Record<string, { minX: number; maxX: number }> = {};
      fallback.columns.forEach((c) => {
        record[c.key] = { minX: c.minX, maxX: c.maxX };
      });
      mainCols = record;
      mainHeaderY = fallback.headerY;
      headerPageNum = page.pageNumber;
      meta.isBulkReceipt = true;
    }
  }

  if (!mainCols) {
    return { meta, shipments: [], rawText };
  }

  const shipments: PostalShipmentRow[] = [];
  let reachedMainEnd = false;

  const pickCell = (items: PdfTextItem[], key: string): string => {
    const b = mainCols?.[key];
    if (!b) return '';
    const hits = items.filter((i) => {
      const cx = findItemCenter(i);
      return cx >= b.minX && cx < b.maxX;
    });
    return joinCellsRtl(hits);
  };

  for (const page of pages) {
    if (reachedMainEnd) break;
    const rows = groupIntoRows(page.items, 6);

    // Find top boundary below page header on subsequent pages
    let pageTopY = Infinity;
    if (page.pageNumber === headerPageNum) {
      pageTopY = mainHeaderY - 4;
    } else {
      // On page 2+, ignore the repeated report header ("رسید مرسولات انبوه", "تاریخ گزارش", etc.)
      for (const r of rows) {
        const lt = cleanPdfPersian(r.items.map((i) => i.str).join(' '));
        if (
          lt.includes('تاریخ گزارش') ||
          lt.includes('ساعت گزارش') ||
          lt.includes('دفتر پستی') ||
          lt.includes('رسید مرسولات انبوه')
        ) {
          pageTopY = Math.min(pageTopY, r.y - 4);
        }
      }
    }

    // Collect main table rows strictly BEFORE the "جمع" (total) row or contents section header
    const bodyRows: TextRow[] = [];
    for (const r of rows) {
      if (r.y >= pageTopY) continue;
      const lt = cleanPdfPersian(
        [...r.items]
          .sort((a, b) => b.x - a.x)
          .map((i) => i.str)
          .join(' ')
      );
      if (!lt) continue;
      if (lt.includes('کاربر :') || lt.includes('کاربر:') || /^صفحه\s*\d+/.test(lt)) continue;
      if (lt.includes('در ذیل ذکر نگردیده') || lt.includes('محتوی مرسوله')) {
        reachedMainEnd = true;
        break;
      }
      const rowNoDigits = cleanDigitsOnly(pickCell(r.items, 'rowNo'));
      if ((lt === 'جمع' || /(?:^|\s)جمع(?:\s|$)/.test(lt)) && !rowNoDigits) {
        reachedMainEnd = true;
        break;
      }
      bodyRows.push(r);
    }

    // Identify shipment anchor rows (rows that have a numeric `ردیف` in the rightmost column)
    const anchors: Array<{ y: number; rowNo: string; items: PdfTextItem[] }> = [];
    const nonAnchorRows: TextRow[] = [];

    for (const r of bodyRows) {
      const rNoRaw = pickCell(r.items, 'rowNo');
      const rNoDigits = cleanDigitsOnly(rNoRaw);
      const isPureRowNo = rNoDigits.length >= 1 && rNoDigits.length <= 4 && /^\d+$/.test(rNoDigits);
      if (isPureRowNo) {
        anchors.push({ y: r.y, rowNo: rNoDigits, items: [...r.items] });
      } else {
        nonAnchorRows.push(r);
      }
    }

    // Assign orphan/continuation rows (barcodes printed below barcode graphics, wrapped city names)
    for (const extra of nonAnchorRows) {
      const orphanBarcode = findBarcodeInItems(extra.items);

      // If this non-anchor row sits ABOVE the very first anchor on page 2+, it spilled over from the previous page's last row!
      if (
        page.pageNumber > headerPageNum &&
        (anchors.length === 0 || extra.y > anchors[0].y + 8)
      ) {
        if (orphanBarcode && shipments.length > 0 && !shipments[shipments.length - 1].barcode) {
          shipments[shipments.length - 1].barcode = orphanBarcode;
          continue;
        }
        // Check if it's a wrapped city continuation line right above row 27
        if (shipments.length > 0 && !orphanBarcode) {
          const prev = shipments[shipments.length - 1];
          const extraCity = pickCell(extra.items, 'city');
          if (extraCity && !prev.city.includes(extraCity)) {
            prev.city = `${prev.city}${extraCity}`.trim();
          }
          continue;
        }
      }

      if (anchors.length === 0) continue;

      // Otherwise assign to the nearest anchor row (Iran Post prints barcode slightly BELOW the `ردیف` number baseline)
      let best = anchors[0];
      let bestScore = Infinity;
      for (const a of anchors) {
        const dy = Math.abs(a.y - extra.y);
        // Prefer the anchor slightly ABOVE the extra line when it's a barcode
        const bias = orphanBarcode && extra.y <= a.y ? 0.55 : 1.0;
        const score = dy * bias;
        if (score < bestScore) {
          bestScore = score;
          best = a;
        }
      }
      if (bestScore < 55) {
        best.items.push(...extra.items);
      }
    }

    for (const a of anchors) {
      const rawRecipient = pickCell(a.items, 'recipient');
      const { phone, remaining } = extractPhoneFromText(rawRecipient);
      const barcode = extractBarcode24(pickCell(a.items, 'barcode')) || contentsMap.byRowNo.get(a.rowNo)?.barcode || '';
      const sender = pickCell(a.items, 'sender');
      const city = pickCell(a.items, 'city');
      const destCode = cleanDigitsOnly(pickCell(a.items, 'destCode'));
      const timeRaw = toEnDigits(pickCell(a.items, 'time'));
      const timeMatch = timeRaw.match(/\d{1,2}:\d{2}(?::\d{2})?/);
      const weightGrams = cleanDigitsOnly(pickCell(a.items, 'weight'));
      const amountRial = cleanDigitsOnly(pickCell(a.items, 'amount'));
      const content =
        (barcode && contentsMap.byBarcode.get(barcode)) ||
        contentsMap.byRowNo.get(a.rowNo)?.content ||
        '';

      // Skip accidental blank rows
      if (!barcode && !rawRecipient && !city) continue;

      shipments.push({
        id: `${sourceFile || 'pdf'}-${a.rowNo}-${barcode || Math.random().toString(36).slice(2, 7)}`,
        rowNo: a.rowNo,
        recipient: remaining || (phone ? '' : rawRecipient),
        phone,
        destCode,
        barcode,
        city,
        date: meta.reportDate,
        time: timeMatch ? timeMatch[0] : meta.reportTime,
        sender,
        content,
        weightGrams,
        amountRial,
        postOffice: meta.postOffice,
        sourceFile,
      });
    }
  }

  // Final pass: reconcile any still-missing barcodes from the second table by rowNo
  for (const s of shipments) {
    if (!s.barcode) {
      const fromTbl2 = contentsMap.byRowNo.get(s.rowNo);
      if (fromTbl2?.barcode) s.barcode = fromTbl2.barcode;
    }
    if (!s.content && s.barcode) {
      s.content = contentsMap.byBarcode.get(s.barcode) || '';
    }
  }

  return { meta, shipments, rawText };
}

export function buildShipmentCsv(rows: PostalShipmentRow[]): string {
  const header = [
    'ردیف',
    'نام مشتری (گیرنده)',
    'تلفن / کد',
    'بارکد دقیق',
    'شهر مقصد',
    'کد مقصد',
    'تاریخ',
    'ساعت',
    'فرستنده',
    'محتوا',
    'وزن (گرم)',
    'مبلغ (ریال)',
    'فایل',
  ];

  const esc = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`;

  // Prefix barcode with tab or ='...' formula? Use raw text with ="..."? Safer CSV: quote string cleanly (and prepend \u200c? No — user wants exact barcode copyable!)
  // Adding Excel text-force format only if needed? Using raw quoted string keeps standard CSV clean.
  const lines = [
    header.map(esc).join(','),
    ...rows.map((r, i) =>
      [
        r.rowNo || String(i + 1),
        r.recipient || '—',
        r.phone || '',
        r.barcode ? `\t${r.barcode}` : '',
        r.city || '',
        r.destCode || '',
        r.date || '',
        r.time || '',
        r.sender || '',
        r.content || '',
        r.weightGrams || '',
        r.amountRial || '',
        r.sourceFile || '',
      ]
        .map(esc)
        .join(',')
    ),
  ];

  // Add UTF-8 BOM so Microsoft Excel renders Persian characters properly
  return '\uFEFF' + lines.join('\r\n');
}
