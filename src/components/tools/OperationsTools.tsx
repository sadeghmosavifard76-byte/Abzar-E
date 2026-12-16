import React, { useEffect, useState } from 'react';
import { ArrowLeft, Printer, Plus, CheckCircle2, Trash2, BellRing } from 'lucide-react';
import { SettingsState } from '../../data/defaults';
import {
  addMonthsJalali,
  addWorkDaysJalali,
  compareJalali,
  fmt,
  fmtDecimal,
  formatJalaliEn,
  formatJalaliFa,
  jalaliNice,
  parseJalali,
  parseNum,
  todayJalali,
  toFaDigits,
} from '../../utils/persian';
import { CopyButton, FieldLabel, InputBox, OutputBox, SelectBox, ToolCard } from '../ToolCard';
import { EditableTableKey } from '../EditableTableModal';

interface CommonProps {
  settings: SettingsState;
  onUpdate: (patch: Partial<SettingsState>) => void;
  isFav: (id: string) => boolean;
  onToggleFav: (id: string) => void;
  onOpenTable: (key: EditableTableKey) => void;
  canSee: (id: string) => boolean;
  visibleIds: Set<string>;
  onSendWeightToShip?: (kgStr: string) => void;
  transferShipWeight?: { value: string; nonce: number } | null;
}

