import { ThemePaletteId, VALID_PALETTES } from './themes';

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

export type QuickMessageCategory =
  | 'سفارش و قیمت'
  | 'سایز و اندازه'
  | 'ارسال و پیگیری'
  | 'مراقبت چرم'
  | 'عمومی';

export interface QuickMessageItem {
  id: string;
  title: string;
  category: QuickMessageCategory;
  body: string;
  isDefault?: boolean;
}

export interface SettingsState {
  schemaVersion?: number;
  // Existing S keys preserved
  mg: number;   // default profit margin %
  ex: number;   // default extra cost
  rd: number;   // default rounding (0 | 1000 | 10000 | 50000)
  vat: number;  // default VAT %

  // Access & Layout
  theme: 'light' | 'dark';
  palette: ThemePaletteId;
  motion3d: boolean;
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
  quickMsgs: QuickMessageItem[];
}

export const DEFAULT_QUICK_MESSAGES: QuickMessageItem[] = [
  {
    id: 'msg_foot',
    title: 'اندازه‌گیری دقیق پا (کفش چرم)',
    category: 'سایز و اندازه',
    isDefault: true,
    body: 'راهنمای اندازه‌گیری پا (امپراطور چرم):\n۱) روی برگ کاغذ کنار دیوار بایستید و پاشنه تا نوک بلندترین انگشت را علامت بزنید.\n۲) عصر اندازه بگیرید و هر دو پا را بسنجید (پای بزرگ‌تر ملاک است).\n۳) ۰٫۵ تا ۱ سانتی‌متر اضافه کنید؛ بین دو سایز، سایز بزرگ‌تر را انتخاب کنید.',
  },
  {
    id: 'msg_jacket',
    title: 'اندازه‌گیری سایز کت و لباس چرم',
    category: 'سایز و اندازه',
    isDefault: true,
    body: 'برای انتخاب دقیق سایز {نام_محصول} چرم، لطفاً این ۴ اندازه را روی لباس نازک بگیرید و بفرستید:\n۱) دور سینه (cm)\n۲) دور کمر (cm)\n۳) قد لباس (cm)\n۴) قد آستین (cm)',
  },
  {
    id: 'msg_price_quote',
    title: 'اعلام قیمت و ثبت سفارش محصول',
    category: 'سفارش و قیمت',
    isDefault: true,
    body: 'سلام وقت‌بخیر،\nمشخصات سفارش پیشنهادی از «امپراطور چرم»:\n• محصول: {نام_محصول} (سایز {سایز})\n• مبلغ قابل پرداخت: {مبلغ} تومان\nبرای ثبت و ارسال، لطفاً نام، شماره تماس، آدرس دقیق و کد پستی ۱۰ رقمی را ارسال فرمایید.',
  },
  {
    id: 'msg_order_ship',
    title: 'اطلاعات ارسال و ثبت سفارش',
    category: 'ارسال و پیگیری',
    isDefault: true,
    body: 'لطفاً برای ثبت و ارسال بسته، این مشخصات را ارسال کنید:\n• نام و نام خانوادگی\n• شماره موبایل در دسترس\n• آدرس دقیق پستی\n• کد پستی ۱۰ رقمی',
  },
  {
    id: 'msg_tracking',
    title: 'ارسال کد رهگیری مرسوله',
    category: 'ارسال و پیگیری',
    isDefault: true,
    body: 'سفارش {نام_محصول} شما تحویل پست/تیپاکس شد.\nکد رهگیری مرسوله: {کد_رهگیری}\nاز همراهی شما با امپراطور چرم سپاسگزاریم.',
  },
  {
    id: 'msg_care',
    title: 'توصیه نگهداری و واکس چرم طبیعی',
    category: 'مراقبت چرم',
    isDefault: true,
    body: 'نکته نگهداری از چرم طبیعی: پس از استفاده در رطوبت، چرم را در دمای اتاق خشک کنید (نه کنار بخاری). هر ۳ تا ۴ ماه یک‌بار با کرم یا واکس مخصوص چرم تغذیه کنید تا نرم و بدون ترک بماند.',
  },
];

