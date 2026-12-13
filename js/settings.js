function kaySettingsIcon(action){
 const paths={
 wifi:'<path d="M3 8a14 14 0 0 1 18 0M6 12a9 9 0 0 1 12 0m-9 4a4 4 0 0 1 6 0m-3 4h.01"/>',
 bluetooth:'<path d="M12 2v20l7-6L5 5m7-3 7 6L5 19"/>',cellular:'<path d="M4 20v-4m5 4v-8m5 8V8m5 12V4"/>',hotspot:'<circle cx="12" cy="12" r="3"/><path d="M7 7a7 7 0 0 0 0 10M17 7a7 7 0 0 1 0 10M4 4a11 11 0 0 0 0 16M20 4a11 11 0 0 1 0 16"/>',
 airplane:'<path d="m3 13 7-3V4a2 2 0 0 1 4 0v6l7 3v2l-7-1v4l3 2v1l-5-1-5 1v-1l3-2v-4l-7 1z"/>',vpn:'<path d="m12 3 8 3v6c0 5-5 8-8 9-3-1-8-4-8-9V6zM9 12l2 2 4-4"/>',
 display:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>',darkmode:'<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11z"/>',
 notifications:'<path d="M6 9a6 6 0 0 1 12 0v5l2 3H4l2-3zm4 11h4"/>',sounds:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',haptics:'<rect x="8" y="3" width="8" height="18" rx="2"/><path d="M3 8v8m18-8v8"/>',aod:'<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.5"/>',
 changepasscode:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',faceid:'<circle cx="12" cy="8" r="3"/><path d="M5 20v-2a7 7 0 0 1 14 0v2"/>',privacy:'<path d="m12 3 8 3v6c0 5-5 8-8 9-3-1-8-4-8-9V6zM9 12l2 2 4-4"/>',location:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0z"/><circle cx="12" cy="10" r="2"/>',passwords:'<circle cx="8" cy="9" r="4"/><path d="m11 12 9 9m-4-4 3-3m-6 0 3-3"/>',tracking:'<circle cx="12" cy="12" r="8"/><path d="m6 6 12 12"/>',
 homescreen:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',bootscreen:'<path d="M12 3v18m-9-9h18M6 6l12 12M18 6 6 18"/>',spotlight_settings:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',messages_settings:'<path d="M21 11a8 8 0 0 1-8 8H4l2-4a8 8 0 1 1 15-4z"/>',camera_settings:'<rect x="3" y="6" width="18" height="15" rx="3"/><circle cx="12" cy="13" r="4"/><path d="m8 6 2-3h4l2 3"/>',maps_settings:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16"/>',safari_settings:'<circle cx="12" cy="12" r="9"/><path d="m16 8-3 6-5 2 2-5z"/>',music_settings:'<path d="M9 18V5l11-2v13M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="17" cy="16" rx="3" ry="2"/>',
 modes:'<path d="M3 6h18M3 12h18M3 18h18"/><circle cx="8" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',linkwindows:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>',securefolder:'<path d="M3 7h7l2 3h9v10H3z"/><path d="M15 13v4"/>',wellbeing:'<path d="M4 20v-5m5 5V9m5 11V5m5 15V2"/>',edgepanels:'<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M16 8v8"/>',smarthome:'<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',
 battery:'<rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21 10v4M6 10h8"/>',storage:'<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M6 7.5h.01M6 16.5h.01"/>',icloud:'<path d="M6 18h12a4 4 0 1 0-1-8A6 6 0 0 0 6 9a4.5 4.5 0 0 0 0 9z"/>',accessibility:'<circle cx="12" cy="4" r="2"/><path d="M4 9l8 2 8-2m-8 2v5m0 0-5 5m5-5 5 5"/>',language:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18z"/>',keyboard:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M6 9h2m3 0h2m3 0h2M6 13h2m3 0h2m3 0h2M8 16h8"/>',update:'<path d="M20 8a8 8 0 1 0 0 8M20 3v5h-5"/>',about:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',cleardata:'<path d="M4 6h16M9 6V3h6v3M7 6l1 15h8l1-15M10 10v7m4-7v7"/>',reset:'<path d="M20 8a8 8 0 1 0 0 8M20 3v5h-5"/>'
 };
 return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(paths[action]||paths.about)+'</svg>';
}
function openPasscodeChange() {
  let step = 1;
  let newCode = '';
  let currentInput = '';

  const overlay = document.createElement('div');
  overlay.id = 'pcChangeOverlay';
  overlay.style.cssText = 'position:absolute;inset:0;background:rgba(0,0,0,0.97);z-index:3000;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;';

  const stepLabels = ['Enter Current Passcode', 'Enter New Passcode', 'Confirm New Passcode'];
  const stepSubs   = ['Verify your identity', 'Choose a 6-digit code', 'Re-enter to confirm'];

  function getDots() {
    return [0,1,2,3,4,5].map(i =>
      '<div style="width:14px;height:14px;border-radius:50%;border:2px solid #fff;background:' +
      (i < currentInput.length ? '#fff' : 'transparent') + ';transition:background 0.15s;"></div>'
    ).join('');
  }

  function render(shake) {
    overlay.innerHTML =
      '<div style="font-size:20px;font-weight:700;color:#fff;margin-bottom:8px;">' + stepLabels[step-1] + '</div>' +
      '<div style="font-size:13px;color:rgba(255,255,255,0.5);margin-bottom:32px;">' + stepSubs[step-1] + '</div>' +
      '<div id="pcChangeDots" style="display:flex;gap:14px;margin-bottom:40px;">' + getDots() + '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;">' +
        [['1',''],['2','ABC'],['3','DEF'],
         ['4','GHI'],['5','JKL'],['6','MNO'],
         ['7','PQRS'],['8','TUV'],['9','WXYZ'],
         ['',''], ['0','+'], ['⌫','']
        ].map(([n,l]) =>
          n ? '<div data-pcchangekey="' + n + '" style="width:74px;height:74px;border-radius:50%;background:rgba(255,255,255,0.1);display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;border:1px solid rgba(255,255,255,0.08);">' +
              '<div style="font-size:28px;font-weight:300;color:#fff;">' + n + '</div>' +
              (l ? '<div style="font-size:9px;color:rgba(255,255,255,0.4);letter-spacing:1px;">' + l + '</div>' : '') +
            '</div>'
          : '<div></div>'
        ).join('') +
      '</div>' +
      '<div id="pcChangeCancelBtn" style="margin-top:28px;font-size:16px;color:var(--ios-blue);cursor:pointer;padding:10px 30px;">Cancel</div>';

    if (shake) {
      overlay.style.animation = 'none';
      overlay.offsetHeight;
      overlay.style.animation = 'shakePasscode 0.45s ease-in-out';
    }

    // Bind cancel
    overlay.querySelector('#pcChangeCancelBtn').onclick = function() { overlay.remove(); };

    // Bind keys
    overlay.querySelectorAll('[data-pcchangekey]').forEach(function(el) {
      el.addEventListener('click', function() {
        const k = el.dataset.pcchangekey;
        handlePCKey(k);
      });
    });
  }

  function updateDots() {
    const dotsEl = overlay.querySelector('#pcChangeDots');
    if (dotsEl) dotsEl.innerHTML = getDots();
  }

  function handlePCKey(k) {
    if (k === '⌫') {
      currentInput = currentInput.slice(0, -1);
      updateDots();
      haptic('light');
      return;
    }
    if (currentInput.length >= 6) return;
    currentInput += k;
    updateDots();
    haptic('light');

    if (currentInput.length === 6) {
      setTimeout(function() {
        if (step === 1) {
          if (currentInput !== PASSCODE) {
            currentInput = '';
            render(true);
            showToast('❌', 'Wrong passcode');
            return;
          }
          step = 2; currentInput = ''; render(false);
        } else if (step === 2) {
          newCode = currentInput; currentInput = ''; step = 3; render(false);
        } else {
          if (currentInput !== newCode) {
            currentInput = ''; step = 2; newCode = ''; render(true);
            showToast('❌', 'Codes do not match — try again');
            return;
          }
          PASSCODE = currentInput;
          localStorage.setItem('kayv3_passcode', PASSCODE);
          overlay.remove();
          showToast('✅', 'Passcode changed!');
        }
      }, 120);
    }
  }

  document.getElementById('phone').appendChild(overlay);
  render(false);
}


