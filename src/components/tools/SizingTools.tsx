import React, { useState } from 'react';
import { SettingsState, ShoeRow } from '../../data/defaults';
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

export const SizingTools: React.FC<CommonProps> = ({
  settings,
  isFav,
  onToggleFav,
  onOpenTable,
  canSee,
  visibleIds,
}) => {
  // 1. Legacy shoe
  const [shoeDir, setShoeDir] = useState<'eu2cm' | 'cm2eu'>('eu2cm');
  const [shoeIn, setShoeIn] = useState('');

  // 2. shoe2
  const [s2Gender, setS2Gender] = useState<'women' | 'men' | 'kids'>('men');
  const [s2By, setS2By] = useState<'eu' | 'uk' | 'us' | 'cm'>('eu');
  const [s2Val, setS2Val] = useState('');
  const [s2Width, setS2Width] = useState('');

  // 3. footguide
  const [fgLen, setFgLen] = useState('');
  const [fgWidth, setFgWidth] = useState('');
  const [fgGender, setFgGender] = useState<'women' | 'men'>('men');

  // 4. belt
  const [beltMode, setBeltMode] = useState<'waist' | 'pant'>('waist');
  const [beltVal, setBeltVal] = useState('');

  // 5. glove
  const [gloveMode, setGloveMode] = useState<'palm' | 'finger'>('palm');
  const [gloveVal, setGloveVal] = useState('');

  // 6. bag
  const [bagL, setBagL] = useState('');
  const [bagW, setBagW] = useState('');
  const [bagT, setBagT] = useState('');
  const [bagDevId, setBagDevId] = useState(settings.bagDev[0]?.id || 'l13');
  const [customL, setCustomL] = useState('');
  const [customW, setCustomW] = useState('');
  const [customT, setCustomT] = useState('');

  // --- Calculations ---
  // Legacy shoe: length = EU * 2/3 - 1.5; EU = round((length + 1.5) * 3) / 2
  const shN = parseNum(shoeIn);
  const shoeRes = Number.isFinite(shN) && shN > 0
    ? shoeDir === 'eu2cm'
      ? { eu: shN, cm: (shN * 2) / 3 - 1.5 }
      : { eu: Math.round((shN + 1.5) * 3) / 2, cm: shN }
    : null;

  // shoe2 closest match
  const s2Num = parseNum(s2Val);
  const s2W = parseNum(s2Width);
  const s2Rows = settings.shoeTbl[s2Gender] || [];
  let s2Match: ShoeRow | null = null;
  if (Number.isFinite(s2Num) && s2Num > 0 && s2Rows.length > 0) {
    s2Match = s2Rows.reduce((best, cur) =>
      Math.abs(cur[s2By] - s2Num) < Math.abs(best[s2By] - s2Num) ? cur : best
    );
  }
  const s2WideLimit = s2Gender === 'women' ? 9.5 : s2Gender === 'men' ? 10.5 : 8.5;
  const s2IsWide = Number.isFinite(s2W) && s2W > s2WideLimit;
  const s2NextRow =
    s2Match && s2IsWide
      ? s2Rows.find((r) => r.eu > s2Match!.eu) || null
      : null;

  // footguide
  const fgL = parseNum(fgLen);
  const fgW = parseNum(fgWidth);
  const fgRows = settings.shoeTbl[fgGender] || [];
  let fgMatch: ShoeRow | null = null;
  if (Number.isFinite(fgL) && fgL > 0 && fgRows.length > 0) {
    // Pick smallest row with cm >= fgL (or closest)
    fgMatch =
      fgRows.find((r) => r.cm >= fgL) || fgRows[fgRows.length - 1];
  }
  const fgWide = Number.isFinite(fgW) && fgW > (fgGender === 'women' ? 9.5 : 10.5);
  const fgCustomerMsg = `راهنمای دقیق اندازه‌گیری پا (امپراطور چرم):
۱) یک برگ کاغذ سفید روی زمین صاف (کنار دیوار) بگذارید و با جورابی که معمولاً می‌پوشید روی آن بایستید.
۲) انتهای پاشنه و نوک بلندترین انگشت را علامت بزنید و فاصله را با خط‌کش اندازه بگیرید.
۳) حتماً عصر اندازه بگیرید (پا در طول روز کمی ورم می‌کند).
۴) هر دو پا را اندازه بگیرید و پای بزرگ‌تر را ملاک قرار دهید.
۵) حدود ۰٫۵ تا ۱ سانتی‌متر به اندازه اضافه کنید (اگر بین دو سایز بودید، سایز بزرگ‌تر را انتخاب کنید).`;

  // belt
  const bN = parseNum(beltVal);
  let beltRes: {
    waistCm: number;
    idealCenter: string;
    beltSize: number;
    pantSize: string;
  } | null = null;
  if (Number.isFinite(bN) && bN > 0) {
    const waistCm = beltMode === 'waist' ? bN : bN * 2.54;
    const row =
      settings.beltTbl.find((r) => waistCm >= r.waistMin && waistCm <= r.waistMax) ||
      (waistCm < (settings.beltTbl[0]?.waistMin ?? 70)
        ? settings.beltTbl[0]
        : settings.beltTbl[settings.beltTbl.length - 1]);
    const calcCenterMin = Math.round(waistCm + 5);
    const calcCenterMax = Math.round(waistCm + 8);
    beltRes = {
      waistCm,
      idealCenter: `${toFaDigits(calcCenterMin)} تا ${toFaDigits(calcCenterMax)} سانتی‌متر`,
      beltSize: row ? row.beltSize : Math.round((waistCm + 6) / 5) * 5,
      pantSize: row ? row.pantSize : '—',
    };
  }

  // glove
  const gN = parseNum(gloveVal);
  let gloveMatch = null;
  if (Number.isFinite(gN) && gN > 0 && settings.gloveTbl.length > 0) {
    gloveMatch =
      settings.gloveTbl.find((r) =>
        gloveMode === 'palm'
          ? gN >= r.palmMin && gN <= r.palmMax
          : gN >= r.fingerMin && gN <= r.fingerMax
      ) ||
      settings.gloveTbl.reduce((best, cur) => {
        const midCur =
          gloveMode === 'palm'
            ? (cur.palmMin + cur.palmMax) / 2
            : (cur.fingerMin + cur.fingerMax) / 2;
        const midBest =
          gloveMode === 'palm'
            ? (best.palmMin + best.palmMax) / 2
            : (best.fingerMin + best.fingerMax) / 2;
        return Math.abs(midCur - gN) < Math.abs(midBest - gN) ? cur : best;
      });
  }

  // bag
  const bL = parseNum(bagL);
  const bW = parseNum(bagW);
  const bT = parseNum(bagT);
  const selectedDev =
    bagDevId === 'custom'
      ? {
          name: 'وسیله دلخواه',
          length: parseNum(customL),
          width: parseNum(customW),
          thickness: parseNum(customT),
        }
      : settings.bagDev.find((d) => d.id === bagDevId) || settings.bagDev[0];

  const bagReady =
    Number.isFinite(bL) &&
    bL > 0 &&
    Number.isFinite(bW) &&
    bW > 0 &&
    selectedDev &&
    Number.isFinite(selectedDev.length) &&
    Number.isFinite(selectedDev.width);

  let bagStatus = '';
  let bagDetail = '';
  if (bagReady && selectedDev) {
    // Allow rotating length/width inside bag
    const directDiffL = bL - selectedDev.length;
    const directDiffW = bW - selectedDev.width;
    const rotDiffL = bL - selectedDev.width;
    const rotDiffW = bW - selectedDev.length;
    const useDirect =
      Math.min(directDiffL, directDiffW) >= Math.min(rotDiffL, rotDiffW);
    const diffL = useDirect ? directDiffL : rotDiffL;
    const diffW = useDirect ? directDiffW : rotDiffW;
    const diffT =
      Number.isFinite(bT) && bT > 0 && Number.isFinite(selectedDev.thickness)
        ? bT - selectedDev.thickness
        : 2;

    const minDiff = Math.min(diffL, diffW, diffT);
    if (minDiff < 0) {
      bagStatus = 'جا نمی‌شود ❌';
    } else if (minDiff < 1.5) {
      bagStatus = 'تنگ است (لب‌به‌لب، حاشیه کمتر از ۱٫۵ تا ۲ سانتی‌متر) ⚠️';
    } else {
      bagStatus = 'به‌راحتی جا می‌شود (با فضای حاشیه مناسب) ✅';
    }
    bagDetail = `فضای اضافه: طول ${fmtDecimal(diffL, 1)} cm · عرض ${fmtDecimal(diffW, 1)} cm${
      Number.isFinite(bT) && bT > 0 ? ` · ضخامت ${fmtDecimal(diffT, 1)} cm` : ''
    }`;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {visibleIds.has('shoe') && canSee('shoe') && (
        <ToolCard
          id="shoe"
          title="سایز کفش و طول پا"
          icon="👟"
          isFav={isFav('shoe')}
          onToggleFav={onToggleFav}
          onClear={() => setShoeIn('')}
        >
          <div className="flex gap-1 bg-[#FAF8F5] dark:bg-[#141210] p-1 rounded-lg border border-[#E7E2DA] dark:border-[#2E2925]">
            <button
              type="button"
              onClick={() => setShoeDir('eu2cm')}
              className={`flex-1 min-h-[40px] text-xs font-medium rounded-md ${
                shoeDir === 'eu2cm'
                  ? 'bg-white dark:bg-[#26221F] text-[#1C1917] dark:text-[#F5F2EC] shadow-xs'
                  : 'text-[#78716C] dark:text-[#A8A29E]'
              }`}
            >
              سایز EU ← طول پا
            </button>
            <button
              type="button"
              onClick={() => setShoeDir('cm2eu')}
              className={`flex-1 min-h-[40px] text-xs font-medium rounded-md ${
                shoeDir === 'cm2eu'
                  ? 'bg-white dark:bg-[#26221F] text-[#1C1917] dark:text-[#F5F2EC] shadow-xs'
                  : 'text-[#78716C] dark:text-[#A8A29E]'
              }`}
            >
              طول پا (cm) ← سایز EU
            </button>
          </div>
          <div>
            <FieldLabel>{shoeDir === 'eu2cm' ? 'سایز کفش (EU)' : 'طول پا (سانتی‌متر)'}</FieldLabel>
            <InputBox
              data-k="s"
              value={shoeIn}
              onChange={(e) => setShoeIn(e.target.value)}
              placeholder={shoeDir === 'eu2cm' ? 'مثلاً ۴۲' : 'مثلاً ۲۶٫۵'}
            />
          </div>
          <OutputBox>
            {!shoeRes ? (
              <p className="text-[#78716C]">عدد را وارد کنید.</p>
            ) : (
              <div className="flex justify-between items-center">
                <span>سایز EU: <strong className="text-[#5C2D12]">{fmtDecimal(shoeRes.eu, 1)}</strong></span>
                <span>طول پا: <strong className="text-[#5C2D12]">{fmtDecimal(shoeRes.cm, 1)} سانتی‌متر</strong></span>
              </div>
            )}
          </OutputBox>
          <SizeWarning />
        </ToolCard>
      )}

      {visibleIds.has('shoe2') && canSee('shoe2') && (
        <ToolCard
          id="shoe2"
          title="جدول سایز کفش کامل"
          icon="👞"
          isFav={isFav('shoe2')}
          onToggleFav={onToggleFav}
          onEditTable={() => onOpenTable('shoeTbl')}
          onClear={() => {
            setS2Val('');
            setS2Width('');
          }}
        >
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <FieldLabel>جنسیت / رده</FieldLabel>
              <SelectBox
                value={s2Gender}
                onChange={(e) => setS2Gender(e.target.value as 'women' | 'men' | 'kids')}
              >
                <option value="men">مردانه</option>
                <option value="women">زنانه</option>
                <option value="kids">بچگانه</option>
              </SelectBox>
            </div>
            <div>
              <FieldLabel>نوع سایز ورودی</FieldLabel>
              <SelectBox
                value={s2By}
                onChange={(e) => setS2By(e.target.value as 'eu' | 'uk' | 'us' | 'cm')}
              >
                <option value="eu">سایز EU (اروپا)</option>
                <option value="uk">سایز UK (انگلیس)</option>
                <option value="us">سایز US (آمریکا)</option>
                <option value="cm">طول پا (سانتی‌متر)</option>
              </SelectBox>
            </div>
            <div>
              <FieldLabel>مقدار ({s2By.toUpperCase()})</FieldLabel>
              <InputBox
                data-k="v"
                value={s2Val}
                onChange={(e) => setS2Val(e.target.value)}
                placeholder="مثلاً ۴۲"
              />
            </div>
            <div>
              <FieldLabel>عرض پا (اختیاری - cm)</FieldLabel>
              <InputBox
                data-k="w"
                value={s2Width}
                onChange={(e) => setS2Width(e.target.value)}
                placeholder={s2Gender === 'women' ? 'حد معمول ۹٫۵' : 'حد معمول ۱۰٫۵'}
              />
            </div>
          </div>

          <OutputBox>
            {!s2Match ? (
              <p className="text-[#78716C]">مقدار سایز یا طول پا را وارد کنید.</p>
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-4 gap-2 text-center bg-white dark:bg-[#1C1917] border border-[#E7E2DA] dark:border-[#2E2925] rounded-lg p-2.5">
                  <div>
                    <span className="text-[11px] text-[#78716C] dark:text-[#A8A29E] block">EU</span>
                    <span className="font-bold text-[#5C2D12] dark:text-[#E59866]">{fmtDecimal(s2Match.eu, 1)}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#78716C] dark:text-[#A8A29E] block">UK</span>
                    <span className="font-bold">{fmtDecimal(s2Match.uk, 1)}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#78716C] dark:text-[#A8A29E] block">US</span>
                    <span className="font-bold">{fmtDecimal(s2Match.us, 1)}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#78716C] dark:text-[#A8A29E] block">طول پا</span>
                    <span className="font-bold">{fmtDecimal(s2Match.cm, 1)} cm</span>
                  </div>
                </div>
                {s2IsWide && (
                  <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg p-2">
                    عرض پا ({fmtDecimal(s2W, 1)} cm) بیشتر از حد معمول ({fmtDecimal(s2WideLimit, 1)} cm) است ←{' '}
                    <strong>یک سایز بزرگ‌تر</strong>
                    {s2NextRow ? ` (EU ${fmtDecimal(s2NextRow.eu, 1)})` : ''} پیشنهاد می‌شود تا پنجه فشار نبیند.
                  </p>
                )}
                <p className="text-xs text-[#57534E] dark:text-[#C4BDB5]">
                  تفاوت رویه: چرم طبیعی کمی جا باز می‌کند، اما چرم مصنوعی باز نمی‌شود.
                </p>
              </div>
            )}
          </OutputBox>
          <div className="flex justify-between items-center gap-2">
            <CopyButton
              text={
                s2Match
                  ? `معادل سایز کفش (${s2Gender === 'men' ? 'مردانه' : s2Gender === 'women' ? 'زنانه' : 'بچگانه'}): EU ${fmtDecimal(s2Match.eu, 1)} | UK ${fmtDecimal(s2Match.uk, 1)} | US ${fmtDecimal(s2Match.us, 1)} | طول پا ${fmtDecimal(s2Match.cm, 1)} سانتی‌متر`
                  : ''
              }
            />
          </div>
          <SizeWarning />
        </ToolCard>
      )}

      {visibleIds.has('footguide') && canSee('footguide') && (
        <ToolCard
          id="footguide"
          title="راهنمای اندازه‌گیری پا برای مشتری"
          icon="📏"
          isFav={isFav('footguide')}
          onToggleFav={onToggleFav}
          onClear={() => {
            setFgLen('');
            setFgWidth('');
          }}
        >
          <div className="bg-[#FAF8F5] dark:bg-[#141210] border border-[#E7E2DA] dark:border-[#2E2925] rounded-lg p-3 text-xs text-[#44403C] dark:text-[#C4BDB5] whitespace-pre-line leading-relaxed">
            {fgCustomerMsg}
          </div>
          <div className="flex justify-start">
            <CopyButton text={fgCustomerMsg} label="کپی پیام راهنما برای مشتری" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-[#F1EDE6]">
            <div>
              <FieldLabel>جنسیت</FieldLabel>
              <SelectBox
                value={fgGender}
                onChange={(e) => setFgGender(e.target.value as 'women' | 'men')}
              >
                <option value="men">مردانه</option>
                <option value="women">زنانه</option>
              </SelectBox>
            </div>
            <div>
              <FieldLabel>طول پا (cm)</FieldLabel>
              <InputBox
                data-k="len"
                value={fgLen}
                onChange={(e) => setFgLen(e.target.value)}
                placeholder="مثلاً ۲۶٫۵"
              />
            </div>
            <div>
              <FieldLabel>عرض پا (اختیاری cm)</FieldLabel>
              <InputBox
                data-k="wid"
                value={fgWidth}
                onChange={(e) => setFgWidth(e.target.value)}
                placeholder="مثلاً ۹٫۸"
              />
            </div>
          </div>

          <OutputBox>
            {!fgMatch ? (
              <p className="text-[#78716C]">طول پای مشتری را وارد کنید تا سایز پیشنهادی نمایش داده شود.</p>
            ) : (
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#78716C]">سایز پیشنهادی:</span>
                  <span className="font-bold text-[#5C2D12] dark:text-[#E59866]">
                    EU {fmtDecimal(fgMatch.eu, 1)} (طول {fmtDecimal(fgMatch.cm, 1)} cm)
                  </span>
                </div>
                {fgWide && (
                  <p className="text-xs text-amber-800">
                    چون عرض پا پهن‌تر از معمول است، یک سایز بزرگ‌تر انتخاب کنید.
                  </p>
                )}
                <p className="text-xs text-[#57534E]">
                  نکته مهم برای مشتری: بین دو سایز → همیشه سایز بزرگ‌تر را انتخاب کنید.
                </p>
              </div>
            )}
          </OutputBox>
          <SizeWarning />
        </ToolCard>
      )}

      {visibleIds.has('belt') && canSee('belt') && (
        <ToolCard
          id="belt"
          title="سایز کمربند"
          icon="🪢"
          isFav={isFav('belt')}
          onToggleFav={onToggleFav}
          onEditTable={() => onOpenTable('beltTbl')}
          onClear={() => setBeltVal('')}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <FieldLabel>مبنای محاسبه</FieldLabel>
              <SelectBox
                value={beltMode}
                onChange={(e) => setBeltMode(e.target.value as 'waist' | 'pant')}
              >
                <option value="waist">دور کمر (سانتی‌متر)</option>
                <option value="pant">سایز شلوار (اینچ، مثلاً ۳۲)</option>
              </SelectBox>
            </div>
            <div>
              <FieldLabel>{beltMode === 'waist' ? 'دور کمر (cm)' : 'سایز شلوار (اینچ)'}</FieldLabel>
              <InputBox
                data-k="w"
                value={beltVal}
                onChange={(e) => setBeltVal(e.target.value)}
                placeholder={beltMode === 'waist' ? 'مثلاً ۹۲' : 'مثلاً ۳۴'}
              />
            </div>
          </div>

          <OutputBox>
            {!beltRes ? (
              <p className="text-[#78716C]">عدد را وارد کنید.</p>
            ) : (
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#78716C]">سایز کمربند پیشنهادی:</span>
                  <span className="font-bold text-[#5C2D12] dark:text-[#E59866] text-base">
                    سایز {toFaDigits(beltRes.beltSize)}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-[#78716C]">فاصله سگک تا سوراخ مرکزی:</span>
                  <span className="font-medium">{beltRes.idealCenter}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-[#78716C]">معادل سایز شلوار:</span>
                  <span>{beltRes.pantSize}</span>
                </div>
              </div>
            )}
          </OutputBox>
          <div>
            <CopyButton
              text={
                beltRes
                  ? `سایز کمربند پیشنهادی: ${toFaDigits(beltRes.beltSize)} (فاصله تا سوراخ مرکزی: ${beltRes.idealCenter})`
                  : ''
              }
            />
          </div>
          <SizeWarning />
        </ToolCard>
      )}

      {visibleIds.has('glove') && canSee('glove') && (
        <ToolCard
          id="glove"
          title="سایز دستکش"
          icon="🧤"
          isFav={isFav('glove')}
          onToggleFav={onToggleFav}
          onEditTable={() => onOpenTable('gloveTbl')}
          onClear={() => setGloveVal('')}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <FieldLabel>روش اندازه‌گیری</FieldLabel>
              <SelectBox
                value={gloveMode}
                onChange={(e) => setGloveMode(e.target.value as 'palm' | 'finger')}
              >
                <option value="palm">دور کف دست بدون شست (cm)</option>
                <option value="finger">طول انگشت وسط (cm)</option>
              </SelectBox>
            </div>
            <div>
              <FieldLabel>اندازه (cm)</FieldLabel>
              <InputBox
                data-k="g"
                value={gloveVal}
                onChange={(e) => setGloveVal(e.target.value)}
                placeholder={gloveMode === 'palm' ? 'مثلاً ۲۱' : 'مثلاً ۸٫۵'}
              />
            </div>
          </div>

          <OutputBox>
            {!gloveMatch ? (
              <p className="text-[#78716C]">عدد را وارد کنید.</p>
            ) : (
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between items-baseline">
                  <span className="text-[#78716C]">سایز پیشنهادی:</span>
                  <span className="font-bold text-[#5C2D12] dark:text-[#E59866] text-base">
                    {gloveMatch.label} (سایز عددی {gloveMatch.numSize})
                  </span>
                </div>
                <p className="text-xs text-[#57534E]">
                  نکته چرم: دستکش چرم طبیعی بعد از چند بار استفاده کمی جا باز می‌کند و قالب دست می‌شود.
                </p>
              </div>
            )}
          </OutputBox>
          <div>
            <CopyButton
              text={
                gloveMatch
                  ? `سایز دستکش پیشنهادی: ${gloveMatch.label} (معادل عددی ${gloveMatch.numSize})`
                  : ''
              }
            />
          </div>
          <SizeWarning />
        </ToolCard>
      )}

      {visibleIds.has('bag') && canSee('bag') && (
        <ToolCard
          id="bag"
          title="ابعاد کیف و جا شدن لپ‌تاپ"
          icon="💼"
          isFav={isFav('bag')}
          onToggleFav={onToggleFav}
          onEditTable={() => onOpenTable('bagDev')}
          editLabel="جدول دستگاه‌ها"
          onClear={() => {
            setBagL('');
            setBagW('');
            setBagT('');
          }}
        >
          <div className="grid grid-cols-3 gap-2">
            <div>
              <FieldLabel>طول کیف (cm)</FieldLabel>
              <InputBox value={bagL} onChange={(e) => setBagL(e.target.value)} placeholder="۳۸" />
            </div>
            <div>
              <FieldLabel>ارتفاع/عرض (cm)</FieldLabel>
              <InputBox value={bagW} onChange={(e) => setBagW(e.target.value)} placeholder="۲۷" />
            </div>
            <div>
              <FieldLabel>ضخامت (cm)</FieldLabel>
              <InputBox value={bagT} onChange={(e) => setBagT(e.target.value)} placeholder="۶" />
            </div>
          </div>
          <div>
            <FieldLabel>وسیله مورد نظر مشتری</FieldLabel>
            <SelectBox value={bagDevId} onChange={(e) => setBagDevId(e.target.value)}>
              {settings.bagDev.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({fmtDecimal(d.length, 1)} × {fmtDecimal(d.width, 1)} × {fmtDecimal(d.thickness, 1)} cm)
                </option>
              ))}
              <option value="custom">ابعاد دلخواه...</option>
            </SelectBox>
          </div>
          {bagDevId === 'custom' && (
            <div className="grid grid-cols-3 gap-2">
              <InputBox value={customL} onChange={(e) => setCustomL(e.target.value)} placeholder="طول وسیله" />
              <InputBox value={customW} onChange={(e) => setCustomW(e.target.value)} placeholder="عرض وسیله" />
              <InputBox value={customT} onChange={(e) => setCustomT(e.target.value)} placeholder="ضخامت" />
            </div>
          )}

          <OutputBox>
            {!bagReady ? (
              <p className="text-[#78716C]">طول و عرض داخلی کیف را وارد کنید.</p>
            ) : (
              <div className="space-y-1.5 text-sm">
                <p className="font-bold text-[#5C2D12] dark:text-[#E59866]">{bagStatus}</p>
                <p className="text-xs text-[#57534E]">{bagDetail}</p>
                <p className="text-xs text-[#78716C]">
                  حداقل ۱ تا ۲ سانتی‌متر فضای حاشیه برای زیپ و انحنای چرم در نظر گرفته شده است.
                </p>
              </div>
            )}
          </OutputBox>
          <div>
            <CopyButton
              text={bagReady && selectedDev ? `${selectedDev.name} در این کیف: ${bagStatus}\n${bagDetail}` : ''}
            />
          </div>
        </ToolCard>
      )}
    </div>
  );
};
