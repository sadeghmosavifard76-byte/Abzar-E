import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Calculator,
  ChevronDown,
  ChevronUp,
  Code2,
  Coins,
  FileText,
  Home,
  LayoutGrid,
  Lock,
  MessageSquareText,
  Moon,
  Ruler,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Sun,
  Truck,
  Users,
  Wrench,
  X,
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
import { ToolSkinProvider } from './components/ToolCard';
import { LEATHER_ASSETS, ToolTileVisual } from './components/ToolVisuals';

type ShortcutKey = 'all' | 'fav' | 'care' | 'sizing' | 'finance';
type BottomTab = 'today' | 'orders' | 'customers' | 'tools';

const GROUP_SHORT_TITLE: Record<string, string> = {
  finance: 'قیمت و مالی',
  sizing: 'سایز و اندازه‌گیری',
  garment: 'لباس چرمی',
  ops: 'ارسال و تولید',
  care: 'چرم و مراقبت',
  file: 'فایل',
};

const GROUP_ICON: Record<string, React.ReactNode> = {
  finance: <Coins className="w-4 h-4 text-[#EAB967]" />,
  sizing: <Ruler className="w-4 h-4 text-[#EAB967]" />,
  garment: <Sparkles className="w-4 h-4 text-[#EAB967]" />,
  ops: <Truck className="w-4 h-4 text-[#EAB967]" />,
  care: <ShieldCheck className="w-4 h-4 text-[#EAB967]" />,
  file: <FileText className="w-4 h-4 text-[#EAB967]" />,
};