Apps.settings = {
  open: function() {
    if(!window.requireKayAccount?.())return;
    const old = document.getElementById('view-settings');
    if (old) old.remove();
    const view = getOrCreateView('settings', 'Settings', Settings.mainHTML());
    setTimeout(function() { view.classList.add('open'); }, 10);
    State.currentApp = 'settings';
    if(Supa.getUser())Supa.getAccount().then(account=>{const label=view.querySelector('#kaySettingsIdentity');if(label&&view.isConnected)label.textContent=account?.kay_id||'Kay ID';}).catch(()=>{});
  },
  close: function() {
    const v = document.getElementById('view-settings');
    if (v) v.classList.remove('open');
    State.currentApp = null;
  }
};

const Settings = {

  row: function(icon, bg, label, right, action, toggle) {
    const rightHTML = toggle
      ? '<div class="toggle-switch ' + (localStorage.getItem(toggle) === 'true' ? 'on' : '') + '" data-togglekey="' + toggle + '"><div class="toggle-thumb"></div></div>'
      : '<div style="display:flex;align-items:center;gap:6px;"><span class="settings-value">' + (right||'') + '</span><span class="settings-arrow">›</span></div>';
    return '<div class="settings-row" data-settingaction="' + (action||'') + '">' +
      '<div class="settings-icon kay-settings-icon">' + kaySettingsIcon(action) + '</div>' +
      '<span class="settings-label">' + label + '</span>' +
      rightHTML +
    '</div>';
  },

  kayToggleRow: function(label, sub, key) {
    const on = localStorage.getItem(key) !== 'false';
    return '<div class="settings-row"><div style="flex:1;"><span class="settings-label">' + label + '</span><div style="font-size:12px;color:var(--ios-text-secondary);">' + sub + '</div></div>' +
      '<div class="toggle-switch ' + (on ? 'on' : '') + '" data-togglekey="' + key + '" role="switch" aria-checked="' + on + '" aria-label="' + label + '"><div class="toggle-thumb"></div></div></div>';
  },

  section: function(title, rows) {
    return '<div class="settings-section">' +
      (title ? '<div class="settings-section-title">' + title + '</div>' : '') +
      '<div class="settings-card">' + rows.join('') + '</div>' +
    '</div>';
  },

  mainHTML: function(){
    const R=(label,right,action)=>Settings.row('','',label,right,action);
    const S=Settings.section.bind(Settings);
    return '<div class="utility-shell"><header class="utility-card kay-cloud-hero"><small>KAY / SYSTEM</small><h2>Settings</h2><span>Manage your workspace, account and privacy.</span></header><div class="utility-card" data-settingaction="profile"><b id="kaySettingsIdentity">Kay ID</b><span>Account and sign out</span></div><label class="kay-field"><span>Find a setting</span><input id="settingsSearch" type="search" placeholder="Search settings"></label></div>'+
    S('Personalization',[R('Display & brightness','','display'),R('Home screen','','homescreen'),R('Themes and motion','','customize'),R('App activity','','wellbeing')])+
    S('Privacy & device',[R('App permissions','','privacy'),R('Change local passcode','','changepasscode'),R('Lock workspace','','lockphone'),R('Connection',navigator.onLine?'Online':'Offline','wifi'),R('Kay Sync',typeof Supa!=='undefined'&&Supa.sync?(Supa.sync.status().pending+Supa.sync.status().statePending?String(Supa.sync.status().pending+Supa.sync.status().statePending)+' waiting':navigator.onLine?'Synced':'Offline'):'','kaysync'),R('Local storage','','storage')])+
    S('Applications',[R('Kay Browser','','safari_settings'),R('Private cloud files','','icloud'),R('Notifications','','notifications')])+
    S('Sound & voice',[Settings.kayToggleRow('Haptics','Vibration feedback in KayPhone','kayv3_haptics'),Settings.kayToggleRow('Kay AI voice','Spoken assistant replies','kayv3_ai_speech')])+
    S('System',[R('About KayPhone','','about'),R('Erase local data','','cleardata')]);
  },

};

