export type UserRole = 'مدیر' | 'حسابدار' | 'کارشناس فروش';

export interface BnplPlatform {
  id: string;
  name: string;
  fee: string; // Empty string by default — owner fills real contract %
}

export interface ShoeRow {
  eu: number;
  uk: number;
  us: number;
  cm: number;
}

export interface BeltRow {
  waistMin: number;
  waistMax: number;
  pantSize: string;
  beltSize: number;
}

export interface GloveRow {
  label: string;
  numSize: string;
  palmMin: number;
  palmMax: number;
  fingerMin: number;
  fingerMax: number;
}

export interface BagDevice {
  id: string;
  name: string;
  length: number;
  width: number;
  thickness: number;
}

export interface JacketRow {
  eu: number;
  letter: string;
  chestMin: number;
  chestMax: number;
  waistMin?: number;
  waistMax?: number;
}

export interface PantsRow {
  eu: number;
  inchSize: number;
  waistMin: number;
  waistMax: number;
  hipMin: number;
  hipMax: number;
  inseam: number;
}

export interface ShipTier {
  maxKg: number;
  price: number;
}

export interface WeightItem {
  id: string;
  name: string;
  grams: number;
}

export interface LeatherConsItem {
  id: string;
  name: string;
  sqft: number; // فوت مربع نمونه
  sqm: number;  // متر مربع نمونه
}

export interface LeatherTypeRow {
  id: string;
  name: string;
  softness: string;
  durability: string;
  stretch: string;
  care: string;
}

export interface CareReminder {
  id: string;
  customer: string;
  product: string;
  buyDate: string;
  dueDate: string;
  done: boolean;
}

export interface SettingsState {
  // Existing S keys preserved
  mg: number;   // default profit margin %
  ex: number;   // default extra cost
  rd: number;   // default rounding (0 | 1000 | 10000 | 50000)
  vat: number;  // default VAT %

  // Access & Layout
  theme: 'light' | 'dark';
  role: UserRole;
  accessT: boolean; // کلید دسترسی تب ابزارها (t)
  favs: string[];
  collapsed: Record<string, boolean>;

  // Editable business tables
  bnpl: BnplPlatform[];
  shoeTbl: {
    women: ShoeRow[];
    men: ShoeRow[];
    kids: ShoeRow[];
  };
  beltTbl: BeltRow[];
  gloveTbl: GloveRow[];
  bagDev: BagDevice[];
  jacketTbl: {
    men: JacketRow[];
    women: JacketRow[];
  };
  pantsTbl: {
    men: PantsRow[];
    women: PantsRow[];
  };
  shipTbl: {
    post: ShipTier[];
    tipax: ShipTier[];
    courier: ShipTier[];
  };
  weightTbl: WeightItem[];
  leatherCons: LeatherConsItem[];
  holidays: string[];
  leatherInfo: LeatherTypeRow[];
  careList: CareReminder[];
}

