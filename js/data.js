// ===== DATA =====
// Bump this when the default installedApps layout changes so
// returning visitors on an older cached layout pick up the update
// instead of being stuck with stale badges/entries.
const KAYPHONE_DATA_VERSION = '2';
let installedApps;
try {
  if (localStorage.getItem('kayv3_data_version') !== KAYPHONE_DATA_VERSION) {
    installedApps = null;
  } else {
    installedApps = JSON.parse(localStorage.getItem('kayv3_installed')||'null');
  }
} catch(e) { installedApps = null; }
if (!installedApps || !Array.isArray(installedApps) || !installedApps.length || !installedApps[0].id) { installedApps = null; }
if (!installedApps) {
  try { localStorage.setItem('kayv3_data_version', KAYPHONE_DATA_VERSION); } catch(e) {}
  installedApps = [
    {id:'phone',name:'Phone',icon:'📞',bg:'linear-gradient(135deg,#34C759,#30D158)',badge:0,dock:true,page:0},
    {id:'messages',name:'Messages',icon:'💬',bg:'linear-gradient(135deg,#34C759,#30D158)',badge:0,dock:true,page:0},
    {id:'safari',name:'Kay Browser',icon:'🧭',bg:'linear-gradient(135deg,#0A84FF,#5E5CE6)',badge:0,dock:true,page:0},
    {id:'music',name:'Music',icon:'🎵',bg:'linear-gradient(135deg,#FF375F,#FF9F0A)',badge:0,dock:true,page:0},
    {id:'kaybook',name:'KayBook',icon:'📘',bg:'linear-gradient(135deg,#1877F2,#0A84FF)',badge:0,page:0},
    {id:'kaychat',name:'KayChat',icon:'💚',bg:'linear-gradient(135deg,#25D366,#128C7E)',badge:0,page:0},
    {id:'kaytok',name:'KayTok',icon:'🎵',bg:'linear-gradient(135deg,#ff0050,#00f2ea)',badge:0,page:0},
    {id:'kaytube',name:'KayTube',icon:'▶️',bg:'linear-gradient(135deg,#FF0000,#CC0000)',badge:0,page:0},
    {id:'kaygram',name:'KayGram',icon:'📷',bg:'linear-gradient(135deg,#E1306C,#F77737)',badge:0,page:0},
    {id:'kaypay',name:'KayPay',icon:'💳',bg:'linear-gradient(135deg,#0A84FF,#5E5CE6)',badge:0,page:0},
    {id:'photos',name:'Photos',icon:'🖼️',bg:'linear-gradient(135deg,#fff,#ddd)',badge:0,page:1},
    {id:'camera',name:'Camera',icon:'📷',bg:'linear-gradient(135deg,#8E8E93,#636366)',badge:0,page:1},
    {id:'maps',name:'Maps',icon:'🗺️',bg:'linear-gradient(135deg,#30D158,#64D2FF)',badge:0,page:1},
    {id:'weather',name:'Weather',icon:'☀️',bg:'linear-gradient(135deg,#64D2FF,#0A84FF)',badge:0,page:1},
    {id:'calendar',name:'Calendar',icon:'📅',bg:'linear-gradient(135deg,#FF453A,#FF9F0A)',badge:0,page:1},
    {id:'clock',name:'Clock',icon:'🕐',bg:'linear-gradient(135deg,#000,#333)',badge:0,page:1},
    {id:'notes',name:'Notes',icon:'📝',bg:'linear-gradient(135deg,#FFD60A,#FF9F0A)',badge:0,page:1},
    {id:'reminders',name:'Reminders',icon:'✅',bg:'linear-gradient(135deg,#0A84FF,#64D2FF)',badge:0,page:1},
    {id:'calculator',name:'Calculator',icon:'🔢',bg:'linear-gradient(135deg,#000,#333)',badge:0,page:2},
    {id:'voicememos',name:'Voice Memos',icon:'🎙️',bg:'linear-gradient(135deg,#BF5AF2,#FF375F)',badge:0,page:2},
    {id:'files',name:'Files',icon:'📁',bg:'linear-gradient(135deg,#5E5CE6,#0A84FF)',badge:0,page:2},
    {id:'settings',name:'Settings',icon:'⚙️',bg:'linear-gradient(135deg,#8E8E93,#AEAEB2)',badge:0,page:2},
    {id:'store',name:'Kay Store',icon:'🛒',bg:'linear-gradient(135deg,#BF5AF2,#FF375F)',badge:0,page:2},
    {id:'health',name:'Health',icon:'❤️',bg:'linear-gradient(135deg,#FF453A,#FF375F)',badge:0,page:2},
    {id:'stocks',name:'Stocks',icon:'📈',bg:'linear-gradient(135deg,#30D158,#000)',badge:0,page:2},
    {id:'games',name:'Kay Arcade',icon:'🎮',bg:'linear-gradient(135deg,#0A84FF,#30D158)',badge:0,page:2},
    {id:'assistant',name:'Kay AI',icon:'🤖',bg:'linear-gradient(135deg,#5E5CE6,#BF5AF2)',badge:0,page:2}
  ];
}
if (!installedApps.some(function (app) { return app.id === 'widgetflow'; })) {
  installedApps.push({id:'widgetflow',name:'Widgetflow',icon:'✦',bg:'#23483b',badge:0,page:0});
}

