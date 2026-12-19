import React, { useEffect, useState } from 'react';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { SettingsState } from '../../data/defaults';
import {
  fmt,
  fmtDecimal,
  formatLiveAmount,
  numToWords,
  parseNum,
  roundPrecise,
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

interface CommonProps {
  settings: SettingsState;
  onUpdate: (patch: Partial<SettingsState>) => void;
  isFav: (id: string) => boolean;
  onToggleFav: (id: string) => void;
  onOpenTable: (key: EditableTableKey) => void;
  canSee: (id: string) => boolean;
  visibleIds: Set<string>;
  onBack?: () => void;
  onSendToDeposit?: (priceStr: string) => void;
  transferDepositTotal?: { value: string; nonce: number } | null;
}

export const PriceToolInner: React.FC<{
  settings: SettingsState;
  onUpdate: (patch: Partial<SettingsState>) => void;
  clearSignal?: number;
  onSendToDeposit?: (priceStr: string) => void;
}> = ({ settings, onUpdate, onSendToDeposit }) => {
  const [mode, setMode] = useState<'normal' | 'reverse'>('normal');
  const [buyStr, setBuyStr] = useState('');
  const [sellStr, setSellStr] = useState('');

  const buyCheck = validateNumInput(buyStr, { label: 'قیمت خرید', allowEmpty: true });
  const sellCheck = validateNumInput(sellStr, { label: 'قیمت فروش هدف', allowEmpty: true });
  const buy = parseNum(buyStr);
  const sellIn = parseNum(sellStr);
  const ex = Number.isFinite(settings.ex) ? Math.max(0, settings.ex) : 0;
  const mg = Number.isFinite(settings.mg) ? settings.mg : 0;
  const rd = Number.isFinite(settings.rd) ? settings.rd : 0;

  const invalidMg = mg < 0 || mg >= 95;

  let resultNode: React.ReactNode = (
    <p className="text-center text-xs sm:text-sm text-[#C7B095] py-2">
      مبلغ خرید را وارد کنید تا قیمت فروش محاسبه شود.
    </p>
  );
  let copyStr = '';
  let computedSellForTransfer = '';

  if (invalidMg) {
    resultNode = (
      <p className="text-red-300 font-semibold text-center">
        درصد سود باید کمتر از ۹۵٪ و غیرمنفی باشد.
      </p>
    );
  } else if (mode === 'normal') {
    if (buyStr.trim() !== '' && !buyCheck.ok) {
      resultNode = <p className="text-red-300 font-semibold text-center text-xs">{buyCheck.message}</p>;
    } else if (Number.isFinite(buy) && buy > 0) {
      const totalCost = roundPrecise(buy + ex, 2);
      const raw = totalCost / (1 - mg / 100);
      const finalPrice = rd > 0 ? Math.ceil(raw / rd) * rd : Math.round(raw);
      const profit = roundPrecise(finalPrice - totalCost, 2);
      const realMargin = finalPrice > 0 ? roundPrecise((profit / finalPrice) * 100, 2) : 0;
      copyStr = `قیمت فروش: ${fmt(finalPrice)} تومان`;
      computedSellForTransfer = String(finalPrice);

      resultNode = (
        <div className="space-y-3 text-center">
          <div>
            <span className="text-xs text-[#E7D0AF] block mb-1">قیمت فروش</span>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#F9D896] tracking-tight tabular-nums">
              {fmt(finalPrice)} <span className="text-sm font-semibold text-[#E8C894]">تومان</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-[#D9A24E]/30 text-xs">
            <div className="border-l border-[#D9A24E]/25 pl-2">
              <span className="text-[#C7B095] block">سود</span>
              <span className="font-bold text-sm text-[#F8EBD7]">{fmt(profit)} تومان</span>
            </div>
            <div>
              <span className="text-[#C7B095] block">درصد سود واقعی</span>
              <span className="font-bold text-sm text-[#F0C472]">{fmtDecimal(realMargin, 1)}٪</span>
            </div>
            <div>
              <span className="text-[#B59C82]">قیمت تمام‌شده: </span>
              <span className="text-[#EDE0CE]">{fmt(totalCost)}</span>
            </div>
            <div>
              <span className="text-[#B59C82]">پیش از رُند: </span>
              <span className="text-[#EDE0CE]">{fmt(Math.round(raw))}</span>
            </div>
          </div>
        </div>
      );
    }
  } else {
    if (sellStr.trim() !== '' && !sellCheck.ok) {
      resultNode = <p className="text-red-300 font-semibold text-center text-xs">{sellCheck.message}</p>;
    } else if (Number.isFinite(sellIn) && sellIn > 0) {
      const maxCost = roundPrecise(sellIn * (1 - mg / 100) - ex, 2);
      const profit = roundPrecise(sellIn * (mg / 100), 2);
      copyStr = `حداکثر قیمت خرید مجاز: ${fmt(Math.max(0, Math.floor(maxCost)))} تومان`;
      resultNode = (
        <div className="space-y-2 text-center">
          <span className="text-xs text-[#E7D0AF] block">حداکثر قیمت خرید مجاز</span>
          <div
            className={`text-2xl font-extrabold ${
              maxCost <= 0 ? 'text-red-300' : 'text-[#F9D896]'
            }`}
          >
            {maxCost <= 0 ? 'بصرفه نیست' : `${fmt(Math.floor(maxCost))} تومان`}
          </div>
          <div className="text-xs text-[#C7B095]">
            سود هدف از این فروش:{' '}
            <span className="font-bold text-[#FAF2E6]">{fmt(profit)} تومان</span>
          </div>
        </div>
      );
    }
  }

  return (
    <div className="space-y-3">
      <SegmentedToggle
        value={mode}
        onChange={(v) => setMode(v as 'normal' | 'reverse')}
        options={[
          { value: 'normal', label: 'خرید ← قیمت فروش' },
          { value: 'reverse', label: 'فروش ← سقف خرید' },
        ]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {mode === 'normal' ? (
          <div>
            <FieldLabel>قیمت خرید</FieldLabel>
            <InputBox
              data-k="buy"
              unit="تومان"
              value={buyStr}
              onChange={(e) => setBuyStr(formatLiveAmount(e.target.value))}
              placeholder="مثلاً ۲٬۵۰۰٬۰۰۰"
              error={buyStr.trim() !== '' && !buyCheck.ok}
            />
          </div>
        ) : (
          <div>
            <FieldLabel>قیمت فروش هدف</FieldLabel>
            <InputBox
              data-k="sell"
              unit="تومان"
              value={sellStr}
              onChange={(e) => setSellStr(formatLiveAmount(e.target.value))}
              placeholder="مثلاً ۳٬۱۸۷٬۵۰۰"
              error={sellStr.trim() !== '' && !sellCheck.ok}
            />
          </div>
        )}
        <div>
          <FieldLabel>هزینه اضافه</FieldLabel>
          <InputBox
            data-k="ex"
            unit="تومان"
            value={ex ? fmt(ex) : ''}
            onChange={(e) => {
              const v = parseNum(e.target.value);
              onUpdate({ ex: Number.isFinite(v) ? v : 0 });
            }}
            placeholder="۵۰٬۰۰۰"
          />
        </div>
        <div>
          <FieldLabel>درصد سود از فروش</FieldLabel>
          <InputBox
            data-k="mg"
            unit="%"
            value={mg ? String(mg) : ''}
            onChange={(e) => {
              const v = parseNum(e.target.value);
              onUpdate({ mg: Number.isFinite(v) ? Math.min(99, Math.max(0, v)) : 0 });
            }}
            placeholder="۲۵"
          />
        </div>
        <div>
          <FieldLabel>رُند کردن به</FieldLabel>
          <SelectBox
            data-k="rd"
            value={String(rd)}
            onChange={(e) => onUpdate({ rd: Number(e.target.value) || 0 })}
          >
            <option value="0">بدون رُند</option>
            <option value="1000">هزار تومان</option>
            <option value="10000">ده هزار تومان</option>
            <option value="50000">پنجاه هزار تومان</option>
          </SelectBox>
        </div>
      </div>

      <OutputBox>{resultNode}</OutputBox>

      <div className="space-y-2">
        <CopyButton text={copyStr} label="کپی قیمت" fullWidth />
        {onSendToDeposit && computedSellForTransfer && (
          <button
            type="button"
            onClick={() => onSendToDeposit(computedSellForTransfer)}
            className="w-full min-h-[40px] px-3 text-xs font-semibold bg-[#2E1D12] border border-[#6E4928] text-[#F2CA7B] rounded-xl hover:bg-[#3A2517] inline-flex items-center justify-center gap-1.5"
          >
            <span>ارسال مبلغ به ابزار بیعانه و قسط</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};

export const FinanceTools: React.FC<CommonProps> = ({
  settings,
  onUpdate,
  isFav,
  onToggleFav,
  onOpenTable,
  canSee,
  visibleIds,
  onBack,
  onSendToDeposit,
  transferDepositTotal,
}) => {
  const [priceResetKey, setPriceResetKey] = useState(0);
  const [batchText, setBatchText] = useState('');
  const [discPrice, setDiscPrice] = useState('');
  const [discPct, setDiscPct] = useState('');
  const [discCost, setDiscCost] = useState('');
  const [unitVal, setUnitVal] = useState('');
  const [unitDir, setUnitDir] = useState<'t2r' | 'r2t'>('t2r');
  const [bnplBuy, setBnplBuy] = useState('');
  const [bnplEx, setBnplEx] = useState('');
  const [bnplMg, setBnplMg] = useState('');
  const [bePrice, setBePrice] = useState('');
  const [beCost, setBeCost] = useState('');
  const [beDisc, setBeDisc] = useState('');
  const [orderItems, setOrderItems] = useState([
    { id: '1', name: 'کت چرم', buy: '', sell: '', qty: '1' },
  ]);
  const [orderShip, setOrderShip] = useState('');
  const [orderPack, setOrderPack] = useState('');
  const [orderFee, setOrderFee] = useState('');
  const [depTotal, setDepTotal] = useState('');
  const [depMode, setDepMode] = useState<'pct' | 'amt'>('pct');
  const [depVal, setDepVal] = useState('30');
  const [depCount, setDepCount] = useState('3');

  useEffect(() => {
    if (transferDepositTotal && transferDepositTotal.value) {
      setDepTotal(transferDepositTotal.value);
    }
  }, [transferDepositTotal]);

  const [wordsVal, setWordsVal] = useState('');
  const [wordsUnit, setWordsUnit] = useState<'toman' | 'rial'>('toman');

  // Batch
  const batchLines = batchText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const batchRows = batchLines.map((line) => {
    const parts = line.split(/[-–:،\t]+/);
    const name = parts.length > 1 ? parts.slice(0, -1).join(' ').trim() : 'محصول';
    const buyVal = parseNum(parts[parts.length - 1]);
    if (!Number.isFinite(buyVal) || buyVal <= 0 || settings.mg >= 95) {
      return { name, buyVal: NaN, sell: NaN, profit: NaN };
    }
    const cost = buyVal + settings.ex;
    const raw = cost / (1 - settings.mg / 100);
    const sell = settings.rd > 0 ? Math.ceil(raw / settings.rd) * settings.rd : Math.round(raw);
    return { name, buyVal, sell, profit: sell - cost };
  });
  const batchCopy = batchRows
    .filter((r) => Number.isFinite(r.sell))
    .map((r) => `${r.name}: ${fmt(r.sell)} تومان`)
    .join('\n');

  // Disc
  const discPriceCheck = validateNumInput(discPrice, { label: 'قیمت اصلی', allowEmpty: true });
  const discPctCheck = validateNumInput(discPct, {
    label: 'درصد تخفیف',
    allowEmpty: true,
    allowZero: true,
    min: 0,
    max: 100,
  });
  const discCostCheck = validateNumInput(discCost, {
    label: 'قیمت تمام‌شده',
    allowEmpty: true,
    allowZero: true,
  });
  const dP = parseNum(discPrice);
  const dPct = parseNum(discPct);
  const dCost = parseNum(discCost);
  const vat = Number.isFinite(settings.vat) ? Math.max(0, settings.vat) : 0;
  const discErrorMsg =
    (discPrice.trim() !== '' && !discPriceCheck.ok && discPriceCheck.message) ||
    (discPct.trim() !== '' && !discPctCheck.ok && discPctCheck.message) ||
    (discCost.trim() !== '' && !discCostCheck.ok && discCostCheck.message) ||
    '';
  const hasDisc = !discErrorMsg && Number.isFinite(dP) && dP > 0;
  const discRate = Number.isFinite(dPct) ? Math.min(100, Math.max(0, dPct)) : 0;
  const afterDisc = hasDisc ? roundPrecise(dP * (1 - discRate / 100), 2) : NaN;
  const discAmount = hasDisc ? roundPrecise(dP - afterDisc, 2) : NaN;
  const withVat = hasDisc ? roundPrecise(afterDisc * (1 + vat / 100), 2) : NaN;
  const profitAfterDisc =
    hasDisc && discCost.trim() !== '' && Number.isFinite(dCost)
      ? roundPrecise(afterDisc - dCost, 2)
      : NaN;

  // Unit
  const unitCheck = validateNumInput(unitVal, {
    label: 'مبلغ',
    allowEmpty: true,
    allowZero: true,
  });
  const uN = parseNum(unitVal);
  const uErr = unitVal.trim() !== '' && !unitCheck.ok ? unitCheck.message : '';
  const uRes =
    !uErr && unitVal.trim() !== '' && Number.isFinite(uN)
      ? unitDir === 't2r'
        ? roundPrecise(uN * 10, 2)
        : roundPrecise(uN / 10, 2)
      : NaN;

  // BNPL
  const bnplBuyCheck = validateNumInput(bnplBuy, { label: 'قیمت خرید', allowEmpty: true });
  const bnplMgCheck = validateNumInput(bnplMg, {
    label: 'سود هدف',
    allowEmpty: true,
    allowZero: true,
    min: 0,
    max: 94.9,
  });
  const bBuy = parseNum(bnplBuy);
  const bEx = bnplEx.trim() === '' ? settings.ex : parseNum(bnplEx);
  const bMg = bnplMg.trim() === '' ? settings.mg : parseNum(bnplMg);
  const bnplErr =
    (bnplBuy.trim() !== '' && !bnplBuyCheck.ok && bnplBuyCheck.message) ||
    (bnplMg.trim() !== '' && !bnplMgCheck.ok && bnplMgCheck.message) ||
    '';
  const bnplReady =
    !bnplErr && Number.isFinite(bBuy) && bBuy > 0 && Number.isFinite(bEx) && bEx >= 0 && Number.isFinite(bMg);

  // Breakeven
  const bePriceCheck = validateNumInput(bePrice, { label: 'قیمت فروش فعلی', allowEmpty: true });
  const beCostCheck = validateNumInput(beCost, {
    label: 'قیمت تمام‌شده',
    allowEmpty: true,
    allowZero: true,
  });
  const beDiscCheck = validateNumInput(beDisc, {
    label: 'تخفیف',
    allowEmpty: true,
    allowZero: true,
    min: 0,
    max: 99.9,
  });
  const pBe = parseNum(bePrice);
  const cBe = parseNum(beCost);
  const dBe = parseNum(beDisc);
  const beErr =
    (bePrice.trim() !== '' && !bePriceCheck.ok && bePriceCheck.message) ||
    (beCost.trim() !== '' && !beCostCheck.ok && beCostCheck.message) ||
    (beDisc.trim() !== '' && !beDiscCheck.ok && beDiscCheck.message) ||
    '';
  const beReady =
    !beErr &&
    Number.isFinite(pBe) &&
    pBe > 0 &&
    Number.isFinite(cBe) &&
    cBe >= 0 &&
    Number.isFinite(dBe);
  const m0 = beReady ? roundPrecise(pBe - cBe, 2) : NaN;
  const m1 = beReady ? roundPrecise(pBe * (1 - dBe / 100) - cBe, 2) : NaN;
  const beRatio = beReady && m1 > 0 && m0 > 0 ? roundPrecise(m0 / m1, 4) : NaN;

  // Order
  let ordSales = 0;
  let ordBuy = 0;
  let ordValidRows = 0;
  let ordHasInvalid = false;
  orderItems.forEach((it) => {
    const b = it.buy.trim() === '' ? 0 : parseNum(it.buy);
    const s = parseNum(it.sell);
    const q = parseNum(it.qty);
    if (
      (it.buy.trim() !== '' && (!Number.isFinite(b) || b < 0)) ||
      (it.sell.trim() !== '' && (!Number.isFinite(s) || s < 0)) ||
      (it.qty.trim() !== '' && (!Number.isFinite(q) || q <= 0))
    ) {
      ordHasInvalid = true;
    }
    if (Number.isFinite(s) && s >= 0 && Number.isFinite(q) && q > 0) {
      ordValidRows++;
      ordSales += s * q;
      ordBuy += (Number.isFinite(b) && b >= 0 ? b : 0) * q;
    }
  });
  const oShip = Math.max(0, parseNum(orderShip) || 0);
  const oPack = Math.max(0, parseNum(orderPack) || 0);
  const oFeePct = Math.max(0, parseNum(orderFee) || 0);
  const oFeeAmt = roundPrecise(ordSales * (oFeePct / 100), 2);
  const oTotalCost = roundPrecise(ordBuy + oShip + oPack + oFeeAmt, 2);
  const oNetProfit = roundPrecise(ordSales - oTotalCost, 2);
  const oMargin = ordSales > 0 ? roundPrecise((oNetProfit / ordSales) * 100, 2) : 0;

  // Deposit
  const depTotalCheck = validateNumInput(depTotal, { label: 'مبلغ کل سفارش', allowEmpty: true });
  const depValCheck = validateNumInput(depVal, {
    label: depMode === 'pct' ? 'درصد بیعانه' : 'مبلغ بیعانه',
    allowEmpty: true,
    allowZero: true,
    min: 0,
    max: depMode === 'pct' ? 100 : undefined,
  });
  const depCountCheck = validateNumInput(depCount, {
    label: 'تعداد قسط',
    allowEmpty: true,
    min: 1,
    max: 120,
  });
  const dpTotal = parseNum(depTotal);
  const dpVal = parseNum(depVal);
  const dpN = parseNum(depCount);
  const depErr =
    (depTotal.trim() !== '' && !depTotalCheck.ok && depTotalCheck.message) ||
    (depVal.trim() !== '' && !depValCheck.ok && depValCheck.message) ||
    (depCount.trim() !== '' && !depCountCheck.ok && depCountCheck.message) ||
    '';
  const dpReady = !depErr && Number.isFinite(dpTotal) && dpTotal > 0;
  const dpAmount = dpReady
    ? roundPrecise(
        depMode === 'pct'
          ? dpTotal * ((Number.isFinite(dpVal) ? dpVal : 0) / 100)
          : Number.isFinite(dpVal)
          ? Math.min(dpTotal, dpVal)
          : 0,
        2
      )
    : NaN;
  const dpRemain = dpReady ? roundPrecise(Math.max(0, dpTotal - dpAmount), 2) : NaN;
  const dpInstallment =
    dpReady && Number.isFinite(dpN) && dpN > 0 ? roundPrecise(dpRemain / dpN, 2) : NaN;
  const dpCopy = dpReady
    ? `مبلغ کل سفارش: ${fmt(dpTotal)} تومان\nبیعانه: ${fmt(dpAmount)} تومان\nباقی‌مانده: ${fmt(
        dpRemain
      )} تومان${
        Number.isFinite(dpInstallment) && dpN > 0
          ? `\nمبلغ هر قسط (${toFaDigits(dpN)} قسط): ${fmt(Math.round(dpInstallment))} تومان`
          : ''
      }`
    : '';

  // Words
  const wordsCheck = validateNumInput(wordsVal, {
    label: 'مبلغ عددی',
    allowEmpty: true,
    allowZero: true,
    max: 999999999999999,
  });
  const wNum = parseNum(wordsVal);
  const wErr = wordsVal.trim() !== '' && !wordsCheck.ok ? wordsCheck.message : '';
  const wToman =
    !wErr && wordsVal.trim() !== '' && Number.isFinite(wNum)
      ? wordsUnit === 'toman'
        ? Math.floor(wNum)
        : Math.floor(wNum / 10)
      : NaN;
  const wRial =
    !wErr && wordsVal.trim() !== '' && Number.isFinite(wNum)
      ? wordsUnit === 'rial'
        ? Math.floor(wNum)
        : Math.floor(wNum * 10)
      : NaN;

  return (
    <div className="grid grid-cols-1 gap-4">
      {visibleIds.has('price') && canSee('price') && (
        <ToolCard
          id="price"
          title="قیمت‌گذاری با سود"
          icon="🧮"
          skin="leather"
          isFav={isFav('price')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onClear={() => setPriceResetKey((k) => k + 1)}
        >
          <PriceToolInner
            key={priceResetKey}
            settings={settings}
            onUpdate={onUpdate}
            onSendToDeposit={onSendToDeposit}
          />
        </ToolCard>
      )}

      {visibleIds.has('batch') && canSee('batch') && (
        <ToolCard
          id="batch"
          title="قیمت‌گذاری گروهی"
          icon="📋"
          skin="leather"
          isFav={isFav('batch')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onClear={() => setBatchText('')}
        >
          <p className="text-xs text-[#C7B095]">
            هر خط به شکل «نام محصول - قیمت خرید» بنویسید. سود ({toFaDigits(settings.mg)}٪)، هزینه ({fmt(settings.ex)}) و رُند کردن از قیمت‌گذاری خوانده می‌شود.
          </p>
          <textarea
            data-k="batch"
            rows={4}
            value={batchText}
            onChange={(e) => setBatchText(e.target.value)}
            placeholder={'کت چرم بره - ۴٬۵۰۰٬۰۰۰\nکیف اداری گاوی - ۱٬۸۰۰٬۰۰۰\nکمربند - ۳۵۰٬۰۰۰'}
            className="w-full p-3 text-base bg-[#140C08] border border-[#4D3423] rounded-xl text-[#FAF2E6] placeholder:text-[#7E6753] focus:outline-none focus:ring-2 focus:ring-[#D99F45]/35"
          />
          <OutputBox>
            {batchRows.length === 0 ? (
              <p className="text-[#C7B095] text-xs">فهرست محصولات را در کادر بالا وارد کنید.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[#D9A24E]/30 text-[#C7B095] text-right">
                      <th className="py-2 pl-2 font-medium">محصول</th>
                      <th className="py-2 px-2 font-medium">خرید</th>
                      <th className="py-2 px-2 font-medium">قیمت فروش</th>
                      <th className="py-2 pr-2 font-medium">سود</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batchRows.map((r, i) => (
                      <tr key={i} className="border-b border-[#4D3423]/40 last:border-0">
                        <td className="py-2 pl-2 font-medium text-[#FAF2E6]">{r.name}</td>
                        <td className="py-2 px-2 text-[#D5C0A7]">
                          {Number.isFinite(r.buyVal) ? fmt(r.buyVal) : '—'}
                        </td>
                        <td className="py-2 px-2 font-bold text-[#F9D896]">
                          {Number.isFinite(r.sell) ? fmt(r.sell) : 'عدد نامعتبر'}
                        </td>
                        <td className="py-2 pr-2 text-emerald-300">
                          {Number.isFinite(r.profit) ? fmt(r.profit) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </OutputBox>
          <CopyButton text={batchCopy} label="کپی فهرست قیمت‌ها" fullWidth />
        </ToolCard>
      )}

      {visibleIds.has('disc') && canSee('disc') && (
        <ToolCard
          id="disc"
          title="تخفیف و ارزش افزوده"
          icon="🏷️"
          skin="leather"
          isFav={isFav('disc')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onClear={() => {
            setDiscPrice('');
            setDiscPct('');
            setDiscCost('');
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel>قیمت اصلی</FieldLabel>
              <InputBox
                data-k="p"
                unit="تومان"
                value={discPrice}
                onChange={(e) => setDiscPrice(formatLiveAmount(e.target.value))}
                placeholder="مثلاً ۳٬۰۰۰٬۰۰۰"
              />
            </div>
            <div>
              <FieldLabel>درصد تخفیف</FieldLabel>
              <InputBox
                data-k="d"
                unit="%"
                value={discPct}
                onChange={(e) => setDiscPct(e.target.value)}
                placeholder="مثلاً ۱۵"
              />
            </div>
            <div>
              <FieldLabel>ارزش افزوده</FieldLabel>
              <InputBox
                data-k="vat"
                unit="%"
                value={String(vat)}
                onChange={(e) => {
                  const v = parseNum(e.target.value);
                  onUpdate({ vat: Number.isFinite(v) ? Math.max(0, v) : 0 });
                }}
                placeholder="۱۰"
              />
            </div>
            <div>
              <FieldLabel>قیمت تمام‌شده (اختیاری)</FieldLabel>
              <InputBox
                data-k="cost"
                unit="تومان"
                value={discCost}
                onChange={(e) => setDiscCost(formatLiveAmount(e.target.value))}
                placeholder="برای محاسبه سود"
              />
            </div>
          </div>
          <OutputBox>
            {discErrorMsg ? (
              <p className="text-red-300 text-xs font-semibold">{discErrorMsg}</p>
            ) : !hasDisc ? (
              <p className="text-[#C7B095] text-xs">عدد را وارد کنید.</p>
            ) : (
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#C7B095]">مبلغ تخفیف:</span>
                  <span>{fmt(discAmount)} تومان</span>
                </div>
                <div className="flex justify-between font-bold text-base">
                  <span>قیمت پس از تخفیف:</span>
                  <span className="text-[#F9D896]">{fmt(afterDisc)} تومان</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#C7B095]">با ارزش افزوده ({toFaDigits(vat)}٪):</span>
                  <span className="font-bold">{fmt(withVat)} تومان</span>
                </div>
                {Number.isFinite(profitAfterDisc) && (
                  <div className="flex justify-between pt-2 border-t border-[#D9A24E]/30">
                    <span className="text-[#C7B095]">سود پس از تخفیف:</span>
                    <span
                      className={`font-bold ${
                        profitAfterDisc <= 0 ? 'text-red-300' : 'text-emerald-300'
                      }`}
                    >
                      {fmt(profitAfterDisc)} تومان
                    </span>
                  </div>
                )}
              </div>
            )}
          </OutputBox>
          <CopyButton
            fullWidth
            text={
              hasDisc
                ? `قیمت با تخفیف: ${fmt(afterDisc)} تومان\nبا ارزش افزوده: ${fmt(withVat)} تومان`
                : ''
            }
          />
        </ToolCard>
      )}

      {visibleIds.has('unit') && canSee('unit') && (
        <ToolCard
          id="unit"
          title="تومان ↔ ریال"
          icon="💱"
          skin="leather"
          isFav={isFav('unit')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onClear={() => setUnitVal('')}
        >
          <SegmentedToggle
            value={unitDir}
            onChange={(v) => setUnitDir(v as 't2r' | 'r2t')}
            options={[
              { value: 't2r', label: 'تومان به ریال (× ۱۰)' },
              { value: 'r2t', label: 'ریال به تومان (÷ ۱۰)' },
            ]}
          />
          <div>
            <FieldLabel>مبلغ ({unitDir === 't2r' ? 'تومان' : 'ریال'})</FieldLabel>
            <InputBox
              data-k="u"
              unit={unitDir === 't2r' ? 'تومان' : 'ریال'}
              value={unitVal}
              onChange={(e) => setUnitVal(formatLiveAmount(e.target.value))}
              placeholder="مثلاً ۲٬۵۰۰٬۰۰۰"
              error={Boolean(uErr)}
            />
          </div>
          <OutputBox>
            {uErr ? (
              <p className="text-red-300 text-xs font-semibold">{uErr}</p>
            ) : !Number.isFinite(uRes) ? (
              <p className="text-[#C7B095] text-xs">عدد را وارد کنید.</p>
            ) : (
              <div className="space-y-1.5 text-center">
                <div className="text-xl font-extrabold text-[#F9D896]">
                  {fmtDecimal(uRes, 2)} {unitDir === 't2r' ? 'ریال' : 'تومان'}
                </div>
                <div className="text-xs text-[#E7D0AF]">
                  {numToWords(uRes)} {unitDir === 't2r' ? 'ریال' : 'تومان'}
                </div>
              </div>
            )}
          </OutputBox>
          <CopyButton
            fullWidth
            text={
              Number.isFinite(uRes)
                ? `${fmt(uRes)} ${unitDir === 't2r' ? 'ریال' : 'تومان'}`
                : ''
            }
          />
        </ToolCard>
      )}

      {visibleIds.has('bnpl') && canSee('bnpl') && (
        <ToolCard
          id="bnpl"
          title="قیمت‌گذاری با کارمزد اقساط"
          icon="💳"
          skin="leather"
          isFav={isFav('bnpl')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onEditTable={() => onOpenTable('bnpl')}
          editLabel="مدیریت پلتفرم‌ها"
          onClear={() => {
            setBnplBuy('');
            setBnplEx('');
            setBnplMg('');
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <FieldLabel>قیمت خرید</FieldLabel>
              <InputBox
                data-k="buy"
                unit="تومان"
                value={bnplBuy}
                onChange={(e) => setBnplBuy(formatLiveAmount(e.target.value))}
                placeholder="مثلاً ۳٬۰۰۰٬۰۰۰"
              />
            </div>
            <div>
              <FieldLabel>هزینه اضافه</FieldLabel>
              <InputBox
                data-k="ex"
                unit="تومان"
                value={bnplEx}
                onChange={(e) => setBnplEx(formatLiveAmount(e.target.value))}
                placeholder={fmt(settings.ex)}
              />
            </div>
            <div>
              <FieldLabel>سود هدف</FieldLabel>
              <InputBox
                data-k="mg"
                unit="%"
                value={bnplMg}
                onChange={(e) => setBnplMg(e.target.value)}
                placeholder={toFaDigits(settings.mg)}
              />
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <p className="text-xs font-medium text-[#E7D4BD]">
              کارمزد هر پلتفرم (٪ — قابل ویرایش):
            </p>
            {settings.bnpl.map((p, idx) => (
              <div key={p.id} className="grid grid-cols-12 gap-2 items-center">
                <span className="col-span-5 text-sm font-medium text-[#FAF2E6]">{p.name}</span>
                <div className="col-span-7">
                  <InputBox
                    unit="%"
                    value={p.fee}
                    onChange={(e) => {
                      const next = [...settings.bnpl];
                      next[idx] = { ...p, fee: e.target.value };
                      onUpdate({ bnpl: next });
                    }}
                    placeholder="کارمزد ٪ (مثلاً ۱۰)"
                  />
                </div>
              </div>
            ))}
          </div>

          <OutputBox>
            {bnplErr ? (
              <p className="text-red-300 text-xs font-semibold">{bnplErr}</p>
            ) : !bnplReady ? (
              <p className="text-[#C7B095] text-xs">
                قیمت خرید را وارد کنید تا قیمت هر پلتفرم محاسبه شود.
              </p>
            ) : (
              <div className="space-y-2.5">
                {(() => {
                  const cost = bBuy + bEx;
                  const cashPrice = bMg < 95 ? cost / (1 - bMg / 100) : NaN;
                  return (
                    <>
                      <div className="text-xs text-[#C7B095] pb-1.5 border-b border-[#D9A24E]/30">
                        قیمت نقدی هدف:{' '}
                        <span className="font-semibold text-[#F9D896]">{fmt(cashPrice)} تومان</span>
                      </div>
                      {settings.bnpl.map((p) => {
                        const fee = parseNum(p.fee);
                        if (!Number.isFinite(fee)) {
                          return (
                            <div key={p.id} className="flex justify-between text-xs text-[#C7B095]">
                              <span>{p.name}:</span>
                              <span>درصد کارمزد را وارد کنید</span>
                            </div>
                          );
                        }
                        if (bMg + fee >= 95) {
                          return (
                            <div key={p.id} className="text-xs text-red-300">
                              {p.name}: مجموع سود و کارمزد باید کمتر از ۹۵٪ باشد.
                            </div>
                          );
                        }
                        const denom = 1 - bMg / 100 - fee / 100;
                        const rawP = cost / denom;
                        const targetP =
                          settings.rd > 0
                            ? Math.ceil(rawP / settings.rd) * settings.rd
                            : Math.round(rawP);
                        const actualProfitNoChange = cashPrice * (1 - fee / 100) - cost;
                        const actualPctNoChange =
                          cashPrice > 0 ? (actualProfitNoChange / cashPrice) * 100 : 0;

                        return (
                          <div
                            key={p.id}
                            className="p-3 bg-[#140C07]/90 border border-[#5C3D26] rounded-xl space-y-1 text-xs"
                          >
                            <div className="flex justify-between items-baseline">
                              <span className="font-semibold text-[#FAF2E6]">
                                {p.name} (کارمزد {toFaDigits(fee)}٪):
                              </span>
                              <span className="font-extrabold text-sm text-[#F9D896]">
                                {fmt(targetP)} تومان
                              </span>
                            </div>
                            <div className="text-[#C7B095] flex flex-wrap justify-between gap-1">
                              <span>مخرج فرمول: {fmtDecimal(denom, 2)}</span>
                              <span
                                className={
                                  actualProfitNoChange <= 0 ? 'text-red-300 font-medium' : ''
                                }
                              >
                                بدون تغییر قیمت ← سود واقعی: {fmt(actualProfitNoChange)} (
                                {fmtDecimal(actualPctNoChange, 1)}٪)
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </>
                  );
                })()}
              </div>
            )}
          </OutputBox>
        </ToolCard>
      )}

      {visibleIds.has('breakeven') && canSee('breakeven') && (
        <ToolCard
          id="breakeven"
          title="نقطه‌ی سربه‌سر تخفیف"
          icon="⚖️"
          skin="leather"
          isFav={isFav('breakeven')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onClear={() => {
            setBePrice('');
            setBeCost('');
            setBeDisc('');
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <FieldLabel>قیمت فروش فعلی</FieldLabel>
              <InputBox
                data-k="p"
                unit="تومان"
                value={bePrice}
                onChange={(e) => setBePrice(formatLiveAmount(e.target.value))}
                placeholder="۱٬۰۰۰٬۰۰۰"
              />
            </div>
            <div>
              <FieldLabel>قیمت تمام‌شده</FieldLabel>
              <InputBox
                data-k="c"
                unit="تومان"
                value={beCost}
                onChange={(e) => setBeCost(formatLiveAmount(e.target.value))}
                placeholder="۶۰۰٬۰۰۰"
              />
            </div>
            <div>
              <FieldLabel>تخفیف</FieldLabel>
              <InputBox
                data-k="d"
                unit="%"
                value={beDisc}
                onChange={(e) => setBeDisc(e.target.value)}
                placeholder="۱۵"
              />
            </div>
          </div>
          <OutputBox>
            {beErr ? (
              <p className="text-red-300 text-xs font-semibold">{beErr}</p>
            ) : !beReady ? (
              <p className="text-[#C7B095] text-xs">عدد را وارد کنید.</p>
            ) : m0 <= 0 ? (
              <p className="text-red-300 font-medium">حاشیه سود فعلی مثبت نیست.</p>
            ) : m1 <= 0 ? (
              <div className="space-y-1 text-red-300">
                <p className="font-bold">با این تخفیف زیان‌ده است!</p>
                <p className="text-xs">
                  حاشیه سود قبل: {fmt(m0)} تومان ← حاشیه سود بعد: {fmt(m1)} تومان
                </p>
              </div>
            ) : (
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#C7B095]">حاشیه سود قبل از تخفیف:</span>
                  <span>{fmt(m0)} تومان</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#C7B095]">حاشیه سود بعد از تخفیف:</span>
                  <span>{fmt(m1)} تومان</span>
                </div>
                <div className="pt-2 border-t border-[#D9A24E]/30 flex justify-between items-baseline">
                  <span className="font-medium">فروش لازم برای حفظ سود کل:</span>
                  <span className="font-extrabold text-[#F9D896]">
                    {fmtDecimal(beRatio, 2)} برابر ({fmtDecimal((beRatio - 1) * 100, 1)}٪ بیشتر)
                  </span>
                </div>
              </div>
            )}
          </OutputBox>
        </ToolCard>
      )}

      {visibleIds.has('order') && canSee('order') && (
        <ToolCard
          id="order"
          title="سود یک سفارش چندقلمی"
          icon="🧾"
          skin="leather"
          isFav={isFav('order')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onClear={() => {
            setOrderItems([{ id: '1', name: '', buy: '', sell: '', qty: '1' }]);
            setOrderShip('');
            setOrderPack('');
            setOrderFee('');
          }}
        >
          <div className="space-y-2">
            {orderItems.map((it, idx) => (
              <div key={it.id} className="grid grid-cols-12 gap-1.5 items-center">
                <input
                  value={it.name}
                  onChange={(e) => {
                    const next = [...orderItems];
                    next[idx] = { ...it, name: e.target.value };
                    setOrderItems(next);
                  }}
                  placeholder="نام کالا"
                  className="col-span-4 min-h-[42px] px-2 border border-[#4D3423] rounded-xl bg-[#140C08] text-[#FAF2E6] placeholder:text-[#7E6753]"
                />
                <input
                  value={it.buy}
                  onChange={(e) => {
                    const next = [...orderItems];
                    next[idx] = { ...it, buy: formatLiveAmount(e.target.value) };
                    setOrderItems(next);
                  }}
                  placeholder="خرید"
                  className="col-span-3 min-h-[42px] px-2 border border-[#4D3423] rounded-xl bg-[#140C08] text-[#FAF2E6] placeholder:text-[#7E6753] tabular-nums"
                />
                <input
                  value={it.sell}
                  onChange={(e) => {
                    const next = [...orderItems];
                    next[idx] = { ...it, sell: formatLiveAmount(e.target.value) };
                    setOrderItems(next);
                  }}
                  placeholder="فروش"
                  className="col-span-3 min-h-[42px] px-2 border border-[#4D3423] rounded-xl bg-[#140C08] text-[#FAF2E6] placeholder:text-[#7E6753] tabular-nums"
                />
                <input
                  value={it.qty}
                  onChange={(e) => {
                    const next = [...orderItems];
                    next[idx] = { ...it, qty: e.target.value };
                    setOrderItems(next);
                  }}
                  placeholder="تعداد"
                  className="col-span-1 min-h-[42px] px-1 text-center border border-[#4D3423] rounded-xl bg-[#140C08] text-[#FAF2E6] tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (orderItems.length > 1) {
                      setOrderItems(orderItems.filter((_, i) => i !== idx));
                    }
                  }}
                  className="col-span-1 min-h-[42px] text-red-400 flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setOrderItems([
                  ...orderItems,
                  { id: String(Date.now()), name: '', buy: '', sell: '', qty: '1' },
                ])
              }
              className="min-h-[38px] px-3 text-xs font-medium bg-[#2C1C12] border border-[#5B3D28] rounded-xl inline-flex items-center gap-1 text-[#E8BC70]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>افزودن قلم</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <FieldLabel>ارسال</FieldLabel>
              <InputBox value={orderShip} onChange={(e) => setOrderShip(formatLiveAmount(e.target.value))} placeholder="۰" />
            </div>
            <div>
              <FieldLabel>بسته‌بندی</FieldLabel>
              <InputBox value={orderPack} onChange={(e) => setOrderPack(formatLiveAmount(e.target.value))} placeholder="۰" />
            </div>
            <div>
              <FieldLabel>کارمزد (٪)</FieldLabel>
              <InputBox value={orderFee} onChange={(e) => setOrderFee(e.target.value)} placeholder="۰" />
            </div>
          </div>

          <OutputBox>
            {ordHasInvalid ? (
              <p className="text-red-300 text-xs font-semibold">
                مقادیر قیمت و تعداد باید عدد مثبت و معتبر باشند.
              </p>
            ) : ordValidRows === 0 ? (
              <p className="text-[#C7B095] text-xs">حداقل یک قلم با قیمت فروش وارد کنید.</p>
            ) : (
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#C7B095]">جمع فروش:</span>
                  <span>{fmt(ordSales)} تومان</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#C7B095]">جمع هزینه (کالا + جانبی + کارمزد):</span>
                  <span>{fmt(oTotalCost)} تومان</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#D9A24E]/30">
                  <span className="font-semibold">سود خالص سفارش:</span>
                  <span
                    className={`font-extrabold ${
                      oNetProfit <= 0 ? 'text-red-300' : 'text-[#F9D896]'
                    }`}
                  >
                    {fmt(oNetProfit)} تومان ({fmtDecimal(oMargin, 1)}٪)
                  </span>
                </div>
              </div>
            )}
          </OutputBox>
        </ToolCard>
      )}

      {visibleIds.has('deposit') && canSee('deposit') && (
        <ToolCard
          id="deposit"
          title="بیعانه و قسط"
          icon="💰"
          skin="leather"
          isFav={isFav('deposit')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onClear={() => {
            setDepTotal('');
            setDepVal('30');
            setDepCount('3');
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel>مبلغ کل سفارش</FieldLabel>
              <InputBox
                data-k="total"
                unit="تومان"
                value={depTotal}
                onChange={(e) => setDepTotal(formatLiveAmount(e.target.value))}
                placeholder="مثلاً ۶٬۰۰۰٬۰۰۰"
              />
            </div>
            <div>
              <FieldLabel>نوع بیعانه</FieldLabel>
              <SelectBox
                value={depMode}
                onChange={(e) => setDepMode(e.target.value as 'pct' | 'amt')}
              >
                <option value="pct">درصدی (٪)</option>
                <option value="amt">مبلغ ثابت (تومان)</option>
              </SelectBox>
            </div>
            <div>
              <FieldLabel>{depMode === 'pct' ? 'درصد بیعانه' : 'مبلغ بیعانه'}</FieldLabel>
              <InputBox
                data-k="dep"
                unit={depMode === 'pct' ? '%' : 'تومان'}
                value={depVal}
                onChange={(e) =>
                  setDepVal(depMode === 'amt' ? formatLiveAmount(e.target.value) : e.target.value)
                }
                placeholder={depMode === 'pct' ? '۳۰' : '۱٬۵۰۰٬۰۰۰'}
              />
            </div>
            <div>
              <FieldLabel>تعداد قسط</FieldLabel>
              <InputBox
                data-k="n"
                value={depCount}
                onChange={(e) => setDepCount(e.target.value)}
                placeholder="۳"
              />
            </div>
          </div>
          <OutputBox>
            {depErr ? (
              <p className="text-red-300 text-xs font-semibold">{depErr}</p>
            ) : !dpReady ? (
              <p className="text-[#C7B095] text-xs">مبلغ کل را وارد کنید.</p>
            ) : (
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#C7B095]">مبلغ بیعانه:</span>
                  <span className="font-semibold">{fmt(dpAmount)} تومان</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#C7B095]">باقی‌مانده هنگام ارسال:</span>
                  <span className="font-extrabold text-[#F9D896]">{fmt(dpRemain)} تومان</span>
                </div>
                {Number.isFinite(dpInstallment) && (
                  <div className="flex justify-between pt-2 border-t border-[#D9A24E]/30">
                    <span className="text-[#C7B095]">مبلغ هر قسط ({toFaDigits(dpN)} قسط):</span>
                    <span className="font-bold text-[#FAF2E6]">
                      {fmt(Math.round(dpInstallment))} تومان
                    </span>
                  </div>
                )}
              </div>
            )}
          </OutputBox>
          <CopyButton text={dpCopy} label="کپی متن برای مشتری" fullWidth />
        </ToolCard>
      )}

      {visibleIds.has('words') && canSee('words') && (
        <ToolCard
          id="words"
          title="مبلغ به حروف"
          icon="🔤"
          skin="leather"
          isFav={isFav('words')}
          onToggleFav={onToggleFav}
          onBack={onBack}
          onClear={() => setWordsVal('')}
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="sm:col-span-2">
              <FieldLabel>مبلغ عددی (تا ۱۵ رقم)</FieldLabel>
              <InputBox
                data-k="w"
                value={wordsVal}
                onChange={(e) => setWordsVal(formatLiveAmount(e.target.value))}
                placeholder="مثلاً ۲٬۵۰۰٬۰۰۰"
                error={Boolean(wErr)}
              />
            </div>
            <div>
              <FieldLabel>واحد ورودی</FieldLabel>
              <SelectBox
                value={wordsUnit}
                onChange={(e) => setWordsUnit(e.target.value as 'toman' | 'rial')}
              >
                <option value="toman">تومان</option>
                <option value="rial">ریال</option>
              </SelectBox>
            </div>
          </div>
          <OutputBox>
            {wErr ? (
              <p className="text-red-300 text-xs font-semibold">{wErr}</p>
            ) : !Number.isFinite(wToman) ? (
              <p className="text-[#C7B095] text-xs">عدد را وارد کنید.</p>
            ) : (
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-xs text-[#C7B095] block">به تومان:</span>
                  <p className="font-bold text-[#F9D896]">{numToWords(wToman)} تومان</p>
                </div>
                <div className="pt-2 border-t border-[#D9A24E]/30">
                  <span className="text-xs text-[#C7B095] block">به ریال:</span>
                  <p className="font-medium text-[#FAF2E6]">{numToWords(wRial)} ریال</p>
                </div>
              </div>
            )}
          </OutputBox>
          <CopyButton
            fullWidth
            text={
              Number.isFinite(wToman)
                ? `${numToWords(wToman)} تومان (${numToWords(wRial)} ریال)`
                : ''
            }
          />
        </ToolCard>
      )}
    </div>
  );
};
