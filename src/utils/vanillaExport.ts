// Generates drop-in single-file HTML JS code matching the owner's TL / calc(el) / renderT() / S architecture

export const VANILLA_DROPIN_SNIPPET = `/* === امپراطور چرم — کد جایگزین‌شونده برای فایل HTML تکی === */
/* ۱) نرمال‌سازی اعداد فارسی/عربی و فرمت خروجی */
function toEnN(v){
  return String(v==null?'':v)
    .replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/٫/g,'.').replace(/[,٬\\s\\u200c]/g,'');
}
function pNum(v){ const s=toEnN(v).trim(); if(!s||s==='-'||s==='.')return NaN; const n=Number(s); return Number.isFinite(n)?n:NaN; }
function toFa(v){ return String(v).replace(/\\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]); }
function fmtFa(n,dec=0){
  if(!Number.isFinite(n)) return '—';
  const sign=n<0?'−':'', a=Math.abs(n), f=dec>0?Number(a.toFixed(dec)):Math.round(a);
  const p=String(f).split('.');
  return sign+toFa(p[0].replace(/\\B(?=(\\d{3})+(?!\\d))/g,'٬')+(p[1]?'٫'+p[1]:''));
}

/* ۲) کلیدهای جدید در شیء تنظیمات S (در کنار S.mg, S.ex, S.rd, S.vat) */
function initToolSettings(){
  S.favs = S.favs || ['price','jacket','shoe2'];
  S.collapsed = S.collapsed || {};
  S.bnpl = S.bnpl || [{id:'snapp',name:'اسنپ‌پی',fee:''},{id:'digipay',name:'دیجی‌پی',fee:''},{id:'torob',name:'ترب‌پی',fee:''}];
  S.shipTbl = S.shipTbl || {post:[],tipax:[],courier:[]};
  S.holidays = S.holidays || ['1405/01/01','1405/01/02','1405/01/03','1405/01/04','1405/01/12','1405/01/13'];
  S.careList = S.careList || [];
  // جدول‌های سایز shoeTbl, beltTbl, gloveTbl, bagDev, jacketTbl, pantsTbl, weightTbl, leatherCons, leatherInfo
}

/* ۳) دسترسی نقش‌ها برای ابزارهای مالی */
const FIN_RESTRICTED = new Set(['bnpl','breakeven','order','leather']);
function canAccessTool(id, role){
  if(!hasAccess('t')) return false;
  if(FIN_RESTRICTED.has(id)) return role==='مدیر' || role==='حسابدار';
  return true;
}

/* ۴) ساختار شیء TL: کلید -> [عنوان، تابع HTML ساز] */
const TL = {
  price: ['🧮 قیمت‌گذاری با سود از قیمت فروش', () => \`
    <div class="row">
      <input data-k="buy" placeholder="قیمت خرید" oninput="calc(this)">
      <input data-k="ex" value="\${S.ex||0}" placeholder="هزینه اضافه" oninput="calc(this)">
      <input data-k="mg" value="\${S.mg||25}" placeholder="سود ٪" oninput="calc(this)">
      <select data-k="rd" onchange="calc(this)">
        <option value="0"\${S.rd==0?' selected':''}>بدون رند</option>
        <option value="1000"\${S.rd==1000?' selected':''}>۱٬۰۰۰</option>
        <option value="10000"\${S.rd==10000?' selected':''}>۱۰٬۰۰۰</option>
        <option value="50000"\${S.rd==50000?' selected':''}>۵۰٬۰۰۰</option>
      </select>
    </div><div data-o>عدد را وارد کنید.</div>\`],

  breakeven: ['⚖️ نقطه‌ی سربه‌سر تخفیف', () => \`
    <div class="row">
      <input data-k="p" placeholder="قیمت فروش فعلی" oninput="calc(this)">
      <input data-k="c" placeholder="قیمت تمام‌شده" oninput="calc(this)">
      <input data-k="d" placeholder="درصد تخفیف" oninput="calc(this)">
    </div><div data-o>عدد را وارد کنید.</div>\`],

  bnpl: ['💳 قیمت‌گذاری با کارمزد اقساط', () => \`
    <div class="row">
      <input data-k="buy" placeholder="قیمت خرید" oninput="calc(this)">
      <input data-k="ex" value="\${S.ex||0}" placeholder="هزینه اضافه" oninput="calc(this)">
      <input data-k="mg" value="\${S.mg||25}" placeholder="سود هدف ٪" oninput="calc(this)">
    </div><div data-o>قیمت خرید را وارد کنید و کارمزد هر پلتفرم را در تنظیمات بنویسید.</div>\`],

  jacket: ['🧥 سایز کت، ژاکت و پالتوی چرم', () => \`
    <div class="row">
      <select data-k="g" onchange="calc(this)"><option value="men">مردانه</option><option value="women">زنانه</option></select>
      <input data-k="chest" placeholder="دور سینه (cm)" oninput="calc(this)">
      <select data-k="layer" onchange="calc(this)">
        <option value="tshirt">فقط تی‌شرت</option>
        <option value="shirt">پیراهن/ژاکت نازک</option>
        <option value="sweater">سویشرت یا ژاکت ضخیم</option>
      </select>
    </div><div data-o>دور سینه را وارد کنید.</div>
    <small class="warn">تقریبی است؛ جدول خود برند را ملاک بگیرید</small>\`]
  // سایر کلیدها: batch, disc, unit, shoe, shoe2, footguide, belt, glove, bag, garment, pants, fitchat, order, deposit, words, ship, weight, leather, eta, care, leathertype, pdf
};

/* ۵) تابع محاسبه بر اساس el.dataset.t و [data-o] */
function calc(el){
  const box = el.closest('[data-t]');
  if(!box) return;
  const t = box.dataset.t;
  const out = box.querySelector('[data-o]');
  const val = k => { const inp = box.querySelector('[data-k="'+k+'"]'); return inp ? inp.value : ''; };
  const num = k => pNum(val(k));

  if(t === 'price'){
    const buy = num('buy'), ex = num('ex')||0, mg = num('mg')||0, rd = num('rd')||0;
    S.ex = ex; S.mg = mg; S.rd = rd; saveS();
    if(!Number.isFinite(buy) || buy <= 0){ out.textContent = 'عدد را وارد کنید.'; return; }
    if(mg >= 95 || mg < 0){ out.textContent = 'درصد سود باید کمتر از ۹۵٪ باشد.'; return; }
    const raw = (buy + ex) / (1 - mg/100);
    const sell = rd > 0 ? Math.ceil(raw / rd) * rd : Math.round(raw);
    out.innerHTML = 'قیمت فروش: <b>' + fmtFa(sell) + ' تومان</b>';
  }
  else if(t === 'breakeven'){
    const p = num('p'), c = num('c'), d = num('d');
    if(!Number.isFinite(p) || !Number.isFinite(c) || !Number.isFinite(d)){ out.textContent='عدد را وارد کنید.'; return; }
    const m0 = p - c, m1 = p*(1 - d/100) - c;
    if(m1 <= 0){ out.innerHTML = '<b style="color:#b91c1c">با این تخفیف زیان‌ده است.</b>'; return; }
    const r = m0 / m1;
    out.innerHTML = 'حاشیه قبل: ' + fmtFa(m0) + ' ← بعد: ' + fmtFa(m1) + '<br>فروش لازم: <b>' + fmtFa(r,2) + ' برابر (' + fmtFa((r-1)*100,1) + '٪ بیشتر)</b>';
  }
  else if(t === 'bnpl'){
    const buy = num('buy'), ex = num('ex')||0, mg = num('mg')||0;
    if(!Number.isFinite(buy) || buy<=0){ out.textContent='عدد را وارد کنید.'; return; }
    out.innerHTML = (S.bnpl||[]).map(pl=>{
      const fee = pNum(pl.fee);
      if(!Number.isFinite(fee)) return pl.name + ': کارمزد را وارد کنید';
      if(mg+fee>=95) return pl.name + ': مجموع سود و کارمزد باید کمتر از ۹۵٪ باشد';
      const denom = 1 - mg/100 - fee/100;
      return pl.name + ': <b>' + fmtFa(Math.ceil((buy+ex)/denom)) + ' تومان</b>';
    }).join('<br>');
  }
}

/* ۶) رندر گروه‌های تاشو + جستجو + برگزیده‌ها در renderT() */
function renderT(query, role){
  const q = toEnN(query||'').toLowerCase();
  const favs = new Set(S.favs||[]);
  // رندر برگزیده‌ها در بالا، سپس گروه‌های تاشو با فیلتر نقش canAccessTool(id, role)
}`;

