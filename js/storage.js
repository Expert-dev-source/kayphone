let PASSCODE = localStorage.getItem('kayv3_passcode') || '123456';

window.addEventListener('error', function(e) {
  if (e.message === 'Script error.' || e.message === 'Script error') {
    e.stopImmediatePropagation();
    e.preventDefault();
    return true;
  }
}, true);

let appDB = null;
function openAppDB() {
  return new Promise((resolve, reject) => {
    if (appDB) { resolve(appDB); return; }
    const req = indexedDB.open('KayPhoneApps', 1);
    req.onupgradeneeded = e => {
      e.target.result.createObjectStore('apps', { keyPath: 'id' });
    };
    req.onsuccess = e => { appDB = e.target.result; resolve(appDB); };
    req.onerror = () => reject(req.error);
  });
}
async function saveAppToDB(id, html) {
  const db = await openAppDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('apps', 'readwrite');
    tx.objectStore('apps').put({ id, html });
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}
async function loadAppFromDB(id) {
  const db = await openAppDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('apps', 'readonly');
    const req = tx.objectStore('apps').get(id);
    req.onsuccess = () => resolve(req.result ? req.result.html : null);
    req.onerror = () => reject(req.error);
  });
}
async function deleteAppFromDB(id) {
  const db = await openAppDB();
  return new Promise((resolve) => {
    const tx = db.transaction('apps', 'readwrite');
    tx.objectStore('apps').delete(id);
    tx.oncomplete = resolve;
  });
}

const State = {
  locked:true, currentApp:null, openApps:[], editingMode:false,
  musicPlaying:false,
  dialerNumber:'',
  currentChat:null,
  weatherData:null,
  passcodeEntered:'', unlocking:false,
  homePage:0, totalPages:3,
  cameraStream:null,
  gestureStartX:0,
  appHistory:[]
};

