function buildAppHTML(app) {
  var badge = app.badge ? '<div class="app-badge">' + app.badge + '</div>' : '';
  var editing = State.editingMode ? 'editing jiggle' : '';
  var photoStyle = app.id === 'photos' ? 'color:#333;' : '';
  var visual = window.KayExperience ? KayExperience.glyph(app) : escapeHtml(app.icon || '');
  return '<div class="app-item ' + editing + '" data-appid="' + app.id + '">' +
    (State.editingMode ? '<div class="app-delete" data-delid="' + app.id + '">×</div>' : '') +
    '<div class="app-icon" style="background:' + app.bg + ';' + photoStyle + '">' + visual + badge + '</div>' +
    '<span class="app-name">' + escapeHtml(app.name || '') + '</span>' +
    '</div>';
}

function renderHome() {
  for (let p = 0; p < State.totalPages; p++) {
    const grid = document.getElementById('homeGrid' + (p + 1));
    if (!grid) continue;
    const pageApps = installedApps.filter(a => a.page === p && !a.dock);
    grid.innerHTML = pageApps.map(app => buildAppHTML(app)).join('');
  }
  syncHomePages();
}

function renderDock() {
  const dock = document.getElementById('dock');
  if (!dock) return;
  dock.innerHTML = dockApps.map(app =>
    '<div class="app-item" data-appid="' + app.id + '" data-dock="1">' +
      '<div class="app-icon" style="background:' + app.bg + ';">' + (window.KayExperience ? KayExperience.glyph(app) : escapeHtml(app.icon || '')) +
        (app.badge ? '<div class="app-badge">' + app.badge + '</div>' : '') +
      '</div>' +
    '</div>'
  ).join('');
}

document.addEventListener('click', function(e) {
  if (State.locked) return;
  var delBtn = e.target.closest('[data-delid]');
  if (delBtn) { e.stopPropagation(); deleteApp(e, delBtn.dataset.delid); return; }

  var item = e.target.closest('[data-appid]');
  if (!item) return;
  var id = item.dataset.appid;
  if (!id) return;

  haptic('light');

  if (State.editingMode) { State.editingMode = false; renderHome(); return; }

  openApp(id);
});

function syncHomePages(){
  State.homePage=Math.max(0,Math.min(State.totalPages-1,State.homePage||0));
  document.querySelectorAll('.home-page').forEach((el,i)=>{el.inert=i!==State.homePage;el.setAttribute('aria-hidden',String(i!==State.homePage));});
  const pages=document.getElementById('homePages');
  if(pages)pages.style.transform='translateX(-'+State.homePage*100+'%)';
  document.querySelectorAll('.page-dot').forEach(function(d,i){d.classList.toggle('active',i===State.homePage);});
}
function goToPage(page) {
  page = Math.max(0, Math.min(State.totalPages - 1, page));
  State.homePage = page;
  syncHomePages();
  var c = document.getElementById('homePages');
  if (c) c.style.transform = 'translateX(-' + page * 100 + '%)';
  const active=document.querySelectorAll('.home-page')[page];if(active)active.scrollLeft=0;
  document.querySelectorAll('.page-dot').forEach(function(d, i) {
    d.classList.toggle('active', i === page);
  });
}

