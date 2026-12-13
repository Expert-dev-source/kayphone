/* Functional local utilities, without invented sensor readings or account balances. */
(function(){
'use strict';
const fmt=ms=>{const sec=Math.max(0,Math.ceil(ms/1000));return [Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(x=>String(x).padStart(2,'0')).join(':');};
let deadline=0,remaining=0,stopwatchStart=0,stopwatchElapsed=0,timerOwner=null,completed=false,kayLaps=[];
function clockScope(){const owner=Supa.canEnter()?(Supa.getUser()?.id||'local'):null;if(owner!==timerOwner){timerOwner=owner;deadline=remaining=stopwatchStart=stopwatchElapsed=0;completed=false;}return owner;}
function kayAlarms(){
 const owner=clockScope();
 if(!owner)return [];
 try{const rows=JSON.parse(localStorage.getItem('kay_alarms_v1_'+owner)||'[]');return Array.isArray(rows)?rows.filter(r=>r&&/^\d{2}:\d{2}$/.test(r.time)):[];}catch{return [];}
}
function kaySaveAlarms(rows){const owner=clockScope();if(owner)localStorage.setItem('kay_alarms_v1_'+owner,JSON.stringify(rows.slice(0,20)));}
function checkTimer(){
 if(!clockScope())return;
 if(deadline&&deadline<=Date.now()){deadline=remaining=0;completed=true;window.KaySession?.notify('Clock','Timer complete','Your countdown has finished.','clock','◷');}
 const now=new Date();
 const stamp=now.toISOString().slice(0,10)+' '+String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
 const alarms=kayAlarms();
 let changed=false;
 for(const alarm of alarms){
  if(alarm.on!==false&&alarm.time===stamp.slice(11)&&alarm.fired!==stamp){
   alarm.fired=stamp;changed=true;
   window.KaySession?.notify('Clock','Alarm · '+alarm.time,alarm.label||'Your alarm is ringing.','clock','◷');
   haptic('heavy');
  }
 }
 if(changed)kaySaveAlarms(alarms);
}
setInterval(checkTimer,1000);document.addEventListener('visibilitychange',checkTimer);
window.KayClock={resetSession(){timerOwner=null;deadline=remaining=stopwatchStart=stopwatchElapsed=0;completed=false;kayLaps=[];}};
Apps.clock={open(){
 clockScope();checkTimer();
 const view=appViewOpen('clock','Clock','<div class="utility-shell clock-shell"><div id="kayClockTime">--:--</div><div id="kayClockDate"></div><section class="utility-card"><b>World clock</b><div class="kay-clock-grid" data-world></div></section><section class="utility-card"><b>Timer</b><div class="kay-timer-display" data-countdown>00:00:00</div><label class="kay-field"><span>Minutes (1–1440)</span><input type="number" min="1" max="1440" value="5" data-minutes></label><div class="kay-cloud-actions"><button data-timer-start>Start</button><button data-timer-reset>Reset</button></div><span data-timer-status>Runs while KayPhone is open, even when you leave Clock. Closed or suspended browsers may delay alerts.</span></section><section class="utility-card"><b>Stopwatch</b><div class="kay-timer-display" data-stopwatch>00:00:00</div><div class="kay-cloud-actions"><button data-stopwatch-start>Start</button><button data-stopwatch-lap>Lap</button><button data-stopwatch-reset>Reset</button></div><div data-laps></div></section><section class="utility-card"><b>Alarms</b><form data-alarm-form><label class="kay-field"><span>Time</span><input name="time" type="time" required></label><label class="kay-field"><span>Label</span><input name="label" maxlength="60" placeholder="e.g. Wake up, Class"></label><button>Add alarm</button></form><span>Alarms ring while KayPhone is open. Closed or suspended browsers may delay them.</span><div data-alarms></div></section></div>');
 const $=s=>view.querySelector(s),world=$('[data-world]');
 const zones=[['London','Europe/London'],['New York','America/New_York'],['Lagos','Africa/Lagos'],['Tokyo','Asia/Tokyo']];
 const clocks=zones.map(([name,zone])=>{const el=document.createElement('div');const label=document.createElement('small');label.textContent=name;const value=document.createElement('strong');el.append(label,value);world.append(el);return [zone,value];});
 function tick(){const now=Date.now(),d=new Date(now);$('#kayClockTime').textContent=d.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});$('#kayClockDate').textContent=d.toLocaleDateString([], {weekday:'long',month:'long',day:'numeric'});for(const [zone,node] of clocks)node.textContent=d.toLocaleTimeString([],{timeZone:zone,hour:'2-digit',minute:'2-digit'});checkTimer();if(completed){$('[data-timer-status]').textContent='Timer complete';$('[data-timer-start]').textContent='Start';} $('[data-countdown]').textContent=fmt(deadline?deadline-now:remaining);$('[data-stopwatch]').textContent=fmt(stopwatchElapsed+(stopwatchStart?now-stopwatchStart:0));}
 $('[data-timer-start]').textContent=deadline?'Pause':remaining?'Resume':'Start';
 $('[data-stopwatch-start]').textContent=stopwatchStart?'Pause':'Start';
 $('[data-timer-start]').onclick=()=>{if(deadline){remaining=Math.max(0,deadline-Date.now());deadline=0;$('[data-timer-start]').textContent='Resume';}else{const n=Number($('[data-minutes]').value);if(!remaining&&(!Number.isInteger(n)||n<1||n>1440))return;completed=false;deadline=Date.now()+(remaining||n*60000);$('[data-timer-start]').textContent='Pause';$('[data-timer-status]').textContent='Timer running · no background alarm guarantee';}tick();};
 $('[data-timer-reset]').onclick=()=>{deadline=remaining=0;completed=false;$('[data-timer-start]').textContent='Start';$('[data-timer-status]').textContent='Timer reset';tick();};
 $('[data-stopwatch-start]').onclick=()=>{if(stopwatchStart){stopwatchElapsed+=Date.now()-stopwatchStart;stopwatchStart=0;$('[data-stopwatch-start]').textContent='Resume';}else{stopwatchStart=Date.now();$('[data-stopwatch-start]').textContent='Pause';}tick();};
 $('[data-stopwatch-reset]').onclick=()=>{stopwatchStart=stopwatchElapsed=0;$('[data-stopwatch-start]').textContent='Start';tick();};
 function renderLaps(){
  const box=$('[data-laps]');box.replaceChildren();
  kayLaps.forEach((lap,i)=>{
   const line=document.createElement('div');line.className='kay-record-heading';
   const label=document.createElement('small');label.textContent='Lap '+(i+1);
   const value=document.createElement('strong');value.textContent=fmt(lap);
   line.append(label,value);box.append(line);
  });
 }
 $('[data-stopwatch-lap]').onclick=()=>{
  const total=stopwatchElapsed+(stopwatchStart?Date.now()-stopwatchStart:0);
  if(!total)return;
  kayLaps.push(total);renderLaps();
 };
 const baseReset=$('[data-stopwatch-reset]').onclick;
 $('[data-stopwatch-reset]').onclick=()=>{baseReset();kayLaps=[];renderLaps();};
 function renderAlarms(){
  const box=$('[data-alarms]');box.replaceChildren();
  const alarms=kayAlarms();
  if(!alarms.length){box.textContent='No alarms yet.';return;}
  for(const alarm of alarms){
   const line=document.createElement('div');line.className='kay-record-heading';
   const label=document.createElement('span');
   const time=document.createElement('strong');time.textContent=alarm.time;
   label.append(time,document.createTextNode(alarm.label?' · '+alarm.label:''));
   const toggle=document.createElement('button');toggle.type='button';toggle.textContent=alarm.on===false?'Off':'On';
   toggle.onclick=()=>{alarm.on=alarm.on===false;alarm.fired='';kaySaveAlarms(alarms);renderAlarms();};
   const remove=document.createElement('button');remove.type='button';remove.textContent='Delete';
   remove.onclick=()=>{kaySaveAlarms(alarms.filter(r=>r!==alarm));renderAlarms();};
   line.append(label,toggle,remove);box.append(line);
  }
 }
 view.querySelector('[data-alarm-form]').onsubmit=e=>{
  e.preventDefault();
  const alarms=kayAlarms();
  alarms.push({id:crypto.randomUUID(),time:e.target.elements.time.value,label:e.target.elements.label.value.trim(),on:true,fired:''});
  alarms.sort((a,b)=>a.time.localeCompare(b.time));
  kaySaveAlarms(alarms);e.target.reset();renderAlarms();
 };
 renderLaps();renderAlarms();
 const interval=setInterval(tick,1000);view.kayCleanup=()=>clearInterval(interval);tick();return view;
},close(){safeCloseView('clock');}};

Apps.health={open(){
 const owner=Supa.getUser()?.id||'guest';
 const key='kay_health_v1_'+owner;
 const today=new Date().toISOString().slice(0,10);
 let rows=[];
 try{rows=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(rows))rows=[];}catch{rows=[];}
 rows=rows.filter(r=>r&&typeof r.day==='string'&&Number.isFinite(r.activity)&&Number.isFinite(r.sleep));
 const view=appViewOpen('health','Health','<div class="utility-shell kay-cloud-shell"><header class="utility-card kay-cloud-hero"><small>MANUAL WELLNESS</small><h2>Your daily check-in</h2><span>Record activity and sleep yourself. No device sensor, diagnosis or medical monitoring is connected. Entries stay on this device.</span></header><form class="utility-card"><label class="kay-field"><span>Day</span><input name="day" type="date" required></label><label class="kay-field"><span>Activity minutes</span><input name="activity" type="number" min="0" max="1440" required></label><label class="kay-field"><span>Sleep hours the night before</span><input name="sleep" type="number" min="0" max="24" step=".5" required></label><button>Save check-in</button></form><p class="utility-note" role="status" data-health-status></p><section class="utility-card"><b>Last 7 check-ins</b><div data-health-bars></div><span data-health-average></span></section><div class="utility-list" data-health-list></div><div class="utility-note">For personal reference, not medical advice.</div></div>');
 const form=view.querySelector('form'),status=view.querySelector('[data-health-status]'),list=view.querySelector('[data-health-list]'),bars=view.querySelector('[data-health-bars]');
 form.elements.day.value=today;
 const existing=rows.find(r=>r.day===today);
 if(existing){form.elements.activity.value=existing.activity;form.elements.sleep.value=existing.sleep;}
 function render(){
  rows.sort((a,b)=>b.day.localeCompare(a.day));
  const recent=rows.slice(0,7).slice().reverse();
  bars.replaceChildren();
  if(!recent.length)bars.textContent='No check-ins yet. Save today above and your week appears here.';
  const peak=Math.max(60,...recent.map(r=>r.activity));
  for(const row of recent){
   const line=document.createElement('div');line.className='kay-health-line';
   const label=document.createElement('small');label.textContent=row.day.slice(5);
   const track=document.createElement('div');track.className='kay-health-track';
   const fill=document.createElement('div');fill.className='kay-health-fill';fill.style.width=Math.round(row.activity/peak*100)+'%';
   track.append(fill);
   const value=document.createElement('small');value.textContent=row.activity+' min';
   line.append(label,track,value);bars.append(line);
  }
  view.querySelector('[data-health-average]').textContent=recent.length?'Average activity '+Math.round(recent.reduce((n,r)=>n+r.activity,0)/recent.length)+' min · average sleep '+(recent.reduce((n,r)=>n+r.sleep,0)/recent.length).toFixed(1)+' h':'';
  list.replaceChildren();
  for(const row of rows.slice(0,30)){
   const card=document.createElement('article');card.className='utility-card kay-record';
   const head=document.createElement('div');head.className='kay-record-heading';
   const title=document.createElement('b');title.textContent=row.day;
   const remove=document.createElement('button');remove.type='button';remove.textContent='Delete';
   remove.onclick=()=>{rows=rows.filter(r=>r!==row);localStorage.setItem(key,JSON.stringify(rows));render();status.textContent='Check-in deleted.';};
   head.append(title,remove);
   const meta=document.createElement('span');meta.textContent=row.activity+' activity minutes · '+row.sleep+' sleep hours';
   card.append(head,meta);list.append(card);
  }
 }
 form.onsubmit=e=>{
  e.preventDefault();
  const day=form.elements.day.value,activity=Number(form.elements.activity.value),sleep=Number(form.elements.sleep.value);
  if(!day||!Number.isFinite(activity)||!Number.isFinite(sleep)||activity<0||activity>1440||sleep<0||sleep>24){status.textContent='Check the day, activity and sleep values.';return;}
  rows=rows.filter(r=>r.day!==day);
  rows.push({day,activity,sleep});
  rows=rows.slice(-365);
  try{localStorage.setItem(key,JSON.stringify(rows));}catch{status.textContent='Could not save. Browser storage may be full.';return;}
  render();status.textContent='Check-in saved on this device.';
 };
 render();return view;
},close(){safeCloseView('health');}};
Apps.voicememos={open(){
 const view=appViewOpen('voicememos','Voice Memos','<div class="utility-shell"><header class="utility-card kay-cloud-hero"><small>VOICE CAPTURE</small><h2>Record a thought</h2><span>Microphone access starts only when you press Record.</span></header><div class="utility-card voice-card"><div id="kayVoiceStatus" role="status">Ready to record</div><button id="kayVoiceRecord">Record</button><audio id="kayVoicePlayback" controls hidden></audio><button data-download hidden>Download recording</button><button data-cloud-save hidden>Save privately to Kay ID</button></div><div class="utility-note">Recordings stay in this session unless you explicitly download or save to your account.</div><section class="utility-card" data-voice-saved-wrap hidden><b>Saved to your account</b><div data-voice-saved></div></section></div>');
 const btn=view.querySelector('#kayVoiceRecord'),status=view.querySelector('#kayVoiceStatus'),audio=view.querySelector('audio'),download=view.querySelector('[data-download]'),save=view.querySelector('[data-cloud-save]');
 let rec=null,stream=null,blob=null,url=null,closed=false,parts=[],timer=null,pending=false;
 const account=Supa.getUser()?.id;
 function release(){if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;clearTimeout(timer);}
 function clear(){if(url)URL.revokeObjectURL(url);url=null;blob=null;audio.removeAttribute('src');audio.hidden=true;download.hidden=true;save.hidden=true;}
 btn.onclick=async()=>{if(pending||closed)return;if(rec?.state==='recording'){rec.stop();release();btn.disabled=true;return;}pending=true;btn.disabled=true;try{stream=await KayCapabilities.media('microphone',{audio:true});if(closed){release();return;}rec=new MediaRecorder(stream);clear();parts=[];rec.ondataavailable=e=>{if(!closed)parts.push(e.data);};rec.onstop=()=>{release();btn.disabled=false;btn.textContent='Record';if(closed)return;blob=new Blob(parts,{type:rec.mimeType||'audio/webm'});if(!blob.size||blob.size>4*1024*1024){clear();status.textContent='Recording empty or too large. Try again.';return;}url=URL.createObjectURL(blob);audio.src=url;audio.hidden=false;download.hidden=false;save.hidden=!account;status.textContent='Recording ready';};rec.onerror=()=>{release();btn.disabled=false;btn.textContent='Record';status.textContent='Recording failed';};rec.start();timer=setTimeout(()=>{if(rec?.state==='recording')rec.stop();release();},300000);btn.textContent='Stop';status.textContent='Recording · 5 minute limit';}catch(e){release();status.textContent='Microphone unavailable or permission denied.';}finally{pending=false;if(!closed)btn.disabled=false;}};
 const ext=()=>blob?.type.includes('mp4')?'m4a':blob?.type.includes('ogg')?'ogg':'webm';
 download.onclick=()=>{if(!url)return;const a=document.createElement('a');a.href=url;a.download='kay-recording.'+ext();a.click();};
 save.onclick=async()=>{if(!blob||!account||account!==Supa.getUser()?.id)return;save.disabled=true;try{const name='recording_'+crypto.randomUUID()+'.'+ext();const path=await Supa.files.upload(name,blob,blob.type);if(!closed)status.textContent=path?'Saved in your private Files app.':'Save failed. Download to keep your recording.';}catch(e){if(!closed)status.textContent='Save failed. Download to keep your recording.';}finally{save.disabled=false;}};
 const savedWrap=view.querySelector('[data-voice-saved-wrap]'),savedBox=view.querySelector('[data-voice-saved]');
 let savedUrl=null;
 async function loadSaved(){
  if(!account||closed)return;
  try{
   const rows=(await Supa.files.list()).filter(f=>/^recording_/.test(f.name.replace(/^[0-9a-f-]{36}_/,'')));
   if(closed)return;
   savedWrap.hidden=false;savedBox.replaceChildren();
   if(!rows.length){savedBox.textContent='No saved recordings yet. Record one and save it privately.';return;}
   for(const row of rows.slice(0,30)){
    const line=document.createElement('div');line.className='kay-record-heading';
    const label=document.createElement('small');label.textContent=row.created_at?new Date(row.created_at).toLocaleString():row.name;
    const play=document.createElement('button');play.type='button';play.textContent='Play';
    play.onclick=async()=>{
     play.disabled=true;
     try{
      const data=await Supa.files.download(row.name);
      if(!data)throw Error('Download failed');
      if(savedUrl)URL.revokeObjectURL(savedUrl);
      savedUrl=URL.createObjectURL(data);audio.src=savedUrl;audio.hidden=false;await audio.play();
      status.textContent='Playing saved recording.';
     }catch{status.textContent='Could not play that recording.';}
     finally{play.disabled=false;}
    };
    const remove=document.createElement('button');remove.type='button';remove.textContent='Delete';
    remove.onclick=async()=>{if(!confirm('Delete this saved recording?'))return;if(await Supa.files.remove(row.name)){status.textContent='Recording deleted.';loadSaved();}else status.textContent='Delete failed.';};
    line.append(label,play,remove);savedBox.append(line);
   }
  }catch{if(!closed){savedWrap.hidden=false;savedBox.textContent='Saved recordings could not load. Reopen to retry.';}}
 }
 const savedSave=save.onclick;
 save.onclick=async()=>{await savedSave();loadSaved();};
 loadSaved();
 view.kayCleanup=()=>{closed=true;if(rec?.state==='recording')rec.stop();release();clear();parts=[];if(savedUrl)URL.revokeObjectURL(savedUrl);};return view;
},close(){const v=document.getElementById('view-voicememos');if(v)v.remove();State.currentApp=null;}};
})();
