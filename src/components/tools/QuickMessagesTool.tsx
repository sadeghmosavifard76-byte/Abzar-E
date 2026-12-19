import React, { useEffect, useMemo, useState } from 'react';
import { Edit3, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import {
  DEFAULT_QUICK_MESSAGES,
  QuickMessageCategory,
  QuickMessageItem,
  SettingsState,
} from '../../data/defaults';
import { normalizeSearchText, toFaDigits } from '../../utils/persian';
import { CopyButton, FieldLabel, InputBox, SelectBox, ToolCard } from '../ToolCard';

const CATEGORIES: ('همه' | QuickMessageCategory)[] = [
  'همه',
  'سفارش و قیمت',
  'سایز و اندازه',
  'ارسال و پیگیری',
  'مراقبت چرم',
  'عمومی',
];

interface QuickMessagesToolProps {
  settings: SettingsState;
  onUpdate: (patch: Partial<SettingsState>) => void;
  isFav: (id: string) => boolean;
  onToggleFav: (id: string) => void;
  onBack?: () => void;
}

export const QuickMessagesToolInner: React.FC<{
  settings: SettingsState;
  onUpdate: (patch: Partial<SettingsState>) => void;
  clearNonce?: number;
}> = ({ settings, onUpdate, clearNonce = 0 }) => {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<'همه' | QuickMessageCategory>('همه');

  // Instant session-only placeholders (never stored as customer profile/CRM)
  const [phProduct, setPhProduct] = useState('');
  const [phSize, setPhSize] = useState('');
  const [phAmount, setPhAmount] = useState('');
  const [phTrack, setPhTrack] = useState('');

  // Add / Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftCat, setDraftCat] = useState<QuickMessageCategory>('سفارش و قیمت');
  const [draftBody, setDraftBody] = useState('');

  // Confirmations
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmResetAll, setConfirmResetAll] = useState(false);

  useEffect(() => {
    if (clearNonce === 0) return;
    setQuery('');
    setCat('همه');
    setPhProduct('');
    setPhSize('');
    setPhAmount('');
    setPhTrack('');
    setAdding(false);
    setEditingId(null);
    setConfirmDeleteId(null);
    setConfirmResetAll(false);
  }, [clearNonce]);

  const list = settings.quickMsgs || DEFAULT_QUICK_MESSAGES;

  const applyPlaceholders = (text: string): string => {
    return text
      .replace(/\{نام_محصول\}/g, phProduct.trim() || 'محصول چرمی')
      .replace(/\{سایز\}/g, phSize.trim() || 'انتخابی')
      .replace(/\{مبلغ\}/g, phAmount.trim() || '—')
      .replace(/\{کد_رهگیری\}/g, phTrack.trim() || '—');
  };

  const filtered = useMemo(() => {
    const q = normalizeSearchText(query);
    return list.filter((item) => {
      if (cat !== 'همه' && item.category !== cat) return false;
      if (!q) return true;
      const hay = normalizeSearchText(`${item.title} ${item.category} ${item.body}`);
      return hay.includes(q);
    });
  }, [list, cat, query]);

  const startAdd = () => {
    setEditingId(null);
    setAdding(true);
    setDraftTitle('');
    setDraftCat('سفارش و قیمت');
    setDraftBody('');
  };

  const startEdit = (item: QuickMessageItem) => {
    setAdding(false);
    setEditingId(item.id);
    setDraftTitle(item.title);
    setDraftCat(item.category);
    setDraftBody(item.body);
  };

  const saveDraft = () => {
    const t = draftTitle.trim();
    const b = draftBody.trim();
    if (!t || !b) return;
    if (adding) {
      const created: QuickMessageItem = {
        id: `msg_${Date.now()}`,
        title: t,
        category: draftCat,
        body: b,
      };
      onUpdate({ quickMsgs: [created, ...list] });
      setAdding(false);
    } else if (editingId) {
      onUpdate({
        quickMsgs: list.map((m) =>
          m.id === editingId ? { ...m, title: t, category: draftCat, body: b } : m
        ),
      });
      setEditingId(null);
    }
  };

  return (
    <div className="space-y-3">
      {/* Search + Add + Reset */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#856E58] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جست‌وجو در عنوان و متن پیام‌ها..."
            className="w-full min-h-[42px] pr-9 pl-9 rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] border border-[#E0CEB6] dark:border-[#493223] text-sm focus:outline-none focus:ring-2 focus:ring-[#C5832B]/30"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="پاک کردن جستجو"
              className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-[#856E58]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={startAdd}
            className="min-h-[42px] px-3.5 rounded-xl gold-cta text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>پیام جدید</span>
          </button>
          {!confirmResetAll ? (
            <button
              type="button"
              onClick={() => setConfirmResetAll(true)}
              title="بازگردانی پیام‌های پیش‌فرض"
              className="min-h-[42px] px-3 rounded-xl bg-[#F3E9DB] dark:bg-[#281A11] border border-[#DECBAE] dark:border-[#493223] text-xs font-semibold text-[#5B3A23] dark:text-[#DFCBB4] inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">پیش‌فرض</span>
            </button>
          ) : (
            <div className="flex items-center gap-1 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 px-2 py-1 rounded-xl text-[11px]">
              <span className="text-red-700 dark:text-red-300 font-semibold">بازگردانی؟</span>
              <button
                type="button"
                onClick={() => {
                  onUpdate({ quickMsgs: DEFAULT_QUICK_MESSAGES });
                  setConfirmResetAll(false);
                }}
                className="px-2 py-0.5 bg-red-600 text-white rounded font-bold"
              >
                بله
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetAll(false)}
                className="px-2 py-0.5 bg-white dark:bg-[#26221F] rounded border border-[#E0CEB6]"
              >
                خیر
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {CATEGORIES.map((c) => {
          const active = cat === c;
          return (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`min-h-[36px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition-colors ${
                active
                  ? 'leather-surface text-[#F9D896] border-[#C68D3E]/50'
                  : 'bg-[#FFFDF9] dark:bg-[#140C08] border-[#E0CEB6] dark:border-[#493223] text-[#5B3A23] dark:text-[#DFCBB4]'
              }`}
            >
              {c}
            </button>
          );
        })}
      </div>

      {/* Quick Instant Placeholders (non-persistent) */}
      <div className="p-3 rounded-2xl bg-[#F4EBDD] dark:bg-[#170F0A] border border-[#E1D0BA] dark:border-[#493223] space-y-2">
        <p className="text-[11px] font-bold text-[#6B3F1A] dark:text-[#E8BC70]">
          جای‌نگهدارهای سریع (فقط برای کپی همین لحظه — بدون ذخیره اطلاعات شخصی):
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <InputBox
            value={phProduct}
            onChange={(e) => setPhProduct(e.target.value)}
            placeholder="{نام_محصول}"
          />
          <InputBox
            value={phSize}
            onChange={(e) => setPhSize(e.target.value)}
            placeholder="{سایز}"
          />
          <InputBox
            value={phAmount}
            onChange={(e) => setPhAmount(e.target.value)}
            placeholder="{مبلغ}"
          />
          <InputBox
            value={phTrack}
            onChange={(e) => setPhTrack(e.target.value)}
            placeholder="{کد_رهگیری}"
          />
        </div>
      </div>

      {/* Add / Edit Form */}
      {(adding || editingId) && (
        <div className="p-3.5 rounded-2xl bg-[#FFFDF9] dark:bg-[#160E09] border-2 border-[#D99F45] space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-[#5C2D12] dark:text-[#F9D896]">
              {adding ? 'افزودن پیام آماده جدید' : 'ویرایش پیام آماده'}
            </h4>
            <button
              type="button"
              onClick={() => {
                setAdding(false);
                setEditingId(null);
              }}
              className="text-xs text-[#856E58] hover:text-[#24150D]"
            >
              انصراف
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <FieldLabel>عنوان پیام</FieldLabel>
              <InputBox
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder="مثلاً تایید موجودی کفش"
              />
            </div>
            <div>
              <FieldLabel>دسته‌بندی</FieldLabel>
              <SelectBox
                value={draftCat}
                onChange={(e) => setDraftCat(e.target.value as QuickMessageCategory)}
              >
                {CATEGORIES.filter((x) => x !== 'همه').map((x) => (
                  <option key={x} value={x}>
                    {x}
                  </option>
                ))}
              </SelectBox>
            </div>
          </div>
          <div>
            <FieldLabel>
              متن پیام (با پشتیبانی کامل از نیم‌فاصله و جای‌نگهدارهای {'{نام_محصول}'}، {'{سایز}'}،{' '}
              {'{مبلغ}'}، {'{کد_رهگیری}'})
            </FieldLabel>
            <textarea
              rows={4}
              value={draftBody}
              onChange={(e) => setDraftBody(e.target.value)}
              placeholder="متن پیام آماده را بنویسید..."
              className="w-full p-3 text-base rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] border border-[#E0CEB6] dark:border-[#493223] focus:outline-none focus:ring-2 focus:ring-[#C5832B]/30"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={saveDraft}
              disabled={!draftTitle.trim() || !draftBody.trim()}
              className="min-h-[40px] px-4 rounded-xl gold-cta text-xs font-bold disabled:opacity-40"
            >
              ذخیره پیام
            </button>
          </div>
        </div>
      )}

      {/* Messages List */}
      {filtered.length === 0 ? (
        <div className="p-6 text-center rounded-2xl bg-[#FFFDF9] dark:bg-[#140C08] border border-[#E1D0BA] dark:border-[#493223] text-xs text-[#856E58]">
          پیامی با این عبارت پیدا نشد.
        </div>
      ) : (
        <div className="space-y-2.5 max-h-[520px] overflow-y-auto pl-1">
          {filtered.map((item) => {
            const previewText = applyPlaceholders(item.body);
            return (
              <div
                key={item.id}
                className="p-3.5 rounded-2xl bg-[#FFFDF9] dark:bg-[#140C08] border border-[#E1D0BA] dark:border-[#493223] space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <h4 className="text-sm font-bold text-[#5C2D12] dark:text-[#F9D896] truncate">
                      {item.title}
                    </h4>
                    <span className="px-2 py-0.5 rounded-lg bg-[#F4EBDD] dark:bg-[#2B1C13] text-[10px] font-bold text-[#7C4B24] dark:text-[#E8BC70] shrink-0">
                      {item.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      title="ویرایش پیام"
                      className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-[#F3E9DB] dark:hover:bg-[#2B1C13] text-[#6B3F1A] dark:text-[#E8BC70] flex items-center justify-center"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-1 bg-red-50 dark:bg-red-950/50 border border-red-200 px-2 py-0.5 rounded-lg text-[11px]">
                        <button
                          type="button"
                          onClick={() => {
                            onUpdate({ quickMsgs: list.filter((m) => m.id !== item.id) });
                            setConfirmDeleteId(null);
                          }}
                          className="text-red-700 font-bold"
                        >
                          حذف
                        </button>
                        <span>/</span>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="text-[#57534E]"
                        >
                          لغو
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        title="حذف پیام"
                        className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                    <CopyButton
                      text={previewText}
                      label="کپی"
                      className="!min-h-[34px] !px-2.5 !text-xs"
                    />
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-[#3F2A1D] dark:text-[#DFCBB4] whitespace-pre-line leading-relaxed">
                  {previewText}
                </p>
              </div>
            );
          })}
        </div>
      )}

      <p className="text-[11px] text-[#7D6652] dark:text-[#B9A48E]">
        تعداد پیام‌های فعال: {toFaDigits(list.length)} مورد (قابل ویرایش و ذخیره آفلاین)
      </p>
    </div>
  );
};

export const QuickMessagesTool: React.FC<QuickMessagesToolProps> = ({
  settings,
  onUpdate,
  isFav,
  onToggleFav,
  onBack,
}) => {
  const [clearNonce, setClearNonce] = useState(0);
  return (
    <ToolCard
      id="messages"
      title="پیام‌های آماده و قابل ویرایش"
      icon="💬"
      skin="cream"
      wide
      isFav={isFav('messages')}
      onToggleFav={onToggleFav}
      onBack={onBack}
      showHero={false}
      onClear={() => setClearNonce((n) => n + 1)}
    >
      <QuickMessagesToolInner settings={settings} onUpdate={onUpdate} clearNonce={clearNonce} />
    </ToolCard>
  );
};
