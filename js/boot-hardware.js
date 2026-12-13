// ===== INIT =====
// ===================== BOOT SYSTEM =====================
let volumeLevel = 100;
let volumeTimeout = null;
let powerHoldTimer = null;
let powerMenuOpen = false;

function runBootSequence() {
  const boot = document.getElementById('bootScreen');
  try {
    if (boot && sessionStorage.getItem('kayos_booted')) { boot.style.display='none'; init(); return; }
    sessionStorage.setItem('kayos_booted','1');
  } catch (_) {}
  const logo = document.getElementById('bootLogo');
  const ring = document.getElementById('bootRing');
  const bg   = document.getElementById('bootBg');
  const word = document.getElementById('bootWordmark');
  const bar  = document.getElementById('bootBar');
  const prog = document.getElementById('bootProgress');
  if (!boot) return;

  loadBootCustomization();

  // Phase 1: bg glow
  setTimeout(function() { if(bg) bg.style.opacity = '1'; }, 100);

  // Phase 2: logo pops in
  setTimeout(function() {
    logo.style.opacity = '1';
    logo.style.transform = 'scale(1)';
    if(ring) ring.style.opacity = '1';
  }, 300);

  // Phase 3: wordmark slides up
  setTimeout(function() {
    word.style.opacity = '1';
    word.style.transform = 'translateY(0)';
  }, 500);

  // Phase 4: progress bar
  setTimeout(function() {
    bar.style.opacity = '1';
    setTimeout(function() { if(prog) prog.style.width = '100%'; }, 60);
  }, 680);

  // Phase 5: ring fades, logo settles
  setTimeout(function() {
    if(ring) ring.style.opacity = '0';
  }, 1000);

  // Phase 6: boot done - fade out
  setTimeout(function() {
    boot.style.transition = 'opacity 0.7s ease';
    boot.style.opacity = '0';
    setTimeout(function() {
      boot.style.display = 'none';
      try { init(); } catch(e) { console.error('init error:', e); }
    }, 350);
  }, 1400);
}

function showVolume(delta) {
  volumeLevel = Math.max(0, Math.min(100, volumeLevel + delta));
  if(typeof KayMusic!=='undefined')KayMusic.setVolume(volumeLevel/100);
  const overlay = document.getElementById('volumeOverlay');
  const bar = document.getElementById('volBar');
  const pct = document.getElementById('volPct');
  const icon = document.getElementById('volIcon');
  if (!overlay) return;
  bar.style.height = volumeLevel + '%';
  pct.textContent = volumeLevel + '%';
  icon.textContent = volumeLevel === 0 ? '🔇' : volumeLevel < 30 ? '🔈' : volumeLevel < 70 ? '🔉' : '🔊';
  overlay.style.opacity = '1';
  clearTimeout(volumeTimeout);
  volumeTimeout = setTimeout(() => { overlay.style.opacity = '0'; }, 2000);
  haptic('light');
}

function openPowerMenu() {
  powerMenuOpen = true;
  const menu = document.getElementById('powerMenu');
  menu.style.display = 'flex';
  haptic('heavy');
  // Set up power-off slider drag
  setupPowerOffSlider();
}
function closePowerMenu() {
  powerMenuOpen = false;
  const menu = document.getElementById('powerMenu');
  menu.style.display = 'none';
}
function setupPowerOffSlider() {
  const slider = document.getElementById('powerOffSlider');
  const thumb  = document.getElementById('powerOffThumb');
  if (!slider || !thumb) return;
  let dragging = false, startX = 0, currentX = 0;
  const maxSlide = slider.offsetWidth - thumb.offsetWidth - 16;

  function onStart(e) {
    dragging = true;
    startX = e.clientX;
    thumb.style.cursor = 'grabbing';
  }
  function onMove(e) {
    if (!dragging) return;
    const x = e.clientX;
    currentX = Math.max(0, Math.min(maxSlide, x - startX));
    thumb.style.transform = 'translateX(' + currentX + 'px)';
    // Haptic at 90%
    if (currentX > maxSlide * 0.9) haptic('medium');
  }
  function onEnd() {
    if (!dragging) return;
    dragging = false;
    if (currentX > maxSlide * 0.85) {
      // Power off!
      closePowerMenu();
      powerOff();
    } else {
      // Snap back
      thumb.style.transition = 'transform 0.3s var(--spring)';
      thumb.style.transform = 'translateX(0)';
      setTimeout(() => thumb.style.transition = '', 300);
    }
  }
  thumb.style.touchAction='none';
  thumb.onpointerdown=e=>{thumb.setPointerCapture(e.pointerId);onStart(e);};
  thumb.onpointermove=onMove;
  thumb.onpointerup=onEnd;
  thumb.onpointercancel=onEnd;
}

let kayPoweredOff=false;
function powerOff() {
  haptic('heavy');
  kayPoweredOff=true;
  closePowerMenu();
  let off=document.getElementById('kayPowerOff');
  if(!off){
    off=document.createElement('div');off.id='kayPowerOff';
    off.innerHTML='<b>KAY / OS</b><span>Powered off. Press the power button to turn on.</span>';
    document.getElementById('phone').append(off);
  }
  off.classList.add('open');
}
function powerOn() {
  if(!kayPoweredOff)return;
  kayPoweredOff=false;
  const off=document.getElementById('kayPowerOff');
  if(off)off.classList.remove('open');
  const boot=document.getElementById('bootScreen');
  if(boot){boot.style.display='flex';boot.style.opacity='1';}
  lockPhone();
  runBootSequence2();
  haptic('success');
}