function launchApp(e, id) { openApp(id); }
function openApp(id) {
  if (State.locked || !window.requireKayAccount?.()) return;
  const phone=document.getElementById('phone');phone.scrollLeft=0;phone.scrollTop=0;
  var app = [...installedApps, ...storeApps].find(function(a) { return a.id === id; });
  if (!app) return;
  State.openApps = State.openApps.filter(a => a.id !== id);
  State.openApps.push(app);
  if (State.openApps.length > 8) State.openApps.shift();
  if (State.currentApp !== id) {
    document.querySelectorAll('#appViews > .app-view').forEach(v=>{v.classList.remove('open');v.remove();});
    if (typeof closeAssistant === 'function') closeAssistant();
    if (State.cameraStream) { State.cameraStream.getTracks().forEach(t => t.stop()); State.cameraStream = null; }
    document.getElementById('cameraView').classList.remove('open');
  }
  State.currentApp = id;
  if (app.isCustom || (app.html && !Apps[id])) {
    openCustomApp(app);
  } else if (Apps[id]) {
    Apps[id].open();
  } else {
    showToast('📱', 'Opening ' + app.name);
  }
  window.KaySession?.read(id);
  app.badge = 0;
  renderHome();
  renderDock();
  saveData();
}
function goHome() {
  if (State.locked || !window.requireKayAccount?.()) return;
  const phone=document.getElementById('phone');phone.scrollLeft=0;phone.scrollTop=0;
  if (typeof closeAssistant === 'function') closeAssistant();
  haptic('light');
  document.querySelectorAll('.app-view.open').forEach(v=>{
    v.classList.remove('open');v.style.transform='';v.style.opacity='';v.style.transition='';
    setTimeout(() => v.remove(), kayStill() ? 0 : 440);
  });
  document.getElementById('cameraView').classList.remove('open');
  closeCC(); closeNotif(); closeSwitcher(); closeSpotlight(); closeAppLibrary();
  if (State.cameraStream) { State.cameraStream.getTracks().forEach(t => t.stop()); State.cameraStream = null; }
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('screen-home').classList.add('active');
  State.currentApp = null;
  State.islandExpanded = false;
  document.getElementById('dynamicIsland').classList.remove('expanded','compact');
}
function closeAllApps() {
  closeAppLibrary();
  document.querySelectorAll('#appViews > .app-view').forEach(v=>{v.classList.remove('open');v.remove();});
  document.getElementById('cameraView').classList.remove('open');
  closeCC();
  closeNotif();
  if (State.cameraStream) { State.cameraStream.getTracks().forEach(t => t.stop()); State.cameraStream = null; }
  State.islandExpanded = false;
  document.getElementById('dynamicIsland').classList.remove('expanded', 'compact');
}
function closeApp() {
  document.querySelectorAll('#appViews > .app-view').forEach(v=>{v.classList.remove('open');v.remove();});
  document.getElementById('cameraView').classList.remove('open');
  if (State.cameraStream) { State.cameraStream.getTracks().forEach(t => t.stop()); State.cameraStream = null; }
}

function openSwitcher() {
  if (State.locked || !window.requireKayAccount?.()) return;
  haptic('medium');
  renderSwitcher();
  document.getElementById('appSwitcher').classList.add('open');
}
function closeSwitcher() { document.getElementById('appSwitcher').classList.remove('open'); }
function renderSwitcher() {
  const cards = document.getElementById('switcherCards');
  const recent = State.openApps.filter(a => installedApps.some(x=>x.id===a.id)||storeApps.some(x=>x.id===a.id)).slice().reverse();
  if (!recent.length) {
    cards.innerHTML = '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;color:var(--ios-text-secondary);gap:12px;"><div style="font-size:48px;">📱</div><div style="font-size:15px;">No Recent Apps</div></div>';
    return;
  }
  cards.innerHTML = recent.map(function(app, i) {
    const realIdx = State.openApps.findIndex(a=>a.id===app.id);
    return '<div class="switcher-card" data-switchid="' + app.id + '">' +
      '<div class="switcher-close" data-switchclose="' + realIdx + '">×</div>' +
      '<div class="switcher-card-preview" style="background:' + app.bg + ';flex-direction:column;gap:8px;">' +
        '<span style="font-size:60px;filter:drop-shadow(0 4px 12px rgba(0,0,0,0.3));">' + app.icon + '</span>' +
        '<span style="font-size:13px;color:rgba(255,255,255,0.7);">' + escapeHtml(app.name) + '</span>' +
      '</div>' +
      '<div class="switcher-card-info">' +
        '<div class="switcher-card-icon" style="background:' + app.bg + ';">' + app.icon + '</div>' +
        '<div style="flex:1;"><div class="switcher-card-name">' + escapeHtml(app.name) + '</div>' +
        '<div style="font-size:11px;color:var(--ios-text-secondary);">' + 'Open again' + '</div></div>' +
      '</div>' +
    '</div>';
  }).join('');
}

