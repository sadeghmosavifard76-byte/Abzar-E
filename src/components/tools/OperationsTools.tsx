import React, { useEffect, useState } from 'react';
import { ArrowLeft, Printer, Plus, CheckCircle2, Trash2, BellRing, Sparkles, AlertTriangle } from 'lucide-react';
import { SettingsState } from '../../data/defaults';
import {
  addMonthsJalali,
  addWorkDaysJalali,
  compareJalali,
  fmt,
  fmtDecimal,
  formatJalaliEn,
  formatJalaliFa,
  isValidIranPostalCode,
  jalaliNice,
  parseJalali,
  parseNum,
  roundPrecise,
  todayJalali,
  toEnDigits,
  toFaDigits,
  validateNumInput,
} from '../../utils/persian';
import {
  CopyButton,
  FieldLabel,
  InputBox,
  OutputBox,
  SegmentedToggle,
  SelectBox,
  ToolCard,
} from '../ToolCard';
import { EditableTableKey } from '../EditableTableModal';
import { PdfReaderTab } from '../PdfReaderTab';

function normalizeDigitsKeepSpaces(raw: string): string {
  const FA = '۰۱۲۳۴۵۶۷۸۹';
  const AR = '٠١٢٣٤٥٦٧٨٩';
  return raw
    .replace(/[۰-۹]/g, (d) => String(FA.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR.indexOf(d)));
}

function extractAddressFields(rawInput: string) {
  const text = normalizeDigitsKeepSpaces(rawInput).trim();
  if (!text) return null;

  let working = text;
  let phone = '';
  let zip = '';
  let track = '';
  let name = '';

  // 1) Tracking code (20-24 digit postal barcode or explicit tracking label)
  const trackLabeled = working.match(/(?:کد\s*رهگیری|رهگیری|مرسوله)\s*[:\-–]?\s*([A-Za-z0-9\-]{8,28})/);
  if (trackLabeled) {
    track = trackLabeled[1].trim();
    working = working.replace(trackLabeled[0], ' ');
  } else {
    const longDigits = working.match(/(?<!\d)\d{20,24}(?!\d)/);
    if (longDigits) {
      track = longDigits[0];
      working = working.replace(longDigits[0], ' ');
    }
  }

  // 2) Mobile phone (09xx xxx xxxx or +989...)
  const phoneMatch = working.match(/(?:\+?98[\s\-]?|0)9\d{2}[\s\-]?\d{3}[\s\-]?\d{4}/);
  if (phoneMatch) {
    const digitsOnly = phoneMatch[0].replace(/\D/g, '');
    phone = digitsOnly.startsWith('98') ? `0${digitsOnly.slice(2)}` : digitsOnly;
    working = working.replace(phoneMatch[0], ' ');
  }

  // 3) 10-digit Iran postal code
  const zipLabeled = working.match(/(?:کد\s*پستی|کدپستی|پستی)\s*[:\-–]?\s*(\d[\d\s\-]{8,12}\d)/);
  if (zipLabeled) {
    const zDigits = zipLabeled[1].replace(/\D/g, '');
    if (/^\d{10}$/.test(zDigits)) {
      zip = zDigits;
      working = working.replace(zipLabeled[0], ' ');
    }
  }
  if (!zip) {
    const zipMatch = working.match(/(?<!\d)\d{5}[\s\-]?\d{5}(?!\d)/);
    if (zipMatch) {
      zip = zipMatch[0].replace(/\D/g, '');
      working = working.replace(zipMatch[0], ' ');
    }
  }

  // 4) Recipient name from label or clean first line
  const lines = working
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const addrKeywords = /(استان|شهر|خیابان|خ\.|کوچه|پلاک|واحد|طبقه|بلوار|میدان|مجتمع|آدرس|نشانی|تهران|مشهد|اصفهان|شیراز|تبریز|کرج)/;
  const remainingLines: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const nameLabeled = line.match(
      /^(?:نام(?:\s*و\s*نام\s*خانوادگی)?|تحویل[\s\u200c]*گیرنده|گیرنده|مشتری)\s*[:\-–]\s*(.+)$/
    );
    if (nameLabeled && !name) {
      name = nameLabeled[1].trim();
      continue;
    }
    const addrLabeled = line.match(/^(?:آدرس(?:\s*دقیق)?|نشانی)\s*[:\-–]\s*(.*)$/);
    if (addrLabeled) {
      if (addrLabeled[1].trim()) remainingLines.push(addrLabeled[1].trim());
      continue;
    }
    if (/^(?:تلفن|موبایل|شماره(?:\s*تماس)?|کد\s*پستی|کدپستی)\s*[:\-–]?\s*$/.test(line)) {
      continue;
    }
    if (
      !name &&
      i === 0 &&
      line.length >= 3 &&
      line.length <= 36 &&
      !/\d/.test(line) &&
      !addrKeywords.test(line)
    ) {
      name = line.replace(/^(?:آقای|خانم)?\s*/, (m) => m).trim();
      continue;
    }
    remainingLines.push(line.replace(/^(?:تلفن|موبایل|شماره تماس)\s*[:\-–]\s*/g, '').trim());
  }

  const address = remainingLines
    .filter(Boolean)
    .join('، ')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return { name, phone, zip, track, address };
}

interface CommonProps {
  settings: SettingsState;
  onUpdate: (patch: Partial<SettingsState>) => void;
  isFav: (id: string) => boolean;
  onToggleFav: (id: string) => void;
  onOpenTable: (key: EditableTableKey) => void;
  canSee: (id: string) => boolean;
  visibleIds: Set<string>;
  onBack?: () => void;
  onSendWeightToShip?: (kgStr: string) => void;
  transferShipWeight?: { value: string; nonce: number } | null;
  transferTracking?: { value: string; nonce: number } | null;
}

