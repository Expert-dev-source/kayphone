function openCC() { if(!window.requireKayAccount?.())return;const bright=document.getElementById('brightSlider');if(bright)bright.value=localStorage.getItem('kay_brightness_v1')||'100';const vol=document.getElementById('kayVolumeSlider');if(vol&&typeof KayMusic!=='undefined')vol.value=Math.round(KayMusic.kayPulse().volume*100);document.getElementById('controlCenter').classList.add('open'); }
function closeCC(e) {
  if (e && e.target !== document.getElementById('controlCenter')) return;
  document.getElementById('controlCenter').classList.remove('open');
}
function toggleCCTile(el) {
  const label = el.querySelector('.cc-tile-label').textContent;
  if(/Wi-Fi|Bluetooth|Cellular|Airplane|Rotation/i.test(label)){showToast('i','Manage hardware in your actual device settings.');return;}
  haptic('light');
  el.classList.toggle('on');
  showToast(el.classList.contains('on') ? '✅' : '❌', label + ' ' + (el.classList.contains('on') ? 'On' : 'Off'));
}
function toggleFlashlight() {
  haptic('medium');
  document.getElementById('flashlightOverlay').classList.toggle('on');
  showToast('🔦', 'Flashlight ' + (document.getElementById('flashlightOverlay').classList.contains('on') ? 'On' : 'Off'));
}

function openNotif() { if(!window.requireKayAccount?.()||State.locked)return;document.getElementById('notifCenter').classList.add('open'); renderNotifications(); }
function closeNotif(e) {
  if (e && e.target !== document.getElementById('notifCenter')) return;
  document.getElementById('notifCenter').classList.remove('open');
}
function renderNotifications() {
  const list = document.getElementById('notifList');
  if (!notifications.length) { list.innerHTML = '<div style="text-align:center;padding:40px;color:var(--ios-text-secondary);">No notifications</div>'; return; }
  const groups = Object.create(null);
  notifications.forEach(n => { if (!groups[n.app]) groups[n.app] = []; groups[n.app].push(n); });
  let html = '';
  for (const [app, notifs] of Object.entries(groups)) {
    html += '<div class="notif-group"><div class="notif-group-header">' + escapeHtml(app) + '</div>';
    html += notifs.map(n =>
      '<div class="notif-item '+(n.read?'is-read':'')+'" data-notifid="' + escapeAttr(n.id) + '">' +
        '<div class="notif-icon" style="background:' + 'var(--ios-gray4)' + ';">' + escapeHtml(n.icon || '🔔') + '</div>' +
        '<div class="notif-content"><div class="notif-title">' + escapeHtml(n.title || '') + '</div>' +
        '<div class="notif-body">' + escapeHtml(n.body || '') + '</div><div class="notif-time">' + escapeHtml(n.createdAt?new Date(n.createdAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'') + '</div></div>' +
      '</div>'
    ).join('');
    html += '</div>';
  }
  list.innerHTML = html;
}
function clearNotifications() { if(window.KaySession)KaySession.clear();else notifications=[];renderNotifications(); }
function handleNotif(id) {
  const notif = notifications.find(n => n.id === id);
  if (notif && notif.action) { closeNotif(); openApp(notif.action); }
}

let passcodeAttempts = 0;
function enterPasscode(digit) {
  haptic('light');
  if (State.passcodeEntered.length >= 6) return;
  State.passcodeEntered += digit;
  updatePasscodeDots();
  if (State.passcodeEntered.length === 6) {
    setTimeout(function() {
      if (State.passcodeEntered === PASSCODE) {
        haptic('success');
        passcodeAttempts = 0;
        document.getElementById('passcodeOverlay').classList.remove('open');
        unlockPhone();
      } else {
        haptic('heavy');
        passcodeAttempts++;
        const po = document.getElementById('passcodeOverlay');
        po.classList.add('shake');
        setTimeout(function() { po.classList.remove('shake'); }, 450);
        const label = document.getElementById('passcodeLabel');
        const remaining = Math.max(0, 6 - passcodeAttempts);
        if (passcodeAttempts >= 6) {
          if (label) label.textContent = 'iPhone Disabled';
          showToast('🔒', 'Too many attempts — try again in 1 minute');
          setTimeout(function() { passcodeAttempts = 0; if(label) label.textContent = 'Enter Passcode'; }, 60000);
        } else {
          if (label) label.textContent = passcodeAttempts >= 3
            ? (remaining + ' attempt' + (remaining === 1 ? '' : 's') + ' remaining')
            : 'Incorrect Passcode';
        }
        State.passcodeEntered = '';
        setTimeout(updatePasscodeDots, 200);
      }
    }, 100);
  }
}
function backspacePasscode() {
  State.passcodeEntered = State.passcodeEntered.slice(0, -1);
  updatePasscodeDots();
  haptic('light');
}
function updatePasscodeDots() {
  document.querySelectorAll('.passcode-dot').forEach(function(dot, i) {
    dot.classList.toggle('filled', i < State.passcodeEntered.length);
  });
}

async function updateWeather() {
  try {
    if(!window.KayCapabilities?.allowed('location')||!State.weatherData?.kayLocation)return;
    const {lat,lon}=State.weatherData.kayLocation;
    const res = await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon + '&current=temperature_2m,relative_humidity_2m,weather_code&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto');
    const data = await res.json();
    if(!KayCapabilities.allowed('location')||State.weatherData?.kayLocation?.lat!==lat||State.weatherData?.kayLocation?.lon!==lon)return;
    State.weatherData = {...data,kayLocation:{lat,lon}};
    const temp = Math.round(data.current.temperature_2m);
    const cond = getWeatherCondition(data.current.weather_code);
    document.getElementById('widgetWeatherTemp').textContent = temp + '°';
    document.getElementById('widgetWeatherCond').textContent = cond;
    document.getElementById('widgetWeatherIcon').textContent = getWeatherIcon(data.current.weather_code);
    document.getElementById('lockWeatherTemp').textContent = temp + '°';
  } catch(e) {
    const temp = document.getElementById('widgetWeatherTemp');
    const cond = document.getElementById('widgetWeatherCond');
    const icon = document.getElementById('widgetWeatherIcon');
    const lock = document.getElementById('lockWeatherTemp');
    if (temp) temp.textContent = '--°';
    if (cond) cond.textContent = 'Unavailable';
    if (icon) icon.textContent = '❓';
    if (lock) lock.textContent = '--°';
  }
}
function getWeatherCondition(code) {
  const c = {0:'Clear',1:'Mainly Clear',2:'Partly Cloudy',3:'Overcast',45:'Fog',48:'Fog',51:'Drizzle',53:'Drizzle',55:'Drizzle',61:'Rain',63:'Rain',65:'Rain',71:'Snow',73:'Snow',75:'Snow',95:'Thunderstorm'};
  return c[code] || 'Clear';
}
function getWeatherIcon(code) {
  const i = {0:'☀️',1:'🌤️',2:'⛅',3:'☁️',45:'🌫️',48:'🌫️',51:'🌦️',53:'🌦️',55:'🌦️',61:'🌧️',63:'🌧️',65:'🌧️',71:'🌨️',73:'🌨️',75:'🌨️',95:'⛈️'};
  return i[code] || '☀️';
}

