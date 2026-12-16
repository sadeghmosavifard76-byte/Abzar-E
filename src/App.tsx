import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Search,
  Star,
  X,
  Lock,
  Code2,
  Calculator,
  Moon,
  Sun,
  MessageSquareText,
  BellRing,
  ChevronsDownUp,
} from 'lucide-react';
import {
  GROUPS_META,
  SettingsState,
  TOOLS_META,
  UserRole,
  loadSettings,
  saveSettings,
} from './data/defaults';
import { compareJalali, parseJalali, todayJalali, toEnDigits, toFaDigits } from './utils/persian';
import { FinanceTools, PriceToolInner } from './components/tools/FinanceTools';
import { SizingTools } from './components/tools/SizingTools';
import { GarmentTools } from './components/tools/GarmentTools';
import { OperationsTools } from './components/tools/OperationsTools';
import { EditableTableKey, EditableTableModal } from './components/EditableTableModal';
import { SingleFileExportModal } from './components/SingleFileExportModal';
import { QuickMessagesModal } from './components/QuickMessagesModal';

type GroupFilter = 'all' | 'fav' | 'finance' | 'sizing' | 'garment' | 'ops' | 'care' | 'file';

export default function App() {
  const [settings, setSettings] = useState<SettingsState>(() => loadSettings());
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<GroupFilter>('all');
  const [quickPriceOpen, setQuickPriceOpen] = useState(false);
  const [editTable, setEditTable] = useState<EditableTableKey | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [messagesOpen, setMessagesOpen] = useState(false);

  // Workflow chaining states (price -> deposit, weight -> ship)
  const [transferDeposit, setTransferDeposit] = useState<{ value: string; nonce: number } | null>(
    null
  );
  const [transferShipWeight, setTransferShipWeight] = useState<{
    value: string;
    nonce: number;
  } | null>(null);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
  }, [settings.theme]);

  // Ctrl+K / Cmd+K shortcut to focus search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const inp = document.getElementById('tool-search-input') as HTMLInputElement | null;
        inp?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const updateSettings = (patch: Partial<SettingsState>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const canSee = (id: string): boolean => {
    if (!settings.accessT) return false;
    const meta = TOOLS_META.find((t) => t.id === id);
    if (!meta) return false;
    if (meta.restricted) {
      return settings.role === 'مدیر' || settings.role === 'حسابدار';
    }
    return true;
  };

  const isFav = (id: string) => settings.favs.includes(id);

  const toggleFav = (id: string) => {
    const next = isFav(id)
      ? settings.favs.filter((x) => x !== id)
      : [id, ...settings.favs];
    updateSettings({ favs: next });
  };

  const toggleGroup = (groupId: string) => {
    updateSettings({
      collapsed: {
        ...settings.collapsed,
        [groupId]: !settings.collapsed[groupId],
      },
    });
  };

  const allCollapsed = GROUPS_META.every((g) => Boolean(settings.collapsed[g.id]));
  const toggleAllGroups = () => {
    const next: Record<string, boolean> = {};
    GROUPS_META.forEach((g) => {
      next[g.id] = !allCollapsed;
    });
    updateSettings({ collapsed: next });
  };

  const normQuery = toEnDigits(search).trim().toLowerCase();

  const visibleIds = useMemo(() => {
    const set = new Set<string>();
    TOOLS_META.forEach((t) => {
      if (!canSee(t.id)) return;
      if (activeFilter === 'fav' && !settings.favs.includes(t.id)) return;
      if (
        activeFilter !== 'all' &&
        activeFilter !== 'fav' &&
        t.group !== activeFilter
      ) {
        return;
      }
      if (normQuery) {
        const hay = `${t.title} ${t.keywords} ${t.id}`.toLowerCase();
        if (!hay.includes(normQuery)) return;
      }
      set.add(t.id);
    });
    return set;
  }, [settings.role, settings.accessT, settings.favs, activeFilter, normQuery]);

  const favTools = TOOLS_META.filter(
    (t) => settings.favs.includes(t.id) && canSee(t.id)
  );

  const dueCareCount = useMemo(() => {
    const todayP = parseJalali(todayJalali());
    if (!todayP) return 0;
    return settings.careList.filter((item) => {
      if (item.done) return false;
      const d = parseJalali(item.dueDate);
      return d ? compareJalali(d, todayP) <= 0 : false;
    }).length;
  }, [settings.careList]);

  const jumpToTool = (id: string, group: string) => {
    if (settings.collapsed[group]) {
      updateSettings({
        collapsed: { ...settings.collapsed, [group]: false },
      });
    }
    setActiveFilter('all');
    setSearch('');
    setTimeout(() => {
      const el = document.getElementById(`tool-${id}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleSendToDeposit = (priceStr: string) => {
    setTransferDeposit({ value: priceStr, nonce: Date.now() });
    setQuickPriceOpen(false);
    jumpToTool('deposit', 'finance');
  };

  const handleSendWeightToShip = (kgStr: string) => {
    setTransferShipWeight({ value: kgStr, nonce: Date.now() });
    jumpToTool('ship', 'ops');
  };

  const filterTabs: { id: GroupFilter; label: string }[] = [
    { id: 'all', label: 'همه ابزارها' },
    { id: 'fav', label: `برگزیده‌ها (${toFaDigits(favTools.length)})` },
    { id: 'finance', label: 'قیمت و مالی' },
    { id: 'sizing', label: 'کفش و اکسسوری' },
    { id: 'garment', label: 'لباس چرمی' },
    { id: 'ops', label: 'ارسال و تولید' },
    { id: 'care', label: 'مراقبت مشتری' },
    { id: 'file', label: 'رسید PDF' },
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F5] dark:bg-[#12100E] text-[#1C1917] dark:text-[#F5F2EC] pb-20 transition-colors">
      {/* Top Bar (3-zone contract) */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#1C1917]/95 backdrop-blur-sm border-b border-[#E7E2DA] dark:border-[#2E2925]">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-[#5C2D12] dark:text-[#E59866] whitespace-nowrap shrink-0"
          >
            امپراطور چرم
          </a>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#57534E] dark:text-[#C4BDB5]">
            {GROUPS_META.slice(0, 5).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  setActiveFilter(g.id);
                  if (settings.collapsed[g.id]) toggleGroup(g.id);
                }}
                className="hover:text-[#1C1917] dark:hover:text-[#F5F2EC] transition-colors whitespace-nowrap shrink-0"
              >
                {g.title.split('(')[0].trim()}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="min-h-[40px] px-3.5 py-2 text-xs sm:text-sm font-medium bg-[#7C3F1D] text-white rounded-lg hover:bg-[#5C2D12] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Code2 className="w-4 h-4" />
            <span>خروجی، پشتیبان و تست</span>
          </button>
        </div>
      </header>

      <main id="top" className="max-w-6xl mx-auto px-3 sm:px-4 pt-5 space-y-4">
        {/* Workspace Heading + Utility Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 border-b border-[#E7E2DA] dark:border-[#2E2925] pb-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold">
              ابزارهای فروشگاه و کارگاه چرم
            </h1>
            <p className="text-xs sm:text-sm text-[#78716C] dark:text-[#A8A29E]">
              محاسبه‌گر قیمت، اقساط، سایزبندی کفش و لباس چرم، ارسال و یادآور مراقبت · آفلاین با ذخیره خودکار
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMessagesOpen(true)}
              className="min-h-[42px] px-3 text-xs sm:text-sm font-medium bg-white dark:bg-[#1C1917] border border-[#E7E2DA] dark:border-[#2E2925] rounded-lg hover:bg-[#FAF5F0] dark:hover:bg-[#26221F] inline-flex items-center gap-1.5 text-[#5C2D12] dark:text-[#E59866] whitespace-nowrap"
            >
              <MessageSquareText className="w-4 h-4" />
              <span>پیش‌فاکتور و پیام‌ها</span>
            </button>

            {dueCareCount > 0 && (
              <button
                type="button"
                onClick={() => jumpToTool('care', 'care')}
                className="min-h-[42px] px-3 text-xs font-medium bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-lg text-amber-900 dark:text-amber-300 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>{toFaDigits(dueCareCount)} یادآور امروز</span>
              </button>
            )}

            <select
              aria-label="نقش کاربر"
              value={settings.role}
              onChange={(e) => updateSettings({ role: e.target.value as UserRole })}
              className="min-h-[42px] px-3 bg-white dark:bg-[#1C1917] border border-[#E7E2DA] dark:border-[#2E2925] rounded-lg text-sm font-medium"
            >
              <option value="مدیر">نقش: مدیر</option>
              <option value="حسابدار">نقش: حسابدار</option>
              <option value="کارشناس فروش">نقش: کارشناس فروش</option>
            </select>

            <button
              type="button"
              onClick={() => updateSettings({ accessT: !settings.accessT })}
              className={`min-h-[42px] px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                settings.accessT
                  ? 'bg-white dark:bg-[#1C1917] border-[#E7E2DA] dark:border-[#2E2925] text-[#57534E] dark:text-[#C4BDB5]'
                  : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
              }`}
            >
              دسترسی t: {settings.accessT ? 'فعال' : 'غیرفعال'}
            </button>

            <button
              type="button"
              onClick={() =>
                updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
              }
              title={settings.theme === 'dark' ? 'حالت روز' : 'حالت شب چرمی'}
              aria-label={settings.theme === 'dark' ? 'حالت روز' : 'حالت شب چرمی'}
              className="min-h-[42px] min-w-[42px] bg-white dark:bg-[#1C1917] border border-[#E7E2DA] dark:border-[#2E2925] rounded-lg flex items-center justify-center text-[#57534E] dark:text-[#E59866] hover:bg-[#FAF5F0] dark:hover:bg-[#26221F]"
            >
              {settings.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {!settings.accessT ? (
          <div className="bg-white dark:bg-[#1C1917] border border-[#E7E2DA] dark:border-[#2E2925] rounded-xl p-8 text-center space-y-3">
            <Lock className="w-8 h-8 text-[#78716C] mx-auto" />
            <h2 className="text-lg font-semibold">دسترسی تب ابزارها غیرفعال است</h2>
            <p className="text-sm text-[#78716C] dark:text-[#A8A29E]">
              برای مشاهده‌ی ابزارها، کلید دسترسی <code className="font-mono">t</code> باید برای این نقش فعال باشد.
            </p>
            <button
              type="button"
              onClick={() => updateSettings({ accessT: true })}
              className="min-h-[42px] px-4 text-sm font-medium bg-[#7C3F1D] text-white rounded-lg"
            >
              فعال‌سازی دسترسی t
            </button>
          </div>
        ) : (
          <>
            {/* Search & Collapse All Row */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#78716C] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="tool-search-input"
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="جستجوی ابزار (Ctrl+K) — مثلاً: کفش، کت، اقساط، ارسال، بیعانه..."
                  className="w-full min-h-[44px] pr-10 pl-10 bg-white dark:bg-[#1C1917] border border-[#E7E2DA] dark:border-[#2E2925] rounded-xl text-base text-[#1C1917] dark:text-[#F5F2EC] placeholder:text-[#A8A29E] dark:placeholder:text-[#78716C] focus:outline-none focus:ring-2 focus:ring-[#7C3F1D]/30 focus:border-[#7C3F1D]"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="پاک کردن جستجو"
                    className="absolute left-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-[#78716C] hover:text-[#1C1917] dark:hover:text-[#F5F2EC]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={toggleAllGroups}
                className="min-h-[44px] px-3.5 rounded-xl border border-[#E7E2DA] dark:border-[#2E2925] bg-white dark:bg-[#1C1917] text-xs sm:text-sm font-medium text-[#57534E] dark:text-[#C4BDB5] hover:bg-[#FAF5F0] dark:hover:bg-[#26221F] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <ChevronsDownUp className="w-4 h-4" />
                <span>{allCollapsed ? 'باز کردن همه' : 'جمع‌کردن همه'}</span>
              </button>
            </div>

            {/* Single-Touch Category Filter Tabs (scrolls cleanly on 360px without horizontal page overflow) */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {filterTabs.map((tab) => {
                const active = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveFilter(tab.id)}
                    className={`min-h-[40px] px-3.5 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                      active
                        ? 'bg-[#7C3F1D] border-[#7C3F1D] text-white'
                        : 'bg-white dark:bg-[#1C1917] border-[#E7E2DA] dark:border-[#2E2925] text-[#57534E] dark:text-[#C4BDB5] hover:bg-[#FAF5F0] dark:hover:bg-[#26221F]'
                    }`}
                  >
                    {tab.id === 'fav' && (
                      <Star className={`w-3.5 h-3.5 ${active ? 'fill-white' : 'fill-amber-400 text-amber-500'}`} />
                    )}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Pinned Favorites Quick-Jump Strip */}
            {favTools.length > 0 && !normQuery && activeFilter === 'all' && (
              <div className="bg-white dark:bg-[#1C1917] border border-[#E7E2DA] dark:border-[#2E2925] rounded-xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#5C2D12] dark:text-[#E59866]">
                  <span>ابزارهای برگزیده ⭐ (همیشه در دسترس بالا)</span>
                  <span className="text-[#78716C] dark:text-[#A8A29E] font-normal">برای پرش کلیک کنید</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {favTools.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => jumpToTool(t.id, t.group)}
                      className="min-h-[40px] px-3 py-1.5 text-xs sm:text-sm font-medium bg-[#FAF8F5] dark:bg-[#141210] hover:bg-[#F3EDE4] dark:hover:bg-[#26221F] border border-[#E7E2DA] dark:border-[#2E2925] rounded-lg inline-flex items-center gap-1.5 transition-colors"
                    >
                      <span>{t.icon}</span>
                      <span>{t.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Empty search state */}
            {visibleIds.size === 0 ? (
              <div className="bg-white dark:bg-[#1C1917] border border-[#E7E2DA] dark:border-[#2E2925] rounded-xl p-8 text-center space-y-2">
                <p className="text-base font-medium">ابزاری با این مشخصات پیدا نشد.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setActiveFilter('all');
                  }}
                  className="text-sm text-[#7C3F1D] dark:text-[#E59866] underline"
                >
                  نمایش همه‌ی ابزارها
                </button>
              </div>
            ) : (
              /* Collapsible Groups */
              <div className="space-y-4">
                {GROUPS_META.map((group) => {
                  const groupTools = TOOLS_META.filter(
                    (t) => t.group === group.id && visibleIds.has(t.id)
                  );
                  if (groupTools.length === 0) return null;

                  // Auto-expand during search or specific filter
                  const isCollapsed =
                    !normQuery && activeFilter === 'all' && Boolean(settings.collapsed[group.id]);

                  const groupVisibleSet = new Set(groupTools.map((t) => t.id));

                  return (
                    <div
                      key={group.id}
                      id={`group-${group.id}`}
                      className="space-y-3"
                    >
                      <button
                        type="button"
                        onClick={() => toggleGroup(group.id)}
                        className="w-full min-h-[46px] px-4 py-2.5 bg-white dark:bg-[#1C1917] border border-[#E7E2DA] dark:border-[#2E2925] rounded-xl flex items-center justify-between gap-2 text-right hover:bg-[#FAF5F0] dark:hover:bg-[#26221F] transition-colors"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <h2 className="text-base font-bold truncate">{group.title}</h2>
                          <span className="text-xs text-[#78716C] dark:text-[#A8A29E] shrink-0">
                            · {toFaDigits(groupTools.length)} ابزار
                          </span>
                        </div>
                        {isCollapsed ? (
                          <ChevronDown className="w-5 h-5 text-[#78716C] dark:text-[#A8A29E] shrink-0" />
                        ) : (
                          <ChevronUp className="w-5 h-5 text-[#78716C] dark:text-[#A8A29E] shrink-0" />
                        )}
                      </button>

                      {!isCollapsed && (
                        <div>
                          {group.id === 'finance' ? (
                            <FinanceTools
                              settings={settings}
                              onUpdate={updateSettings}
                              isFav={isFav}
                              onToggleFav={toggleFav}
                              onOpenTable={setEditTable}
                              canSee={canSee}
                              visibleIds={groupVisibleSet}
                              onSendToDeposit={handleSendToDeposit}
                              transferDepositTotal={transferDeposit}
                            />
                          ) : group.id === 'sizing' ? (
                            <SizingTools
                              settings={settings}
                              isFav={isFav}
                              onToggleFav={toggleFav}
                              onOpenTable={setEditTable}
                              canSee={canSee}
                              visibleIds={groupVisibleSet}
                            />
                          ) : group.id === 'garment' ? (
                            <GarmentTools
                              settings={settings}
                              isFav={isFav}
                              onToggleFav={toggleFav}
                              onOpenTable={setEditTable}
                              canSee={canSee}
                              visibleIds={groupVisibleSet}
                            />
                          ) : (
                            <OperationsTools
                              settings={settings}
                              onUpdate={updateSettings}
                              isFav={isFav}
                              onToggleFav={toggleFav}
                              onOpenTable={setEditTable}
                              canSee={canSee}
                              visibleIds={groupVisibleSet}
                              onSendWeightToShip={handleSendWeightToShip}
                              transferShipWeight={transferShipWeight}
                            />
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>

      {/* Floating 🧮 Quick Price Button (opens ONLY `price` in quick modal) */}
      <button
        type="button"
        data-floating-calc="1"
        onClick={() => setQuickPriceOpen(true)}
        aria-label="محاسبه سریع قیمت"
        title="محاسبه سریع قیمت"
        className="fixed bottom-4 left-4 z-40 w-12 h-12 rounded-full bg-[#7C3F1D] hover:bg-[#5C2D12] text-white shadow-lg flex items-center justify-center transition-transform active:scale-95"
      >
        <Calculator className="w-5 h-5" />
      </button>

      {/* Quick Price Modal */}
      {quickPriceOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setQuickPriceOpen(false)}
        >
          <div
            className="bg-white dark:bg-[#1C1917] w-full sm:max-w-2xl rounded-t-2xl sm:rounded-2xl border border-[#E7E2DA] dark:border-[#2E2925] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#E7E2DA] dark:border-[#2E2925] bg-[#FAF8F5] dark:bg-[#141210]">
              <h3 className="text-base font-semibold">
                🧮 قیمت‌گذاری سریع با سود از قیمت فروش
              </h3>
              <button
                type="button"
                onClick={() => setQuickPriceOpen(false)}
                aria-label="بستن"
                className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-[#EFE9DF] dark:hover:bg-[#26221F] flex items-center justify-center text-[#57534E] dark:text-[#A8A29E]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <PriceToolInner
                settings={settings}
                onUpdate={updateSettings}
                onSendToDeposit={handleSendToDeposit}
              />
              <div className="pt-2 border-t border-[#F1EDE6] dark:border-[#2E2925] flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setQuickPriceOpen(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="min-h-[40px] px-3.5 text-xs sm:text-sm font-medium text-[#7C3F1D] dark:text-[#E59866] hover:bg-[#FAF5F0] dark:hover:bg-[#26221F] rounded-lg"
                >
                  همه‌ی ابزارها ←
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Editable Tables Modal */}
      <EditableTableModal
        tableKey={editTable}
        settings={settings}
        onUpdate={updateSettings}
        onClose={() => setEditTable(null)}
      />

      {/* Unified Quote Builder & Quick Templates Modal */}
      <QuickMessagesModal
        open={messagesOpen}
        onClose={() => setMessagesOpen(false)}
      />

      {/* Acceptance Tests, Backup & Vanilla Single-File HTML Export Modal */}
      <SingleFileExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        settings={settings}
        onUpdate={updateSettings}
      />
    </div>
  );
}