export const DEFAULT_SETTINGS: SettingsState = {
  schemaVersion: 2,
  mg: 25,
  ex: 50000,
  rd: 10000,
  vat: 10,

  theme: 'light',
  palette: 'emperor',
  motion3d: true,
  role: 'مدیر',
  accessT: true,
  favs: ['price', 'jacket', 'shoe2', 'messages'],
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
  quickMsgs: DEFAULT_QUICK_MESSAGES,
};

export interface ToolMeta {
  id: string;
  title: string;
  shortTitle?: string;
  desc: string;
  example?: string;
  icon: string;
  group: 'finance' | 'sizing' | 'garment' | 'ops' | 'care' | 'file';
  wide?: boolean;
  restricted?: boolean; // Only مدیر & حسابدار
  keywords: string;
}

export const TOOLS_META: ToolMeta[] = [
  // Finance
  {
    id: 'price',
    title: 'قیمت‌گذاری با سود از قیمت فروش',
    shortTitle: 'قیمت‌گذاری',
    desc: 'محاسبه قیمت فروش بر اساس درصد سود از قیمت نهایی و هزینه اضافه، یا برعکس (سقف قیمت خرید).',
    example: 'خرید ۲٬۰۰۰٬۰۰۰ + هزینه ۵۰٬۰۰۰ با سود ۲۵٪ ← ۲٬۷۴۰٬۰۰۰ تومان',
    icon: '🧮',
    group: 'finance',
    wide: true,
    keywords: 'قیمت فروش سود خرید رند مارجین',
  },
  {
    id: 'batch',
    title: 'قیمت‌گذاری گروهی',
    desc: 'تبدیل هم‌زمان چند خط قیمت خرید به قیمت فروش بر پایه تنظیمات سود و رُند کردن.',
    example: 'کت چرم - ۴٬۵۰۰٬۰۰۰',
    icon: '📋',
    group: 'finance',
    wide: true,
    keywords: 'لیست گروهی عمده قیمت',
  },
  {
    id: 'disc',
    title: 'تخفیف و ارزش افزوده',
    shortTitle: 'تخفیف و مالیات',
    desc: 'محاسبه مبلغ تخفیف، قیمت نهایی پس از کسر تخفیف، ارزش افزوده و سود واقعی.',
    icon: '🏷️',
    group: 'finance',
    keywords: 'تخفیف مالیات ارزش افزوده vat',
  },
  {
    id: 'unit',
    title: 'تومان ↔ ریال',
    desc: 'تبدیل سریع تومان به ریال و برعکس همراه با معادل حروفی برای فاکتور و چک.',
    icon: '💱',
    group: 'finance',
    keywords: 'تبدیل تومان ریال واحد',
  },
  {
    id: 'bnpl',
    title: 'قیمت‌گذاری با کارمزد اقساط',
    shortTitle: 'کارمزد اقساط',
    desc: 'محاسبه قیمت فروش برای سرویس‌های اعتباری (اسنپ‌پی، دیجی‌پی، ترب‌پی) با حفظ سود خالص.',
    icon: '💳',
    group: 'finance',
    restricted: true,
    keywords: 'اسنپ پی دیجی پی ترب پی اقساط کارمزد',
  },
  {
    id: 'breakeven',
    title: 'نقطه‌ی سربه‌سر تخفیف',
    shortTitle: 'سربه‌سر تخفیف',
    desc: 'نشان می‌دهد برای جبران یک تخفیف درصدی، چند درصد یا چند برابر بیشتر باید بفروشید.',
    icon: '⚖️',
    group: 'finance',
    restricted: true,
    keywords: 'سربه‌سر کمپین تخفیف حاشیه سود',
  },
  {
    id: 'order',
    title: 'سود یک سفارش چندقلمی',
    shortTitle: 'سود سفارش',
    desc: 'محاسبه جمع فروش، هزینه کالا و ارسال و سود خالص یک سبد خرید چندقلمی.',
    icon: '🧾',
    group: 'finance',
    restricted: true,
    keywords: 'سفارش چند قلمی فاکتور سود خالص',
  },
  {
    id: 'deposit',
    title: 'بیعانه و قسط',
    desc: 'محاسبه مبلغ بیعانه (درصدی یا ثابت)، مانده تسویه و مبلغ هر قسط برای ارسال به مشتری.',
    icon: '💰',
    group: 'finance',
    keywords: 'بیعانه قسط پیش پرداخت',
  },
  {
    id: 'words',
    title: 'مبلغ به حروف',
    desc: 'تبدیل ارقام تا ۱۵ رقم به حروف استاندارد فارسی به تومان و ریال برای چک و رسید.',
    icon: '🔤',
    group: 'finance',
    keywords: 'حروف فارسی فاکتور رسید چک',
  },

  // Sizing
  {
    id: 'shoe',
    title: 'سایز کفش و طول پا',
    shortTitle: 'سایز کفش',
    desc: 'تبدیل دوطرفه‌ی سایز کفش اروپایی (EU) و طول پا بر حسب سانتی‌متر.',
    icon: '👟',
    group: 'sizing',
    keywords: 'کفش طول پا eu سانتی متر',
  },
  {
    id: 'shoe2',
    title: 'جدول سایز کفش کامل',
    shortTitle: 'جدول کفش',
    desc: 'یافتن دقیق معادل EU / UK / US و طول پا با بررسی عرض پا برای زنانه، مردانه و بچگانه.',
    icon: '👞',
    group: 'sizing',
    keywords: 'جدول کفش uk us eu عرض پا زنانه مردانه',
  },
  {
    id: 'footguide',
    title: 'راهنمای اندازه‌گیری پا برای مشتری',
    shortTitle: 'راهنمای پا',
    desc: 'متن آماده و دقیق آموزش اندازه‌گیری پا همراه با پیشنهاد سایز بر اساس طول و عرض پا.',
    icon: '📏',
    group: 'sizing',
    keywords: 'اندازه پا پیام مشتری راهنما',
  },
  {
    id: 'belt',
    title: 'سایز کمربند',
    desc: 'تبدیل دور کمر یا سایز شلوار (اینچ) به سایز کمربند و فاصله سگک تا سوراخ مرکزی.',
    icon: '🪢',
    group: 'sizing',
    keywords: 'کمربند دور کمر سوراخ شلوار',
  },
  {
    id: 'glove',
    title: 'سایز دستکش',
    desc: 'تعیین سایز حرفی و عددی دستکش چرمی بر اساس دور کف دست یا طول انگشت وسط.',
    icon: '🧤',
    group: 'sizing',
    keywords: 'دستکش کف دست انگشت وسط',
  },
  {
    id: 'bag',
    title: 'ابعاد کیف و جا شدن لپ‌تاپ',
    shortTitle: 'ابعاد کیف',
    desc: 'بررسی جا شدن لپ‌تاپ، تبلت یا برگه A4 در ابعاد داخلی کیف با لحاظ حاشیه زیپ.',
    icon: '💼',
    group: 'sizing',
    keywords: 'کیف لپ تاپ تبلت a4 ابعاد',
  },

  // Garment
  {
    id: 'jacket',
    title: 'سایز کت، ژاکت و پالتوی چرم',
    shortTitle: 'سایز کت چرم',
    desc: 'پیشنهاد سایز EU و حرفی با درنظرگرفتن لباس زیرین، آستر ضخیم، نوع چرم و مرز جدول.',
    icon: '🧥',
    group: 'garment',
    keywords: 'کت ژاکت پالتو چرم دور سینه آستر',
  },
  {
    id: 'garment',
    title: 'چک‌کردن اندازه‌ی لباس با اندازه‌ی همین لباس',
    shortTitle: 'تطبیق لباس',
    desc: 'مقایسه اندازه‌های تخت کتِ خوش‌تن با ابعاد مدل فروشگاه برای کاهش مرجوعی.',
    icon: '📐',
    group: 'garment',
    keywords: 'اندازه لباس کت زیر بغل آستین شانه مرجوعی',
  },
  {
    id: 'pants',
    title: 'شلوار و دامن چرم',
    desc: 'پیشنهاد سایز بر اساس دور کمر، دور باسن و قد داخل پا (Inseam) یا قد دامن.',
    icon: '👖',
    group: 'garment',
    keywords: 'شلوار دامن چرم کمر باسن قد داخل پا',
  },
  {
    id: 'fitchat',
    title: 'پیام آماده‌ی راهنمای سایز لباس',
    shortTitle: 'پیام سایز لباس',
    desc: 'متن آماده برای دریافت ۴ اندازه اصلی لباس از مشتری پیش از ارسال.',
    icon: '💬',
    group: 'garment',
    keywords: 'پیام سایز لباس مشتری چت',
  },

  // Ops
  {
    id: 'ship',
    title: 'هزینه‌ی ارسال',
    desc: 'محاسبه وزن حجمی، وزن مؤثر و هزینه ارسال از روی جدول تعرفه‌های قابل ویرایش فروشگاه.',
    icon: '🚚',
    group: 'ops',
    keywords: 'پست پیشتاز تیپاکس پیک وزن حجمی تعرفه',
  },
  {
    id: 'weight',
    title: 'وزن و جعبه‌ی مناسب',
    shortTitle: 'وزن و جعبه',
    desc: 'جمع وزن اقلام سفارش به‌علاوه وزن کارتن و پیشنهاد سایز کارتن مناسب پست.',
    icon: '📦',
    group: 'ops',
    keywords: 'وزن کارتن جعبه بسته بندی',
  },
  {
    id: 'leather',
    title: 'مصرف چرم برای سفارش اختصاصی',
    shortTitle: 'مصرف چرم',
    desc: 'برآورد متراژ چرم خام موردنیاز (فوت/متر مربع) با احتساب ضریب پرت برش و هزینه مواد.',
    icon: '✂️',
    group: 'ops',
    restricted: true,
    keywords: 'مصرف چرم فوت متر پرت اختصاصی',
  },
  {
    id: 'eta',
    title: 'تاریخ تحویل تقریبی',
    shortTitle: 'تاریخ تحویل',
    desc: 'محاسبه بازه تاریخ تحویل شمسی با کسر جمعه‌ها و روزهای تعطیل رسمی ثبت‌شده.',
    icon: '📅',
    group: 'ops',
    keywords: 'تحویل شمسی تعطیلات پست ارسال',
  },

  // Care & Messaging
  {
    id: 'messages',
    title: 'پیام‌های آماده و قابل ویرایش',
    shortTitle: 'پیام‌های آماده',
    desc: 'جست‌وجو، دسته‌بندی، ویرایش، افزودن پیام جدید و پرکردن سریع جای‌نگهدارهای محصول و مبلغ.',
    icon: '💬',
    group: 'care',
    wide: true,
    keywords: 'پیام آماده دایرکت واتساپ پاسخ مشتری جای نگهدار متن کپی',
  },
  {
    id: 'care',
    title: 'محاسبه زمان مراقبت و پیام نگهداری چرم',
    shortTitle: 'زمان مراقبت',
    desc: 'تعیین زمان پیشنهادی واکس و کرم چرم بر اساس تاریخ خرید و نوع محصول همراه با متن راهنما.',
    icon: '🧽',
    group: 'care',
    keywords: 'مراقبت واکس کرم یادآور پیام نگهداری',
  },
  {
    id: 'leathertype',
    title: 'راهنمای نوع چرم',
    shortTitle: 'انواع چرم',
    desc: 'مقایسه ویژگی نرمی، دوام، میزان جا باز کردن و روش مراقبت انواع چرم طبیعی.',
    icon: '🐑',
    group: 'care',
    keywords: 'گوسفندی بزی گاوی بوفالو نبوک جیر',
  },

  // File, Barcode & Receipt
  {
    id: 'barcode',
    title: 'بارکدخوان و مدیریت مرسولات پستی',
    shortTitle: 'بارکدخوان',
    desc: 'مرکز کامل خواندن PDF رسیدهای پستی (موتور اختصاصی PDFX)، رمزگشایی بارکدهای فونتی Code 128، اسکن تصویر و دوربین، اعتبارسنجی ۲۴ رقمی، گزارش‌گیری و صف پیامک.',
    icon: '📷',
    group: 'file',
    keywords: 'بارکد اسکن دوربین qr کد رهگیری محصول رسید پستی pdf pdfx پیامک گزارش مرسوله',
  },
  {
    id: 'pdf',
    title: 'خواندن PDF فارسی و رسید پستی',
    shortTitle: 'PDF و رسید',
    desc: 'نمایش و استخراج متن فایل PDF به‌صورت کاملاً آفلاین، انتقال یک‌کلیک به رسید پستی، بررسی کدپستی ۱۰ رقمی و چاپ A4 یا ۱۰×۱۵.',
    icon: '📄',
    group: 'file',
    wide: true,
    keywords: 'pdf رسید پستی چاپ فاکتور کدپستی آدرس',
  },
];