let kayBannerId=null,kayBannerTimer=null;
function kayBanner(note){
  if(document.body.dataset.focus==='work'||State.locked)return;
  const banner=document.getElementById('notifBanner');
  if(!banner)return;
  kayBannerId=note.id;
  document.getElementById('bannerIcon').textContent=note.icon||'•';
  document.getElementById('bannerApp').textContent=note.app;
  document.getElementById('bannerTitle').textContent=note.title;
  document.getElementById('bannerMsg').textContent=note.body;
  banner.classList.add('show');
  clearTimeout(kayBannerTimer);
  kayBannerTimer=setTimeout(()=>banner.classList.remove('show'),4200);
}
function bannerTapped(){
  document.getElementById('notifBanner')?.classList.remove('show');
  if(kayBannerId)handleNotif(kayBannerId);
  else openNotif();
  kayBannerId=null;
}
function kayPulsePaint(){
  const pulse=typeof KayMusic!=='undefined'?KayMusic.kayPulse():{title:'',playing:false};
  const island=document.getElementById('dynamicIsland');
  document.getElementById('diDefault').classList.toggle('active',!pulse.title);
  document.getElementById('diMusic').classList.toggle('active',!!pulse.title);
  island.classList.toggle('compact',!!pulse.title&&!island.classList.contains('expanded'));
  document.getElementById('diMusicTitle').textContent=pulse.title||'Music';
  document.getElementById('diMusicArtist').textContent=pulse.playing?'Playing on this device':'Paused';
  document.getElementById('diExpandedIcon').textContent='♫';
  document.getElementById('diExpandedTitle').textContent=pulse.title||'No music playing';
  document.getElementById('diExpandedSub').textContent=pulse.title?(pulse.playing?'Playing on this device':'Paused'):'Open Kay Music and import a track';
  document.getElementById('diPlayBtn').textContent=pulse.playing?'❚❚':'▶';
  return pulse;
}
function expandIsland(){
  const island=document.getElementById('dynamicIsland');
  kayPulsePaint();
  island.classList.toggle('expanded');
  kayPulsePaint();
  haptic('light');
}
function islandAction(event,action){
  event.stopPropagation();
  if(action==='play')KayMusic.toggle();
  else KayMusic.move(action==='next'?1:-1);
  setTimeout(kayPulsePaint,120);
}
setInterval(()=>{if(State.musicPlaying||document.getElementById('dynamicIsland')?.classList.contains('expanded'))kayPulsePaint();},1500);