function kayNotifSwitch(label,sub,on,attr){
 return '<div class="settings-row"><div style="flex:1;"><span class="settings-label">'+label+'</span><div style="font-size:12px;color:var(--ios-text-secondary);">'+sub+'</div></div>'+
  '<button type="button" class="toggle-switch '+(on?'on':'')+'" '+attr+' role="switch" aria-checked="'+on+'" aria-label="'+label+'"><span class="toggle-thumb"></span></button></div>';
}
function kayNotifSettings(){
 const prefs=KaySession.prefs();
 const senders=[['kaychat','KayChat','Direct messages'],['reminders','Reminders','Due and overdue tasks'],['calendar','Calendar','Events starting soon'],['clock','Clock','Finished timers'],['space','Kay Space','Finished focus sessions']];
 const rows=senders.map(([id,name,sub])=>{
  const app=installedApps.find(a=>a.id===id);
  return kayNotifSwitch(name,sub,!prefs.muted[id],'data-kay-notif-app="'+id+'"');
 }).join('');
 openSubPage('Notifications',
  '<div class="utility-shell">'+
  '<div class="utility-card"><b>'+(KaySession.unread()?KaySession.unread()+' unread':'All caught up')+'</b><span>Banners, badges and the lock screen follow these choices. Silenced items still land in the centre.</span><button type="button" data-kay-notif-open>Open notification centre</button></div>'+
  '<div class="settings-section"><div class="settings-section-title">Quiet hours</div><div class="settings-card">'+
  kayNotifSwitch('Quiet hours','No banners or vibration during these hours',prefs.quiet.on,'data-kay-notif-quiet')+
  '<label class="kay-field"><span>Starts</span><input type="time" data-kay-notif-start value="'+prefs.quiet.start+'"></label>'+
  '<label class="kay-field"><span>Ends</span><input type="time" data-kay-notif-end value="'+prefs.quiet.end+'"></label>'+
  '</div></div>'+
  '<div class="settings-section"><div class="settings-section-title">Lock screen</div><div class="settings-card">'+
  kayNotifSwitch('Show message preview','Off hides notification text until you unlock',prefs.lockPreview,'data-kay-notif-preview')+
  '</div></div>'+
  '<div class="settings-section"><div class="settings-section-title">Apps</div><div class="settings-card">'+rows+'</div></div>'+
  '</div>','Settings');
}

