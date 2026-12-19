import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Calculator,
  ChevronDown,
  Code2,
  Coins,
  FileText,
  LayoutGrid,
  Lock,
  MessageSquareText,
  Moon,
  Palette,
  QrCode,
  Ruler,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Sun,
  Truck,
  WifiOff,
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
import {
  compareJalali,
  normalizeSearchText,
  parseJalali,
  todayJalali,
  toFaDigits,
} from './utils/persian';
import { FinanceTools } from './components/tools/FinanceTools';
import { SizingTools } from './components/tools/SizingTools';
import { GarmentTools } from './components/tools/GarmentTools';
import { OperationsTools } from './components/tools/OperationsTools';
import { QuickMessagesTool } from './components/tools/QuickMessagesTool';
import { EditableTableKey, EditableTableModal } from './components/EditableTableModal';
import { SingleFileExportModal } from './components/SingleFileExportModal';
import { QuickMessagesModal } from './components/QuickMessagesModal';
import { LEATHER_ASSETS, ToolTileVisual } from './components/ToolVisuals';
import { PWAInstallButton } from './components/PWAInstallButton';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { Emblem3D, Tilt3D } from './components/Motion3D';
import { ThemeStudioControls, ThemeStudioModal } from './components/ThemeStudioModal';
import { getPaletteMeta } from './data/themes';
import { FloatingCalculator } from './components/FloatingCalculator';
import { BarcodeParcelCenter } from './components/BarcodeParcelCenter';

type ShortcutKey = 'all' | 'fav' | 'care' | 'sizing' | 'finance';
type BottomTab = 'tools' | 'messages' | 'dispatch' | 'workspace';

const GROUP_SHORT_TITLE: Record<string, string> = {
  finance: 'قیمت و مالی',
  sizing: 'سایز و اندازه‌گیری',
  garment: 'لباس چرمی',
  ops: 'ارسال و تولید',
  care: 'چرم، مراقبت و پیام‌ها',
  file: 'بارکد، رسید پستی و PDF',
};

const GROUP_ICON: Record<string, React.ReactNode> = {
  finance: <Coins className="w-4 h-4 text-[var(--accent-hi)]" />,
  sizing: <Ruler className="w-4 h-4 text-[var(--accent-hi)]" />,
  garment: <Sparkles className="w-4 h-4 text-[var(--accent-hi)]" />,
  ops: <Truck className="w-4 h-4 text-[var(--accent-hi)]" />,
  care: <ShieldCheck className="w-4 h-4 text-[var(--accent-hi)]" />,
  file: <FileText className="w-4 h-4 text-[var(--accent-hi)]" />,
};