export const NEW_SETTINGS_KEYS = [
  { key: 'S.favs', desc: 'فهرست ابزارهای نشان‌شده با ⭐ برای نمایش در بالای صفحه' },
  { key: 'S.collapsed', desc: 'وضعیت باز یا بسته‌بودن گروه‌های تاشو' },
  { key: 'S.bnpl', desc: 'فهرست پلتفرم‌های اقساطی (اسنپ‌پی، دیجی‌پی، ترب‌پی) و درصد کارمزد هر کدام' },
  { key: 'S.shoeTbl', desc: 'جدول سایز کفش زنانه، مردانه و بچگانه (EU, UK, US, cm)' },
  { key: 'S.beltTbl', desc: 'جدول سایز کمربند و معادل شلوار' },
  { key: 'S.gloveTbl', desc: 'جدول سایز دستکش (دور کف دست و طول انگشت)' },
  { key: 'S.bagDev', desc: 'ابعاد پیش‌فرض لپ‌تاپ، تبلت و A4 برای ابزار کیف' },
  { key: 'S.jacketTbl', desc: 'جدول سایز کت و پالتوی چرم مردانه و زنانه' },
  { key: 'S.pantsTbl', desc: 'جدول سایز شلوار و دامن چرم' },
  { key: 'S.shipTbl', desc: 'جدول تعرفه ارسال پست پیشتاز، تیپاکس و پیک (خالی در پیش‌فرض)' },
  { key: 'S.weightTbl', desc: 'وزن تقریبی محصولات برای بسته‌بندی و محاسبه وزن کارتن' },
  { key: 'S.leatherCons', desc: 'جدول مصرف چرم بر حسب فوت/متر مربع (نمونه قابل ویرایش)' },
  { key: 'S.holidays', desc: 'لیست تاریخ‌های تعطیل رسمی شمسی برای محاسبه تحویل' },
  { key: 'S.leatherInfo', desc: 'جدول راهنمای انواع چرم (نرمی، دوام، باز شدن، مراقبت)' },
  { key: 'S.schemaVersion', desc: 'نسخه ساختار داده‌ها برای مهاجرت ایمن تنظیمات قبلی' },
  { key: 'S.quickMsgs', desc: 'پیام‌های آماده و قابل ویرایش با دسته‌بندی و جای‌نگهدارها' },
  { key: 'S.careList', desc: 'لیست یادآورهای زمانی مراقبت و نگهداری چرم' },
];

export const OWNER_DEFAULTS_TO_REVIEW = [
  'تعرفه پست پیشتاز، تیپاکس و پیک (S.shipTbl) — در کد خالی است و باید توسط مالک پر شود.',
  'درصد کارمزد اسنپ‌پی، دیجی‌پی و ترب‌پی (S.bnpl) — بدون عدد ثابت است؛ بر اساس قرارداد فروشگاه وارد شود.',
  'جدول سایز کفش برندها و کت/شلوار (S.shoeTbl, S.jacketTbl, S.pantsTbl) — مقادیر شروع تقریبی هستند.',
  'مصرف چرم در کارگاه (S.leatherCons) و وزن دقیق کارتن و محصولات (S.weightTbl) — برچسب «نمونه» دارند.',
  'روزهای تعطیل رسمی سال جاری (S.holidays) — برای محاسبه دقیق ETA به‌روزرسانی شود.',
];
