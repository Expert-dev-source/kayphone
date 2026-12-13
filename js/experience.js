(function () {
  'use strict';

  var glyphs = {
    space:'✳',phone:'↗',messages:'••',safari:'◈',music:'♫',kaybook:'K',kaychat:'↔',
    kaytok:'◁',kaytube:'▶',kaygram:'◎',kaypay:'₭',photos:'▦',camera:'◉',
    maps:'⌁',weather:'☼',calendar:'31',clock:'◷',notes:'≡',reminders:'✓',
    calculator:'+',voicememos:'〰',files:'▤',settings:'⚙',store:'⊞',
    health:'♥',stocks:'↗',games:'◇',assistant:'✳',widgetflow:'✦'
  };
  var recentKey = 'kayv3_recent_apps';
  var recent = [];
  var activeResult = 0;
  var initialized = false;
  try { recent = JSON.parse(localStorage.getItem(recentKey) || '[]'); if (!Array.isArray(recent)) recent=[]; } catch (_) { recent=[]; }

  function glyph(app) {
    var label = glyphs[app.id] || String(app.name || '?').trim().charAt(0).toUpperCase() || '?';
    return '<span class="kay-app-glyph" aria-hidden="true">' + escapeHtml(label) + '</span>';
  }
  function rememberApp(id) {
    if (!id) return;
    recent = [id].concat(recent.filter(function (item) { return item !== id; })).slice(0,5);
    try { localStorage.setItem(recentKey, JSON.stringify(recent)); } catch (_) {}
  }
  function formattedDate() {
    return new Intl.DateTimeFormat(undefined,{weekday:'long',month:'long',day:'numeric'}).format(new Date());
  }
  function clockTick() {
    var now = new Date();
    var hours = new Intl.DateTimeFormat(undefined,{hour:'2-digit',minute:'2-digit',hour12:false}).format(now);
    var greeting = now.getHours() < 12 ? 'Good morning.' : now.getHours() < 17 ? 'Good afternoon.' : 'Good evening.';
    var time = document.getElementById('kayHomeTime');
    var date = document.getElementById('kayHomeDate');
    var greet = document.getElementById('kayHomeGreeting');
    var stage = document.getElementById('kayStageDate');
    if (time) time.textContent = hours;
    if (date) date.textContent = formattedDate();
    if (greet) greet.textContent = greeting;
    if (stage) stage.textContent = formattedDate();
    refreshStatus();
  }
  function refreshStatus() {
    var status = document.getElementById('kayCloudStatus');
    var focus = document.getElementById('kayFocusButton');
    var cloud = typeof Supa !== 'undefined' && Supa.isConfigured;
    var account = cloud && !!Supa.getUser();
    if (status) status.textContent = account ? 'Cloud connected' : cloud ? 'Sign in to sync' : 'Local mode';
    if (focus) {
      var enabled = document.body.dataset.focus === 'work';
      focus.setAttribute('aria-pressed', enabled ? 'true' : 'false');
      var caption = focus.querySelector('.kay-quick-caption');
      if (caption) caption.textContent = enabled ? 'Focus on' : 'Focus';
    }
  }
  function mountHome() {
    var firstPage = document.getElementById('homePage1');
    if (!firstPage || document.getElementById('kayHomeIntro')) return;
    var header = document.createElement('div');
    header.id = 'kayHomeIntro';
    header.className = 'kay-home-intro';
    header.innerHTML =
      '<div class="kay-home-top"><div class="kay-home-brand">KAY<em>/</em>OS</div>' +
      '<button type="button" class="kay-search-button" data-kay-action="search" aria-label="Search apps and notes">⌕ Search <kbd>⌘K</kbd></button></div>' +
      '<div class="kay-home-hero"><div class="kay-home-eyebrow" id="kayHomeDate"></div>' +
      '<time class="kay-home-time" id="kayHomeTime"></time>' +
      '<div class="kay-home-greeting" id="kayHomeGreeting"></div>' +
      '<div class="kay-home-description">Everything you need, without the noise.</div></div>' +
      '<div class="kay-home-rule"></div><div class="kay-home-status"><span>01 / Your space</span>' +
      '<strong id="kayCloudStatus">Local mode</strong></div>';
    firstPage.insertBefore(header, firstPage.firstChild);
    var widgets = firstPage.querySelector('.home-widgets');
    if (!widgets) return;
    var label = document.createElement('div');
    label.className = 'kay-quick-label';
    label.innerHTML = '<span>Made for today</span><span>↘</span>';
    var row = document.createElement('div');
    row.className = 'kay-quick-row';
    row.innerHTML =
      '<button class="kay-quick-action" data-kay-action="notes" type="button"><span class="kay-quick-symbol">≡</span><span>Notes</span></button>' +
      '<button class="kay-quick-action" data-kay-action="music" type="button"><span class="kay-quick-symbol">♫</span><span>Music</span></button>' +
      '<button class="kay-quick-action" id="kayFocusButton" data-kay-action="focus" type="button" aria-pressed="false"><span class="kay-quick-symbol">◐</span><span class="kay-quick-caption">Focus</span></button>';
    widgets.parentElement.insertBefore(label, widgets);
    widgets.parentElement.insertBefore(row, widgets);
    const card=document.createElement('button');
    card.type='button';card.className='kay-space-home';card.dataset.kayAction='space';
    card.innerHTML='<span class="kay-space-home-icon">✳</span><span class="kay-space-home-copy"><strong>Kay Space / Your ideas</strong><small id="kaySpaceNext">Capture something worth keeping</small></span><span class="kay-space-home-count"><span id="kaySpaceCount">0</span> TO DO ↗</span>';
    widgets.parentElement.insertBefore(card,widgets);
    if(window.KaySpace)KaySpace.refresh();
  }
  function mountStage() {
    var container = document.querySelector('.device-container');
    if (!container || document.getElementById('kayDesktopStage')) return;
    var stage = document.createElement('aside');
    stage.id = 'kayDesktopStage';
    stage.className = 'kay-desktop-stage';
    stage.innerHTML =
      '<div class="kay-stage-mark">KAY / OS</div><div class="kay-stage-overline">A BETTER KIND OF DIGITAL SPACE</div>' +
      '<h1 class="kay-stage-title">A phone,<br><em>reimagined.</em></h1>' +
      '<p class="kay-stage-body">Your everyday tools, social spaces and creative playground in one browser. ' +
      'An interface built around what you can actually do.</p>' +
      '<div class="kay-stage-rule"></div>' +
      '<div class="kay-stage-row"><span>Find an app or a note</span><button data-kay-action="search" type="button">Search ↗</button></div>' +
      '<div class="kay-stage-row"><span>Pick up an idea</span><button data-kay-action="space" type="button">Open Kay Space ↗</button></div>' +
      '<div class="kay-stage-row"><span>Set the tone</span><button data-kay-action="music" type="button">Music ↗</button></div>' +
      '<div class="kay-stage-foot" id="kayStageDate"></div>';
    container.appendChild(stage);
  }
  function mountSearchHelp() {
    var panel = document.getElementById('spotlight');
    if (!panel || document.getElementById('kaySearchHelp')) return;
    var tip = document.createElement('p');
    tip.id = 'kaySearchHelp';
    tip.className = 'kay-search-help';
    tip.textContent = 'Apps, notes, files, events, settings, answers. On this device only.';
    panel.querySelector('.spotlight-search').after(tip);
    var foot = document.createElement('div');
    foot.className = 'kay-search-footer';
    foot.innerHTML = '<span>↑ ↓ Navigate · ↵ Open</span><button type="button" data-kay-action="close-search">Esc Close</button>';
    panel.appendChild(foot);
  }
  var kayFindRows = [];
  var kayFindIndex = null;
  var kayFindFocus = null;
  var kayFindTimer = null;
  var kayFindKey = 'kay_find_recent_v1';
  var kayFindActions = [
    {label:'Widgetflow, lead capture widgets for websites', desc:'Live demo and your widgets at widgetflow.co', keys:'widgetflow leads widget website capture form', icon:'✦', run:function () { kayFindOpen('widgetflow'); }},
    {label:'New idea', desc:'Capture a thought in Kay Space', keys:'capture write idea thought', icon:'+', run:function () { if (window.KaySpace) KaySpace.quickCapture(); }},
    {label:'New note', desc:'Start writing in Notes', keys:'note write create', icon:'≡', run:function () { kayFindOpen('notes', '#kayNoteTitle, [name=title]'); }},
    {label:'New reminder', desc:'Add something to remember', keys:'reminder task todo create', icon:'✓', run:function () { kayFindOpen('reminders', '#kayReminderText, [name=text]'); }},
    {label:'New event', desc:'Add to Calendar', keys:'event calendar schedule create', icon:'31', run:function () { kayFindOpen('calendar', '#kayEventTitle, [name=title]'); }},
    {label:'Start a timer', desc:'Open Clock timers', keys:'timer countdown clock alarm', icon:'◷', run:function () { kayFindOpen('clock', '[data-minutes]'); }},
    {label:'Toggle Focus', desc:'Quiet in-app notifications', keys:'focus mute quiet notifications', icon:'◐', run:function () { if (typeof setFocus === 'function') setFocus(document.body.dataset.focus === 'work' ? 'off' : 'work'); refreshStatus(); }},
    {label:'App Library', desc:'Every app, in its place', keys:'library all apps shelves', icon:'⊞', run:function () { if (typeof openAppLibrary === 'function') openAppLibrary(); }},
    {label:'Change wallpaper', desc:'Pick a new home background', keys:'wallpaper background theme appearance', icon:'▦', run:function () { if (typeof openWallpapers === 'function') openWallpapers(); }},
    {label:'Display & brightness', desc:'Settings', keys:'brightness display screen dim', icon:'⚙', run:function () { kayFindSetting('display'); }},
    {label:'Privacy & permissions', desc:'Settings', keys:'privacy permissions camera location microphone', icon:'⚙', run:function () { kayFindSetting('privacy'); }},
    {label:'Lock KayPhone', desc:'Return to your lock screen', keys:'lock device sleep', icon:'◇', run:function () { if (typeof lockPhone === 'function') lockPhone(); }}
  ];
  var kayFindSettings = [
    ['Kay ID account', 'profile', 'account sign out recovery code'],
    ['Display & brightness', 'display', 'brightness screen dim'],
    ['Home screen', 'homescreen', 'home icons layout'],
    ['Themes and motion', 'customize', 'theme motion wallpaper animation'],
    ['App activity', 'wellbeing', 'screen time usage activity'],
    ['App permissions', 'privacy', 'privacy camera location microphone'],
    ['Change local passcode', 'changepasscode', 'passcode pin password lock'],
    ['Connection', 'wifi', 'wifi network online offline'],
    ['Local storage', 'storage', 'storage space data'],
    ['Kay Browser', 'safari_settings', 'browser web'],
    ['Private cloud files', 'icloud', 'cloud files storage'],
    ['Notifications', 'notifications', 'alerts banners'],
    ['About KayPhone', 'about', 'version about system']
  ];
  function kayFindRead(key) {
    try { var value = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(value) ? value : []; } catch (_) { return []; }
  }
  function kayFindFold(text) {
    return String(text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function kayFindOpen(id, selector) {
    if (typeof openApp !== 'function') return;
    openApp(id);
    if (!selector) return;
    setTimeout(function () {
      var field = document.querySelector('#view-' + id + ' ' + selector);
      if (field) field.focus();
    }, 90);
  }
  function kayFindSetting(action) {
    if (typeof openApp !== 'function') return;
    openApp('settings');
    setTimeout(function () {
      var row = document.querySelector('#view-settings [data-settingaction="' + action + '"]');
      if (row) row.click();
    }, 90);
  }
  function kayFindReveal(appId, selector, text) {
    kayFindOpen(appId);
    setTimeout(function () {
      var field = document.querySelector('#view-' + appId + ' [data-record-search]');
      if (field) { field.value = text; field.dispatchEvent(new Event('input', {bubbles:true})); return; }
      var rows = document.querySelectorAll('#view-' + appId + ' ' + selector);
      rows.forEach(function (row) {
        if (row.textContent.toLowerCase().includes(String(text).toLowerCase())) {
          row.classList.add('kay-find-hit');
          row.scrollIntoView({block:'center'});
        }
      });
    }, 110);
  }
  function kayFindEntry(section, label, desc, icon, keys, run, extra) {
    var entry = {section:section, label:String(label || 'Untitled'), desc:String(desc || ''), icon:icon || '↗',
      keys:String(keys || ''), run:run, boost:0, when:0, badge:''};
    if (extra) Object.assign(entry, extra);
    return entry;
  }
  function kayFindBuild() {
    var entries = [];
    var usage = {};
    try { usage = window.KayCapabilities ? KayCapabilities.usage() : {}; } catch (_) { usage = {}; }
    kayFindActions.forEach(function (action) {
      entries.push(kayFindEntry('Actions', action.label, action.desc, action.icon, action.keys, action.run));
    });
    var seen = new Set();
    (Array.isArray(installedApps) ? installedApps : []).forEach(function (app) {
      if (!app || !app.id || seen.has(app.id)) return;
      seen.add(app.id);
      var shelf = typeof kayShelfGroup === 'function' ? kayShelfGroup(app) : (app.category || '');
      var words = typeof kayShelfWords !== 'undefined' ? (kayShelfWords[app.id] || '') : '';
      var entry = kayFindEntry('Apps', app.name, shelf ? shelf + ' shelf' : 'Open app',
        glyphs[app.id] || '↗', app.id + ' ' + shelf + ' ' + words + ' ' + (app.desc || ''),
        function () { kayFindOpen(app.id); });
      var recentAt = recent.indexOf(app.id);
      entry.boost = (recentAt >= 0 ? 9 - recentAt : 0) + Math.min(6, Math.log10(1 + (Number(usage[app.id]) || 0) / 1000));
      entries.push(entry);
    });
    var catalog = typeof KAY_STORE_CATALOG !== 'undefined' ? KAY_STORE_CATALOG : [];
    catalog.concat(Array.isArray(storeApps) ? storeApps : []).forEach(function (app) {
      if (!app || !app.id || seen.has('store:' + app.id) || seen.has(app.id)) return;
      seen.add('store:' + app.id);
      entries.push(kayFindEntry('Kay Store', app.name, app.desc || app.category || 'In Kay Store',
        glyphs[app.id] || '⊞', app.id + ' ' + (app.category || '') + ' store install',
        function () { kayFindOpen('store'); }, {badge:'Store'}));
    });
    var kayFindCloud = typeof Supa !== 'undefined' && Supa.getUser() && !Supa.getUser().is_anonymous && Supa.sync;
    (kayFindCloud ? Supa.sync.cached('notes') : kayFindRead('kayv3_notes_local')).forEach(function (note, index) {
      if (!note) return;
      entries.push(kayFindEntry('Notes', note.title || 'Untitled note', note.body || '', '≡', note.body || '',
        function () { kayFindReveal('notes', '.utility-row', note.title || note.body || ''); },
        {when:100000 - index}));
    });
    (kayFindCloud ? Supa.sync.cached('reminders').map(function (r) { return {text:r.text, done:r.completed}; }) : kayFindRead('kayv3_reminders_local')).forEach(function (item, index) {
      if (!item || !item.text) return;
      entries.push(kayFindEntry('Reminders', item.text, item.done ? 'Done' : 'Open reminder', '✓', '',
        function () { kayFindReveal('reminders', '.utility-row', item.text); }, {when:100000 - index}));
    });
    (kayFindCloud ? Supa.sync.cached('calendar_events').map(function (e) { return {title:e.title, date:e.event_date}; }) : kayFindRead('kayv3_calendar_local')).forEach(function (event) {
      if (!event || !event.title) return;
      entries.push(kayFindEntry('Calendar', event.title, event.date || '', '31', event.date || '',
        function () { kayFindReveal('calendar', '.utility-row', event.title); },
        {when:Date.parse(event.date) || 0}));
    });
    kayFindRead('kayos_space_v1').forEach(function (card) {
      if (!card || !card.title) return;
      entries.push(kayFindEntry('Kay Space', card.title, card.body || '', '✳',
        (card.kind || '') + ' ' + (card.body || ''),
        function () {
          kayFindOpen('space');
          setTimeout(function () {
            var field = document.querySelector('#view-space .space-search');
            if (field) { field.value = card.title; field.dispatchEvent(new Event('input', {bubbles:true})); }
          }, 110);
        }, {when:Number(card.updated || card.created) || 0, badge:card.kind || ''}));
    });
    if (kayFindCloud) Supa.sync.cached('bucket_files').forEach(function (file) {
      if (!file || !file.name) return;
      entries.push(kayFindEntry('Files', String(file.name).replace(/^[0-9a-f-]{36}_/, ''), 'Kay Cloud file', '▤',
        'file cloud document', function () { kayFindOpen('files'); }));
    });
    try {
      var draft = JSON.parse(localStorage.getItem('kayos_studio_draft_v1') || 'null');
      if (draft && draft.files) Object.keys(draft.files).forEach(function (path) {
        entries.push(kayFindEntry('Files', path, 'Kay Studio draft' + (draft.name ? ' · ' + draft.name : ''), '▤',
          'studio code project', function () { kayFindOpen('studio'); }));
      });
    } catch (_) {}
    if (typeof galleryItems !== 'undefined' && Array.isArray(galleryItems)) galleryItems.forEach(function (photo) {
      if (!photo || !photo.name) return;
      entries.push(kayFindEntry('Photos', photo.name, 'In Photos', '▦', 'photo image picture',
        function () { kayFindOpen('photos'); }));
    });
    var scope = 'local';
    try { scope = (typeof Supa !== 'undefined' && Supa.getUser() && Supa.getUser().id) || 'local'; } catch (_) {}
    ['bookmarks', 'history'].forEach(function (kind) {
      kayFindRead('kay_browser_v2_' + scope + '_' + kind).forEach(function (item) {
        if (!item || !item.url) return;
        entries.push(kayFindEntry('Web', item.label || item.url, item.url, '◈',
          kind === 'bookmarks' ? 'bookmark website' : 'history website',
          function () { window.open(item.url, '_blank', 'noopener,noreferrer'); },
          {badge:kind === 'bookmarks' ? 'Bookmark' : 'History'}));
      });
    });
    kayFindRead('kayv3_recents').forEach(function (call, index) {
      if (!call || !call.number) return;
      entries.push(kayFindEntry('Calls', call.number, (call.type || 'Call') + (call.time ? ' · ' + call.time : ''), '↗',
        'call phone dial', function () {
          kayFindOpen('phone');
          setTimeout(function () {
            State.dialerNumber = call.number;
            var display = document.getElementById('dialerDisplay');
            if (display) display.textContent = call.number;
          }, 90);
        }, {when:100000 - index}));
    });
    var watchScope = scope === 'local' ? 'guest' : scope;
    kayFindRead('kay_watchlist_v1_' + watchScope).forEach(function (symbol) {
      if (typeof symbol !== 'string') return;
      entries.push(kayFindEntry('Watchlist', symbol, 'In Stocks', '↗', 'stock share market',
        function () { kayFindOpen('stocks'); }));
    });
    if (typeof notifications !== 'undefined' && Array.isArray(notifications)) notifications.forEach(function (note) {
      if (!note || !note.title) return;
      entries.push(kayFindEntry('Notifications', note.title, note.body || note.app || '', '◐', note.app || '',
        function () { if (typeof openNotif === 'function') openNotif(); },
        {when:Date.parse(note.createdAt) || 0}));
    });
    kayFindSettings.forEach(function (row) {
      entries.push(kayFindEntry('Settings', row[0], 'Settings', '⚙', row[2],
        function () { kayFindSetting(row[1]); }));
    });
    entries.forEach(function (entry) {
      entry.foldLabel = kayFindFold(entry.label);
      entry.foldKeys = kayFindFold(entry.desc + ' ' + entry.keys + ' ' + entry.section);
    });
    return entries;
  }
  function kayFindFuzzy(text, q) {
    if (q.length < 4) return -1;
    var best = -1;
    text.split(/[^a-z0-9]+/).forEach(function (word) {
      if (!word || word[0] !== q[0] || word.length < q.length - 1) return;
      var at = 0, gaps = 0, last = -1;
      for (var i = 0; i < word.length && at < q.length; i++) {
        if (word[i] === q[at]) { if (last >= 0) gaps += i - last - 1; last = i; at++; }
      }
      if (at === q.length && gaps <= 3) best = Math.max(best, 34 - gaps * 4);
    });
    return best;
  }
  function kayFindScore(entry, q) {
    var tokens = q.split(/\s+/).filter(Boolean);
    var total = 0;
    for (var t = 0; t < tokens.length; t++) {
      var token = tokens[t], best = -1, label = entry.foldLabel, keys = entry.foldKeys;
      if (label === token) best = 100;
      else if (label.startsWith(token)) best = 86;
      else if (label.split(/[^a-z0-9]+/).some(function (word) { return word.startsWith(token); })) best = 74;
      else if (label.includes(token)) best = 60 - Math.min(12, label.indexOf(token));
      else if (keys.split(/[^a-z0-9]+/).some(function (word) { return word.startsWith(token); })) best = 52;
      else if (keys.includes(token)) best = 42;
      else best = Math.max(kayFindFuzzy(label, token), kayFindFuzzy(keys, token) - 6);
      if (best < 0) return -1;
      total += best;
    }
    var score = total / tokens.length + (entry.boost || 0);
    if (entry.when > 1000000000) score += Math.max(0, 5 - (Date.now() - entry.when) / 86400000);
    return score;
  }
  function kayFindMath(raw) {
    var text = raw.trim().replace(/,/g, '').replace(/[x×]/gi, '*').replace(/÷/g, '/').replace(/−/g, '-');
    if (!/^[\d\s.+\-*/()%^]+$/.test(text) || !/\d/.test(text) || !/[+\-*/%^]/.test(text.replace(/^-/, ''))) return null;
    var tokens = text.match(/\d+(?:\.\d*)?|\.\d+|[+\-*/()%^]/g) || [];
    if (tokens.join('') !== text.replace(/\s/g, '')) return null;
    var at = 0;
    function peek() { return tokens[at]; }
    function expr() {
      var value = term();
      while (peek() === '+' || peek() === '-') { var op = tokens[at++]; value = op === '+' ? value + term() : value - term(); }
      return value;
    }
    function term() {
      var value = power();
      while (peek() === '*' || peek() === '/' || peek() === '%') {
        var op = tokens[at++], next = power();
        value = op === '*' ? value * next : op === '/' ? value / next : value % next;
      }
      return value;
    }
    function power() {
      var value = atom();
      if (peek() === '^') { at++; value = Math.pow(value, power()); }
      return value;
    }
    function atom() {
      if (peek() === '-') { at++; return -atom(); }
      if (peek() === '+') { at++; return atom(); }
      if (peek() === '(') { at++; var value = expr(); if (tokens[at++] !== ')') throw Error('paren'); return value; }
      var token = tokens[at++];
      if (!token || !/^\d/.test(token) && !token.startsWith('.')) throw Error('number');
      return Number(token);
    }
    try {
      var result = expr();
      if (at !== tokens.length || !Number.isFinite(result)) return null;
      return String(Number(result.toPrecision(12)));
    } catch (_) { return null; }
  }
  function kayFindAnswer(raw) {
    var math = kayFindMath(raw);
    if (math !== null) return {label:math, desc:raw.trim() + ' · tap to copy', copy:math};
    var units = {km:[1000,'m'],m:[1,'m'],cm:[0.01,'m'],mm:[0.001,'m'],mi:[1609.344,'m'],ft:[0.3048,'m'],in:[0.0254,'m'],
      kg:[1000,'g'],g:[1,'g'],lb:[453.592,'g'],oz:[28.3495,'g'],l:[1000,'ml'],ml:[1,'ml'],gal:[3785.41,'ml']};
    var match = raw.trim().toLowerCase().match(/^(-?[\d.]+)\s*([a-z]+)\s+(?:to|in)\s+([a-z]+)$/);
    if (match && units[match[2]] && units[match[3]] && units[match[2]][1] === units[match[3]][1]) {
      var value = Number(match[1]) * units[match[2]][0] / units[match[3]][0];
      if (Number.isFinite(value)) {
        var text = String(Number(value.toPrecision(8))) + ' ' + match[3];
        return {label:text, desc:match[1] + ' ' + match[2] + ' · tap to copy', copy:text};
      }
    }
    match = raw.trim().toLowerCase().match(/^(-?[\d.]+)\s*°?\s*([cf])\s+(?:to|in)\s+°?\s*([cf])$/);
    if (match && match[2] !== match[3]) {
      var temp = match[2] === 'c' ? Number(match[1]) * 9 / 5 + 32 : (Number(match[1]) - 32) * 5 / 9;
      var tempText = String(Number(temp.toPrecision(8))) + '°' + match[3].toUpperCase();
      return {label:tempText, desc:'tap to copy', copy:tempText};
    }
    match = raw.trim().toLowerCase().match(/^(?:what day is|day of)\s+(\d{4}-\d{2}-\d{2})$/);
    if (match) {
      var day = new Date(match[1] + 'T12:00:00');
      if (!Number.isNaN(day.getTime())) {
        var dayText = day.toLocaleDateString(undefined, {weekday:'long', month:'long', day:'numeric', year:'numeric'});
        return {label:dayText, desc:'tap to copy', copy:dayText};
      }
    }
    match = raw.trim().toLowerCase().match(/^days until\s+(\d{4}-\d{2}-\d{2})$/);
    if (match) {
      var target = new Date(match[1] + 'T12:00:00'), today = new Date();
      today.setHours(12, 0, 0, 0);
      if (!Number.isNaN(target.getTime())) {
        var days = Math.round((target - today) / 86400000);
        var daysText = days === 0 ? 'Today' : Math.abs(days) + (Math.abs(days) === 1 ? ' day' : ' days') + (days > 0 ? ' to go' : ' ago');
        return {label:daysText, desc:match[1] + ' · tap to copy', copy:daysText};
      }
    }
    return null;
  }
  function kayFindMark(node, text, q) {
    var at = q ? text.toLowerCase().indexOf(q) : -1;
    if (at < 0 || q.length < 2) { node.textContent = text; return; }
    node.append(document.createTextNode(text.slice(0, at)));
    var mark = document.createElement('mark');
    mark.className = 'kay-find-mark';
    mark.textContent = text.slice(at, at + q.length);
    node.append(mark, document.createTextNode(text.slice(at + q.length)));
  }
  function kayFindSnippet(entry, q) {
    var desc = entry.desc;
    if (!desc || desc.length <= 86) return desc;
    var at = desc.toLowerCase().indexOf(q);
    if (at < 0) return desc.slice(0, 86) + '…';
    var start = Math.max(0, at - 28);
    return (start ? '…' : '') + desc.slice(start, start + 86) + '…';
  }
  function kayFindRow(entry, q) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'spotlight-result kay-find-row';
    button.id = 'kayFindRow' + kayFindRows.length;
    button.setAttribute('role', 'option');
    button.setAttribute('aria-selected', 'false');
    button.dataset.kayFindRow = String(kayFindRows.length);
    var square = document.createElement('span');
    square.className = 'spotlight-result-icon';
    square.textContent = entry.icon || '↗';
    var content = document.createElement('span');
    content.className = 'spotlight-result-info';
    var name = document.createElement('span');
    name.className = 'spotlight-result-name';
    kayFindMark(name, entry.label, q);
    content.appendChild(name);
    var descText = kayFindSnippet(entry, q);
    if (descText) {
      var desc = document.createElement('span');
      desc.className = 'spotlight-result-desc';
      kayFindMark(desc, descText, q);
      content.appendChild(desc);
    }
    button.append(square, content);
    var where = document.createElement('span');
    where.className = 'kay-find-where';
    where.textContent = entry.section;
    button.appendChild(where);
    if (entry.badge) {
      var badge = document.createElement('span');
      badge.className = 'kay-find-badge';
      badge.textContent = entry.badge;
      button.appendChild(badge);
    }
    kayFindRows.push(entry);
    return button;
  }
  function kayFindSection(results, title, entries, q, total) {
    if (!entries.length) return;
    var section = document.createElement('section');
    section.className = 'spotlight-section';
    var heading = document.createElement('div');
    heading.className = 'spotlight-section-title kay-find-title';
    var name = document.createElement('span');
    name.textContent = title;
    var count = document.createElement('small');
    count.textContent = String(total || entries.length);
    heading.append(name, count);
    section.appendChild(heading);
    entries.forEach(function (entry) { section.appendChild(kayFindRow(entry, q)); });
    results.appendChild(section);
  }
  function kayFindRecentSearches() {
    return kayFindRead(kayFindKey).filter(function (item) { return typeof item === 'string' && item; }).slice(0, 8);
  }
  function kayFindRememberSearch(q) {
    if (!q) return;
    var next = [q].concat(kayFindRecentSearches().filter(function (item) {
      return item.toLowerCase() !== q.toLowerCase();
    })).slice(0, 8);
    try { localStorage.setItem(kayFindKey, JSON.stringify(next)); } catch (_) {}
  }
  function drawSearch() {
    var field = document.getElementById('spotlightInput');
    var results = document.getElementById('spotlightResults');
    if (!field || !results) return;
    var raw = field.value.trim();
    var q = kayFindFold(raw);
    var clear = document.getElementById('spotlightClear');
    if (clear) clear.hidden = !raw;
    if (!kayFindIndex) kayFindIndex = kayFindBuild();
    kayFindRows = [];
    results.replaceChildren();
    if (!q) {
      var searches = kayFindRecentSearches();
      if (searches.length) {
        kayFindSection(results, 'Recent searches', searches.map(function (term) {
          return kayFindEntry('Recent searches', term, 'Search again', '↺', term, function () {
            field.value = term;
            drawSearch();
            field.focus();
          });
        }), '');
        var wipe = document.createElement('button');
        wipe.type = 'button';
        wipe.className = 'kay-find-wipe';
        wipe.textContent = 'Clear recent searches';
        wipe.onclick = function () {
          try { localStorage.removeItem(kayFindKey); } catch (_) {}
          drawSearch();
          field.focus();
        };
        results.appendChild(wipe);
      }
      var recentApps = recent.map(function (id) {
        return kayFindIndex.find(function (entry) { return entry.section === 'Apps' && kayFindFold(entry.label) && entry.keys.startsWith(id + ' '); });
      }).filter(Boolean);
      if (!recentApps.length) recentApps = kayFindIndex.filter(function (entry) { return entry.section === 'Apps'; }).slice(0, 5);
      kayFindSection(results, 'Recent apps', recentApps.slice(0, 5), '');
      kayFindSection(results, 'Start here', kayFindIndex.filter(function (entry) { return entry.section === 'Actions'; }).slice(0, 5), '');
      activeResult = 0;
      highlightResult();
      return;
    }
    var answer = kayFindAnswer(raw);
    if (answer) {
      kayFindSection(results, 'Answer', [kayFindEntry('Answer', answer.label, answer.desc, '=', '', function () {
        if (navigator.clipboard) navigator.clipboard.writeText(answer.copy).catch(function () {});
        showToast('=', answer.copy + ' copied');
      })], '');
    }
    var scored = [];
    kayFindIndex.forEach(function (entry) {
      var score = kayFindScore(entry, q);
      if (score >= 0) scored.push({entry:entry, score:score});
    });
    scored.sort(function (a, b) { return b.score - a.score || b.entry.when - a.entry.when || a.entry.label.localeCompare(b.entry.label); });
    var top = scored.slice(0, 5);
    var topSet = new Set(top.map(function (item) { return item.entry; }));
    kayFindSection(results, 'Top results', top.map(function (item) { return item.entry; }), q, scored.length);
    var order = ['Actions', 'Apps', 'Notes', 'Reminders', 'Calendar', 'Kay Space', 'Files', 'Photos', 'Web', 'Calls', 'Watchlist', 'Notifications', 'Settings', 'Kay Store'];
    order.forEach(function (section) {
      var group = scored.filter(function (item) { return item.entry.section === section && !topSet.has(item.entry); });
      kayFindSection(results, section, group.slice(0, 4).map(function (item) { return item.entry; }), q, group.length);
    });
    if (!kayFindRows.length) {
      var empty = document.createElement('div');
      empty.className = 'kay-find-empty';
      var strong = document.createElement('strong');
      strong.textContent = 'Nothing for “' + raw + '”.';
      var hint = document.createElement('span');
      hint.textContent = 'Try an app, a note, a file name, or maths like 18% of 240 as 240*18/100.';
      empty.append(strong, hint);
      results.appendChild(empty);
    }
    activeResult = 0;
    highlightResult();
  }
  function highlightResult() {
    var rows = Array.from(document.querySelectorAll('#spotlightResults [data-kay-find-row]'));
    var field = document.getElementById('spotlightInput');
    if (!rows.length) { if (field) field.removeAttribute('aria-activedescendant'); return; }
    activeResult = Math.max(0, Math.min(rows.length - 1, activeResult));
    rows.forEach(function (row, index) {
      row.classList.toggle('kay-selected', index === activeResult);
      row.setAttribute('aria-selected', String(index === activeResult));
    });
    if (field) field.setAttribute('aria-activedescendant', rows[activeResult].id);
    rows[activeResult].scrollIntoView({block:'nearest'});
  }
  function kayFindRun(entry) {
    var field = document.getElementById('spotlightInput');
    if (field && field.value.trim() && entry.section !== 'Recent searches') kayFindRememberSearch(field.value.trim());
    closeSearch();
    entry.run();
  }
  function openSearch() {
    if (typeof State !== 'undefined' && State.locked) return;
    var panel = document.getElementById('spotlight');
    var field = document.getElementById('spotlightInput');
    if (!panel || !field) return;
    kayFindFocus = document.activeElement;
    kayFindIndex = kayFindBuild();
    panel.classList.add('open');
    panel.removeAttribute('inert');
    panel.setAttribute('aria-hidden', 'false');
    field.value = '';
    drawSearch();
    field.focus();
  }
  function closeSearch() {
    var panel = document.getElementById('spotlight');
    if (!panel || !panel.classList.contains('open')) return;
    panel.classList.remove('open');
    panel.setAttribute('inert', '');
    panel.setAttribute('aria-hidden', 'true');
    if (kayFindFocus && kayFindFocus.isConnected && kayFindFocus !== document.body) kayFindFocus.focus();
    kayFindFocus = null;
  }
  function execute(action) {
    if (typeof State !== 'undefined' && State.locked) return;
    if (action === 'search') { openSearch(); return; }
    if (action === 'close-search') { closeSearch(); return; }
    if (action === 'capture' && window.KaySpace) { closeSearch(); KaySpace.quickCapture(); return; }
    if (action === 'focus') {
      if (typeof setFocus === 'function') setFocus(document.body.dataset.focus === 'work' ? 'off' : 'work');
      refreshStatus();
      return;
    }
    closeSearch();
    if (action === 'lock') { if (typeof lockPhone === 'function') lockPhone(); return; }
    if (action === 'space') { kayFindOpen('space'); return; }
    if (typeof openApp === 'function') openApp(action);
  }
  function bindEvents() {
    var field = document.getElementById('spotlightInput');
    if (field) field.addEventListener('input', function () {
      clearTimeout(kayFindTimer);
      kayFindTimer = setTimeout(drawSearch, 60);
    });
    var clear = document.getElementById('spotlightClear');
    if (clear) clear.addEventListener('click', function () {
      field.value = '';
      drawSearch();
      field.focus();
    });
    document.addEventListener('click',function (event) {
      var result = event.target.closest('[data-kay-find-row]');
      if (result) {
        event.preventDefault();
        var entry = kayFindRows[Number(result.dataset.kayFindRow)];
        if (entry) kayFindRun(entry);
        return;
      }
      var control = event.target.closest('[data-kay-action]');
      if (!control) return;
      event.preventDefault();
      execute(control.dataset.kayAction);
    });
    document.addEventListener('keydown',function (event) {
      var tag = event.target && event.target.tagName;
      var editable = tag === 'INPUT' || tag === 'TEXTAREA' || (event.target && event.target.isContentEditable);
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (document.getElementById('spotlight').classList.contains('open')) closeSearch(); else openSearch();
      } else if (event.key === '/' && !editable && !event.altKey && !event.ctrlKey && !event.metaKey) {
        if (document.getElementById('screen-home').classList.contains('active')) { event.preventDefault(); openSearch(); }
      } else if (event.key === 'Escape' && document.getElementById('spotlight').classList.contains('open')) {
        event.preventDefault();
        closeSearch();
      } else if (document.getElementById('spotlight').classList.contains('open')) {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          activeResult += event.key === 'ArrowDown' ? 1 : -1;
          highlightResult();
        } else if (event.key === 'Enter' && event.target === document.getElementById('spotlightInput')) {
          event.preventDefault();
          var rows = document.querySelectorAll('#spotlightResults [data-kay-find-row]');
          if (rows[activeResult]) rows[activeResult].click();
        }
      }
    });
    document.addEventListener('click',function (event) {
      var item = event.target.closest('[data-appid]');
      if (item && item.dataset.appid) rememberApp(item.dataset.appid);
    },true);
    document.addEventListener('visibilitychange',function () { if (!document.hidden) clockTick(); });
    window.addEventListener('focus',clockTick);
  }
  function init() {
    if (initialized) return;
    initialized = true;
    mountHome(); mountStage(); mountSearchHelp(); bindEvents();
    var previousOpen = window.openApp;
    if (typeof previousOpen === 'function') {
      window.openApp = function (id) { rememberApp(id); return previousOpen(id); };
    }
    clockTick();
    if(window.KaySpace)KaySpace.refresh();
    setInterval(clockTick,20000);
  }
  window.openSpotlight = openSearch;
  window.closeSpotlight = closeSearch;
  window.searchSpotlight = drawSearch;
  window.KayExperience = { init:init, glyph:glyph, refresh:refreshStatus };
})();