document.addEventListener('click', function(e) {
  const row = e.target.closest('[data-settingaction]');
  if (!row) return;
  if (e.target.closest('.toggle-switch')) return;
  const action = row.dataset.settingaction;
  if (!action) return;
  e.stopPropagation();

  if(action==='display'){
    openSubPage('Display & brightness','<div class="utility-shell"><div class="utility-card"><b>Workspace brightness</b><span>Dims KayPhone only, not your actual display.</span><label class="kay-field"><span>Brightness</span><input type="range" min="40" max="100" data-kay-brightness></label></div><div class="utility-card"><b>Motion and themes</b><span>Use Customize on Home to adjust icon sizes, colors, wallpapers and motion.</span></div></div>','Settings');
    const input=document.querySelector('[data-kay-brightness]');input.value=localStorage.getItem('kay_brightness_v1')||'100';input.oninput=()=>{localStorage.setItem('kay_brightness_v1',input.value);document.getElementById('phone').style.filter='brightness('+Number(input.value)/100+')';};return;
  }
  if(action==='homescreen'){goHome();document.querySelector('.kay-orbit-launch')?.click();return;}
  if(action==='privacy'){KayCapabilities.privacy();return;}
  if(action==='wellbeing'){KayCapabilities.wellbeing();return;}
  if(action==='customize'){goHome();document.querySelector('.kay-orbit-launch')?.click();return;}
  const simple=(title,body)=>openSubPage(title,'<div class="utility-shell"><div class="utility-card"><b>'+title+'</b><span>'+body+'</span></div></div>','Settings');
  if(action==='kaysync'){
    const draw=()=>{
      const st=Supa.sync.status();
      const when=st.lastSync?new Date(st.lastSync).toLocaleString():'Not yet on this device';
      const waiting=st.pending+st.statePending;
      const state=st.stateReady===false?'Device settings sync needs the kay-sync.sql migration. Notes, reminders and calendar still sync.':st.stateReady?'Wallpaper, home layout, Kay Space, bookmarks and preferences follow your Kay ID.':'Checking device settings sync…';
      openSubPage('Kay Sync','<div class="utility-shell"><div class="utility-card"><b>'+(st.online?(waiting?waiting+' change'+(waiting===1?'':'s')+' waiting to sync':'Everything synced'):'Offline · changes queue on this device')+'</b><span>Last synced: '+when+'</span><span>'+state+'</span><button type="button" data-kay-sync-now>Sync now</button></div><div class="utility-card"><b>Synced to your Kay ID</b><span>Notes, reminders, calendar, files and photos, plus device settings above. Offline edits queue per account and replay on reconnect. Newer cloud changes win over stale edits.</span></div><div class="utility-card"><b>On this device only</b><span>Music library, Studio drafts, voice recordings in progress and the local passcode never leave this device.</span></div></div>','Settings');
      const button=document.querySelector('[data-kay-sync-now]');
      if(button)button.onclick=async()=>{button.disabled=true;button.textContent='Syncing…';await Supa.sync.flush();Supa.sync.start();setTimeout(draw,350);};
    };
    draw();Supa.sync.flush().then(()=>setTimeout(draw,60));return;
  }
  if(action==='wifi'){simple('Connection',navigator.onLine?'Browser reports an active network connection. Manage Wi-Fi, mobile data and Bluetooth in your real device settings.':'Browser reports that it is offline.');return;}
  if(action==='icloud'){openApp('files');return;}
  if(action==='safari_settings'){openApp('safari');return;}
  if(action==='notifications'){kayNotifSettings();return;}
  if(action==='storage'){
    openSubPage('Local storage','<div class="utility-shell"><div class="utility-card"><b>Browser storage</b><span data-kay-storage>Measuring…</span></div><div class="utility-note">Browser-wide storage estimate for this site, not your device disk or Supabase quota.</div></div>','Settings');
    const node=document.querySelector('[data-kay-storage]');if(navigator.storage?.estimate)navigator.storage.estimate().then(v=>{if(node)node.textContent=(v.usage/1048576).toFixed(2)+' MB used of approximately '+(v.quota/1048576).toFixed(0)+' MB available';}).catch(()=>{if(node)node.textContent='Estimate unavailable';});else if(node)node.textContent='Estimate unavailable';return;
  }
  if(action==='about'){simple('KayPhone OS','Kay OS 4 · Browser workspace. Hardware controls, native apps and biometric authentication are not provided by this web app.');return;}
  if(action==='cleardata'){if(confirm('Erase locally stored KayPhone data and sign out? Cloud records remain in your account.')){Supa.signOutKay().finally(async()=>{for(const key of Object.keys(localStorage))if(/^(kay|sb-)/i.test(key))localStorage.removeItem(key);try{await KayMusic.erase();}catch{alert('Music storage could not be erased. Close other KayPhone tabs and clear browser site data.');}try{indexedDB.deleteDatabase('KayPhoneApps');}catch{}location.reload();});}return;}
  switch(action) {
    case 'profile': openKayAccountSettings(); break;
    case 'changepasscode': openPasscodeChange(); break;
    case 'lockphone': lockPhone(); safeCloseView('settings'); break;
  }
});

