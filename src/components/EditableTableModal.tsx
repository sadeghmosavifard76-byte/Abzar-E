import React, { useState } from 'react';
import { X, Plus, Trash2, RotateCcw } from 'lucide-react';
import { DEFAULT_SETTINGS, SettingsState } from '../data/defaults';
import { toFaDigits } from '../utils/persian';

export type EditableTableKey =
  | 'bnpl'
  | 'shoeTbl'
  | 'beltTbl'
  | 'gloveTbl'
  | 'bagDev'
  | 'jacketTbl'
  | 'pantsTbl'
  | 'shipTbl'
  | 'weightTbl'
  | 'leatherCons'
  | 'holidays'
  | 'leatherInfo';

interface EditableTableModalProps {
  tableKey: EditableTableKey | null;
  settings: SettingsState;
  onUpdate: (patch: Partial<SettingsState>) => void;
  onClose: () => void;
}

const TITLES: Record<EditableTableKey, string> = {
  bnpl: 'تنظیم کارمزد پلتفرم‌های اقساطی',
  shoeTbl: 'ویرایش جدول سایز کفش',
  beltTbl: 'ویرایش جدول سایز کمربند',
  gloveTbl: 'ویرایش جدول سایز دستکش',
  bagDev: 'ویرایش ابعاد پیش‌فرض لپ‌تاپ و تبلت',
  jacketTbl: 'ویرایش جدول سایز کت و ژاکت چرم',
  pantsTbl: 'ویرایش جدول سایز شلوار چرم',
  shipTbl: 'ویرایش تعرفه ارسال (پست / تیپاکس / پیک)',
  weightTbl: 'ویرایش جدول وزن تقریبی محصولات',
  leatherCons: 'ویرایش جدول مصرف چرم (نمونه)',
  holidays: 'ویرایش روزهای تعطیل رسمی (شمسی)',
  leatherInfo: 'ویرایش جدول راهنمای انواع چرم',
};

