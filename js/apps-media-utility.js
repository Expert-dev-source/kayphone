function appViewOpen(id, title, html, actions) {
  const view = getOrCreateView(id, title, html, actions);
  view.classList.add('open');
  State.currentApp = id;
  return view;
}

Apps.camera = { open: function () {
  const view = appViewOpen('camera', 'Camera', '<div class="utility-shell camera-shell"><video id="kayCameraVideo" autoplay playsinline muted></video><div class="camera-controls"><button class="camera-shutter" id="kayCameraCapture" disabled aria-label="Take photo">●</button></div><div id="kayCameraStatus" class="utility-note">Camera is off until you enable it.</div><button type="button" class="utility-primary" id="kayEnableCamera">Enable camera</button><canvas id="kayCameraCanvas" hidden></canvas></div>');
  const video = document.getElementById('kayCameraVideo');
  const status = document.getElementById('kayCameraStatus');
  const enable=view.querySelector('#kayEnableCamera');enable.onclick=()=>{enable.disabled=true;KayCapabilities.media('camera',{video:true}).then(stream => { if(!view.isConnected||State.currentApp!=='camera'){stream.getTracks().forEach(t=>t.stop());return;} State.cameraStream = stream; video.srcObject = stream;view.kayCleanup=()=>{stream.getTracks().forEach(t=>t.stop());if(State.cameraStream===stream)State.cameraStream=null;}; view.querySelector('#kayCameraCapture').disabled=false;enable.hidden=true;if(status) status.textContent='Ready · tap the shutter to capture'; }).catch(() => { enable.disabled=false;if(status) status.textContent='Camera permission denied or unavailable. Check Kay privacy and browser settings.'; });};
  document.getElementById('kayCameraCapture').onclick = async function () {
    if(!video || !video.videoWidth) return showToast('📷','Camera preview is not ready');
    const canvas=document.getElementById('kayCameraCanvas');
    const scale=Math.min(1,1600/Math.max(video.videoWidth,video.videoHeight));
    canvas.width=Math.round(video.videoWidth*scale);canvas.height=Math.round(video.videoHeight*scale);
    canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);
    haptic('success');
    const stamp=new Date().toISOString().replace(/[:.]/g,'-');
    try{
      if(Supa.isConfigured&&Supa.getUser()){
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.88));
        if(!blob)throw Error('Capture failed');
        const saved=await Supa.photos.upload('camera-'+stamp+'.jpg',blob,'image/jpeg');
        if(!saved)throw Error('Upload failed');
        if(status)status.textContent='Saved to your cloud Photos.';
        showToast('📸','Saved to Photos');
      }else{
        kaySaveLocalPhoto('camera-'+stamp+'.jpg',canvas.toDataURL('image/jpeg',.85));
        if(status)status.textContent='Saved to Photos on this device.';
        showToast('📸','Saved to Photos');
      }
    }catch(err){
      const link=document.createElement('a');link.download='kayphone-photo.jpg';link.href=canvas.toDataURL('image/jpeg',.88);link.click();
      if(status)status.textContent='Could not save to Photos, so the photo downloaded instead.';
      showToast('📸','Photo downloaded');
    }
  };
  return view;
}, close: function(){if(State.cameraStream){State.cameraStream.getTracks().forEach(t=>t.stop());State.cameraStream=null;}const v=document.getElementById('view-camera');if(v)v.remove();State.currentApp=null;}};

