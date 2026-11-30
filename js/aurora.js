/* Aurora shell: one local preference layer; no cloud writes. */
(function () {
  'use strict';
  const $=id=>document.getElementById(id);
  const phone=$('phone');
  const read=(key,fallback)=>{try{return localStorage.getItem(key)||fallback;}catch(_){return fallback;}};
  const write=(key,value)=>{try{localStorage.setItem(key,value);}catch(_){}};
  const shapes={
    phone:'<path d="M7 3H4a1 1 0 0 0-1 1c0 9.4 7.6 17 17 17a1 1 0 0 0 1-1v-3l-5-2-2 2a14 14 0 0 1-7-7l2-2z"/>',
    messages:'<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l2-4a8.5 8.5 0 1 1 15-4.5Z"/><path d="M8 11h.01M12 11h.01M16 11h.01" stroke-width="3"/>',
    safari:'<circle cx="12" cy="12" r="9"/><path d="m16 8-3 6-5 2 2-5z"/>',
    music:'<path d="M9 18V5l11-2v13M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="17" cy="16" rx="3" ry="2"/>',
    notes:'<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    camera:'<rect x="3" y="6" width="18" height="15" rx="3"/><circle cx="12" cy="13" r="4"/><path d="m8 6 2-3h4l2 3"/>',
    photos:'<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="9" cy="8" r="2"/><path d="m3 18 6-6 4 4 3-3 5 5"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4M17 3v4M3 10h18M8 14h3M14 14h2M8 17h3"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    weather:'<path d="M12 3v2M4 11H2m3-6 2 2m10-2-2 2"/><circle cx="11" cy="10" r="5"/><path d="M7 19h11a4 4 0 1 0-1-8 6 6 0 0 0-10 8Z"/>',
    settings:'<circle cx="12" cy="12" r="3"/><path d="m9 3-1 3-3 1-2 3 2 2-1 3 3 3 3-1 2 3 3-1 1-3 3-1 2-3-2-2 1-3-3-3-3 1-2-3z"/>',
    files:'<path d="M3 7a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    reminders:'<path d="m3 6 2 2 3-4m2 3h11M3 13l2 2 3-4m2 3h11M3 20l2 2 3-4m2 3h11"/>',
    calculator:'<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M8 6h8M8 10h1m6 0h1m-8 4h1m6 0h1m-8 4h1m6 0h1"/>',
    space:'<path d="M12 2v20M2 12h20M5 5l14 14M19 5 5 19"/>',
    maps:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16"/>',
    kaybook:'<rect x="4" y="3" width="16" height="18" rx="4"/><path d="M9 7v10m0-5 6-5m-6 5 6 5"/>',
    kaychat:'<path d="M21 11a8 8 0 0 1-8 8H4l2-4a8 8 0 1 1 15-4Z"/><path d="m8 12 3 3 5-6"/>',
    kaytok:'<path d="M12 3v12a4 4 0 1 1-4-4m4-8c1 5 4 6 8 6"/><path d="M18 3v2"/>',
    kaytube:'<rect x="3" y="5" width="18" height="14" rx="5"/><path d="m10 9 5 3-5 3z"/>',
    kaygram:'<rect x="3" y="3" width="18" height="18" rx="6"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01" stroke-width="3"/>',
    kaypay:'<rect x="3" y="5" width="18" height="14" rx="4"/><path d="M3 10h18m-13 4h4m3 0h2"/>',
    voicememos:'<path d="M3 11v2m3-5v8m3-12v16m3-14v12m3-9v6m3-9v12m3-7v2"/>',
    store:'<path d="M4 8h16l1 13H3zM8 8V6a4 4 0 0 1 8 0v2"/>',
    health:'<path d="M12 21 4 13C-1 8 6 1 12 7c6-6 13 1 8 6z"/><path d="M5 12h4l2-3 2 6 2-3h4"/>',
    stocks:'<path d="M3 3v18h18M6 16l5-6 4 3 6-8m-5 0h5v5"/>',
    assistant:'<path d="M12 2 14.5 9.5 22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>',
    widgetflow:'<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M7 8l3 8 2-5 2 5 3-8"/>',
    studio:'<path d="m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16"/>',
    games:'<path d="M7 8h10c2 0 3 2 4 7s-2 6-5 2H8c-3 4-6 3-5-2s2-7 4-7Z"/><path d="M7 11v5m-2.5-2.5h5M16 12h.01m3 3h.01" />'
  };
  if(window.KayExperience){
    const fallback=KayExperience.glyph;
    KayExperience.glyph=app=>shapes[app.id]?'<span class="kay-app-glyph" aria-hidden="true"><svg viewBox="0 0 24 24">'+shapes[app.id]+'</svg></span>':fallback(app);
  }
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.dataset.kayMotion==='off';
  const looks=['aurora','ocean','ember'];
  function setLook(look){
    if(!looks.includes(look))look='aurora';
    document.body.dataset.kayLook=look;
    write('kayos_aurora_look',look);
    phone.querySelectorAll('[data-orbit-look]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.orbitLook===look)));
  }
  function setMotion(mode){
    document.body.dataset.kayMotion=mode==='off'?'off':'auto';
    write('kayos_aurora_motion',document.body.dataset.kayMotion);
    const button=$('kayMotionToggle');
    if(button){button.textContent=mode==='off'?'Motion: off':'Motion: automatic';button.setAttribute('aria-pressed',String(mode==='off'));}
  }
  function setOption(key,value,choices){
    if(!choices.includes(value))value=choices[0];
    document.body.dataset[key]=value;write('kayos_'+key,value);
    panel.querySelectorAll('[data-custom="'+key+'"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===value)));
  }
  function setWorkspace(mode){
    document.body.dataset.kayWorkspace=mode==='wide'?'wide':'phone';
    write('kayos_workspace',document.body.dataset.kayWorkspace);
    const b=$('kayWorkspaceToggle');if(b){b.textContent=mode==='wide'?'Desktop: workspace':'Desktop: phone';b.setAttribute('aria-pressed',String(mode==='wide'));}
  }
  let lastFocus=null;
  const panel=document.createElement('div');
  panel.className='kay-orbit';panel.id='kayOrbit';panel.setAttribute('inert','');panel.setAttribute('aria-hidden','true');
  panel.innerHTML='<section class="kay-orbit-panel" role="dialog" aria-modal="true" aria-labelledby="kayOrbitTitle"><header class="kay-orbit-top"><div><small>KAY OS 4 / AURORA</small><h2 id="kayOrbitTitle">Quick controls</h2></div><button type="button" data-orbit-action="close" aria-label="Close quick controls">×</button></header><div class="kay-orbit-actions"><button type="button" data-orbit-action="home">Home</button><button type="button" data-orbit-action="recent">Recent apps</button><button type="button" data-orbit-action="search">Search</button><button type="button" data-orbit-action="control">Control center</button><button type="button" data-orbit-action="space">Kay Space</button><button type="button" data-orbit-action="studio">Kay Studio</button><button type="button" data-orbit-action="lock">Lock</button></div><small>Appearance · choose your palette</small><div class="kay-orbit-looks"><button type="button" data-orbit-look="aurora">Aurora</button><button type="button" data-orbit-look="ocean">Ocean</button><button type="button" data-orbit-look="ember">Ember</button></div><small>Icon finish</small><div class="kay-orbit-looks"><button type="button" data-custom="kayIcons" data-value="glass">Glass</button><button type="button" data-custom="kayIcons" data-value="solid">Solid</button><button type="button" data-custom="kayIcons" data-value="mono">Mono</button></div><small>Home layout</small><div class="kay-orbit-looks"><button type="button" data-custom="kayDensity" data-value="balanced">Balanced</button><button type="button" data-custom="kayDensity" data-value="compact">Compact</button><button type="button" data-custom="kayDensity" data-value="large">Large</button></div><small>Wallpaper finish</small><div class="kay-orbit-looks"><button type="button" data-custom="kayBackdrop" data-value="prism">Prism</button><button type="button" data-custom="kayBackdrop" data-value="mesh">Mesh</button><button type="button" data-custom="kayBackdrop" data-value="plain">Original</button></div><small>Lock clock</small><div class="kay-orbit-looks"><button type="button" data-custom="kayClock" data-value="bold">Bold</button><button type="button" data-custom="kayClock" data-value="thin">Thin</button><button type="button" data-custom="kayClock" data-value="mono">Mono</button></div><button type="button" id="kayMotionToggle" data-orbit-action="motion"></button> <button type="button" id="kayWorkspaceToggle" data-orbit-action="workspace"></button></section>';
  phone.append(panel);
  function close(restore=true){
    panel.classList.remove('open');panel.setAttribute('inert','');panel.setAttribute('aria-hidden','true');
    if(restore&&lastFocus?.isConnected)lastFocus.focus({preventScroll:true});
    lastFocus=null;
  }
  function open(){
    if(State.locked||$('accountGate').classList.contains('open')||$('onboarding').classList.contains('open'))return;
    lastFocus=document.activeElement;panel.classList.add('open');panel.removeAttribute('inert');panel.setAttribute('aria-hidden','false');
    panel.querySelector('button').focus({preventScroll:true});
  }
  const nav=document.createElement('nav');nav.className='kay-system-nav';nav.setAttribute('aria-label','Kay system navigation');
  nav.innerHTML='<button type="button" data-system="home" aria-label="Home"><svg viewBox="0 0 24 24"><path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/></svg></button><button type="button" data-system="recent" aria-label="Recent apps"><svg viewBox="0 0 24 24"><rect x="5" y="5" width="12" height="14" rx="3"/><path d="M20 8v8"/></svg></button><button type="button" data-system="orbit" aria-label="Customize Kay"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><ellipse cx="12" cy="12" rx="10" ry="7" transform="rotate(-35 12 12)"/></svg></button>';
  phone.append(nav);
  nav.addEventListener('click',e=>{const action=e.target.closest('[data-system]')?.dataset.system;if(!action||State.locked)return;if(action==='home')goHome();if(action==='recent')openSwitcher();if(action==='orbit')open();});
  function syncNavigation(){nav.hidden=State.locked||$('accountGate').classList.contains('open')||$('onboarding').classList.contains('open');}
  const button=document.createElement('button');button.type='button';button.className='kay-orbit-launch';button.textContent='Customize';button.setAttribute('aria-label','Open quick controls');button.addEventListener('click',open);
  function mount(){
    syncNavigation();
    const header=phone.querySelector('.kay-home-top');if(header&&!header.contains(button))header.append(button);
    const time=$('lockTime'),date=$('lockDate');
    const now=new Date(),t=now.toLocaleTimeString([],{hour:'numeric',minute:'2-digit',hour12:false}),d=now.toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'});
    if(time&&time.textContent!==t)time.textContent=t;
    if(date&&date.textContent!==d)date.textContent=d;
  }
  setLook(read('kayos_aurora_look','aurora'));setMotion(read('kayos_aurora_motion','auto'));setWorkspace(read('kayos_workspace','wide'));
  const options={kayIcons:['glass','solid','mono'],kayDensity:['balanced','compact','large'],kayBackdrop:['prism','mesh','plain'],kayClock:['bold','thin','mono']};
  Object.entries(options).forEach(([key,values])=>setOption(key,read('kayos_'+key,values[0]),values));
  panel.addEventListener('click',e=>{
    if(e.target===panel){close();return;}
    const custom=e.target.closest('[data-custom]');if(custom&&options[custom.dataset.custom]){setOption(custom.dataset.custom,custom.dataset.value,options[custom.dataset.custom]);return;}
    const look=e.target.closest('[data-orbit-look]');if(look){setLook(look.dataset.orbitLook);return;}
    const action=e.target.closest('[data-orbit-action]')?.dataset.orbitAction;if(!action)return;
    if(action==='workspace'){setWorkspace(document.body.dataset.kayWorkspace==='wide'?'phone':'wide');return;}
    if(action==='motion'){setMotion(document.body.dataset.kayMotion==='off'?'auto':'off');return;}
    if(action==='close'){close();return;}
    close(false);if(State.locked)return;
    if(action==='home')goHome();
    else if(action==='recent')openSwitcher();
    else if(action==='search')openSpotlight();
    else if(action==='control')openCC();
    else if(action==='space')openApp('space');
    else if(action==='studio')openApp('studio');
    else if(action==='lock')lockPhone();
  });
  document.addEventListener('keydown',e=>{
    if(panel.classList.contains('open')){
      if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}
      else if(e.key==='Tab'){
        const buttons=[...panel.querySelectorAll('button')];const first=buttons[0],last=buttons[buttons.length-1];
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
      }else if(e.key!=='Enter'&&e.key!==' '){e.stopImmediatePropagation();}
    }else if(e.key==='o'&&(e.ctrlKey||e.metaKey)&&e.shiftKey){e.preventDefault();open();}
    else if((e.key==='Enter'||e.key===' ')&&e.target.matches('.app-item,.page-dot,#faceIdContainer,.app-view-back')){
      e.preventDefault();e.stopImmediatePropagation();e.target.click();
    }
  },true);
  function accessible(){
    phone.querySelectorAll('.app-item[data-appid],.page-dot,#faceIdContainer,.app-view-back').forEach(el=>{
      const screen=el.closest('.screen,.app-view');
      el.tabIndex=screen&&!screen.matches('.active,.open')?-1:0;el.setAttribute('role','button');
      const app=el.dataset.appid&&installedApps.concat(storeApps).find(a=>a.id===el.dataset.appid);
      if(app)el.setAttribute('aria-label',app.name);
      if(el.matches('.page-dot')){el.setAttribute('aria-label','Home page '+(Number(el.dataset.page)+1));el.setAttribute('aria-current',el.classList.contains('active')?'page':'false');}
      if(el.id==='faceIdContainer')el.setAttribute('aria-label','Enter device passcode');
      if(el.matches('.app-view-back'))el.setAttribute('aria-label','Back');
    });
  }
  let queued=false;
  new MutationObserver(records=>{
    if(!records.some(r=>r.type==='childList'||r.target.matches('.screen,.app-view,.page-dot,#accountGate,#onboarding')))return;
    if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;mount();accessible();});
  }).observe(phone,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
  mount();accessible();setInterval(mount,15000);
  phone.addEventListener('click',e=>{
    const item=e.target.closest('.app-item[data-appid]');
    if(!item||State.locked)return;
    const r=item.getBoundingClientRect(),p=phone.getBoundingClientRect();
    phone.style.setProperty('--kay-origin',Math.max(0,Math.min(100,(r.left+r.width/2-p.left)/p.width*100))+'% '+Math.max(0,Math.min(100,(r.top+r.height/2-p.top)/p.height*100))+'%');
  },true);
  phone.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||reduced())return;
    const r=phone.getBoundingClientRect();
    phone.style.setProperty('--kay-x',((e.clientX-r.left)/r.width-.5)*12+'px');
    phone.style.setProperty('--kay-y',((e.clientY-r.top)/r.height-.5)*12+'px');
  });
  phone.addEventListener('pointerleave',()=>{phone.style.removeProperty('--kay-x');phone.style.removeProperty('--kay-y');});
  const originalLock=window.lockPhone;
  window.lockPhone=function(){close(false);return originalLock.apply(this,arguments);};
})();