function runBootSequence2() {
  const boot = document.getElementById('bootScreen');
  const logo = document.getElementById('bootLogo');
  const ring = document.getElementById('bootRing');
  const bg   = document.getElementById('bootBg');
  const word = document.getElementById('bootWordmark');
  const bar  = document.getElementById('bootBar');
  const prog = document.getElementById('bootProgress');
  if (!boot) return;
  // Reset
  if (prog) prog.style.transition = 'none';
  if (prog) prog.style.width = '0%';
  if (logo) { logo.style.opacity='0'; logo.style.transform='scale(0.7)'; }
  if (word) { word.style.opacity='0'; word.style.transform='translateY(16px)'; }
  if (bar)  bar.style.opacity = '0';
  loadBootCustomization();
  setTimeout(function() { if(bg) bg.style.opacity='1'; }, 100);
  setTimeout(function() { logo.style.opacity='1'; logo.style.transform='scale(1)'; if(ring) ring.style.opacity='1'; }, 300);
  setTimeout(function() { word.style.opacity='1'; word.style.transform='translateY(0)'; }, 700);
  setTimeout(function() {
    bar.style.opacity='1';
    setTimeout(function() { if(prog){ prog.style.transition='width 1.8s cubic-bezier(0.4,0,0.2,1)'; prog.style.width='100%'; } }, 60);
  }, 1000);
  setTimeout(function() { if(ring) ring.style.opacity='0'; }, 2000);
  setTimeout(function() {
    boot.style.transition = 'opacity 0.7s ease';
    boot.style.opacity = '0';
    setTimeout(function() { boot.style.display='none'; }, 700);
  }, 2800);
}

function loadBootCustomization() {
  const name  = localStorage.getItem('kayv3_boot_name');
  const tag   = localStorage.getItem('kayv3_boot_tag');
  const logoInner = document.getElementById('bootLogoInner');
  const nameEl    = document.getElementById('bootName');
  const tagEl     = document.getElementById('bootTag');
  if (logoInner) { logoInner.textContent = 'K'; logoInner.style.background='#d5f66b';logoInner.style.color='#102016';logoInner.style.boxShadow='none'; }
  if (nameEl) nameEl.textContent = !name || name==='KayPhone' ? 'KAY / OS' : name;
  if (tagEl) tagEl.textContent = !tag || /^pro max$/i.test(tag) ? 'A SPACE OF YOUR OWN' : tag.toUpperCase();
  const stamp=document.getElementById('bootWordmark');if(stamp)stamp.style.letterSpacing='-.5px';
}

function initHardwareButtons() {
  const btnVolUp=document.getElementById('btnVolUp');
  const btnVolDown=document.getElementById('btnVolDown');
  const btnPower=document.getElementById('btnPower');
  const btnAction=document.getElementById('btnAction');
  function kayPress(btn,short,long){
    if(!btn)return;
    let timer=null,held=false;
    btn.addEventListener('pointerdown',e=>{
      e.preventDefault();held=false;
      if(long)timer=setTimeout(()=>{held=true;long();},650);
    });
    btn.addEventListener('pointerup',e=>{
      e.preventDefault();clearTimeout(timer);
      if(!held&&short)short();
    });
    btn.addEventListener('pointercancel',()=>clearTimeout(timer));
    btn.addEventListener('pointerleave',()=>clearTimeout(timer));
    btn.addEventListener('contextmenu',e=>e.preventDefault());
  }
  kayPress(btnVolUp,()=>{if(!kayPoweredOff)showVolume(10);});
  kayPress(btnVolDown,()=>{if(!kayPoweredOff)showVolume(-10);});
  kayPress(btnAction,()=>{if(!kayPoweredOff){toggleFlashlight();haptic('medium');}});
  kayPress(btnPower,()=>{
    if(kayPoweredOff){powerOn();return;}
    if(powerMenuOpen){closePowerMenu();return;}
    if(State.locked)startUnlock();else lockPhone();
    haptic('light');
  },()=>{
    if(kayPoweredOff){powerOn();return;}
    if(!powerMenuOpen)openPowerMenu();
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&powerMenuOpen){closePowerMenu();return;}
    if(e.defaultPrevented||e.target.closest('input,textarea,select,[contenteditable=true],button,[role=button]')||document.querySelector('.spotlight.open,.kay-orbit.open,.onboarding.open,.account-gate.open,.passcode-overlay.open'))return;
    if(e.altKey&&e.key==='ArrowUp')showVolume(10);
    if(e.altKey&&e.key==='ArrowDown')showVolume(-10);
    if(e.altKey&&e.key.toLowerCase()==='l'){e.preventDefault();if(kayPoweredOff)powerOn();else if(!State.locked)lockPhone();else startUnlock();}
  });
}

function init() {
  initHardwareButtons();

  // Lock screen tap → show passcode
  const lsc = document.getElementById('lockScreenContent');
  if (lsc) {
    lsc.addEventListener('click', function(e) {
      if (State.locked) startUnlock();
    });
  }

  renderHome();
  renderDock();
  const defaultWallpaper='photo-1618005182384-a83a8bd57fbe';
  if(currentWallpaper && String(currentWallpaper).includes(defaultWallpaper))currentWallpaper='linear-gradient(145deg,#203b32,#0a2019 52%,#06120e)';
  if(typeof applyWallpaper==='function')applyWallpaper(currentWallpaper);
  if (window.KayExperience) KayExperience.init();
  updateWidgetPhotos();

  setTimeout(() => showToast('✳','Kay OS is ready'), 1000);
  setTimeout(() => { if (typeof initOnboarding === 'function') initOnboarding(); }, 900);
  // Wire up extra CC buttons
  setTimeout(addFocusToCC, 500);
  // Restore focus mode
  const savedFocus = localStorage.getItem('kayv3_focus');
  if (savedFocus) setFocus(savedFocus);
  setInterval(updateWeather, 300000);
}
