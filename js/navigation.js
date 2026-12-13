function openSubPage(title, html, parentId) {
  if(!window.requireKayAccount?.())return;
  const id = 'sub_' + Date.now();
  const page = document.createElement('div');
  page.id = id;
  page.className = 'app-view kay-subpage';
  page.style.cssText = 'position:absolute;inset:0;background:#101d19;z-index:250;display:flex;flex-direction:column;pointer-events:all;color:#fff;overflow:hidden;';
  page.innerHTML =
    '<div class="app-view-header">' +
      '<div class="app-view-back" data-closeid="' + id + '" style="display:flex;align-items:center;gap:4px;">' +
        '<span style="font-size:18px;color:var(--ios-blue);">‹</span>' +
        '<span style="font-size:15px;color:var(--ios-blue);">' + (parentId ? parentId.charAt(0).toUpperCase() + parentId.slice(1) : 'Back') + '</span>' +
      '</div>' +
      '<span class="app-view-title">' + escapeHtml(title) + '</span>' +
    '</div>' +
    '<div class="app-view-body">' + html + '</div>';
  document.getElementById('appViews').appendChild(page);
  requestAnimationFrame(function() {
    page.classList.add('open');
  });
  page.querySelector('[data-closeid]').addEventListener('click', function(e) {
    e.stopPropagation();
    page.classList.remove('open');
    setTimeout(() => page.remove(), kayStill() ? 0 : 390);
  });
}

document.addEventListener('click', function(e) {
  var btn = e.target.closest('[data-closeid]');
  if (btn) { e.stopPropagation(); safeCloseView(btn.dataset.closeid); return; }
  var dk = e.target.closest('[data-dialkey]');
  if (dk) { pressKey(dk.dataset.dialkey); return; }
  var mc = e.target.closest('[data-chatid]');
  if (mc) { openChat(mc.dataset.chatid, mc.dataset.chatname); return; }
  if (e.target.id === 'chatSendBtn') { sendMessage(); return; }
  var swClose = e.target.closest('[data-switchclose]');
  if (swClose) { e.stopPropagation(); closeAppFromSwitcher(null, parseInt(swClose.dataset.switchclose)); return; }
  var sw = e.target.closest('[data-switchid]');
  if (sw) { closeSwitcher(); openApp(sw.dataset.switchid); return; }
  var ni = e.target.closest('[data-notifid]');
  if (ni) { handleNotif(ni.dataset.notifid); return; }
  var up = e.target.closest('[data-upload]');
  if (up) { document.getElementById(up.dataset.upload + 'Upload').click(); return; }
  var ts = e.target.closest('[data-toast]');
  if (ts) { var parts = ts.dataset.toast.split('|'); showToast(parts[0], parts[1] || ''); return; }
  var ct = e.target.closest('[data-calltap]');
  if (ct) { State.dialerNumber = ct.dataset.calltap; var dd = document.getElementById('dialerDisplay'); if (dd) dd.textContent = State.dialerNumber; callNumber(); return; }
  var lb = e.target.closest('[data-lockbtn]');
  if (lb) { lockPhone(); return; }
  var ww = e.target.closest('[data-wallurl]');
  if (ww) { selectWallpaper(decodeURIComponent(ww.dataset.wallurl), ww); return; }
  var inst = e.target.closest('[data-installid]');
  if (inst) { installStoreApp(parseInt(inst.dataset.installid)); return; }
  var tog = e.target.closest('.toggle-switch[data-togglekey]');
  if (tog) {
    tog.classList.toggle('on');
    const key = tog.dataset.togglekey;
    const val = tog.classList.contains('on');
    tog.setAttribute('aria-checked', String(val));
    localStorage.setItem(key, val);
    haptic('light');
    return;
  }
  var prev = e.target.closest('[data-previewid]');
  if (prev) { previewStoreApp(parseInt(prev.dataset.previewid)); return; }
  var del = e.target.closest('[data-deletestoreid]');
  if (del) { deleteStoreApp(parseInt(del.dataset.deletestoreid)); return; }
});

document.addEventListener('input', function(e) {
  if (e.target.id === 'brightSlider') {
    localStorage.setItem('kay_brightness_v1', e.target.value);
    document.getElementById('phone').style.filter = 'brightness(' + Number(e.target.value) / 100 + ')';
  }
  if (e.target.id === 'kayVolumeSlider' && typeof KayMusic !== 'undefined') {
    KayMusic.setVolume(Number(e.target.value) / 100);
  }
});

document.addEventListener('keypress', function(e) {
  if (e.key !== 'Enter') return;
  if (e.target.id === 'chatInput') { sendMessage(); return; }
});