export const DEFAULT_SETTINGS: SettingsState = {
  mg: 25,
  ex: 50000,
  rd: 10000,
  vat: 10,

  theme: 'light',
  role: 'مدیر',
  accessT: true,
  favs: ['price', 'jacket', 'shoe2'],
  collapsed: {},

  // No hardcoded platform fees! Owner fills exact fee %
  bnpl: [
    { id: 'snapp', name: 'اسنپ‌پی', fee: '' },
    { id: 'digipay', name: 'دیجی‌پی', fee: '' },
    { id: 'torob', name: 'ترب‌پی', fee: '' },
  ],

  shoeTbl: {
    women: [
      { eu: 35, uk: 2.5, us: 5, cm: 22.0 },
      { eu: 36, uk: 3.5, us: 6, cm: 22.8 },
      { eu: 37, uk: 4, us: 6.5, cm: 23.5 },
      { eu: 38, uk: 5, us: 7.5, cm: 24.1 },
      { eu: 39, uk: 6, us: 8.5, cm: 24.8 },
      { eu: 40, uk: 6.5, us: 9, cm: 25.4 },
      { eu: 41, uk: 7.5, us: 10, cm: 26.0 },
      { eu: 42, uk: 8, us: 10.5, cm: 26.7 },
    ],
    men: [
      { eu: 39, uk: 5.5, us: 6.5, cm: 24.8 },
      { eu: 40, uk: 6.5, us: 7.5, cm: 25.4 },
      { eu: 41, uk: 7, us: 8, cm: 26.0 },
      { eu: 42, uk: 8, us: 9, cm: 26.7 },
      { eu: 43, uk: 9, us: 10, cm: 27.3 },
      { eu: 44, uk: 9.5, us: 10.5, cm: 28.0 },
      { eu: 45, uk: 10.5, us: 11.5, cm: 28.6 },
      { eu: 46, uk: 11.5, us: 12.5, cm: 29.4 },
    ],
    kids: [
      { eu: 26, uk: 8.5, us: 9, cm: 16.0 },
      { eu: 28, uk: 10, us: 10.5, cm: 17.3 },
      { eu: 30, uk: 11.5, us: 12, cm: 18.7 },
      { eu: 32, uk: 13, us: 1, cm: 20.0 },
      { eu: 34, uk: 2, us: 2.5, cm: 21.3 },
    ],
  },

  beltTbl: [
    { waistMin: 70, waistMax: 77, pantSize: '۲۸–۲۹ (XS)', beltSize: 85 },
    { waistMin: 78, waistMax: 83, pantSize: '۳۰–۳۱ (S)', beltSize: 90 },
    { waistMin: 84, waistMax: 89, pantSize: '۳۲–۳۳ (M)', beltSize: 95 },
    { waistMin: 90, waistMax: 95, pantSize: '۳۴–۳۵ (L)', beltSize: 100 },
    { waistMin: 96, waistMax: 101, pantSize: '۳۶–۳۷ (XL)', beltSize: 105 },
    { waistMin: 102, waistMax: 107, pantSize: '۳۸–۳۹ (XXL)', beltSize: 110 },
    { waistMin: 108, waistMax: 115, pantSize: '۴۰–۴۲ (3XL)', beltSize: 115 },
    { waistMin: 116, waistMax: 125, pantSize: '۴۴+ (4XL)', beltSize: 120 },
  ],

  gloveTbl: [
    { label: 'S', numSize: '۶٫۵ – ۷', palmMin: 17, palmMax: 18.5, fingerMin: 7.0, fingerMax: 7.5 },
    { label: 'M', numSize: '۷٫۵ – ۸', palmMin: 18.6, palmMax: 20.5, fingerMin: 7.6, fingerMax: 8.1 },
    { label: 'L', numSize: '۸٫۵ – ۹', palmMin: 20.6, palmMax: 22.5, fingerMin: 8.2, fingerMax: 8.7 },
    { label: 'XL', numSize: '۹٫۵ – ۱۰', palmMin: 22.6, palmMax: 24.5, fingerMin: 8.8, fingerMax: 9.3 },
    { label: 'XXL', numSize: '۱۰٫۵ – ۱۱', palmMin: 24.6, palmMax: 27.0, fingerMin: 9.4, fingerMax: 10.2 },
  ],

  bagDev: [
    { id: 'l13', name: 'لپ‌تاپ ۱۳ اینچ', length: 30.5, width: 21.5, thickness: 1.7 },
    { id: 'l14', name: 'لپ‌تاپ ۱۴ اینچ', length: 32.5, width: 22.8, thickness: 2.0 },
    { id: 'l15', name: 'لپ‌تاپ ۱۵٫۶ اینچ', length: 36.0, width: 25.0, thickness: 2.3 },
    { id: 'l16', name: 'لپ‌تاپ ۱۶ اینچ', length: 35.8, width: 24.8, thickness: 2.0 },
    { id: 'tab', name: 'تبلت / آیپد ۱۱ اینچ', length: 25.0, width: 18.0, thickness: 0.8 },
    { id: 'a4', name: 'زونکن / کاغذ A4', length: 29.7, width: 21.0, thickness: 1.5 },
  ],

  jacketTbl: {
    men: [
      { eu: 46, letter: 'S', chestMin: 88, chestMax: 92 },
      { eu: 48, letter: 'S/M', chestMin: 92, chestMax: 96 },
      { eu: 50, letter: 'M', chestMin: 96, chestMax: 100 },
      { eu: 52, letter: 'L', chestMin: 100, chestMax: 104 },
      { eu: 54, letter: 'L/XL', chestMin: 104, chestMax: 108 },
      { eu: 56, letter: 'XL', chestMin: 108, chestMax: 112 },
      { eu: 58, letter: 'XXL', chestMin: 112, chestMax: 116 },
    ],
    women: [
      { eu: 34, letter: 'XS', chestMin: 80, chestMax: 82, waistMin: 61, waistMax: 63 },
      { eu: 36, letter: 'S', chestMin: 84, chestMax: 86, waistMin: 65, waistMax: 67 },
      { eu: 38, letter: 'M', chestMin: 88, chestMax: 90, waistMin: 69, waistMax: 71 },
      { eu: 40, letter: 'M/L', chestMin: 92, chestMax: 94, waistMin: 73, waistMax: 75 },
      { eu: 42, letter: 'L', chestMin: 96, chestMax: 98, waistMin: 77, waistMax: 79 },
      { eu: 44, letter: 'XL', chestMin: 100, chestMax: 102, waistMin: 81, waistMax: 83 },
      { eu: 46, letter: 'XXL', chestMin: 104, chestMax: 106, waistMin: 85, waistMax: 87 },
    ],
  },

  pantsTbl: {
    men: [
      { eu: 44, inchSize: 28, waistMin: 71, waistMax: 74, hipMin: 88, hipMax: 92, inseam: 79 },
      { eu: 46, inchSize: 30, waistMin: 75, waistMax: 79, hipMin: 93, hipMax: 96, inseam: 80 },
      { eu: 48, inchSize: 32, waistMin: 80, waistMax: 84, hipMin: 97, hipMax: 100, inseam: 81 },
      { eu: 50, inchSize: 34, waistMin: 85, waistMax: 89, hipMin: 101, hipMax: 105, inseam: 82 },
      { eu: 52, inchSize: 36, waistMin: 90, waistMax: 95, hipMin: 106, hipMax: 110, inseam: 82 },
      { eu: 54, inchSize: 38, waistMin: 96, waistMax: 101, hipMin: 111, hipMax: 115, inseam: 83 },
      { eu: 56, inchSize: 40, waistMin: 102, waistMax: 107, hipMin: 116, hipMax: 120, inseam: 83 },
    ],
    women: [
      { eu: 34, inchSize: 25, waistMin: 61, waistMax: 64, hipMin: 86, hipMax: 89, inseam: 75 },
      { eu: 36, inchSize: 27, waistMin: 65, waistMax: 68, hipMin: 90, hipMax: 93, inseam: 76 },
      { eu: 38, inchSize: 29, waistMin: 69, waistMax: 72, hipMin: 94, hipMax: 97, inseam: 77 },
      { eu: 40, inchSize: 30, waistMin: 73, waistMax: 76, hipMin: 98, hipMax: 101, inseam: 78 },
      { eu: 42, inchSize: 32, waistMin: 77, waistMax: 81, hipMin: 102, hipMax: 105, inseam: 78 },
      { eu: 44, inchSize: 34, waistMin: 82, waistMax: 86, hipMin: 106, hipMax: 110, inseam: 79 },
      { eu: 46, inchSize: 36, waistMin: 87, waistMax: 91, hipMin: 111, hipMax: 115, inseam: 79 },
    ],
  },

  // Empty by default per rule 7.1 — owner fills tariffs
  shipTbl: {
    post: [],
    tipax: [],
    courier: [],
  },

  weightTbl: [
    { id: 'shoe', name: 'کفش چرمی (جفت + جعبه)', grams: 1150 },
    { id: 'bag', name: 'کیف چرمی دوشی / اداری', grams: 950 },
    { id: 'belt', name: 'کمربند چرمی', grams: 280 },
    { id: 'glove', name: 'دستکش چرمی', grams: 160 },
    { id: 'jacket', name: 'کت / ژاکت چرمی', grams: 1450 },
    { id: 'coat', name: 'پالتوی بلند چرمی', grams: 2100 },
  ],

  leatherCons: [
    { id: 'belt', name: 'کمربند (نمونه)', sqft: 2.5, sqm: 0.23 },
    { id: 'glove', name: 'دستکش (نمونه)', sqft: 3.5, sqm: 0.33 },
    { id: 'shoe', name: 'کفش یک جفت (نمونه)', sqft: 6, sqm: 0.56 },
    { id: 'bag', name: 'کیف اداری (نمونه)', sqft: 14, sqm: 1.3 },
    { id: 'jacket', name: 'کت چرم مردانه (نمونه)', sqft: 38, sqm: 3.53 },
    { id: 'coat', name: 'پالتوی چرم (نمونه)', sqft: 52, sqm: 4.83 },
  ],

  holidays: [
    '1405/01/01',
    '1405/01/02',
    '1405/01/03',
    '1405/01/04',
    '1405/01/12',
    '1405/01/13',
  ],

  leatherInfo: [
    {
      id: 'sheep',
      name: 'چرم گوسفندی (بره)',
      softness: 'بسیار نرم و سبک',
      durability: 'متوسط (حساس به خراش تیز)',
      stretch: '۱ تا ۲ سانتی‌متر جا باز می‌کند',
      care: 'کرم نرم‌کننده بدون چربی سنگین، دور از رطوبت مستقیم',
    },
    {
      id: 'goat',
      name: 'چرم بزی',
      softness: 'نرم و انعطاف‌پذیر با رگه‌های ظریف',
      durability: 'خوب و مقاوم در برابر کشش',
      stretch: 'کمی جا باز می‌کند (۱ تا ۱٫۵ سانتی‌متر)',
      care: 'واکس ملایم هر ۳ تا ۴ ماه و نگهداری در کاور پارچه‌ای',
    },
    {
      id: 'cow',
      name: 'چرم گاوی (فول‌گرین)',
      softness: 'سفت‌تر و با ضخامت بالا',
      durability: 'بسیار بالا (مناسب کفش، کیف و کت ضخیم)',
      stretch: 'به‌سختی باز می‌شود؛ سایز دقیق بگیرید',
      care: 'واکس و کرم چرم طبیعی، برس نرم و قالب چوبی برای کفش',
    },
    {
      id: 'buffalo',
      name: 'چرم بوفالو (گاومیش)',
      softness: 'ضخیم و بافت درشت‌تر',
      durability: 'فوق‌العاده مقاوم (کمربند و کیف سنگین)',
      stretch: 'تقریباً باز نمی‌شود',
      care: 'روغن یا موم مخصوص چرم سنگین هر ۶ ماه',
    },
    {
      id: 'nubuck',
      name: 'چرم نبوک',
      softness: 'مخملی و لطیف',
      durability: 'بالا (لایه بیرونی سمباده خورده)',
      stretch: 'محدود',
      care: 'فقط برس مخصوص نبوک و اسپری ضدآب — هرگز واکس کرمی نزنید',
    },
    {
      id: 'suede',
      name: 'چرم جیر',
      softness: 'بسیار نرم و پرزدار',
      durability: 'متوسط (حساس به آب و لکه)',
      stretch: 'کمی جا باز می‌کند',
      care: 'برس جیر و پاک‌کن خشک + اسپری محافظ رطوبت',
    },
  ],

  careList: [],
};