export const OperationsTools: React.FC<CommonProps> = ({
  settings,
  onUpdate,
  isFav,
  onToggleFav,
  onOpenTable,
  canSee,
  visibleIds,
  onSendWeightToShip,
  transferShipWeight,
}) => {
  // 1. ship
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

  // 2. weight
  const [qtys, setQtys] = useState<Record<string, number>>({});

  // 3. leather
  const [lProdId, setLProdId] = useState(settings.leatherCons[0]?.id || 'bag');
  const [lQty, setLQty] = useState('1');
  const [lUnit, setLUnit] = useState<'sqft' | 'sqm'>('sqft');
  const [lPrice, setLPrice] = useState('');
  const [lWaste, setLWaste] = useState('20');

  // 4. eta
  const [etaDate, setEtaDate] = useState(todayJalali());
  const [etaPrep, setEtaPrep] = useState('2');
  const [etaSvc, setEtaSvc] = useState<'post' | 'tipax' | 'courier'>('post');
  const [etaCity, setEtaCity] = useState<'tehran' | 'near' | 'far'>('near');

  // 5. care
  const [careName, setCareName] = useState('');
  const [careDate, setCareDate] = useState(todayJalali());
  const [careProd, setCareProd] = useState<'کفش' | 'کیف' | 'کت و پالتو' | 'کمربند و دستکش'>('کفش');

  // 6. pdf postal receipt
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

  // --- Ship computation ---
  const wActual = parseNum(shipWeight);
  const sL = parseNum(shipL);
  const sW = parseNum(shipW);
  const sH = parseNum(shipH);
  const volWeight =
    Number.isFinite(sL) && Number.isFinite(sW) && Number.isFinite(sH) && sL > 0 && sW > 0 && sH > 0
      ? (sL * sW * sH) / 5000
      : 0;
  const effWeight =
    Number.isFinite(wActual) && wActual > 0
      ? Math.max(wActual, volWeight)
      : volWeight > 0
      ? volWeight
      : NaN;

  const tiers = [...(settings.shipTbl[shipSvc] || [])].sort((a, b) => a.maxKg - b.maxKg);
  const matchedTier =
    Number.isFinite(effWeight) && tiers.length > 0
      ? tiers.find((t) => effWeight <= t.maxKg) || tiers[tiers.length - 1]
      : null;

  // --- Weight computation ---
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
  const grandKg = (totalGrams + cartonGrams) / 1000;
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

  // --- Leather computation ---
  const lItem = settings.leatherCons.find((x) => x.id === lProdId) || settings.leatherCons[0];
  const lQ = parseNum(lQty);
  const lP = parseNum(lPrice);
  const lW = parseNum(lWaste);
  const lReady = lItem && Number.isFinite(lQ) && lQ > 0;
  const netArea = lReady ? lItem[lUnit] * lQ : NaN;
  const wasteFactor = Number.isFinite(lW) ? 1 + Math.max(0, lW) / 100 : 1.2;
  const grossArea = lReady ? netArea * wasteFactor : NaN;
  const totalMatCost = lReady && Number.isFinite(lP) && lP > 0 ? grossArea * lP : NaN;

  // --- ETA computation ---
  const etaStart = parseJalali(etaDate);
  const prepDays = parseNum(etaPrep);
  const etaReady = etaStart !== null && Number.isFinite(prepDays) && prepDays >= 0;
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

  // --- Care computation ---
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
      customer: careName.trim() || 'مشتری بدون نام',
      product: careProd,
      buyDate: formatJalaliEn(careStart!),
      dueDate: formatJalaliEn(careDueMin),
      done: false,
    };
    onUpdate({ careList: [nextItem, ...settings.careList] });
  };

  // Show only matching tools cleanly
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {visibleIds.has('ship') && canSee('ship') && (
        <ToolCard
          id="ship"
          title="هزینه‌ی ارسال"
          icon="🚚"
          isFav={isFav('ship')}
          onToggleFav={onToggleFav}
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
              <FieldLabel>وزن بسته (kg)</FieldLabel>
              <InputBox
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
            {tiers.length === 0 ? (
              <div className="space-y-2">
                <p className="text-amber-800 font-medium">
                  تعرفه‌ای برای این سرویس ثبت نشده است. تعرفه را وارد کنید.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenTable('shipTbl')}
                  className="min-h-[38px] px-3 text-xs font-medium bg-[#7C3F1D] text-white rounded-lg"
                >
                  ورود جدول تعرفه ارسال
                </button>
              </div>
            ) : !Number.isFinite(effWeight) ? (
              <p className="text-[#78716C]">وزن یا ابعاد بسته را وارد کنید.</p>
            ) : (
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-xs">
                  <span className="text-[#78716C]">وزن حجمی (طول×عرض×ارتفاع ÷ ۵۰۰۰):</span>
                  <span>{fmtDecimal(volWeight, 2)} kg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#78716C]">وزن مؤثر:</span>
                  <span className="font-semibold">{fmtDecimal(effWeight, 2)} kg</span>
                </div>
                {matchedTier && (
                  <div className="flex justify-between pt-1.5 border-t border-[#E7E2DA]">
                    <span className="font-medium">هزینه ارسال از تعرفه (تا {fmtDecimal(matchedTier.maxKg, 1)} kg):</span>
                    <span className="font-bold text-[#5C2D12]">{fmt(matchedTier.price)} تومان</span>
                  </div>
                )}
              </div>
            )}
          </OutputBox>
          <div>
            <CopyButton
              text={
                matchedTier && Number.isFinite(effWeight)
                  ? `هزینه ارسال (${shipSvc === 'post' ? 'پست پیشتاز' : shipSvc === 'tipax' ? 'تیپاکس' : 'پیک'}): ${fmt(matchedTier.price)} تومان`
                  : ''
              }
            />
          </div>
        </ToolCard>
      )}

      {visibleIds.has('weight') && canSee('weight') && (
        <ToolCard
          id="weight"
          title="وزن و جعبه‌ی مناسب"
          icon="📦"
          isFav={isFav('weight')}
          onToggleFav={onToggleFav}
          onEditTable={() => onOpenTable('weightTbl')}
          onClear={() => setQtys({})}
        >
              <div className="space-y-2">
                {settings.weightTbl.map((item) => {
                  const q = qtys[item.id] || 0;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 py-1.5 border-b border-[#F1EDE6] dark:border-[#2E2925] last:border-0"
                    >
                      <div className="min-w-0">
                        <span className="text-sm font-medium text-[#1C1917] dark:text-[#F5F2EC] block truncate">
                          {item.name}
                        </span>
                        <span className="text-xs text-[#78716C] dark:text-[#A8A29E]">{fmt(item.grams)} گرم</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setQtys({ ...qtys, [item.id]: Math.max(0, q - 1) })}
                          className="w-9 h-9 rounded-lg border border-[#E7E2DA] dark:border-[#3A332E] bg-[#FAF8F5] dark:bg-[#141210] text-base font-bold"
                        >
                          −
                        </button>
                        <span className="w-7 text-center text-sm font-semibold tabular-nums">
                          {toFaDigits(q)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQtys({ ...qtys, [item.id]: q + 1 })}
                          className="w-9 h-9 rounded-lg border border-[#E7E2DA] dark:border-[#3A332E] bg-[#FAF8F5] dark:bg-[#141210] text-base font-bold"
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
                  <p className="text-[#78716C] dark:text-[#A8A29E]">تعداد محصولات سفارش را با + انتخاب کنید.</p>
                ) : (
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[#78716C] dark:text-[#A8A29E]">وزن محصولات ({toFaDigits(totalItemsCount)} قلم):</span>
                      <span>{fmt(totalGrams)} گرم</span>
                    </div>
                    <div className="flex justify-between font-bold text-[#5C2D12] dark:text-[#E59866]">
                      <span>وزن کل با کارتن (~{fmt(cartonGrams)} گرم):</span>
                      <span>{fmtDecimal(grandKg, 2)} کیلوگرم</span>
                    </div>
                    <p className="text-xs text-[#44403C] dark:text-[#C4BDB5] pt-1 border-t border-[#E7E2DA] dark:border-[#2E2925]">
                      جعبه پیشنهادی: <strong>{boxSuggestion}</strong>
                    </p>
                  </div>
                )}
              </OutputBox>
              {totalItemsCount > 0 && onSendWeightToShip && (
                <div>
                  <button
                    type="button"
                    onClick={() => onSendWeightToShip(grandKg.toFixed(2))}
                    className="min-h-[42px] px-3.5 text-xs font-medium bg-[#7C3F1D] text-white rounded-lg hover:bg-[#5C2D12] inline-flex items-center gap-1.5"
                  >
                    <span>انتقال وزن به هزینه‌ی ارسال</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
        </ToolCard>
      )}

      {visibleIds.has('leather') && canSee('leather') && (
        <ToolCard
          id="leather"
          title="مصرف چرم برای سفارش اختصاصی"
          icon="✂️"
          isFav={isFav('leather')}
          onToggleFav={onToggleFav}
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
                    {c.name} — {fmtDecimal(c[lUnit], 2)} {lUnit === 'sqft' ? 'فوت مربع' : 'متر مربع'}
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
              <FieldLabel>قیمت هر {lUnit === 'sqft' ? 'فوت' : 'متر'} چرم (تومان)</FieldLabel>
              <InputBox value={lPrice} onChange={(e) => setLPrice(e.target.value)} placeholder="مثلاً ۱۸۰٬۰۰۰" />
            </div>
            <div>
              <FieldLabel>ضریب پرت برش (٪)</FieldLabel>
              <InputBox value={lWaste} onChange={(e) => setLWaste(e.target.value)} placeholder="۲۰" />
            </div>
          </div>

          <OutputBox>
            {!lReady ? (
              <p className="text-[#78716C]">تعداد و اطلاعات چرم را وارد کنید.</p>
            ) : (
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#78716C]">متراژ خالص الگو:</span>
                  <span>
                    {fmtDecimal(netArea, 2)} {lUnit === 'sqft' ? 'فوت مربع' : 'متر مربع'}
                  </span>
                </div>
                <div className="flex justify-between font-semibold text-[#5C2D12]">
                  <span>متراژ لازم با پرت ({toFaDigits(lW || '20')}٪):</span>
                  <span>
                    {fmtDecimal(grossArea, 2)} {lUnit === 'sqft' ? 'فوت مربع' : 'متر مربع'}
                  </span>
                </div>
                {Number.isFinite(totalMatCost) && (
                  <div className="flex justify-between pt-1.5 border-t border-[#E7E2DA]">
                    <span className="font-medium">هزینه تقریبی مواد چرم:</span>
                    <span className="font-bold text-emerald-800">{fmt(totalMatCost)} تومان</span>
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
          isFav={isFav('eta')}
          onToggleFav={onToggleFav}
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
            {!etaReady ? (
              <p className="text-[#78716C]">تاریخ شمسی معتبر (مثلاً ۱۴۰۵/۰۹/۲۵) و روز آماده‌سازی را وارد کنید.</p>
            ) : (
              <div className="space-y-1.5 text-sm">
                <span className="text-xs text-[#78716C] block">بازه تحویل تقریبی (با کسر جمعه‌ها و تعطیلات رسمی):</span>
                <p className="font-bold text-[#5C2D12]">
                  {etaMinStr === etaMaxStr ? etaMinStr : `از ${etaMinStr} تا ${etaMaxStr}`}
                </p>
              </div>
            )}
          </OutputBox>
          <div>
            <CopyButton
              text={
                etaReady
                  ? `زمان تحویل تقریبی سفارش شما: ${
                      etaMinStr === etaMaxStr ? etaMinStr : `بین ${etaMinStr} تا ${etaMaxStr}`
                    }`
                  : ''
              }
              label="کپی زمان تحویل"
            />
          </div>
        </ToolCard>
      )}

      {visibleIds.has('care') && canSee('care') && (
        <ToolCard
          id="care"
          title="یادآور مراقبت از چرم"
          icon="🧽"
          isFav={isFav('care')}
          onToggleFav={onToggleFav}
          onClear={() => {
            setCareName('');
            setCareDate(todayJalali());
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <FieldLabel>نام مشتری</FieldLabel>
              <InputBox
                value={careName}
                onChange={(e) => setCareName(e.target.value)}
                placeholder="مثلاً آقای کریمی"
              />
            </div>
            <div>
              <FieldLabel>تاریخ خرید (شمسی)</FieldLabel>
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
              <p className="text-[#78716C]">تاریخ خرید شمسی معتبر وارد کنید.</p>
            ) : (
              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-baseline">
                  <span className="text-xs text-[#78716C]">تاریخ پیشنهادی واکس/نرم‌کننده:</span>
                  <span className="font-bold text-[#5C2D12]">
                    {formatJalaliFa(careDueMin)} تا {formatJalaliFa(careDueMax)}
                  </span>
                </div>
                <p className="text-xs text-[#44403C] dark:text-[#C4BDB5] bg-white dark:bg-[#1C1917] border border-[#E7E2DA] dark:border-[#2E2925] rounded-lg p-2.5 whitespace-pre-line leading-relaxed">
                  {careCustomerText}
                </p>
              </div>
            )}
          </OutputBox>

          <div className="flex flex-wrap gap-2">
            <CopyButton text={careCustomerText} label="کپی پیام مراقبت" />
            <button
              type="button"
              onClick={handleSaveCare}
              disabled={!careDueMin}
              className="min-h-[42px] px-3.5 text-xs sm:text-sm font-medium bg-[#7C3F1D] text-white rounded-lg hover:bg-[#5C2D12] inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <Plus className="w-4 h-4" />
              <span>ذخیره در لیست یادآور</span>
            </button>
          </div>

          {settings.careList.length > 0 && (
            <div className="pt-3 border-t border-[#F1EDE6] dark:border-[#2E2925] space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[#5C2D12] dark:text-[#E59866]">
                <span className="flex items-center gap-1.5">
                  <BellRing className="w-3.5 h-3.5" />
                  <span>امروز باید پیام بدی ({toFaDigits(dueTodayOrOverdue.length)} مورد سررسید / {toFaDigits(settings.careList.length)} کل)</span>
                </span>
              </div>
              <div className="space-y-1.5 max-h-52 overflow-y-auto">
                {settings.careList.map((item) => {
                  const due = parseJalali(item.dueDate);
                  const isDue = !item.done && due && compareJalali(due, todayParsed) <= 0;
                  const msg = `سلام ${item.customer} عزیز، وقت مراقبت و واکس ${item.product} چرمی شماست!`;
                  return (
                    <div
                      key={item.id}
                      className={`p-2 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                        item.done
                          ? 'bg-[#FAF8F5] dark:bg-[#141210] border-[#E7E2DA] dark:border-[#2E2925] opacity-60'
                          : isDue
                          ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800'
                          : 'bg-[#FAF8F5] dark:bg-[#141210] border-[#E7E2DA] dark:border-[#2E2925]'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="font-semibold block truncate">
                          {item.customer} — {item.product}
                        </span>
                        <span className="text-[#78716C] dark:text-[#A8A29E]">
                          سررسید: {toFaDigits(item.dueDate)} {isDue ? '(امروز/گذشته)' : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <CopyButton text={msg} label="کپی" className="!min-h-[34px] !px-2 !text-xs" />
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
                          className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center"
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
                          className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-red-100 dark:hover:bg-red-950 text-red-600 dark:text-red-400 flex items-center justify-center"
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
          isFav={isFav('leathertype')}
          onToggleFav={onToggleFav}
          onEditTable={() => onOpenTable('leatherInfo')}
          onClear={() => {}}
        >
          <div className="space-y-2 max-h-80 overflow-y-auto pl-1">
            {settings.leatherInfo.map((row) => (
              <div
                key={row.id}
                className="p-2.5 bg-[#FAF8F5] dark:bg-[#141210] border border-[#E7E2DA] dark:border-[#2E2925] rounded-lg text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-sm text-[#5C2D12] dark:text-[#E59866]">{row.name}</strong>
                  <CopyButton
                    text={`${row.name}\nنرمی: ${row.softness}\nدوام: ${row.durability}\nباز شدن: ${row.stretch}\nمراقبت: ${row.care}`}
                    label="کپی"
                    className="!min-h-[32px] !px-2 !text-[11px]"
                  />
                </div>
                <p><span className="text-[#78716C] dark:text-[#A8A29E]">نرمی:</span> {row.softness}</p>
                <p><span className="text-[#78716C] dark:text-[#A8A29E]">دوام:</span> {row.durability}</p>
                <p><span className="text-[#78716C] dark:text-[#A8A29E]">جا باز کردن:</span> {row.stretch}</p>
                <p><span className="text-[#78716C] dark:text-[#A8A29E]">مراقبت:</span> {row.care}</p>
              </div>
            ))}
          </div>
        </ToolCard>
      )}

      {visibleIds.has('pdf') && canSee('pdf') && (
        <ToolCard
          id="pdf"
          title="ویرایشگر PDF فارسی و رسید پستی"
          icon="📄"
          wide
          isFav={isFav('pdf')}
          onToggleFav={onToggleFav}
          onClear={() => {
            setRcRecName('');
            setRcRecPhone('');
            setRcRecAddr('');
            setRcRecZip('');
            setRcItems('');
            setRcTrack('');
          }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <FieldLabel>فرستنده</FieldLabel>
                  <InputBox value={rcSender} onChange={(e) => setRcSender(e.target.value)} />
                </div>
                <div>
                  <FieldLabel>تلفن فرستنده</FieldLabel>
                  <InputBox value={rcSenderPhone} onChange={(e) => setRcSenderPhone(e.target.value)} placeholder="۰۹۱۲..." />
                </div>
                <div>
                  <FieldLabel>نام گیرنده</FieldLabel>
                  <InputBox value={rcRecName} onChange={(e) => setRcRecName(e.target.value)} placeholder="نام مشتری" />
                </div>
                <div>
                  <FieldLabel>موبایل گیرنده</FieldLabel>
                  <InputBox value={rcRecPhone} onChange={(e) => setRcRecPhone(e.target.value)} placeholder="۰۹..." />
                </div>
                <div>
                  <FieldLabel>کد پستی</FieldLabel>
                  <InputBox value={rcRecZip} onChange={(e) => setRcRecZip(e.target.value)} placeholder="۱۰ رقمی" />
                </div>
                <div>
                  <FieldLabel>کد رهگیری پستی / تیپاکس</FieldLabel>
                  <InputBox value={rcTrack} onChange={(e) => setRcTrack(e.target.value)} placeholder="اختیاری" />
                </div>
              </div>
              <div>
                <FieldLabel>آدرس دقیق گیرنده</FieldLabel>
                <InputBox value={rcRecAddr} onChange={(e) => setRcRecAddr(e.target.value)} placeholder="استان، شهر، خیابان، پلاک، واحد" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <FieldLabel>شرح مرسوله</FieldLabel>
                  <InputBox value={rcItems} onChange={(e) => setRcItems(e.target.value)} placeholder="کت چرم مشکی سایز ۵۰" />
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
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <div className="flex gap-1 bg-[#FAF8F5] dark:bg-[#141210] p-1 rounded-lg border border-[#E7E2DA] dark:border-[#2E2925]">
                  <button
                    type="button"
                    onClick={() => setRcPrintMode('a4')}
                    className={`min-h-[36px] px-2.5 text-xs font-medium rounded-md ${
                      rcPrintMode === 'a4'
                        ? 'bg-white dark:bg-[#26221F] text-[#1C1917] dark:text-[#F5F2EC] shadow-xs'
                        : 'text-[#78716C] dark:text-[#A8A29E]'
                    }`}
                  >
                    چاپ A4
                  </button>
                  <button
                    type="button"
                    onClick={() => setRcPrintMode('10x15')}
                    className={`min-h-[36px] px-2.5 text-xs font-medium rounded-md ${
                      rcPrintMode === '10x15'
                        ? 'bg-white dark:bg-[#26221F] text-[#1C1917] dark:text-[#F5F2EC] shadow-xs'
                        : 'text-[#78716C] dark:text-[#A8A29E]'
                    }`}
                  >
                    لیبل پستی ۱۰×۱۵
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    document.body.classList.toggle('print-label-10x15', rcPrintMode === '10x15');
                    window.print();
                  }}
                  className="min-h-[42px] px-4 text-sm font-medium bg-[#7C3F1D] text-white rounded-lg hover:bg-[#5C2D12] inline-flex items-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  <span>چاپ / ذخیره PDF</span>
                </button>
                <CopyButton
                  text={`گیرنده: ${rcRecName || '—'}\nتلفن: ${rcRecPhone || '—'}\nآدرس: ${rcRecAddr || '—'}\nکد پستی: ${rcRecZip || '—'}\nکد رهگیری: ${rcTrack || '—'}`}
                  label="کپی رسید متنی"
                />
              </div>
            </div>

            <div
              id="postal-receipt-print"
              className="border-2 border-dashed border-[#D6CFC4] dark:border-[#3A332E] rounded-xl p-4 bg-[#FAF8F5] dark:bg-[#141210] text-xs sm:text-sm space-y-2.5"
            >
              <div className="flex justify-between items-center border-b border-[#D6CFC4] dark:border-[#3A332E] pb-2">
                <strong className="text-base text-[#5C2D12] dark:text-[#E59866]">{rcSender || 'امپراطور چرم'}</strong>
                <span className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
                  تاریخ: {toFaDigits(todayJalali())}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-[#78716C] dark:text-[#A8A29E]">فرستنده: </span>
                  <span>{rcSender}</span>
                </div>
                <div>
                  <span className="text-[#78716C] dark:text-[#A8A29E]">تلفن: </span>
                  <span className="tabular-nums">{toFaDigits(rcSenderPhone || '—')}</span>
                </div>
              </div>
              <div className="bg-white dark:bg-[#1C1917] border border-[#E7E2DA] dark:border-[#2E2925] rounded-lg p-3 space-y-1.5">
                <div>
                  <span className="text-[#78716C] dark:text-[#A8A29E]">گیرنده: </span>
                  <strong className="text-[#1C1917] dark:text-[#F5F2EC]">{rcRecName || '—'}</strong>
                </div>
                <div>
                  <span className="text-[#78716C] dark:text-[#A8A29E]">موبایل: </span>
                  <span className="tabular-nums">{toFaDigits(rcRecPhone || '—')}</span>
                </div>
                <div>
                  <span className="text-[#78716C] dark:text-[#A8A29E]">آدرس: </span>
                  <span>{rcRecAddr || '—'}</span>
                </div>
                <div className="flex flex-wrap justify-between gap-2 pt-1">
                  <span>
                    <span className="text-[#78716C] dark:text-[#A8A29E]">کد پستی: </span>
                    <strong className="tabular-nums">{toFaDigits(rcRecZip || '—')}</strong>
                  </span>
                  <span>
                    <span className="text-[#78716C] dark:text-[#A8A29E]">وضعیت: </span>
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
        </ToolCard>
      )}
    </div>
  );
};
