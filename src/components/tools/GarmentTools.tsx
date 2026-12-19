import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { JacketRow, PantsRow, SettingsState } from '../../data/defaults';
import { fmtDecimal, parseNum, toFaDigits, validateNumInput } from '../../utils/persian';
import {
  CopyButton,
  FieldLabel,
  InputBox,
  OutputBox,
  SegmentedToggle,
  SelectBox,
  SizeWarning,
  ToolCard,
} from '../ToolCard';
import { EditableTableKey } from '../EditableTableModal';

interface CommonProps {
  settings: SettingsState;
  isFav: (id: string) => boolean;
  onToggleFav: (id: string) => void;
  onOpenTable: (key: EditableTableKey) => void;
  canSee: (id: string) => boolean;
  visibleIds: Set<string>;
  onBack?: () => void;
}

export const GarmentTools: React.FC<CommonProps> = ({
  settings,
  isFav,
  onToggleFav,
  onOpenTable,
  canSee,
  visibleIds,
  onBack,
}) => {
  const [jGender, setJGender] = useState<'men' | 'women'>('men');
  const [jChest, setJChest] = useState('');
  const [jWaist, setJWaist] = useState('');
  const [jHeight, setJHeight] = useState('');
  const [jLayer, setJLayer] = useState<'tshirt' | 'shirt' | 'sweater'>('tshirt');
  const [jLining, setJLining] = useState(false);
  const [jLeather, setJLeather] = useState<'soft' | 'thick'>('soft');

  const [cChest, setCChest] = useState('');
  const [cLen, setCLen] = useState('');
  const [cSleeve, setCSleeve] = useState('');
  const [cShoulder, setCShoulder] = useState('');
  const [sChest, setSChest] = useState('');
  const [sLen, setSLen] = useState('');
  const [sSleeve, setSSleeve] = useState('');
  const [sShoulder, setSShoulder] = useState('');

  const [pType, setPType] = useState<'pants' | 'skirt'>('pants');
  const [pGender, setPGender] = useState<'men' | 'women'>('men');
  const [pWaist, setPWaist] = useState('');
  const [pHip, setPHip] = useState('');
  const [pInseam, setPInseam] = useState('');
  const [skirtLen, setSkirtLen] = useState<'above' | 'below' | 'long'>('below');

  const [fcName, setFcName] = useState('');

  // Jacket logic
  const chestCheck = validateNumInput(jChest, { label: 'دور سینه', allowEmpty: true, min: 55, max: 170 });
  const waistCheck = validateNumInput(jWaist, { label: 'دور کمر', allowEmpty: true, min: 45, max: 165 });
  const heightCheck = validateNumInput(jHeight, { label: 'قد', allowEmpty: true, min: 100, max: 230 });
  const jErr =
    (jChest.trim() !== '' && !chestCheck.ok && chestCheck.message) ||
    (jWaist.trim() !== '' && !waistCheck.ok && waistCheck.message) ||
    (jHeight.trim() !== '' && !heightCheck.ok && heightCheck.message) ||
    '';

  const chestN = parseNum(jChest);
  const waistN = parseNum(jWaist);
  const heightN = parseNum(jHeight);
  const jRows: JacketRow[] = settings.jacketTbl[jGender] || [];

  let jResult: {
    row: JacketRow;
    reasons: string[];
  } | null = null;

  if (!jErr && Number.isFinite(chestN) && chestN > 0 && jRows.length > 0) {
    const reasons: string[] = [];
    let idx = jRows.findIndex((r) => chestN >= r.chestMin && chestN <= r.chestMax);
    let onGapBoundary = false;

    if (idx === -1) {
      const nextBiggerIdx = jRows.findIndex((r) => chestN < r.chestMin);
      if (nextBiggerIdx === 0) {
        idx = 0;
      } else if (nextBiggerIdx > 0) {
        idx = nextBiggerIdx;
        onGapBoundary = true;
      } else {
        idx = jRows.length - 1;
      }
    }

    if (Number.isFinite(waistN) && waistN > 0 && jGender === 'women') {
      const waistIdx = jRows.findIndex(
        (r) => r.waistMax !== undefined && waistN <= r.waistMax
      );
      const effectiveWaistIdx = waistIdx === -1 ? jRows.length - 1 : waistIdx;
      if (effectiveWaistIdx > idx) {
        idx = effectiveWaistIdx;
        reasons.push('به‌دلیل دور کمر بزرگ‌تر نسبت به سینه، سایز بر اساس دور کمر انتخاب شد.');
      }
    }

    if (onGapBoundary) {
      reasons.push('دور سینه روی مرز بین دو سایز قرار دارد؛ سایز بزرگ‌تر پیشنهاد شد.');
    }

    if (jLayer === 'sweater') {
      if (idx < jRows.length - 1) idx += 1;
      reasons.push('به‌دلیل پوشیدن سویشرت یا ژاکت ضخیم زیر کت، یک سایز بزرگ‌تر در نظر گرفته شد.');
    } else if (jLayer === 'shirt') {
      reasons.push('مناسب برای پوشیدن روی پیراهن یا بافت نازک.');
    }

    if (jLining) {
      if (idx < jRows.length - 1) idx += 1;
      reasons.push('به‌دلیل داشتن آستر ضخیم/پشمی، یک سایز اضافه شد.');
    }

    if (Number.isFinite(heightN) && heightN >= 184) {
      reasons.push('قد بلند است؛ حتماً قد آستین و قد تنه را با جدول محصول چک کنید.');
    }

    jResult = {
      row: jRows[idx],
      reasons,
    };
  }

  // Garment comparison
  const compParts = [
    { label: 'پهنای سینه (تخت زیر بغل)', c: parseNum(cChest), s: parseNum(sChest), cRaw: cChest, sRaw: sChest, tol: 1.5 },
    { label: 'قد کت (از سرشانه)', c: parseNum(cLen), s: parseNum(sLen), cRaw: cLen, sRaw: sLen, tol: 2 },
    { label: 'قد آستین', c: parseNum(cSleeve), s: parseNum(sSleeve), cRaw: cSleeve, sRaw: sSleeve, tol: 1.5 },
    { label: 'پهنای شانه', c: parseNum(cShoulder), s: parseNum(sShoulder), cRaw: cShoulder, sRaw: sShoulder, tol: 1 },
  ];
  const compInvalid = compParts.some(
    (p) =>
      (p.cRaw.trim() !== '' && (!Number.isFinite(p.c) || p.c <= 0)) ||
      (p.sRaw.trim() !== '' && (!Number.isFinite(p.s) || p.s <= 0))
  );
  const hasAnyComp =
    !compInvalid &&
    compParts.some((p) => Number.isFinite(p.c) && p.c > 0 && Number.isFinite(p.s) && p.s > 0);

  // Pants
  const pwCheck = validateNumInput(pWaist, { label: 'دور کمر', allowEmpty: true, min: 45, max: 165 });
  const phCheck = validateNumInput(pHip, { label: 'دور باسن', allowEmpty: true, min: 60, max: 185 });
  const piCheck = validateNumInput(pInseam, { label: 'قد داخل پا', allowEmpty: true, min: 40, max: 120 });
  const pErr =
    (pWaist.trim() !== '' && !pwCheck.ok && pwCheck.message) ||
    (pHip.trim() !== '' && !phCheck.ok && phCheck.message) ||
    (pInseam.trim() !== '' && !piCheck.ok && piCheck.message) ||
    '';

  const pwN = parseNum(pWaist);
  const phN = parseNum(pHip);
  const piN = parseNum(pInseam);
  const pRows: PantsRow[] = settings.pantsTbl[pGender] || [];
  let pResult: { row: PantsRow; byHip: boolean; note: string } | null = null;

  if (!pErr && Number.isFinite(pwN) && pwN > 0 && pRows.length > 0) {
    let wIdx = pRows.findIndex((r) => pwN <= r.waistMax);
    if (wIdx === -1) wIdx = pRows.length - 1;
    let hIdx = wIdx;
    let byHip = false;
    let note = '';

    if (Number.isFinite(phN) && phN > 0) {
      hIdx = pRows.findIndex((r) => phN <= r.hipMax);
      if (hIdx === -1) hIdx = pRows.length - 1;
      if (hIdx > wIdx || phN - pRows[wIdx].hipMax > 10) {
        byHip = true;
        note = 'دور باسن نسبت به ردیف دور کمر بزرگ‌تر است؛ چون چرم کش نمی‌آید، سایز بر اساس دور باسن انتخاب شد.';
      }
    }
    pResult = { row: pRows[Math.max(wIdx, hIdx)], byHip, note };
  }

  const cleanName = fcName.trim();
  const fcMsg = `${cleanName ? `سلام ${cleanName} عزیز،\n` : 'سلام وقت‌بخیر،\n'}برای انتخاب دقیق سایز، لطفاً این ۴ اندازه را بفرستید:\n۱) دور سینه (cm)\n۲) دور کمر (cm)\n۳) قد لباس (cm)\n۴) قد آستین (cm)\n\nلطفاً اندازه را روی لباس زیر/نازک بگیرید، نه روی لباس ضخیم.`;

  return (
    <div className="grid grid-cols-1 gap-4">
      {visibleIds.has('jacket') && canSee('jacket') && (
        <ToolCard
          id="jacket"
          title="سایز کت چرم"
          icon="🧥"
          skin="cream"
          isFav={isFav('jacket')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onEditTable={() => onOpenTable('jacketTbl')}
          onClear={() => {
            setJChest('');
            setJWaist('');
            setJHeight('');
            setJLayer('tshirt');
            setJLining(false);
          }}
        >
          <div>
            <FieldLabel>جنسیت</FieldLabel>
            <SegmentedToggle
              value={jGender}
              onChange={(v) => setJGender(v as 'men' | 'women')}
              options={[
                { value: 'men', label: 'مردانه' },
                { value: 'women', label: 'زنانه' },
              ]}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <FieldLabel>دور سینه (سانتی‌متر)</FieldLabel>
              <InputBox
                data-k="chest"
                unit="cm"
                value={jChest}
                onChange={(e) => setJChest(e.target.value)}
                placeholder="مثلاً ۱۰۲"
              />
            </div>
            <div>
              <FieldLabel>دور کمر (اختیاری)</FieldLabel>
              <InputBox
                data-k="waist"
                unit="cm"
                value={jWaist}
                onChange={(e) => setJWaist(e.target.value)}
                placeholder="مثلاً ۹۰"
              />
            </div>
            <div>
              <FieldLabel>قد (اختیاری)</FieldLabel>
              <InputBox
                data-k="height"
                unit="cm"
                value={jHeight}
                onChange={(e) => setJHeight(e.target.value)}
                placeholder="مثلاً ۱۷۸"
              />
            </div>
            <div>
              <FieldLabel>نوع چرم</FieldLabel>
              <SelectBox
                value={jLeather}
                onChange={(e) => setJLeather(e.target.value as 'soft' | 'thick')}
              >
                <option value="soft">گوسفندی / بزی (نرم)</option>
                <option value="thick">گاوی / ضخیم</option>
              </SelectBox>
            </div>
          </div>

          <div>
            <FieldLabel>چه چیزی زیرش می‌پوشید؟</FieldLabel>
            <SelectBox
              value={jLayer}
              onChange={(e) => setJLayer(e.target.value as 'tshirt' | 'shirt' | 'sweater')}
            >
              <option value="tshirt">فقط تی‌شرت</option>
              <option value="shirt">پیراهن نازک</option>
              <option value="sweater">سویشرت یا ژاکت ضخیم</option>
            </SelectBox>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-[#4A3222] dark:text-[#DFCBB4] cursor-pointer min-h-[38px]">
            <input
              type="checkbox"
              checked={jLining}
              onChange={(e) => setJLining(e.target.checked)}
              className="w-5 h-5 accent-[#B67322] rounded"
            />
            <span>آستر ضخیم / پشمی دارد (یک سایز بزرگ‌تر)</span>
          </label>

          <OutputBox>
            {jErr ? (
              <p className="text-red-600 dark:text-red-400 text-xs font-semibold text-center">{jErr}</p>
            ) : !jResult ? (
              <p className="text-center text-xs sm:text-sm text-[#856E58] dark:text-[#B9A48E] py-1">
                دور سینه را به سانتی‌متر وارد کنید.
              </p>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-xs text-[#7D6652] dark:text-[#B9A48E] block">
                        سایز پیشنهادی:
                      </span>
                      <span className="text-xl font-extrabold text-[#24150D] dark:text-[#F9D896]">
                        {toFaDigits(jResult.row.eu)} ({jResult.row.letter})
                      </span>
                    </div>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-lg bg-[#F2E6D5] dark:bg-[#2B1C13] text-[#5C3618] dark:text-[#E8BC70] font-medium">
                    سینه {toFaDigits(jResult.row.chestMin)}–{toFaDigits(jResult.row.chestMax)} cm
                  </span>
                </div>
                {jResult.reasons.length > 0 && (
                  <ul className="text-xs text-[#5B3510] dark:text-[#E8BC70] bg-[#F5EBDC] dark:bg-[#2B1C13] rounded-xl p-2.5 space-y-1 list-disc list-inside">
                    {jResult.reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </OutputBox>

          <SizeWarning
            customText={
              jLeather === 'soft'
                ? 'چرم کش نمی‌آید (فقط ۱ تا ۲ سانتی‌متر جا باز می‌کند): اگر زیرپوش ضخیم دارید یک سایز بزرگ‌تر.'
                : 'چرم گاوی ضخیم باز نمی‌شود: حتماً با لباس زیر تست‌شده مقایسه کنید.'
            }
          />

          <CopyButton
            fullWidth
            label="کپی پیام برای مشتری"
            text={
              jResult
                ? `سایز پیشنهادی کت چرم: EU ${toFaDigits(jResult.row.eu)} (${jResult.row.letter})`
                : ''
            }
          />
        </ToolCard>
      )}

      {visibleIds.has('garment') && canSee('garment') && (
        <ToolCard
          id="garment"
          title="چک‌کردن اندازه‌ی لباس با اندازه‌ی همین لباس"
          icon="📐"
          skin="cream"
          isFav={isFav('garment')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onClear={() => {
            setCChest('');
            setCLen('');
            setCSleeve('');
            setCShoulder('');
            setSChest('');
            setSLen('');
            setSSleeve('');
            setSShoulder('');
          }}
        >
          <p className="text-xs text-[#7D6652] dark:text-[#C7B095]">
            دقیق‌ترین روش کاهش مرجوعی: اندازه‌ی کتِ خوش‌تنِ مشتری را روی زمین پهن کنید و با مدل فروشگاه مقایسه کنید.
          </p>
          <div className="grid grid-cols-12 gap-2 text-xs font-semibold text-[#6E553E] dark:text-[#D5C0A7] pt-1">
            <span className="col-span-4">بخش (cm)</span>
            <span className="col-span-4">کت مشتری</span>
            <span className="col-span-4">مدل فروشگاه</span>
          </div>
          {[
            { label: 'پهنای سینه (تخت)', cv: cChest, sc: setCChest, sv: sChest, ss: setSChest, ph: '۵۴' },
            { label: 'طول کت', cv: cLen, sc: setCLen, sv: sLen, ss: setSLen, ph: '۶۸' },
            { label: 'قد آستین', cv: cSleeve, sc: setCSleeve, sv: sSleeve, ss: setSSleeve, ph: '۶۴' },
            { label: 'پهنای شانه', cv: cShoulder, sc: setCShoulder, sv: sShoulder, ss: setSShoulder, ph: '۴۶' },
          ].map((row) => (
            <div key={row.label} className="grid grid-cols-12 gap-2 items-center">
              <span className="col-span-4 text-xs font-medium text-[#24150D] dark:text-[#FAF2E6]">
                {row.label}
              </span>
              <div className="col-span-4">
                <InputBox
                  value={row.cv}
                  onChange={(e) => row.sc(e.target.value)}
                  placeholder={row.ph}
                />
              </div>
              <div className="col-span-4">
                <InputBox
                  value={row.sv}
                  onChange={(e) => row.ss(e.target.value)}
                  placeholder={row.ph}
                />
              </div>
            </div>
          ))}

          <OutputBox>
            {compInvalid ? (
              <p className="text-red-600 dark:text-red-400 text-xs font-semibold">
                اندازه‌های واردشده باید عدد بزرگ‌تر از صفر باشند.
              </p>
            ) : !hasAnyComp ? (
              <p className="text-[#856E58] dark:text-[#B9A48E] text-xs">
                حداقل یک اندازه را در هر دو ستون وارد کنید.
              </p>
            ) : (
              <div className="space-y-2 text-xs sm:text-sm">
                {compParts.map((p) => {
                  if (!Number.isFinite(p.c) || !Number.isFinite(p.s)) return null;
                  const diff = p.s - p.c;
                  const status =
                    Math.abs(diff) <= p.tol
                      ? { txt: 'مناسب', cls: 'text-emerald-700 dark:text-emerald-400' }
                      : diff < 0
                      ? { txt: 'تنگ / کوتاه‌تر', cls: 'text-red-700 dark:text-red-400' }
                      : { txt: 'گشاد / بلندتر', cls: 'text-amber-700 dark:text-amber-300' };
                  return (
                    <div
                      key={p.label}
                      className="flex justify-between items-center border-b border-[#E6D8C5] dark:border-[#3E2A1D] last:border-0 pb-1.5"
                    >
                      <span>{p.label}:</span>
                      <span className={`font-bold ${status.cls}`}>
                        {diff > 0 ? `+${fmtDecimal(diff, 1)}` : fmtDecimal(diff, 1)} cm ({status.txt})
                      </span>
                    </div>
                  );
                })}
                {(Number.isFinite(parseNum(cChest)) || Number.isFinite(parseNum(sChest))) && (
                  <p className="text-xs text-[#6B3F1A] dark:text-[#E8BC70] pt-1">
                    نکته: سینه‌ی تخت را در ۲ ضرب کن تا دور سینه به دست بیاید
                    {Number.isFinite(parseNum(sChest))
                      ? ` (دور سینه مدل فروشگاه: ${fmtDecimal(parseNum(sChest) * 2, 1)} سانتی‌متر)`
                      : ''}.
                  </p>
                )}
              </div>
            )}
          </OutputBox>
          <SizeWarning />
        </ToolCard>
      )}

      {visibleIds.has('pants') && canSee('pants') && (
        <ToolCard
          id="pants"
          title="شلوار و دامن چرم"
          icon="👖"
          skin="cream"
          isFav={isFav('pants')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onEditTable={() => onOpenTable('pantsTbl')}
          onClear={() => {
            setPWaist('');
            setPHip('');
            setPInseam('');
          }}
        >
          <SegmentedToggle
            value={pType}
            onChange={(v) => setPType(v as 'pants' | 'skirt')}
            options={[
              { value: 'pants', label: 'شلوار چرم' },
              { value: 'skirt', label: 'دامن چرم (زنانه)' },
            ]}
          />

          <div className="grid grid-cols-2 gap-2.5">
            {pType === 'pants' && (
              <div>
                <FieldLabel>جنسیت</FieldLabel>
                <SelectBox
                  value={pGender}
                  onChange={(e) => setPGender(e.target.value as 'men' | 'women')}
                >
                  <option value="men">مردانه</option>
                  <option value="women">زنانه</option>
                </SelectBox>
              </div>
            )}
            <div>
              <FieldLabel>دور کمر (cm)</FieldLabel>
              <InputBox
                unit="cm"
                value={pWaist}
                onChange={(e) => setPWaist(e.target.value)}
                placeholder="مثلاً ۸۲"
              />
            </div>
            <div>
              <FieldLabel>دور باسن (cm)</FieldLabel>
              <InputBox
                unit="cm"
                value={pHip}
                onChange={(e) => setPHip(e.target.value)}
                placeholder="مثلاً ۱۰۲"
              />
            </div>
            {pType === 'pants' ? (
              <div>
                <FieldLabel>قد داخل پا - Inseam</FieldLabel>
                <InputBox
                  unit="cm"
                  value={pInseam}
                  onChange={(e) => setPInseam(e.target.value)}
                  placeholder="مثلاً ۸۰"
                />
              </div>
            ) : (
              <div>
                <FieldLabel>مدل قد دامن</FieldLabel>
                <SelectBox
                  value={skirtLen}
                  onChange={(e) => setSkirtLen(e.target.value as 'above' | 'below' | 'long')}
                >
                  <option value="above">بالای زانو (حدود ۴۵–۵۲ cm)</option>
                  <option value="below">زیر زانو / میدی (حدود ۶۵–۷۵ cm)</option>
                  <option value="long">بلند / ماکسی (حدود ۹۰–۱۰۰ cm)</option>
                </SelectBox>
              </div>
            )}
          </div>

          <OutputBox>
            {pErr ? (
              <p className="text-red-600 dark:text-red-400 text-xs font-semibold">{pErr}</p>
            ) : !pResult ? (
              <p className="text-[#856E58] dark:text-[#B9A48E] text-xs">
                دور کمر و دور باسن را وارد کنید.
              </p>
            ) : (
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between items-baseline">
                  <span className="text-[#7D6652] dark:text-[#B9A48E]">سایز پیشنهادی:</span>
                  <span className="font-extrabold text-lg text-[#5C2D12] dark:text-[#F9D896]">
                    EU {toFaDigits(pResult.row.eu)} (اینچ {toFaDigits(pResult.row.inchSize)})
                  </span>
                </div>
                {pType === 'pants' && Number.isFinite(piN) && piN > 0 && (
                  <div className="text-xs text-[#6E553E] dark:text-[#C7B095]">
                    قد داخل پای استاندارد این سایز: {toFaDigits(pResult.row.inseam)} cm (تفاوت شما:{' '}
                    {fmtDecimal(piN - pResult.row.inseam, 1)} cm)
                  </div>
                )}
                {pType === 'skirt' && (
                  <p className="text-xs text-[#6E553E] dark:text-[#C7B095]">
                    طول انتخابی دامن:{' '}
                    {skirtLen === 'above'
                      ? 'بالای زانو (مناسب استایل روزمره و اسپرت)'
                      : skirtLen === 'below'
                      ? 'زیر زانو / میدی (رسمی و کلاسیک)'
                      : 'بلند / ماکسی (پاییزه و مجلسی)'}
                  </p>
                )}
                {pResult.byHip && (
                  <p className="text-xs text-[#5B3510] dark:text-[#F0C87D] bg-[#FCEAC6] dark:bg-[#2F2010] border border-[#E7BC6C] rounded-xl p-2.5">
                    {pResult.note}
                  </p>
                )}
              </div>
            )}
          </OutputBox>
          <SizeWarning />
        </ToolCard>
      )}

      {visibleIds.has('fitchat') && canSee('fitchat') && (
        <ToolCard
          id="fitchat"
          title="پیام آماده‌ی راهنمای سایز لباس"
          icon="💬"
          skin="cream"
          isFav={isFav('fitchat')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onClear={() => setFcName('')}
        >
          <div>
            <FieldLabel>نام مشتری (اختیاری)</FieldLabel>
            <InputBox
              value={fcName}
              onChange={(e) => setFcName(e.target.value)}
              placeholder="مثلاً خانم محمدی"
            />
          </div>
          <OutputBox>
            <p className="text-sm whitespace-pre-line leading-relaxed">{fcMsg}</p>
          </OutputBox>
          <CopyButton text={fcMsg} label="کپی متن پیام" fullWidth />
        </ToolCard>
      )}
    </div>
  );
};