document.addEventListener('input', function(e) {
  if (e.target.id !== 'settingsSearch') return;
  const query = e.target.value.trim().toLowerCase();
  document.querySelectorAll('#view-settings .settings-section').forEach(function(section) {
    const haystack = section.textContent.toLowerCase();
    section.classList.toggle('is-filtered-out', !!query && !haystack.includes(query));
  });
});

document.addEventListener('click', function(e) {
  if(e.target.closest('[data-kay-notif-open]')){openNotif();return;}
  const quiet=e.target.closest('[data-kay-notif-quiet]');
  const preview=e.target.closest('[data-kay-notif-preview]');
  const app=e.target.closest('[data-kay-notif-app]');
  const flip=(node,on)=>{node.classList.toggle('on',on);node.setAttribute('aria-checked',String(on));haptic('light');};
  if(quiet){const prefs=KaySession.prefs();const on=!prefs.quiet.on;KaySession.setPrefs({quiet:{on}});flip(quiet,on);return;}
  if(preview){const prefs=KaySession.prefs();const on=!prefs.lockPreview;KaySession.setPrefs({lockPreview:on});flip(preview,on);return;}
  if(app){
   const prefs=KaySession.prefs(),id=app.dataset.kayNotifApp,on=!!prefs.muted[id];
   const muted={...prefs.muted};if(on)delete muted[id];else muted[id]=true;
   KaySession.setPrefs({muted});flip(app,on);return;
  }
});
document.addEventListener('input', function(e) {
  if(e.target.matches('[data-kay-notif-start]'))KaySession.setPrefs({quiet:{start:e.target.value}});
  if(e.target.matches('[data-kay-notif-end]'))KaySession.setPrefs({quiet:{end:e.target.value}});
});