export const GROUPS_META = [
  { id: 'finance', title: 'قیمت و مالی' },
  { id: 'sizing', title: 'سایز و اندازه‌گیری (کفش و اکسسوری)' },
  { id: 'garment', title: 'لباس چرمی' },
  { id: 'ops', title: 'ارسال و تولید' },
  { id: 'care', title: 'چرم، مراقبت و پیام‌ها' },
  { id: 'file', title: 'بارکد، رسید پستی و PDF' },
] as const;

const STORAGE_KEY = 'emperor_leather_S_v1';

const VALID_ROLES: UserRole[] = ['مدیر', 'حسابدار', 'کارشناس فروش'];
const VALID_MSG_CATS: QuickMessageCategory[] = [
  'سفارش و قیمت',
  'سایز و اندازه',
  'ارسال و پیگیری',
  'مراقبت چرم',
  'عمومی',
];

function isPlainObj(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function numOr(v: unknown, fallback: number, min = -Infinity, max = Infinity): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function strOr(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : typeof v === 'number' && Number.isFinite(v) ? String(v) : fallback;
}

function sanitizeArray<T>(
  raw: unknown,
  fallback: T[],
  mapFn: (item: Record<string, unknown>, idx: number) => T | null,
  allowEmpty = true
): T[] {
  if (!Array.isArray(raw)) return fallback;
  const out: T[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!isPlainObj(item)) continue;
    const mapped = mapFn(item, i);
    if (mapped !== null) out.push(mapped);
  }
  if (!allowEmpty && out.length === 0) return fallback;
  return out;
}