function switchToApp(id) { closeSwitcher(); openApp(id); }
function closeAppFromSwitcher(e, index) { if(e) e.stopPropagation(); if(index<0||index>=State.openApps.length)return; const [app]=State.openApps.splice(index,1); if(State.currentApp===app.id){goHome();openSwitcher();}else renderSwitcher(); }


const kayShelves = [
  ['Connect', ['phone', 'messages', 'kaychat']],
  ['Social', ['kaybook', 'kaytok', 'kaytube', 'kaygram']],
  ['Create', ['space', 'studio', 'photos', 'camera', 'voicememos', 'music']],
  ['Everyday', ['safari', 'maps', 'weather', 'calendar', 'clock', 'notes', 'reminders', 'calculator', 'files', 'health']],
  ['Money', ['kaypay', 'stocks']],
  ['Play', ['games']],
  ['Kay', ['assistant', 'store', 'widgetflow', 'settings']]
];
const kayShelfWords = {
  phone: 'call dial', messages: 'chat text sms', safari: 'browser web internet',
  music: 'song audio play', photos: 'gallery pictures images', camera: 'photo video',
  maps: 'directions places navigation', weather: 'forecast rain temperature',
  calendar: 'events schedule dates', clock: 'alarm timer stopwatch',
  notes: 'write ideas lists', reminders: 'tasks todo', calculator: 'maths numbers',
  voicememos: 'record voice audio', files: 'documents downloads storage',
  settings: 'preferences options system', store: 'apps install download',
  health: 'fitness steps heart', stocks: 'shares market money',
  games: 'arcade play', assistant: 'ai help ask', kaypay: 'pay money wallet transfer',
  space: 'ideas board tasks', studio: 'create build code'
};
let kayShelfFocus = null;

