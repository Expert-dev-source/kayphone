/* Installable shell, with truthful connection status. */
(function(){
const phone=document.getElementById('phone');const pill=document.createElement('div');pill.id='kayOfflineNotice';pill.setAttribute('role','status');pill.hidden=true;pill.textContent='Offline · local apps only';phone.append(pill);
function refresh(){pill.hidden=navigator.onLine;document.body.dataset.kayOffline=String(!navigator.onLine);}
window.addEventListener('online',refresh);window.addEventListener('offline',refresh);refresh();
if('serviceWorker'in navigator&&window.isSecureContext){window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}),{once:true});}
})();
