Apps.phone = {
  open: function() {
    const dialKeys = [['1',''],['2','ABC'],['3','DEF'],['4','GHI'],['5','JKL'],['6','MNO'],['7','PQRS'],['8','TUV'],['9','WXYZ'],['*',''],['0','+'],['#','']];
    const keyHTML = dialKeys.map(([n,l]) =>
      '<div class="dialer-key" data-dialkey="' + encodeURIComponent(n) + '" style="aspect-ratio:1;border-radius:50%;background:rgba(255,255,255,0.08);display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;transition:all 0.15s;border:1px solid rgba(255,255,255,0.05);color:#fff;">' +
        '<div style="font-size:28px;font-weight:400;">' + n + '</div>' +
        (l ? '<div style="font-size:9px;color:var(--ios-text-secondary);letter-spacing:1px;margin-top:2px;">' + l + '</div>' : '') +
      '</div>'
    ).join('');
    const view = getOrCreateView('phone', 'Phone',
      '<div id="dialerDisplay" style="font-size:48px;font-weight:300;text-align:center;padding:30px 0 20px;font-variant-numeric:tabular-nums;letter-spacing:2px;min-height:90px;color:#fff;"></div>' +
      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;padding:0 20px;">' + keyHTML + '</div>' +
      '<div style="display:flex;justify-content:center;gap:40px;padding:20px 0 30px;">' +
        '<div style="width:64px;height:64px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:20px;cursor:pointer;background:rgba(255,255,255,0.1);color:#fff;" onclick="dialerBack()">⌫</div>' +
        '<div style="width:64px;height:64px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:28px;cursor:pointer;background:var(--ios-green);" onclick="callNumber()">📞</div>' +
        '<div style="width:64px;height:64px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:20px;cursor:pointer;background:rgba(255,255,255,0.1);color:#fff;" onclick="dialerClear()">✕</div>' +
      '</div>' +
      "<div style='padding:20px;'><div style='font-size:16px;font-weight:700;margin-bottom:12px;color:#fff;'>Contacts</div><form id='kayContactForm' style='display:flex;flex-direction:column;gap:8px;margin-bottom:12px;'><input name='name' maxlength='60' placeholder='Name' required style='background:var(--ios-gray5);border:none;border-radius:10px;padding:10px 14px;color:#fff;'><input name='number' maxlength='32' placeholder='Phone number' required style='background:var(--ios-gray5);border:none;border-radius:10px;padding:10px 14px;color:#fff;'><button style='background:var(--ios-blue);color:#fff;border:none;border-radius:10px;padding:10px;font-weight:700;cursor:pointer;'>Save contact</button></form><div id='kayContacts'></div><div style='display:flex;justify-content:space-between;align-items:center;margin:20px 0 12px;'><div style='font-size:16px;font-weight:700;color:#fff;'>Dialer history</div><button type='button' id='kayClearRecents' style='background:none;border:none;color:var(--ios-blue);cursor:pointer;'>Clear</button></div><div id='recentCalls'></div></div>"
    );
    setTimeout(() => view.classList.add('open'), 10);
    State.currentApp = 'phone';
    renderRecentCalls();
    renderKayContacts();
    const contactForm=document.getElementById('kayContactForm');
    if(contactForm)contactForm.onsubmit=e=>{
      e.preventDefault();
      const name=contactForm.elements.name.value.trim(),number=contactForm.elements.number.value.trim();
      if(!name||!/^[+0-9*#\s-]{3,32}$/.test(number)){showToast('📞','Enter a name and a valid number');return;}
      const contacts=kayContacts();
      contacts.push({id:crypto.randomUUID(),name,number});
      contacts.sort((a,b)=>a.name.localeCompare(b.name));
      localStorage.setItem('kay_contacts_v1',JSON.stringify(contacts.slice(0,200)));
      contactForm.reset();renderKayContacts();showToast('📞','Contact saved');
    };
    const clear=document.getElementById('kayClearRecents');
    if(clear)clear.onclick=()=>{localStorage.removeItem('kayv3_recents');renderRecentCalls();};
  },
  close: function() {
    const v = document.getElementById('view-phone');
    if (v) v.classList.remove('open');
    State.currentApp = null;
  }
};
function pressKey(k) { State.dialerNumber += decodeURIComponent(k); document.getElementById('dialerDisplay').textContent = State.dialerNumber; haptic('light'); }
function dialerBack() { State.dialerNumber = State.dialerNumber.slice(0, -1); document.getElementById('dialerDisplay').textContent = State.dialerNumber; }
function dialerClear() { State.dialerNumber = ''; document.getElementById('dialerDisplay').textContent = ''; }
function callNumber() {
  if (!State.dialerNumber) return;
  haptic('success');
  if(!/^[+0-9*#]{1,32}$/.test(State.dialerNumber))return;
  showToast('📞', 'Opening your device dialer');
  const link=document.createElement('a');link.href='tel:'+State.dialerNumber.replace(/#/g,'%23');link.click();
  const recents = JSON.parse(localStorage.getItem('kayv3_recents') || '[]');
  recents.unshift({number:State.dialerNumber, time:new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}), type:'dialer handoff'});
  localStorage.setItem('kayv3_recents', JSON.stringify(recents.slice(0, 20)));
  renderRecentCalls();
}
function kayContacts(){
  try{const rows=JSON.parse(localStorage.getItem('kay_contacts_v1')||'[]');return Array.isArray(rows)?rows.filter(r=>r&&r.name&&r.number):[];}catch{return [];}
}
function renderKayContacts(){
  const el=document.getElementById('kayContacts');
  if(!el)return;
  const contacts=kayContacts();
  el.replaceChildren();
  if(!contacts.length){
    const empty=document.createElement('div');
    empty.style.cssText='color:var(--ios-text-secondary);padding:8px 0;';
    empty.textContent='No contacts yet. Save one above, then tap to call.';
    el.append(empty);return;
  }
  for(const contact of contacts){
    const row=document.createElement('div');
    row.style.cssText='display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.05);color:#fff;';
    const info=document.createElement('div');info.style.flex='1';
    const name=document.createElement('div');name.style.fontWeight='600';name.textContent=contact.name;
    const number=document.createElement('div');number.style.cssText='font-size:12px;color:var(--ios-text-secondary);';number.textContent=contact.number;
    info.append(name,number);
    const call=document.createElement('button');call.type='button';call.textContent='📞';call.setAttribute('aria-label','Call '+contact.name);
    call.style.cssText='width:40px;height:40px;border-radius:50%;background:var(--ios-green);border:none;cursor:pointer;';
    call.onclick=()=>{State.dialerNumber=contact.number.replace(/[\s-]/g,'');const display=document.getElementById('dialerDisplay');if(display)display.textContent=State.dialerNumber;callNumber();};
    const remove=document.createElement('button');remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','Delete '+contact.name);
    remove.style.cssText='background:none;border:none;color:var(--ios-red);font-size:18px;cursor:pointer;';
    remove.onclick=()=>{localStorage.setItem('kay_contacts_v1',JSON.stringify(kayContacts().filter(r=>r.id!==contact.id)));renderKayContacts();};
    row.append(info,call,remove);el.append(row);
  }
}
function renderRecentCalls() {
  const el = document.getElementById('recentCalls');
  if (!el) return;
  const recents = JSON.parse(localStorage.getItem('kayv3_recents') || '[]');
  if (!recents.length) { el.innerHTML = '<div style="color:var(--ios-text-secondary);padding:20px;text-align:center;">No dialer history</div>'; return; }
  el.innerHTML = recents.map(function(r) {
    return '<div style="display:flex;align-items:center;padding:12px 0;border-bottom:1px solid rgba(255,255,255,0.05);color:#fff;">' +
      '<div style="font-size:20px;margin-right:12px;">📤</div>' +
      '<div style="flex:1;"><div style="font-size:15px;font-weight:600;">' + escapeHtml(r.number) + '</div><div style="font-size:12px;color:var(--ios-text-secondary);">' + r.time + '</div></div>' +
      '<div style="width:36px;height:36px;border-radius:50%;background:var(--ios-green);display:flex;align-items:center;justify-content:center;font-size:16px;cursor:pointer;" data-calltap="' + escapeAttr(r.number) + '">📞</div>' +
    '</div>';
  }).join('');
}

let currentChatChannel = null;
let renderedMessageIds = new Set();

Apps.messages = {
  open: async function() {
    const view = getOrCreateView('messages', 'Messages',
      '<div style="padding:0 16px 12px;">' +
        '<div style="display:flex;gap:8px;">' +
          '<input type="text" id="roomJoinInput" placeholder="Room name (e.g. recruiter-chat)" style="flex:1;background:var(--ios-gray5);border:none;border-radius:10px;padding:10px 14px;color:#fff;font-size:14px;outline:none;">' +
          '<button id="roomJoinBtn" style="background:var(--ios-blue);color:#fff;border:none;border-radius:10px;padding:0 16px;font-weight:600;cursor:pointer;">Join</button>' +
        '</div>' +
        '<div style="margin-top:8px;font-size:12px;color:var(--ios-text-secondary);">Chatting as <span id="msgDisplayName">...</span> · <span id="msgChangeName" style="color:var(--ios-blue);cursor:pointer;">change</span></div>' +
      '</div>' +
      '<div style="padding:0 16px 8px;font-size:13px;font-weight:600;color:var(--ios-text-secondary);">Shared rooms · visible to all signed-in members</div>' +
      '<div id="msgList" style="display:flex;flex-direction:column;gap:2px;"></div>'
    );
    setTimeout(() => view.classList.add('open'), 10);
    State.currentApp = 'messages';
    renderMessages();
    const nameEl = document.getElementById('msgDisplayName');
    if (nameEl) nameEl.textContent = Supa.isConfigured ? await Supa.getDisplayName() : 'Local mode';
  },
  close: function() {
    const v = document.getElementById('view-messages');
    if (v) v.classList.remove('open');
    State.currentApp = null;
  }
};

async function renderMessages() {
  const list = document.getElementById('msgList');
  if (!list) return;
  if (!Supa.isConfigured || !Supa.getUser()) {
    list.innerHTML = '<div style="text-align:center;padding:40px 20px;color:var(--ios-text-secondary);">' +
      '<div style="font-size:40px;margin-bottom:10px;">💬</div>' +
      '<div style="font-size:15px;font-weight:600;color:#fff;margin-bottom:6px;">Sign in to use live rooms</div>' +
      '<div style="font-size:13px;line-height:1.5;">Shared rooms need a Kay ID so members know who is speaking. Sign in from Settings, then come back and join a room by name.</div>' +
      '<button type="button" onclick="openApp(\'settings\')" style="margin-top:14px;padding:10px 18px;border-radius:12px;border:0;background:var(--ios-blue);color:#fff;font-weight:700;cursor:pointer;">Open Settings</button>' +
    '</div>';
    const joinBtn=document.getElementById('roomJoinBtn'),joinInput=document.getElementById('roomJoinInput');
    if(joinBtn)joinBtn.disabled=true;
    if(joinInput){joinInput.disabled=true;joinInput.placeholder='Sign in to join a room';}
    return;
  }
  const rooms = await Supa.messages.listConversations();
  if (!rooms.length) {
    list.innerHTML = '<div style="text-align:center;padding:40px 20px;color:var(--ios-text-secondary);">No shared rooms yet — join one above to create it. Do not share private information.</div>';
    return;
  }
  list.innerHTML = rooms.map(function(r) {
    return '<div style="display:flex;gap:12px;align-items:center;padding:12px 16px;cursor:pointer;border-bottom:1px solid rgba(255,255,255,0.05);color:#fff;" data-chatid="' + r.id + '" data-chatname="' + escapeAttr(r.name) + '">' +
      '<div style="width:48px;height:48px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0;background:linear-gradient(135deg,var(--ios-purple),var(--ios-pink));color:#fff;">#</div>' +
      '<div style="flex:1;min-width:0;">' +
        '<div style="font-size:16px;font-weight:600;">' + escapeHtml(r.name) + '</div>' +
        '<div style="font-size:13px;color:var(--ios-text-secondary);">Tap to open</div>' +
      '</div>' +
    '</div>';
  }).join('');
}

document.addEventListener('click', async function(e) {
  if (e.target.id === 'roomJoinBtn') {
    const input = document.getElementById('roomJoinInput');
    if (!input || !input.value.trim()) return;
    const room = await Supa.messages.joinOrCreateConversation(input.value.trim());
    if (!room) { showToast('❌', 'Room names: lowercase letters, numbers, - and _ only'); return; }
    input.value = '';
    renderMessages();
    openChat(room.id, room.name);
  }
  if (e.target.id === 'msgChangeName') {
    const current = await Supa.getDisplayName();
    const name = prompt('Your display name (shown to others in chat):', current);
    if (!name || !name.trim()) return;
    await Supa.setDisplayName(name.trim().slice(0, 40));
    const nameEl = document.getElementById('msgDisplayName');
    if (nameEl) nameEl.textContent = name.trim().slice(0, 40);
    showToast('✅', 'Name updated');
  }
});

async function openChat(conversationId, roomName) {
  State.currentChat = conversationId;
  const cid = 'chat-' + conversationId;
  const oldc = document.getElementById('view-' + cid);
  if (oldc) oldc.remove();
  const view = getOrCreateView(cid, '#' + escapeHtml(roomName),
    '<div style="display:flex;flex-direction:column;gap:8px;padding:16px;flex:1;overflow-y:auto;" id="chatMessages"></div>' +
    '<div style="display:flex;gap:8px;padding:10px 16px;border-top:1px solid var(--ios-border);align-items:center;background:var(--ios-bg);">' +
      '<input type="text" id="chatInput" placeholder="Message" style="flex:1;background:var(--ios-gray5);border:none;border-radius:20px;padding:10px 16px;color:#fff;font-size:15px;outline:none;">' +
      '<div id="chatSendBtn" style="width:36px;height:36px;border-radius:50%;background:var(--ios-blue);display:flex;align-items:center;justify-content:center;font-size:18px;cursor:pointer;flex-shrink:0;">⬆</div>' +
    '</div>'
  );
  setTimeout(() => view.classList.add('open'), 10);

  if (currentChatChannel) { Supa.messages.unsubscribe(currentChatChannel); currentChatChannel = null; }
  renderedMessageIds = new Set();
  const history = await Supa.messages.listMessages(conversationId);
  if(!view.isConnected||State.currentChat!==conversationId)return;
  history.forEach(m => renderedMessageIds.add(m.id));
  paintChatMessages(history);
  currentChatChannel = Supa.messages.subscribe(conversationId, function(newMsg) {
    if (State.currentChat !== conversationId) return;
    appendChatMessage(newMsg);
  });
  view.kayCleanup=()=>{if(currentChatChannel){Supa.messages.unsubscribe(currentChatChannel);currentChatChannel=null;}if(State.currentChat===conversationId)State.currentChat=null;};
}

function chatBubbleHtml(m) {
  const mine = Supa.getUser() && m.sender_id === Supa.getUser().id;
  const time = new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return '<div style="max-width:75%;padding:10px 14px;border-radius:18px;font-size:15px;line-height:1.4;word-wrap:break-word;' +
    (mine ? 'align-self:flex-end;background:var(--ios-blue);border-bottom-right-radius:4px;color:#fff;' : 'align-self:flex-start;background:var(--ios-gray4);border-bottom-left-radius:4px;color:#fff;') + '">' +
    (mine ? '' : '<div style="font-size:11px;font-weight:700;color:var(--ios-purple);margin-bottom:2px;">' + escapeHtml(m.sender_name) + '</div>') +
    escapeHtml(m.body) +
    '<div style="font-size:10px;color:rgba(255,255,255,0.6);margin-top:4px;text-align:right;">' + time + '</div></div>';
}

function paintChatMessages(msgs) {
  const container = document.getElementById('chatMessages');
  if (!container) return;
  if (!msgs.length) {
    container.innerHTML = '<div style="text-align:center;color:var(--ios-text-secondary);padding:30px;">No messages yet — say hi 👋</div>';
    return;
  }
  container.innerHTML = msgs.map(chatBubbleHtml).join('');
  container.scrollTop = container.scrollHeight;
}

function appendChatMessage(m) {
  if (renderedMessageIds.has(m.id)) return;
  renderedMessageIds.add(m.id);
  const container = document.getElementById('chatMessages');
  if (!container) return;
  if (container.children.length === 1 && container.textContent.includes('say hi')) container.innerHTML = '';
  const div = document.createElement('div');
  div.innerHTML = chatBubbleHtml(m);
  container.appendChild(div.firstChild);
  container.scrollTop = container.scrollHeight;
  if (!(Supa.getUser() && m.sender_id === Supa.getUser().id)) haptic('medium');
}

async function sendMessage() {
  const input = document.getElementById('chatInput');
  if (!input || !input.value.trim() || !State.currentChat) return;
  const text = input.value.trim();
  input.value = '';
  haptic('light');
  const sent = await Supa.messages.send(State.currentChat, text);
  if (!sent) { input.value = text; showToast('❌', 'Message failed to send. Your text is back in the box.'); return; }
  appendChatMessage(sent);
}

const KayBrowser=(()=>{
 const key=kind=>'kay_browser_v2_'+(Supa.getUser()?.id||'local')+'_'+kind;
 const read=kind=>{try{const rows=JSON.parse(localStorage.getItem(key(kind))||'[]');return Array.isArray(rows)?rows.filter(r=>r&&typeof r.url==='string'&&typeof r.label==='string'&&safe(r.url)):[];}catch{return[];}};
 const save=(kind,rows)=>localStorage.setItem(key(kind),JSON.stringify(rows.slice(0,50)));
 function safe(value){try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u:null;}catch{return null;}}
 function resolve(value){
  const raw=value.trim();if(!raw||raw.length>2048)return null;
  if(/^[a-z][a-z0-9+.-]*:/i.test(raw)&&!/^https?:\/\//i.test(raw))return null;
  const candidate=safe(/^https?:\/\//i.test(raw)?raw:'https://'+raw);
  if(candidate&&!/\s/.test(raw)&&(candidate.hostname.includes('.')||candidate.hostname==='localhost'))return candidate;
  return new URL('https://www.google.com/search?q='+encodeURIComponent(raw));
 }
 function open(){
  if(!window.requireKayAccount?.())return;
  const view=appViewOpen('safari','Kay Browser','<div class="utility-shell kay-browser"><header class="kay-browser-hero"><div class="kay-browser-mark"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="16" cy="16" r="12"/><path d="m21 11-3 7-7 3 3-7z"/></svg></div><small>KAY / WEB</small><h2>Explore the web.</h2><form data-browse><label class="kay-field"><span>Search or enter an address</span><input type="text" name="address" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="4096" placeholder="Search, website, or paste a Widgetflow embed" required></label><div class="kay-cloud-actions"><button type="submit">Go</button><button type="button" data-bookmark>Save bookmark</button></div><label class="kay-browser-private"><input type="checkbox" name="private"> Do not save launch history</label></form><p role="status" data-browser-status></p><div data-browser-stage></div></header><section class="utility-card"><b>Quick access</b><div class="kay-browser-shortcuts"><a href="https://widgetflow.co/" target="_blank" rel="noopener noreferrer">Widgetflow, lead capture widgets for websites</a><a href="https://www.google.com/" target="_blank" rel="noopener noreferrer">Google</a><a href="https://github.com/" target="_blank" rel="noopener noreferrer">GitHub</a><a href="https://en.wikipedia.org/" target="_blank" rel="noopener noreferrer">Wikipedia</a></div></section><section class="utility-card"><b>Bookmarks</b><div data-bookmarks></div></section><section class="utility-card"><div class="kay-record-heading"><b>Recent launches</b><button type="button" data-clear>Clear</button></div><div data-history></div></section><p class="utility-note">Websites open in your device browser. Private launch mode only prevents Kay Browser from recording the address; it is not browser incognito mode.</p></div>');
  const form=view.querySelector('form'),input=form.elements.address,status=view.querySelector('[data-browser-status]');
  function notice(message){status.textContent=message;}
  function record(url){if(form.elements.private.checked)return;const item={url:url.href,label:url.hostname+(url.pathname==='/'?'':url.pathname)};save('history',[item,...read('history').filter(r=>r.url!==item.url)]);}
  function launch(url){if(!url){notice('Enter a valid HTTP or HTTPS address or search.');return;}try{record(url);render();}catch{notice('History could not be saved.');}const link=document.createElement('a');link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';link.click();}
  function render(){
   for(const [kind,selector] of [['bookmarks','[data-bookmarks]'],['history','[data-history]']]){
    const host=view.querySelector(selector),rows=read(kind);host.replaceChildren();
    if(!rows.length){const empty=document.createElement('span');empty.className='kay-browser-empty';empty.textContent=kind==='bookmarks'?'No saved bookmarks.':'No recent launches.';host.append(empty);}
    for(const item of rows){const row=document.createElement('div');row.className='kay-browser-row';const link=document.createElement('a');link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=item.label;link.title=item.url;if(kind==='history'){const mark=document.createElement('button');mark.type='button';mark.textContent='Bookmark';mark.onclick=()=>{save('bookmarks',[{url:item.url,label:item.label},...read('bookmarks').filter(r=>r.url!==item.url)]);render();notice('Bookmark saved on this device.');};row.append(mark);}const del=document.createElement('button');del.type='button';del.textContent='Remove';del.setAttribute('aria-label','Remove '+item.label);del.onclick=()=>{save(kind,read(kind).filter(r=>r.url!==item.url));render();};row.append(link,del);host.append(row);}
   }
  }
  form.onsubmit=e=>{e.preventDefault();const raw=input.value.trim();const m=raw.match(/data-widget-id=["']?([a-zA-Z0-9_-]+)/);if(m&&/widgetflow\.co/.test(raw)){view.querySelector('[data-browser-stage]').replaceChildren(kayWidgetFrame('<p style="font-weight:700">Widgetflow, lead capture widgets for websites</p>'+kayWidgetEmbed(m[1]),'Widgetflow widget'));notice('Rendering your Widgetflow widget here.');return;}launch(resolve(raw));};
  view.querySelector('[data-bookmark]').onclick=()=>{const url=resolve(input.value);if(!url){notice('Enter an address first.');return;}try{save('bookmarks',[{url:url.href,label:url.hostname},...read('bookmarks').filter(r=>r.url!==url.href)]);render();notice('Bookmark saved on this device.');}catch{notice('Could not save bookmark.');}};
  view.querySelector('[data-clear]').onclick=()=>{save('history',[]);render();notice('Kay Browser history cleared.');};
  render();return view;
 }
 return {open};
})();
Apps.safari={open:KayBrowser.open,close:()=>safeCloseView('safari')};

const KayMusic=(()=>{
 const scope=()=>Supa.canEnter()?(Supa.getUser()?.id||'local'):null;
 const maxFile=25*1024*1024,maxTotal=100*1024*1024;
 const dbName='KayMusicLibrary';
 let owner=null,tracks=[],selected=null,url=null,revision=0,loading=null,importing=false;
 let kayShuffle=localStorage.getItem('kay_music_shuffle')==='1',kayRepeat=localStorage.getItem('kay_music_repeat')==='1';
 const audio=new Audio();audio.preload='metadata';
 const valid=f=>f&&f.size>0&&f.size<=maxFile&&(/\.(mp3|wav|m4a|aac|ogg|opus|flac|webm)$/i.test(f.name))&&(!f.type||f.type.startsWith('audio/')||f.type==='application/octet-stream'||f.type==='video/webm');
 function db(){return new Promise((resolve,reject)=>{const r=indexedDB.open(dbName,1);r.onupgradeneeded=()=>{const store=r.result.createObjectStore('tracks',{keyPath:'id'});store.createIndex('owner','owner');};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
 async function tx(mode,fn){const d=await db();try{return await new Promise((resolve,reject)=>{const t=d.transaction('tracks',mode);const result=fn(t.objectStore('tracks'));t.oncomplete=()=>resolve(result?.result);t.onabort=t.onerror=()=>reject(t.error||Error('Library storage unavailable.'));});}finally{d.close();}}
 function reset(){revision++;audio.pause();audio.removeAttribute('src');audio.load();if(url)URL.revokeObjectURL(url);url=null;tracks=[];selected=null;loading=null;owner=null;State.musicPlaying=false;}
 function current(){const next=scope();if(next!==owner){reset();owner=next;}return owner;}
 async function load(){const account=current();if(!account)return [];if(loading)return loading;const token=revision;const pending=tx('readonly',s=>s.index('owner').getAll(account)).then(rows=>{if(token!==revision||scope()!==account)return [];tracks=rows.filter(r=>r.blob instanceof Blob).sort((a,b)=>b.added-a.added);render();return tracks;});loading=pending;try{return await pending;}finally{if(loading===pending)loading=null;}}
 const format=n=>Number.isFinite(n)?Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0'):'0:00';
 function status(message){const n=document.querySelector('#view-music [data-music-status]');if(n)n.textContent=message;}
 function render(){
  const view=document.getElementById('view-music');if(!view||!current())return;
  const title=view.querySelector('[data-music-title]'),list=view.querySelector('[data-music-list]'),track=tracks.find(t=>t.id===selected);
  title.textContent=track?.name||'Choose a track';view.querySelector('[data-music-toggle]').textContent=audio.paused?'Play':'Pause';view.querySelector('[data-music-toggle]').disabled=!tracks.length;
  const q=view.querySelector('[data-music-search]').value.toLowerCase();list.replaceChildren();
  const filtered=tracks.filter(t=>t.name.toLowerCase().includes(q));for(const t of filtered){const row=document.createElement('div');row.className='kay-record utility-card';const b=document.createElement('b');b.textContent=t.name;const meta=document.createElement('small');meta.textContent=(t.blob.size/1048576).toFixed(2)+' MB · saved on this device';const actions=document.createElement('div');actions.className='kay-cloud-actions';const play=document.createElement('button');play.textContent=t.id===selected&&!audio.paused?'Pause':'Play';play.onclick=()=>t.id===selected&&!audio.paused?audio.pause():playId(t.id);const del=document.createElement('button');del.textContent='Remove';del.onclick=async()=>{if(!confirm('Remove this track from this device?'))return;const account=current(),token=revision;try{if(t.owner!==account)return;await tx('readwrite',s=>s.delete(t.id));if(token!==revision)return;if(t.id===selected){audio.pause();audio.removeAttribute('src');audio.load();if(url)URL.revokeObjectURL(url);url=null;selected=null;}await load();}catch{status('Could not remove track.');}};actions.append(play,del);row.append(b,meta,actions);list.append(row);}
  if(!filtered.length)list.textContent=q?'No matching tracks.':'No audio imported yet.';
  progress();
 }
 function progress(){const v=document.getElementById('view-music');if(!v)return;const seek=v.querySelector('[data-music-seek]');seek.max=Number.isFinite(audio.duration)?audio.duration:0;seek.value=audio.currentTime||0;v.querySelector('[data-music-time]').textContent=format(audio.currentTime)+' / '+format(audio.duration);}
 async function playId(id){if(!current())return;const track=tracks.find(t=>t.id===id);if(!track)return;const token=revision;if(selected!==id){audio.pause();if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(track.blob);selected=id;audio.src=url;}try{await audio.play();if(token!==revision)return;status('Playing from this device.');}catch{if(token===revision)status('Playback unavailable. Try a supported audio format.');}render();}
 function move(delta){
  if(!tracks.length)return;
  if(kayShuffle&&tracks.length>1){
   let next=tracks[Math.floor(Math.random()*tracks.length)];
   if(next.id===selected)next=tracks[(tracks.indexOf(next)+1)%tracks.length];
   playId(next.id);return;
  }
  const i=tracks.findIndex(t=>t.id===selected);
  const t=tracks[(i+delta+tracks.length)%tracks.length];
  if(t)playId(t.id);
 }
 function toggle(){if(!current())return;if(!audio.paused)audio.pause();else if(selected)playId(selected);else if(tracks[0])playId(tracks[0].id);}
 async function importFiles(files){const account=current(),token=revision;if(!account||importing)return;importing=true;try{await load();let bytes=tracks.reduce((n,t)=>n+t.blob.size,0),count=tracks.length,added=0,skipped=0;for(const f of Array.from(files).slice(0,100)){if(token!==revision||scope()!==account)return;if(!valid(f)||bytes+f.size>maxTotal||count>=100){skipped++;continue;}const row={id:crypto.randomUUID(),owner:account,name:f.name.slice(0,180),blob:f,added:Date.now()};await tx('readwrite',s=>s.put(row));bytes+=f.size;count++;added++;}if(token===revision){await load();status(added+' imported'+(skipped?' · '+skipped+' skipped (type or storage limit)':'')+'.');}}catch{status('Could not save audio. Browser storage may be full.');}finally{importing=false;}}
 for(const event of ['play','pause','ended','error'])audio.addEventListener(event,()=>{State.musicPlaying=!audio.paused&&!audio.ended;if(event==='ended'){if(kayRepeat&&selected){audio.currentTime=0;audio.play().catch(()=>{});}else move(1);}if(event==='error'&&selected)status('This audio cannot be played by your browser.');render();});
 for(const event of ['timeupdate','loadedmetadata','durationchange'])audio.addEventListener(event,progress);
 function open(){if(!current())return;const view=appViewOpen('music','Kay Music','<div class="utility-shell kay-music"><header class="utility-card kay-music-hero"><small>LOCAL / AUDIO</small><div class="kay-music-art" aria-hidden="true"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor"><circle cx="50" cy="50" r="42"/><circle cx="50" cy="50" r="30"/><circle cx="50" cy="50" r="18"/><circle cx="50" cy="50" r="5"/><path d="M77 13 58 44"/></svg></div><h2 data-music-title>Choose a track</h2><input data-music-seek type="range" min="0" max="0" value="0" step=".1" aria-label="Playback position"><span data-music-time>0:00 / 0:00</span><div class="kay-cloud-actions"><button data-music-prev>Previous</button><button data-music-toggle>Play</button><button data-music-next>Next</button><button data-music-shuffle>Shuffle</button><button data-music-repeat>Repeat</button></div><label class="kay-field"><span>Volume</span><input data-music-volume type="range" min="0" max="1" value="1" step=".05"></label></header><section class="utility-card"><label class="kay-field"><span>Import audio files</span><input data-music-import type="file" accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.opus,.flac,.webm" multiple></label><span>25 MB per track · 100 MB library · stored locally, not synced to the cloud.</span><p role="status" data-music-status>Loading library…</p></section><label class="kay-field"><span>Find music</span><input type="search" data-music-search placeholder="Search tracks"></label><div class="utility-list" data-music-list></div></div>');
 const $=q=>view.querySelector(q);
 const shuffleBtn=$('[data-music-shuffle]'),repeatBtn=$('[data-music-repeat]');
 const paintModes=()=>{shuffleBtn.textContent=kayShuffle?'Shuffle on':'Shuffle';repeatBtn.textContent=kayRepeat?'Repeat on':'Repeat';};
 shuffleBtn.onclick=()=>{kayShuffle=!kayShuffle;localStorage.setItem('kay_music_shuffle',kayShuffle?'1':'0');paintModes();status(kayShuffle?'Shuffle on. Next picks a random track.':'Shuffle off.');};
 repeatBtn.onclick=()=>{kayRepeat=!kayRepeat;localStorage.setItem('kay_music_repeat',kayRepeat?'1':'0');paintModes();status(kayRepeat?'Repeat on. This track loops.':'Repeat off.');};
 paintModes();
 $('[data-music-toggle]').onclick=toggle;$('[data-music-prev]').onclick=()=>move(-1);$('[data-music-next]').onclick=()=>move(1);$('[data-music-search]').oninput=render;$('[data-music-seek]').oninput=e=>{if(Number.isFinite(audio.duration))audio.currentTime=Number(e.target.value);};$('[data-music-volume]').value=audio.volume;$('[data-music-volume]').oninput=e=>audio.volume=Number(e.target.value);$('[data-music-import]').onchange=e=>{const files=Array.from(e.target.files);e.target.value='';importFiles(files);};render();load().then(()=>{if(view.isConnected)status('Library ready.');}).catch(()=>status('Local audio library unavailable.'));return view;}
 function erase(){reset();return new Promise((resolve,reject)=>{const req=indexedDB.deleteDatabase(dbName);req.onsuccess=resolve;req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Close other KayPhone tabs to erase music.'));});}
 function kayPulse(){const track=tracks.find(t=>t.id===selected);return {title:track?track.name:'',playing:!audio.paused&&!!selected,volume:audio.volume};}
 function setVolume(value){audio.volume=Math.max(0,Math.min(1,Number(value)||0));const slider=document.querySelector('#view-music [data-music-volume]');if(slider)slider.value=audio.volume;return audio.volume;}
 return {open,toggle,move,importFiles,reset,erase,kayPulse,setVolume};
})();
Apps.music={open:KayMusic.open,close:()=>safeCloseView('music')};
function handleMusicUpload(e){const files=Array.from(e.target.files||[]);e.target.value='';KayMusic.importFiles(files);}

const kayLocalPhotosKey='kay_local_photos_v1';
function kayLocalPhotos(){
 try{const rows=JSON.parse(localStorage.getItem(kayLocalPhotosKey)||'[]');return Array.isArray(rows)?rows.filter(r=>r&&typeof r.url==='string'&&r.url.startsWith('data:image/')):[];}catch{return[];}
}
function kaySaveLocalPhoto(name,url){
 const rows=kayLocalPhotos();
 rows.unshift({id:crypto.randomUUID(),name:String(name||'Photo').slice(0,120),url,at:Date.now()});
 const kept=rows.slice(0,40);
 if(JSON.stringify(kept).length>3500000)throw Error('Local photo storage is full. Delete a photo or sign in for cloud photos.');
 localStorage.setItem(kayLocalPhotosKey,JSON.stringify(kept));
 return kept[0];
}
let galleryItems = [];

Apps.photos = {
  open: function() {
    const old = document.getElementById('view-photos');
    if (old) old.remove();
    const view = getOrCreateView('photos', 'Photos',
      '<div style="padding:0 16px;margin-bottom:12px;"><div style="font-size:28px;font-weight:700;color:#fff;">Photos</div><div style="font-size:14px;color:var(--ios-text-secondary);" id="galleryCount">Loading...</div></div>' +
      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:3px;" id="galleryGrid"></div>',
      '<span data-upload="photo" style="cursor:pointer;">+</span>'
    );
    setTimeout(() => view.classList.add('open'), 10);
    State.currentApp = 'photos';
    renderGallery();
  },
  close: function() { const v = document.getElementById('view-photos'); if(v) v.classList.remove('open'); State.currentApp = null; }
};

async function renderGallery() {
  const grid = document.getElementById('galleryGrid');
  const countEl = document.getElementById('galleryCount');
  if (!grid) return;
  if (!Supa.isConfigured || !Supa.getUser()) {
    const local=kayLocalPhotos();
    galleryItems=local.map(r=>({name:r.name,url:r.url,localId:r.id}));
    if (countEl) countEl.textContent = local.length + (local.length === 1 ? ' item on this device' : ' items on this device');
    if (!local.length) { grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:60px 20px;color:var(--ios-text-secondary);"><div style="font-size:48px;margin-bottom:12px;">🖼️</div><div style="font-size:16px;font-weight:600;color:#fff;margin-bottom:6px;">No photos yet</div><div style="font-size:13px;margin-bottom:14px;">Add one with the + above, or take one in Camera. Guest photos stay on this device. Sign in with Kay ID for cloud photos on every device.</div><button type="button" data-upload="photo" style="padding:10px 18px;border-radius:12px;border:0;background:var(--ios-blue);color:#fff;font-weight:700;cursor:pointer;">Add a photo</button></div>'; return; }
    grid.innerHTML = galleryItems.map(function(item, i) {
      return '<div style="aspect-ratio:1;background:#222;background-size:cover;background-position:center;cursor:pointer;background-image:url(\'' + item.url + '\')" data-photoidx="' + i + '"></div>';
    }).join('');
    return;
  }
  const files = await Supa.photos.list();
  if (countEl) countEl.textContent = files.length + (files.length === 1 ? ' item' : ' items');
  if (!files.length) { grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:80px 20px;color:var(--ios-text-secondary);"><div style="font-size:48px;margin-bottom:12px;">🖼️</div><div style="font-size:16px;font-weight:600;color:#fff;">No Photos Yet</div></div>'; galleryItems = []; return; }
  const withUrls = await Promise.all(files.map(async f => ({ name: f.name, url: await Supa.photos.getSignedUrl(f.name) })));
  galleryItems = withUrls.filter(f => f.url);
  grid.innerHTML = galleryItems.map(function(item, i) {
    return '<div style="aspect-ratio:1;background:#222;background-size:cover;background-position:center;cursor:pointer;background-image:url(\'' + item.url.replace(/'/g, "\\'") + '\')" data-photoidx="' + i + '"></div>';
  }).join('');
}

function viewPhoto(index) {
  const item = galleryItems[index];
  if (!item) return;
  const old = document.getElementById('view-photo-lightbox');
  if (old) old.remove();
  const view = getOrCreateView('photo-lightbox', 'Photo',
    '<div style="display:flex;align-items:center;justify-content:center;height:100%;padding:16px;">' +
      '<img src="' + item.url + '" style="max-width:100%;max-height:100%;border-radius:12px;object-fit:contain;">' +
    '</div>',
    '<a href="' + item.url + '" download="' + escapeAttr(item.name||'kay-photo') + '" style="cursor:pointer;color:#fff;text-decoration:none;margin-right:14px;" aria-label="Download photo">⬇</a><span data-photodelete="' + escapeAttr(item.name) + '" data-photolocal="' + escapeAttr(item.localId||'') + '" style="cursor:pointer;color:var(--ios-red);">🗑</span>'
  );
  setTimeout(() => view.classList.add('open'), 10);
}

document.addEventListener('click', async function(e) {
  const p = e.target.closest('[data-photoidx]');
  if (p) { viewPhoto(parseInt(p.dataset.photoidx)); return; }
  const del = e.target.closest('[data-photodelete]');
  if (del) {
    if (!confirm('Delete this photo?')) return;
    const localId=del.dataset.photolocal;
    if (localId) {
      localStorage.setItem(kayLocalPhotosKey,JSON.stringify(kayLocalPhotos().filter(r=>r.id!==localId)));
    } else {
      await Supa.photos.remove(del.dataset.photodelete);
    }
    safeCloseView('photo-lightbox');
    renderGallery();
    showToast('🗑', 'Photo deleted');
  }
});


