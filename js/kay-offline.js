/* Installable shell, with truthful connection status. */
(function(){
const phone=document.getElementById('phone');const pill=document.createElement('div');pill.id='kayOfflineNotice';pill.setAttribute('role','status');pill.hidden=true;pill.textContent='Offline · local apps only';phone.append(pill);
function refresh(){pill.hidden=navigator.onLine;document.body.dataset.kayOffline=String(!navigator.onLine);const label=document.getElementById('kayConnectionLabel');if(label)label.textContent=navigator.onLine?'Online':'Offline';}
window.addEventListener('online',refresh);window.addEventListener('offline',refresh);refresh();
if(window.top===window&&window.isSecureContext){try{if(navigator.serviceWorker)window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}),{once:true});}catch(_){}}
})();
