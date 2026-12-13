/* Cache only public shell assets. No user records, auth responses or third-party requests. */
const CACHE='kayos-shell-4.2';
const SHELL=["/","/index.html","/manifest.webmanifest","/assets/kay-os-icon.svg","/js/config.js","/js/kay-offline.js","/runtime/index.html","/css/style.css","/css/experience.css","/css/kay-space.css","/css/aurora.css","/css/kay-studio.css","/js/security.js","/js/supabase-client.js","/js/account.js","/js/storage.js","/js/gestures.js","/js/data.js","/js/navigation.js","/js/status-bar.js","/js/lock-screen.js","/js/home-screen.js","/js/system-ui.js","/js/app-view.js","/js/apps-core.js","/js/apps-widget.js","/js/apps-media-utility.js","/js/apps-productivity.js","/js/settings.js","/js/store-social.js","/js/interactions.js","/js/boot-hardware.js","/js/ui-extras.js","/js/focus-recording.js","/js/onboarding.js","/js/kay-space.js","/js/experience.js","/js/aurora.js","/js/kay-zip.js","/js/kay-studio.js","/js/kay-cloud-apps.js","/js/kay-chat.js","/js/kay-real-utilities.js","/js/kay-capabilities.js","/js/kay-session.js"];
const allowed=new Set(SHELL);
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(SHELL.map(p=>new Request(p,{cache:'reload',credentials:'omit'})));})());
});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('kayos-shell-')&&name!==CACHE)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin||url.search||!allowed.has(url.pathname))return;
 if(request.mode==='navigate'&&url.pathname!=='/'&&url.pathname!=='/index.html')return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  if(request.mode==='navigate')return await cache.match('/')||fetch(request);
  return await cache.match(url.pathname)||fetch(request);
 })());
});
