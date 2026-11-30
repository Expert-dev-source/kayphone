/* Kay system capabilities: local application policy, not native OS permissions. */
(function(){
'use strict';
const scope=()=>Supa.getUser()?.id||'local';
const key=()=> 'kay_capabilities_v1_'+scope();
const categories=['camera','microphone','location'];
function read(){try{return JSON.parse(localStorage.getItem(key())||'{}')||{};}catch{return{};}}
function allowed(name){return categories.includes(name)&&read()[name]!==false;}
function set(name,value){if(!categories.includes(name))return;localStorage.setItem(key(),JSON.stringify({...read(),[name]:!!value}));if(!value&&name==='location'){State.weatherData=null;for(const id of ['widgetWeatherTemp','lockWeatherTemp']){const node=document.getElementById(id);if(node)node.textContent='--°';}const condition=document.getElementById('widgetWeatherCond');if(condition)condition.textContent='Location disabled';}if(!value&&name==='camera'&&State.cameraStream){State.cameraStream.getTracks().forEach(t=>t.stop());State.cameraStream=null;}if(!value&&['camera','microphone','location'].includes(name)){const apps={camera:['camera'],microphone:['voicememos','assistant'],location:['maps','weather']};if(apps[name].includes(State.currentApp))goHome();}}
function media(kind,constraints){if(!allowed(kind))return Promise.reject(Error('Disabled in Kay privacy settings.'));if(!navigator.mediaDevices?.getUserMedia)return Promise.reject(Error('Device access unavailable.'));return navigator.mediaDevices.getUserMedia(constraints);}
function location(success,error,opts){if(!allowed('location')||!navigator.geolocation){error?.(Error('Location unavailable or disabled in Kay privacy settings.'));return;}navigator.geolocation.getCurrentPosition(success,error,opts);}
const usageKey=()=> 'kay_usage_v1_'+scope()+'_'+new Date().toLocaleDateString('en-CA');
let last=performance.now(),previous=null,previousKey=null;
function tick(){const now=performance.now(),elapsed=Math.min(1500,Math.max(0,now-last));last=now;const id=(!document.hidden&&!State.locked&&Supa.canEnter())?State.currentApp:null;const k=usageKey();if(id&&id===previous&&k===previousKey){try{const totals=JSON.parse(localStorage.getItem(k)||'{}');totals[id]=(Number(totals[id])||0)+elapsed;localStorage.setItem(k,JSON.stringify(totals));}catch{}}previous=id;previousKey=k;}
setInterval(tick,1000);document.addEventListener('visibilitychange',()=>{previous=null;last=performance.now();});
function usage(){try{return JSON.parse(localStorage.getItem(usageKey())||'{}');}catch{return{};}}
function privacy(){
 openSubPage('Privacy & permissions','<div class="utility-shell"><header class="utility-card kay-cloud-hero"><small>YOUR DEVICE / YOUR CHOICE</small><h2>Permissions</h2><span>These controls apply to KayPhone features only. Your browser still controls actual device permissions.</span></header><div class="utility-list" data-kay-permissions></div><div class="utility-note">Custom Studio apps do not receive camera, microphone or location access. KayPhone does not control permissions of other websites.</div></div>','Settings');
 const root=document.querySelector('#appViews > .app-view:last-child [data-kay-permissions]');if(!root)return;
 for(const name of categories){const label=document.createElement('label');label.className='utility-row';const text=document.createElement('span');text.textContent=name.charAt(0).toUpperCase()+name.slice(1);const box=document.createElement('input');box.type='checkbox';box.checked=allowed(name);box.onchange=()=>{try{set(name,box.checked);}catch{box.checked=allowed(name);}};label.append(text,box);root.append(label);}
}
function wellbeing(){
 const totals=usage(),entries=Object.entries(totals).filter(([id,n])=>Number.isFinite(n)&&n>0&&installedApps.some(a=>a.id===id)).sort((a,b)=>b[1]-a[1]);
 const mins=Math.floor(entries.reduce((n,[,v])=>n+v,0)/60000);
 openSubPage('App activity','<div class="utility-shell"><header class="utility-card kay-cloud-hero"><small>TODAY / THIS BROWSER</small><h2>'+mins+' min</h2><span>Measured foreground time in Kay apps. Time outside KayPhone is not tracked.</span></header><div class="utility-list" data-kay-usage></div></div>','Settings');
 const root=document.querySelector('#appViews > .app-view:last-child [data-kay-usage]');if(!root)return;
 for(const [id,ms] of entries){const row=document.createElement('div');row.className='utility-row';const name=document.createElement('span');name.textContent=installedApps.find(a=>a.id===id).name;const time=document.createElement('small');time.textContent=Math.round(ms/1000)+' s';row.append(name,time);root.append(row);}
 if(!entries.length)root.textContent='No activity recorded yet.';
}
const brightness=Math.max(40,Math.min(100,Number(localStorage.getItem('kay_brightness_v1'))||100));document.getElementById('phone').style.filter='brightness('+brightness/100+')';
window.KayCapabilities={allowed,set,media,location,usage,privacy,wellbeing};
})();