export default function App() {
  const [settings, setSettings] = useState<SettingsState>(() => loadSettings());
  const [search, setSearch] = useState('');
  const [shortcut, setShortcut] = useState<ShortcutKey>('all');
  const [bottomTab, setBottomTab] = useState<BottomTab>('tools');
  const [selectedToolId, setSelectedToolId] = useState<string>('price');
  const [mobileDetailOpen, setMobileDetailOpen] = useState<boolean>(false);

  const [quickPriceOpen, setQuickPriceOpen] = useState(false);
  const [editTable, setEditTable] = useState<EditableTableKey | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [messagesOpen, setMessagesOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [heroImgErr, setHeroImgErr] = useState(false);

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

  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
  }, [settings.theme]);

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

  const normQuery = toEnDigits(search).trim().toLowerCase();

  const visibleIds = useMemo(() => {
    const set = new Set<string>();
    TOOLS_META.forEach((t) => {
      if (!canSee(t.id)) return;
      if (shortcut === 'fav' && !settings.favs.includes(t.id)) return;
      if (shortcut === 'finance' && t.group !== 'finance') return;
      if (shortcut === 'care' && t.group !== 'care') return;
      if (shortcut === 'sizing' && t.group !== 'sizing' && t.group !== 'garment') return;
      if (normQuery) {
        const hay = `${t.title} ${t.keywords} ${t.id}`.toLowerCase();
        if (!hay.includes(normQuery)) return;
      }
      set.add(t.id);
    });
    return set;
  }, [settings.role, settings.accessT, settings.favs, shortcut, normQuery]);

  const dueCareCount = useMemo(() => {
    const todayP = parseJalali(todayJalali());
    if (!todayP) return 0;
    return settings.careList.filter((item) => {
      if (item.done) return false;
      const d = parseJalali(item.dueDate);
      return d ? compareJalali(d, todayP) <= 0 : false;
    }).length;
  }, [settings.careList]);

  const activeMeta = useMemo(() => {
    const found = TOOLS_META.find((t) => t.id === selectedToolId);
    if (found && canSee(found.id)) return found;
    return TOOLS_META.find((t) => canSee(t.id)) || TOOLS_META[0];
  }, [selectedToolId, settings.role, settings.accessT]);

  const openTool = (id: string) => {
    setSelectedToolId(id);
    setBottomTab('tools');
    setMobileDetailOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSendToDeposit = (priceStr: string) => {
    setTransferDeposit({ value: priceStr, nonce: Date.now() });
    setQuickPriceOpen(false);
    openTool('deposit');
  };

  const handleSendWeightToShip = (kgStr: string) => {
    setTransferShipWeight({ value: kgStr, nonce: Date.now() });
    openTool('ship');
  };

  const renderToolById = (toolId: string, onBackHandler?: () => void) => {
    const singleSet = new Set([toolId]);
    const meta = TOOLS_META.find((t) => t.id === toolId);
    if (!meta) return null;

    if (meta.group === 'finance') {
      return (
        <FinanceTools
          settings={settings}
          onUpdate={updateSettings}
          isFav={isFav}
          onToggleFav={toggleFav}
          onOpenTable={setEditTable}
          canSee={canSee}
          visibleIds={singleSet}
          onBack={onBackHandler}
          onSendToDeposit={handleSendToDeposit}
          transferDepositTotal={transferDeposit}
        />
      );
    }
    if (meta.group === 'sizing') {
      return (
        <SizingTools
          settings={settings}
          isFav={isFav}
          onToggleFav={toggleFav}
          onOpenTable={setEditTable}
          canSee={canSee}
          visibleIds={singleSet}
          onBack={onBackHandler}
        />
      );
    }
    if (meta.group === 'garment') {
      return (
        <GarmentTools
          settings={settings}
          isFav={isFav}
          onToggleFav={toggleFav}
          onOpenTable={setEditTable}
          canSee={canSee}
          visibleIds={singleSet}
          onBack={onBackHandler}
        />
      );
    }
    return (
      <OperationsTools
        settings={settings}
        onUpdate={updateSettings}
        isFav={isFav}
        onToggleFav={toggleFav}
        onOpenTable={setEditTable}
        canSee={canSee}
        visibleIds={singleSet}
        onBack={onBackHandler}
        onSendWeightToShip={handleSendWeightToShip}
        transferShipWeight={transferShipWeight}
      />
    );
  };

  const shortcutItems: { key: ShortcutKey; label: string; icon: React.ReactNode }[] = [
    {
      key: 'fav',
      label: 'ویژه‌ها',
      icon: <Star className="w-5 h-5 fill-[#E8B763] text-[#E8B763]" />,
    },
    {
      key: 'care',
      label: 'مراقبت',
      icon: <ShieldCheck className="w-5 h-5 text-[#9C5C1D] dark:text-[#E8B763]" />,
    },
    {
      key: 'sizing',
      label: 'اندازه‌گیری',
      icon: <Ruler className="w-5 h-5 text-[#9C5C1D] dark:text-[#E8B763]" />,
    },
    {
      key: 'finance',
      label: 'مالی',
      icon: <Coins className="w-5 h-5 text-[#9C5C1D] dark:text-[#E8B763]" />,
    },
  ];

  // Tools Hub Card (Matches Screen 1 of the mockup)
  const renderHubPanel = () => (
    <div className="rounded-3xl overflow-hidden bg-[#F5EDE1] dark:bg-[#19100B] border border-[#E2D2BC] dark:border-[#493223] shadow-[0_12px_32px_-12px_rgba(38,20,9,0.22)]">
      {/* Dark Espresso Pebbled Leather Hero Header */}
      <div className="relative leather-surface px-4 pt-4 pb-10">
        {!heroImgErr && (
          <img
            src={LEATHER_ASSETS.heroBg}
            alt="بافت چرم قهوه‌ای امپراطور چرم"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgErr(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-55 mix-blend-overlay pointer-events-none"
          />
        )}
        <div className="relative z-10 space-y-3.5">
          {/* Top Bar inside hero */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="تنظیمات نقش و ابزارها"
                title="تنظیمات، نقش و تست پذیرش"
                className="w-9 h-9 rounded-xl bg-[#2A1A10]/85 border border-[#C68D3E]/40 text-[#EAB967] flex items-center justify-center hover:bg-[#3A2416]"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <div>
                <h1 className="text-lg font-extrabold text-[#FAF1E4] leading-none">ابزارها</h1>
                <span className="text-[11px] text-[#D7BE9D]">امپراطور چرم · {settings.role}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openTool('care')}
              aria-label="یادآور مراقبت مشتری"
              className="relative w-9 h-9 rounded-xl bg-[#2A1A10]/85 border border-[#C68D3E]/40 text-[#FAF1E4] flex items-center justify-center hover:bg-[#3A2416]"
            >
              <Bell className="w-4 h-4 text-[#EAB967]" />
              {dueCareCount > 0 && (
                <span className="absolute -top-1 -left-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-[#1B100A] text-[10px] font-extrabold flex items-center justify-center">
                  {toFaDigits(dueCareCount)}
                </span>
              )}
            </button>
          </div>

          {/* Search Pill Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#7D6652] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="tool-search-input"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجو در ابزارها..."
              className="w-full min-h-[42px] pr-4 pl-10 rounded-2xl bg-[#FFFDF9] text-[#22150D] placeholder:text-[#8A735E] border border-[#E6D4BC] shadow-sm focus:outline-none focus:ring-2 focus:ring-[#E2AB55]/50"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="پاک کردن جستجو"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-[#7D6652]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Quick Utility Drawer (toggled by 4-square Grid icon in hero) */}
      {menuOpen && (
        <div className="mx-3 -mt-6 mb-3 relative z-20 p-3 rounded-2xl bg-[#FFFDF9] dark:bg-[#23160E] border border-[#DFCEB8] dark:border-[#513726] shadow-md space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold text-[#5C2D12] dark:text-[#F9D896]">
            <span>کنترل‌های فروشگاه و پشتیبان</span>
            <button type="button" onClick={() => setMenuOpen(false)} className="text-[#7D6652]">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="نقش کاربر"
              value={settings.role}
              onChange={(e) => updateSettings({ role: e.target.value as UserRole })}
              className="min-h-[40px] px-2.5 rounded-xl border border-[#DFCEB8] dark:border-[#4D3423] bg-[#FAF4EA] dark:bg-[#140C08] text-xs font-semibold"
            >
              <option value="مدیر">نقش: مدیر</option>
              <option value="حسابدار">نقش: حسابدار</option>
              <option value="کارشناس فروش">نقش: کارشناس فروش</option>
            </select>
            <button
              type="button"
              onClick={() => updateSettings({ accessT: !settings.accessT })}
              className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-semibold ${
                settings.accessT
                  ? 'border-[#DFCEB8] dark:border-[#4D3423] bg-[#FAF4EA] dark:bg-[#140C08]'
                  : 'border-red-300 bg-red-50 text-red-700'
              }`}
            >
              دسترسی t: {settings.accessT ? 'فعال' : 'غیرفعال'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setMessagesOpen(true);
              }}
              className="min-h-[40px] px-2.5 rounded-xl border border-[#DFCEB8] dark:border-[#4D3423] bg-[#FAF4EA] dark:bg-[#140C08] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <MessageSquareText className="w-3.5 h-3.5 text-[#9C5C1D]" />
              <span>پیش‌فاکتور سریع</span>
            </button>
            <button
              type="button"
              onClick={() =>
                updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
              }
              className="min-h-[40px] px-2.5 rounded-xl border border-[#DFCEB8] dark:border-[#4D3423] bg-[#FAF4EA] dark:bg-[#140C08] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              {settings.theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#E8B763]" />
                  <span>حالت روز</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#7C3F1D]" />
                  <span>حالت شب</span>
                </>
              )}
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setExportOpen(true);
            }}
            className="w-full min-h-[40px] px-3 rounded-xl gold-cta text-xs font-bold inline-flex items-center justify-center gap-1.5"
          >
            <Code2 className="w-4 h-4" />
            <span>خروجی تک‌فایل، پشتیبان و تست پذیرش</span>
          </button>
        </div>
      )}

      {/* 4 Category Shortcut Cards overlapping leather header */}
      <div className="px-3 -mt-6 relative z-10 grid grid-cols-4 gap-2">
        {shortcutItems.map((sc) => {
          const isFeaturedDark = sc.key === 'fav' && shortcut === 'all';
          const isActive = shortcut === sc.key || isFeaturedDark;
          return (
            <button
              key={sc.key}
              type="button"
              onClick={() => setShortcut((prev) => (prev === sc.key ? 'all' : sc.key))}
              className={`rounded-2xl py-2.5 px-1.5 flex flex-col items-center justify-center gap-1.5 transition-all ${
                shortcut === sc.key
                  ? 'leather-surface leather-stitch text-[#FAF2E6] ring-2 ring-[#E4AC55]'
                  : isFeaturedDark
                  ? 'leather-surface leather-stitch text-[#FAF2E6]'
                  : 'cream-tile text-[#24150D] dark:text-[#FAF2E6] hover:border-[#C99B5E]'
              }`}
            >
              <div className="w-8 h-8 rounded-xl flex items-center justify-center">
                {sc.icon}
              </div>
              <span className="text-[11px] font-bold whitespace-nowrap">{sc.label}</span>
            </button>
          );
        })}
      </div>

      {/* Accordion Groups List */}
      <div className="p-3 pt-3.5 space-y-2.5">
        {!settings.accessT ? (
          <div className="cream-tile rounded-2xl p-6 text-center space-y-2.5">
            <Lock className="w-7 h-7 text-[#9C5C1D] mx-auto" />
            <p className="text-sm font-bold">دسترسی تب ابزارها غیرفعال است</p>
            <button
              type="button"
              onClick={() => updateSettings({ accessT: true })}
              className="min-h-[40px] px-4 rounded-xl gold-cta text-xs font-bold"
            >
              فعال‌سازی دسترسی t
            </button>
          </div>
        ) : visibleIds.size === 0 ? (
          <div className="cream-tile rounded-2xl p-6 text-center space-y-2">
            <p className="text-sm font-semibold">ابزاری با این جستجو پیدا نشد.</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setShortcut('all');
              }}
              className="text-xs font-bold text-[#9C5C1D] dark:text-[#E8B763] underline"
            >
              نمایش همه‌ی ابزارها
            </button>
          </div>
        ) : (
          GROUPS_META.map((group) => {
            const groupTools = TOOLS_META.filter(
              (t) => t.group === group.id && visibleIds.has(t.id)
            );
            if (groupTools.length === 0) return null;

            const isAutoExpand = Boolean(normQuery) || shortcut !== 'all';
            const isCollapsed = !isAutoExpand && Boolean(settings.collapsed[group.id]);

            return (
              <div key={group.id} className="space-y-2">
                {/* Dark Espresso Stitched Accordion Header */}
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="w-full min-h-[48px] px-3.5 py-2.5 rounded-2xl leather-surface leather-stitch flex items-center justify-between gap-2 text-right transition-transform active:scale-[0.99]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-[#382316] border border-[#D49A45]/40 flex items-center justify-center shrink-0">
                      {GROUP_ICON[group.id]}
                    </div>
                    <span className="text-sm font-bold text-[#FAF1E4] truncate">
                      {GROUP_SHORT_TITLE[group.id] || group.title}
                    </span>
                    <span className="text-[11px] text-[#D7BE9D] shrink-0">
                      ({toFaDigits(groupTools.length)})
                    </span>
                  </div>
                  {isCollapsed ? (
                    <ChevronDown className="w-5 h-5 text-[#EAB967] shrink-0" />
                  ) : (
                    <ChevronUp className="w-5 h-5 text-[#EAB967] shrink-0" />
                  )}
                </button>

                {/* 3-Column Visual Leather Tile Grid matching Screen 1 */}
                {!isCollapsed && (
                  <div className="grid grid-cols-3 gap-2 pt-0.5 pb-1">
                    {groupTools.map((tool) => {
                      const activeTile = activeMeta?.id === tool.id;
                      return (
                        <button
                          key={tool.id}
                          type="button"
                          onClick={() => openTool(tool.id)}
                          className={`cream-tile rounded-2xl p-2 flex flex-col items-center justify-between gap-1.5 text-center transition-all hover:border-[#C99B5E] active:scale-[0.97] min-h-[104px] ${
                            activeTile ? 'ring-2 ring-[#D99F45]' : ''
                          }`}
                        >
                          <ToolTileVisual toolId={tool.id} />
                          <span className="text-[11px] font-bold leading-tight text-[#2A190E] dark:text-[#FAF1E4] line-clamp-2">
                            {tool.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  // Today View (Bottom Tab: امروز)
  const renderTodayView = () => (
    <div className="space-y-4">
      <div className="leather-surface leather-stitch rounded-3xl p-5 text-[#FAF2E6] space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-[#F9D896]">امروز در امپراطور چرم</h2>
            <p className="text-xs text-[#D7BE9D]">تاریخ امروز: {toFaDigits(todayJalali())}</p>
          </div>
          <span className="px-3 py-1 rounded-xl bg-[#382316] border border-[#D49A45]/40 text-xs font-bold text-[#EAB967]">
            نقش: {settings.role}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
          <div className="rounded-2xl bg-[#160D08]/80 border border-[#5B3E28] p-3">
            <span className="text-[11px] text-[#C7B095] block">یادآور مراقبت سررسید</span>
            <strong className="text-lg text-[#F9D896]">{toFaDigits(dueCareCount)} مشتری</strong>
          </div>
          <div className="rounded-2xl bg-[#160D08]/80 border border-[#5B3E28] p-3">
            <span className="text-[11px] text-[#C7B095] block">ابزارهای برگزیده</span>
            <strong className="text-lg text-[#F9D896]">{toFaDigits(settings.favs.length)} ابزار</strong>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-2xl bg-[#160D08]/80 border border-[#5B3E28] p-3">
            <span className="text-[11px] text-[#C7B095] block">سود پیش‌فرض</span>
            <strong className="text-lg text-[#F9D896]">{toFaDigits(settings.mg)}٪</strong>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => openTool('price')}
            className="flex-1 min-h-[42px] px-3 rounded-xl gold-cta text-xs font-bold"
          >
            محاسبه قیمت جدید
          </button>
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#2C1C12] border border-[#5B3D28] text-xs font-bold text-[#FAF2E6]"
          >
            پشتیبان و تست پذیرش
          </button>
        </div>
      </div>

      {renderToolById('price')}
    </div>
  );

  // Orders View (Bottom Tab: سفارش‌ها)
  const renderOrdersView = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 px-1">
        <h2 className="text-lg font-extrabold text-[#24150D] dark:text-[#F9D896]">
          ابزارهای سفارش، بیعانه و رسید پستی
        </h2>
        <button
          type="button"
          onClick={() => setMessagesOpen(true)}
          className="min-h-[40px] px-3 rounded-xl gold-cta text-xs font-bold inline-flex items-center gap-1.5"
        >
          <MessageSquareText className="w-4 h-4" />
          <span>پیش‌فاکتور سریع</span>
        </button>
      </div>
      {renderToolById('deposit')}
      {renderToolById('pdf')}
    </div>
  );

  // Customers View (Bottom Tab: مشتریان)
  const renderCustomersView = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 px-1">
        <h2 className="text-lg font-extrabold text-[#24150D] dark:text-[#F9D896]">
          مراقبت از چرم و راهنمای مشتری
        </h2>
        <button
          type="button"
          onClick={() => setMessagesOpen(true)}
          className="min-h-[40px] px-3 rounded-xl gold-cta text-xs font-bold inline-flex items-center gap-1.5"
        >
          <MessageSquareText className="w-4 h-4" />
          <span>پیام‌های آماده</span>
        </button>
      </div>
      {renderToolById('care')}
      {renderToolById('footguide')}
      {renderToolById('fitchat')}
      {renderToolById('leathertype')}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#EFE5D8] dark:bg-[#120B07] text-[#22150D] dark:text-[#FAF2E6] pb-20 overflow-x-hidden transition-colors">
      <main className="max-w-7xl mx-auto px-3 sm:px-5 pt-3 sm:pt-5">
        {bottomTab === 'today' ? (
          <div className="max-w-3xl mx-auto">{renderTodayView()}</div>
        ) : bottomTab === 'orders' ? (
          <div className="max-w-4xl mx-auto">{renderOrdersView()}</div>
        ) : bottomTab === 'customers' ? (
          <div className="max-w-3xl mx-auto">{renderCustomersView()}</div>
        ) : (
          /* Tools Tab: Responsive 2-column leather studio on Desktop, 2-screen drilldown on Mobile matching mockup */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Hub Screen: visible on desktop always, visible on mobile when mobileDetailOpen is false */}
            <div
              className={`lg:col-span-5 xl:col-span-4 ${
                mobileDetailOpen ? 'hidden lg:block' : 'block'
              }`}
            >
              {renderHubPanel()}
            </div>

            {/* Active Tool Detail Workbench: visible on desktop always, visible on mobile when mobileDetailOpen is true */}
            <div
              className={`lg:col-span-7 xl:col-span-8 space-y-3 ${
                mobileDetailOpen ? 'block' : 'hidden lg:block'
              }`}
            >
              {/* Desktop slim studio toolbar */}
              <div className="hidden lg:flex items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-[#FAF5ED] dark:bg-[#1E130D] border border-[#E3D3BE] dark:border-[#493223]">
                <div className="flex items-center gap-2">
                  <select
                    aria-label="نقش کاربر دسکتاپ"
                    value={settings.role}
                    onChange={(e) => updateSettings({ role: e.target.value as UserRole })}
                    className="min-h-[38px] px-2.5 rounded-xl border border-[#DFCEB8] dark:border-[#4D3423] bg-[#FFFDF9] dark:bg-[#140C08] text-xs font-semibold"
                  >
                    <option value="مدیر">نقش: مدیر</option>
                    <option value="حسابدار">نقش: حسابدار</option>
                    <option value="کارشناس فروش">نقش: کارشناس فروش</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => updateSettings({ accessT: !settings.accessT })}
                    className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-semibold ${
                      settings.accessT
                        ? 'border-[#DFCEB8] dark:border-[#4D3423] bg-[#FFFDF9] dark:bg-[#140C08]'
                        : 'border-red-300 bg-red-50 text-red-700'
                    }`}
                  >
                    دسترسی t: {settings.accessT ? 'فعال' : 'غیرفعال'}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMessagesOpen(true)}
                    className="min-h-[38px] px-3 rounded-xl border border-[#DFCEB8] dark:border-[#4D3423] bg-[#FFFDF9] dark:bg-[#140C08] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <MessageSquareText className="w-3.5 h-3.5 text-[#9C5C1D]" />
                    <span>پیش‌فاکتور</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportOpen(true)}
                    className="min-h-[38px] px-3 rounded-xl gold-cta text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>خروجی، پشتیبان و تست</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
                    }
                    aria-label="تغییر تم"
                    className="min-h-[38px] min-w-[38px] rounded-xl border border-[#DFCEB8] dark:border-[#4D3423] bg-[#FFFDF9] dark:bg-[#140C08] flex items-center justify-center"
                  >
                    {settings.theme === 'dark' ? (
                      <Sun className="w-4 h-4 text-[#E8B763]" />
                    ) : (
                      <Moon className="w-4 h-4 text-[#7C3F1D]" />
                    )}
                  </button>
                </div>
              </div>

              {!settings.accessT ? (
                <div className="cream-tile rounded-3xl p-8 text-center space-y-3">
                  <Lock className="w-8 h-8 text-[#9C5C1D] mx-auto" />
                  <h2 className="text-lg font-bold">دسترسی تب ابزارها غیرفعال است</h2>
                  <button
                    type="button"
                    onClick={() => updateSettings({ accessT: true })}
                    className="min-h-[42px] px-4 text-sm font-bold gold-cta rounded-xl"
                  >
                    فعال‌سازی دسترسی t
                  </button>
                </div>
              ) : activeMeta ? (
                renderToolById(
                  activeMeta.id,
                  mobileDetailOpen ? () => setMobileDetailOpen(false) : undefined
                )
              ) : null}
            </div>
          </div>
        )}
      </main>

      {/* Floating 🧮 Quick Price Button (Acceptance #7 — always opens ONLY `price` in modal) */}
      <button
        type="button"
        data-floating-calc="1"
        onClick={() => setQuickPriceOpen(true)}
        aria-label="محاسبه سریع قیمت"
        title="محاسبه سریع قیمت"
        className="fixed bottom-16 left-3 sm:left-5 z-40 w-12 h-12 rounded-2xl gold-cta flex items-center justify-center transition-transform active:scale-95 border border-[#FFF1CE]/60"
      >
        <Calculator className="w-5 h-5" />
      </button>

      {/* Fixed Bottom Navigation Bar matching Screen 1 (compact 56px height) */}
      <nav
        aria-label="ناوبری اصلی"
        className="fixed bottom-0 inset-x-0 z-30 h-14 leather-surface border-t border-[#5A3D28] px-2 sm:px-4"
      >
        <div className="max-w-xl mx-auto h-full grid grid-cols-4 gap-1.5 items-center py-1.5">
          {[
            { id: 'today' as BottomTab, label: 'امروز', icon: Home },
            { id: 'orders' as BottomTab, label: 'سفارش‌ها', icon: ShoppingBag },
            { id: 'customers' as BottomTab, label: 'مشتریان', icon: Users },
            { id: 'tools' as BottomTab, label: 'ابزارها', icon: Wrench },
          ].map((item) => {
            const Icon = item.icon;
            const active = bottomTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setBottomTab(item.id);
                  if (item.id === 'tools') setMobileDetailOpen(false);
                }}
                className={`h-full rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold transition-all ${
                  active
                    ? 'gold-cta shadow-md'
                    : 'text-[#D7BE9D] hover:text-[#FAF2E6]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Quick Price Modal */}
      {quickPriceOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setQuickPriceOpen(false)}
        >
          <div
            className="leather-surface leather-stitch text-[#FAF2E6] w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#4D3423]">
              <h3 className="text-base font-bold text-[#F9D896]">
                🧮 قیمت‌گذاری سریع با سود از قیمت فروش
              </h3>
              <button
                type="button"
                onClick={() => setQuickPriceOpen(false)}
                aria-label="بستن"
                className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-[#3A2519] flex items-center justify-center text-[#EAB967]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <ToolSkinProvider skin="leather">
                <PriceToolInner
                  settings={settings}
                  onUpdate={updateSettings}
                  onSendToDeposit={handleSendToDeposit}
                />
              </ToolSkinProvider>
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