export interface ToolMeta {
  id: string;
  title: string;
  icon: string;
  group: 'finance' | 'sizing' | 'garment' | 'ops' | 'care' | 'file';
  wide?: boolean;
  restricted?: boolean; // Only مدیر & حسابدار
  keywords: string;
}

export const TOOLS_META: ToolMeta[] = [
  // Finance
  { id: 'price', title: 'قیمت‌گذاری با سود از قیمت فروش', icon: '🧮', group: 'finance', wide: true, keywords: 'قیمت فروش سود خرید رند مارجین' },
  { id: 'batch', title: 'قیمت‌گذاری گروهی', icon: '📋', group: 'finance', wide: true, keywords: 'لیست گروهی عمده قیمت' },
  { id: 'disc', title: 'تخفیف و ارزش افزوده', icon: '🏷️', group: 'finance', keywords: 'تخفیف مالیات ارزش افزوده vat' },
  { id: 'unit', title: 'تومان ↔ ریال', icon: '💱', group: 'finance', keywords: 'تبدیل تومان ریال واحد' },
  { id: 'bnpl', title: 'قیمت‌گذاری با کارمزد اقساط', icon: '💳', group: 'finance', restricted: true, keywords: 'اسنپ پی دیجی پی ترب پی اقساط کارمزد' },
  { id: 'breakeven', title: 'نقطه‌ی سربه‌سر تخفیف', icon: '⚖️', group: 'finance', restricted: true, keywords: 'سربه‌سر کمپین تخفیف حاشیه سود' },
  { id: 'order', title: 'سود یک سفارش چندقلمی', icon: '🧾', group: 'finance', restricted: true, keywords: 'سفارش چند قلمی فاکتور سود خالص' },
  { id: 'deposit', title: 'بیعانه و قسط', icon: '💰', group: 'finance', keywords: 'بیعانه قسط پیش پرداخت' },
  { id: 'words', title: 'مبلغ به حروف', icon: '🔤', group: 'finance', keywords: 'حروف فارسی فاکتور رسید چک' },

  // Sizing
  { id: 'shoe', title: 'سایز کفش و طول پا', icon: '👟', group: 'sizing', keywords: 'کفش طول پا eu سانتی متر' },
  { id: 'shoe2', title: 'جدول سایز کفش کامل', icon: '👞', group: 'sizing', keywords: 'جدول کفش uk us eu عرض پا زنانه مردانه' },
  { id: 'footguide', title: 'راهنمای اندازه‌گیری پا برای مشتری', icon: '📏', group: 'sizing', keywords: 'اندازه پا پیام مشتری راهنما' },
  { id: 'belt', title: 'سایز کمربند', icon: '🪢', group: 'sizing', keywords: 'کمربند دور کمر سوراخ شلوار' },
  { id: 'glove', title: 'سایز دستکش', icon: '🧤', group: 'sizing', keywords: 'دستکش کف دست انگشت وسط' },
  { id: 'bag', title: 'ابعاد کیف و جا شدن لپ‌تاپ', icon: '💼', group: 'sizing', keywords: 'کیف لپ تاپ تبلت a4 ابعاد' },

  // Garment
  { id: 'jacket', title: 'سایز کت، ژاکت و پالتوی چرم', icon: '🧥', group: 'garment', keywords: 'کت ژاکت پالتو چرم دور سینه آستر' },
  { id: 'garment', title: 'چک‌کردن اندازه‌ی لباس با اندازه‌ی همین لباس', icon: '📐', group: 'garment', keywords: 'اندازه لباس کت زیر بغل آستین شانه مرجوعی' },
  { id: 'pants', title: 'شلوار و دامن چرم', icon: '👖', group: 'garment', keywords: 'شلوار دامن چرم کمر باسن قد داخل پا' },
  { id: 'fitchat', title: 'پیام آماده‌ی راهنمای سایز لباس', icon: '💬', group: 'garment', keywords: 'پیام سایز لباس مشتری چت' },

  // Ops
  { id: 'ship', title: 'هزینه‌ی ارسال', icon: '🚚', group: 'ops', keywords: 'پست پیشتاز تیپاکس پیک وزن حجمی تعرفه' },
  { id: 'weight', title: 'وزن و جعبه‌ی مناسب', icon: '📦', group: 'ops', keywords: 'وزن کارتن جعبه بسته بندی' },
  { id: 'leather', title: 'مصرف چرم برای سفارش اختصاصی', icon: '✂️', group: 'ops', restricted: true, keywords: 'مصرف چرم فوت متر پرت اختصاصی' },
  { id: 'eta', title: 'تاریخ تحویل تقریبی', icon: '📅', group: 'ops', keywords: 'تحویل شمسی تعطیلات پست ارسال' },

  // Care
  { id: 'care', title: 'یادآور مراقبت از چرم', icon: '🧽', group: 'care', keywords: 'مراقبت واکس کرم یادآور مشتری پیام' },
  { id: 'leathertype', title: 'راهنمای نوع چرم', icon: '🐑', group: 'care', keywords: 'گوسفندی بزی گاوی بوفالو نبوک جیر' },

  // File
  { id: 'pdf', title: 'ویرایشگر PDF فارسی و رسید پستی', icon: '📄', group: 'file', wide: true, keywords: 'pdf رسید پستی چاپ فاکتور' },
];

export const GROUPS_META = [
  { id: 'finance', title: 'قیمت و مالی' },
  { id: 'sizing', title: 'سایز و اندازه‌گیری (کفش و اکسسوری)' },
  { id: 'garment', title: 'لباس چرمی' },
  { id: 'ops', title: 'ارسال و تولید' },
  { id: 'care', title: 'چرم و مراقبت مشتری' },
  { id: 'file', title: 'فایل و رسید پستی (PDF)' },
] as const;

const STORAGE_KEY = 'emperor_leather_S_v1';

export function loadSettings(): SettingsState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      shoeTbl: { ...DEFAULT_SETTINGS.shoeTbl, ...(parsed.shoeTbl || {}) },
      jacketTbl: { ...DEFAULT_SETTINGS.jacketTbl, ...(parsed.jacketTbl || {}) },
      pantsTbl: { ...DEFAULT_SETTINGS.pantsTbl, ...(parsed.pantsTbl || {}) },
      shipTbl: { ...DEFAULT_SETTINGS.shipTbl, ...(parsed.shipTbl || {}) },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: SettingsState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    // ignore quota errors
  }
}
