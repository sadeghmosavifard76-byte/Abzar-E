import React, { useState } from 'react';
import { JacketRow, PantsRow, SettingsState } from '../../data/defaults';
import { fmtDecimal, parseNum, toFaDigits } from '../../utils/persian';
import {
  CopyButton,
  FieldLabel,
  InputBox,
  OutputBox,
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
}

export const GarmentTools: React.FC<CommonProps> = ({
  settings,
  isFav,
  onToggleFav,
  onOpenTable,
  canSee,
  visibleIds,
}) => {
  // 1. jacket
  const [jGender, setJGender] = useState<'men' | 'women'>('men');
  const [jChest, setJChest] = useState('');
  const [jWaist, setJWaist] = useState('');
  const [jHeight, setJHeight] = useState('');
  const [jLayer, setJLayer] = useState<'tshirt' | 'shirt' | 'sweater'>('tshirt');
  const [jLining, setJLining] = useState(false);
  const [jLeather, setJLeather] = useState<'soft' | 'thick'>('soft');

  // 2. garment compare
  const [cChest, setCChest] = useState('');
  const [cLen, setCLen] = useState('');
  const [cSleeve, setCSleeve] = useState('');
  const [cShoulder, setCShoulder] = useState('');
  const [sChest, setSChest] = useState('');
  const [sLen, setSLen] = useState('');
  const [sSleeve, setSSleeve] = useState('');
  const [sShoulder, setSShoulder] = useState('');

  // 3. pants & skirt
  const [pType, setPType] = useState<'pants' | 'skirt'>('pants');
  const [pGender, setPGender] = useState<'men' | 'women'>('men');
  const [pWaist, setPWaist] = useState('');
  const [pHip, setPHip] = useState('');
  const [pInseam, setPInseam] = useState('');
  const [skirtLen, setSkirtLen] = useState<'above' | 'below' | 'long'>('below');

  // 4. fitchat
  const [fcName, setFcName] = useState('');

  // --- Jacket logic ---
  const chestN = parseNum(jChest);
  const waistN = parseNum(jWaist);
  const heightN = parseNum(jHeight);
  const jRows: JacketRow[] = settings.jacketTbl[jGender] || [];

  let jResult: {
    row: JacketRow;
    reasons: string[];
  } | null = null;

  if (Number.isFinite(chestN) && chestN > 0 && jRows.length > 0) {
    const reasons: string[] = [];
    // Find row index by chest
    let idx = jRows.findIndex((r) => chestN >= r.chestMin && chestN <= r.chestMax);
    let onGapBoundary = false;

    if (idx === -1) {
      // Check if between two rows (e.g. women 82..84 -> pick larger row!)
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

    // Check women's waist if provided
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

    // Check thick underlayer or thick lining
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

  // --- Garment comparison logic ---
  const compParts = [
    { label: 'پهنای سینه (تخت زیر بغل تا زیر بغل)', c: parseNum(cChest), s: parseNum(sChest), tol: 1.5 },
    { label: 'قد کت (از سرشانه)', c: parseNum(cLen), s: parseNum(sLen), tol: 2 },
    { label: 'قد آستین', c: parseNum(cSleeve), s: parseNum(sSleeve), tol: 1.5 },
    { label: 'پهنای شانه', c: parseNum(cShoulder), s: parseNum(sShoulder), tol: 1 },
  ];
  const hasAnyComp = compParts.some((p) => Number.isFinite(p.c) && Number.isFinite(p.s));

  // --- Pants logic ---
  const pwN = parseNum(pWaist);
  const phN = parseNum(pHip);
  const piN = parseNum(pInseam);
  const pRows: PantsRow[] = settings.pantsTbl[pGender] || [];
  let pResult: { row: PantsRow; byHip: boolean; note: string } | null = null;

  if (Number.isFinite(pwN) && pwN > 0 && pRows.length > 0) {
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

  // --- fitchat ---
  const cleanName = fcName.trim();
  const fcMsg = `${cleanName ? `سلام ${cleanName} عزیز،\n` : 'سلام وقت‌بخیر،\n'}برای انتخاب دقیق سایز، لطفاً این ۴ اندازه را بفرستید:\n۱) دور سینه (cm)\n۲) دور کمر (cm)\n۳) قد لباس (cm)\n۴) قد آستین (cm)\n\nلطفاً اندازه را روی لباس زیر/نازک بگیرید، نه روی لباس ضخیم.`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {visibleIds.has('jacket') && canSee('jacket') && (
        <ToolCard
          id="jacket"
          title="سایز کت، ژاکت و پالتوی چرم"
          icon="🧥"
          isFav={isFav('jacket')}
          onToggleFav={onToggleFav}
          onEditTable={() => onOpenTable('jacketTbl')}
          onClear={() => {
            setJChest('');
            setJWaist('');
            setJHeight('');
            setJLayer('tshirt');
            setJLining(false);
          }}
        >
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <FieldLabel>جنسیت</FieldLabel>
              <SelectBox
                value={jGender}
                onChange={(e) => setJGender(e.target.value as 'men' | 'women')}
              >
                <option value="men">مردانه</option>
                <option value="women">زنانه</option>
              </SelectBox>
            </div>
            <div>
              <FieldLabel>دور سینه (cm)</FieldLabel>
              <InputBox
                data-k="chest"
                value={jChest}
                onChange={(e) => setJChest(e.target.value)}
                placeholder="مثلاً ۱۰۰"
              />
            </div>
            <div>
              <FieldLabel>دور کمر (اختیاری - cm)</FieldLabel>
              <InputBox
                data-k="waist"
                value={jWaist}
                onChange={(e) => setJWaist(e.target.value)}
                placeholder="اختیاری"
              />
            </div>
            <div>
              <FieldLabel>قد (اختیاری - cm)</FieldLabel>
              <InputBox
                data-k="height"
                value={jHeight}
                onChange={(e) => setJHeight(e.target.value)}
                placeholder="مثلاً ۱۷۸"
              />
            </div>
            <div>
              <FieldLabel>چقدر زیرش لباس می‌پوشید؟</FieldLabel>
              <SelectBox
                value={jLayer}
                onChange={(e) => setJLayer(e.target.value as 'tshirt' | 'shirt' | 'sweater')}
              >
                <option value="tshirt">فقط تی‌شرت</option>
                <option value="shirt">پیراهن و ژاکت نازک</option>
                <option value="sweater">سویشرت یا ژاکت ضخیم</option>
              </SelectBox>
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

          <label className="flex items-center gap-2 text-sm text-[#44403C] dark:text-[#C4BDB5] cursor-pointer min-h-[38px]">
            <input
              type="checkbox"
              checked={jLining}
              onChange={(e) => setJLining(e.target.checked)}
              className="w-5 h-5 accent-[#7C3F1D] rounded"
            />
            <span>آستر ضخیم / پشمی دارد (یک سایز بزرگ‌تر)</span>
          </label>

          <OutputBox>
            {!jResult ? (
              <p className="text-[#78716C] dark:text-[#A8A29E]">دور سینه را به سانتی‌متر وارد کنید.</p>
            ) : (
              <div className="space-y-2">
                <div className="flex justify-between items-baseline">
                  <span className="text-xs text-[#78716C] dark:text-[#A8A29E]">سایز پیشنهادی:</span>
                  <span className="text-lg font-bold text-[#5C2D12] dark:text-[#E59866]">
                    EU {toFaDigits(jResult.row.eu)} / {jResult.row.letter}
                  </span>
                </div>
                <div className="text-xs text-[#78716C] dark:text-[#A8A29E]">
                  بازه دور سینه این سایز: {toFaDigits(jResult.row.chestMin)} تا{' '}
                  {toFaDigits(jResult.row.chestMax)} سانتی‌متر
                </div>
                {jResult.reasons.length > 0 && (
                  <ul className="text-xs text-[#5C2D12] dark:text-[#E59866] bg-[#F5EFE6] dark:bg-[#26221F] rounded-lg p-2.5 space-y-1 list-disc list-inside">
                    {jResult.reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                )}
                <p className="text-xs text-[#57534E] dark:text-[#C4BDB5]">
                  {jLeather === 'soft'
                    ? 'چرم طبیعی نرم (گوسفندی و بزی) فقط ۱ تا ۲ سانتی‌متر جا باز می‌کند.'
                    : 'چرم گاوی و ضخیم‌تر سخت‌تر است و باز نمی‌شود؛ آزادی کافی را لحاظ کنید.'}
                </p>
              </div>
            )}
          </OutputBox>
          <div>
            <CopyButton
              text={
                jResult
                  ? `سایز پیشنهادی کت چرم: EU ${toFaDigits(jResult.row.eu)} (${jResult.row.letter})`
                  : ''
              }
            />
          </div>
          <SizeWarning />
        </ToolCard>
      )}

      {visibleIds.has('garment') && canSee('garment') && (
        <ToolCard
          id="garment"
          title="چک‌کردن اندازه‌ی لباس با اندازه‌ی همین لباس"
          icon="📐"
          isFav={isFav('garment')}
          onToggleFav={onToggleFav}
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
          <p className="text-xs text-[#78716C]">
            دقیق‌ترین روش کاهش مرجوعی: اندازه‌ی کتِ خوش‌تنِ مشتری را روی زمین پهن کنید و با مدل فروشگاه مقایسه کنید.
          </p>
          <div className="grid grid-cols-12 gap-2 text-xs font-medium text-[#78716C] pt-1">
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
              <span className="col-span-4 text-xs font-medium text-[#1C1917] dark:text-[#F5F2EC]">{row.label}</span>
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
            {!hasAnyComp ? (
              <p className="text-[#78716C]">حداقل یک اندازه را در هر دو ستون وارد کنید.</p>
            ) : (
              <div className="space-y-2 text-xs sm:text-sm">
                {compParts.map((p) => {
                  if (!Number.isFinite(p.c) || !Number.isFinite(p.s)) return null;
                  const diff = p.s - p.c;
                  const status =
                    Math.abs(diff) <= p.tol
                      ? { txt: 'مناسب', cls: 'text-emerald-700' }
                      : diff < 0
                      ? { txt: 'تنگ / کوتاه‌تر', cls: 'text-red-700' }
                      : { txt: 'گشاد / بلندتر', cls: 'text-amber-700' };
                  return (
                    <div key={p.label} className="flex justify-between items-center border-b border-[#E7E2DA] last:border-0 pb-1.5">
                      <span>{p.label}:</span>
                      <span className={`font-semibold ${status.cls}`}>
                        {diff > 0 ? `+${fmtDecimal(diff, 1)}` : fmtDecimal(diff, 1)} cm ({status.txt})
                      </span>
                    </div>
                  );
                })}
                {(Number.isFinite(parseNum(cChest)) || Number.isFinite(parseNum(sChest))) && (
                  <p className="text-xs text-[#5C2D12] dark:text-[#E59866] pt-1">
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
          isFav={isFav('pants')}
          onToggleFav={onToggleFav}
          onEditTable={() => onOpenTable('pantsTbl')}
          onClear={() => {
            setPWaist('');
            setPHip('');
            setPInseam('');
          }}
        >
          <div className="flex gap-1 bg-[#FAF8F5] dark:bg-[#141210] p-1 rounded-lg border border-[#E7E2DA] dark:border-[#2E2925]">
            <button
              type="button"
              onClick={() => setPType('pants')}
              className={`flex-1 min-h-[40px] text-xs font-medium rounded-md ${
                pType === 'pants'
                  ? 'bg-white dark:bg-[#26221F] text-[#1C1917] dark:text-[#F5F2EC] shadow-xs'
                  : 'text-[#78716C] dark:text-[#A8A29E]'
              }`}
            >
              شلوار چرم
            </button>
            <button
              type="button"
              onClick={() => setPType('skirt')}
              className={`flex-1 min-h-[40px] text-xs font-medium rounded-md ${
                pType === 'skirt'
                  ? 'bg-white dark:bg-[#26221F] text-[#1C1917] dark:text-[#F5F2EC] shadow-xs'
                  : 'text-[#78716C] dark:text-[#A8A29E]'
              }`}
            >
              دامن چرم (زنانه)
            </button>
          </div>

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
                value={pWaist}
                onChange={(e) => setPWaist(e.target.value)}
                placeholder="مثلاً ۸۲"
              />
            </div>
            <div>
              <FieldLabel>دور باسن (cm)</FieldLabel>
              <InputBox
                value={pHip}
                onChange={(e) => setPHip(e.target.value)}
                placeholder="مثلاً ۱۰۲"
              />
            </div>
            {pType === 'pants' ? (
              <div>
                <FieldLabel>قد داخل پا - Inseam (cm)</FieldLabel>
                <InputBox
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
            {!pResult ? (
              <p className="text-[#78716C]">دور کمر و دور باسن را وارد کنید.</p>
            ) : (
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between items-baseline">
                  <span className="text-[#78716C]">سایز پیشنهادی:</span>
                  <span className="font-bold text-[#5C2D12] dark:text-[#E59866]">
                    EU {toFaDigits(pResult.row.eu)} (اینچ {toFaDigits(pResult.row.inchSize)})
                  </span>
                </div>
                {pType === 'pants' && Number.isFinite(piN) && piN > 0 && (
                  <div className="text-xs text-[#57534E]">
                    قد داخل پای استاندارد این سایز: {toFaDigits(pResult.row.inseam)} cm (تفاوت شما:{' '}
                    {fmtDecimal(piN - pResult.row.inseam, 1)} cm)
                  </div>
                )}
                {pType === 'skirt' && (
                  <p className="text-xs text-[#57534E]">
                    طول انتخابی دامن:{' '}
                    {skirtLen === 'above'
                      ? 'بالای زانو (مناسب استایل روزمره و اسپرت)'
                      : skirtLen === 'below'
                      ? 'زیر زانو / میدی (رسمی و کلاسیک)'
                      : 'بلند / ماکسی (پاییزه و مجلسی)'}
                  </p>
                )}
                {pResult.byHip && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2">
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
          isFav={isFav('fitchat')}
          onToggleFav={onToggleFav}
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
            <p className="text-sm whitespace-pre-line leading-relaxed text-[#1C1917] dark:text-[#F5F2EC]">{fcMsg}</p>
          </OutputBox>
          <div>
            <CopyButton text={fcMsg} label="کپی متن پیام" />
          </div>
        </ToolCard>
      )}
    </div>
  );
};