export default function App() {
  const [settings, setSettings] = useState<SettingsState>(() => loadSettings());
  const [search, setSearch] = useState('');
  const [shortcut, setShortcut] = useState<ShortcutKey>('all');
  const [bottomTab, setBottomTab] = useState<BottomTab>('tools');
  const [messagesSubTab, setMessagesSubTab] = useState<'messages' | 'fitchat' | 'footguide'>(
    'messages'
  );
  const [dispatchSubTab, setDispatchSubTab] = useState<'pdf' | 'barcode' | 'ship' | 'eta'>('pdf');
  const [selectedToolId, setSelectedToolId] = useState<string>('price');
  const [mobileDetailOpen, setMobileDetailOpen] = useState<boolean>(false);

  const [calcOpen, setCalcOpen] = useState(false);
  const [editTable, setEditTable] = useState<EditableTableKey | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [messagesOpen, setMessagesOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [heroImgErr, setHeroImgErr] = useState(false);
  const [parcelCenterOpen, setParcelCenterOpen] = useState(false);
  const pushedParcelHistoryRef = useRef(false);
  const isOnline = useOnlineStatus();

  const [transferDeposit, setTransferDeposit] = useState<{ value: string; nonce: number } | null>(
    null
  );
  const [transferShipWeight, setTransferShipWeight] = useState<{
    value: string;
    nonce: number;
  } | null>(null);
  const [transferTracking, setTransferTracking] = useState<{
    value: string;
    nonce: number;
  } | null>(null);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    const isDark = settings.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.setAttribute('data-palette', settings.palette || 'emperor');
    document.documentElement.setAttribute('data-motion', settings.motion3d === false ? 'off' : 'on');
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      const pal = getPaletteMeta(settings.palette);
      metaTheme.setAttribute('content', isDark ? pal.themeColorDark : pal.themeColorLight);
    }
  }, [settings.theme, settings.palette, settings.motion3d]);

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

  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      const state = e.state as { emperorView?: string } | null;
      if (state?.emperorView === 'barcode-parcel') {
        pushedParcelHistoryRef.current = true;
        setParcelCenterOpen(true);
      } else if (pushedParcelHistoryRef.current) {
        pushedParcelHistoryRef.current = false;
        setParcelCenterOpen(false);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const openParcelCenter = () => {
    if (parcelCenterOpen) return;
    try {
      const cur = window.history.state as { emperorView?: string } | null;
      if (cur?.emperorView !== 'barcode-parcel') {
        window.history.pushState({ ...(cur || {}), emperorView: 'barcode-parcel' }, '');
      }
      pushedParcelHistoryRef.current = true;
    } catch {
      pushedParcelHistoryRef.current = false;
    }
    setParcelCenterOpen(true);
  };

  const closeParcelCenter = () => {
    if (pushedParcelHistoryRef.current) {
      window.history.back();
    } else {
      setParcelCenterOpen(false);
    }
  };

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

  const isGroupCollapsed = (groupId: string) => {
    if (groupId in settings.collapsed) return Boolean(settings.collapsed[groupId]);
    // Keep finance expanded on initial load so the hub stays compact & scannable
    return groupId !== 'finance';
  };

  const toggleGroup = (groupId: string) => {
    updateSettings({
      collapsed: {
        ...settings.collapsed,
        [groupId]: !isGroupCollapsed(groupId),
      },
    });
  };

  const normQuery = normalizeSearchText(search);

  const visibleIds = useMemo(() => {
    const set = new Set<string>();
    TOOLS_META.forEach((t) => {
      if (!canSee(t.id)) return;
      if (shortcut === 'fav' && !settings.favs.includes(t.id)) return;
      if (shortcut === 'finance' && t.group !== 'finance') return;
      if (shortcut === 'care' && t.group !== 'care') return;
      if (shortcut === 'sizing' && t.group !== 'sizing' && t.group !== 'garment') return;
      if (normQuery) {
        const hay = normalizeSearchText(`${t.title} ${t.desc} ${t.keywords} ${t.id}`);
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
    if (id === 'barcode') {
      openParcelCenter();
      return;
    }
    setSelectedToolId(id);
    setBottomTab('tools');
    setMobileDetailOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSendToDeposit = (priceStr: string) => {
    setTransferDeposit({ value: priceStr, nonce: Date.now() });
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

    if (toolId === 'messages') {
      return (
        <QuickMessagesTool
          settings={settings}
          onUpdate={updateSettings}
          isFav={isFav}
          onToggleFav={toggleFav}
          onBack={onBackHandler}
        />
      );
    }

    if (toolId === 'barcode') {
      return (
        <div className="atelier-card rounded-3xl p-6 text-center space-y-3">
          <QrCode className="w-8 h-8 mx-auto text-[var(--accent)]" />
          <h3 className="text-base font-extrabold">بارکدخوان و مدیریت مرسولات پستی</h3>
          <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
            صفحه کامل خواندن PDF با موتور اختصاصی PDFX، رمزگشایی بارکدهای فونتی Code 128، گزارش‌گیری و صف پیامک آماده است.
          </p>
          <button
            type="button"
            onClick={openParcelCenter}
            className="min-h-[42px] px-5 rounded-xl gold-cta text-xs font-bold"
          >
            باز کردن تمام‌صفحه ابزار
          </button>
        </div>
      );
    }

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
        transferTracking={transferTracking}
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

  // Tools Hub Card
  const renderHubPanel = () => (
    <div className="motion-enter rounded-3xl overflow-hidden atelier-card shadow-[0_14px_36px_-14px_rgba(24,14,8,0.28)]">
      {/* Leather Hero Header with 3D Emblem & Ambient Glint */}
      <div className="relative leather-surface px-4 pt-4 pb-10 overflow-hidden">
        {!heroImgErr && (
          <img
            src={LEATHER_ASSETS.heroBg}
            alt="بافت چرم طبیعی امپراطور چرم"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgErr(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-50 mix-blend-overlay pointer-events-none"
          />
        )}
        <div className="hero-ambient-glint absolute -top-12 -right-12 w-56 h-56 rounded-full pointer-events-none" />
        <div className="relative z-10 space-y-3.5">
          {/* Top Bar inside hero */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <Emblem3D
                size={44}
                onClick={() => setThemeOpen(true)}
                title="Emperor Tools · کلیک برای تغییر تم"
              />
              <div className="min-w-0">
                <h1 className="text-lg font-extrabold text-[var(--leather-text)] leading-none tracking-wide">
                  <span dir="ltr">Emperor Tools</span>
                </h1>
                <span className="text-[11px] text-[var(--leather-sub)] block mt-1 truncate">
                  امپراطور چرم · {toFaDigits(TOOLS_META.length)} ابزار کاربردی
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setThemeOpen(true)}
                aria-label="تغییر تم و رنگ صفحه"
                title="تغییر تم، رنگ و افکت سه‌بعدی"
                className="w-9 h-9 rounded-xl bg-black/25 border border-[var(--accent)]/40 text-[var(--accent-hi)] flex items-center justify-center hover:bg-black/40 transition-all active:scale-95"
              >
                <Palette className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="دسترسی سریع"
                title="دسترسی سریع و خروجی"
                className="w-9 h-9 rounded-xl bg-black/25 border border-[var(--accent)]/40 text-[var(--accent-hi)] flex items-center justify-center hover:bg-black/40 transition-all active:scale-95"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => openTool('care')}
                aria-label="محاسبه زمان مراقبت چرم"
                className="relative w-9 h-9 rounded-xl bg-black/25 border border-[var(--accent)]/40 text-[var(--leather-text)] flex items-center justify-center hover:bg-black/40 transition-all active:scale-95"
              >
                <Bell className="w-4 h-4 text-[var(--accent-hi)]" />
                {dueCareCount > 0 && (
                  <span className="absolute -top-1 -left-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-[#1B100A] text-[10px] font-extrabold flex items-center justify-center">
                    {toFaDigits(dueCareCount)}
                  </span>
                )}
              </button>
            </div>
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
        <div className="mx-3 -mt-6 mb-3 relative z-20 p-3 rounded-2xl bg-[#FFFDF9] dark:bg-[#23160E] border border-[#DFCEB8] dark:border-[#513726] shadow-md space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-[#5C2D12] dark:text-[#F9D896]">
            <span>دسترسی سریع</span>
            <button type="button" onClick={() => setMenuOpen(false)} className="text-[#7D6652]">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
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
            <span>خروجی تک‌فایل، پشتیبان و تست</span>
          </button>
          <PWAInstallButton />
        </div>
      )}

      {/* 4 Category Shortcut Cards overlapping leather header with 3D Tilt */}
      <div className="px-3 -mt-6 relative z-10 grid grid-cols-4 gap-2">
        {shortcutItems.map((sc) => {
          const isFeaturedDark = sc.key === 'fav' && shortcut === 'all';
          return (
            <Tilt3D key={sc.key} maxTilt={10} disabled={!settings.motion3d} glare={settings.motion3d}>
              <button
                type="button"
                onClick={() => setShortcut((prev) => (prev === sc.key ? 'all' : sc.key))}
                className={`w-full rounded-2xl py-2.5 px-1.5 flex flex-col items-center justify-center gap-1.5 transition-all active:scale-95 ${
                  shortcut === sc.key
                    ? 'leather-surface leather-stitch text-[var(--leather-text)] ring-2 ring-[var(--accent)]'
                    : isFeaturedDark
                    ? 'leather-surface leather-stitch text-[var(--leather-text)]'
                    : 'cream-tile text-[var(--ink)] hover:border-[var(--accent)]'
                }`}
              >
                <div className="w-8 h-8 rounded-xl flex items-center justify-center">
                  {sc.icon}
                </div>
                <span className="text-[11px] font-bold whitespace-nowrap">{sc.label}</span>
              </button>
            </Tilt3D>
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
            const isCollapsed = !isAutoExpand && isGroupCollapsed(group.id);

            return (
              <div key={group.id} className="space-y-2">
                {/* Stitched Accordion Header */}
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="w-full min-h-[48px] px-3.5 py-2.5 rounded-2xl leather-surface leather-stitch flex items-center justify-between gap-2 text-right transition-transform active:scale-[0.985]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-black/25 border border-[var(--accent)]/40 flex items-center justify-center shrink-0">
                      {GROUP_ICON[group.id]}
                    </div>
                    <span className="text-sm font-bold text-[var(--leather-text)] truncate">
                      {GROUP_SHORT_TITLE[group.id] || group.title}
                    </span>
                    <span className="text-[11px] text-[var(--leather-sub)] shrink-0">
                      ({toFaDigits(groupTools.length)})
                    </span>
                  </div>
                  <span
                    className={`transition-transform duration-300 text-[var(--accent-hi)] shrink-0 ${
                      isCollapsed ? 'rotate-0' : 'rotate-180'
                    }`}
                  >
                    <ChevronDown className="w-5 h-5" />
                  </span>
                </button>

                {/* Animated Accordion Content with 3D Tilting Tiles */}
                <div className={`accordion-content ${!isCollapsed ? 'is-open' : ''}`}>
                  <div className="accordion-inner">
                    <div className="grid grid-cols-3 gap-2 pt-1 pb-1.5 px-0.5">
                      {groupTools.map((tool, idx) => {
                        const activeTile = activeMeta?.id === tool.id;
                        return (
                          <Tilt3D
                            key={tool.id}
                            maxTilt={9}
                            disabled={!settings.motion3d}
                            glare={settings.motion3d}
                            className={!isCollapsed ? 'motion-tile-stagger' : ''}
                            style={{ animationDelay: `${Math.min(idx, 8) * 32}ms` }}
                          >
                            <button
                              type="button"
                              onClick={() => openTool(tool.id)}
                              title={tool.title}
                              className={`group w-full cream-tile rounded-2xl p-2 flex flex-col items-center justify-between gap-1.5 text-center transition-all hover:border-[var(--accent)] active:scale-[0.96] min-h-[98px] ${
                                activeTile ? 'ring-2 ring-[var(--accent)]' : ''
                              }`}
                            >
                              <ToolTileVisual toolId={tool.id} />
                              <span className="text-[11px] font-bold leading-tight text-[var(--ink)] line-clamp-2">
                                {tool.shortTitle || tool.title}
                              </span>
                            </button>
                          </Tilt3D>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  // Quick Messages & Sizing Guides Tab (Bottom Tab: پیام‌ها)
  const renderMessagesTab = () => (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 px-1">
        <h2 className="text-base sm:text-lg font-extrabold text-[var(--ink)]">
          پیام‌ها و راهنماها
        </h2>
        <button
          type="button"
          onClick={() => setMessagesOpen(true)}
          className="min-h-[38px] px-3 rounded-xl gold-cta text-xs font-bold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
        >
          <MessageSquareText className="w-4 h-4" />
          <span>پیش‌فاکتور سریع</span>
        </button>
      </div>

      <div className="flex gap-1.5 p-1 rounded-2xl atelier-card">
        {[
          { id: 'messages' as const, label: 'پیام‌های آماده' },
          { id: 'fitchat' as const, label: 'پیام سایز لباس' },
          { id: 'footguide' as const, label: 'راهنمای پا' },
        ].map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => setMessagesSubTab(st.id)}
            className={`flex-1 min-h-[38px] px-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              messagesSubTab === st.id
                ? 'gold-cta'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      <div key={messagesSubTab} className="motion-enter">
        {renderToolById(messagesSubTab)}
      </div>
    </div>
  );

  // Barcode & Shipping Dispatch Tab (Bottom Tab: بارکد و رسید)
  const renderDispatchTab = () => (
    <div className="space-y-3">
      <div className="px-1">
        <h2 className="text-base sm:text-lg font-extrabold text-[var(--ink)]">
          PDF، بارکد، رسید پستی و ارسال
        </h2>
      </div>

      <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl atelier-card">
        {[
          { id: 'pdf' as const, label: 'PDF / رسید' },
          { id: 'barcode' as const, label: 'بارکدخوان' },
          { id: 'ship' as const, label: 'هزینه ارسال' },
          { id: 'eta' as const, label: 'تاریخ تحویل' },
        ].map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => {
              if (st.id === 'barcode') {
                openParcelCenter();
              } else {
                setDispatchSubTab(st.id);
              }
            }}
            className={`min-h-[38px] px-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap ${
              dispatchSubTab === st.id
                ? 'gold-cta'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      <div key={dispatchSubTab} className="motion-enter">
        {renderToolById(dispatchSubTab)}
      </div>
    </div>
  );

  // Workspace Settings, Defaults & Theme Studio Tab (Bottom Tab: تنظیمات)
  const renderWorkspaceTab = () => (
    <div className="motion-enter space-y-4">
      {/* Live Theme Studio Card */}
      <div className="atelier-card rounded-3xl p-4 sm:p-5 space-y-3 shadow-[0_12px_28px_-12px_rgba(24,14,8,0.16)]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[var(--ink)]">ظاهر، رنگ و افکت سه‌بعدی</h2>
            <p className="text-[11px] text-[var(--ink-muted)]">
              تم دلخواه خود را برای حس بهتر هنگام کار انتخاب کنید
            </p>
          </div>
          <Emblem3D size={40} title="Emperor Tools" />
        </div>
        <ThemeStudioControls
          theme={settings.theme}
          palette={settings.palette || 'emperor'}
          motion3d={settings.motion3d !== false}
          onChangeTheme={(theme) => updateSettings({ theme })}
          onChangePalette={(palette) => updateSettings({ palette })}
          onToggleMotion={(motion3d) => updateSettings({ motion3d })}
        />
      </div>

      <div className="leather-surface leather-stitch rounded-3xl p-5 text-[var(--leather-text)] space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-[var(--accent-hi)]">تنظیمات پیش‌فرض و خروجی</h2>
            <p className="text-xs text-[var(--leather-sub)]">
              تاریخ امروز: {toFaDigits(todayJalali())} · نسخه داده‌ها: ۲
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-2xl bg-[#160D08]/80 border border-[#5B3E28] p-3">
            <span className="text-[11px] text-[#C7B095] block">سود پیش‌فرض</span>
            <strong className="text-base text-[#F9D896]">{toFaDigits(settings.mg)}٪</strong>
          </div>
          <div className="rounded-2xl bg-[#160D08]/80 border border-[#5B3E28] p-3">
            <span className="text-[11px] text-[#C7B095] block">هزینه اضافه پیش‌فرض</span>
            <strong className="text-base text-[#F9D896]">{toFaDigits(settings.ex)}</strong>
          </div>
          <div className="rounded-2xl bg-[#160D08]/80 border border-[#5B3E28] p-3">
            <span className="text-[11px] text-[#C7B095] block">مالیات پیش‌فرض</span>
            <strong className="text-base text-[#F9D896]">{toFaDigits(settings.vat)}٪</strong>
          </div>
          <div className="rounded-2xl bg-[#160D08]/80 border border-[#5B3E28] p-3">
            <span className="text-[11px] text-[#C7B095] block">ابزارهای برگزیده</span>
            <strong className="text-base text-[#F9D896]">{toFaDigits(settings.favs.length)}</strong>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] text-[#C7B095] mb-1">سطح دسترسی ابزارهای حساس</label>
            <select
              aria-label="نقش در تنظیمات"
              value={settings.role}
              onChange={(e) => updateSettings({ role: e.target.value as UserRole })}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#5B3E28] bg-[#140C08] text-xs font-semibold text-[#FAF2E6]"
            >
              <option value="مدیر">نقش: مدیر (دسترسی کامل)</option>
              <option value="حسابدار">نقش: حسابدار (دسترسی کامل مالی)</option>
              <option value="کارشناس فروش">نقش: کارشناس فروش (فقط ابزارهای فروش)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-[#C7B095] mb-1">نمایش میز ابزارها</label>
            <button
              type="button"
              onClick={() => updateSettings({ accessT: !settings.accessT })}
              className={`w-full min-h-[42px] px-3 rounded-xl border text-xs font-semibold ${
                settings.accessT
                  ? 'border-[#5B3E28] bg-[#140C08] text-[#FAF2E6]'
                  : 'border-red-400 bg-red-950/70 text-red-200'
              }`}
            >
              دسترسی t: {settings.accessT ? 'فعال' : 'غیرفعال'}
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-1">
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="w-full min-h-[44px] px-4 rounded-xl gold-cta text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2"
          >
            <Code2 className="w-4 h-4" />
            <span>خروجی تک‌فایل HTML، پشتیبان و تست پذیرش</span>
          </button>
          <PWAInstallButton />
        </div>
      </div>

      {renderToolById('price')}
    </div>
  );

  return (
    <div className="ambient-canvas min-h-screen text-[var(--ink)] pb-24 overflow-x-hidden">
      {/* Subtle GPU-drifting ambient color depth orbs */}
      <div className="ambient-orb ambient-orb-1" aria-hidden="true" />
      <div className="ambient-orb ambient-orb-2" aria-hidden="true" />

      {!isOnline && (
        <div className="relative z-20 leather-surface text-[var(--accent-hi)] text-xs font-semibold px-3 py-1.5 flex items-center justify-center gap-1.5 border-b border-[var(--accent)]/40">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>حالت آفلاین فعال است — تمام ابزارها و جداول ذخیره شده در دسترس هستند.</span>
        </div>
      )}
      <main className="relative z-10 max-w-7xl mx-auto px-3 sm:px-5 pt-3 sm:pt-5">
        {bottomTab === 'messages' ? (
          <div key="tab-messages" className="motion-enter max-w-3xl mx-auto">
            {renderMessagesTab()}
          </div>
        ) : bottomTab === 'dispatch' ? (
          <div key="tab-dispatch" className="motion-enter max-w-4xl mx-auto">
            {renderDispatchTab()}
          </div>
        ) : bottomTab === 'workspace' ? (
          <div key="tab-workspace" className="motion-enter max-w-3xl mx-auto">
            {renderWorkspaceTab()}
          </div>
        ) : (
          /* Tools Tab: Responsive 2-column leather studio on Desktop, 2-screen drilldown on Mobile */
          <div key="tab-tools" className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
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
              <div className="hidden lg:flex items-center justify-between gap-2 px-4 py-2.5 rounded-2xl atelier-card shadow-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-bold atelier-accent-text truncate">
                    {activeMeta?.title}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <PWAInstallButton compact />
                  <button
                    type="button"
                    onClick={() => setThemeOpen(true)}
                    className="min-h-[38px] px-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap hover:border-[var(--accent)] transition-colors"
                  >
                    <Palette className="w-3.5 h-3.5 atelier-accent-text" />
                    <span>تم و رنگ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMessagesOpen(true)}
                    className="min-h-[38px] px-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap hover:border-[var(--accent)] transition-colors"
                  >
                    <MessageSquareText className="w-3.5 h-3.5 atelier-accent-text" />
                    <span>پیش‌فاکتور</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportOpen(true)}
                    className="min-h-[38px] px-3 rounded-xl gold-cta text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>خروجی و پشتیبان</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
                    }
                    aria-label="تغییر روشنایی"
                    className="min-h-[38px] min-w-[38px] rounded-xl border border-[var(--surface-border)] bg-[var(--surface-alt)] flex items-center justify-center hover:border-[var(--accent)] transition-colors"
                  >
                    {settings.theme === 'dark' ? (
                      <Sun className="w-4 h-4 text-[var(--accent-hi)]" />
                    ) : (
                      <Moon className="w-4 h-4 atelier-accent-text" />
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

      {/* Floating Independent Calculator Toggle Button */}
      <button
        type="button"
        data-floating-calc="1"
        onClick={() => setCalcOpen((v) => !v)}
        aria-label={calcOpen ? 'بستن ماشین‌حساب' : 'ماشین‌حساب'}
        aria-expanded={calcOpen}
        title={calcOpen ? 'بستن ماشین‌حساب' : 'ماشین‌حساب'}
        className="floating-calc-btn fixed bottom-[calc(4rem+env(safe-area-inset-bottom))] left-3 sm:left-5 z-40 w-12 h-12 rounded-2xl gold-cta flex items-center justify-center transition-transform active:scale-95 border border-white/40"
      >
        {calcOpen ? <X className="w-5 h-5" /> : <Calculator className="w-5 h-5" />}
      </button>

      {/* Fixed Bottom Navigation Bar */}
      <nav
        aria-label="ناوبری اصلی"
        className="fixed bottom-0 inset-x-0 z-30 leather-surface border-t border-[var(--leather-border)] px-2 sm:px-4 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="max-w-xl mx-auto h-14 grid grid-cols-4 gap-1.5 items-center py-1.5">
          {[
            { id: 'tools' as BottomTab, label: 'ابزارها', icon: Wrench },
            { id: 'messages' as BottomTab, label: 'پیام‌ها', icon: MessageSquareText },
            { id: 'dispatch' as BottomTab, label: 'بارکد و رسید', icon: QrCode },
            { id: 'workspace' as BottomTab, label: 'تنظیمات', icon: SlidersHorizontal },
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
                className={`h-full rounded-xl flex items-center justify-center gap-1 text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap px-1 ${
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

      {/* Standalone Floating Calculator (independent from PriceToolInner) */}
      <FloatingCalculator
        open={calcOpen}
        onClose={() => setCalcOpen(false)}
      />

      {/* Editable Tables Modal */}
      <EditableTableModal
        tableKey={editTable}
        settings={settings}
        onUpdate={updateSettings}
        onClose={() => setEditTable(null)}
      />

      {/* Unified Quote Builder & Editable Quick Templates Modal */}
      <QuickMessagesModal
        open={messagesOpen}
        onClose={() => setMessagesOpen(false)}
        settings={settings}
        onUpdate={updateSettings}
      />

      {/* Theme & 3D Studio Modal */}
      <ThemeStudioModal
        open={themeOpen}
        onClose={() => setThemeOpen(false)}
        theme={settings.theme}
        palette={settings.palette || 'emperor'}
        motion3d={settings.motion3d !== false}
        onChangeTheme={(theme) => updateSettings({ theme })}
        onChangePalette={(palette) => updateSettings({ palette })}
        onToggleMotion={(motion3d) => updateSettings({ motion3d })}
      />

      {/* Acceptance Tests, Backup & Vanilla Single-File HTML Export Modal */}
      <SingleFileExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        settings={settings}
        onUpdate={updateSettings}
      />

      {/* Full-Screen Integrated PDFX Barcode & Postal Parcel Manager */}
      {parcelCenterOpen && <BarcodeParcelCenter onBack={closeParcelCenter} />}
    </div>
  );
}
