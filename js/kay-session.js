/* Session-scoped OS services. No private record bodies are persisted in localStorage. */
(function(){
'use strict';
let owner=null,seenMessages=null,checking=false;
const drafts=new Map(),eventKeys=new Set();
function scope(){return Supa.canEnter()?(Supa.getUser()?.id||'local'):null;}
function sync(){
 const next=scope();if(next===owner)return next;
 owner=next;window.KayMusic?.reset();if(typeof KayMusic!=='undefined')KayMusic.reset();window.KayClock?.resetSession();drafts.clear();eventKeys.clear();seenMessages=null;notifications=[];
 for(const app of installedApps)app.badge=0;
 if(typeof kayAssistantHistory!=='undefined')kayAssistantHistory=[];
 if(typeof renderHome==='function'){renderHome();renderDock();}
 if(typeof renderNotifications==='function')renderNotifications();
 return next;
}
function badge(){
 for(const app of installedApps)app.badge=Math.min(99,notifications.filter(n=>n.action===app.id&&!n.read).length);
 renderHome();renderDock();
 if(document.getElementById('notifCenter').classList.contains('open'))renderNotifications();if(typeof updateLockNotifications==='function')updateLockNotifications();
}
function notify(app,title,body,action,icon='•',key=null){
 if(!sync())return;
 if(key&&eventKeys.has(key))return;
 if(key){eventKeys.add(key);if(eventKeys.size>500)eventKeys.delete(eventKeys.values().next().value);}
 notifications.unshift({id:crypto.randomUUID(),app:String(app),title:String(title),body:String(body),action:String(action),icon,createdAt:Date.now(),read:false});
 notifications=notifications.slice(0,50);badge();
 if(!State.locked&&!document.hidden)showToast('•',title);
}
function read(action){if(!sync())return;for(const n of notifications)if(n.action===action)n.read=true;badge();}
function clear(){notifications=[];badge();}
function putDraft(id,data){if(sync())drafts.set(id,data);}
function getDraft(id){return sync()?drafts.get(id):undefined;}
function dropDraft(id){if(sync())drafts.delete(id);}
async function poll(){
 const account=sync();if(!account||account==='local'||document.hidden||State.locked||!navigator.onLine||checking)return;
 checking=true;
 try{
  const rows=await Supa.direct.incoming();
  if(scope()!==account)return;
  const next=new Set(rows.map(r=>r.id));
  if(seenMessages!==null){
   const fresh=rows.filter(r=>!seenMessages.has(r.id));
   // A newly opened chat already displays its messages; do not interrupt it.
   if(fresh.length&&State.currentApp!=='kaychat')notify('KayChat',fresh.length===1?'New direct message':fresh.length+' new direct messages','Open KayChat to read your messages.','kaychat','•','chat:'+fresh[0].id);
  }
  seenMessages=next;
 }catch{}finally{checking=false;}
}
window.KaySession={sync,notify,read,clear,putDraft,getDraft,dropDraft,poll};
setInterval(poll,30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll();});
window.addEventListener('online',poll);
Supa.onReady(()=>setTimeout(sync,0));
})();
