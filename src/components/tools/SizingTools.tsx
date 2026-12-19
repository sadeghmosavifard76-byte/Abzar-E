import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { SettingsState, ShoeRow } from '../../data/defaults';
import { fmtDecimal, parseNum, roundPrecise, toFaDigits, validateNumInput } from '../../utils/persian';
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

export const SizingTools: React.FC<CommonProps> = ({
  settings,
  isFav,
  onToggleFav,
  onOpenTable,
  canSee,
  visibleIds,
  onBack,
}) => {
  const [shoeDir, setShoeDir] = useState<'eu2cm' | 'cm2eu'>('eu2cm');
  const [shoeIn, setShoeIn] = useState('');

  const [s2Gender, setS2Gender] = useState<'women' | 'men' | 'kids'>('men');
  const [s2By, setS2By] = useState<'eu' | 'uk' | 'us' | 'cm'>('eu');
  const [s2Val, setS2Val] = useState('');
  const [s2Width, setS2Width] = useState('');

  const [fgLen, setFgLen] = useState('');
  const [fgWidth, setFgWidth] = useState('');
  const [fgGender, setFgGender] = useState<'women' | 'men'>('men');

  const [beltMode, setBeltMode] = useState<'waist' | 'pant'>('waist');
  const [beltVal, setBeltVal] = useState('');

  const [gloveMode, setGloveMode] = useState<'palm' | 'finger'>('palm');
  const [gloveVal, setGloveVal] = useState('');

  const [bagL, setBagL] = useState('');
  const [bagW, setBagW] = useState('');
  const [bagT, setBagT] = useState('');
  const [bagDevId, setBagDevId] = useState(settings.bagDev[0]?.id || 'l13');
  const [customL, setCustomL] = useState('');
  const [customW, setCustomW] = useState('');
  const [customT, setCustomT] = useState('');

  // Legacy shoe: length = EU * 2/3 - 1.5; EU = round((length + 1.5) * 3) / 2
  const shoeCheck = validateNumInput(shoeIn, {
    label: shoeDir === 'eu2cm' ? 'سایز کفش' : 'طول پا',
    allowEmpty: true,
    min: shoeDir === 'eu2cm' ? 15 : 10,
    max: shoeDir === 'eu2cm' ? 55 : 40,
  });
  const shN = parseNum(shoeIn);
  const shoeErr = shoeIn.trim() !== '' && !shoeCheck.ok ? shoeCheck.message : '';
  const shoeRes =
    !shoeErr && Number.isFinite(shN) && shN > 0
      ? shoeDir === 'eu2cm'
        ? { eu: shN, cm: roundPrecise((shN * 2) / 3 - 1.5, 2) }
        : { eu: Math.round((shN + 1.5) * 3) / 2, cm: shN }
      : null;

  // shoe2 closest match
  const s2Check = validateNumInput(s2Val, { label: 'مقدار سایز یا طول پا', allowEmpty: true });
  const s2WCheck = validateNumInput(s2Width, { label: 'عرض پا', allowEmpty: true });
  const s2Num = parseNum(s2Val);
  const s2W = parseNum(s2Width);
  const s2Err =
    (s2Val.trim() !== '' && !s2Check.ok && s2Check.message) ||
    (s2Width.trim() !== '' && !s2WCheck.ok && s2WCheck.message) ||
    '';
  const s2Rows = settings.shoeTbl[s2Gender] || [];
  let s2Match: ShoeRow | null = null;
  if (!s2Err && Number.isFinite(s2Num) && s2Num > 0 && s2Rows.length > 0) {
    s2Match = s2Rows.reduce((best, cur) =>
      Math.abs(cur[s2By] - s2Num) < Math.abs(best[s2By] - s2Num) ? cur : best
    );
  }
  const s2WideLimit = s2Gender === 'women' ? 9.5 : s2Gender === 'men' ? 10.5 : 8.5;
  const s2IsWide = !s2Err && Number.isFinite(s2W) && s2W > s2WideLimit;
  const s2NextRow =
    s2Match && s2IsWide
      ? s2Rows.find((r) => r.eu > s2Match!.eu) || null
      : null;

  // footguide
  const fgLenCheck = validateNumInput(fgLen, { label: 'طول پا', allowEmpty: true, min: 10, max: 40 });
  const fgWidthCheck = validateNumInput(fgWidth, { label: 'عرض پا', allowEmpty: true });
  const fgL = parseNum(fgLen);
  const fgW = parseNum(fgWidth);
  const fgErr =
    (fgLen.trim() !== '' && !fgLenCheck.ok && fgLenCheck.message) ||
    (fgWidth.trim() !== '' && !fgWidthCheck.ok && fgWidthCheck.message) ||
    '';
  const fgRows = settings.shoeTbl[fgGender] || [];
  let fgMatch: ShoeRow | null = null;
  if (!fgErr && Number.isFinite(fgL) && fgL > 0 && fgRows.length > 0) {
    fgMatch = fgRows.find((r) => r.cm >= fgL) || fgRows[fgRows.length - 1];
  }
  const fgWide = !fgErr && Number.isFinite(fgW) && fgW > (fgGender === 'women' ? 9.5 : 10.5);
  const fgCustomerMsg = `راهنمای دقیق اندازه‌گیری پا (امپراطور چرم):
۱) یک برگ کاغذ سفید روی زمین صاف (کنار دیوار) بگذارید و با جورابی که معمولاً می‌پوشید روی آن بایستید.
۲) انتهای پاشنه و نوک بلندترین انگشت را علامت بزنید و فاصله را با خط‌کش اندازه بگیرید.
۳) حتماً عصر اندازه بگیرید (پا در طول روز کمی ورم می‌کند).
۴) هر دو پا را اندازه بگیرید و پای بزرگ‌تر را ملاک قرار دهید.
۵) حدود ۰٫۵ تا ۱ سانتی‌متر به اندازه اضافه کنید (اگر بین دو سایز بودید، سایز بزرگ‌تر را انتخاب کنید).`;

  // belt
  const beltCheck = validateNumInput(beltVal, {
    label: beltMode === 'waist' ? 'دور کمر' : 'سایز شلوار',
    allowEmpty: true,
    min: beltMode === 'waist' ? 45 : 20,
    max: beltMode === 'waist' ? 180 : 65,
  });
  const bN = parseNum(beltVal);
  const beltErr = beltVal.trim() !== '' && !beltCheck.ok ? beltCheck.message : '';
  let beltRes: {
    waistCm: number;
    idealCenter: string;
    beltSize: number;
    pantSize: string;
    outOfRange: boolean;
  } | null = null;
  if (!beltErr && Number.isFinite(bN) && bN > 0) {
    const waistCm = roundPrecise(beltMode === 'waist' ? bN : bN * 2.54, 1);
    const minT = settings.beltTbl[0]?.waistMin ?? 70;
    const maxT = settings.beltTbl[settings.beltTbl.length - 1]?.waistMax ?? 125;
    const outOfRange = waistCm < minT || waistCm > maxT;
    const row =
      settings.beltTbl.find((r) => waistCm >= r.waistMin && waistCm <= r.waistMax) ||
      (waistCm < minT
        ? settings.beltTbl[0]
        : settings.beltTbl[settings.beltTbl.length - 1]);
    const calcCenterMin = Math.round(waistCm + 5);
    const calcCenterMax = Math.round(waistCm + 8);
    beltRes = {
      waistCm,
      idealCenter: `${toFaDigits(calcCenterMin)} تا ${toFaDigits(calcCenterMax)} سانتی‌متر`,
      beltSize: row ? row.beltSize : Math.round((waistCm + 6) / 5) * 5,
      pantSize: row ? row.pantSize : '—',
      outOfRange,
    };
  }

  // glove
  const gloveCheck = validateNumInput(gloveVal, {
    label: 'اندازه دستکش',
    allowEmpty: true,
    min: 4,
    max: 35,
  });
  const gN = parseNum(gloveVal);
  const gloveErr = gloveVal.trim() !== '' && !gloveCheck.ok ? gloveCheck.message : '';
  let gloveMatch = null;
  if (!gloveErr && Number.isFinite(gN) && gN > 0 && settings.gloveTbl.length > 0) {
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
  const bagLCheck = validateNumInput(bagL, { label: 'طول کیف', allowEmpty: true });
  const bagWCheck = validateNumInput(bagW, { label: 'عرض/ارتفاع کیف', allowEmpty: true });
  const bagTCheck = validateNumInput(bagT, { label: 'ضخامت کیف', allowEmpty: true });
  const bL = parseNum(bagL);
  const bW = parseNum(bagW);
  const bT = parseNum(bagT);
  const bagErr =
    (bagL.trim() !== '' && !bagLCheck.ok && bagLCheck.message) ||
    (bagW.trim() !== '' && !bagWCheck.ok && bagWCheck.message) ||
    (bagT.trim() !== '' && !bagTCheck.ok && bagTCheck.message) ||
    '';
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
    !bagErr &&
    Number.isFinite(bL) &&
    bL > 0 &&
    Number.isFinite(bW) &&
    bW > 0 &&
    selectedDev &&
    Number.isFinite(selectedDev.length) &&
    selectedDev.length > 0 &&
    Number.isFinite(selectedDev.width) &&
    selectedDev.width > 0;

  let bagStatus = '';
  let bagDetail = '';
  if (bagReady && selectedDev) {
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
    <div className="grid grid-cols-1 gap-4">
      {visibleIds.has('shoe') && canSee('shoe') && (
        <ToolCard
          id="shoe"
          title="سایز کفش و طول پا"
          icon="👟"
          skin="cream"
          isFav={isFav('shoe')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onClear={() => setShoeIn('')}
        >
          <SegmentedToggle
            value={shoeDir}
            onChange={(v) => setShoeDir(v as 'eu2cm' | 'cm2eu')}
            options={[
              { value: 'eu2cm', label: 'سایز EU ← طول پا' },
              { value: 'cm2eu', label: 'طول پا (cm) ← سایز EU' },
            ]}
          />
          <div>
            <FieldLabel>{shoeDir === 'eu2cm' ? 'سایز کفش (EU)' : 'طول پا (سانتی‌متر)'}</FieldLabel>
            <InputBox
              data-k="s"
              unit={shoeDir === 'eu2cm' ? 'EU' : 'cm'}
              value={shoeIn}
              onChange={(e) => setShoeIn(e.target.value)}
              placeholder={shoeDir === 'eu2cm' ? 'مثلاً ۴۲' : 'مثلاً ۲۶٫۵'}
              error={Boolean(shoeErr)}
            />
          </div>
          <OutputBox>
            {shoeErr ? (
              <p className="text-red-600 dark:text-red-400 text-xs font-semibold">{shoeErr}</p>
            ) : !shoeRes ? (
              <p className="text-[#856E58] dark:text-[#B9A48E] text-xs">عدد را وارد کنید.</p>
            ) : (
              <div className="flex justify-between items-center">
                <span>
                  سایز EU:{' '}
                  <strong className="text-lg text-[#5C2D12] dark:text-[#F9D896]">
                    {fmtDecimal(shoeRes.eu, 1)}
                  </strong>
                </span>
                <span>
                  طول پا:{' '}
                  <strong className="text-lg text-[#5C2D12] dark:text-[#F9D896]">
                    {fmtDecimal(shoeRes.cm, 1)} cm
                  </strong>
                </span>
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
          skin="cream"
          isFav={isFav('shoe2')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onEditTable={() => onOpenTable('shoeTbl')}
          onClear={() => {
            setS2Val('');
            setS2Width('');
          }}
        >
          <div>
            <FieldLabel>جنسیت / رده</FieldLabel>
            <SegmentedToggle
              value={s2Gender}
              onChange={(v) => setS2Gender(v as 'women' | 'men' | 'kids')}
              options={[
                { value: 'men', label: 'مردانه' },
                { value: 'women', label: 'زنانه' },
                { value: 'kids', label: 'بچگانه' },
              ]}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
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
              <FieldLabel>عرض پا (اختیاری)</FieldLabel>
              <InputBox
                data-k="w"
                unit="cm"
                value={s2Width}
                onChange={(e) => setS2Width(e.target.value)}
                placeholder={s2Gender === 'women' ? 'حد ۹٫۵' : 'حد ۱۰٫۵'}
              />
            </div>
          </div>

          <OutputBox>
            {s2Err ? (
              <p className="text-red-600 dark:text-red-400 text-xs font-semibold">{s2Err}</p>
            ) : !s2Match ? (
              <p className="text-[#856E58] dark:text-[#B9A48E] text-xs">
                مقدار سایز یا طول پا را وارد کنید.
              </p>
            ) : (
              <div className="space-y-2.5">
                <div className="grid grid-cols-4 gap-2 text-center bg-[#F4ECE0] dark:bg-[#24160E] border border-[#DFCEB8] dark:border-[#4D3423] rounded-xl p-2.5">
                  <div>
                    <span className="text-[11px] text-[#7D6652] dark:text-[#B9A48E] block">EU</span>
                    <span className="font-extrabold text-base text-[#5C2D12] dark:text-[#F9D896]">
                      {fmtDecimal(s2Match.eu, 1)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#7D6652] dark:text-[#B9A48E] block">UK</span>
                    <span className="font-bold">{fmtDecimal(s2Match.uk, 1)}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#7D6652] dark:text-[#B9A48E] block">US</span>
                    <span className="font-bold">{fmtDecimal(s2Match.us, 1)}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#7D6652] dark:text-[#B9A48E] block">طول پا</span>
                    <span className="font-bold">{fmtDecimal(s2Match.cm, 1)} cm</span>
                  </div>
                </div>
                {s2IsWide && (
                  <p className="text-xs text-[#5B3510] dark:text-[#F0C87D] bg-[#FCEAC6] dark:bg-[#2F2010] border border-[#E7BC6C] rounded-xl p-2.5">
                    عرض پا ({fmtDecimal(s2W, 1)} cm) بیشتر از حد معمول ({fmtDecimal(s2WideLimit, 1)} cm) است ←{' '}
                    <strong>یک سایز بزرگ‌تر</strong>
                    {s2NextRow ? ` (EU ${fmtDecimal(s2NextRow.eu, 1)})` : ''} پیشنهاد می‌شود تا پنجه فشار نبیند.
                  </p>
                )}
              </div>
            )}
          </OutputBox>

          <SizeWarning customText="رویه چرم طبیعی کمی جا باز می‌کند، اما چرم مصنوعی یا کفش با پنجه باریک باز نمی‌شود." />

          <CopyButton
            fullWidth
            label="کپی پیام سایز برای مشتری"
            text={
              s2Match
                ? `معادل سایز کفش (${s2Gender === 'men' ? 'مردانه' : s2Gender === 'women' ? 'زنانه' : 'بچگانه'}): EU ${fmtDecimal(s2Match.eu, 1)} | UK ${fmtDecimal(s2Match.uk, 1)} | US ${fmtDecimal(s2Match.us, 1)} | طول پا ${fmtDecimal(s2Match.cm, 1)} سانتی‌متر`
                : ''
            }
          />
        </ToolCard>
      )}

      {visibleIds.has('footguide') && canSee('footguide') && (
        <ToolCard
          id="footguide"
          title="راهنمای اندازه‌گیری پا برای مشتری"
          icon="📏"
          skin="cream"
          isFav={isFav('footguide')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onClear={() => {
            setFgLen('');
            setFgWidth('');
          }}
        >
          <div className="bg-[#FFFDF9] dark:bg-[#140C08] border border-[#E1D0BA] dark:border-[#493223] rounded-2xl p-3.5 text-xs text-[#4A3222] dark:text-[#DFCBB4] whitespace-pre-line leading-relaxed">
            {fgCustomerMsg}
          </div>
          <CopyButton text={fgCustomerMsg} label="کپی پیام راهنما برای مشتری" fullWidth />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-[#E6D8C5] dark:border-[#3E2A1D]">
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
              <FieldLabel>طول پا</FieldLabel>
              <InputBox
                data-k="len"
                unit="cm"
                value={fgLen}
                onChange={(e) => setFgLen(e.target.value)}
                placeholder="مثلاً ۲۶٫۵"
              />
            </div>
            <div>
              <FieldLabel>عرض پا (اختیاری)</FieldLabel>
              <InputBox
                data-k="wid"
                unit="cm"
                value={fgWidth}
                onChange={(e) => setFgWidth(e.target.value)}
                placeholder="مثلاً ۹٫۸"
              />
            </div>
          </div>

          <OutputBox>
            {fgErr ? (
              <p className="text-red-600 dark:text-red-400 text-xs font-semibold">{fgErr}</p>
            ) : !fgMatch ? (
              <p className="text-[#856E58] dark:text-[#B9A48E] text-xs">
                طول پای مشتری را وارد کنید تا سایز پیشنهادی نمایش داده شود.
              </p>
            ) : (
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-[#7D6652] dark:text-[#B9A48E]">سایز پیشنهادی:</span>
                  <span className="font-extrabold text-lg text-[#5C2D12] dark:text-[#F9D896]">
                    EU {fmtDecimal(fgMatch.eu, 1)} (طول {fmtDecimal(fgMatch.cm, 1)} cm)
                  </span>
                </div>
                {fgWide && (
                  <p className="text-xs text-[#92400E] dark:text-amber-300">
                    چون عرض پا پهن‌تر از معمول است، یک سایز بزرگ‌تر انتخاب کنید.
                  </p>
                )}
              </div>
            )}
          </OutputBox>
          <SizeWarning customText="بین دو سایز، همیشه سایز بزرگ‌تر را برای راحتی پنجه انتخاب کنید." />
        </ToolCard>
      )}

      {visibleIds.has('belt') && canSee('belt') && (
        <ToolCard
          id="belt"
          title="سایز کمربند"
          icon="🪢"
          skin="cream"
          isFav={isFav('belt')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onEditTable={() => onOpenTable('beltTbl')}
          onClear={() => setBeltVal('')}
        >
          <SegmentedToggle
            value={beltMode}
            onChange={(v) => setBeltMode(v as 'waist' | 'pant')}
            options={[
              { value: 'waist', label: 'دور کمر (cm)' },
              { value: 'pant', label: 'سایز شلوار (اینچ)' },
            ]}
          />
          <div>
            <FieldLabel>{beltMode === 'waist' ? 'دور کمر' : 'سایز شلوار'}</FieldLabel>
            <InputBox
              data-k="w"
              unit={beltMode === 'waist' ? 'cm' : 'اینچ'}
              value={beltVal}
              onChange={(e) => setBeltVal(e.target.value)}
              placeholder={beltMode === 'waist' ? 'مثلاً ۹۲' : 'مثلاً ۳۴'}
            />
          </div>

          <OutputBox>
            {beltErr ? (
              <p className="text-red-600 dark:text-red-400 text-xs font-semibold">{beltErr}</p>
            ) : !beltRes ? (
              <p className="text-[#856E58] dark:text-[#B9A48E] text-xs">عدد را وارد کنید.</p>
            ) : (
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <span className="text-[#7D6652] dark:text-[#B9A48E]">سایز کمربند پیشنهادی:</span>
                  </div>
                  <span className="font-extrabold text-xl text-[#5C2D12] dark:text-[#F9D896]">
                    سایز {toFaDigits(beltRes.beltSize)}
                  </span>
                </div>
                <div className="flex justify-between text-xs pt-1.5 border-t border-[#E6D8C5] dark:border-[#3E2A1D]">
                  <span className="text-[#7D6652] dark:text-[#B9A48E]">فاصله سگک تا سوراخ مرکزی:</span>
                  <span className="font-semibold">{beltRes.idealCenter}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-[#7D6652] dark:text-[#B9A48E]">معادل سایز شلوار:</span>
                  <span>{beltRes.pantSize}</span>
                </div>
                {beltRes.outOfRange && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300 pt-1">
                    این اندازه خارج از بازه جدول پیش‌فرض است؛ نزدیک‌ترین ردیف جدول نمایش داده شد.
                  </p>
                )}
              </div>
            )}
          </OutputBox>
          <CopyButton
            fullWidth
            label="کپی پیام برای مشتری"
            text={
              beltRes
                ? `سایز کمربند پیشنهادی: ${toFaDigits(beltRes.beltSize)} (فاصله تا سوراخ مرکزی: ${beltRes.idealCenter})`
                : ''
            }
          />
          <SizeWarning />
        </ToolCard>
      )}

      {visibleIds.has('glove') && canSee('glove') && (
        <ToolCard
          id="glove"
          title="سایز دستکش"
          icon="🧤"
          skin="cream"
          isFav={isFav('glove')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onEditTable={() => onOpenTable('gloveTbl')}
          onClear={() => setGloveVal('')}
        >
          <SegmentedToggle
            value={gloveMode}
            onChange={(v) => setGloveMode(v as 'palm' | 'finger')}
            options={[
              { value: 'palm', label: 'دور کف دست (cm)' },
              { value: 'finger', label: 'طول انگشت وسط (cm)' },
            ]}
          />
          <div>
            <FieldLabel>اندازه</FieldLabel>
            <InputBox
              data-k="g"
              unit="cm"
              value={gloveVal}
              onChange={(e) => setGloveVal(e.target.value)}
              placeholder={gloveMode === 'palm' ? 'مثلاً ۲۱' : 'مثلاً ۸٫۵'}
            />
          </div>

          <OutputBox>
            {gloveErr ? (
              <p className="text-red-600 dark:text-red-400 text-xs font-semibold">{gloveErr}</p>
            ) : !gloveMatch ? (
              <p className="text-[#856E58] dark:text-[#B9A48E] text-xs">عدد را وارد کنید.</p>
            ) : (
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-[#7D6652] dark:text-[#B9A48E]">سایز پیشنهادی:</span>
                  <span className="font-extrabold text-lg text-[#5C2D12] dark:text-[#F9D896]">
                    {gloveMatch.label} (عددی {gloveMatch.numSize})
                  </span>
                </div>
                <p className="text-xs text-[#6E553E] dark:text-[#C7B095]">
                  نکته چرم: دستکش چرم طبیعی بعد از چند بار استفاده کمی جا باز می‌کند و قالب دست می‌شود.
                </p>
              </div>
            )}
          </OutputBox>
          <CopyButton
            fullWidth
            label="کپی پیام برای مشتری"
            text={
              gloveMatch
                ? `سایز دستکش پیشنهادی: ${gloveMatch.label} (معادل عددی ${gloveMatch.numSize})`
                : ''
            }
          />
          <SizeWarning />
        </ToolCard>
      )}

      {visibleIds.has('bag') && canSee('bag') && (
        <ToolCard
          id="bag"
          title="ابعاد کیف و جا شدن لپ‌تاپ"
          icon="💼"
          skin="cream"
          isFav={isFav('bag')}
          onToggleFav={onToggleFav}
          onBack={onBack}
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
              <FieldLabel>طول کیف</FieldLabel>
              <InputBox unit="cm" value={bagL} onChange={(e) => setBagL(e.target.value)} placeholder="۳۸" />
            </div>
            <div>
              <FieldLabel>ارتفاع/عرض</FieldLabel>
              <InputBox unit="cm" value={bagW} onChange={(e) => setBagW(e.target.value)} placeholder="۲۷" />
            </div>
            <div>
              <FieldLabel>ضخامت</FieldLabel>
              <InputBox unit="cm" value={bagT} onChange={(e) => setBagT(e.target.value)} placeholder="۶" />
            </div>
          </div>
          <div>
            <FieldLabel>وسیله مورد نظر مشتری</FieldLabel>
            <SelectBox value={bagDevId} onChange={(e) => setBagDevId(e.target.value)}>
              {settings.bagDev.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({fmtDecimal(d.length, 1)} × {fmtDecimal(d.width, 1)} ×{' '}
                  {fmtDecimal(d.thickness, 1)} cm)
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
            {bagErr ? (
              <p className="text-red-600 dark:text-red-400 text-xs font-semibold">{bagErr}</p>
            ) : !bagReady ? (
              <p className="text-[#856E58] dark:text-[#B9A48E] text-xs">
                طول و عرض داخلی کیف را وارد کنید.
              </p>
            ) : (
              <div className="space-y-1.5 text-sm">
                <p className="font-extrabold text-[#5C2D12] dark:text-[#F9D896]">{bagStatus}</p>
                <p className="text-xs text-[#6E553E] dark:text-[#C7B095]">{bagDetail}</p>
                <p className="text-xs text-[#7D6652] dark:text-[#B9A48E]">
                  حداقل ۱ تا ۲ سانتی‌متر فضای حاشیه برای زیپ و انحنای چرم در نظر گرفته شده است.
                </p>
              </div>
            )}
          </OutputBox>
          <CopyButton
            fullWidth
            text={
              bagReady && selectedDev ? `${selectedDev.name} در این کیف: ${bagStatus}\n${bagDetail}` : ''
            }
          />
        </ToolCard>
      )}
    </div>
  );
};
