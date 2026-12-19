import { DEFAULT_QUICK_MESSAGES, DEFAULT_SETTINGS, GROUPS_META, SettingsState, TOOLS_META } from '../data/defaults';

function safeJsonForHtml(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function generateStandaloneOfflineHtml(settings: SettingsState): string {
  const initialJson = safeJsonForHtml(settings);
  const defaultJson = safeJsonForHtml(DEFAULT_SETTINGS);
  const defaultMsgsJson = safeJsonForHtml(DEFAULT_QUICK_MESSAGES);
  const toolsMetaJson = safeJsonForHtml(TOOLS_META);
  const groupsMetaJson = safeJsonForHtml(GROUPS_META);

  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>امپراطور چرم — نسخه مستقل آفلاین</title>
<style>
  :root{
    --bg:#EFE5D8;--card:#FAF5ED;--card-dark:#1E130D;--ink:#22150D;--muted:#7D6652;
    --border:#E0CEB6;--gold1:#ECC173;--gold2:#D99F45;--gold3:#BD7B26;
    --espresso1:#3A2519;--espresso2:#22150D;--espresso3:#160D08;
  }
  *{box-sizing:border-box}
  html,body{margin:0;padding:0;background:var(--bg);color:var(--ink);font-family:system-ui,-apple-system,"Segoe UI",Tahoma,"Vazirmatn",sans-serif;direction:rtl}
  body.dark{--bg:#120B07;--card:#1E130D;--ink:#FAF2E6;--muted:#B9A48E;--border:#493223}
  input,select,textarea,button{font-family:inherit;font-size:16px}
  .wrap{max-width:1180px;margin:0 auto;padding:12px 12px 76px}
  .layout{display:grid;grid-template-columns:1fr;gap:16px}
  @media(min-width:960px){.layout{grid-template-columns:360px 1fr;align-items:start}}
  .leather{background:radial-gradient(circle at 20% 0%,var(--espresso1),var(--espresso2) 55%,var(--espresso3));color:#FAF2E6;border:1px solid rgba(198,139,59,.35);box-shadow:0 10px 28px -8px rgba(15,8,4,.5);border-radius:20px}
  .cream{background:var(--card);border:1px solid var(--border);border-radius:20px;box-shadow:0 8px 24px -10px rgba(48,26,12,.15)}
  .hero{padding:16px;border-radius:20px 20px 0 0}
  .row{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px}
  .grid2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  .inp,select.inp,textarea.inp{width:100%;min-height:42px;padding:8px 11px;border-radius:12px;border:1px solid var(--border);background:#FFFDF9;color:#22150D}
  body.dark .inp,body.dark select.inp,body.dark textarea.inp{background:#140C08;color:#FAF2E6;border-color:#493223}
  .leather .inp,.leather select.inp,.leather textarea.inp{background:#140C08;color:#FAF2E6;border-color:#4D3423}
  .btn{min-height:42px;padding:8px 14px;border-radius:12px;border:1px solid var(--border);background:#F3E9DB;color:#4E2F1B;font-weight:700;cursor:pointer;font-size:13px;display:inline-flex;align-items:center;justify-content:center;gap:6px}
  .btn-gold{background:linear-gradient(180deg,var(--gold1),var(--gold2) 55%,var(--gold3));color:#1B100A;border:none}
  .btn-dark{background:#2C1C12;color:#F9D896;border:1px solid #5B3D28}
  .btn-danger{background:#dc2626;color:#fff;border:none}
  .btn-sm{min-height:34px;padding:5px 10px;font-size:12px;border-radius:10px}
  .tile{background:linear-gradient(180deg,#FDF9F3,#F4EBDD);border:1px solid #E2D2BC;border-radius:14px;padding:10px 6px;text-align:center;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:6px;font-size:12px;font-weight:700;color:#2A190E}
  body.dark .tile{background:linear-gradient(180deg,#271911,#1C120C);border-color:#442E20;color:#FAF1E4}
  .tile.active{outline:2px solid var(--gold2)}
  .out{margin-top:10px;padding:14px;border-radius:16px;border:1px solid var(--border);background:#FFFDF9;font-size:14px;line-height:1.7}
  body.dark .out{background:#160E09}
  .leather .out{background:radial-gradient(circle at 50% 0%,rgba(227,174,88,.2),rgba(24,14,9,.97) 75%);border-color:rgba(226,173,90,.65);color:#FAF2E6}
  .lbl{display:block;font-size:12px;font-weight:700;margin-bottom:4px;color:var(--muted)}
  .leather .lbl{color:#E7D4BD}
  .warn{margin-top:8px;padding:9px 12px;border-radius:12px;background:#FCEAC6;border:1px solid #E7BC6C;color:#5B3510;font-size:12px}
  .err{color:#b91c1c;font-weight:700;font-size:12px}
  .leather .err{color:#fca5a5}
  .acc-head{width:100%;display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border-radius:14px;border:1px solid rgba(212,154,69,.35);background:linear-gradient(180deg,#342116,#1D110A);color:#FAF1E4;font-weight:700;font-size:13px;cursor:pointer;margin-top:8px}
  .desc-box{font-size:12px;padding:8px 12px;border-radius:12px;border:1px solid var(--border);background:#F3E9DB;color:#5B3A23;margin-bottom:10px}
  .leather .desc-box{background:rgba(23,14,9,.75);border-color:#4A3222;color:#DFCBB4}
  .nav-btm{position:fixed;bottom:0;inset-inline:0;height:56px;background:#1F130C;border-top:1px solid #5A3D28;display:flex;justify-content:center;gap:6px;padding:6px 10px;z-index:30}
  .nav-btm button{flex:1;max-width:140px;border-radius:10px;border:none;background:transparent;color:#D7BE9D;font-size:12px;font-weight:700;cursor:pointer}
  .nav-btm button.active{background:linear-gradient(180deg,var(--gold1),var(--gold2));color:#1B100A}
  .receipt{border:2px dashed #D6C1A8;border-radius:16px;padding:14px;background:#FFFDF9;color:#22150D;font-size:13px;line-height:1.8}
  @media print{body *{visibility:hidden}#postal-receipt-print,#postal-receipt-print *{visibility:visible}#postal-receipt-print{position:fixed;inset:12px;background:#fff;border:2px solid #000}}
</style>
</head>
<body>
<div class="wrap">
  <div class="layout">
    <aside class="cream" id="hub-panel">
      <div class="leather hero">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
          <div>
            <strong style="font-size:17px;color:#F9D896">امپراطور چرم</strong>
            <div style="font-size:11px;color:#D7BE9D">نسخه مستقل آفلاین · ۲۸ ابزار</div>
          </div>
          <div style="display:flex;gap:6px">
            <button type="button" class="btn btn-dark btn-sm" onclick="toggleTheme()">🌙/☀️</button>
            <button type="button" class="btn btn-gold btn-sm" onclick="openBackupPanel()">پشتیبان</button>
          </div>
        </div>
        <input id="search-box" class="inp" placeholder="جستجو در ابزارها..." oninput="renderHub()">
        <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-sm btn-gold" onclick="setShortcut('all')">همه</button>
          <button type="button" class="btn btn-sm btn-dark" onclick="setShortcut('fav')">⭐ ویژه</button>
          <button type="button" class="btn btn-sm btn-dark" onclick="setShortcut('finance')">مالی</button>
          <button type="button" class="btn btn-sm btn-dark" onclick="setShortcut('sizing')">سایز</button>
        </div>
      </div>
      <div id="hub-groups" style="padding:10px 12px 14px"></div>
    </aside>

    <main id="tool-stage"></main>
  </div>
</div>

<nav class="nav-btm">
  <button type="button" class="active" onclick="switchView('tools')">ابزارها</button>
  <button type="button" onclick="openTool('messages')">پیام‌ها</button>
  <button type="button" onclick="openTool('barcode')">بارکد</button>
  <button type="button" onclick="openTool('pdf')">رسید پستی</button>
</nav>

<script>
const STORAGE_KEY = 'emperor_leather_standalone_v1';
const INITIAL_S = ${initialJson};
const DEFAULT_S_CLEAN = ${defaultJson};
const DEFAULT_MSGS = ${defaultMsgsJson};
const TOOLS_META = ${toolsMetaJson};
const GROUPS_META = ${groupsMetaJson};
const MSG_CATS = ['همه','سفارش و قیمت','سایز و اندازه','ارسال و پیگیری','مراقبت چرم','عمومی'];

let S = loadS();
let currentToolId = 'price';
let currentShortcut = 'all';
let backupOpen = false;
let sessionBarcode = '';
let msgFilterCat = 'همه';
let msgSearchQ = '';
let msgEditId = null;
let msgPendingDelId = null;
let msgPendingReset = false;
let renderedMsgsCache = [];
let offlineWeightQtys = {};

function cloneClean(obj){return JSON.parse(JSON.stringify(obj));}
function isObj(v){return Boolean(v)&&typeof v==='object'&&!Array.isArray(v);}
function safeStr(v,fb){return typeof v==='string'?v:(typeof v==='number'&&Number.isFinite(v)?String(v):(fb||''));}
function safeNum(v,fb,mn,mx){
  const n=typeof v==='number'?v:(typeof v==='string'&&v.trim()!==''?Number(v):NaN);
  if(!Number.isFinite(n))return fb;
  let r=n;if(typeof mn==='number'&&r<mn)r=mn;if(typeof mx==='number'&&r>mx)r=mx;return r;
}
function sanitizeS(raw){
  const base=cloneClean(INITIAL_S);
  if(!isObj(raw))return base;
  base.mg=safeNum(raw.mg,base.mg,0,94.9);
  base.ex=safeNum(raw.ex,base.ex,0,1e12);
  base.rd=[0,1000,10000,50000].includes(Number(raw.rd))?Number(raw.rd):base.rd;
  base.vat=safeNum(raw.vat,base.vat,0,100);
  base.theme=raw.theme==='dark'?'dark':'light';
  if(Array.isArray(raw.favs))base.favs=raw.favs.filter(x=>typeof x==='string'&&x.length>0).slice(0,40);
  if(Array.isArray(raw.bnpl)){
    base.bnpl=raw.bnpl.filter(isObj).map((p,i)=>({id:safeStr(p.id,'bn_'+i),name:safeStr(p.name,'سرویس'),fee:safeStr(p.fee,'')}));
  }
  if(Array.isArray(raw.holidays))base.holidays=raw.holidays.filter(x=>typeof x==='string'&&x.trim().length>0);
  if(isObj(raw.shipTbl)){
    ['post','tipax','courier'].forEach(k=>{
      if(Array.isArray(raw.shipTbl[k])){
        base.shipTbl[k]=raw.shipTbl[k].filter(isObj).map(r=>({maxKg:safeNum(r.maxKg,1,0.05,1000),price:safeNum(r.price,0,0,1e10)}));
      }
    });
  }
  if(Array.isArray(raw.quickMsgs)){
    const qm=raw.quickMsgs.filter(isObj).map((m,i)=>({
      id:safeStr(m.id,'msg_'+i),
      title:safeStr(m.title,'').trim(),
      category:MSG_CATS.slice(1).includes(m.category)?m.category:'عمومی',
      body:safeStr(m.body,'').trim(),
      isDefault:Boolean(m.isDefault)
    })).filter(m=>m.title&&m.body);
    if(qm.length)base.quickMsgs=qm;
  }
  if(Array.isArray(raw.careList)){
    base.careList=raw.careList.filter(isObj).map((c,i)=>({
      id:safeStr(c.id,'c_'+i),
      customer:safeStr(c.customer,'').trim(),
      product:safeStr(c.product,'کفش'),
      buyDate:safeStr(c.buyDate,''),
      dueDate:safeStr(c.dueDate,''),
      done:Boolean(c.done)
    })).filter(c=>c.customer&&c.dueDate);
  }
  return base;
}

function loadS(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    if(!raw) return cloneClean(INITIAL_S);
    return sanitizeS(JSON.parse(raw));
  }catch{return cloneClean(INITIAL_S);}
}
function saveS(){
  try{localStorage.setItem(STORAGE_KEY, JSON.stringify(S));}catch{}
}
if(S.theme === 'dark') document.body.classList.add('dark');

function toggleTheme(){
  S.theme = S.theme === 'dark' ? 'light' : 'dark';
  document.body.classList.toggle('dark', S.theme === 'dark');
  saveS();
}
function escHtml(s){
  return String(s==null?'':s)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;')
    .replace(/'/g,'&#39;');
}
function toEn(v){
  return String(v==null?'':v)
    .replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/٫/g,'.').replace(/[,٬\\s\\u200c]/g,'');
}
function normQ(v){
  return toEn(v).replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/\\u200c/g,' ').trim().toLowerCase();
}
function pNum(v){const s=toEn(v).trim();if(!s||s==='-'||s==='.')return NaN;const n=Number(s);return Number.isFinite(n)?n:NaN;}
function rPrec(n,d=2){if(!Number.isFinite(n))return NaN;const f=10**d;return Math.round((n+Math.sign(n)*Number.EPSILON)*f)/f;}
function toFa(v){return String(v).replace(/\\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)]);}
function fmt(n,d=0){
  if(!Number.isFinite(n))return '—';
  const sign=n<0?'−':'', a=rPrec(Math.abs(n),d), p=String(a).split('.');
  return sign+toFa(p[0].replace(/\\B(?=(\\d{3})+(?!\\d))/g,'٬')+(p[1]?'٫'+p[1]:''));
}
function copyStr(txt, btn){
  if(!txt)return;
  const done=()=>{if(btn){const old=btn.textContent;btn.textContent='کپی شد ✓';setTimeout(()=>btn.textContent=old,1500);}};
  if(navigator.clipboard && window.isSecureContext){
    navigator.clipboard.writeText(txt).then(done).catch(()=>fallbackCopy(txt,done));
  }else{fallbackCopy(txt,done);}
}
function fallbackCopy(txt,cb){
  const ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';
  document.body.appendChild(ta);ta.select();try{document.execCommand('copy');cb();}catch{}document.body.removeChild(ta);
}

const ONES=['','یک','دو','سه','چهار','پنج','شش','هفت','هشت','نه'];
const TEENS=['ده','یازده','دوازده','سیزده','چهارده','پانزده','شانزده','هفده','هجده','نوزده'];
const TENS=['','','بیست','سی','چهل','پنجاه','شصت','هفتاد','هشتاد','نود'];
const HUN=['','یکصد','دویست','سیصد','چهارصد','پانصد','ششصد','هفتصد','هشتصد','نهصد'];
const SCL=['','هزار','میلیون','میلیارد','هزار میلیارد'];
function numWords(n){
  if(!Number.isFinite(n)||n<0)return '';
  let x=Math.floor(n);if(x===0)return 'صفر';if(x>=1e15)return 'عدد بسیار بزرگ است';
  const g=[];while(x>0){g.push(x%1000);x=Math.floor(x/1000);}
  const res=[];
  for(let i=g.length-1;i>=0;i--){
    const v=g[i];if(!v)continue;
    const h=Math.floor(v/100),r=v%100,t=Math.floor(r/10),o=r%10,p=[];
    if(h)p.push(HUN[h]);if(r>=10&&r<=19)p.push(TEENS[r-10]);else{if(t>1)p.push(TENS[t]);if(o)p.push(ONES[o]);}
    res.push(SCL[i]?p.join(' و ')+' '+SCL[i]:p.join(' و '));
  }
  return res.join(' و ');
}

/* Offline Jalali Calendar (exact parity with persian.ts) */
function g2j(gy,gm,gd){
  const g_d_m=[0,31,59,90,120,151,181,212,243,273,304,334];
  const gy2=gm>2?gy+1:gy;
  let days=355666+(365*gy)+Math.floor((gy2+3)/4)-Math.floor((gy2+99)/100)+Math.floor((gy2+399)/400)+gd+g_d_m[gm-1];
  let jy=-1595+33*Math.floor(days/12053);days%=12053;jy+=4*Math.floor(days/1461);days%=1461;
  if(days>365){jy+=Math.floor((days-1)/365);days=(days-1)%365;}
  const jm=days<186?1+Math.floor(days/31):7+Math.floor((days-186)/30);
  const jd=1+(days<186?days%31:(days-186)%30);
  return {jy,jm,jd};
}
function j2g(jy,jm,jd){
  const jy2=jy+1595;
  let days=-355668+365*jy2+Math.floor(jy2/33)*8+Math.floor(((jy2%33)+3)/4)+jd+(jm<7?(jm-1)*31:(jm-7)*30+186);
  let gy=400*Math.floor(days/146097);days%=146097;
  if(days>36524){gy+=100*Math.floor(--days/36524);days%=36524;if(days>=365)days++;}
  gy+=4*Math.floor(days/1461);days%=1461;
  if(days>365){gy+=Math.floor((days-1)/365);days=(days-1)%365;}
  let gd=days+1;
  const sal_a=[0,31,(gy%4===0&&gy%100!==0)||gy%400===0?29:28,31,30,31,30,31,31,30,31,30,31];
  let gm=0;for(gm=0;gm<13&&gd>sal_a[gm];gm++)gd-=sal_a[gm];
  return new Date(gy,gm-1,gd,12,0,0);
}
function todayJal(){const d=new Date();return g2j(d.getFullYear(),d.getMonth()+1,d.getDate());}
function parseJal(str){
  const s=toEn(str).replace(/[-.]/g,'/').trim();
  const m=s.match(/^(\\d{4})\\/(\\d{1,2})\\/(\\d{1,2})$/);
  if(!m)return null;
  const jy=+m[1],jm=+m[2],jd=+m[3];
  if(jy<1300||jy>1500||jm<1||jm>12||jd<1||jd>31)return null;
  if(jm>6&&jd>30)return null;
  return {jy,jm,jd};
}
function fmtJalEn(j){return j.jy+'/'+String(j.jm).padStart(2,'0')+'/'+String(j.jd).padStart(2,'0');}
function fmtJalFa(j){return toFa(fmtJalEn(j));}
function addWorkDaysJalali(start,workDays,holidays){
  const hset=new Set((holidays||[]).map(x=>toEn(x).trim()));
  const cur=j2g(start.jy,start.jm,start.jd);
  let rem=Math.max(0,Math.round(workDays)),guard=0;
  while(rem>0&&guard<365){
    guard++;cur.setDate(cur.getDate()+1);
    const jCur=g2j(cur.getFullYear(),cur.getMonth()+1,cur.getDate());
    if(cur.getDay()===5||hset.has(fmtJalEn(jCur)))continue;
    rem--;
  }
  return g2j(cur.getFullYear(),cur.getMonth()+1,cur.getDate());
}
function addMonthsJal(j,months){
  const tot=(j.jy*12+(j.jm-1))+months;
  const jy=Math.floor(tot/12),jm=(tot%12)+1,jd=Math.min(j.jd,jm<=6?31:jm<=11?30:29);
  return {jy,jm,jd};
}

function setShortcut(k){currentShortcut=k;renderHub();}
function switchView(){backupOpen=false;renderStage();}
function openBackupPanel(){backupOpen=true;renderStage();}
function openTool(id){backupOpen=false;currentToolId=id;renderHub();renderStage();window.scrollTo({top:0,behavior:'smooth'});}
function toggleFav(id){
  const i=S.favs.indexOf(id);
  if(i>=0)S.favs.splice(i,1);else S.favs.unshift(id);
  saveS();renderHub();renderStage();
}

function renderHub(){
  const q=normQ(document.getElementById('search-box').value||'');
  const box=document.getElementById('hub-groups');
  let html='';
  GROUPS_META.forEach(g=>{
    const items=TOOLS_META.filter(t=>{
      if(t.group!==g.id)return false;
      if(currentShortcut==='fav' && !S.favs.includes(t.id))return false;
      if(currentShortcut==='finance' && t.group!=='finance')return false;
      if(currentShortcut==='sizing' && t.group!=='sizing' && t.group!=='garment')return false;
      if(q){const hay=normQ(t.title+' '+t.desc+' '+t.keywords);if(!hay.includes(q))return false;}
      return true;
    });
    if(!items.length)return;
    html+='<div class="acc-head" onclick="this.nextElementSibling.hidden=!this.nextElementSibling.hidden"><span>'+escHtml(g.title)+' ('+toFa(items.length)+')</span><span>▾</span></div>';
    html+='<div class="grid3" style="margin-top:8px">';
    items.forEach(t=>{
      html+='<button type="button" class="tile'+(t.id===currentToolId?' active':'')+'" onclick="openTool(\\''+escHtml(t.id)+'\\')"><span style="font-size:20px">'+escHtml(t.icon)+'</span><span>'+escHtml(t.title)+'</span></button>';
    });
    html+='</div>';
  });
  box.innerHTML = html || '<p style="text-align:center;font-size:13px;padding:16px">ابزاری یافت نشد.</p>';
}

function renderStage(){
  const st=document.getElementById('tool-stage');
  if(backupOpen){
    st.innerHTML='<section class="cream" style="padding:18px">'
      +'<h2 style="margin-top:0">پشتیبان‌گیری و بازیابی تنظیمات آفلاین</h2>'
      +'<p style="font-size:13px;color:var(--muted)">تمام جدول‌ها، پیام‌های آماده و تنظیمات در حافظه مرورگر ذخیره می‌شوند و می‌توانید فایل پشتیبان JSON بگیرید.</p>'
      +'<div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0">'
      +'<button type="button" class="btn btn-gold" onclick="dlBackup()">دانلود فایل پشتیبان (JSON)</button>'
      +'<label class="btn" style="cursor:pointer">بازیابی از فایل JSON<input type="file" accept=".json,application/json" style="display:none" onchange="impBackup(this)"></label>'
      +'<button type="button" class="btn btn-danger" onclick="confirmResetOffline(this)">بازگردانی به پیش‌فرض</button>'
      +'</div><div id="bk-msg"></div></section>';
    return;
  }
  const meta=TOOLS_META.find(t=>t.id===currentToolId)||TOOLS_META[0];
  const isLeather=meta.group==='finance';
  const fav=S.favs.includes(meta.id);
  let h='<section class="'+(isLeather?'leather':'cream')+'" style="padding:18px" data-t="'+escHtml(meta.id)+'">';
  h+='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding-bottom:10px;border-bottom:1px solid rgba(190,150,95,.3);margin-bottom:12px">'
    +'<h2 style="margin:0;font-size:18px">'+escHtml(meta.icon+' '+meta.title)+'</h2>'
    +'<button type="button" class="btn btn-sm '+(fav?'btn-gold':'btn-dark')+'" onclick="toggleFav(\\''+escHtml(meta.id)+'\\')">'+(fav?'★ ویژه':'☆ افزودن به ویژه')+'</button></div>';
  if(meta.desc){
    h+='<div class="desc-box">'+escHtml(meta.desc)+(meta.example?'<div style="margin-top:4px;font-weight:700">مثال: '+escHtml(meta.example)+'</div>':'')+'</div>';
  }
  h+='<div id="tool-body">'+buildToolBody(meta.id)+'</div></section>';
  st.innerHTML=h;
  if(meta.id==='messages'){renderMsgListOffline();}
  else{runToolCalc(meta.id);}
}

function buildToolBody(id){
  if(id==='price'){
    return '<div class="row">'
      +'<div><label class="lbl">قیمت خرید (تومان)</label><input class="inp" id="f-buy" placeholder="مثلاً ۲۵۰۰۰۰۰" oninput="runToolCalc(\\'price\\')"></div>'
      +'<div><label class="lbl">هزینه اضافه (تومان)</label><input class="inp" id="f-ex" value="'+escHtml(S.ex)+'" oninput="runToolCalc(\\'price\\')"></div>'
      +'<div><label class="lbl">درصد سود از فروش (٪)</label><input class="inp" id="f-mg" value="'+escHtml(S.mg)+'" oninput="runToolCalc(\\'price\\')"></div>'
      +'<div><label class="lbl">رُند کردن</label><select class="inp" id="f-rd" onchange="runToolCalc(\\'price\\')">'
      +'<option value="0"'+(S.rd==0?' selected':'')+'>بدون رُند</option>'
      +'<option value="1000"'+(S.rd==1000?' selected':'')+'>هزار تومان</option>'
      +'<option value="10000"'+(S.rd==10000?' selected':'')+'>ده هزار تومان</option>'
      +'<option value="50000"'+(S.rd==50000?' selected':'')+'>پنجاه هزار تومان</option></select></div></div>'
      +'<div class="out" id="out-main"></div>'
      +'<button type="button" class="btn btn-gold" style="width:100%;margin-top:10px" onclick="copyOut(\\'out-main\\',this)">کپی نتیجه</button>';
  }
  if(id==='batch'){
    return '<label class="lbl">هر خط: نام محصول - قیمت خرید</label>'
      +'<textarea id="f-batch" class="inp" rows="4" placeholder="کت چرم - ۴۵۰۰۰۰۰" oninput="runToolCalc(\\'batch\\')"></textarea>'
      +'<div class="out" id="out-main"></div>';
  }
  if(id==='disc'){
    return '<div class="row">'
      +'<div><label class="lbl">قیمت اصلی (تومان)</label><input id="f-dp" class="inp" oninput="runToolCalc(\\'disc\\')"></div>'
      +'<div><label class="lbl">تخفیف (٪)</label><input id="f-dd" class="inp" oninput="runToolCalc(\\'disc\\')"></div>'
      +'<div><label class="lbl">ارزش افزوده (٪)</label><input id="f-dv" class="inp" value="'+escHtml(S.vat)+'" oninput="runToolCalc(\\'disc\\')"></div>'
      +'<div><label class="lbl">تمام‌شده (اختیاری)</label><input id="f-dc" class="inp" oninput="runToolCalc(\\'disc\\')"></div></div>'
      +'<div class="out" id="out-main"></div>';
  }
  if(id==='unit'){
    return '<div class="row">'
      +'<div><label class="lbl">تبدیل</label><select id="f-ud" class="inp" onchange="runToolCalc(\\'unit\\')"><option value="t2r">تومان به ریال (×۱۰)</option><option value="r2t">ریال به تومان (÷۱۰)</option></select></div>'
      +'<div><label class="lbl">مبلغ</label><input id="f-uv" class="inp" oninput="runToolCalc(\\'unit\\')"></div></div>'
      +'<div class="out" id="out-main"></div>';
  }
  if(id==='bnpl'){
    return '<div class="row">'
      +'<div><label class="lbl">قیمت خرید (تومان)</label><input id="f-bb" class="inp" oninput="runToolCalc(\\'bnpl\\')"></div>'
      +'<div><label class="lbl">هزینه اضافه</label><input id="f-be" class="inp" value="'+escHtml(S.ex)+'" oninput="runToolCalc(\\'bnpl\\')"></div>'
      +'<div><label class="lbl">سود هدف (٪)</label><input id="f-bm" class="inp" value="'+escHtml(S.mg)+'" oninput="runToolCalc(\\'bnpl\\')"></div></div>'
      +'<div style="margin-top:10px" class="row">'+(S.bnpl||[]).map((p,i)=>'<div><label class="lbl">کارمزد '+escHtml(p.name)+' (٪)</label><input class="inp" value="'+escHtml(p.fee)+'" oninput="S.bnpl['+i+'].fee=this.value;saveS();runToolCalc(\\'bnpl\\')"></div>').join('')+'</div>'
      +'<div class="out" id="out-main"></div>';
  }
  if(id==='breakeven'){
    return '<div class="row">'
      +'<div><label class="lbl">قیمت فروش فعلی</label><input id="f-bp" class="inp" oninput="runToolCalc(\\'breakeven\\')"></div>'
      +'<div><label class="lbl">قیمت تمام‌شده</label><input id="f-bc" class="inp" oninput="runToolCalc(\\'breakeven\\')"></div>'
      +'<div><label class="lbl">درصد تخفیف (٪)</label><input id="f-bd" class="inp" oninput="runToolCalc(\\'breakeven\\')"></div></div>'
      +'<div class="out" id="out-main"></div>';
  }
  if(id==='order'){
    return '<div class="row">'
      +'<div><label class="lbl">جمع فروش اقلام (تومان)</label><input id="f-os" class="inp" oninput="runToolCalc(\\'order\\')"></div>'
      +'<div><label class="lbl">جمع خرید اقلام (تومان)</label><input id="f-ob" class="inp" oninput="runToolCalc(\\'order\\')"></div>'
      +'<div><label class="lbl">ارسال و بسته‌بندی</label><input id="f-ox" class="inp" value="0" oninput="runToolCalc(\\'order\\')"></div>'
      +'<div><label class="lbl">کارمزد (٪)</label><input id="f-of" class="inp" value="0" oninput="runToolCalc(\\'order\\')"></div></div>'
      +'<div class="out" id="out-main"></div>';
  }
  if(id==='deposit'){
    return '<div class="row">'
      +'<div><label class="lbl">مبلغ کل سفارش (تومان)</label><input id="f-dt" class="inp" oninput="runToolCalc(\\'deposit\\')"></div>'
      +'<div><label class="lbl">درصد بیعانه (٪)</label><input id="f-dp" class="inp" value="30" oninput="runToolCalc(\\'deposit\\')"></div>'
      +'<div><label class="lbl">تعداد قسط</label><input id="f-dn" class="inp" value="3" oninput="runToolCalc(\\'deposit\\')"></div></div>'
      +'<div class="out" id="out-main"></div>';
  }
  if(id==='words'){
    return '<div class="row">'
      +'<div><label class="lbl">عدد</label><input id="f-wv" class="inp" oninput="runToolCalc(\\'words\\')"></div>'
      +'<div><label class="lbl">واحد</label><select id="f-wu" class="inp" onchange="runToolCalc(\\'words\\')"><option value="toman">تومان</option><option value="rial">ریال</option></select></div></div>'
      +'<div class="out" id="out-main"></div>';
  }
  if(id==='shoe'){
    return '<div class="row">'
      +'<div><label class="lbl">جهت تبدیل</label><select id="f-shdir" class="inp" onchange="runToolCalc(\\'shoe\\')"><option value="eu2cm">سایز EU ← طول پا</option><option value="cm2eu">طول پا (cm) ← سایز EU</option></select></div>'
      +'<div><label class="lbl">مقدار (EU یا سانتی‌متر)</label><input id="f-shval" class="inp" placeholder="مثلاً ۴۲ یا ۲۶٫۵" oninput="runToolCalc(\\'shoe\\')"></div></div>'
      +'<div class="out" id="out-main"></div>'
      +'<div class="warn">چرم طبیعی کش نمی‌آید؛ بین دو سایز همیشه سایز بزرگ‌تر را انتخاب کنید.</div>';
  }
  if(id==='shoe2'){
    return '<div class="row">'
      +'<div><label class="lbl">جنسیت</label><select id="f-sg" class="inp" onchange="runToolCalc(\\'shoe2\\')"><option value="men">مردانه</option><option value="women">زنانه</option><option value="kids">بچگانه</option></select></div>'
      +'<div><label class="lbl">ورودی بر اساس</label><select id="f-sby" class="inp" onchange="runToolCalc(\\'shoe2\\')"><option value="eu">EU</option><option value="uk">UK</option><option value="us">US</option><option value="cm">طول پا (cm)</option></select></div>'
      +'<div><label class="lbl">مقدار</label><input id="f-sv" class="inp" placeholder="مثلاً ۴۲" oninput="runToolCalc(\\'shoe2\\')"></div>'
      +'<div><label class="lbl">عرض پا (اختیاری cm)</label><input id="f-sw" class="inp" placeholder="مثلاً ۱۱" oninput="runToolCalc(\\'shoe2\\')"></div></div>'
      +'<div class="out" id="out-main"></div>';
  }
  if(id==='footguide'){
    return '<div class="out" id="fg-txt" style="white-space:pre-line">راهنمای دقیق اندازه‌گیری پا (امپراطور چرم):\\n۱) روی کاغذ صاف کنار دیوار بایستید و پاشنه تا نوک بلندترین انگشت را علامت بزنید.\\n۲) عصر اندازه بگیرید و پای بزرگ‌تر را ملاک قرار دهید.\\n۳) ۰٫۵ تا ۱ سانتی‌متر اضافه کنید و بین دو سایز، سایز بزرگ‌تر را انتخاب کنید.</div>'
      +'<button type="button" class="btn btn-gold btn-sm" style="margin-top:8px" onclick="copyOut(\\'fg-txt\\',this)">کپی متن راهنمای پا</button>'
      +'<div class="row" style="margin-top:10px">'
      +'<div><label class="lbl">جنسیت</label><select id="f-fgg" class="inp" onchange="runToolCalc(\\'footguide\\')"><option value="men">مردانه</option><option value="women">زنانه</option></select></div>'
      +'<div><label class="lbl">طول پا (cm)</label><input id="f-fgl" class="inp" placeholder="۲۶٫۵" oninput="runToolCalc(\\'footguide\\')"></div>'
      +'<div><label class="lbl">عرض پا (اختیاری)</label><input id="f-fgw" class="inp" placeholder="۱۰٫۸" oninput="runToolCalc(\\'footguide\\')"></div></div>'
      +'<div class="out" id="out-main"></div>';
  }
  if(id==='belt'){
    return '<div class="row">'
      +'<div><label class="lbl">ورودی</label><select id="f-bltm" class="inp" onchange="runToolCalc(\\'belt\\')"><option value="waist">دور کمر (cm)</option><option value="pant">سایز شلوار (اینچ)</option></select></div>'
      +'<div><label class="lbl">مقدار</label><input id="f-blt" class="inp" placeholder="مثلاً ۹۲" oninput="runToolCalc(\\'belt\\')"></div></div>'
      +'<div class="out" id="out-main"></div>';
  }
  if(id==='glove'){
    return '<div class="row">'
      +'<div><label class="lbl">روش اندازه</label><select id="f-glvm" class="inp" onchange="runToolCalc(\\'glove\\')"><option value="palm">دور کف دست (cm)</option><option value="finger">طول انگشت وسط (cm)</option></select></div>'
      +'<div><label class="lbl">مقدار</label><input id="f-glv" class="inp" placeholder="مثلاً ۲۱" oninput="runToolCalc(\\'glove\\')"></div></div>'
      +'<div class="out" id="out-main"></div>';
  }
  if(id==='bag'){
    return '<div class="row">'
      +'<div><label class="lbl">طول کیف (cm)</label><input id="f-bgl" class="inp" placeholder="۳۸" oninput="runToolCalc(\\'bag\\')"></div>'
      +'<div><label class="lbl">ارتفاع/عرض (cm)</label><input id="f-bgw" class="inp" placeholder="۲۷" oninput="runToolCalc(\\'bag\\')"></div>'
      +'<div><label class="lbl">ضخامت (اختیاری cm)</label><input id="f-bgt" class="inp" placeholder="۶" oninput="runToolCalc(\\'bag\\')"></div>'
      +'<div><label class="lbl">وسیله</label><select id="f-bgd" class="inp" onchange="runToolCalc(\\'bag\\')">'+(S.bagDev||[]).map(d=>'<option value="'+escHtml(d.id)+'">'+escHtml(d.name)+'</option>').join('')+'</select></div></div>'
      +'<div class="out" id="out-main"></div>';
  }
  if(id==='jacket'){
    return '<div class="row">'
      +'<div><label class="lbl">جنسیت</label><select id="f-jg" class="inp" onchange="runToolCalc(\\'jacket\\')"><option value="men">مردانه</option><option value="women">زنانه</option></select></div>'
      +'<div><label class="lbl">دور سینه (cm)</label><input id="f-jc" class="inp" placeholder="مثلاً ۱۰۲" oninput="runToolCalc(\\'jacket\\')"></div>'
      +'<div><label class="lbl">دور کمر (cm)</label><input id="f-jw" class="inp" placeholder="اختیاری" oninput="runToolCalc(\\'jacket\\')"></div>'
      +'<div><label class="lbl">زیرپوش</label><select id="f-jl" class="inp" onchange="runToolCalc(\\'jacket\\')"><option value="tshirt">تی‌شرت</option><option value="sweater">سویشرت ضخیم</option></select></div></div>'
      +'<div class="out" id="out-main"></div>'
      +'<div class="warn">چرم طبیعی کش نمی‌آید (حداکثر ۱ تا ۲ سانتی‌متر جا باز می‌کند).</div>';
  }
  if(id==='garment'){
    return '<p style="font-size:12px;color:var(--muted);margin-top:0">اندازه تخت کت مشتری را با مدل فروشگاه مقایسه کنید (cm):</p>'
      +'<div class="grid2">'
      +'<input id="f-gc1" class="inp" placeholder="سینه تخت مشتری (۵۴)" oninput="runToolCalc(\\'garment\\')">'
      +'<input id="f-gs1" class="inp" placeholder="سینه تخت فروشگاه" oninput="runToolCalc(\\'garment\\')">'
      +'<input id="f-gc2" class="inp" placeholder="طول کت مشتری (۶۸)" oninput="runToolCalc(\\'garment\\')">'
      +'<input id="f-gs2" class="inp" placeholder="طول کت فروشگاه" oninput="runToolCalc(\\'garment\\')">'
      +'<input id="f-gc3" class="inp" placeholder="آستین مشتری (۶۴)" oninput="runToolCalc(\\'garment\\')">'
      +'<input id="f-gs3" class="inp" placeholder="آستین فروشگاه" oninput="runToolCalc(\\'garment\\')">'
      +'<input id="f-gc4" class="inp" placeholder="شانه مشتری (۴۶)" oninput="runToolCalc(\\'garment\\')">'
      +'<input id="f-gs4" class="inp" placeholder="شانه فروشگاه" oninput="runToolCalc(\\'garment\\')"></div>'
      +'<div class="out" id="out-main"></div>';
  }
  if(id==='pants'){
    return '<div class="row">'
      +'<div><label class="lbl">جنسیت</label><select id="f-pg" class="inp" onchange="runToolCalc(\\'pants\\')"><option value="men">مردانه</option><option value="women">زنانه</option></select></div>'
      +'<div><label class="lbl">دور کمر (cm)</label><input id="f-pw" class="inp" placeholder="مثلاً ۸۲" oninput="runToolCalc(\\'pants\\')"></div>'
      +'<div><label class="lbl">دور باسن (cm)</label><input id="f-ph" class="inp" placeholder="مثلاً ۱۰۲" oninput="runToolCalc(\\'pants\\')"></div>'
      +'<div><label class="lbl">قد داخل پا (اختیاری)</label><input id="f-pi" class="inp" placeholder="مثلاً ۸۰" oninput="runToolCalc(\\'pants\\')"></div></div>'
      +'<div class="out" id="out-main"></div>';
  }
  if(id==='fitchat'){
    return '<div><label class="lbl">نام مشتری (اختیاری)</label><input id="f-fcn" class="inp" placeholder="مثلاً خانم محمدی" oninput="runToolCalc(\\'fitchat\\')"></div>'
      +'<div class="out" id="out-main" style="white-space:pre-line"></div>'
      +'<button type="button" class="btn btn-gold" style="width:100%;margin-top:8px" onclick="copyOut(\\'out-main\\',this)">کپی متن پیام</button>';
  }
  if(id==='ship'){
    return '<div class="row">'
      +'<div><label class="lbl">سرویس</label><select id="f-shs" class="inp" onchange="runToolCalc(\\'ship\\')"><option value="post">پست پیشتاز</option><option value="tipax">تیپاکس</option><option value="courier">پیک شهری</option></select></div>'
      +'<div><label class="lbl">وزن بسته (kg)</label><input id="f-shw" class="inp" placeholder="مثلاً ۱٫۵" oninput="runToolCalc(\\'ship\\')"></div>'
      +'<div><label class="lbl">ابعاد cm (طول/عرض/ارتفاع)</label><div class="grid3"><input id="f-shl" class="inp" placeholder="طول" oninput="runToolCalc(\\'ship\\')"><input id="f-shw2" class="inp" placeholder="عرض" oninput="runToolCalc(\\'ship\\')"><input id="f-shh" class="inp" placeholder="ارتفاع" oninput="runToolCalc(\\'ship\\')"></div></div></div>'
      +'<div class="out" id="out-main"></div>';
  }
  if(id==='weight'){
    return '<div>'+(S.weightTbl||[]).map((w,i)=>{
      const q=offlineWeightQtys[w.id]||0;
      return '<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid var(--border)">'
        +'<span>'+escHtml(w.name)+' <small style="color:var(--muted)">('+fmt(w.grams)+' گرم)</small></span>'
        +'<div style="display:flex;align-items:center;gap:6px">'
        +'<button type="button" class="btn btn-sm" onclick="chgWt('+i+',-1)">−</button>'
        +'<strong style="min-width:22px;text-align:center" id="wq-'+i+'">'+toFa(q)+'</strong>'
        +'<button type="button" class="btn btn-sm" onclick="chgWt('+i+',1)">+</button></div></div>';
    }).join('')+'</div><div class="out" id="out-main"></div>';
  }
  if(id==='leather'){
    return '<div class="row">'
      +'<div><label class="lbl">محصول</label><select id="f-lp" class="inp" onchange="runToolCalc(\\'leather\\')">'+(S.leatherCons||[]).map(c=>'<option value="'+escHtml(c.id)+'">'+escHtml(c.name)+'</option>').join('')+'</select></div>'
      +'<div><label class="lbl">واحد</label><select id="f-lu" class="inp" onchange="runToolCalc(\\'leather\\')"><option value="sqft">فوت مربع</option><option value="sqm">متر مربع</option></select></div>'
      +'<div><label class="lbl">تعداد</label><input id="f-lq" class="inp" value="1" oninput="runToolCalc(\\'leather\\')"></div>'
      +'<div><label class="lbl">پرت برش (٪)</label><input id="f-lw" class="inp" value="20" oninput="runToolCalc(\\'leather\\')"></div>'
      +'<div><label class="lbl">قیمت هر واحد (تومان)</label><input id="f-lpr" class="inp" placeholder="اختیاری" oninput="runToolCalc(\\'leather\\')"></div></div>'
      +'<div class="out" id="out-main"></div>';
  }
  if(id==='eta'){
    return '<div class="row">'
      +'<div><label class="lbl">تاریخ سفارش (شمسی)</label><input id="f-edate" class="inp" value="'+escHtml(fmtJalEn(todayJal()))+'" oninput="runToolCalc(\\'eta\\')"></div>'
      +'<div><label class="lbl">آماده‌سازی (روز کاری)</label><input id="f-ed" class="inp" value="2" oninput="runToolCalc(\\'eta\\')"></div>'
      +'<div><label class="lbl">روش ارسال</label><select id="f-esvc" class="inp" onchange="runToolCalc(\\'eta\\')"><option value="post">پست پیشتاز</option><option value="tipax">تیپاکس</option><option value="courier">پیک شهری</option></select></div>'
      +'<div><label class="lbl">مقصد</label><select id="f-ecity" class="inp" onchange="runToolCalc(\\'eta\\')"><option value="tehran">تهران</option><option value="near">شهرستان نزدیک</option><option value="far">شهرستان دور</option></select></div></div>'
      +'<div class="out" id="out-main"></div>';
  }
  if(id==='messages'){
    return renderMessagesOfflineUi();
  }
  if(id==='care'){
    return '<div class="row">'
      +'<div><label class="lbl">برچسب یا نام (اختیاری)</label><input id="f-cn" class="inp" placeholder="مثلاً کت مشکی" oninput="runToolCalc(\\'care\\')"></div>'
      +'<div><label class="lbl">تاریخ خرید (شمسی)</label><input id="f-cd" class="inp" value="'+escHtml(fmtJalEn(todayJal()))+'" oninput="runToolCalc(\\'care\\')"></div>'
      +'<div><label class="lbl">نوع محصول چرمی</label><select id="f-cp" class="inp" onchange="runToolCalc(\\'care\\')">'
      +'<option value="کفش">کفش (هر ۲ تا ۳ ماه)</option><option value="کیف">کیف (هر ۴ تا ۶ ماه)</option><option value="کت و پالتو">کت و پالتو (هر ۴ تا ۶ ماه)</option><option value="کمربند و دستکش">کمربند و دستکش (هر ۳ تا ۴ ماه)</option></select></div></div>'
      +'<div class="out" id="out-main"></div>'
      +'<button type="button" class="btn btn-gold btn-sm" style="margin-top:8px" onclick="copyOut(\\'out-main\\',this)">کپی متن مراقبت</button>';
  }
  if(id==='leathertype'){
    return '<div>'+(S.leatherInfo||[]).map(r=>'<div class="out" style="margin-top:8px"><strong>'+escHtml(r.name)+'</strong><div style="font-size:12px;margin-top:4px">نرمی: '+escHtml(r.softness)+'<br>دوام: '+escHtml(r.durability)+'<br>جا باز کردن: '+escHtml(r.stretch)+'<br>مراقبت: '+escHtml(r.care)+'</div></div>').join('')+'</div>';
  }
  if(id==='barcode'){
    return '<div class="warn">توجه مهم برای فایل آفلاین (file://): مرورگرها به دلایل امنیتی دسترسی دوربین یا BarcodeDetector را روی فایل محلی محدود می‌کنند. ورود دستی همیشه فعال است و می‌توانید کد را مستقیم به رسید پستی بفرستید.</div>'
      +'<div style="display:flex;gap:8px;margin-top:10px">'
      +'<input id="f-bc" class="inp" value="'+escHtml(sessionBarcode)+'" placeholder="بارکد یا کد رهگیری پستی">'
      +'<button type="button" class="btn btn-gold" onclick="saveBarcodeOffline()">ثبت کد</button></div>'
      +'<div class="out" id="out-main">'+(sessionBarcode?'کد ثبت‌شده: <strong dir="ltr">'+escHtml(sessionBarcode)+'</strong> <button type="button" class="btn btn-dark btn-sm" onclick="openTool(\\'pdf\\')">درج در رسید پستی</button>':'کدی ثبت نشده است.')+'</div>';
  }
  if(id==='pdf'){
    return '<div style="margin-bottom:10px">'
      +'<label class="lbl">استخراج خودکار از پیام آدرس</label>'
      +'<textarea id="f-rawaddr" class="inp" rows="3" placeholder="نام، موبایل، آدرس و کد پستی ۱۰ رقمی را اینجا بچسبانید..."></textarea>'
      +'<button type="button" class="btn btn-gold btn-sm" style="margin-top:6px" onclick="extractAddrOffline()">استخراج خودکار به فرم</button> <span id="ext-fb" style="font-size:12px"></span></div>'
      +'<div class="row">'
      +'<div><label class="lbl">نام گیرنده</label><input id="rc-n" class="inp" oninput="updateReceiptOffline()"></div>'
      +'<div><label class="lbl">موبایل گیرنده</label><input id="rc-p" class="inp" oninput="updateReceiptOffline()"></div>'
      +'<div><label class="lbl">کد پستی (۱۰ رقمی)</label><input id="rc-z" class="inp" oninput="updateReceiptOffline()"></div>'
      +'<div><label class="lbl">کد رهگیری</label><input id="rc-t" class="inp" value="'+escHtml(sessionBarcode)+'" oninput="updateReceiptOffline()"></div></div>'
      +'<div style="margin-top:8px"><label class="lbl">آدرس دقیق</label><input id="rc-a" class="inp" oninput="updateReceiptOffline()"></div>'
      +'<div id="rc-zip-err" class="err" style="margin-top:4px"></div>'
      +'<div style="display:flex;gap:8px;margin:10px 0">'
      +'<button type="button" class="btn btn-dark" onclick="window.print()">چاپ / ذخیره PDF</button>'
      +'<button type="button" class="btn btn-gold" onclick="copyReceiptOffline(this)">کپی رسید متنی</button></div>'
      +'<div id="postal-receipt-print" class="receipt"></div>';
  }
  return '<div class="out">آماده محاسبه.</div>';
}

function renderMessagesOfflineUi(){
  let h='<div id="msg-cat-bar" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">';
  MSG_CATS.forEach((c,ci)=>{
    h+='<button type="button" class="btn btn-sm '+(c===msgFilterCat?'btn-gold':'')+'" onclick="setMsgCatIdx('+ci+')">'+escHtml(c)+'</button>';
  });
  h+='<button type="button" class="btn btn-sm btn-danger" onclick="askResetMsgsOffline()">بازگردانی پیش‌فرض</button></div>';
  h+='<div id="msg-reset-confirm"></div>';
  h+='<input id="msg-q" class="inp" placeholder="جستجو در عنوان یا متن پیام (با پشتیبانی نیم‌فاصله)..." value="'+escHtml(msgSearchQ)+'" oninput="msgSearchQ=this.value;renderMsgListOffline()">';
  h+='<div class="grid2" style="margin-top:8px">'
    +'<input id="ph-prod" class="inp" placeholder="{نام_محصول}" oninput="renderMsgListOffline()">'
    +'<input id="ph-size" class="inp" placeholder="{سایز}" oninput="renderMsgListOffline()">'
    +'<input id="ph-amt" class="inp" placeholder="{مبلغ}" oninput="renderMsgListOffline()">'
    +'<input id="ph-trk" class="inp" value="'+escHtml(sessionBarcode)+'" placeholder="{کد_رهگیری}" oninput="renderMsgListOffline()"></div>';
  const editing=msgEditId?(S.quickMsgs||[]).find(x=>x.id===msgEditId):null;
  h+='<div style="margin-top:10px;padding:10px;border:1px solid var(--border);border-radius:12px">'
    +'<div style="font-size:12px;font-weight:700;margin-bottom:6px">'+(editing?'ویرایش پیام آماده':'افزودن پیام جدید')+'</div>'
    +'<div class="grid2"><input id="nm-t" class="inp" value="'+escHtml(editing?editing.title:'')+'" placeholder="عنوان پیام"><select id="nm-c" class="inp">'
    +MSG_CATS.slice(1).map(c=>'<option value="'+escHtml(c)+'"'+(editing&&editing.category===c?' selected':'')+'>'+escHtml(c)+'</option>').join('')+'</select></div>'
    +'<textarea id="nm-b" class="inp" rows="3" style="margin-top:6px" placeholder="متن پیام (با پشتیبانی {نام_محصول}، {سایز}، {مبلغ}، {کد_رهگیری})...">'+escHtml(editing?editing.body:'')+'</textarea>'
    +'<div style="display:flex;gap:6px;margin-top:6px">'
    +'<button type="button" class="btn btn-gold btn-sm" onclick="saveMsgOffline()">'+(editing?'ذخیره ویرایش':'افزودن پیام')+'</button>'
    +(editing?'<button type="button" class="btn btn-sm" onclick="cancelEditMsgOffline()">انصراف</button>':'')
    +'</div></div>';
  h+='<div id="msg-results"></div>';
  return h;
}
function renderMsgListOffline(){
  const box=document.getElementById('msg-results');if(!box)return;
  const q=normQ(msgSearchQ);
  const prod=(document.getElementById('ph-prod')?.value||'').trim()||'محصول چرمی';
  const size=(document.getElementById('ph-size')?.value||'').trim()||'انتخابی';
  const amt=(document.getElementById('ph-amt')?.value||'').trim()||'—';
  const trk=(document.getElementById('ph-trk')?.value||'').trim()||sessionBarcode||'—';
  renderedMsgsCache=(S.quickMsgs||[]).filter(m=>{
    if(msgFilterCat!=='همه' && m.category!==msgFilterCat)return false;
    if(q && !normQ(m.title+' '+m.body).includes(q))return false;
    return true;
  }).map(m=>({
    item:m,
    resolved:String(m.body||'').replace(/\\{نام_محصول\\}/g,prod).replace(/\\{سایز\\}/g,size).replace(/\\{مبلغ\\}/g,amt).replace(/\\{کد_رهگیری\\}/g,trk)
  }));
  const rc=document.getElementById('msg-reset-confirm');
  if(rc){
    rc.innerHTML=msgPendingReset?'<div class="warn" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px"><span>همه پیام‌ها به پیش‌فرض برگردد؟</span><span style="display:flex;gap:6px"><button type="button" class="btn btn-danger btn-sm" onclick="confirmResetMsgsOffline()">بله</button><button type="button" class="btn btn-sm" onclick="msgPendingReset=false;renderMsgListOffline()">خیر</button></span></div>':'';
  }
  if(!renderedMsgsCache.length){
    box.innerHTML='<div class="out">پیامی با این عبارت یافت نشد.</div>';
    return;
  }
  box.innerHTML=renderedMsgsCache.map((entry,idx)=>{
    const m=entry.item;
    const isDel=msgPendingDelId===m.id;
    return '<div class="out" style="margin-top:8px"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">'
      +'<strong>'+escHtml(m.title)+' <small style="color:var(--muted)">('+escHtml(m.category)+')</small></strong>'
      +'<div style="display:flex;gap:4px">'
      +'<button type="button" class="btn btn-gold btn-sm" onclick="copyMsgIdx('+idx+',this)">کپی</button>'
      +'<button type="button" class="btn btn-sm" onclick="startEditMsgIdx('+idx+')">ویرایش</button>'
      +(isDel?'<button type="button" class="btn btn-danger btn-sm" onclick="confirmDelMsgIdx('+idx+')">تأیید حذف</button><button type="button" class="btn btn-sm" onclick="msgPendingDelId=null;renderMsgListOffline()">لغو</button>':'<button type="button" class="btn btn-sm" onclick="askDelMsgIdx('+idx+')">حذف</button>')
      +'</div></div>'
      +'<div style="white-space:pre-line;font-size:13px;margin-top:6px">'+escHtml(entry.resolved)+'</div></div>';
  }).join('');
}
function setMsgCatIdx(ci){msgFilterCat=MSG_CATS[ci]||'همه';renderStage();}
function copyMsgIdx(idx,btn){const e=renderedMsgsCache[idx];if(e)copyStr(e.resolved,btn);}
function startEditMsgIdx(idx){const e=renderedMsgsCache[idx];if(!e)return;msgEditId=e.item.id;renderStage();}
function cancelEditMsgOffline(){msgEditId=null;renderStage();}
function askDelMsgIdx(idx){const e=renderedMsgsCache[idx];if(!e)return;msgPendingDelId=e.item.id;renderMsgListOffline();}
function confirmDelMsgIdx(idx){
  const e=renderedMsgsCache[idx];if(!e)return;
  S.quickMsgs=(S.quickMsgs||[]).filter(x=>x.id!==e.item.id);
  msgPendingDelId=null;if(msgEditId===e.item.id)msgEditId=null;saveS();renderMsgListOffline();
}
function askResetMsgsOffline(){msgPendingReset=true;renderMsgListOffline();}
function confirmResetMsgsOffline(){S.quickMsgs=cloneClean(DEFAULT_MSGS);msgPendingReset=false;msgEditId=null;saveS();renderStage();}
function saveMsgOffline(){
  const t=document.getElementById('nm-t').value.trim(), c=document.getElementById('nm-c').value, b=document.getElementById('nm-b').value.trim();
  if(!t||!b)return;
  if(msgEditId){
    S.quickMsgs=(S.quickMsgs||[]).map(x=>x.id===msgEditId?{...x,title:t,category:c,body:b}:x);
    msgEditId=null;
  }else{
    S.quickMsgs.unshift({id:'m_'+Date.now(),title:t,category:c,body:b});
  }
  saveS();renderStage();
}
function chgWt(idx,delta){
  const item=(S.weightTbl||[])[idx];if(!item)return;
  offlineWeightQtys[item.id]=Math.max(0,(offlineWeightQtys[item.id]||0)+delta);
  const el=document.getElementById('wq-'+idx);if(el)el.textContent=toFa(offlineWeightQtys[item.id]);
  runToolCalc('weight');
}

function runToolCalc(id){
  const out=document.getElementById('out-main');
  if(!out && id!=='pdf')return;
  if(id==='price'){
    const buy=pNum(document.getElementById('f-buy')?.value);
    const ex=pNum(document.getElementById('f-ex')?.value)||0;
    const mg=pNum(document.getElementById('f-mg')?.value)||0;
    const rd=Number(document.getElementById('f-rd')?.value)||0;
    S.ex=ex;S.mg=mg;S.rd=rd;saveS();
    if(mg<0||mg>=95){out.innerHTML='<span class="err">درصد سود باید بین ۰ تا ۹۴٫۹٪ باشد.</span>';return;}
    if(!Number.isFinite(buy)||buy<=0){out.textContent='مبلغ خرید معتبر وارد کنید.';return;}
    const cost=buy+ex, raw=cost/(1-mg/100), sell=rd>0?Math.ceil(raw/rd)*rd:Math.round(raw);
    out.innerHTML='<div>قیمت فروش: <strong style="font-size:20px;color:#F9D896">'+fmt(sell)+' تومان</strong></div><div>سود خالص: '+fmt(sell-cost)+' تومان ('+fmt(((sell-cost)/sell)*100,1)+'٪)</div>';
  } else if(id==='batch'){
    const lines=(document.getElementById('f-batch')?.value||'').split(/\\r?\\n/).map(x=>x.trim()).filter(Boolean);
    if(!lines.length){out.textContent='فهرست محصولات را وارد کنید.';return;}
    out.innerHTML=lines.map(l=>{
      const ps=l.split(/[-–:،\\t]+/), name=ps.length>1?ps.slice(0,-1).join(' ').trim():'محصول', b=pNum(ps[ps.length-1]);
      if(!Number.isFinite(b)||b<=0)return escHtml(name)+': <span class="err">عدد نامعتبر</span>';
      const raw=(b+S.ex)/(1-S.mg/100), sell=S.rd>0?Math.ceil(raw/S.rd)*S.rd:Math.round(raw);
      return escHtml(name)+': <strong>'+fmt(sell)+' تومان</strong>';
    }).join('<br>');
  } else if(id==='disc'){
    const p=pNum(document.getElementById('f-dp')?.value), d=pNum(document.getElementById('f-dd')?.value)||0, v=pNum(document.getElementById('f-dv')?.value)||0, c=pNum(document.getElementById('f-dc')?.value);
    if(!Number.isFinite(p)||p<=0){out.textContent='قیمت اصلی معتبر وارد کنید.';return;}
    if(d<0||d>100){out.innerHTML='<span class="err">درصد تخفیف باید بین ۰ تا ۱۰۰ باشد.</span>';return;}
    const aft=rPrec(p*(1-d/100),2), wv=rPrec(aft*(1+v/100),2);
    out.innerHTML='پس از تخفیف: <strong>'+fmt(aft)+' تومان</strong><br>با ارزش افزوده: <strong>'+fmt(wv)+' تومان</strong>'+(Number.isFinite(c)?'<br>سود: '+fmt(aft-c)+' تومان':'');
  } else if(id==='unit'){
    const u=pNum(document.getElementById('f-uv')?.value), dir=document.getElementById('f-ud')?.value;
    if(!Number.isFinite(u)||u<0){out.textContent='مبلغ معتبر وارد کنید.';return;}
    const r=dir==='t2r'?rPrec(u*10,2):rPrec(u/10,2), un=dir==='t2r'?'ریال':'تومان';
    out.innerHTML='<strong>'+fmt(r,2)+' '+un+'</strong><br><small>'+escHtml(numWords(r)+' '+un)+'</small>';
  } else if(id==='bnpl'){
    const b=pNum(document.getElementById('f-bb')?.value), ex=pNum(document.getElementById('f-be')?.value)||0, mg=pNum(document.getElementById('f-bm')?.value)||0;
    if(!Number.isFinite(b)||b<=0){out.textContent='قیمت خرید را وارد کنید.';return;}
    const cost=b+ex;
    out.innerHTML=(S.bnpl||[]).map(p=>{
      const f=pNum(p.fee);if(!Number.isFinite(f))return escHtml(p.name)+': درصد کارمزد را بنویسید';
      if(mg+f>=95)return escHtml(p.name)+': <span class="err">مجموع سود و کارمزد باید کمتر از ۹۵٪ باشد</span>';
      const raw=cost/(1-mg/100-f/100), sell=S.rd>0?Math.ceil(raw/S.rd)*S.rd:Math.round(raw);
      return escHtml(p.name)+': <strong>'+fmt(sell)+' تومان</strong>';
    }).join('<br>');
  } else if(id==='breakeven'){
    const p=pNum(document.getElementById('f-bp')?.value), c=pNum(document.getElementById('f-bc')?.value), d=pNum(document.getElementById('f-bd')?.value);
    if(!Number.isFinite(p)||p<=0||!Number.isFinite(c)||c<0||!Number.isFinite(d)){out.textContent='مقادیر معتبر وارد کنید.';return;}
    const m0=p-c, m1=p*(1-d/100)-c;
    if(m1<=0){out.innerHTML='<span class="err">با این تخفیف زیان‌ده است!</span>';return;}
    const r=m0/m1;
    out.innerHTML='فروش لازم برای حفظ سود کل: <strong>'+fmt(r,2)+' برابر ('+fmt((r-1)*100,1)+'٪ بیشتر)</strong>';
  } else if(id==='order'){
    const s=pNum(document.getElementById('f-os')?.value), b=pNum(document.getElementById('f-ob')?.value)||0, x=pNum(document.getElementById('f-ox')?.value)||0, f=pNum(document.getElementById('f-of')?.value)||0;
    if(!Number.isFinite(s)||s<=0){out.textContent='جمع فروش را وارد کنید.';return;}
    const net=s-(b+x+s*(f/100));
    out.innerHTML='سود خالص سفارش: <strong>'+fmt(net)+' تومان</strong> ('+fmt((net/s)*100,1)+'٪)';
  } else if(id==='deposit'){
    const t=pNum(document.getElementById('f-dt')?.value), p=pNum(document.getElementById('f-dp')?.value)||0, n=pNum(document.getElementById('f-dn')?.value)||1;
    if(!Number.isFinite(t)||t<=0){out.textContent='مبلغ کل را وارد کنید.';return;}
    const dep=t*(p/100), rem=Math.max(0,t-dep), inst=n>0?rem/n:0;
    out.innerHTML='بیعانه: <strong>'+fmt(dep)+' تومان</strong><br>مانده تسویه: <strong>'+fmt(rem)+' تومان</strong><br>مبلغ هر قسط ('+toFa(n)+'): '+fmt(Math.round(inst))+' تومان';
  } else if(id==='words'){
    const w=pNum(document.getElementById('f-wv')?.value), u=document.getElementById('f-wu')?.value;
    if(!Number.isFinite(w)||w<0){out.textContent='عدد معتبر وارد کنید.';return;}
    const tm=u==='toman'?Math.floor(w):Math.floor(w/10), rl=u==='rial'?Math.floor(w):Math.floor(w*10);
    out.innerHTML='به تومان: <strong>'+escHtml(numWords(tm))+' تومان</strong><br>به ریال: '+escHtml(numWords(rl))+' ریال';
  } else if(id==='shoe'){
    const dir=document.getElementById('f-shdir')?.value||'eu2cm', v=pNum(document.getElementById('f-shval')?.value);
    if(!Number.isFinite(v)||v<=0){out.textContent='عدد معتبر وارد کنید.';return;}
    const eu=dir==='eu2cm'?v:Math.round((v+1.5)*3)/2, cm=dir==='eu2cm'?rPrec((v*2)/3-1.5,1):v;
    out.innerHTML='سایز EU: <strong>'+fmt(eu,1)+'</strong> | طول پا: <strong>'+fmt(cm,1)+' cm</strong>';
  } else if(id==='shoe2'){
    const g=document.getElementById('f-sg')?.value||'men', by=document.getElementById('f-sby')?.value||'eu', v=pNum(document.getElementById('f-sv')?.value), w=pNum(document.getElementById('f-sw')?.value);
    if(!Number.isFinite(v)||v<=0){out.textContent='مقدار سایز یا طول پا را وارد کنید.';return;}
    const rows=(S.shoeTbl&&S.shoeTbl[g])||[];
    const match=rows.reduce((b,c)=>Math.abs(c[by]-v)<Math.abs(b[by]-v)?c:b, rows[0]);
    const lim=g==='women'?9.5:(g==='men'?10.5:8.5);
    out.innerHTML=(match?'EU <strong>'+fmt(match.eu,1)+'</strong> | UK '+fmt(match.uk,1)+' | US '+fmt(match.us,1)+' | طول '+fmt(match.cm,1)+' cm':'جدولی موجود نیست.')
      +(Number.isFinite(w)&&w>lim?'<div class="warn">عرض پا پهن است؛ یک سایز بزرگ‌تر پیشنهاد می‌شود.</div>':'');
  } else if(id==='footguide'){
    const g=document.getElementById('f-fgg')?.value||'men', l=pNum(document.getElementById('f-fgl')?.value), w=pNum(document.getElementById('f-fgw')?.value);
    if(!Number.isFinite(l)||l<=0){out.textContent='طول پا را وارد کنید.';return;}
    const rows=(S.shoeTbl&&S.shoeTbl[g])||[];
    const match=rows.find(r=>r.cm>=l)||rows[rows.length-1];
    out.innerHTML=(match?'سایز پیشنهادی: <strong>EU '+fmt(match.eu,1)+'</strong> (طول '+fmt(match.cm,1)+' cm)':'—')
      +(Number.isFinite(w)&&w>(g==='women'?9.5:10.5)?'<div class="warn">عرض پا پهن است؛ یک سایز بزرگ‌تر انتخاب کنید.</div>':'');
  } else if(id==='belt'){
    const m=document.getElementById('f-bltm')?.value||'waist', v=pNum(document.getElementById('f-blt')?.value);
    if(!Number.isFinite(v)||v<=0){out.textContent='عدد معتبر وارد کنید.';return;}
    const w=m==='waist'?v:rPrec(v*2.54,1);
    const row=(S.beltTbl||[]).find(r=>w>=r.waistMin&&w<=r.waistMax)||(w<70?S.beltTbl[0]:S.beltTbl[S.beltTbl.length-1]);
    out.innerHTML='سایز کمربند پیشنهادی: <strong>'+toFa(row.beltSize)+'</strong> ('+escHtml(row.pantSize)+')<br><small>فاصله سگک تا سوراخ مرکزی: '+toFa(Math.round(w+5))+' تا '+toFa(Math.round(w+8))+' cm</small>';
  } else if(id==='glove'){
    const m=document.getElementById('f-glvm')?.value||'palm', g=pNum(document.getElementById('f-glv')?.value);
    if(!Number.isFinite(g)||g<=0){out.textContent='اندازه دست را وارد کنید.';return;}
    const row=(S.gloveTbl||[]).find(r=>m==='palm'?(g>=r.palmMin&&g<=r.palmMax):(g>=r.fingerMin&&g<=r.fingerMax))||S.gloveTbl[0];
    out.innerHTML='سایز دستکش: <strong>'+escHtml(row.label)+' (عددی '+escHtml(row.numSize)+')</strong>';
  } else if(id==='bag'){
    const l=pNum(document.getElementById('f-bgl')?.value), w=pNum(document.getElementById('f-bgw')?.value), t=pNum(document.getElementById('f-bgt')?.value), did=document.getElementById('f-bgd')?.value;
    if(!Number.isFinite(l)||l<=0||!Number.isFinite(w)||w<=0){out.textContent='طول و عرض کیف را وارد کنید.';return;}
    const d=(S.bagDev||[]).find(x=>x.id===did)||S.bagDev[0];
    const dL=Math.max(Math.min(l-d.length,w-d.width),Math.min(l-d.width,w-d.length));
    const dT=Number.isFinite(t)&&t>0?t-d.thickness:2;
    const mn=Math.min(dL,dT);
    out.innerHTML=mn<0?'<span class="err">جا نمی‌شود ❌</span>':(mn<1.5?'<strong>تنگ است (حاشیه کم) ⚠️</strong>':'<strong>به‌راحتی جا می‌شود ✅</strong>');
  } else if(id==='jacket'){
    const g=document.getElementById('f-jg')?.value||'men', c=pNum(document.getElementById('f-jc')?.value), w=pNum(document.getElementById('f-jw')?.value), l=document.getElementById('f-jl')?.value;
    if(!Number.isFinite(c)||c<=0){out.textContent='دور سینه را وارد کنید.';return;}
    const rows=(S.jacketTbl&&S.jacketTbl[g])||[];
    let idx=rows.findIndex(r=>c>=r.chestMin&&c<=r.chestMax);
    if(idx===-1){const ni=rows.findIndex(r=>c<r.chestMin);idx=ni>=0?ni:rows.length-1;}
    if(g==='women'&&Number.isFinite(w)&&w>0){const wi=rows.findIndex(r=>r.waistMax&&w<=r.waistMax);const ew=wi===-1?rows.length-1:wi;if(ew>idx)idx=ew;}
    if(l==='sweater' && idx<rows.length-1) idx++;
    const r=rows[idx];
    out.innerHTML='سایز پیشنهادی: <strong>EU '+toFa(r.eu)+' ('+escHtml(r.letter)+')</strong>';
  } else if(id==='garment'){
    const pairs=[['سینه تخت','f-gc1','f-gs1',1.5],['طول کت','f-gc2','f-gs2',2],['قد آستین','f-gc3','f-gs3',1.5],['پهنای شانه','f-gc4','f-gs4',1]];
    const lines=[];
    pairs.forEach(([lbl,cid,sid,tol])=>{
      const c=pNum(document.getElementById(cid)?.value), s=pNum(document.getElementById(sid)?.value);
      if(Number.isFinite(c)&&c>0&&Number.isFinite(s)&&s>0){
        const df=rPrec(s-c,1);
        const st=Math.abs(df)<=tol?'مناسب':(df<0?'تنگ/کوتاه‌تر':'گشاد/بلندتر');
        lines.push(lbl+': <strong>'+(df>0?'+':'')+fmt(df,1)+' cm ('+st+')</strong>');
      }
    });
    out.innerHTML=lines.length?lines.join('<br>'):'حداقل یک اندازه را در هر دو ستون وارد کنید.';
  } else if(id==='pants'){
    const g=document.getElementById('f-pg')?.value||'men', w=pNum(document.getElementById('f-pw')?.value), h=pNum(document.getElementById('f-ph')?.value), ins=pNum(document.getElementById('f-pi')?.value);
    if(!Number.isFinite(w)||w<=0){out.textContent='دور کمر را وارد کنید.';return;}
    const rows=(S.pantsTbl&&S.pantsTbl[g])||[];
    let wi=rows.findIndex(r=>w<=r.waistMax);if(wi===-1)wi=rows.length-1;
    let hi=wi, byHip=false;
    if(Number.isFinite(h)&&h>0){hi=rows.findIndex(r=>h<=r.hipMax);if(hi===-1)hi=rows.length-1;if(hi>wi)byHip=true;}
    const r=rows[Math.max(wi,hi)];
    out.innerHTML='سایز پیشنهادی: <strong>EU '+toFa(r.eu)+' (اینچ '+toFa(r.inchSize)+')</strong>'
      +(byHip?'<div class="warn">به‌دلیل دور باسن بزرگ‌تر، سایز بر اساس باسن انتخاب شد.</div>':'')
      +(Number.isFinite(ins)&&ins>0?'<div style="font-size:12px;margin-top:4px">قد داخل پای استاندارد: '+toFa(r.inseam)+' cm</div>':'');
  } else if(id==='fitchat'){
    const nm=(document.getElementById('f-fcn')?.value||'').trim();
    out.textContent=(nm?'سلام '+nm+' عزیز،\\n':'سلام وقت‌بخیر،\\n')+'برای انتخاب دقیق سایز، لطفاً این ۴ اندازه را بفرستید:\\n۱) دور سینه (cm)\\n۲) دور کمر (cm)\\n۳) قد لباس (cm)\\n۴) قد آستین (cm)\\n\\nلطفاً اندازه را روی لباس نازک بگیرید.';
  } else if(id==='ship'){
    const svc=document.getElementById('f-shs')?.value||'post', w=pNum(document.getElementById('f-shw')?.value), L=pNum(document.getElementById('f-shl')?.value), W=pNum(document.getElementById('f-shw2')?.value), H=pNum(document.getElementById('f-shh')?.value);
    const vol=(Number.isFinite(L)&&Number.isFinite(W)&&Number.isFinite(H)&&L>0&&W>0&&H>0)?rPrec((L*W*H)/5000,2):0;
    const eff=Number.isFinite(w)&&w>0?Math.max(w,vol):(vol>0?vol:NaN);
    const tiers=[...((S.shipTbl&&S.shipTbl[svc])||[])].sort((a,b)=>a.maxKg-b.maxKg);
    if(!tiers.length){out.innerHTML='تعرفه‌ای برای این سرویس در تنظیمات وارد نشده است.';return;}
    if(!Number.isFinite(eff)){out.textContent='وزن یا ابعاد بسته را وارد کنید.';return;}
    const t=tiers.find(x=>eff<=x.maxKg)||tiers[tiers.length-1];
    out.innerHTML='وزن مؤثر: <strong>'+fmt(eff,2)+' kg</strong> (حجمی: '+fmt(vol,2)+' kg)<br>هزینه ارسال: <strong>'+fmt(t.price)+' تومان</strong>';
  } else if(id==='weight'){
    let tg=0, cnt=0;
    (S.weightTbl||[]).forEach(item=>{const q=offlineWeightQtys[item.id]||0;if(q>0){tg+=q*item.grams;cnt+=q;}});
    if(!cnt){out.textContent='تعداد محصولات را با + انتخاب کنید.';return;}
    const cg=tg>2000?450:250, kg=rPrec((tg+cg)/1000,2);
    const box=tg<=500?'جعبه کوچک (سایز ۲ پستی)':(tg<=1600?'جعبه متوسط (سایز ۴ پستی)':(tg<=3200?'جعبه بزرگ (سایز ۶ پستی)':'کارتن حجیم'));
    out.innerHTML='وزن محصولات ('+toFa(cnt)+' قلم): '+fmt(tg)+' گرم<br>وزن کل با کارتن (~'+fmt(cg)+' گرم): <strong>'+fmt(kg,2)+' کیلوگرم</strong><br>پیشنهاد کارتن: '+box;
  } else if(id==='leather'){
    const pid=document.getElementById('f-lp')?.value, u=document.getElementById('f-lu')?.value||'sqft', q=pNum(document.getElementById('f-lq')?.value), ws=pNum(document.getElementById('f-lw')?.value), pr=pNum(document.getElementById('f-lpr')?.value);
    const item=(S.leatherCons||[]).find(x=>x.id===pid)||S.leatherCons[0];
    if(!item||!Number.isFinite(q)||q<=0){out.textContent='تعداد معتبر وارد کنید.';return;}
    const net=rPrec(item[u]*q,2), wf=Number.isFinite(ws)?1+Math.max(0,ws)/100:1.2, gross=rPrec(net*wf,2), ul=u==='sqft'?'فوت مربع':'متر مربع';
    out.innerHTML='متراژ خالص: '+fmt(net,2)+' '+ul+'<br>متراژ با پرت برش: <strong>'+fmt(gross,2)+' '+ul+'</strong>'+(Number.isFinite(pr)&&pr>0?'<br>هزینه مواد: <strong>'+fmt(rPrec(gross*pr,0))+' تومان</strong>':'');
  } else if(id==='eta'){
    const st=parseJal(document.getElementById('f-edate')?.value||''), prep=pNum(document.getElementById('f-ed')?.value), svc=document.getElementById('f-esvc')?.value||'post', city=document.getElementById('f-ecity')?.value||'near';
    if(!st||!Number.isFinite(prep)||prep<0){out.textContent='تاریخ شمسی معتبر (مثلاً ۱۴۰۵/۰۱/۱۰) و زمان آماده‌سازی وارد کنید.';return;}
    const shipDay=addWorkDaysJal(st,prep,S.holidays);
    let mn=1,mx=2;
    if(svc==='courier'){mn=0;mx=1;}
    else if(svc==='tipax'){mn=city==='far'?2:1;mx=city==='tehran'?2:(city==='near'?3:4);}
    else{mn=city==='far'?4:2;mx=city==='tehran'?3:(city==='near'?4:6);}
    const d1=addWorkDaysJal(shipDay,mn,S.holidays), d2=addWorkDaysJal(shipDay,mx,S.holidays);
    out.innerHTML='بازه تحویل تقریبی (با حذف جمعه‌ها و تعطیلات):<br><strong>'+(fmtJalEn(d1)===fmtJalEn(d2)?fmtJalFa(d1):'از '+fmtJalFa(d1)+' تا '+fmtJalFa(d2))+'</strong>';
  } else if(id==='care'){
    const nm=(document.getElementById('f-cn')?.value||'').trim(), dt=parseJal(document.getElementById('f-cd')?.value||''), p=document.getElementById('f-cp')?.value||'کفش';
    const rng=p==='کفش'?[2,3]:(p==='کمربند و دستکش'?[3,4]:[4,6]);
    if(!dt){out.textContent='تاریخ شمسی معتبر وارد کنید.';return;}
    const d1=addMonthsJal(dt,rng[0]), d2=addMonthsJal(dt,rng[1]);
    out.textContent=(nm?'سلام '+nm+' عزیز،\\n':'سلام وقت‌بخیر،\\n')+'بازه پیشنهادی واکس و مراقبت '+p+': '+fmtJalFa(d1)+' تا '+fmtJalFa(d2)+' (هر '+toFa(rng[0])+' تا '+toFa(rng[1])+' ماه یک‌بار، دور از حرارت مستقیم).';
  } else if(id==='pdf'){
    updateReceiptOffline();
  }
}

function copyOut(id, btn){const el=document.getElementById(id);if(el)copyStr(el.innerText, btn);}
function saveBarcodeOffline(){
  const v=(document.getElementById('f-bc')?.value||'').trim();
  if(!v)return;
  sessionBarcode=v;renderStage();
}
function extractAddrOffline(){
  const raw=(document.getElementById('f-rawaddr')?.value||'').trim();
  const fb=document.getElementById('ext-fb');
  if(!raw){fb.textContent='ابتدا متن آدرس را وارد کنید.';return;}
  let txt=raw.replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  const pm=txt.match(/(?:\\+?98[\\s\\-]?|0)9\\d{2}[\\s\\-]?\\d{3}[\\s\\-]?\\d{4}/);
  if(pm){document.getElementById('rc-p').value=pm[0].replace(/\\D/g,'').replace(/^98/,'0');txt=txt.replace(pm[0],' ');}
  const zm=txt.match(/(?<!\\d)\\d{5}[\\s\\-]?\\d{5}(?!\\d)/);
  if(zm){document.getElementById('rc-z').value=zm[0].replace(/\\D/g,'');txt=txt.replace(zm[0],' ');}
  const lines=txt.split(/\\r?\\n/).map(x=>x.trim()).filter(Boolean);
  if(lines.length && lines[0].length<=36 && !/\\d/.test(lines[0])){document.getElementById('rc-n').value=lines.shift();}
  document.getElementById('rc-a').value=lines.join('، ');
  fb.textContent='مشخصات استخراج شد ✓';
  updateReceiptOffline();
}
function updateReceiptOffline(){
  const n=document.getElementById('rc-n')?.value||'', p=document.getElementById('rc-p')?.value||'', z=document.getElementById('rc-z')?.value||'', t=document.getElementById('rc-t')?.value||'', a=document.getElementById('rc-a')?.value||'';
  const ze=document.getElementById('rc-zip-err'), zClean=toEn(z).replace(/\\D/g,'');
  if(ze)ze.textContent=(z.trim() && !/^\\d{10}$/.test(zClean))?'کد پستی باید دقیقاً ۱۰ رقم باشد.':'';
  const box=document.getElementById('postal-receipt-print');
  if(!box)return;
  box.innerHTML='<strong style="font-size:15px">فرستنده: فروشگاه امپراطور چرم</strong><hr>'
    +'<div>گیرنده: <strong>'+escHtml(n||'—')+'</strong></div>'
    +'<div>موبایل: '+escHtml(p||'—')+'</div>'
    +'<div>آدرس: '+escHtml(a||'—')+'</div>'
    +'<div>کد پستی: <strong>'+escHtml(z||'—')+'</strong> | رهگیری: '+escHtml(t||'—')+'</div>';
}
function copyReceiptOffline(btn){
  const n=document.getElementById('rc-n')?.value||'—', p=document.getElementById('rc-p')?.value||'—', z=document.getElementById('rc-z')?.value||'—', t=document.getElementById('rc-t')?.value||'—', a=document.getElementById('rc-a')?.value||'—';
  copyStr('گیرنده: '+n+'\\nموبایل: '+p+'\\nآدرس: '+a+'\\nکد پستی: '+z+'\\nکد رهگیری: '+t, btn);
}
function dlBackup(){
  const blob=new Blob([JSON.stringify(S,null,2)],{type:'application/json'});
  const u=URL.createObjectURL(blob), a=document.createElement('a');a.href=u;a.download='emperor-leather-backup.json';a.click();URL.revokeObjectURL(u);
}
function impBackup(inp){
  const f=inp.files&&inp.files[0];if(!f)return;
  f.text().then(tx=>{
    const p=JSON.parse(tx);if(!isObj(p)||!('mg' in p))throw new Error('bad');
    S=sanitizeS(p);saveS();renderHub();renderStage();
    const bm=document.getElementById('bk-msg');if(bm)bm.textContent='پشتیبان با اعتبارسنجی کامل بازیابی شد ✓';
  }).catch(()=>{const bm=document.getElementById('bk-msg');if(bm)bm.textContent='فایل پشتیبان نامعتبر است.';});
}
function confirmResetOffline(btn){
  if(btn.dataset.step!=='2'){btn.dataset.step='2';btn.textContent='مطمئن هستید؟ کلیک برای بازگردانی کامل';return;}
  S=cloneClean(DEFAULT_S_CLEAN);saveS();renderHub();renderStage();
}

renderHub();
renderStage();
</script>
</body>
</html>`;
}