Apps.maps = { open: function () {
 const view=appViewOpen('maps','Maps','<div class="utility-shell"><div id="kayMap" class="map-canvas"></div><form class="utility-card" data-map-search><label class="kay-field"><span>Find a place</span><input name="place" placeholder="e.g. Akure, Eiffel Tower" maxlength="100" required></label><button>Search place</button><button type="button" id="kayMapLocate">Use my location</button><p class="utility-note" role="status" data-map-status>OpenStreetMap tiles · place search by Open-Meteo.</p><div data-map-result></div></form></div>');
 const status=view.querySelector('[data-map-status]'),result=view.querySelector('[data-map-result]');
 if(!window.L){
  document.getElementById('kayMap').textContent='Map unavailable. Check your internet connection and reopen Maps.';
  view.querySelector('[data-map-search] button').disabled=true;
  document.getElementById('kayMapLocate').disabled=true;
  return view;
 }
 const map=L.map('kayMap').setView([9.082,8.6753],6);
 requestAnimationFrame(()=>map.invalidateSize());
 view.kayCleanup=()=>map.remove();
 L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'}).addTo(map);
 let marker=null;
 function show(lat,lon,label){
  map.setView([lat,lon],13);
  if(marker)marker.remove();
  marker=L.marker([lat,lon]).addTo(map).bindPopup(label).openPopup();
  result.replaceChildren();
  const title=document.createElement('b');title.textContent=label;
  const link=document.createElement('a');
  link.href='https://www.openstreetmap.org/directions?to='+encodeURIComponent(lat+','+lon);
  link.target='_blank';link.rel='noopener noreferrer';link.textContent='Directions in OpenStreetMap ↗';link.className='kay-market-link';
  result.append(title,document.createElement('br'),link);
  status.textContent=label+' · '+lat.toFixed(4)+', '+lon.toFixed(4);
 }
 view.querySelector('[data-map-search]').onsubmit=async e=>{
  e.preventDefault();
  const query=e.target.elements.place.value.trim();
  if(!query)return;
  status.textContent='Finding '+query+'…';
  try{
   const res=await fetch('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(query)+'&count=1&language=en&format=json');
   const data=await res.json();
   const hit=data.results&&data.results[0];
   if(!hit){status.textContent='No place found for '+query+'. Try a city or landmark name.';return;}
   show(hit.latitude,hit.longitude,hit.name+(hit.admin1?', '+hit.admin1:'')+(hit.country?', '+hit.country:''));
  }catch{status.textContent='Place search unavailable. Check your network and try again.';}
 };
 document.getElementById('kayMapLocate').onclick=()=>KayCapabilities.location(
  pos=>show(pos.coords.latitude,pos.coords.longitude,'Your location'),
  ()=>{status.textContent='Location unavailable. Search a place instead, or check Kay privacy and browser permissions.';}
 );
 return view;
},close:function(){const v=document.getElementById('view-maps');if(v)v.remove();State.currentApp=null;}};
Apps.weather = { open: function(){
 const view=appViewOpen('weather','Weather','<div class="utility-shell kay-cloud-shell"><header class="utility-card kay-cloud-hero"><small>OPEN-METEO</small><h2 data-weather-place>Weather</h2><span data-weather-now>Search a city or use your location.</span></header><form class="utility-card" data-weather-search><label class="kay-field"><span>City</span><input name="city" placeholder="e.g. Akure, Lagos, London" maxlength="80" required></label><button>Search city</button><button type="button" data-weather-locate>Use my location</button></form><p class="utility-note" role="status" data-weather-status></p><div class="utility-list" data-weather-days></div></div>');
 const place=view.querySelector('[data-weather-place]'),now=view.querySelector('[data-weather-now]'),status=view.querySelector('[data-weather-status]'),days=view.querySelector('[data-weather-days]');
 const conditions={0:'Clear sky',1:'Mostly clear',2:'Partly cloudy',3:'Overcast',45:'Fog',48:'Fog',51:'Light drizzle',53:'Drizzle',55:'Heavy drizzle',61:'Light rain',63:'Rain',65:'Heavy rain',71:'Light snow',73:'Snow',75:'Heavy snow',80:'Rain showers',81:'Rain showers',82:'Violent showers',95:'Thunderstorm',96:'Thunderstorm with hail',99:'Thunderstorm with hail'};
 let request=0;
 async function load(lat,lon,label){
  const mine=++request;
  status.textContent='Loading forecast…';
  try{
   const res=await fetch('https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+'&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=6');
   if(!res.ok)throw Error('Forecast unavailable');
   const data=await res.json();
   if(mine!==request||!view.isConnected)return;
   place.textContent=label;
   now.textContent=Math.round(data.current.temperature_2m)+'° · '+(conditions[data.current.weather_code]||'Current conditions')+' · humidity '+data.current.relative_humidity_2m+'% · wind '+Math.round(data.current.wind_speed_10m)+' km/h';
   days.replaceChildren();
   data.daily.time.forEach((day,i)=>{
    const card=document.createElement('article');card.className='utility-card kay-record';
    const head=document.createElement('div');head.className='kay-record-heading';
    const title=document.createElement('b');title.textContent=i===0?'Today':new Date(day+'T12:00:00').toLocaleDateString([],{weekday:'long',month:'short',day:'numeric'});
    const range=document.createElement('strong');range.textContent=Math.round(data.daily.temperature_2m_min[i])+'° – '+Math.round(data.daily.temperature_2m_max[i])+'°';
    head.append(title,range);
    const meta=document.createElement('span');
    const rain=data.daily.precipitation_probability_max?.[i];
    meta.textContent=(conditions[data.daily.weather_code[i]]||'Forecast')+(rain===null||rain===undefined?'':' · rain chance '+rain+'%');
    card.append(head,meta);days.append(card);
   });
   status.textContent='Live forecast from Open-Meteo.';
   try{localStorage.setItem('kay_weather_place_v1',JSON.stringify({lat,lon,label}));}catch{}
   State.weatherData={current:data.current,kayLocation:{lat,lon}};
   if(typeof updateWeather==='function')updateWeather();
  }catch{
   if(mine!==request||!view.isConnected)return;
   status.textContent='Weather unavailable. Check your network and search again.';
  }
 }
 view.querySelector('[data-weather-search]').onsubmit=async e=>{
  e.preventDefault();
  const city=e.target.elements.city.value.trim();
  if(!city)return;
  status.textContent='Finding '+city+'…';
  try{
   const res=await fetch('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(city)+'&count=1&language=en&format=json');
   const data=await res.json();
   const hit=data.results&&data.results[0];
   if(!hit){status.textContent='No place found for '+city+'. Check the spelling.';return;}
   load(hit.latitude,hit.longitude,hit.name+(hit.country?', '+hit.country:''));
  }catch{status.textContent='Place search unavailable. Check your network and try again.';}
 };
 view.querySelector('[data-weather-locate]').onclick=()=>KayCapabilities.location(
  p=>load(p.coords.latitude,p.coords.longitude,'Your location'),
  ()=>{status.textContent='Location unavailable. Search a city instead, or check Kay privacy and browser permissions.';},
  {timeout:7000}
 );
 try{
  const saved=JSON.parse(localStorage.getItem('kay_weather_place_v1')||'null');
  if(saved&&Number.isFinite(saved.lat)&&Number.isFinite(saved.lon))load(saved.lat,saved.lon,saved.label||'Saved place');
 }catch{}
 return view;
},close:function(){const v=document.getElementById('view-weather');if(v)v.remove();State.currentApp=null;}};
Apps.calendar = { open:function(){
 const key='kayv3_calendar_local';
 const saved=localList(key);
 const view=appViewOpen('calendar','Calendar','<div class="utility-shell"><div class="utility-card"><b>Add event</b><input id="kayEventTitle" placeholder="Event title" maxlength="200"><input id="kayEventDate" type="date"><label class="kay-field"><span>Time (optional)</span><input id="kayEventTime" type="time"></label><button id="kayAddEvent">Add to calendar</button><button type="button" id="kayCancelEvent" hidden>Cancel edit</button></div><div id="kayCalendarList" class="utility-list"></div></div>');
 const list=document.getElementById('kayCalendarList'),title=document.getElementById('kayEventTitle'),date=document.getElementById('kayEventDate'),time=document.getElementById('kayEventTime'),save=document.getElementById('kayAddEvent'),cancel=document.getElementById('kayCancelEvent');
 const today=new Date().toISOString().slice(0,10);
 let editing=-1;
 function render(){
  list.replaceChildren();
  if(!saved.length){list.innerHTML='<div class="utility-note">No events yet. Add your first one above.</div>';return;}
  const sorted=saved.map((e,i)=>[e,i]).sort((a,b)=>String(a[0].date+(a[0].time||'')).localeCompare(String(b[0].date+(b[0].time||''))));
  for(const [event,index] of sorted){
   const card=document.createElement('article');card.className='utility-card kay-record';
   if(event.date<today)card.style.opacity='.55';
   const head=document.createElement('div');head.className='kay-record-heading';
   const heading=document.createElement('b');heading.textContent=event.title;
   const when=document.createElement('small');
   when.textContent=(event.date===today?'Today · ':'')+event.date+(event.time?' · '+event.time:'');
   head.append(heading,when);
   const actions=document.createElement('div');actions.className='kay-cloud-actions';
   const edit=document.createElement('button');edit.type='button';edit.textContent='Edit';
   edit.onclick=()=>{editing=index;title.value=event.title;date.value=event.date;time.value=event.time||'';save.textContent='Save changes';cancel.hidden=false;title.focus();};
   const remove=document.createElement('button');remove.type='button';remove.textContent='Delete';
   remove.onclick=()=>{if(!confirm('Delete this event?'))return;saved.splice(index,1);localStorage.setItem(key,JSON.stringify(saved));render();};
   actions.append(edit,remove);card.append(head,actions);list.append(card);
  }
 }
 save.onclick=()=>{
  const t=title.value.trim(),d=date.value;
  if(!t||!d)return showToast('📅','Add a title and date');
  if(editing>=0&&saved[editing])saved[editing]={...saved[editing],title:t,date:d,time:time.value||''};
  else saved.push({id:crypto.randomUUID(),title:t,date:d,time:time.value||''});
  localStorage.setItem(key,JSON.stringify(saved));
  title.value='';date.value='';time.value='';editing=-1;save.textContent='Add to calendar';cancel.hidden=true;
  render();window.KaySession?.checkDue();
 };
 cancel.onclick=()=>{editing=-1;title.value='';date.value='';time.value='';save.textContent='Add to calendar';cancel.hidden=true;};
 render();return view;
},close:function(){const v=document.getElementById('view-calendar');if(v)v.remove();State.currentApp=null;}};
