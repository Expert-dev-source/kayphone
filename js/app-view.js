function getOrCreateView(appId, title, html, actions) {
  const existing = document.getElementById('view-' + appId);
  if (existing) existing.remove();
  const view = document.createElement('div');
  view.id = 'view-' + appId;
  view.className = 'app-view';
  view.dataset.viewid = appId;
  view.innerHTML =
    '<div class="app-view-header">' +
      '<button type="button" class="app-view-back" aria-label="Back" data-closeid="' + appId + '"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m14 5-7 7 7 7M7 12h14"/></svg></button>' +
      '<span class="app-view-title">' + escapeHtml(title) + '</span>' +
      (actions ? '<div class="app-view-actions">' + actions + '</div>' : '') +
    '</div>' +
    '<div class="app-view-body">' + html + '</div>';
  document.getElementById('appViews').appendChild(view);
  return view;
}
async function openCustomApp(app) {
  if (window.KayStudio && typeof KayStudio.openApp === 'function') return KayStudio.openApp(app);
  showToast('!', 'App runtime unavailable. Reload KayPhone.');
}

let kayAssistantRecognition = null;
let kayAssistantListening = false;
let kayAssistantHistory = [];

function openAssistant() {
  if(!window.requireKayAccount?.())return;
  const view = document.getElementById('assistantView');
  if (!view) return;
  view.classList.add('open');
  renderAssistantHistory();
  if(!document.getElementById('kayCloudAI')){
    const control=document.createElement('button');control.id='kayCloudAI';control.type='button';control.textContent='Ask cloud AI';
    const input=document.getElementById('assistantInput');input.parentElement.append(control);
    control.addEventListener('click',async()=>{const prompt=input.value.trim();if(!prompt)return;if(!Supa.getUser()){addAssistantMessage('assistant','Sign in with Kay ID to use cloud AI.');return;}if(prompt.length>2000){addAssistantMessage('assistant','Use at most 2,000 characters.');return;}if(!confirm('Send this prompt to the cloud AI provider? Do not include confidential information.'))return;const account=Supa.getUser().id;control.disabled=true;input.value='';addAssistantMessage('user',prompt);try{const answer=await Supa.askCloudAI(prompt);if(Supa.getUser()?.id===account)addAssistantMessage('assistant',answer);}catch(e){if(Supa.getUser()?.id===account)addAssistantMessage('assistant',e.message||'Cloud AI unavailable.');}finally{control.disabled=false;}});
  }
  const input = document.getElementById('assistantInput');
  if (input) setTimeout(function() { input.focus(); }, 180);
  if (!kayAssistantHistory.length) {
    addAssistantMessage('assistant', 'Hi, I’m Kay AI. I can open apps, check your time and weather, control Focus, adjust volume, and help you find your way around KayPhone.');
  }
  const status = document.getElementById('assistantStatus');
  if (status) status.textContent = ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) ? 'Local commands · voice ready' : 'Local commands · text mode';
}

function closeAssistant() {
  const view = document.getElementById('assistantView');
  if (view) view.classList.remove('open');
  if(State.currentApp==='assistant')State.currentApp=null;
  stopAssistantListening();
  if (window.speechSynthesis) window.speechSynthesis.cancel();
}

function renderAssistantHistory() {
  const box = document.getElementById('assistantMessages');
  if (!box) return;
  box.innerHTML = kayAssistantHistory.map(function(m) {
    return '<div class="assistant-message ' + m.role + '"><div>' + escapeHtml(m.text) + '</div></div>';
  }).join('');
  box.scrollTop = box.scrollHeight;
}

function addAssistantMessage(role, text) {
  kayAssistantHistory.push({role:role, text:String(text)});
  if (kayAssistantHistory.length > 30) kayAssistantHistory.shift();
  renderAssistantHistory();
}

function submitAssistantPrompt(prompt) {
  const input = document.getElementById('assistantInput');
  const text = (prompt || (input && input.value) || '').trim();
  if (!text) return;
  if (input) input.value = '';
  addAssistantMessage('user', text);
  const reply = processAssistantCommand(text);
  if (reply) {
    setTimeout(function() {
      addAssistantMessage('assistant', reply.text);
      speakAssistant(reply.text);
      if (reply.action) setTimeout(reply.action, 450);
    }, 180);
  }
}

