(function(){
'use strict';
let owner=null,seenMessages=null,checking=false,dueChecking=false;
const drafts=new Map(),eventKeys=new Set();
let kayPrefs=null;
function scope(){return Supa.canEnter()?(Supa.getUser()?.id||'local'):null;}
function kayStoreKey(kind){return 'kayv3_'+kind+'_'+encodeURIComponent(owner||'none');}
function kayCleanNote(raw){
 if(!raw||typeof raw!=='object')return null;
 const createdAt=Number(raw.createdAt);
 if(!raw.id||!raw.action||!Number.isFinite(createdAt))return null;
 return {id:String(raw.id).slice(0,80),app:String(raw.app||'KayPhone').slice(0,60),title:String(raw.title||'').slice(0,160),body:String(raw.body||'').slice(0,500),action:String(raw.action).slice(0,80),icon:String(raw.icon||'•').slice(0,8),createdAt,read:!!raw.read,key:raw.key?String(raw.key).slice(0,160):null,silenced:['focus','quiet','muted'].includes(raw.silenced)?raw.silenced:null};
}
function kayLoadStore(){
 notifications=[];eventKeys.clear();kayPrefs=null;
 if(!owner)return;
 try{
  const saved=JSON.parse(localStorage.getItem(kayStoreKey('notifs'))||'[]');
  if(Array.isArray(saved))notifications=saved.map(kayCleanNote).filter(Boolean).sort((a,b)=>b.createdAt-a.createdAt).slice(0,100);
 }catch{}
 for(const note of notifications)if(note.key)eventKeys.add(note.key);
 try{kayPrefs=JSON.parse(localStorage.getItem(kayStoreKey('notif_prefs'))||'null');}catch{}
 kayPrefs=kayCleanPrefs(kayPrefs);
}
function kayCleanPrefs(raw){
 const quiet=raw&&typeof raw.quiet==='object'?raw.quiet:{};
 const time=value=>/^\d{2}:\d{2}$/.test(value||'')?value:null;
 return {
  quiet:{on:!!quiet.on,start:time(quiet.start)||'22:00',end:time(quiet.end)||'07:00'},
  muted:raw&&raw.muted&&typeof raw.muted==='object'?Object.fromEntries(Object.entries(raw.muted).filter(([,v])=>v).map(([k])=>[String(k).slice(0,80),true])):{},
  lockPreview:!raw||raw.lockPreview!==false
 };
}
function kaySaveStore(){
 if(!owner)return;
 try{localStorage.setItem(kayStoreKey('notifs'),JSON.stringify(notifications.slice(0,100)));}catch{}
}
function kaySavePrefs(){
 if(!owner)return;
 try{localStorage.setItem(kayStoreKey('notif_prefs'),JSON.stringify(kayPrefs));}catch{}
}
function prefs(){
 if(!sync())return kayCleanPrefs(null);
 return JSON.parse(JSON.stringify(kayPrefs));
}
function setPrefs(patch){
 if(!sync()||!patch||typeof patch!=='object')return prefs();
 kayPrefs=kayCleanPrefs({...kayPrefs,...patch,quiet:{...kayPrefs.quiet,...(patch.quiet||{})},muted:patch.muted||kayPrefs.muted});
 kaySavePrefs();badge();
 return prefs();
}
function kayQuietNow(date=new Date()){
 if(!kayPrefs?.quiet.on)return false;
 const mins=date.getHours()*60+date.getMinutes();
 const [sh,sm]=kayPrefs.quiet.start.split(':').map(Number),[eh,em]=kayPrefs.quiet.end.split(':').map(Number);
 const start=sh*60+sm,end=eh*60+em;
 return start===end||(start<end?mins>=start&&mins<end:mins>=start||mins<end);
}
function kaySilence(action){
 if(kayPrefs?.muted[action])return 'muted';
 if(document.body.dataset.focus==='work')return 'focus';
 if(kayQuietNow())return 'quiet';
 return null;
}
function sync(){
 const next=scope();if(next===owner)return next;
 owner=next;window.KayMusic?.reset();if(typeof KayMusic!=='undefined')KayMusic.reset();window.KayClock?.resetSession();drafts.clear();seenMessages=null;
 kayLoadStore();
 if(typeof kayAssistantHistory!=='undefined')kayAssistantHistory=[];
 badge();
 if(owner)setTimeout(checkDue,0);
 return next;
}
function badge(){
 for(const app of installedApps)app.badge=Math.min(99,notifications.filter(n=>n.action===app.id&&!n.read&&n.silenced!=='muted').length);
 if(typeof renderHome==='function')renderHome();
 if(typeof renderDock==='function')renderDock();
 const shelf=document.getElementById('appLibrary');
 if(shelf?.classList.contains('open')&&typeof filterLibrary==='function')filterLibrary();
 const unread=notifications.filter(n=>!n.read&&n.silenced!=='muted').length;
 const bell=document.getElementById('kayNotifBell'),count=document.getElementById('kayNotifCount');
 if(bell)bell.setAttribute('aria-label',unread?'Notifications, '+unread+' unread':'Notifications');
 if(count){count.hidden=!unread;count.textContent=unread>99?'99+':String(unread);}
 if(document.getElementById('notifCenter')?.classList.contains('open')&&typeof renderNotifications==='function')renderNotifications();
 if(typeof updateLockNotifications==='function')updateLockNotifications();
}
function notify(app,title,body,action,icon='•',key=null){
 if(!sync())return null;
 if(key&&eventKeys.has(key))return null;
 if(key){eventKeys.add(key);if(eventKeys.size>500)eventKeys.delete(eventKeys.values().next().value);}
 const target=String(action);
 const here=State.currentApp===target&&!State.locked&&!document.hidden;
 const note={id:crypto.randomUUID(),app:String(app),title:String(title),body:String(body),action:target,icon,createdAt:Date.now(),read:here,key:key?String(key):null,silenced:here?null:kaySilence(target)};
 notifications.unshift(note);
 notifications=notifications.slice(0,100);kaySaveStore();badge();
 if(!here&&!note.silenced&&!State.locked&&!document.hidden&&typeof kayBanner==='function')kayBanner(note);
 return note;
}
function read(action){
 if(!sync())return;
 let changed=false;
 for(const n of notifications)if(n.action===action&&!n.read){n.read=true;changed=true;}
 if(changed)kaySaveStore();
 badge();
}
function readOne(id){
 if(!sync())return;
 const note=notifications.find(n=>n.id===id);
 if(note&&!note.read){note.read=true;kaySaveStore();}
 badge();
}
function dismiss(id){
 if(!sync())return;
 notifications=notifications.filter(n=>n.id!==id);
 kaySaveStore();badge();
}
function clear(){if(!sync())return;notifications=[];kaySaveStore();badge();}
function unread(){return sync()?notifications.filter(n=>!n.read&&n.silenced!=='muted').length:0;}
function putDraft(id,data){if(sync())drafts.set(id,data);}
function getDraft(id){return sync()?drafts.get(id):undefined;}
function dropDraft(id){if(sync())drafts.delete(id);}
function kayLocalDay(date=new Date()){
 return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
}
function kayLocalRows(key){
 try{const rows=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(rows)?rows:[];}catch{return[];}
}
async function checkDue(){
 const account=sync();
 if(!account||dueChecking)return;
 dueChecking=true;
 try{
  let reminders,events;
  if(account==='local'){
   reminders=kayLocalRows('kayv3_reminders_local');
   events=kayLocalRows('kayv3_calendar_local').map(e=>({id:e.id,title:e.title,event_date:e.date,event_time:e.time||''}));
  }else{
   if(!navigator.onLine)return;
   const [r,e]=await Promise.allSettled([Supa.reminders.list('created_at'),Supa.calendarEvents.list('event_date',true)]);
   if(scope()!==account)return;
   reminders=r.status==='fulfilled'?r.value:[];
   events=e.status==='fulfilled'?e.value:[];
  }
  const today=kayLocalDay(),now=new Date();
  for(const item of reminders){
   const due=String(item.due_date||item.due||'').slice(0,10);
   if(!due||due>today||item.done||item.completed||!item.text)continue;
   notify('Reminders',String(item.text),due<today?'Overdue · was due '+due:'Due today','reminders','✓','reminder:'+(item.id||item.text)+':'+due);
  }
  for(const event of events){
   if(String(event.event_date||'').slice(0,10)!==today||!event.title)continue;
   const time=String(event.event_time||'');
   if(/^\d{2}:\d{2}/.test(time)){
    const [h,m]=time.split(':').map(Number),at=new Date(now);at.setHours(h,m,0,0);
    const mins=(at-now)/60000;
    if(mins>60||mins<-15)continue;
    notify('Calendar',String(event.title),'Starts at '+time.slice(0,5),'calendar','◷','event:'+(event.id||event.title)+':'+today+':'+time.slice(0,5));
   }else{
    notify('Calendar',String(event.title),'Today','calendar','◷','event:'+(event.id||event.title)+':'+today);
   }
  }
 }catch{}finally{dueChecking=false;}
}
async function poll(){
 const account=sync();if(!account||account==='local'||document.hidden||State.locked||!navigator.onLine||checking)return;
 checking=true;
 try{
  const rows=await Supa.direct.incoming();
  if(scope()!==account)return;
  const next=new Set(rows.map(r=>r.id));
  if(seenMessages!==null){
   const fresh=rows.filter(r=>!seenMessages.has(r.id));
   if(fresh.length&&State.currentApp!=='kaychat')notify('KayChat',fresh.length===1?'New direct message':fresh.length+' new direct messages','Open KayChat to read your messages.','kaychat','•','chat:'+fresh[0].id);
  }
  seenMessages=next;
 }catch{}finally{checking=false;}
}
window.KaySession={sync,notify,read,readOne,dismiss,clear,unread,prefs,setPrefs,checkDue,putDraft,getDraft,dropDraft,poll};
setInterval(poll,30000);
setInterval(checkDue,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){poll();checkDue();}});
window.addEventListener('online',()=>{poll();checkDue();});
Supa.onReady(()=>setTimeout(sync,0));
})();
