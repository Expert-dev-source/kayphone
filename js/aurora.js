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
  function setWorkspace(mode){
    document.body.dataset.kayWorkspace=mode==='wide'?'wide':'phone';
    write('kayos_workspace',document.body.dataset.kayWorkspace);
    const b=$('kayWorkspaceToggle');if(b){b.textContent=mode==='wide'?'Desktop: workspace':'Desktop: phone';b.setAttribute('aria-pressed',String(mode==='wide'));}
  }
  let lastFocus=null;
  const panel=document.createElement('div');
  panel.className='kay-orbit';panel.id='kayOrbit';panel.setAttribute('inert','');panel.setAttribute('aria-hidden','true');
  panel.innerHTML='<section class="kay-orbit-panel" role="dialog" aria-modal="true" aria-labelledby="kayOrbitTitle"><header class="kay-orbit-top"><div><small>KAY OS 4 / AURORA</small><h2 id="kayOrbitTitle">Quick controls</h2></div><button type="button" data-orbit-action="close" aria-label="Close quick controls">×</button></header><div class="kay-orbit-actions"><button type="button" data-orbit-action="home">Home</button><button type="button" data-orbit-action="recent">Recent apps</button><button type="button" data-orbit-action="search">Search</button><button type="button" data-orbit-action="control">Control center</button><button type="button" data-orbit-action="space">Kay Space</button><button type="button" data-orbit-action="studio">Kay Studio</button><button type="button" data-orbit-action="lock">Lock</button></div><small>Appearance · changes the ambient accents</small><div class="kay-orbit-looks"><button type="button" data-orbit-look="aurora">Aurora</button><button type="button" data-orbit-look="ocean">Ocean</button><button type="button" data-orbit-look="ember">Ember</button></div><button type="button" id="kayMotionToggle" data-orbit-action="motion"></button> <button type="button" id="kayWorkspaceToggle" data-orbit-action="workspace"></button></section>';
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
  const button=document.createElement('button');button.type='button';button.className='kay-orbit-launch';button.textContent='✳ Orbit';button.setAttribute('aria-label','Open quick controls');button.addEventListener('click',open);
  function mount(){
    const header=phone.querySelector('.kay-home-top');if(header&&!header.contains(button))header.append(button);
    const time=$('lockTime'),date=$('lockDate');
    const now=new Date(),t=now.toLocaleTimeString([],{hour:'numeric',minute:'2-digit',hour12:false}),d=now.toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'});
    if(time&&time.textContent!==t)time.textContent=t;
    if(date&&date.textContent!==d)date.textContent=d;
  }
  setLook(read('kayos_aurora_look','aurora'));setMotion(read('kayos_aurora_motion','auto'));setWorkspace(read('kayos_workspace','wide'));
  panel.addEventListener('click',e=>{
    if(e.target===panel){close();return;}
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
    if(!records.some(r=>r.type==='childList'||r.target.matches('.screen,.app-view,.page-dot')))return;
    if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;mount();accessible();});
  }).observe(phone,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
  mount();accessible();setInterval(mount,15000);
  phone.addEventListener('click',e=>{
    const item=e.target.closest('.app-item[data-appid]');
    if(!item||State.locked)return;
    const r=item.getBoundingClientRect(),p=phone.getBoundingClientRect();
    phone.style.setProperty('--kay-origin',((r.left+r.width/2-p.left)/p.width*100)+'% '+((r.top+r.height/2-p.top)/p.height*100)+'%');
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