for(const app of installedApps)if(app.id==='widgetflow'){app.name='Widgetflow';app.bg='#23483b';app.page=0;}
if(!installedApps.some(a=>a.id==='safari'))installedApps.push({id:'safari',name:'Kay Browser',icon:'◈',bg:'#315a50',badge:0,page:0});
for(const app of installedApps)if(app.id==='safari'){app.name='Kay Browser';app.bg='#315a50';}
let dockApps = installedApps.filter(a => a.dock);
let wallpapers; try { wallpapers = JSON.parse(localStorage.getItem('kayv3_wallpapers')||'[]'); } catch(e) { wallpapers = []; }
let currentWallpaper; try { currentWallpaper = localStorage.getItem('kayv3_wallpaper'); } catch(e) {}
if (!currentWallpaper) currentWallpaper = 'linear-gradient(145deg,#203b32,#0a2019 52%,#06120e)';
let storeApps; try { storeApps = JSON.parse(localStorage.getItem('kayv3_store')||'[]'); } catch(e) { storeApps = []; }
let notifications=[];for(const app of installedApps)app.badge=0;

function kayStill() {
  return document.body.dataset.kayMotion === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function haptic(type='light') {
  if (localStorage.getItem('kayv3_haptics') === 'false' || kayStill()) return;
  if ('vibrate' in navigator) {
    if (type==='light') navigator.vibrate(5);
    else if (type==='medium') navigator.vibrate(10);
    else if (type==='heavy') navigator.vibrate([10,30,10]);
    else if (type==='success') navigator.vibrate([10,50,10]);
  }
}
function showToast(icon, msg, duration=2500) {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = 'toast';
  if (document.body.dataset.focus === 'work') return;
  const symbol = document.createElement('span'); symbol.style.fontSize = '18px'; symbol.textContent = String(icon || '');
  const message = document.createElement('span'); message.textContent = String(msg || '');
  toast.append(symbol, message);
  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('show'));
  setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 300); }, duration);
}
function saveData() {
  try {
    const stripHtml = arr => arr.map(a => { const c = Object.assign({}, a); delete c.html; return c; });
    localStorage.setItem('kayv3_installed', JSON.stringify(stripHtml(installedApps)));
    localStorage.setItem('kayv3_wallpaper', currentWallpaper);
    localStorage.setItem('kayv3_store', JSON.stringify(stripHtml(storeApps)));
  } catch(e) {}
}
function safeCloseView(id) {
  const view = document.getElementById('view-' + id);
  if(view){
    view.classList.remove('open');view.style.transform='';view.style.opacity='';view.style.transition='';
    if(typeof view.kayCleanup==='function'){const fn=view.kayCleanup;view.kayCleanup=null;try{fn();}catch(e){console.warn('App cleanup failed');}}
    setTimeout(() => view.remove(), kayStill() ? 0 : 440);
  }
  if(State.currentApp===id)State.currentApp=null;
}
async function kayShrinkImage(file,maxSide=1600,quality=.85){
 if(!file||!/^image\//.test(file.type))throw Error('Choose an image file.');
 if(file.type==='image/gif'&&file.size<=4*1024*1024)return file;
 let bitmap;
 try{bitmap=await createImageBitmap(file);}catch{throw Error('This image format cannot be opened here. Use JPG, PNG or WebP.');}
 const scale=Math.min(1,maxSide/Math.max(bitmap.width,bitmap.height));
 const canvas=document.createElement('canvas');
 canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
 canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
 if(bitmap.close)bitmap.close();
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
 if(!blob)throw Error('Image could not be prepared. Try another photo.');
 return new File([blob],String(file.name||'photo').replace(/\.[^.]+$/,'')+'.jpg',{type:'image/jpeg'});
}
function kayWidgetDoc(inner){
 const shim='<script>try{void localStorage.length}catch(e){var kayMem={};Object.defineProperty(window,"localStorage",{value:{getItem:function(k){return k in kayMem?kayMem[k]:null},setItem:function(k,v){kayMem[k]=String(v)},removeItem:function(k){delete kayMem[k]},clear:function(){kayMem={}}}});Object.defineProperty(window,"sessionStorage",{value:window.localStorage});}<\/script>';
 const csp="default-src 'none'; script-src 'unsafe-inline' https://widgetflow.co; style-src 'unsafe-inline' https://widgetflow.co; img-src data: blob: https:; media-src data: blob: https:; font-src data: https://widgetflow.co https://fonts.gstatic.com; connect-src https://widgetflow.co; frame-src https://widgetflow.co; form-action https://widgetflow.co; base-uri 'none'; object-src 'none'";
 return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="'+csp+'"><style>body{margin:0;font-family:system-ui,sans-serif;background:#f4f7f2;color:#142018;padding:18px;min-height:100vh;box-sizing:border-box}</style>'+shim+'</head><body>'+inner+'</body></html>';
}
function kayWidgetFrame(inner,title){
 const frame=document.createElement('iframe');
 frame.title=title||'Widgetflow, lead capture widgets for websites';
 frame.setAttribute('sandbox','allow-scripts allow-popups allow-forms');
 frame.setAttribute('referrerpolicy','no-referrer');
 frame.className='kay-widget-frame';
 frame.srcdoc=kayWidgetDoc(inner);
 return frame;
}
function kayWidgetEmbed(id){
 const clean=String(id||'').trim().replace(/[^a-zA-Z0-9_-]/g,'');
 return '<script src="https://widgetflow.co/widget.min.js" data-widget-id="'+clean+'" async><\/script>';
}