function speakAssistant(text) {
  if (!window.speechSynthesis || localStorage.getItem('kayv3_ai_speech') === 'false') return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1.02; utterance.pitch = 1.02; utterance.volume = 0.8;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

function toggleAssistantListening() {
  if (kayAssistantListening) { stopAssistantListening(); return; }
  if(!window.KayCapabilities?.allowed('microphone')){showToast('i','Microphone disabled in Kay privacy settings.');return;}
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    addAssistantMessage('assistant', 'Voice input is not available in this browser. You can still type to me.');
    return;
  }
  kayAssistantRecognition = new SpeechRecognition();
  kayAssistantRecognition.lang = 'en-US';
  kayAssistantRecognition.interimResults = false;
  kayAssistantRecognition.maxAlternatives = 1;
  kayAssistantRecognition.onstart = function() { kayAssistantListening = true; updateAssistantMic(true); };
  kayAssistantRecognition.onresult = function(e) { submitAssistantPrompt(e.results[0][0].transcript); };
  kayAssistantRecognition.onerror = function() { addAssistantMessage('assistant', 'I couldn’t hear that. Try again or type your request.'); stopAssistantListening(); };
  kayAssistantRecognition.onend = stopAssistantListening;
  try { kayAssistantRecognition.start(); } catch(e) { stopAssistantListening(); }
}

function stopAssistantListening() {
  kayAssistantListening = false;
  if (kayAssistantRecognition) { try { kayAssistantRecognition.stop(); } catch(e) {} }
  kayAssistantRecognition = null;
  updateAssistantMic(false);
}

function updateAssistantMic(active) {
  const mic = document.getElementById('assistantMic');
  const status = document.getElementById('assistantStatus');
  if (mic) { mic.classList.toggle('listening', active); mic.textContent = active ? '■' : '●'; }
  if (status && active) status.textContent = 'Listening…';
}

