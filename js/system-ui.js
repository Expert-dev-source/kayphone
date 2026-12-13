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

let kayNotifFocus=null,kayNotifSwipe=null;
function kayNotifWhen(at){
 const mins=Math.max(0,Math.floor((Date.now()-at)/60000));
 if(mins<1)return 'now';
 if(mins<60)return mins+'m ago';
 const hours=Math.floor(mins/60);
 if(hours<24)return hours+'h ago';
 const day=new Date(at),today=new Date();
 const same=(a,b)=>a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate();
 const yesterday=new Date(today);yesterday.setDate(today.getDate()-1);
 if(same(day,yesterday))return 'Yesterday';
 return day.toLocaleDateString([],{month:'short',day:'numeric'});
}
function kayNotifNode(tag,className,text){
 const node=document.createElement(tag);
 if(className)node.className=className;
 if(text!==undefined)node.textContent=text;
 return node;
}
function kayNotifCard(note){
 const card=kayNotifNode('article','notif-item kay-notif-card'+(note.read?' is-read':' is-unread'));
 card.dataset.notifid=note.id;
 card.tabIndex=0;
 card.setAttribute('role','button');
 card.setAttribute('aria-label',(note.read?'':'Unread. ')+note.app+': '+note.title+'. Open '+note.app);
 const app=installedApps.find(a=>a.id===note.action);
 const icon=kayNotifNode('div','notif-icon kay-notif-icon');
 if(app)icon.style.background=app.bg;
 if(window.KayExperience&&app)icon.innerHTML=KayExperience.glyph(app);
 else icon.textContent=note.icon||'•';
 const content=kayNotifNode('div','notif-content');
 const top=kayNotifNode('div','kay-notif-top');
 top.append(kayNotifNode('span','kay-notif-app',note.app),kayNotifNode('time','notif-time',kayNotifWhen(note.createdAt)));
 content.append(top,kayNotifNode('div','notif-title',note.title));
 if(note.body)content.append(kayNotifNode('div','notif-body',note.body));
 if(note.silenced)content.append(kayNotifNode('div','kay-notif-silenced',note.silenced==='muted'?'Muted':note.silenced==='focus'?'Delivered silently · Focus':'Delivered silently · Quiet hours'));
 const dismiss=kayNotifNode('button','kay-notif-dismiss','×');
 dismiss.type='button';
 dismiss.dataset.kayNotifDismiss=note.id;
 dismiss.setAttribute('aria-label','Dismiss notification: '+note.title);
 card.append(icon,content,dismiss);
 return card;
}
function renderNotifications(){
 const list=document.getElementById('notifList');
 const summary=document.getElementById('kayNotifSummary');
 const clear=document.getElementById('kayNotifClear');
 if(!list)return;
 const unread=notifications.filter(n=>!n.read&&n.silenced!=='muted').length;
 if(summary)summary.textContent=notifications.length?(unread?unread+' unread · '+notifications.length+' total':notifications.length+' read · all caught up'):'Nothing waiting';
 if(clear)clear.hidden=!notifications.length;
 list.replaceChildren();
 if(!notifications.length){
  const empty=kayNotifNode('div','kay-notif-empty');
  empty.append(kayNotifNode('div','kay-notif-empty-mark','◐'),kayNotifNode('strong','','All quiet.'),kayNotifNode('span','','Messages, reminders, timers and events land here.'));
  list.append(empty);
  return;
 }
 const today=new Date(),start=new Date(today.getFullYear(),today.getMonth(),today.getDate()).getTime();
 const silenced=notifications.filter(n=>!n.read&&n.silenced);
 const rest=notifications.filter(n=>!silenced.includes(n));
 const groups=[
  ['Silenced',silenced],
  ['Today',rest.filter(n=>n.createdAt>=start)],
  ['Earlier',rest.filter(n=>n.createdAt<start)]
 ];
 for(const [title,notes] of groups){
  if(!notes.length)continue;
  const group=kayNotifNode('section','notif-group');
  const head=kayNotifNode('div','notif-group-header');
  head.append(kayNotifNode('span','',title),kayNotifNode('small','',String(notes.length)));
  group.append(head);
  notes.forEach((note,i)=>{const card=kayNotifCard(note);card.style.animationDelay=Math.min(i,6)*35+'ms';group.append(card);});
  list.append(group);
 }
}
function openNotif(){
 if(!window.requireKayAccount?.()||State.locked)return;
 const centre=document.getElementById('notifCenter');
 if(!centre||centre.classList.contains('open'))return;
 kayNotifFocus=document.activeElement;
 document.getElementById('notifBanner')?.classList.remove('show');
 renderNotifications();
 centre.removeAttribute('inert');
 centre.setAttribute('aria-hidden','false');
 centre.classList.add('open');
 document.getElementById('screen-home').inert=true;
 document.getElementById('appViews').inert=true;
 haptic('light');
 document.getElementById('kayNotifClose')?.focus({preventScroll:true});
}
function closeNotif(e){
 const centre=document.getElementById('notifCenter');
 if(!centre||!centre.classList.contains('open'))return;
 if(e&&e.target!==centre)return;
 centre.classList.remove('open');
 centre.setAttribute('inert','');
 centre.setAttribute('aria-hidden','true');
 document.getElementById('screen-home').inert=false;
 document.getElementById('appViews').inert=false;
 if(typeof syncHomePages==='function')syncHomePages();
 if(kayNotifFocus&&kayNotifFocus.isConnected&&kayNotifFocus!==document.body)kayNotifFocus.focus({preventScroll:true});
 kayNotifFocus=null;
}
function clearNotifications(){
 if(window.KaySession)KaySession.clear();
 else notifications=[];
 renderNotifications();
 haptic('light');
}
function handleNotif(id){
 const note=notifications.find(n=>n.id===id);
 if(!note)return;
 window.KaySession?.readOne(id);
 closeNotif();
 if(note.action)openApp(note.action);
}
function updateLockNotifications(){
 const host=document.getElementById('lockNotifPreview');
 if(!host)return;
 const prefs=window.KaySession?KaySession.prefs():{lockPreview:true};
 const notes=notifications.filter(n=>!n.read&&n.silenced!=='muted');
 host.replaceChildren();
 host.hidden=!notes.length;
 for(const note of notes.slice(0,4)){
  const card=kayNotifNode('button','kay-lock-notif');
  card.type='button';
  card.dataset.kayLockNotif=note.id;
  const app=installedApps.find(a=>a.id===note.action);
  const icon=kayNotifNode('span','kay-lock-notif-icon');
  if(app)icon.style.background=app.bg;
  if(window.KayExperience&&app)icon.innerHTML=KayExperience.glyph(app);
  else icon.textContent=note.icon||'•';
  const copy=kayNotifNode('span','kay-lock-notif-copy');
  copy.append(kayNotifNode('small','',note.app+' · '+kayNotifWhen(note.createdAt)),kayNotifNode('strong','',note.title));
  if(prefs.lockPreview&&note.body)copy.append(kayNotifNode('span','',note.body));
  else if(note.body)copy.append(kayNotifNode('span','','Hidden until you unlock'));
  card.append(icon,copy);
  card.setAttribute('aria-label','Unlock to open '+note.app+': '+note.title);
  host.append(card);
 }
 if(notes.length>4)host.append(kayNotifNode('div','kay-lock-notif-more','+'+(notes.length-4)+' more waiting'));
}
(function kayNotifBind(){
 const centre=document.getElementById('notifCenter'),panel=document.getElementById('kayNotifPanel'),phone=document.getElementById('phone');
 if(!centre||!panel||!phone)return;
 document.getElementById('kayNotifBell')?.addEventListener('click',e=>{e.stopPropagation();openNotif();});
 document.getElementById('kayNotifClose')?.addEventListener('click',()=>closeNotif());
 document.getElementById('kayNotifClear')?.addEventListener('click',clearNotifications);
 centre.addEventListener('click',e=>{
  const dismiss=e.target.closest('[data-kay-notif-dismiss]');
  if(dismiss){e.stopPropagation();window.KaySession?.dismiss(dismiss.dataset.kayNotifDismiss);renderNotifications();return;}
 });
 panel.addEventListener('keydown',e=>{
  const card=e.target.closest('[data-notifid]');
  if(card&&(e.key==='Enter'||e.key===' ')){e.preventDefault();handleNotif(card.dataset.notifid);}
 });
 panel.addEventListener('pointerdown',e=>{
  const card=e.target.closest('[data-notifid]');
  if(card&&e.isPrimary&&e.button===0&&!e.target.closest('button'))kayNotifSwipe={id:e.pointerId,card,x:e.clientX,y:e.clientY};
 });
 panel.addEventListener('pointermove',e=>{
  if(!kayNotifSwipe||kayNotifSwipe.id!==e.pointerId)return;
  const dx=e.clientX-kayNotifSwipe.x,dy=e.clientY-kayNotifSwipe.y;
  if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy))kayNotifSwipe.card.style.transform='translateX('+dx+'px)';
 });
 const finish=e=>{
  if(!kayNotifSwipe||kayNotifSwipe.id!==e.pointerId)return;
  const swipe=kayNotifSwipe;kayNotifSwipe=null;
  const dx=e.clientX-swipe.x;
  swipe.card.style.transform='';
  if(Math.abs(dx)>76){swipe.card.dataset.kaySwiped='1';window.KaySession?.dismiss(swipe.card.dataset.notifid);renderNotifications();}
 };
 panel.addEventListener('pointerup',finish);
 panel.addEventListener('pointercancel',finish);
 document.getElementById('lockNotifPreview')?.addEventListener('click',e=>{
  const card=e.target.closest('[data-kay-lock-notif]');
  if(!card)return;
  e.stopPropagation();
  const note=notifications.find(n=>n.id===card.dataset.kayLockNotif);
  if(note)window.kayLockTarget=note.action;
  startUnlock();
 });
 let edge=null;
 phone.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||State.locked)return;
  const rect=phone.getBoundingClientRect();
  if(e.clientY-rect.top<=34)edge={id:e.pointerId,y:e.clientY};
 },true);
 phone.addEventListener('pointerup',e=>{
  if(!edge||edge.id!==e.pointerId)return;
  const dy=e.clientY-edge.y;edge=null;
  if(dy>64&&!document.querySelector('.account-gate.open,.onboarding.open,.passcode-overlay.open,.notif-center.open'))openNotif();
 },true);
 phone.addEventListener('pointercancel',()=>{edge=null;},true);
})();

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
  if(note.silenced||document.body.dataset.focus==='work'||State.locked)return;
  const banner=document.getElementById('notifBanner');
  if(!banner)return;
  kayBannerId=note.id;
  document.getElementById('bannerIcon').textContent=note.icon||'•';
  document.getElementById('bannerApp').textContent=note.app;
  document.getElementById('bannerTitle').textContent=note.title;
  document.getElementById('bannerMsg').textContent=note.body;
  banner.classList.add('show');
  haptic('light');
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