function kayShelfApps() {
  const seen = new Set();
  return installedApps.filter(app => app && app.id && !seen.has(app.id) && seen.add(app.id));
}
function kayShelfGroup(app) {
  const shelf = kayShelves.find(([, ids]) => ids.includes(app.id));
  if (shelf) return shelf[0];
  const named = { Productivity: 'Everyday', Utilities: 'Everyday', Creative: 'Create' };
  return named[app.category] || app.category || 'More';
}
function kayShelfTile(app) {
  const visual = window.KayExperience ? KayExperience.glyph(app) : escapeHtml(app.icon || '');
  return '<button type="button" class="app-item kay-shelf-app" data-appid="' + escapeHtml(app.id) + '" aria-label="Open ' + escapeHtml(app.name || app.id) + '">' +
    '<span class="app-icon" style="background:' + app.bg + ';">' + visual +
    (app.badge ? '<span class="app-badge">' + app.badge + '</span>' : '') + '</span>' +
    '<span class="app-name">' + escapeHtml(app.name || '') + '</span></button>';
}
function kayShelfSection(title, apps) {
  return '<section class="kay-shelf"><div class="kay-shelf-name"><span>' + escapeHtml(title) + '</span><small>' + apps.length + '</small></div>' +
    '<div class="kay-shelf-row">' + apps.map(kayShelfTile).join('') + '</div></section>';
}
function kayShelfRecent(apps) {
  let ids = [];
  try { ids = JSON.parse(localStorage.getItem('kayv3_recent_apps') || '[]'); } catch (e) { ids = []; }
  if (!Array.isArray(ids)) ids = [];
  State.openApps.slice().reverse().forEach(app => { if (!ids.includes(app.id)) ids.push(app.id); });
  return ids.map(id => apps.find(app => app.id === id)).filter(Boolean).slice(0, 8);
}
function filterLibrary() {
  const field = document.getElementById('librarySearch');
  const grid = document.getElementById('libraryGrid');
  const clear = document.getElementById('libraryClear');
  if (!field || !grid) return;
  const q = field.value.trim().toLowerCase();
  if (clear) clear.hidden = !q;
  const apps = kayShelfApps();
  const count = document.getElementById('libraryCount');
  if (q) {
    const hits = apps.filter(app => (app.name + ' ' + app.id + ' ' + kayShelfGroup(app) + ' ' + (app.desc || '') + ' ' + (kayShelfWords[app.id] || '')).toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
    if (count) count.textContent = hits.length + (hits.length === 1 ? ' match' : ' matches');
    grid.innerHTML = hits.length ? kayShelfSection('Results', hits)
      : '<div class="kay-shelf-empty"><strong>Nothing called “' + escapeHtml(field.value.trim()) + '”.</strong><span>Try a name, or what the app does.</span>' +
        '<button type="button" data-kay-shelf-clear>Clear search</button></div>';
    return;
  }
  if (count) count.textContent = apps.length + ' apps';
  const order = kayShelves.map(([title]) => title).concat('More');
  const groups = new Map();
  apps.forEach(app => {
    const title = kayShelfGroup(app);
    if (!groups.has(title)) groups.set(title, []);
    groups.get(title).push(app);
  });
  const titles = [...groups.keys()].sort((a, b) => {
    const ai = order.indexOf(a), bi = order.indexOf(b);
    return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi) || a.localeCompare(b);
  });
  const recent = kayShelfRecent(apps);
  grid.innerHTML = (recent.length ? kayShelfSection('Recently used', recent) : '') +
    titles.map(title => kayShelfSection(title, groups.get(title).sort((a, b) => a.name.localeCompare(b.name)))).join('');
}
function openAppLibrary() {
  if (State.locked || State.currentApp || localStorage.getItem('kayv3_applibrary') === 'false') return;
  const shelf = document.getElementById('appLibrary');
  if (!shelf || shelf.classList.contains('open')) return;
  kayShelfFocus = document.activeElement;
  document.getElementById('librarySearch').value = '';
  filterLibrary();
  shelf.removeAttribute('inert');
  shelf.setAttribute('aria-hidden', 'false');
  shelf.classList.add('open');
  document.getElementById('screen-home').inert = true;
  haptic('light');
  if (matchMedia('(pointer:fine)').matches) document.getElementById('librarySearch').focus();
}
function closeAppLibrary() {
  const shelf = document.getElementById('appLibrary');
  if (!shelf || !shelf.classList.contains('open')) return;
  shelf.classList.remove('open');
  shelf.setAttribute('inert', '');
  shelf.setAttribute('aria-hidden', 'true');
  const home = document.getElementById('screen-home');
  home.inert = false;
  syncHomePages();
  document.getElementById('librarySearch').value = '';
  if (kayShelfFocus && kayShelfFocus.isConnected && kayShelfFocus !== document.body) kayShelfFocus.focus();
  kayShelfFocus = null;
}
(function kayShelfBind() {
  const shelf = document.getElementById('appLibrary');
  const field = document.getElementById('librarySearch');
  const grid = document.getElementById('libraryGrid');
  if (!shelf || !field || !grid) return;
  field.addEventListener('input', filterLibrary);
  document.getElementById('libraryClear').addEventListener('click', () => { field.value = ''; filterLibrary(); field.focus(); });
  grid.addEventListener('click', e => {
    if (e.target.closest('[data-kay-shelf-clear]')) { field.value = ''; filterLibrary(); field.focus(); return; }
    if (e.target.closest('[data-appid]')) closeAppLibrary();
  }, true);
  shelf.addEventListener('click', e => { if (e.target === shelf || e.target === grid) closeAppLibrary(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && shelf.classList.contains('open')) { e.preventDefault(); closeAppLibrary(); }
  });
  let kayShelfSwipe = null;
  shelf.addEventListener('pointerdown', e => {
    if (e.isPrimary && e.button === 0 && !e.target.closest('input,button')) kayShelfSwipe = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  shelf.addEventListener('pointerup', e => {
    if (!kayShelfSwipe || kayShelfSwipe.id !== e.pointerId) return;
    const dx = e.clientX - kayShelfSwipe.x, dy = e.clientY - kayShelfSwipe.y;
    kayShelfSwipe = null;
    if (dx > 70 && dx > Math.abs(dy) * 1.6) closeAppLibrary();
  });
  shelf.addEventListener('pointercancel', () => { kayShelfSwipe = null; });
})();