export const EditableTableModal: React.FC<EditableTableModalProps> = ({
  tableKey,
  settings,
  onUpdate,
  onClose,
}) => {
  const [subTab, setSubTab] = useState<string>('0');
  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  if (!tableKey) return null;

  const resetTable = () => {
    onUpdate({ [tableKey]: structuredClone(DEFAULT_SETTINGS[tableKey]) } as Partial<SettingsState>);
    setConfirmReset(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#FAF5ED] dark:bg-[#1E130D] w-full sm:max-w-3xl max-h-[88vh] rounded-t-3xl sm:rounded-3xl border border-[#E3D3BE] dark:border-[#493223] text-[#22150D] dark:text-[#FAF2E6] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-[#E6D8C5] dark:border-[#3E2A1D] leather-surface text-[#FAF1E4]">
          <h3 className="text-base font-bold text-[#F9D896]">{TITLES[tableKey]}</h3>
          <div className="flex items-center gap-2">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[38px] px-3 text-xs font-medium text-[#EAB967] hover:bg-[#3A2519] rounded-lg inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>بازنشانی پیش‌فرض</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 px-2.5 py-1 rounded-lg">
                <span className="text-[11px] font-semibold text-red-700 dark:text-red-300">
                  بازنشانی شود؟
                </span>
                <button
                  type="button"
                  onClick={resetTable}
                  className="px-2 py-1 text-[11px] font-bold bg-red-600 text-white rounded-md"
                >
                  بله
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2 py-1 text-[11px] font-medium bg-white dark:bg-[#26221F] text-[#57534E] dark:text-[#C4BDB5] rounded-md border border-[#E7E2DA] dark:border-[#3A332E]"
                >
                  خیر
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setConfirmReset(false);
                onClose();
              }}
              aria-label="بستن"
              className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-[#3A2519] flex items-center justify-center text-[#EAB967]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4 overflow-y-auto flex-1 space-y-4">
          {tableKey === 'bnpl' && (
            <div className="space-y-3">
              <p className="text-xs text-[#7D6652] dark:text-[#B9A48E]">
                نام پلتفرم و درصد کارمزد واقعی قرارداد خود را وارد کنید (هیچ عدد ثابتی در کد قفل نشده است).
              </p>
              {settings.bnpl.map((row, idx) => (
                <div key={row.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    value={row.name}
                    onChange={(e) => {
                      const next = [...settings.bnpl];
                      next[idx] = { ...row, name: e.target.value };
                      onUpdate({ bnpl: next });
                    }}
                    placeholder="نام پلتفرم"
                    className="col-span-6 min-h-[42px] px-3 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6] text-base"
                  />
                  <input
                    value={row.fee}
                    onChange={(e) => {
                      const next = [...settings.bnpl];
                      next[idx] = { ...row, fee: e.target.value };
                      onUpdate({ bnpl: next });
                    }}
                    placeholder="کارمزد ٪"
                    className="col-span-4 min-h-[42px] px-3 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6] text-base tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => onUpdate({ bnpl: settings.bnpl.filter((_, i) => i !== idx) })}
                    className="col-span-2 min-h-[42px] text-red-600 hover:bg-red-50 rounded-lg flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  onUpdate({
                    bnpl: [...settings.bnpl, { id: String(Date.now()), name: 'پلتفرم جدید', fee: '' }],
                  })
                }
                className="min-h-[40px] px-3 text-xs font-medium bg-[#F3E9DB] dark:bg-[#2C1C12] border border-[#DECBAE] dark:border-[#493223] rounded-xl inline-flex items-center gap-1.5 text-[#5B3A23] dark:text-[#F9D896]"
              >
                <Plus className="w-4 h-4" />
                <span>افزودن پلتفرم</span>
              </button>
            </div>
          )}

          {tableKey === 'shipTbl' && (
            <div className="space-y-3">
              <div className="flex gap-1 bg-[#F0E5D5] dark:bg-[#140C07] p-1 rounded-xl border border-[#E0CEB6] dark:border-[#442E20]">
                {[
                  { k: '0', id: 'post', label: 'پست پیشتاز' },
                  { k: '1', id: 'tipax', label: 'تیپاکس' },
                  { k: '2', id: 'courier', label: 'پیک شهری' },
                ].map((t) => (
                  <button
                    key={t.k}
                    type="button"
                    onClick={() => setSubTab(t.k)}
                    className={`flex-1 min-h-[38px] text-xs font-medium rounded-md transition-colors ${
                      subTab === t.k ? 'gold-cta font-bold' : 'text-[#6A523F] dark:text-[#C6B19A]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              {(() => {
                const service: 'post' | 'tipax' | 'courier' =
                  subTab === '1' ? 'tipax' : subTab === '2' ? 'courier' : 'post';
                const tiers = settings.shipTbl[service];
                return (
                  <div className="space-y-2.5">
                    <p className="text-xs text-[#7D6652] dark:text-[#B9A48E]">
                      برای هر بازه‌ی وزنی (تا سقف وزن به کیلوگرم)، هزینه به تومان را وارد کنید.
                    </p>
                    {tiers.length === 0 && (
                      <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
                        هنوز تعرفه‌ای برای این سرویس وارد نشده است. روی «افزودن ردیف تعرفه» بزنید.
                      </p>
                    )}
                    {tiers.map((row, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-5">
                          <label className="text-[11px] text-[#7D6652] dark:text-[#B9A48E]">تا وزن (kg)</label>
                          <input
                            type="number"
                            step="0.5"
                            value={row.maxKg}
                            onChange={(e) => {
                              const next = [...tiers];
                              next[idx] = { ...row, maxKg: Number(e.target.value) || 0 };
                              onUpdate({ shipTbl: { ...settings.shipTbl, [service]: next } });
                            }}
                            className="w-full min-h-[40px] px-2.5 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6] tabular-nums"
                          />
                        </div>
                        <div className="col-span-5">
                          <label className="text-[11px] text-[#7D6652] dark:text-[#B9A48E]">تعرفه (تومان)</label>
                          <input
                            type="number"
                            value={row.price}
                            onChange={(e) => {
                              const next = [...tiers];
                              next[idx] = { ...row, price: Number(e.target.value) || 0 };
                              onUpdate({ shipTbl: { ...settings.shipTbl, [service]: next } });
                            }}
                            className="w-full min-h-[40px] px-2.5 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6] tabular-nums"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const next = tiers.filter((_, i) => i !== idx);
                            onUpdate({ shipTbl: { ...settings.shipTbl, [service]: next } });
                          }}
                          className="col-span-2 mt-4 min-h-[40px] text-red-600 hover:bg-red-50 rounded-lg flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        const lastKg = tiers.length ? tiers[tiers.length - 1].maxKg + 1 : 1;
                        onUpdate({
                          shipTbl: {
                            ...settings.shipTbl,
                            [service]: [...tiers, { maxKg: lastKg, price: 0 }],
                          },
                        });
                      }}
                      className="min-h-[40px] px-3 text-xs font-medium bg-[#F3E9DB] dark:bg-[#2C1C12] border border-[#DECBAE] dark:border-[#493223] rounded-xl inline-flex items-center gap-1.5 text-[#5B3A23] dark:text-[#F9D896]"
                    >
                      <Plus className="w-4 h-4" />
                      <span>افزودن ردیف تعرفه</span>
                    </button>
                  </div>
                );
              })()}
            </div>
          )}

          {tableKey === 'jacketTbl' && (
            <div className="space-y-3">
              <div className="flex gap-1 bg-[#F0E5D5] dark:bg-[#140C07] p-1 rounded-xl border border-[#E0CEB6] dark:border-[#442E20]">
                <button
                  type="button"
                  onClick={() => setSubTab('0')}
                  className={`flex-1 min-h-[38px] text-xs font-medium rounded-md ${
                    subTab !== '1' ? 'gold-cta font-bold' : 'text-[#6A523F] dark:text-[#C6B19A]'
                  }`}
                >
                  جدول مردانه
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('1')}
                  className={`flex-1 min-h-[38px] text-xs font-medium rounded-md ${
                    subTab === '1' ? 'gold-cta font-bold' : 'text-[#6A523F] dark:text-[#C6B19A]'
                  }`}
                >
                  جدول زنانه
                </button>
              </div>
              {(() => {
                const g: 'men' | 'women' = subTab === '1' ? 'women' : 'men';
                const rows = settings.jacketTbl[g];
                return (
                  <div className="space-y-2">
                    {rows.map((r, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-1.5 items-center text-xs">
                        <input
                          type="number"
                          value={r.eu}
                          onChange={(e) => {
                            const next = [...rows];
                            next[idx] = { ...r, eu: Number(e.target.value) || 0 };
                            onUpdate({ jacketTbl: { ...settings.jacketTbl, [g]: next } });
                          }}
                          placeholder="EU"
                          className="col-span-2 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                        />
                        <input
                          value={r.letter}
                          onChange={(e) => {
                            const next = [...rows];
                            next[idx] = { ...r, letter: e.target.value };
                            onUpdate({ jacketTbl: { ...settings.jacketTbl, [g]: next } });
                          }}
                          placeholder="حرفی"
                          className="col-span-2 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                        />
                        <input
                          type="number"
                          value={r.chestMin}
                          onChange={(e) => {
                            const next = [...rows];
                            next[idx] = { ...r, chestMin: Number(e.target.value) || 0 };
                            onUpdate({ jacketTbl: { ...settings.jacketTbl, [g]: next } });
                          }}
                          placeholder="سینه از"
                          className="col-span-3 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                        />
                        <input
                          type="number"
                          value={r.chestMax}
                          onChange={(e) => {
                            const next = [...rows];
                            next[idx] = { ...r, chestMax: Number(e.target.value) || 0 };
                            onUpdate({ jacketTbl: { ...settings.jacketTbl, [g]: next } });
                          }}
                          placeholder="سینه تا"
                          className="col-span-3 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const next = rows.filter((_, i) => i !== idx);
                            onUpdate({ jacketTbl: { ...settings.jacketTbl, [g]: next } });
                          }}
                          className="col-span-2 min-h-[40px] text-red-600 hover:bg-red-50 rounded-lg flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          )}

          {tableKey === 'shoeTbl' && (
            <div className="space-y-3">
              <div className="flex gap-1 bg-[#F0E5D5] dark:bg-[#140C07] p-1 rounded-xl border border-[#E0CEB6] dark:border-[#442E20]">
                {[
                  { k: '0', label: 'زنانه' },
                  { k: '1', label: 'مردانه' },
                  { k: '2', label: 'بچگانه' },
                ].map((t) => (
                  <button
                    key={t.k}
                    type="button"
                    onClick={() => setSubTab(t.k)}
                    className={`flex-1 min-h-[38px] text-xs font-medium rounded-md ${
                      subTab === t.k ? 'gold-cta font-bold' : 'text-[#6A523F] dark:text-[#C6B19A]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              {(() => {
                const g: 'women' | 'men' | 'kids' =
                  subTab === '1' ? 'men' : subTab === '2' ? 'kids' : 'women';
                const rows = settings.shoeTbl[g];
                return (
                  <div className="space-y-2">
                    <div className="grid grid-cols-12 gap-1.5 text-[11px] text-[#7D6652] dark:text-[#B9A48E] px-1">
                      <span className="col-span-2">EU</span>
                      <span className="col-span-2">UK</span>
                      <span className="col-span-3">US</span>
                      <span className="col-span-3">طول (cm)</span>
                    </div>
                    {rows.map((r, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                        <input
                          type="number"
                          step="0.5"
                          value={r.eu}
                          onChange={(e) => {
                            const next = [...rows];
                            next[idx] = { ...r, eu: Number(e.target.value) || 0 };
                            onUpdate({ shoeTbl: { ...settings.shoeTbl, [g]: next } });
                          }}
                          className="col-span-2 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                        />
                        <input
                          type="number"
                          step="0.5"
                          value={r.uk}
                          onChange={(e) => {
                            const next = [...rows];
                            next[idx] = { ...r, uk: Number(e.target.value) || 0 };
                            onUpdate({ shoeTbl: { ...settings.shoeTbl, [g]: next } });
                          }}
                          className="col-span-2 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                        />
                        <input
                          type="number"
                          step="0.5"
                          value={r.us}
                          onChange={(e) => {
                            const next = [...rows];
                            next[idx] = { ...r, us: Number(e.target.value) || 0 };
                            onUpdate({ shoeTbl: { ...settings.shoeTbl, [g]: next } });
                          }}
                          className="col-span-3 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                        />
                        <input
                          type="number"
                          step="0.1"
                          value={r.cm}
                          onChange={(e) => {
                            const next = [...rows];
                            next[idx] = { ...r, cm: Number(e.target.value) || 0 };
                            onUpdate({ shoeTbl: { ...settings.shoeTbl, [g]: next } });
                          }}
                          className="col-span-3 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const next = rows.filter((_, i) => i !== idx);
                            onUpdate({ shoeTbl: { ...settings.shoeTbl, [g]: next } });
                          }}
                          className="col-span-2 min-h-[40px] text-red-600 hover:bg-red-50 rounded-lg flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        const last = rows[rows.length - 1] || { eu: 38, uk: 5, us: 7, cm: 24 };
                        onUpdate({
                          shoeTbl: {
                            ...settings.shoeTbl,
                            [g]: [...rows, { eu: last.eu + 1, uk: last.uk + 1, us: last.us + 1, cm: Number((last.cm + 0.6).toFixed(1)) }],
                          },
                        });
                      }}
                      className="min-h-[40px] px-3 text-xs font-medium bg-[#F3E9DB] dark:bg-[#2C1C12] border border-[#DECBAE] dark:border-[#493223] rounded-xl inline-flex items-center gap-1.5 text-[#5B3A23] dark:text-[#F9D896]"
                    >
                      <Plus className="w-4 h-4" />
                      <span>افزودن ردیف</span>
                    </button>
                  </div>
                );
              })()}
            </div>
          )}

          {tableKey === 'beltTbl' && (
            <div className="space-y-2">
              <div className="grid grid-cols-12 gap-1.5 text-[11px] text-[#7D6652] dark:text-[#B9A48E] px-1">
                <span className="col-span-3">کمر از (cm)</span>
                <span className="col-span-3">کمر تا (cm)</span>
                <span className="col-span-3">سایز شلوار</span>
                <span className="col-span-2">کمربند</span>
              </div>
              {settings.beltTbl.map((r, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                  <input
                    type="number"
                    value={r.waistMin}
                    onChange={(e) => {
                      const next = [...settings.beltTbl];
                      next[idx] = { ...r, waistMin: Number(e.target.value) || 0 };
                      onUpdate({ beltTbl: next });
                    }}
                    className="col-span-3 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                  />
                  <input
                    type="number"
                    value={r.waistMax}
                    onChange={(e) => {
                      const next = [...settings.beltTbl];
                      next[idx] = { ...r, waistMax: Number(e.target.value) || 0 };
                      onUpdate({ beltTbl: next });
                    }}
                    className="col-span-3 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                  />
                  <input
                    value={r.pantSize}
                    onChange={(e) => {
                      const next = [...settings.beltTbl];
                      next[idx] = { ...r, pantSize: e.target.value };
                      onUpdate({ beltTbl: next });
                    }}
                    className="col-span-3 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                  />
                  <input
                    type="number"
                    value={r.beltSize}
                    onChange={(e) => {
                      const next = [...settings.beltTbl];
                      next[idx] = { ...r, beltSize: Number(e.target.value) || 0 };
                      onUpdate({ beltTbl: next });
                    }}
                    className="col-span-2 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                  />
                  <button
                    type="button"
                    onClick={() => onUpdate({ beltTbl: settings.beltTbl.filter((_, i) => i !== idx) })}
                    className="col-span-1 min-h-[40px] text-red-600 flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {tableKey === 'gloveTbl' && (
            <div className="space-y-2">
              {settings.gloveTbl.map((r, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-1.5 items-center text-xs">
                  <input
                    value={r.label}
                    onChange={(e) => {
                      const next = [...settings.gloveTbl];
                      next[idx] = { ...r, label: e.target.value };
                      onUpdate({ gloveTbl: next });
                    }}
                    placeholder="S..XXL"
                    className="col-span-2 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                  />
                  <input
                    value={r.numSize}
                    onChange={(e) => {
                      const next = [...settings.gloveTbl];
                      next[idx] = { ...r, numSize: e.target.value };
                      onUpdate({ gloveTbl: next });
                    }}
                    placeholder="عددی"
                    className="col-span-2 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={r.palmMin}
                    onChange={(e) => {
                      const next = [...settings.gloveTbl];
                      next[idx] = { ...r, palmMin: Number(e.target.value) || 0 };
                      onUpdate({ gloveTbl: next });
                    }}
                    placeholder="کف از"
                    className="col-span-2 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={r.palmMax}
                    onChange={(e) => {
                      const next = [...settings.gloveTbl];
                      next[idx] = { ...r, palmMax: Number(e.target.value) || 0 };
                      onUpdate({ gloveTbl: next });
                    }}
                    placeholder="کف تا"
                    className="col-span-2 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={r.fingerMin}
                    onChange={(e) => {
                      const next = [...settings.gloveTbl];
                      next[idx] = { ...r, fingerMin: Number(e.target.value) || 0 };
                      onUpdate({ gloveTbl: next });
                    }}
                    placeholder="انگشت از"
                    className="col-span-2 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={r.fingerMax}
                    onChange={(e) => {
                      const next = [...settings.gloveTbl];
                      next[idx] = { ...r, fingerMax: Number(e.target.value) || 0 };
                      onUpdate({ gloveTbl: next });
                    }}
                    placeholder="انگشت تا"
                    className="col-span-2 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                  />
                </div>
              ))}
            </div>
          )}

          {tableKey === 'bagDev' && (
            <div className="space-y-2">
              {settings.bagDev.map((r, idx) => (
                <div key={r.id} className="grid grid-cols-12 gap-1.5 items-center">
                  <input
                    value={r.name}
                    onChange={(e) => {
                      const next = [...settings.bagDev];
                      next[idx] = { ...r, name: e.target.value };
                      onUpdate({ bagDev: next });
                    }}
                    className="col-span-5 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={r.length}
                    onChange={(e) => {
                      const next = [...settings.bagDev];
                      next[idx] = { ...r, length: Number(e.target.value) || 0 };
                      onUpdate({ bagDev: next });
                    }}
                    placeholder="طول"
                    className="col-span-2 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={r.width}
                    onChange={(e) => {
                      const next = [...settings.bagDev];
                      next[idx] = { ...r, width: Number(e.target.value) || 0 };
                      onUpdate({ bagDev: next });
                    }}
                    placeholder="عرض"
                    className="col-span-2 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={r.thickness}
                    onChange={(e) => {
                      const next = [...settings.bagDev];
                      next[idx] = { ...r, thickness: Number(e.target.value) || 0 };
                      onUpdate({ bagDev: next });
                    }}
                    placeholder="ضخامت"
                    className="col-span-2 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                  />
                  <button
                    type="button"
                    onClick={() => onUpdate({ bagDev: settings.bagDev.filter((_, i) => i !== idx) })}
                    className="col-span-1 min-h-[40px] text-red-600 flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {tableKey === 'pantsTbl' && (
            <div className="space-y-3">
              <div className="flex gap-1 bg-[#F0E5D5] dark:bg-[#140C07] p-1 rounded-xl border border-[#E0CEB6] dark:border-[#442E20]">
                <button
                  type="button"
                  onClick={() => setSubTab('0')}
                  className={`flex-1 min-h-[38px] text-xs font-medium rounded-md ${
                    subTab !== '1' ? 'gold-cta font-bold' : 'text-[#6A523F] dark:text-[#C6B19A]'
                  }`}
                >
                  مردانه
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('1')}
                  className={`flex-1 min-h-[38px] text-xs font-medium rounded-md ${
                    subTab === '1' ? 'gold-cta font-bold' : 'text-[#6A523F] dark:text-[#C6B19A]'
                  }`}
                >
                  زنانه
                </button>
              </div>
              {(() => {
                const g: 'men' | 'women' = subTab === '1' ? 'women' : 'men';
                const rows = settings.pantsTbl[g];
                return (
                  <div className="space-y-2">
                    {rows.map((r, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-1.5 items-center text-xs">
                        <input
                          type="number"
                          value={r.eu}
                          onChange={(e) => {
                            const next = [...rows];
                            next[idx] = { ...r, eu: Number(e.target.value) || 0 };
                            onUpdate({ pantsTbl: { ...settings.pantsTbl, [g]: next } });
                          }}
                          placeholder="EU"
                          className="col-span-2 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                        />
                        <input
                          type="number"
                          value={r.inchSize}
                          onChange={(e) => {
                            const next = [...rows];
                            next[idx] = { ...r, inchSize: Number(e.target.value) || 0 };
                            onUpdate({ pantsTbl: { ...settings.pantsTbl, [g]: next } });
                          }}
                          placeholder="اینچ"
                          className="col-span-2 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                        />
                        <input
                          type="number"
                          value={r.waistMax}
                          onChange={(e) => {
                            const next = [...rows];
                            next[idx] = { ...r, waistMax: Number(e.target.value) || 0 };
                            onUpdate({ pantsTbl: { ...settings.pantsTbl, [g]: next } });
                          }}
                          placeholder="کمر تا"
                          className="col-span-3 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                        />
                        <input
                          type="number"
                          value={r.hipMax}
                          onChange={(e) => {
                            const next = [...rows];
                            next[idx] = { ...r, hipMax: Number(e.target.value) || 0 };
                            onUpdate({ pantsTbl: { ...settings.pantsTbl, [g]: next } });
                          }}
                          placeholder="باسن تا"
                          className="col-span-3 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                        />
                        <input
                          type="number"
                          value={r.inseam}
                          onChange={(e) => {
                            const next = [...rows];
                            next[idx] = { ...r, inseam: Number(e.target.value) || 0 };
                            onUpdate({ pantsTbl: { ...settings.pantsTbl, [g]: next } });
                          }}
                          placeholder="فاق"
                          className="col-span-2 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                        />
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          )}

          {tableKey === 'weightTbl' && (
            <div className="space-y-2">
              {settings.weightTbl.map((r, idx) => (
                <div key={r.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    value={r.name}
                    onChange={(e) => {
                      const next = [...settings.weightTbl];
                      next[idx] = { ...r, name: e.target.value };
                      onUpdate({ weightTbl: next });
                    }}
                    className="col-span-7 min-h-[40px] px-2.5 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                  />
                  <input
                    type="number"
                    value={r.grams}
                    onChange={(e) => {
                      const next = [...settings.weightTbl];
                      next[idx] = { ...r, grams: Number(e.target.value) || 0 };
                      onUpdate({ weightTbl: next });
                    }}
                    placeholder="گرم"
                    className="col-span-4 min-h-[40px] px-2.5 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6] tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate({ weightTbl: settings.weightTbl.filter((_, i) => i !== idx) })
                    }
                    className="col-span-1 min-h-[40px] text-red-600 flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  onUpdate({
                    weightTbl: [
                      ...settings.weightTbl,
                      { id: String(Date.now()), name: 'محصول جدید', grams: 500 },
                    ],
                  })
                }
                className="min-h-[40px] px-3 text-xs font-medium bg-[#F3E9DB] dark:bg-[#2C1C12] border border-[#DECBAE] dark:border-[#493223] rounded-xl inline-flex items-center gap-1.5 text-[#5B3A23] dark:text-[#F9D896]"
              >
                <Plus className="w-4 h-4" />
                <span>افزودن محصول</span>
              </button>
            </div>
          )}

          {tableKey === 'leatherCons' && (
            <div className="space-y-2">
              <p className="text-xs text-[#7D6652] dark:text-[#B9A48E]">
                مقادیر فعلی نمونه هستند؛ بر اساس الگوی کارگاه خودتان اصلاح کنید.
              </p>
              {settings.leatherCons.map((r, idx) => (
                <div key={r.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    value={r.name}
                    onChange={(e) => {
                      const next = [...settings.leatherCons];
                      next[idx] = { ...r, name: e.target.value };
                      onUpdate({ leatherCons: next });
                    }}
                    className="col-span-6 min-h-[40px] px-2.5 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={r.sqft}
                    onChange={(e) => {
                      const next = [...settings.leatherCons];
                      next[idx] = { ...r, sqft: Number(e.target.value) || 0 };
                      onUpdate({ leatherCons: next });
                    }}
                    placeholder="فوت مربع"
                    className="col-span-2 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={r.sqm}
                    onChange={(e) => {
                      const next = [...settings.leatherCons];
                      next[idx] = { ...r, sqm: Number(e.target.value) || 0 };
                      onUpdate({ leatherCons: next });
                    }}
                    placeholder="متر مربع"
                    className="col-span-3 min-h-[40px] px-2 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate({ leatherCons: settings.leatherCons.filter((_, i) => i !== idx) })
                    }
                    className="col-span-1 min-h-[40px] text-red-600 flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {tableKey === 'holidays' && (
            <div className="space-y-3">
              <p className="text-xs text-[#7D6652] dark:text-[#B9A48E]">
                هر خط یک تاریخ شمسی با فرمت <span className="font-mono">1405/01/01</span> بنویسید (جمعه‌ها خودکار تعطیل حساب می‌شوند).
              </p>
              <textarea
                rows={6}
                dir="ltr"
                value={settings.holidays.join('\n')}
                onChange={(e) =>
                  onUpdate({
                    holidays: e.target.value
                      .split(/\r?\n/)
                      .map((l) => l.trim())
                      .filter(Boolean),
                  })
                }
                className="w-full p-3 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6] font-mono text-base"
              />
              <p className="text-xs text-[#7D6652] dark:text-[#B9A48E]">
                تعداد روزهای ثبت‌شده: {toFaDigits(settings.holidays.length)} روز
              </p>
            </div>
          )}

          {tableKey === 'leatherInfo' && (
            <div className="space-y-3">
              {settings.leatherInfo.map((r, idx) => (
                <div key={r.id} className="p-3 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] text-[#22150D] dark:text-[#FAF2E6] space-y-2">
                  <input
                    value={r.name}
                    onChange={(e) => {
                      const next = [...settings.leatherInfo];
                      next[idx] = { ...r, name: e.target.value };
                      onUpdate({ leatherInfo: next });
                    }}
                    className="w-full min-h-[40px] px-2.5 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#1E130D] text-[#22150D] dark:text-[#FAF2E6] font-semibold"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      value={r.softness}
                      onChange={(e) => {
                        const next = [...settings.leatherInfo];
                        next[idx] = { ...r, softness: e.target.value };
                        onUpdate({ leatherInfo: next });
                      }}
                      placeholder="نرمی"
                      className="min-h-[40px] px-2.5 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#1E130D] text-[#22150D] dark:text-[#FAF2E6]"
                    />
                    <input
                      value={r.durability}
                      onChange={(e) => {
                        const next = [...settings.leatherInfo];
                        next[idx] = { ...r, durability: e.target.value };
                        onUpdate({ leatherInfo: next });
                      }}
                      placeholder="دوام"
                      className="min-h-[40px] px-2.5 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#1E130D] text-[#22150D] dark:text-[#FAF2E6]"
                    />
                    <input
                      value={r.stretch}
                      onChange={(e) => {
                        const next = [...settings.leatherInfo];
                        next[idx] = { ...r, stretch: e.target.value };
                        onUpdate({ leatherInfo: next });
                      }}
                      placeholder="باز شدن"
                      className="min-h-[40px] px-2.5 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#1E130D] text-[#22150D] dark:text-[#FAF2E6]"
                    />
                    <input
                      value={r.care}
                      onChange={(e) => {
                        const next = [...settings.leatherInfo];
                        next[idx] = { ...r, care: e.target.value };
                        onUpdate({ leatherInfo: next });
                      }}
                      placeholder="مراقبت"
                      className="min-h-[40px] px-2.5 border border-[#E0CEB6] dark:border-[#493223] rounded-xl bg-[#FFFDF9] dark:bg-[#1E130D] text-[#22150D] dark:text-[#FAF2E6]"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