export function sanitizeSettings(raw: unknown): SettingsState {
  if (!isPlainObj(raw)) return DEFAULT_SETTINGS;

  const shoeRaw = isPlainObj(raw.shoeTbl) ? raw.shoeTbl : {};
  const mapShoe = (r: Record<string, unknown>): ShoeRow | null => {
    const eu = numOr(r.eu, NaN, 10, 60);
    const cm = numOr(r.cm, NaN, 8, 45);
    if (!Number.isFinite(eu) || !Number.isFinite(cm)) return null;
    return {
      eu,
      uk: numOr(r.uk, 0, 0, 30),
      us: numOr(r.us, 0, 0, 30),
      cm,
    };
  };

  const jacketRaw = isPlainObj(raw.jacketTbl) ? raw.jacketTbl : {};
  const mapJacket = (r: Record<string, unknown>): JacketRow | null => {
    const eu = numOr(r.eu, NaN, 20, 80);
    const chestMin = numOr(r.chestMin, NaN, 40, 200);
    const chestMax = numOr(r.chestMax, NaN, 40, 220);
    if (!Number.isFinite(eu) || !Number.isFinite(chestMin) || !Number.isFinite(chestMax)) return null;
    const row: JacketRow = {
      eu,
      letter: strOr(r.letter, String(eu)),
      chestMin,
      chestMax: Math.max(chestMin, chestMax),
    };
    if (r.waistMin !== undefined) row.waistMin = numOr(r.waistMin, 60, 30, 200);
    if (r.waistMax !== undefined) row.waistMax = numOr(r.waistMax, 70, 30, 220);
    return row;
  };

  const pantsRaw = isPlainObj(raw.pantsTbl) ? raw.pantsTbl : {};
  const mapPants = (r: Record<string, unknown>): PantsRow | null => {
    const eu = numOr(r.eu, NaN, 20, 80);
    const waistMax = numOr(r.waistMax, NaN, 40, 200);
    const hipMax = numOr(r.hipMax, NaN, 50, 220);
    if (!Number.isFinite(eu) || !Number.isFinite(waistMax) || !Number.isFinite(hipMax)) return null;
    return {
      eu,
      inchSize: numOr(r.inchSize, 30, 15, 70),
      waistMin: numOr(r.waistMin, Math.max(40, waistMax - 4), 30, 200),
      waistMax,
      hipMin: numOr(r.hipMin, Math.max(50, hipMax - 4), 40, 220),
      hipMax,
      inseam: numOr(r.inseam, 80, 30, 130),
    };
  };

  const shipRaw = isPlainObj(raw.shipTbl) ? raw.shipTbl : {};
  const mapShip = (r: Record<string, unknown>): ShipTier | null => {
    const maxKg = numOr(r.maxKg, NaN, 0.05, 1000);
    const price = numOr(r.price, NaN, 0, 1e10);
    if (!Number.isFinite(maxKg) || !Number.isFinite(price)) return null;
    return { maxKg, price };
  };

  const collapsedClean: Record<string, boolean> = {};
  if (isPlainObj(raw.collapsed)) {
    for (const [k, v] of Object.entries(raw.collapsed)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      if (typeof v === 'boolean') collapsedClean[k] = v;
    }
  }

  return {
    schemaVersion: 2,
    mg: numOr(raw.mg, DEFAULT_SETTINGS.mg, 0, 94.9),
    ex: numOr(raw.ex, DEFAULT_SETTINGS.ex, 0, 1e12),
    rd: [0, 1000, 10000, 50000].includes(numOr(raw.rd, DEFAULT_SETTINGS.rd))
      ? numOr(raw.rd, DEFAULT_SETTINGS.rd)
      : DEFAULT_SETTINGS.rd,
    vat: numOr(raw.vat, DEFAULT_SETTINGS.vat, 0, 100),
    theme: raw.theme === 'dark' ? 'dark' : 'light',
    palette: VALID_PALETTES.includes(raw.palette as ThemePaletteId)
      ? (raw.palette as ThemePaletteId)
      : DEFAULT_SETTINGS.palette,
    motion3d: typeof raw.motion3d === 'boolean' ? raw.motion3d : DEFAULT_SETTINGS.motion3d,
    role: VALID_ROLES.includes(raw.role as UserRole) ? (raw.role as UserRole) : DEFAULT_SETTINGS.role,
    accessT: typeof raw.accessT === 'boolean' ? raw.accessT : DEFAULT_SETTINGS.accessT,
    favs: Array.isArray(raw.favs)
      ? raw.favs.filter((x): x is string => typeof x === 'string' && x.length > 0).slice(0, 40)
      : DEFAULT_SETTINGS.favs,
    collapsed: collapsedClean,
    bnpl: sanitizeArray(
      raw.bnpl,
      DEFAULT_SETTINGS.bnpl,
      (item, idx) => {
        const name = strOr(item.name).trim();
        if (!name) return null;
        return {
          id: strOr(item.id, `bnpl_${idx}`),
          name,
          fee: strOr(item.fee, ''),
        };
      },
      true
    ),
    shoeTbl: {
      women: sanitizeArray(shoeRaw.women, DEFAULT_SETTINGS.shoeTbl.women, mapShoe, false),
      men: sanitizeArray(shoeRaw.men, DEFAULT_SETTINGS.shoeTbl.men, mapShoe, false),
      kids: sanitizeArray(shoeRaw.kids, DEFAULT_SETTINGS.shoeTbl.kids, mapShoe, false),
    },
    beltTbl: sanitizeArray(
      raw.beltTbl,
      DEFAULT_SETTINGS.beltTbl,
      (r) => {
        const waistMin = numOr(r.waistMin, NaN, 30, 200);
        const waistMax = numOr(r.waistMax, NaN, 30, 220);
        const beltSize = numOr(r.beltSize, NaN, 40, 200);
        if (!Number.isFinite(waistMin) || !Number.isFinite(waistMax) || !Number.isFinite(beltSize)) return null;
        return {
          waistMin,
          waistMax: Math.max(waistMin, waistMax),
          pantSize: strOr(r.pantSize, '—'),
          beltSize,
        };
      },
      false
    ),
    gloveTbl: sanitizeArray(
      raw.gloveTbl,
      DEFAULT_SETTINGS.gloveTbl,
      (r) => {
        const label = strOr(r.label).trim();
        const palmMin = numOr(r.palmMin, NaN, 5, 40);
        const palmMax = numOr(r.palmMax, NaN, 5, 45);
        if (!label || !Number.isFinite(palmMin) || !Number.isFinite(palmMax)) return null;
        return {
          label,
          numSize: strOr(r.numSize, label),
          palmMin,
          palmMax: Math.max(palmMin, palmMax),
          fingerMin: numOr(r.fingerMin, 7, 3, 20),
          fingerMax: numOr(r.fingerMax, 8, 3, 25),
        };
      },
      false
    ),
    bagDev: sanitizeArray(
      raw.bagDev,
      DEFAULT_SETTINGS.bagDev,
      (r, idx) => {
        const name = strOr(r.name).trim();
        const length = numOr(r.length, NaN, 1, 200);
        const width = numOr(r.width, NaN, 1, 200);
        if (!name || !Number.isFinite(length) || !Number.isFinite(width)) return null;
        return {
          id: strOr(r.id, `dev_${idx}`),
          name,
          length,
          width,
          thickness: numOr(r.thickness, 2, 0.1, 100),
        };
      },
      false
    ),
    jacketTbl: {
      men: sanitizeArray(jacketRaw.men, DEFAULT_SETTINGS.jacketTbl.men, mapJacket, false),
      women: sanitizeArray(jacketRaw.women, DEFAULT_SETTINGS.jacketTbl.women, mapJacket, false),
    },
    pantsTbl: {
      men: sanitizeArray(pantsRaw.men, DEFAULT_SETTINGS.pantsTbl.men, mapPants, false),
      women: sanitizeArray(pantsRaw.women, DEFAULT_SETTINGS.pantsTbl.women, mapPants, false),
    },
    shipTbl: {
      post: sanitizeArray(shipRaw.post, DEFAULT_SETTINGS.shipTbl.post, mapShip, true),
      tipax: sanitizeArray(shipRaw.tipax, DEFAULT_SETTINGS.shipTbl.tipax, mapShip, true),
      courier: sanitizeArray(shipRaw.courier, DEFAULT_SETTINGS.shipTbl.courier, mapShip, true),
    },
    weightTbl: sanitizeArray(
      raw.weightTbl,
      DEFAULT_SETTINGS.weightTbl,
      (r, idx) => {
        const name = strOr(r.name).trim();
        const grams = numOr(r.grams, NaN, 1, 100000);
        if (!name || !Number.isFinite(grams)) return null;
        return { id: strOr(r.id, `w_${idx}`), name, grams };
      },
      false
    ),
    leatherCons: sanitizeArray(
      raw.leatherCons,
      DEFAULT_SETTINGS.leatherCons,
      (r, idx) => {
        const name = strOr(r.name).trim();
        const sqft = numOr(r.sqft, NaN, 0.1, 1000);
        const sqm = numOr(r.sqm, NaN, 0.01, 200);
        if (!name || !Number.isFinite(sqft) || !Number.isFinite(sqm)) return null;
        return { id: strOr(r.id, `lc_${idx}`), name, sqft, sqm };
      },
      false
    ),
    holidays: Array.isArray(raw.holidays)
      ? raw.holidays.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      : DEFAULT_SETTINGS.holidays,
    leatherInfo: sanitizeArray(
      raw.leatherInfo,
      DEFAULT_SETTINGS.leatherInfo,
      (r, idx) => {
        const name = strOr(r.name).trim();
        if (!name) return null;
        return {
          id: strOr(r.id, `li_${idx}`),
          name,
          softness: strOr(r.softness, ''),
          durability: strOr(r.durability, ''),
          stretch: strOr(r.stretch, ''),
          care: strOr(r.care, ''),
        };
      },
      false
    ),
    careList: sanitizeArray(
      raw.careList,
      DEFAULT_SETTINGS.careList,
      (r, idx) => {
        const customer = strOr(r.customer).trim();
        const product = strOr(r.product).trim();
        const dueDate = strOr(r.dueDate).trim();
        if (!customer || !product || !dueDate) return null;
        return {
          id: strOr(r.id, `care_${idx}`),
          customer,
          product,
          buyDate: strOr(r.buyDate, dueDate),
          dueDate,
          done: Boolean(r.done),
        };
      },
      true
    ),
    quickMsgs: sanitizeArray(
      raw.quickMsgs,
      DEFAULT_SETTINGS.quickMsgs,
      (r, idx) => {
        const title = strOr(r.title).trim();
        const body = strOr(r.body).trim();
        if (!title || !body) return null;
        const cat = VALID_MSG_CATS.includes(r.category as QuickMessageCategory)
          ? (r.category as QuickMessageCategory)
          : 'عمومی';
        return {
          id: strOr(r.id, `msg_${idx}`),
          title,
          category: cat,
          body,
          isDefault: Boolean(r.isDefault),
        };
      },
      false
    ),
  };
}

export function loadSettings(): SettingsState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return sanitizeSettings(JSON.parse(raw));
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
