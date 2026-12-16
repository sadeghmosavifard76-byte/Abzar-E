import React, { useEffect, useState } from 'react';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { SettingsState } from '../../data/defaults';
import { fmt, fmtDecimal, numToWords, parseNum, toFaDigits } from '../../utils/persian';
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

  const buy = parseNum(buyStr);
  const sellIn = parseNum(sellStr);
  const ex = Number.isFinite(settings.ex) ? settings.ex : 0;
  const mg = Number.isFinite(settings.mg) ? settings.mg : 0;
  const rd = Number.isFinite(settings.rd) ? settings.rd : 0;

  const invalidMg = mg < 0 || mg >= 95;

  let resultNode: React.ReactNode = <p className="text-[#78716C] dark:text-[#A8A29E]">عدد را وارد کنید.</p>;
  let copyStr = '';
  let computedSellForTransfer = '';

  if (invalidMg) {
    resultNode = (
      <p className="text-red-700 dark:text-red-400 font-medium">درصد سود باید کمتر از ۹۵٪ و غیرمنفی باشد.</p>
    );
  } else if (mode === 'normal') {
    if (Number.isFinite(buy) && buy > 0) {
      const totalCost = buy + ex;
      const raw = totalCost / (1 - mg / 100);
      const finalPrice = rd > 0 ? Math.ceil(raw / rd) * rd : Math.round(raw);
      const profit = finalPrice - totalCost;
      const realMargin = finalPrice > 0 ? (profit / finalPrice) * 100 : 0;
      copyStr = `قیمت فروش: ${fmt(finalPrice)} تومان`;
      computedSellForTransfer = String(finalPrice);

      resultNode = (
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs text-[#78716C] dark:text-[#A8A29E]">قیمت فروش پیشنهادی:</span>
            <span className="text-xl font-bold text-[#5C2D12] dark:text-[#E59866]">{fmt(finalPrice)} تومان</span>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E7E2DA] dark:border-[#2E2925] text-xs">
            <div>
              <span className="text-[#78716C] dark:text-[#A8A29E]">قیمت تمام‌شده: </span>
              <span className="font-semibold">{fmt(totalCost)}</span>
            </div>
            <div>
              <span className="text-[#78716C] dark:text-[#A8A29E]">سود خالص: </span>
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">{fmt(profit)}</span>
            </div>
            <div>
              <span className="text-[#78716C]">پیش از رُند: </span>
              <span>{fmt(Math.round(raw))}</span>
            </div>
            <div>
              <span className="text-[#78716C]">سود واقعی: </span>
              <span>{fmtDecimal(realMargin, 1)}٪</span>
            </div>
          </div>
        </div>
      );
    }
  } else {
    if (Number.isFinite(sellIn) && sellIn > 0) {
      const maxCost = sellIn * (1 - mg / 100) - ex;
      const profit = sellIn * (mg / 100);
      copyStr = `حداکثر قیمت خرید مجاز: ${fmt(Math.max(0, Math.floor(maxCost)))} تومان`;
      resultNode = (
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs text-[#78716C]">حداکثر قیمت خرید مجاز:</span>
            <span
              className={`text-xl font-bold ${
                maxCost <= 0 ? 'text-red-700' : 'text-[#5C2D12]'
              }`}
            >
              {maxCost <= 0 ? 'بصرفه نیست' : `${fmt(Math.floor(maxCost))} تومان`}
            </span>
          </div>
          <div className="text-xs text-[#78716C]">
            سود هدف از این فروش: <span className="font-semibold text-[#1C1917]">{fmt(profit)} تومان</span>
          </div>
        </div>
      );
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-1 bg-[#FAF8F5] dark:bg-[#141210] p-1 rounded-lg border border-[#E7E2DA] dark:border-[#2E2925]">
        <button
          type="button"
          onClick={() => setMode('normal')}
          className={`flex-1 min-h-[40px] text-xs sm:text-sm font-medium rounded-md transition-colors ${
            mode === 'normal'
              ? 'bg-white dark:bg-[#26221F] text-[#1C1917] dark:text-[#F5F2EC] shadow-xs'
              : 'text-[#78716C] dark:text-[#A8A29E]'
          }`}
        >
          خرید ← قیمت فروش
        </button>
        <button
          type="button"
          onClick={() => setMode('reverse')}
          className={`flex-1 min-h-[40px] text-xs sm:text-sm font-medium rounded-md transition-colors ${
            mode === 'reverse'
              ? 'bg-white dark:bg-[#26221F] text-[#1C1917] dark:text-[#F5F2EC] shadow-xs'
              : 'text-[#78716C] dark:text-[#A8A29E]'
          }`}
        >
          فروش ← سقف خرید (برعکس)
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {mode === 'normal' ? (
          <div>
            <FieldLabel>قیمت خرید (تومان)</FieldLabel>
            <InputBox
              data-k="buy"
              value={buyStr}
              onChange={(e) => setBuyStr(e.target.value)}
              placeholder="مثلاً ۲٬۰۰۰٬۰۰۰"
            />
          </div>
        ) : (
          <div>
            <FieldLabel>قیمت فروش هدف (تومان)</FieldLabel>
            <InputBox
              data-k="sell"
              value={sellStr}
              onChange={(e) => setSellStr(e.target.value)}
              placeholder="مثلاً ۲٬۸۰۰٬۰۰۰"
            />
          </div>
        )}
        <div>
          <FieldLabel>هزینه اضافه (تومان)</FieldLabel>
          <InputBox
            data-k="ex"
            value={ex ? String(ex) : ''}
            onChange={(e) => {
              const v = parseNum(e.target.value);
              onUpdate({ ex: Number.isFinite(v) ? v : 0 });
            }}
            placeholder="۰"
          />
        </div>
        <div>
          <FieldLabel>درصد سود از فروش (٪)</FieldLabel>
          <InputBox
            data-k="mg"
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
            <option value="1000">۱٬۰۰۰ تومان</option>
            <option value="10000">۱۰٬۰۰۰ تومان</option>
            <option value="50000">۵۰٬۰۰۰ تومان</option>
          </SelectBox>
        </div>
      </div>

      <OutputBox>{resultNode}</OutputBox>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <CopyButton text={copyStr} label="کپی قیمت" />
          {onSendToDeposit && computedSellForTransfer && (
            <button
              type="button"
              onClick={() => onSendToDeposit(computedSellForTransfer)}
              className="min-h-[42px] px-3 text-xs font-medium bg-[#7C3F1D] text-white rounded-lg hover:bg-[#5C2D12] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>ارسال به بیعانه و قسط</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        {(buyStr || sellStr) && (
          <button
            type="button"
            onClick={() => {
              setBuyStr('');
              setSellStr('');
            }}
            className="text-xs text-[#78716C] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F5F2EC] underline"
          >
            پاک‌کردن مبلغ ورودی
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
  onSendToDeposit,
  transferDepositTotal,
}) => {
  // Price state key for reset
  const [priceResetKey, setPriceResetKey] = useState(0);

  // Batch state
  const [batchText, setBatchText] = useState('');

  // Disc state
  const [discPrice, setDiscPrice] = useState('');
  const [discPct, setDiscPct] = useState('');
  const [discCost, setDiscCost] = useState('');

  // Unit state
  const [unitVal, setUnitVal] = useState('');
  const [unitDir, setUnitDir] = useState<'t2r' | 'r2t'>('t2r');

  // BNPL state
  const [bnplBuy, setBnplBuy] = useState('');
  const [bnplEx, setBnplEx] = useState('');
  const [bnplMg, setBnplMg] = useState('');

  // Breakeven state
  const [bePrice, setBePrice] = useState('');
  const [beCost, setBeCost] = useState('');
  const [beDisc, setBeDisc] = useState('');

  // Order profit state
  const [orderItems, setOrderItems] = useState([
    { id: '1', name: 'کت چرم', buy: '', sell: '', qty: '1' },
  ]);
  const [orderShip, setOrderShip] = useState('');
  const [orderPack, setOrderPack] = useState('');
  const [orderFee, setOrderFee] = useState('');

  // Deposit state
  const [depTotal, setDepTotal] = useState('');
  const [depMode, setDepMode] = useState<'pct' | 'amt'>('pct');
  const [depVal, setDepVal] = useState('30');
  const [depCount, setDepCount] = useState('3');

  useEffect(() => {
    if (transferDepositTotal && transferDepositTotal.value) {
      setDepTotal(transferDepositTotal.value);
    }
  }, [transferDepositTotal]);

  // Words state
  const [wordsVal, setWordsVal] = useState('');
  const [wordsUnit, setWordsUnit] = useState<'toman' | 'rial'>('toman');

  // --- Computations ---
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
  const dP = parseNum(discPrice);
  const dPct = parseNum(discPct);
  const dCost = parseNum(discCost);
  const vat = Number.isFinite(settings.vat) ? settings.vat : 0;
  const hasDisc = Number.isFinite(dP) && dP > 0;
  const discRate = Number.isFinite(dPct) ? Math.min(100, Math.max(0, dPct)) : 0;
  const afterDisc = hasDisc ? dP * (1 - discRate / 100) : NaN;
  const discAmount = hasDisc ? dP - afterDisc : NaN;
  const withVat = hasDisc ? afterDisc * (1 + vat / 100) : NaN;
  const profitAfterDisc = hasDisc && Number.isFinite(dCost) ? afterDisc - dCost : NaN;

  // Unit
  const uN = parseNum(unitVal);
  const uRes = Number.isFinite(uN) ? (unitDir === 't2r' ? uN * 10 : uN / 10) : NaN;

  // BNPL
  const bBuy = parseNum(bnplBuy);
  const bEx = bnplEx.trim() === '' ? settings.ex : parseNum(bnplEx);
  const bMg = bnplMg.trim() === '' ? settings.mg : parseNum(bnplMg);
  const bnplReady =
    Number.isFinite(bBuy) && bBuy > 0 && Number.isFinite(bEx) && Number.isFinite(bMg);

  // Breakeven
  const pBe = parseNum(bePrice);
  const cBe = parseNum(beCost);
  const dBe = parseNum(beDisc);
  const beReady =
    Number.isFinite(pBe) && pBe > 0 && Number.isFinite(cBe) && cBe >= 0 && Number.isFinite(dBe);
  const m0 = beReady ? pBe - cBe : NaN;
  const m1 = beReady ? pBe * (1 - dBe / 100) - cBe : NaN;
  const beRatio = beReady && m1 > 0 && m0 > 0 ? m0 / m1 : NaN;

  // Order
  let ordSales = 0;
  let ordBuy = 0;
  let ordValidRows = 0;
  orderItems.forEach((it) => {
    const b = parseNum(it.buy);
    const s = parseNum(it.sell);
    const q = parseNum(it.qty);
    if (Number.isFinite(s) && Number.isFinite(q) && q > 0) {
      ordValidRows++;
      ordSales += s * q;
      ordBuy += (Number.isFinite(b) ? b : 0) * q;
    }
  });
  const oShip = parseNum(orderShip) || 0;
  const oPack = parseNum(orderPack) || 0;
  const oFeePct = parseNum(orderFee) || 0;
  const oFeeAmt = ordSales * (oFeePct / 100);
  const oTotalCost = ordBuy + oShip + oPack + oFeeAmt;
  const oNetProfit = ordSales - oTotalCost;
  const oMargin = ordSales > 0 ? (oNetProfit / ordSales) * 100 : 0;

  // Deposit
  const dpTotal = parseNum(depTotal);
  const dpVal = parseNum(depVal);
  const dpN = parseNum(depCount);
  const dpReady = Number.isFinite(dpTotal) && dpTotal > 0;
  const dpAmount = dpReady
    ? depMode === 'pct'
      ? dpTotal * ((Number.isFinite(dpVal) ? dpVal : 0) / 100)
      : Number.isFinite(dpVal)
      ? dpVal
      : 0
    : NaN;
  const dpRemain = dpReady ? Math.max(0, dpTotal - dpAmount) : NaN;
  const dpInstallment =
    dpReady && Number.isFinite(dpN) && dpN > 0 ? dpRemain / dpN : NaN;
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
  const wNum = parseNum(wordsVal);
  const wToman = Number.isFinite(wNum)
    ? wordsUnit === 'toman'
      ? Math.floor(wNum)
      : Math.floor(wNum / 10)
    : NaN;
  const wRial = Number.isFinite(wNum)
    ? wordsUnit === 'rial'
      ? Math.floor(wNum)
      : Math.floor(wNum * 10)
    : NaN;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {visibleIds.has('price') && canSee('price') && (
        <ToolCard
          id="price"
          title="قیمت‌گذاری با سود از قیمت فروش"
          icon="🧮"
          wide
          isFav={isFav('price')}
          onToggleFav={onToggleFav}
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
          wide
          isFav={isFav('batch')}
          onToggleFav={onToggleFav}
          onClear={() => setBatchText('')}
        >
          <p className="text-xs text-[#78716C]">
            هر خط به شکل «نام محصول - قیمت خرید» بنویسید. درصد سود ({toFaDigits(settings.mg)}٪)، هزینه اضافه ({fmt(settings.ex)}) و رُند کردن از ابزار قیمت‌گذاری خوانده می‌شود.
          </p>
          <textarea
            data-k="batch"
            rows={4}
            value={batchText}
            onChange={(e) => setBatchText(e.target.value)}
            placeholder={'کت چرم بره - ۴٬۵۰۰٬۰۰۰\nکیف اداری گاوی - ۱٬۸۰۰٬۰۰۰\nکمربند - ۳۵۰٬۰۰۰'}
            className="w-full p-3 text-base bg-[#FAF8F5] dark:bg-[#141210] border border-[#E7E2DA] dark:border-[#3A332E] rounded-lg text-[#1C1917] dark:text-[#F5F2EC] focus:outline-none focus:ring-2 focus:ring-[#7C3F1D]/25"
          />
          <OutputBox>
            {batchRows.length === 0 ? (
              <p className="text-[#78716C]">فهرست محصولات را در کادر بالا وارد کنید.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[#E7E2DA] text-[#78716C] text-right">
                      <th className="py-2 pl-2 font-medium">محصول</th>
                      <th className="py-2 px-2 font-medium">خرید</th>
                      <th className="py-2 px-2 font-medium">قیمت فروش</th>
                      <th className="py-2 pr-2 font-medium">سود</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batchRows.map((r, i) => (
                      <tr key={i} className="border-b border-[#F1EDE6] last:border-0">
                        <td className="py-2 pl-2 font-medium">{r.name}</td>
                        <td className="py-2 px-2">{Number.isFinite(r.buyVal) ? fmt(r.buyVal) : '—'}</td>
                        <td className="py-2 px-2 font-bold text-[#5C2D12]">
                          {Number.isFinite(r.sell) ? fmt(r.sell) : 'عدد نامعتبر'}
                        </td>
                        <td className="py-2 pr-2 text-emerald-700">
                          {Number.isFinite(r.profit) ? fmt(r.profit) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </OutputBox>
          <div>
            <CopyButton text={batchCopy} label="کپی فهرست قیمت‌ها" />
          </div>
        </ToolCard>
      )}

      {visibleIds.has('disc') && canSee('disc') && (
        <ToolCard
          id="disc"
          title="تخفیف و ارزش افزوده"
          icon="🏷️"
          isFav={isFav('disc')}
          onToggleFav={onToggleFav}
          onClear={() => {
            setDiscPrice('');
            setDiscPct('');
            setDiscCost('');
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel>قیمت اصلی (تومان)</FieldLabel>
              <InputBox
                data-k="p"
                value={discPrice}
                onChange={(e) => setDiscPrice(e.target.value)}
                placeholder="مثلاً ۳٬۰۰۰٬۰۰۰"
              />
            </div>
            <div>
              <FieldLabel>درصد تخفیف (٪)</FieldLabel>
              <InputBox
                data-k="d"
                value={discPct}
                onChange={(e) => setDiscPct(e.target.value)}
                placeholder="مثلاً ۱۵"
              />
            </div>
            <div>
              <FieldLabel>ارزش افزوده (٪)</FieldLabel>
              <InputBox
                data-k="vat"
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
                value={discCost}
                onChange={(e) => setDiscCost(e.target.value)}
                placeholder="برای محاسبه سود"
              />
            </div>
          </div>
          <OutputBox>
            {!hasDisc ? (
              <p className="text-[#78716C]">عدد را وارد کنید.</p>
            ) : (
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#78716C]">مبلغ تخفیف:</span>
                  <span>{fmt(discAmount)} تومان</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span>قیمت پس از تخفیف:</span>
                  <span className="text-[#5C2D12]">{fmt(afterDisc)} تومان</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#78716C]">با ارزش افزوده ({toFaDigits(vat)}٪):</span>
                  <span className="font-bold">{fmt(withVat)} تومان</span>
                </div>
                {Number.isFinite(profitAfterDisc) && (
                  <div className="flex justify-between pt-1.5 border-t border-[#E7E2DA]">
                    <span className="text-[#78716C]">سود پس از تخفیف:</span>
                    <span
                      className={`font-bold ${
                        profitAfterDisc <= 0 ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {fmt(profitAfterDisc)} تومان
                    </span>
                  </div>
                )}
              </div>
            )}
          </OutputBox>
          <div>
            <CopyButton
              text={
                hasDisc
                  ? `قیمت با تخفیف: ${fmt(afterDisc)} تومان\nبا ارزش افزوده: ${fmt(withVat)} تومان`
                  : ''
              }
            />
          </div>
        </ToolCard>
      )}

      {visibleIds.has('unit') && canSee('unit') && (
        <ToolCard
          id="unit"
          title="تومان ↔ ریال"
          icon="💱"
          isFav={isFav('unit')}
          onToggleFav={onToggleFav}
          onClear={() => setUnitVal('')}
        >
          <div className="flex gap-1 bg-[#FAF8F5] dark:bg-[#141210] p-1 rounded-lg border border-[#E7E2DA] dark:border-[#2E2925]">
            <button
              type="button"
              onClick={() => setUnitDir('t2r')}
              className={`flex-1 min-h-[40px] text-xs font-medium rounded-md ${
                unitDir === 't2r'
                  ? 'bg-white dark:bg-[#26221F] text-[#1C1917] dark:text-[#F5F2EC] shadow-xs'
                  : 'text-[#78716C] dark:text-[#A8A29E]'
              }`}
            >
              تومان به ریال (× ۱۰)
            </button>
            <button
              type="button"
              onClick={() => setUnitDir('r2t')}
              className={`flex-1 min-h-[40px] text-xs font-medium rounded-md ${
                unitDir === 'r2t'
                  ? 'bg-white dark:bg-[#26221F] text-[#1C1917] dark:text-[#F5F2EC] shadow-xs'
                  : 'text-[#78716C] dark:text-[#A8A29E]'
              }`}
            >
              ریال به تومان (÷ ۱۰)
            </button>
          </div>
          <div>
            <FieldLabel>مبلغ ({unitDir === 't2r' ? 'تومان' : 'ریال'})</FieldLabel>
            <InputBox
              data-k="u"
              value={unitVal}
              onChange={(e) => setUnitVal(e.target.value)}
              placeholder="مثلاً ۲٬۵۰۰٬۰۰۰"
            />
          </div>
          <OutputBox>
            {!Number.isFinite(uRes) ? (
              <p className="text-[#78716C]">عدد را وارد کنید.</p>
            ) : (
              <div className="space-y-1.5">
                <div className="text-lg font-bold text-[#5C2D12]">
                  {fmt(uRes)} {unitDir === 't2r' ? 'ریال' : 'تومان'}
                </div>
                <div className="text-xs text-[#57534E]">
                  {numToWords(uRes)} {unitDir === 't2r' ? 'ریال' : 'تومان'}
                </div>
              </div>
            )}
          </OutputBox>
          <div>
            <CopyButton
              text={
                Number.isFinite(uRes)
                  ? `${fmt(uRes)} ${unitDir === 't2r' ? 'ریال' : 'تومان'}`
                  : ''
              }
            />
          </div>
        </ToolCard>
      )}

      {visibleIds.has('bnpl') && canSee('bnpl') && (
        <ToolCard
          id="bnpl"
          title="قیمت‌گذاری با کارمزد اقساط"
          icon="💳"
          isFav={isFav('bnpl')}
          onToggleFav={onToggleFav}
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
              <FieldLabel>قیمت خرید (تومان)</FieldLabel>
              <InputBox
                data-k="buy"
                value={bnplBuy}
                onChange={(e) => setBnplBuy(e.target.value)}
                placeholder="مثلاً ۳٬۰۰۰٬۰۰۰"
              />
            </div>
            <div>
              <FieldLabel>هزینه اضافه</FieldLabel>
              <InputBox
                data-k="ex"
                value={bnplEx}
                onChange={(e) => setBnplEx(e.target.value)}
                placeholder={fmt(settings.ex)}
              />
            </div>
            <div>
              <FieldLabel>سود هدف (٪)</FieldLabel>
              <InputBox
                data-k="mg"
                value={bnplMg}
                onChange={(e) => setBnplMg(e.target.value)}
                placeholder={toFaDigits(settings.mg)}
              />
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <p className="text-xs font-medium text-[#57534E]">
              کارمزد هر پلتفرم (٪ — قابل ویرایش):
            </p>
            {settings.bnpl.map((p, idx) => (
              <div key={p.id} className="grid grid-cols-12 gap-2 items-center">
                <span className="col-span-5 text-sm font-medium text-[#1C1917]">{p.name}</span>
                <div className="col-span-7">
                  <InputBox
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
            {!bnplReady ? (
              <p className="text-[#78716C]">قیمت خرید را وارد کنید تا قیمت هر پلتفرم محاسبه شود.</p>
            ) : (
              <div className="space-y-2.5">
                {(() => {
                  const cost = bBuy + bEx;
                  const cashPrice = bMg < 95 ? cost / (1 - bMg / 100) : NaN;
                  return (
                    <>
                      <div className="text-xs text-[#78716C] pb-1.5 border-b border-[#E7E2DA]">
                        قیمت نقدی هدف: <span className="font-semibold text-[#1C1917]">{fmt(cashPrice)} تومان</span>
                      </div>
                      {settings.bnpl.map((p) => {
                        const fee = parseNum(p.fee);
                        if (!Number.isFinite(fee)) {
                          return (
                            <div key={p.id} className="flex justify-between text-xs text-[#78716C]">
                              <span>{p.name}:</span>
                              <span>درصد کارمزد را وارد کنید</span>
                            </div>
                          );
                        }
                        if (bMg + fee >= 95) {
                          return (
                            <div key={p.id} className="text-xs text-red-700">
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
                            className="p-2.5 bg-white dark:bg-[#1C1917] border border-[#E7E2DA] dark:border-[#2E2925] rounded-lg space-y-1 text-xs"
                          >
                            <div className="flex justify-between items-baseline">
                              <span className="font-semibold text-[#1C1917] dark:text-[#F5F2EC]">
                                {p.name} (کارمزد {toFaDigits(fee)}٪):
                              </span>
                              <span className="font-bold text-sm text-[#5C2D12] dark:text-[#E59866]">
                                {fmt(targetP)} تومان
                              </span>
                            </div>
                            <div className="text-[#78716C] flex flex-wrap justify-between gap-1">
                              <span>مخرج فرمول: {fmtDecimal(denom, 2)}</span>
                              <span
                                className={
                                  actualProfitNoChange <= 0 ? 'text-red-700 font-medium' : ''
                                }
                              >
                                بدون تغییر قیمت ← سود واقعی: {fmt(actualProfitNoChange)} ({fmtDecimal(actualPctNoChange, 1)}٪)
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
          isFav={isFav('breakeven')}
          onToggleFav={onToggleFav}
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
                value={bePrice}
                onChange={(e) => setBePrice(e.target.value)}
                placeholder="۱٬۰۰۰٬۰۰۰"
              />
            </div>
            <div>
              <FieldLabel>قیمت تمام‌شده</FieldLabel>
              <InputBox
                data-k="c"
                value={beCost}
                onChange={(e) => setBeCost(e.target.value)}
                placeholder="۶۰۰٬۰۰۰"
              />
            </div>
            <div>
              <FieldLabel>تخفیف (٪)</FieldLabel>
              <InputBox
                data-k="d"
                value={beDisc}
                onChange={(e) => setBeDisc(e.target.value)}
                placeholder="۱۵"
              />
            </div>
          </div>
          <OutputBox>
            {!beReady ? (
              <p className="text-[#78716C]">عدد را وارد کنید.</p>
            ) : m0 <= 0 ? (
              <p className="text-red-700 font-medium">حاشیه سود فعلی مثبت نیست.</p>
            ) : m1 <= 0 ? (
              <div className="space-y-1 text-red-700">
                <p className="font-bold">با این تخفیف زیان‌ده است!</p>
                <p className="text-xs">
                  حاشیه سود قبل: {fmt(m0)} تومان ← حاشیه سود بعد: {fmt(m1)} تومان
                </p>
              </div>
            ) : (
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#78716C]">حاشیه سود قبل از تخفیف:</span>
                  <span>{fmt(m0)} تومان</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#78716C]">حاشیه سود بعد از تخفیف:</span>
                  <span>{fmt(m1)} تومان</span>
                </div>
                <div className="pt-2 border-t border-[#E7E2DA] flex justify-between items-baseline">
                  <span className="font-medium">فروش لازم برای حفظ سود کل:</span>
                  <span className="font-bold text-[#5C2D12]">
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
          isFav={isFav('order')}
          onToggleFav={onToggleFav}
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
                  className="col-span-4 min-h-[42px] px-2 border border-[#E7E2DA] dark:border-[#3A332E] rounded-lg bg-[#FAF8F5] dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F2EC]"
                />
                <input
                  value={it.buy}
                  onChange={(e) => {
                    const next = [...orderItems];
                    next[idx] = { ...it, buy: e.target.value };
                    setOrderItems(next);
                  }}
                  placeholder="خرید"
                  className="col-span-3 min-h-[42px] px-2 border border-[#E7E2DA] dark:border-[#3A332E] rounded-lg bg-[#FAF8F5] dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F2EC] tabular-nums"
                />
                <input
                  value={it.sell}
                  onChange={(e) => {
                    const next = [...orderItems];
                    next[idx] = { ...it, sell: e.target.value };
                    setOrderItems(next);
                  }}
                  placeholder="فروش"
                  className="col-span-3 min-h-[42px] px-2 border border-[#E7E2DA] dark:border-[#3A332E] rounded-lg bg-[#FAF8F5] dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F2EC] tabular-nums"
                />
                <input
                  value={it.qty}
                  onChange={(e) => {
                    const next = [...orderItems];
                    next[idx] = { ...it, qty: e.target.value };
                    setOrderItems(next);
                  }}
                  placeholder="تعداد"
                  className="col-span-1 min-h-[42px] px-1 text-center border border-[#E7E2DA] dark:border-[#3A332E] rounded-lg bg-[#FAF8F5] dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F2EC] tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (orderItems.length > 1) {
                      setOrderItems(orderItems.filter((_, i) => i !== idx));
                    }
                  }}
                  className="col-span-1 min-h-[42px] text-red-600 dark:text-red-400 flex items-center justify-center"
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
              className="min-h-[38px] px-3 text-xs font-medium bg-[#FAF8F5] dark:bg-[#26221F] border border-[#E7E2DA] dark:border-[#3A332E] rounded-lg inline-flex items-center gap-1 text-[#5C2D12] dark:text-[#E59866]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>افزودن قلم</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <FieldLabel>هزینه ارسال</FieldLabel>
              <InputBox value={orderShip} onChange={(e) => setOrderShip(e.target.value)} placeholder="۰" />
            </div>
            <div>
              <FieldLabel>بسته‌بندی</FieldLabel>
              <InputBox value={orderPack} onChange={(e) => setOrderPack(e.target.value)} placeholder="۰" />
            </div>
            <div>
              <FieldLabel>کارمزد (٪)</FieldLabel>
              <InputBox value={orderFee} onChange={(e) => setOrderFee(e.target.value)} placeholder="۰" />
            </div>
          </div>

          <OutputBox>
            {ordValidRows === 0 ? (
              <p className="text-[#78716C]">حداقل یک قلم با قیمت فروش وارد کنید.</p>
            ) : (
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#78716C]">جمع فروش:</span>
                  <span>{fmt(ordSales)} تومان</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#78716C]">جمع هزینه (کالا + جانبی + کارمزد):</span>
                  <span>{fmt(oTotalCost)} تومان</span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-[#E7E2DA]">
                  <span className="font-semibold">سود خالص سفارش:</span>
                  <span
                    className={`font-bold ${
                      oNetProfit <= 0 ? 'text-red-700' : 'text-emerald-700'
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
          isFav={isFav('deposit')}
          onToggleFav={onToggleFav}
          onClear={() => {
            setDepTotal('');
            setDepVal('30');
            setDepCount('3');
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel>مبلغ کل سفارش (تومان)</FieldLabel>
              <InputBox
                data-k="total"
                value={depTotal}
                onChange={(e) => setDepTotal(e.target.value)}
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
              <FieldLabel>{depMode === 'pct' ? 'درصد بیعانه (٪)' : 'مبلغ بیعانه (تومان)'}</FieldLabel>
              <InputBox
                data-k="dep"
                value={depVal}
                onChange={(e) => setDepVal(e.target.value)}
                placeholder="۳۰"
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
            {!dpReady ? (
              <p className="text-[#78716C]">مبلغ کل را وارد کنید.</p>
            ) : (
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#78716C]">مبلغ بیعانه:</span>
                  <span className="font-semibold">{fmt(dpAmount)} تومان</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#78716C]">باقی‌مانده هنگام ارسال:</span>
                  <span className="font-bold text-[#5C2D12]">{fmt(dpRemain)} تومان</span>
                </div>
                {Number.isFinite(dpInstallment) && (
                  <div className="flex justify-between pt-1.5 border-t border-[#E7E2DA]">
                    <span className="text-[#78716C]">مبلغ هر قسط ({toFaDigits(dpN)} قسط):</span>
                    <span className="font-bold">{fmt(Math.round(dpInstallment))} تومان</span>
                  </div>
                )}
              </div>
            )}
          </OutputBox>
          <div>
            <CopyButton text={dpCopy} label="کپی متن برای مشتری" />
          </div>
        </ToolCard>
      )}

      {visibleIds.has('words') && canSee('words') && (
        <ToolCard
          id="words"
          title="مبلغ به حروف"
          icon="🔤"
          isFav={isFav('words')}
          onToggleFav={onToggleFav}
          onClear={() => setWordsVal('')}
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="sm:col-span-2">
              <FieldLabel>مبلغ عددی (تا ۱۵ رقم)</FieldLabel>
              <InputBox
                data-k="w"
                value={wordsVal}
                onChange={(e) => setWordsVal(e.target.value)}
                placeholder="مثلاً ۲٬۵۰۰٬۰۰۰"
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
            {!Number.isFinite(wToman) ? (
              <p className="text-[#78716C]">عدد را وارد کنید.</p>
            ) : (
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-xs text-[#78716C] block">به تومان:</span>
                  <p className="font-semibold text-[#5C2D12]">{numToWords(wToman)} تومان</p>
                </div>
                <div className="pt-1.5 border-t border-[#E7E2DA]">
                  <span className="text-xs text-[#78716C] block">به ریال:</span>
                  <p className="font-medium">{numToWords(wRial)} ریال</p>
                </div>
              </div>
            )}
          </OutputBox>
          <div>
            <CopyButton
              text={
                Number.isFinite(wToman)
                  ? `${numToWords(wToman)} تومان (${numToWords(wRial)} ریال)`
                  : ''
              }
            />
          </div>
        </ToolCard>
      )}
    </div>
  );
};