function processAssistantCommand(command) {
  const cmd = command.toLowerCase().replace(/[?!.,]/g, ' ');
  const appMap = {widgetflow:'widgetflow',studio:'studio',space:'space',kaybook:'kaybook',kaychat:'kaychat',kaytok:'kaytok',kaytube:'kaytube',kaygram:'kaygram',kaypay:'kaypay',reminders:'reminders',stocks:'stocks',browser:'safari',safari:'safari',voice:'voicememos',arcade:'games',music:'music',phone:'phone',messages:'messages',camera:'camera',photos:'photos',settings:'settings',weather:'weather',maps:'maps',calendar:'calendar',clock:'clock',notes:'notes',calculator:'calculator',files:'files',games:'games',store:'store',health:'health'};
  for (const [name, id] of Object.entries(appMap)) {
    if ((cmd.includes('open ') || cmd.includes('launch ') || cmd.includes('show ')) && cmd.includes(name)) {
      return {text:'Opening ' + name.charAt(0).toUpperCase() + name.slice(1) + '.', action:function() { closeAssistant(); setTimeout(function() { openApp(id); }, 220); }};
    }
  }
  const calcMatch = command.match(/(?:calculate|what is|what's)\s+([0-9][0-9+\-*/x×÷(). %]*)/i);
  if (calcMatch && typeof calculateKayExpression === 'function') {
    try {
      const expr = calcMatch[1].replace(/\*/g,'×').replace(/\//g,'÷').replace(/-/g,'−').replace(/x/gi,'×').replace(/\s+/g,'');
      return {text: calcMatch[1].trim() + ' = ' + calculateKayExpression(expr)};
    } catch { return {text:'I could not calculate that. Try numbers with + - * / and %.'}; }
  }
  const remindMatch = command.match(/remind me to\s+(.+)/i);
  if (remindMatch) {
    const text = remindMatch[1].trim().slice(0,500);
    try {
      const rows = JSON.parse(localStorage.getItem('kayv3_reminders_local') || '[]');
      rows.push({id:crypto.randomUUID(),text,due_date:null,done:false});
      localStorage.setItem('kayv3_reminders_local', JSON.stringify(rows));
      return {text:'Reminder saved: ' + text + '. Open Reminders to add a due date.'};
    } catch { return {text:'I could not save that reminder on this device.'}; }
  }
  const noteMatch = command.match(/(?:note|remember)[:\s]+(.+)/i);
  if (noteMatch && !cmd.includes('open ')) {
    const text = noteMatch[1].trim().slice(0,2000);
    try {
      const rows = JSON.parse(localStorage.getItem('kayv3_notes_local') || '[]');
      rows.unshift({id:crypto.randomUUID(),title:text.slice(0,60),body:text});
      localStorage.setItem('kayv3_notes_local', JSON.stringify(rows));
      return {text:'Note saved. Open Notes to edit it.'};
    } catch { return {text:'I could not save that note on this device.'}; }
  }
  if (cmd.includes('time') || cmd.includes('what time')) return {text:'It’s ' + new Date().toLocaleTimeString([], {hour:'numeric', minute:'2-digit'}) + '.'};
  if (cmd.includes('date') || cmd.includes('what day')) return {text:'Today is ' + new Date().toLocaleDateString([], {weekday:'long', month:'long', day:'numeric'}) + '.'};
  if (cmd.includes('weather') || cmd.includes('temperature')) {
    return {text:State.weatherData ? 'It’s ' + Math.round(State.weatherData.current.temperature_2m) + '° and ' + getWeatherCondition(State.weatherData.current.weather_code).toLowerCase() + '.' : 'Weather is not available yet. Open Weather to allow location access.'};
  }
  if (cmd.includes('battery') || cmd.includes('charge')) {
    const value = document.getElementById('lockBatteryPct');
    return {text:'Your battery is at ' + (value ? value.textContent : '84%') + '.'};
  }
  if (cmd.includes('focus') || cmd.includes('do not disturb')) {
    const turnOff = cmd.includes('off') || cmd.includes('disable');
    if (typeof setFocus === 'function') setFocus(turnOff ? 'off' : 'work');
    return {text:turnOff ? 'Focus is off.' : 'Focus is on. I’ll keep distractions quiet.'};
  }
  if (cmd.includes('volume') && (cmd.includes('up') || cmd.includes('louder'))) { showVolume(10); return {text:'Volume increased.'}; }
  if (cmd.includes('volume') && (cmd.includes('down') || cmd.includes('quieter'))) { showVolume(-10); return {text:'Volume decreased.'}; }
  if (cmd.includes('flashlight') || cmd.includes('torch')) { toggleFlashlight(); return {text:'Flashlight ' + (document.getElementById('flashlightOverlay').classList.contains('on') ? 'on.' : 'off.')}; }
  if (cmd.includes('lock') && cmd.includes('phone')) return {text:'Locking KayPhone.', action:function() { closeAssistant(); lockPhone(); }};
  if (cmd.includes('help') || cmd.includes('what can you do')) return {text:'Try “open Widgetflow”, “calculate 15% of 200” as 200×15%, “remind me to call home”, “note: buy milk”, “what’s the weather?”, or “lock my phone”. For open questions, use Ask cloud AI.'};
  if (cmd.includes('joke')) return {text:'Why did the phone go to therapy? It had too many unresolved notifications.'};
  return {text:'I can help with KayPhone actions. Try asking me to open an app, check the time, check weather, control Focus, change volume, or lock the phone.'};
}

document.addEventListener('click', function(e) {
  const prompt = e.target.closest('[data-assistant-prompt]');
  if (prompt) submitAssistantPrompt(prompt.dataset.assistantPrompt);
});
document.addEventListener('keypress', function(e) {
  if (e.key === 'Enter' && e.target.id === 'assistantInput') submitAssistantPrompt();
});

const Apps = {};

new MutationObserver(records=>{const cleanup=v=>{if(v&&typeof v.kayCleanup==='function'){const fn=v.kayCleanup;v.kayCleanup=null;try{fn();}catch(e){console.warn('App cleanup:',e.message);}}};for(const r of records){if(r.type==='attributes'&&r.target.matches('.app-view')&&!r.target.classList.contains('open'))cleanup(r.target);for(const n of r.removedNodes||[])if(n instanceof Element){if(n.matches('.app-view'))cleanup(n);n.querySelectorAll('.app-view').forEach(cleanup);}}}).observe(document.getElementById('appViews'),{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