export const OperationsTools: React.FC<CommonProps> = ({
  settings,
  onUpdate,
  isFav,
  onToggleFav,
  onOpenTable,
  canSee,
  visibleIds,
  onBack,
  onSendWeightToShip,
  transferShipWeight,
  transferTracking,
}) => {
  const [shipWeight, setShipWeight] = useState('');
  const [shipL, setShipL] = useState('');
  const [shipW, setShipW] = useState('');
  const [shipH, setShipH] = useState('');
  const [shipSvc, setShipSvc] = useState<'post' | 'tipax' | 'courier'>('post');

  useEffect(() => {
    if (transferShipWeight && transferShipWeight.value) {
      setShipWeight(transferShipWeight.value);
    }
  }, [transferShipWeight]);

  const [qtys, setQtys] = useState<Record<string, number>>({});

  const [lProdId, setLProdId] = useState(settings.leatherCons[0]?.id || 'bag');
  const [lQty, setLQty] = useState('1');
  const [lUnit, setLUnit] = useState<'sqft' | 'sqm'>('sqft');
  const [lPrice, setLPrice] = useState('');
  const [lWaste, setLWaste] = useState('20');

  const [etaDate, setEtaDate] = useState(todayJalali());
  const [etaPrep, setEtaPrep] = useState('2');
  const [etaSvc, setEtaSvc] = useState<'post' | 'tipax' | 'courier'>('post');
  const [etaCity, setEtaCity] = useState<'tehran' | 'near' | 'far'>('near');

  const [careName, setCareName] = useState('');
  const [careDate, setCareDate] = useState(todayJalali());
  const [careProd, setCareProd] = useState<'کفش' | 'کیف' | 'کت و پالتو' | 'کمربند و دستکش'>('کفش');
  const [confirmClearCare, setConfirmClearCare] = useState(false);

  const [rcSender, setRcSender] = useState('فروشگاه امپراطور چرم');
  const [rcSenderPhone, setRcSenderPhone] = useState('');
  const [rcRecName, setRcRecName] = useState('');
  const [rcRecPhone, setRcRecPhone] = useState('');
  const [rcRecAddr, setRcRecAddr] = useState('');
  const [rcRecZip, setRcRecZip] = useState('');
  const [rcItems, setRcItems] = useState('');
  const [rcTrack, setRcTrack] = useState('');
  const [rcPay, setRcPay] = useState('پرداخت شده');
  const [rcPrintMode, setRcPrintMode] = useState<'a4' | '10x15'>('a4');
  const [rawPasteOpen, setRawPasteOpen] = useState(false);
  const [rawPasteText, setRawPasteText] = useState('');
  const [parseFeedback, setParseFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [pdfSubTab, setPdfSubTab] = useState<'reader' | 'receipt'>('reader');
  const [pdfClearNonce, setPdfClearNonce] = useState(0);

  useEffect(() => {
    if (transferTracking && transferTracking.value) {
      setRcTrack(transferTracking.value);
    }
  }, [transferTracking]);

  // Ship computation
  const shipWCheck = validateNumInput(shipWeight, { label: 'وزن بسته', allowEmpty: true });
  const shipLCheck = validateNumInput(shipL, { label: 'طول بسته', allowEmpty: true });
  const shipWDimCheck = validateNumInput(shipW, { label: 'عرض بسته', allowEmpty: true });
  const shipHCheck = validateNumInput(shipH, { label: 'ارتفاع بسته', allowEmpty: true });
  const shipErr =
    (shipWeight.trim() !== '' && !shipWCheck.ok && shipWCheck.message) ||
    (shipL.trim() !== '' && !shipLCheck.ok && shipLCheck.message) ||
    (shipW.trim() !== '' && !shipWDimCheck.ok && shipWDimCheck.message) ||
    (shipH.trim() !== '' && !shipHCheck.ok && shipHCheck.message) ||
    '';

  const wActual = parseNum(shipWeight);
  const sL = parseNum(shipL);
  const sW = parseNum(shipW);
  const sH = parseNum(shipH);
  const volWeight =
    !shipErr && Number.isFinite(sL) && Number.isFinite(sW) && Number.isFinite(sH) && sL > 0 && sW > 0 && sH > 0
      ? roundPrecise((sL * sW * sH) / 5000, 2)
      : 0;
  const effWeight =
    !shipErr && Number.isFinite(wActual) && wActual > 0
      ? Math.max(wActual, volWeight)
      : !shipErr && volWeight > 0
      ? volWeight
      : NaN;

  const tiers = [...(settings.shipTbl[shipSvc] || [])].sort((a, b) => a.maxKg - b.maxKg);
  const matchedTier =
    Number.isFinite(effWeight) && tiers.length > 0
      ? tiers.find((t) => effWeight <= t.maxKg) || tiers[tiers.length - 1]
      : null;

  // Weight computation
  let totalGrams = 0;
  let totalItemsCount = 0;
  settings.weightTbl.forEach((item) => {
    const q = qtys[item.id] || 0;
    if (q > 0) {
      totalGrams += q * item.grams;
      totalItemsCount += q;
    }
  });
  const cartonGrams = totalItemsCount > 0 ? (totalGrams > 2000 ? 450 : 250) : 0;
  const grandKg = roundPrecise((totalGrams + cartonGrams) / 1000, 2);
  const boxSuggestion =
    totalItemsCount === 0
      ? ''
      : totalGrams <= 500
      ? 'جعبه کوچک (سایز ۲ پستی: حدود ۲۰×۱۵×۱۰ cm)'
      : totalGrams <= 1600
      ? 'جعبه متوسط (سایز ۴ پستی: حدود ۳۰×۲۰×۱۵ cm)'
      : totalGrams <= 3200
      ? 'جعبه بزرگ (سایز ۶ پستی: حدود ۴۰×۳۰×۲۰ cm)'
      : 'کارتن حجیم لباس / چندبسته (حدود ۵۵×۴۰×۲۵ cm)';

  // Leather computation
  const lItem = settings.leatherCons.find((x) => x.id === lProdId) || settings.leatherCons[0];
  const lQtyCheck = validateNumInput(lQty, { label: 'تعداد سفارش', allowEmpty: true });
  const lPriceCheck = validateNumInput(lPrice, { label: 'قیمت چرم', allowEmpty: true, allowZero: true });
  const lWasteCheck = validateNumInput(lWaste, {
    label: 'ضریب پرت برش',
    allowEmpty: true,
    allowZero: true,
    min: 0,
    max: 100,
  });
  const lErr =
    (lQty.trim() !== '' && !lQtyCheck.ok && lQtyCheck.message) ||
    (lPrice.trim() !== '' && !lPriceCheck.ok && lPriceCheck.message) ||
    (lWaste.trim() !== '' && !lWasteCheck.ok && lWasteCheck.message) ||
    '';
  const lQ = parseNum(lQty);
  const lP = parseNum(lPrice);
  const lW = parseNum(lWaste);
  const lReady = !lErr && lItem && Number.isFinite(lQ) && lQ > 0;
  const netArea = lReady ? roundPrecise(lItem[lUnit] * lQ, 2) : NaN;
  const wasteFactor = Number.isFinite(lW) ? 1 + Math.max(0, lW) / 100 : 1.2;
  const grossArea = lReady ? roundPrecise(netArea * wasteFactor, 2) : NaN;
  const totalMatCost = lReady && Number.isFinite(lP) && lP > 0 ? roundPrecise(grossArea * lP, 2) : NaN;

  // ETA computation
  const etaStart = parseJalali(etaDate);
  const etaPrepCheck = validateNumInput(etaPrep, {
    label: 'زمان آماده‌سازی',
    allowEmpty: true,
    allowZero: true,
    min: 0,
    max: 120,
  });
  const prepDays = parseNum(etaPrep);
  const etaErr = etaPrep.trim() !== '' && !etaPrepCheck.ok ? etaPrepCheck.message : '';
  const etaReady = !etaErr && etaStart !== null && Number.isFinite(prepDays) && prepDays >= 0;
  let etaMinStr = '';
  let etaMaxStr = '';
  if (etaReady && etaStart) {
    const readyShipDay = addWorkDaysJalali(etaStart, prepDays, settings.holidays);
    let transitMin = 1;
    let transitMax = 2;
    if (etaSvc === 'courier') {
      transitMin = 0;
      transitMax = 1;
    } else if (etaSvc === 'tipax') {
      transitMin = etaCity === 'tehran' ? 1 : etaCity === 'near' ? 1 : 2;
      transitMax = etaCity === 'tehran' ? 2 : etaCity === 'near' ? 3 : 4;
    } else {
      transitMin = etaCity === 'tehran' ? 2 : etaCity === 'near' ? 2 : 4;
      transitMax = etaCity === 'tehran' ? 3 : etaCity === 'near' ? 4 : 6;
    }
    const d1 = addWorkDaysJalali(readyShipDay, transitMin, settings.holidays);
    const d2 = addWorkDaysJalali(readyShipDay, transitMax, settings.holidays);
    etaMinStr = jalaliNice(d1);
    etaMaxStr = jalaliNice(d2);
  }

  // Care computation
  const careStart = parseJalali(careDate);
  const careRangeMonths: Record<typeof careProd, [number, number]> = {
    کفش: [2, 3],
    کیف: [4, 6],
    'کت و پالتو': [4, 6],
    'کمربند و دستکش': [3, 4],
  };
  const [mMin, mMax] = careRangeMonths[careProd];
  const careDueMin = careStart ? addMonthsJalali(careStart, mMin) : null;
  const careDueMax = careStart ? addMonthsJalali(careStart, mMax) : null;
  const careCustomerText = `${careName.trim() ? `سلام ${careName.trim()} عزیز،\n` : 'سلام وقت‌بخیر،\n'}امیدواریم از ${careProd} چرمی خود لذت ببرید! برای حفظ نرمی و جلوگیری از ترک‌خوردگی چرم طبیعی، هر ${toFaDigits(mMin)} تا ${toFaDigits(mMax)} ماه یک‌بار سطح چرم را با دستمال نرم تمیز کرده و مقدار کمی کرم یا واکس مخصوص چرم بزنید (دور از گرمای مستقیم بخاری و نور آفتاب نگهداری شود).`;

  const todayParsed = parseJalali(todayJalali())!;
  const dueTodayOrOverdue = settings.careList.filter((item) => {
    if (item.done) return false;
    const due = parseJalali(item.dueDate);
    if (!due) return false;
    return compareJalali(due, todayParsed) <= 0;
  });

  const handleSaveCare = () => {
    if (!careDueMin) return;
    const nextItem = {
      id: String(Date.now()),
      customer: careName.trim() || `یادداشت ${careProd}`,
      product: careProd,
      buyDate: formatJalaliEn(careStart!),
      dueDate: formatJalaliEn(careDueMin),
      done: false,
    };
    onUpdate({ careList: [nextItem, ...settings.careList] });
  };

  const applyAddressText = (sourceText: string) => {
    if (!sourceText.trim()) {
      setParseFeedback({ ok: false, msg: 'ابتدا متن پیام آدرس را وارد کنید.' });
      return;
    }
    const parsed = extractAddressFields(sourceText);
    if (!parsed) {
      setParseFeedback({ ok: false, msg: 'متنی برای استخراج وجود ندارد.' });
      return;
    }
    const foundParts: string[] = [];
    if (parsed.name) {
      setRcRecName(parsed.name);
      foundParts.push('نام');
    }
    if (parsed.phone) {
      setRcRecPhone(parsed.phone);
      foundParts.push('موبایل');
    }
    if (parsed.zip) {
      setRcRecZip(parsed.zip);
      foundParts.push('کد پستی');
    }
    if (parsed.track) {
      setRcTrack(parsed.track);
      foundParts.push('کد رهگیری');
    }
    if (parsed.address) {
      setRcRecAddr(parsed.address);
      foundParts.push('آدرس');
    }
    if (foundParts.length === 0) {
      setParseFeedback({
        ok: false,
        msg: 'مشخصات استانداردی شناسایی نشد؛ لطفاً فیلدها را دستی وارد یا اصلاح کنید.',
      });
      return;
    }
    setParseFeedback({
      ok: true,
      msg: `فیلدهای استخراج‌شده: ${foundParts.join('، ')}`,
    });
  };

  const handleExtractAddress = () => {
    applyAddressText(rawPasteText);
  };

  const handleSendPdfTextToReceipt = (text: string) => {
    setRawPasteText(text);
    setRawPasteOpen(true);
    setPdfSubTab('receipt');
    applyAddressText(text);
  };

  const zipNonEmpty = rcRecZip.trim().length > 0;
  const zipInvalid = zipNonEmpty && !isValidIranPostalCode(rcRecZip);
  const recPhoneDigits = toEnDigits(rcRecPhone).replace(/\D/g, '');
  const recPhoneWarn = recPhoneDigits.length > 0 && !/^09\d{9}$/.test(recPhoneDigits);

  return (
    <div className="grid grid-cols-1 gap-4">
      {visibleIds.has('ship') && canSee('ship') && (
        <ToolCard
          id="ship"
          title="هزینه‌ی ارسال"
          icon="🚚"
          skin="cream"
          isFav={isFav('ship')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onEditTable={() => onOpenTable('shipTbl')}
          editLabel="تنظیم تعرفه"
          onClear={() => {
            setShipWeight('');
            setShipL('');
            setShipW('');
            setShipH('');
          }}
        >
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <FieldLabel>سرویس ارسال</FieldLabel>
              <SelectBox
                value={shipSvc}
                onChange={(e) => setShipSvc(e.target.value as 'post' | 'tipax' | 'courier')}
              >
                <option value="post">پست پیشتاز</option>
                <option value="tipax">تیپاکس</option>
                <option value="courier">پیک شهری</option>
              </SelectBox>
            </div>
            <div>
              <FieldLabel>وزن بسته</FieldLabel>
              <InputBox
                unit="kg"
                value={shipWeight}
                onChange={(e) => setShipWeight(e.target.value)}
                placeholder="مثلاً ۱٫۵"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <FieldLabel>طول (cm)</FieldLabel>
              <InputBox value={shipL} onChange={(e) => setShipL(e.target.value)} placeholder="اختیاری" />
            </div>
            <div>
              <FieldLabel>عرض (cm)</FieldLabel>
              <InputBox value={shipW} onChange={(e) => setShipW(e.target.value)} placeholder="اختیاری" />
            </div>
            <div>
              <FieldLabel>ارتفاع (cm)</FieldLabel>
              <InputBox value={shipH} onChange={(e) => setShipH(e.target.value)} placeholder="اختیاری" />
            </div>
          </div>

          <OutputBox>
            {shipErr ? (
              <p className="text-red-600 dark:text-red-400 text-xs font-semibold">{shipErr}</p>
            ) : tiers.length === 0 ? (
              <div className="space-y-2.5">
                <p className="text-[#5B3510] dark:text-[#F0C87D] font-semibold">
                  تعرفه‌ای برای این سرویس ثبت نشده است. تعرفه واقعی خود را وارد کنید.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenTable('shipTbl')}
                  className="min-h-[40px] px-3.5 text-xs font-bold gold-cta rounded-xl"
                >
                  ورود جدول تعرفه ارسال
                </button>
              </div>
            ) : !Number.isFinite(effWeight) ? (
              <p className="text-[#856E58] dark:text-[#B9A48E] text-xs">
                وزن یا ابعاد بسته را وارد کنید.
              </p>
            ) : (
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-xs">
                  <span className="text-[#7D6652] dark:text-[#B9A48E]">
                    وزن حجمی (طول×عرض×ارتفاع ÷ ۵۰۰۰):
                  </span>
                  <span>{fmtDecimal(volWeight, 2)} kg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7D6652] dark:text-[#B9A48E]">وزن مؤثر:</span>
                  <span className="font-semibold">{fmtDecimal(effWeight, 2)} kg</span>
                </div>
                {matchedTier && (
                  <div className="flex justify-between pt-1.5 border-t border-[#E6D8C5] dark:border-[#3E2A1D]">
                    <span className="font-medium">
                      هزینه ارسال از تعرفه (تا {fmtDecimal(matchedTier.maxKg, 1)} kg):
                    </span>
                    <span className="font-extrabold text-[#5C2D12] dark:text-[#F9D896]">
                      {fmt(matchedTier.price)} تومان
                    </span>
                  </div>
                )}
              </div>
            )}
          </OutputBox>
          <CopyButton
            fullWidth
            text={
              matchedTier && Number.isFinite(effWeight)
                ? `هزینه ارسال (${shipSvc === 'post' ? 'پست پیشتاز' : shipSvc === 'tipax' ? 'تیپاکس' : 'پیک'}): ${fmt(matchedTier.price)} تومان`
                : ''
            }
          />
        </ToolCard>
      )}

      {visibleIds.has('weight') && canSee('weight') && (
        <ToolCard
          id="weight"
          title="وزن و جعبه‌ی مناسب"
          icon="📦"
          skin="cream"
          isFav={isFav('weight')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onEditTable={() => onOpenTable('weightTbl')}
          onClear={() => setQtys({})}
        >
          <div className="space-y-2">
            {settings.weightTbl.map((item) => {
              const q = qtys[item.id] || 0;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 py-2 border-b border-[#E6D8C5] dark:border-[#3E2A1D] last:border-0"
                >
                  <div className="min-w-0">
                    <span className="text-sm font-semibold block truncate">{item.name}</span>
                    <span className="text-xs text-[#7D6652] dark:text-[#B9A48E]">
                      {fmt(item.grams)} گرم
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setQtys({ ...qtys, [item.id]: Math.max(0, q - 1) })}
                      className="w-9 h-9 rounded-xl border border-[#DFCEB8] dark:border-[#493223] bg-[#FFFDF9] dark:bg-[#140C08] text-base font-bold"
                    >
                      −
                    </button>
                    <span className="w-7 text-center text-sm font-bold tabular-nums">
                      {toFaDigits(q)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQtys({ ...qtys, [item.id]: q + 1 })}
                      className="w-9 h-9 rounded-xl border border-[#DFCEB8] dark:border-[#493223] bg-[#FFFDF9] dark:bg-[#140C08] text-base font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <OutputBox>
            {totalItemsCount === 0 ? (
              <p className="text-[#856E58] dark:text-[#B9A48E] text-xs">
                تعداد محصولات سفارش را با + انتخاب کنید.
              </p>
            ) : (
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#7D6652] dark:text-[#B9A48E]">
                    وزن محصولات ({toFaDigits(totalItemsCount)} قلم):
                  </span>
                  <span>{fmt(totalGrams)} گرم</span>
                </div>
                <div className="flex justify-between font-extrabold text-[#5C2D12] dark:text-[#F9D896]">
                  <span>وزن کل با کارتن (~{fmt(cartonGrams)} گرم):</span>
                  <span>{fmtDecimal(grandKg, 2)} کیلوگرم</span>
                </div>
                <p className="text-xs text-[#6E553E] dark:text-[#C7B095] pt-1.5 border-t border-[#E6D8C5] dark:border-[#3E2A1D]">
                  جعبه پیشنهادی: <strong>{boxSuggestion}</strong>
                </p>
              </div>
            )}
          </OutputBox>
          {totalItemsCount > 0 && onSendWeightToShip && (
            <button
              type="button"
              onClick={() => onSendWeightToShip(grandKg.toFixed(2))}
              className="w-full min-h-[44px] px-4 text-xs sm:text-sm font-bold gold-cta rounded-xl inline-flex items-center justify-center gap-1.5"
            >
              <span>انتقال وزن به هزینه‌ی ارسال</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
        </ToolCard>
      )}

      {visibleIds.has('leather') && canSee('leather') && (
        <ToolCard
          id="leather"
          title="مصرف چرم برای سفارش اختصاصی"
          icon="✂️"
          skin="cream"
          isFav={isFav('leather')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onEditTable={() => onOpenTable('leatherCons')}
          editLabel="جدول مصرف"
          onClear={() => {
            setLQty('1');
            setLPrice('');
            setLWaste('20');
          }}
        >
          <div className="grid grid-cols-2 gap-2.5">
            <div className="col-span-2">
              <FieldLabel>نوع محصول (جدول مصرف قابل ویرایش)</FieldLabel>
              <SelectBox value={lProdId} onChange={(e) => setLProdId(e.target.value)}>
                {settings.leatherCons.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — {fmtDecimal(c[lUnit], 2)}{' '}
                    {lUnit === 'sqft' ? 'فوت مربع' : 'متر مربع'}
                  </option>
                ))}
              </SelectBox>
            </div>
            <div>
              <FieldLabel>واحد چرم</FieldLabel>
              <SelectBox
                value={lUnit}
                onChange={(e) => setLUnit(e.target.value as 'sqft' | 'sqm')}
              >
                <option value="sqft">فوت مربع (Sq.Ft)</option>
                <option value="sqm">متر مربع (m²)</option>
              </SelectBox>
            </div>
            <div>
              <FieldLabel>تعداد سفارش</FieldLabel>
              <InputBox value={lQty} onChange={(e) => setLQty(e.target.value)} placeholder="۱" />
            </div>
            <div>
              <FieldLabel>قیمت هر {lUnit === 'sqft' ? 'فوت' : 'متر'} چرم</FieldLabel>
              <InputBox
                unit="تومان"
                value={lPrice}
                onChange={(e) => setLPrice(e.target.value)}
                placeholder="مثلاً ۱۸۰٬۰۰۰"
              />
            </div>
            <div>
              <FieldLabel>ضریب پرت برش</FieldLabel>
              <InputBox unit="%" value={lWaste} onChange={(e) => setLWaste(e.target.value)} placeholder="۲۰" />
            </div>
          </div>

          <OutputBox>
            {lErr ? (
              <p className="text-red-600 dark:text-red-400 text-xs font-semibold">{lErr}</p>
            ) : !lReady ? (
              <p className="text-[#856E58] dark:text-[#B9A48E] text-xs">
                تعداد و اطلاعات چرم را وارد کنید.
              </p>
            ) : (
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#7D6652] dark:text-[#B9A48E]">متراژ خالص الگو:</span>
                  <span>
                    {fmtDecimal(netArea, 2)} {lUnit === 'sqft' ? 'فوت مربع' : 'متر مربع'}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-[#5C2D12] dark:text-[#F9D896]">
                  <span>متراژ لازم با پرت ({toFaDigits(lW || '20')}٪):</span>
                  <span>
                    {fmtDecimal(grossArea, 2)} {lUnit === 'sqft' ? 'فوت مربع' : 'متر مربع'}
                  </span>
                </div>
                {Number.isFinite(totalMatCost) && (
                  <div className="flex justify-between pt-1.5 border-t border-[#E6D8C5] dark:border-[#3E2A1D]">
                    <span className="font-medium">هزینه تقریبی مواد چرم:</span>
                    <span className="font-extrabold text-emerald-700 dark:text-emerald-400">
                      {fmt(totalMatCost)} تومان
                    </span>
                  </div>
                )}
              </div>
            )}
          </OutputBox>
        </ToolCard>
      )}

      {visibleIds.has('eta') && canSee('eta') && (
        <ToolCard
          id="eta"
          title="تاریخ تحویل تقریبی"
          icon="📅"
          skin="cream"
          isFav={isFav('eta')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onEditTable={() => onOpenTable('holidays')}
          editLabel="لیست تعطیلات"
          onClear={() => {
            setEtaDate(todayJalali());
            setEtaPrep('2');
          }}
        >
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <FieldLabel>تاریخ سفارش (شمسی)</FieldLabel>
              <InputBox
                value={etaDate}
                onChange={(e) => setEtaDate(e.target.value)}
                placeholder="1405/09/25"
              />
            </div>
            <div>
              <FieldLabel>زمان آماده‌سازی (روز کاری)</FieldLabel>
              <InputBox
                value={etaPrep}
                onChange={(e) => setEtaPrep(e.target.value)}
                placeholder="۲"
              />
            </div>
            <div>
              <FieldLabel>روش ارسال</FieldLabel>
              <SelectBox
                value={etaSvc}
                onChange={(e) => setEtaSvc(e.target.value as 'post' | 'tipax' | 'courier')}
              >
                <option value="post">پست پیشتاز</option>
                <option value="tipax">تیپاکس</option>
                <option value="courier">پیک شهری</option>
              </SelectBox>
            </div>
            <div>
              <FieldLabel>شهر مقصد</FieldLabel>
              <SelectBox
                value={etaCity}
                onChange={(e) => setEtaCity(e.target.value as 'tehran' | 'near' | 'far')}
              >
                <option value="tehran">تهران</option>
                <option value="near">شهرستان نزدیک</option>
                <option value="far">شهرستان دور</option>
              </SelectBox>
            </div>
          </div>

          <OutputBox>
            {etaErr ? (
              <p className="text-red-600 dark:text-red-400 text-xs font-semibold">{etaErr}</p>
            ) : !etaReady ? (
              <p className="text-[#856E58] dark:text-[#B9A48E] text-xs">
                تاریخ شمسی معتبر (مثلاً ۱۴۰۵/۰۹/۲۵) و روز آماده‌سازی را وارد کنید.
              </p>
            ) : (
              <div className="space-y-1.5 text-sm">
                <span className="text-xs text-[#7D6652] dark:text-[#B9A48E] block">
                  بازه تحویل تقریبی (با کسر جمعه‌ها و تعطیلات رسمی):
                </span>
                <p className="font-extrabold text-[#5C2D12] dark:text-[#F9D896] text-base">
                  {etaMinStr === etaMaxStr ? etaMinStr : `از ${etaMinStr} تا ${etaMaxStr}`}
                </p>
              </div>
            )}
          </OutputBox>
          <CopyButton
            fullWidth
            text={
              etaReady
                ? `زمان تحویل تقریبی سفارش شما: ${
                    etaMinStr === etaMaxStr ? etaMinStr : `بین ${etaMinStr} تا ${etaMaxStr}`
                  }`
                : ''
            }
            label="کپی زمان تحویل"
          />
        </ToolCard>
      )}

      {visibleIds.has('care') && canSee('care') && (
        <ToolCard
          id="care"
          title="محاسبه زمان مراقبت و پیام نگهداری چرم"
          icon="🧽"
          skin="cream"
          isFav={isFav('care')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onClear={() => {
            setCareName('');
            setCareDate(todayJalali());
            setConfirmClearCare(false);
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <FieldLabel>برچسب یا نام دلخواه (اختیاری)</FieldLabel>
              <InputBox
                value={careName}
                onChange={(e) => setCareName(e.target.value)}
                placeholder="مثلاً کت مشکی یا دوست عزیز"
              />
            </div>
            <div>
              <FieldLabel>تاریخ شروع/خرید (شمسی)</FieldLabel>
              <InputBox
                value={careDate}
                onChange={(e) => setCareDate(e.target.value)}
                placeholder="1405/09/25"
              />
            </div>
            <div>
              <FieldLabel>نوع محصول</FieldLabel>
              <SelectBox
                value={careProd}
                onChange={(e) =>
                  setCareProd(e.target.value as 'کفش' | 'کیف' | 'کت و پالتو' | 'کمربند و دستکش')
                }
              >
                <option value="کفش">کفش (هر ۲ تا ۳ ماه)</option>
                <option value="کیف">کیف (هر ۴ تا ۶ ماه)</option>
                <option value="کت و پالتو">کت و پالتو (هر ۴ تا ۶ ماه)</option>
                <option value="کمربند و دستکش">کمربند و دستکش (هر ۳ تا ۴ ماه)</option>
              </SelectBox>
            </div>
          </div>

          <OutputBox>
            {!careDueMin || !careDueMax ? (
              <p className="text-[#856E58] dark:text-[#B9A48E] text-xs">
                تاریخ شمسی معتبر (مثلاً ۱۴۰۵/۰۹/۲۵) وارد کنید.
              </p>
            ) : (
              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-baseline">
                  <span className="text-xs text-[#7D6652] dark:text-[#B9A48E]">
                    بازه پیشنهادی واکس/نرم‌کننده:
                  </span>
                  <span className="font-extrabold text-[#5C2D12] dark:text-[#F9D896]">
                    {formatJalaliFa(careDueMin)} تا {formatJalaliFa(careDueMax)}
                  </span>
                </div>
                <p className="text-xs text-[#4A3222] dark:text-[#DFCBB4] bg-[#F5ECDF] dark:bg-[#24160E] border border-[#E2D2BC] dark:border-[#493223] rounded-xl p-3 whitespace-pre-line leading-relaxed">
                  {careCustomerText}
                </p>
              </div>
            )}
          </OutputBox>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <CopyButton text={careCustomerText} label="کپی متن راهنمای مراقبت" fullWidth />
            <button
              type="button"
              onClick={handleSaveCare}
              disabled={!careDueMin}
              className="w-full min-h-[44px] px-3.5 text-xs sm:text-sm font-bold leather-surface text-[#F9D896] rounded-xl inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن به یادداشت زمان مراقبت</span>
            </button>
          </div>

          {settings.careList.length > 0 && (
            <div className="pt-3 border-t border-[#E6D8C5] dark:border-[#3E2A1D] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#5C2D12] dark:text-[#F9D896]">
                <span className="flex items-center gap-1.5">
                  <BellRing className="w-3.5 h-3.5" />
                  <span>
                    یادآورهای زمان نگهداری ({toFaDigits(dueTodayOrOverdue.length)} سررسید /{' '}
                    {toFaDigits(settings.careList.length)} کل)
                  </span>
                </span>
                {!confirmClearCare ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClearCare(true)}
                    className="text-[11px] font-semibold text-red-600 hover:underline"
                  >
                    پاک کردن فهرست
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onUpdate({ careList: [] });
                        setConfirmClearCare(false);
                      }}
                      className="px-2 py-0.5 rounded-lg bg-red-600 text-white text-[11px]"
                    >
                      تأیید حذف همه
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearCare(false)}
                      className="px-2 py-0.5 rounded-lg bg-[#EDE1D0] text-[#5B3A23] text-[11px]"
                    >
                      انصراف
                    </button>
                  </div>
                )}
              </div>
              <div className="space-y-1.5 max-h-56 overflow-y-auto">
                {settings.careList.map((item) => {
                  const due = parseJalali(item.dueDate);
                  const isDue = !item.done && due && compareJalali(due, todayParsed) <= 0;
                  const msg = `سلام ${item.customer} عزیز، وقت مراقبت و واکس ${item.product} چرمی شماست!`;
                  return (
                    <div
                      key={item.id}
                      className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                        item.done
                          ? 'bg-[#F6EFE6] dark:bg-[#140C08] border-[#E1D0BA] dark:border-[#3E2A1D] opacity-60'
                          : isDue
                          ? 'bg-[#FCEAC6] dark:bg-[#2F2010] border-[#E7BC6C]'
                          : 'bg-[#FFFDF9] dark:bg-[#140C08] border-[#E1D0BA] dark:border-[#3E2A1D]'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="font-bold block truncate">
                          {item.customer} — {item.product}
                        </span>
                        <span className="text-[#7D6652] dark:text-[#B9A48E]">
                          سررسید: {toFaDigits(item.dueDate)} {isDue ? '(امروز/گذشته)' : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <CopyButton text={msg} label="کپی" className="!min-h-[34px] !px-2.5 !text-xs" />
                        <button
                          type="button"
                          title="انجام شد"
                          onClick={() =>
                            onUpdate({
                              careList: settings.careList.map((x) =>
                                x.id === item.id ? { ...x, done: !x.done } : x
                              ),
                            })
                          }
                          className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-emerald-100 text-emerald-700 flex items-center justify-center"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          title="حذف"
                          onClick={() =>
                            onUpdate({
                              careList: settings.careList.filter((x) => x.id !== item.id),
                            })
                          }
                          className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-red-100 text-red-600 flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </ToolCard>
      )}

      {visibleIds.has('leathertype') && canSee('leathertype') && (
        <ToolCard
          id="leathertype"
          title="راهنمای نوع چرم"
          icon="🐑"
          skin="cream"
          isFav={isFav('leathertype')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onEditTable={() => onOpenTable('leatherInfo')}
          onClear={() => {}}
        >
          <div className="space-y-2.5 max-h-96 overflow-y-auto pl-1">
            {settings.leatherInfo.map((row) => (
              <div
                key={row.id}
                className="p-3 bg-[#FFFDF9] dark:bg-[#140C08] border border-[#E1D0BA] dark:border-[#493223] rounded-2xl text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-sm text-[#5C2D12] dark:text-[#F9D896]">{row.name}</strong>
                  <CopyButton
                    text={`${row.name}\nنرمی: ${row.softness}\nدوام: ${row.durability}\nباز شدن: ${row.stretch}\nمراقبت: ${row.care}`}
                    label="کپی"
                    className="!min-h-[32px] !px-2.5 !text-[11px]"
                  />
                </div>
                <p>
                  <span className="text-[#7D6652] dark:text-[#B9A48E]">نرمی:</span> {row.softness}
                </p>
                <p>
                  <span className="text-[#7D6652] dark:text-[#B9A48E]">دوام:</span> {row.durability}
                </p>
                <p>
                  <span className="text-[#7D6652] dark:text-[#B9A48E]">جا باز کردن:</span> {row.stretch}
                </p>
                <p>
                  <span className="text-[#7D6652] dark:text-[#B9A48E]">مراقبت:</span> {row.care}
                </p>
              </div>
            ))}
          </div>
        </ToolCard>
      )}

      {visibleIds.has('pdf') && canSee('pdf') && (
        <ToolCard
          id="pdf"
          title="خواندن PDF فارسی و رسید پستی"
          icon="📄"
          skin="cream"
          wide
          isFav={isFav('pdf')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onClear={() => {
            setRcRecName('');
            setRcRecPhone('');
            setRcRecAddr('');
            setRcRecZip('');
            setRcItems('');
            setRcTrack('');
            setRawPasteText('');
            setParseFeedback(null);
            setPdfClearNonce((n) => n + 1);
          }}
        >
          <SegmentedToggle
            value={pdfSubTab}
            onChange={(v) => setPdfSubTab(v as 'reader' | 'receipt')}
            options={[
              { value: 'reader', label: 'خواندن فایل PDF' },
              { value: 'receipt', label: 'رسید پستی و چاپ' },
            ]}
          />

          <div className={pdfSubTab === 'reader' ? 'block' : 'hidden'}>
            <PdfReaderTab
              onSendTextToReceipt={handleSendPdfTextToReceipt}
              clearNonce={pdfClearNonce}
            />
          </div>

          <div className={pdfSubTab === 'receipt' ? 'space-y-3.5' : 'hidden'}>
          {/* Smart Raw Persian Address Extractor */}
          <div className="rounded-2xl border border-[#DFCEB8] dark:border-[#493223] bg-[#F5ECDF] dark:bg-[#170F0A] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setRawPasteOpen((v) => !v)}
                className="text-xs font-bold text-[#5C2D12] dark:text-[#F9D896] inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-4 h-4 text-[#C57D1E]" />
                <span>استخراج خودکار مشخصات از متن پیام آدرس</span>
              </button>
              <button
                type="button"
                onClick={() => setRawPasteOpen((v) => !v)}
                className="text-[11px] font-semibold text-[#8C521B] dark:text-[#E8BC70] underline"
              >
                {rawPasteOpen ? 'بستن' : 'باز کردن'}
              </button>
            </div>
            {rawPasteOpen && (
              <div className="space-y-2">
                <textarea
                  rows={3}
                  value={rawPasteText}
                  onChange={(e) => setRawPasteText(e.target.value)}
                  placeholder={'مثال:\nعلی رضایی\n۰۹۱۲۳۴۵۶۷۸۹\nتهران، خیابان ولیعصر، پلاک ۱۲، واحد ۴\nکد پستی: ۱۴۱۵۵۶۳۱۱۱'}
                  className="w-full px-3 py-2 text-base rounded-xl border border-[#DFCEB8] dark:border-[#493223] bg-[#FFFDF9] dark:bg-[#140C08] focus:outline-none focus:ring-2 focus:ring-[#C5832B]/30"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleExtractAddress}
                    className="min-h-[40px] px-4 rounded-xl gold-cta text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>استخراج خودکار به فرم</span>
                  </button>
                  {parseFeedback && (
                    <span
                      className={`text-xs font-semibold ${
                        parseFeedback.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'
                      }`}
                    >
                      {parseFeedback.msg}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <FieldLabel>فرستنده</FieldLabel>
                  <InputBox value={rcSender} onChange={(e) => setRcSender(e.target.value)} />
                </div>
                <div>
                  <FieldLabel>تلفن فرستنده</FieldLabel>
                  <InputBox
                    value={rcSenderPhone}
                    onChange={(e) => setRcSenderPhone(e.target.value)}
                    placeholder="۰۹۱۲..."
                  />
                </div>
                <div>
                  <FieldLabel>نام گیرنده</FieldLabel>
                  <InputBox
                    value={rcRecName}
                    onChange={(e) => setRcRecName(e.target.value)}
                    placeholder="نام تحویل‌گیرنده"
                  />
                </div>
                <div>
                  <FieldLabel>موبایل گیرنده</FieldLabel>
                  <InputBox
                    value={rcRecPhone}
                    onChange={(e) => setRcRecPhone(e.target.value)}
                    placeholder="۰۹..."
                    error={recPhoneWarn}
                  />
                  {recPhoneWarn && (
                    <span className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5 block">
                      شماره موبایل معتبر معمولاً ۱۱ رقم با شروع ۰۹ است.
                    </span>
                  )}
                </div>
                <div>
                  <FieldLabel>کد پستی</FieldLabel>
                  <InputBox
                    value={rcRecZip}
                    onChange={(e) => setRcRecZip(e.target.value)}
                    placeholder="۱۰ رقمی"
                    error={zipInvalid}
                  />
                  {zipInvalid && (
                    <span className="text-[11px] text-red-600 dark:text-red-400 mt-0.5 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      <span>کد پستی باید دقیقاً ۱۰ رقم باشد.</span>
                    </span>
                  )}
                </div>
                <div>
                  <FieldLabel>کد رهگیری پستی</FieldLabel>
                  <InputBox
                    value={rcTrack}
                    onChange={(e) => setRcTrack(e.target.value)}
                    placeholder="اختیاری یا از بارکدخوان"
                  />
                </div>
              </div>
              <div>
                <FieldLabel>آدرس دقیق گیرنده</FieldLabel>
                <InputBox
                  value={rcRecAddr}
                  onChange={(e) => setRcRecAddr(e.target.value)}
                  placeholder="استان، شهر، خیابان، پلاک، واحد"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <FieldLabel>شرح مرسوله</FieldLabel>
                  <InputBox
                    value={rcItems}
                    onChange={(e) => setRcItems(e.target.value)}
                    placeholder="کت چرم مشکی سایز ۵۰"
                  />
                </div>
                <div>
                  <FieldLabel>وضعیت پرداخت</FieldLabel>
                  <SelectBox value={rcPay} onChange={(e) => setRcPay(e.target.value)}>
                    <option value="پرداخت شده">پرداخت شده</option>
                    <option value="پس‌کرایه ارسال">پس‌کرایه ارسال</option>
                    <option value="پرداخت در محل">پرداخت در محل</option>
                  </SelectBox>
                </div>
              </div>
              <SegmentedToggle
                value={rcPrintMode}
                onChange={(v) => setRcPrintMode(v as 'a4' | '10x15')}
                options={[
                  { value: 'a4', label: 'چاپ A4' },
                  { value: '10x15', label: 'لیبل پستی ۱۰×۱۵' },
                ]}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    document.body.classList.toggle('print-label-10x15', rcPrintMode === '10x15');
                    const cleanup = () => {
                      document.body.classList.remove('print-label-10x15');
                      window.removeEventListener('afterprint', cleanup);
                    };
                    window.addEventListener('afterprint', cleanup);
                    window.print();
                  }}
                  className="w-full min-h-[44px] px-4 text-xs sm:text-sm font-bold leather-surface text-[#F9D896] rounded-xl inline-flex items-center justify-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  <span>چاپ / ذخیره PDF</span>
                </button>
                <CopyButton
                  fullWidth
                  text={`گیرنده: ${rcRecName || '—'}\nتلفن: ${rcRecPhone || '—'}\nآدرس: ${rcRecAddr || '—'}\nکد پستی: ${rcRecZip || '—'}\nکد رهگیری: ${rcTrack || '—'}`}
                  label="کپی رسید متنی"
                />
              </div>
            </div>

            <div
              id="postal-receipt-print"
              className="border-2 border-dashed border-[#D6C1A8] dark:border-[#533927] rounded-2xl p-4 bg-[#FFFDF9] dark:bg-[#140C08] text-xs sm:text-sm space-y-2.5"
            >
              <div className="flex justify-between items-center border-b border-[#E1D0BA] dark:border-[#3E2A1D] pb-2">
                <strong className="text-base text-[#5C2D12] dark:text-[#F9D896]">
                  {rcSender || 'امپراطور چرم'}
                </strong>
                <span className="text-xs text-[#7D6652] dark:text-[#B9A48E] tabular-nums">
                  تاریخ: {toFaDigits(todayJalali())}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-[#7D6652] dark:text-[#B9A48E]">فرستنده: </span>
                  <span>{rcSender}</span>
                </div>
                <div>
                  <span className="text-[#7D6652] dark:text-[#B9A48E]">تلفن: </span>
                  <span className="tabular-nums">{toFaDigits(rcSenderPhone || '—')}</span>
                </div>
              </div>
              <div className="bg-[#FAF4EA] dark:bg-[#1E130D] border border-[#E1D0BA] dark:border-[#3E2A1D] rounded-xl p-3 space-y-1.5">
                <div>
                  <span className="text-[#7D6652] dark:text-[#B9A48E]">گیرنده: </span>
                  <strong>{rcRecName || '—'}</strong>
                </div>
                <div>
                  <span className="text-[#7D6652] dark:text-[#B9A48E]">موبایل: </span>
                  <span className="tabular-nums">{toFaDigits(rcRecPhone || '—')}</span>
                </div>
                <div>
                  <span className="text-[#7D6652] dark:text-[#B9A48E]">آدرس: </span>
                  <span>{rcRecAddr || '—'}</span>
                </div>
                <div className="flex flex-wrap justify-between gap-2 pt-1">
                  <span>
                    <span className="text-[#7D6652] dark:text-[#B9A48E]">کد پستی: </span>
                    <strong className="tabular-nums">{toFaDigits(rcRecZip || '—')}</strong>
                  </span>
                  <span>
                    <span className="text-[#7D6652] dark:text-[#B9A48E]">وضعیت: </span>
                    <strong>{rcPay}</strong>
                  </span>
                </div>
              </div>
              <div className="flex justify-between text-xs pt-1">
                <span>محتوا: {rcItems || 'محصولات چرمی'}</span>
                <span className="tabular-nums">رهگیری: {toFaDigits(rcTrack || '—')}</span>
              </div>
            </div>
          </div>
          </div>
        </ToolCard>
      )}
    </div>
  );
};
