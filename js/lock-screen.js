async function startUnlock() {
  if (!State.locked || State.unlocking) return;
  showLockPasscode();
}

function showLockPasscode() {
  State.passcodeEntered = '';
  updatePasscodeDots();
  // Update time display on passcode screen
  const now = new Date();
  const pt = document.getElementById('passcodeTime');
  const pd = document.getElementById('passcodeDate');
  if (pt) pt.textContent = now.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',hour12:true});
  if (pd) pd.textContent = now.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
  // Reset label
  const pl = document.getElementById('passcodeLabel');
  if (pl) pl.textContent = 'Enter Passcode';
  document.getElementById('passcodeOverlay').classList.add('open');
}

function hidePasscodeOverlay() {
  document.getElementById('passcodeOverlay').classList.remove('open');
  State.passcodeEntered = '';
  updatePasscodeDots();
  State.unlocking = false;
  // Reset lock hint
  const hint = document.getElementById('lockHint');
  if (hint) hint.textContent = 'Swipe up to unlock';
}
function unlockPhone() {
  State.locked = false;
  State.unlocking = false;
  const faceId = document.getElementById('faceIdContainer');
  const lockScreen = document.getElementById('screen-lock');
  const homeScreen = document.getElementById('screen-home');
  const hint = document.getElementById('lockHint');
  if (faceId) faceId.classList.remove('scanning');
  if (lockScreen) lockScreen.classList.remove('active');
  if (homeScreen) homeScreen.classList.add('active');
  if (hint) hint.textContent = 'Swipe up to unlock';
  const boot = document.getElementById('bootScreen');
  if (boot) boot.style.display = 'none';
  document.getElementById('passcodeOverlay').classList.remove('open');
  closeSwitcher(); closeSpotlight(); closeCC(); closeNotif();
  if (typeof closeAppLibrary === 'function') closeAppLibrary();
  const onboarding = document.getElementById('onboarding');
  if (onboarding && localStorage.getItem('kayv3_onboarding_complete') === 'true') {
    onboarding.classList.remove('open');
    onboarding.setAttribute('aria-hidden', 'true');
  }
  const phone = document.getElementById('phone');
  if (phone) { phone.scrollLeft = 0; phone.scrollTop = 0; phone.style.opacity = ''; phone.style.transform = ''; }
  try { renderHome(); } catch(e) { console.error('renderHome:', e); }
  try { syncHomePages(); } catch(e) {}
  try { renderDock(); } catch(e) { console.error('renderDock:', e); }
  if (homeScreen && !kayStill()) {
    homeScreen.classList.remove('kay-waking');
    void homeScreen.offsetWidth;
    homeScreen.classList.add('kay-waking');
    setTimeout(() => homeScreen.classList.remove('kay-waking'), 950);
  }
  try { updateWeather(); } catch(e) {}
}
function lockPhone() {
  State.locked = true;
  State.currentApp = null;
  State.appHistory = [];
  // Close all views
  document.querySelectorAll('.app-view').forEach(v => v.classList.remove('open'));
  if (State.cameraStream) { State.cameraStream.getTracks().forEach(t => t.stop()); State.cameraStream = null; }
  closeCC(); closeNotif(); closeSwitcher(); closeSpotlight();
  // Hide passcode overlay if open
  document.getElementById('passcodeOverlay').classList.remove('open');
  State.passcodeEntered = '';
  // Show lock screen
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('screen-lock').classList.add('active');
  // Reset lock hint
  const hint = document.getElementById('lockHint');
  if (hint) hint.textContent = 'Swipe up to unlock';
  const faceId = document.getElementById('faceIdContainer');
  if (faceId) faceId.classList.remove('scanning');
  document.getElementById('dynamicIsland').classList.remove('expanded','compact');
  haptic('medium');
}

