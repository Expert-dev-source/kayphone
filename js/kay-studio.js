/* Kay Studio: local source imports, validation, preview and installation. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const MAX=2*1024*1024,EXT=/\.(html?|tsx?|jsx?|css|json)$/i;
const safeName=name=>String(name).replace(/[^\p{L}\p{N} ._()-]/gu,'').trim().slice(0,60)||'My App';
let files=Object.create(null),entry='',busy=false;
let draftName='My App', draftTimer;
try {const draft=JSON.parse(localStorage.getItem('kayos_studio_draft_v1')||'null');if(draft&&draft.files&&typeof draft.entry==='string'&&JSON.stringify(draft.files).length<=MAX){files=Object.assign(Object.create(null),draft.files);entry=draft.entry;draftName=safeName(draft.name);}}catch(_){}
function saveDraft(){clearTimeout(draftTimer);draftTimer=setTimeout(()=>{try{localStorage.setItem('kayos_studio_draft_v1',JSON.stringify({files,entry,name:draftName}));}catch(_){status('Draft storage full. Export ZIP to keep your work.',true);}},250);}
function downloadZip(){try{const p=project(),url=URL.createObjectURL(KayZip.write(p.files));const a=document.createElement('a');a.href=url;a.download=safeName($('studioName').value)+'.zip';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);status('Project exported.');}catch(e){status(e.message,true);}}
function normalize(path){
 const s=String(path).replace(/\\/g,'/').replace(/^\.\//,'');
 if(!s||s.startsWith('/')||s.split('/').some(p=>!p||p==='..'||p==='.'||p==='__proto__'||p==='constructor')||s.length>200)throw Error('Invalid project path: '+s);
 return s;
}
function chooseEntry(){
 const keys=Object.keys(files);
 return ['src/main.tsx','src/main.jsx','src/index.tsx','src/index.jsx','main.tsx','main.jsx','index.tsx','index.jsx','App.tsx','App.jsx','src/App.tsx','src/App.jsx','index.html','main.ts','main.js','index.ts','index.js'].find(k=>keys.includes(k))||keys.find(k=>/\.(tsx?|jsx?|html?)$/i.test(k))||'';
}
function project(){
 const path=normalize($('studioEntry').value);
 if(!Object.hasOwn(files,path)||!/\.(tsx?|jsx?|html?)$/i.test(path))throw Error('Choose an HTML, JS, JSX, TS or TSX entry file.');
 const text=JSON.stringify(files);
 if(new Blob([text]).size>MAX)throw Error('Project exceeds 2 MB of source.');
 return {version:1,kind:/\.html?$/i.test(path)?'html':'source',entry:path,files:{...files}};
}
function frameFor(p,container){
 const frame=document.createElement('iframe');frame.title='Isolated app preview';frame.setAttribute('sandbox','allow-scripts allow-popups allow-forms');frame.setAttribute('referrerpolicy','no-referrer');
 frame.style.cssText='width:100%;height:100%;border:0;background:white;';
 if(p.kind==='html'){
  const doc=new DOMParser().parseFromString(p.files[p.entry],'text/html');
  const csp=doc.createElement('meta');csp.httpEquiv='Content-Security-Policy';csp.content="default-src 'none'; script-src 'unsafe-inline' https://widgetflow.co; style-src 'unsafe-inline' https://widgetflow.co; img-src data: blob: https:; media-src data: blob: https:; font-src data: https://widgetflow.co https://fonts.gstatic.com; connect-src https://widgetflow.co; form-action https://widgetflow.co; base-uri 'none'; object-src 'none'; frame-src https://widgetflow.co";
  doc.head.prepend(csp);const shim=doc.createElement('script');shim.textContent="try{void localStorage.length}catch(e){var kayMem={};Object.defineProperty(window,'localStorage',{value:{getItem:function(k){return k in kayMem?kayMem[k]:null},setItem:function(k,v){kayMem[k]=String(v)},removeItem:function(k){delete kayMem[k]},clear:function(){kayMem={}}}});Object.defineProperty(window,'sessionStorage',{value:window.localStorage});}";doc.head.append(shim);frame.srcdoc='<!doctype html>'+doc.documentElement.outerHTML;container.replaceChildren(frame);
 }else{
  let timer;
  const cleanup=()=>{window.removeEventListener('message',ready);clearTimeout(timer);};
  const ready=e=>{if(e.source!==frame.contentWindow||e.data?.type!=='kay:runtime-ready')return;cleanup();frame.contentWindow.postMessage({type:'kay:project',project:p},'*');};
  window.addEventListener('message',ready);
  timer=setTimeout(()=>{cleanup();if(frame.isConnected){container.replaceChildren();const error=document.createElement('p');error.className='studio-error';error.textContent='Runtime did not start. Check your connection and try again.';container.append(error);}},20000);
  frame.src='runtime/index.html';container.replaceChildren(frame);
 }
 return frame;
}
function status(msg,error=false){const n=$('studioStatus');if(n){n.textContent=msg;n.classList.toggle('studio-error',error);}}
function sync(){
 const select=$('studioFiles'),editor=$('studioCode');if(!select||!editor)return;
 const previous=select.value;select.replaceChildren();
 for(const path of Object.keys(files)){const option=document.createElement('option');option.value=option.textContent=path;select.append(option);}
 if(Object.hasOwn(files,previous))select.value=previous;
 editor.value=files[select.value]||'';
 $('studioEntry').value=entry;
 status(Object.keys(files).length+' file(s) · local project');saveDraft();
}
function sample(){
 files=Object.assign(Object.create(null),{'App.tsx':"import React, {useState} from 'react';\nimport './style.css';\nexport default function App(){\n  const [count,setCount]=useState<number>(0);\n  return <main><small>KAY STUDIO / 01</small><h1>Make it yours.</h1><p>A real React + TypeScript app.</p><button onClick={()=>setCount(count+1)}>Count {count}</button></main>;\n}",'style.css':'body{background:#101d19;color:#eaf5e8}main{padding:36px 24px}h1{font-size:40px;letter-spacing:-2px}button{background:#d6f68d;color:#142018;border:0;border-radius:14px;padding:15px;font-weight:700}'});entry='App.tsx';sync();
}
const KAY_WIDGETFLOW_DEMO_ID='68e6e0489066';
function kayWidgetScriptTag(){
 return '<script src="https://widgetflow.co/widget.min.js" data-widget-id="'+KAY_WIDGETFLOW_DEMO_ID+'" async><\/script>';
}
function addWidgetflow(){
 try{
  const path=normalize($('studioEntry').value);
  if(!Object.hasOwn(files,path))throw Error('Choose an entry file first.');
  const code=files[path];
  if(code.includes('widgetflow.co/widget')||code.includes('kay/widgetflow')){status('Widgetflow is already in this project. Swap the widget id in the code for your own.');return;}
  if(/\.html?$/i.test(path)){
   files[path]=/<\/body>/i.test(code)?code.replace(/<\/body>/i,kayWidgetScriptTag()+'\n</body>'):code+'\n'+kayWidgetScriptTag()+'\n';
   entry=path;sync();$('studioFiles').value=path;$('studioCode').value=files[path];
   status('Widgetflow added to '+path+'. Swap data-widget-id '+KAY_WIDGETFLOW_DEMO_ID+' for your own widget id, then Run preview.');
   return;
  }
  if(/createRoot\s*\(|ReactDOM\.render\s*\(/.test(code)||!/export\s+default/.test(code)){
   files[path]="import {mountKayWidgetflow} from 'kay/widgetflow';\nconst KAY_WIDGETFLOW_ID='"+KAY_WIDGETFLOW_DEMO_ID+"';\n"+code+"\nmountKayWidgetflow(KAY_WIDGETFLOW_ID);\n";
   entry=path;sync();$('studioFiles').value=path;$('studioCode').value=files[path];
   status('Widgetflow added to '+path+'. Swap KAY_WIDGETFLOW_ID for your own widget id, then Run preview.');
   return;
  }
  const wrapper='kay-lead-entry.tsx';
  if(Object.hasOwn(files,wrapper))throw Error(wrapper+' already exists. Open it to check the Widgetflow wiring.');
  const target='./'+path.replace(/\.(tsx?|jsx?)$/i,'');
  files[wrapper]="import React from 'react';\nimport KayApp from '"+target+"';\nimport {KayWidgetflow} from 'kay/widgetflow';\nconst KAY_WIDGETFLOW_ID='"+KAY_WIDGETFLOW_DEMO_ID+"';\nexport default function KayLeadEntry(){\n  return <><KayApp/><KayWidgetflow widgetId={KAY_WIDGETFLOW_ID}/></>;\n}\n";
  entry=wrapper;sync();$('studioFiles').value=wrapper;$('studioCode').value=files[wrapper];
  status('Widgetflow added in '+wrapper+'. Swap KAY_WIDGETFLOW_ID for your own widget id, then Run preview.');
 }catch(e){status(e.message,true);}
}
function leadTemplate(){
 files=Object.assign(Object.create(null),{
  'App.tsx':"import React from 'react';\nimport {KayWidgetflow} from 'kay/widgetflow';\nimport './style.css';\nconst KAY_WIDGETFLOW_ID='"+KAY_WIDGETFLOW_DEMO_ID+"';\nexport default function App(){\n  return <main><small>WIDGETFLOW, LEAD CAPTURE WIDGETS FOR WEBSITES</small><h1>Turn visitors into leads.</h1><p>This page is your app. The widget in the corner is live from widgetflow.co. Tap it and send a test lead.</p><p>Swap KAY_WIDGETFLOW_ID in App.tsx for your own widget id from widgetflow.co, then install this app on your home screen.</p><KayWidgetflow widgetId={KAY_WIDGETFLOW_ID}/></main>;\n}",
  'style.css':'body{background:#0d2018;color:#eaf5e8}main{padding:40px 24px;max-width:520px}small{letter-spacing:2px;color:#d6f68d;font-weight:700}h1{font-size:42px;letter-spacing:-2px;line-height:1.05}p{color:#b9cec0;line-height:1.6}'
 });
 entry='App.tsx';draftName='Widgetflow Lead App';
 const name=$('studioName');if(name)name.value=draftName;
 sync();status('Widgetflow lead app ready. Run preview, tap the widget, then Install.');
}
async function importFiles(list){
 if(busy)return;busy=true;
 try{
  const selected=Array.from(list);if(!selected.length)return;
  if(selected.length===1&&/\.zip$/i.test(selected[0].name)){if(selected[0].size>MAX*4)throw Error('ZIP exceeds 8 MB.');files=await KayZip.read(await selected[0].arrayBuffer());entry=chooseEntry();sync();status('ZIP imported. Choose an entry and preview.');return;}
  if(selected.length>80||selected.reduce((sum,f)=>sum+f.size,0)>MAX)throw Error('Choose up to 80 files and 2 MB total.');
  const next=Object.create(null);
  for(const f of selected){const path=normalize(f.webkitRelativePath||f.name);if(!EXT.test(path)||/(^|\/)(node_modules|\.git|\.next|dist|build)(\/|$)/.test(path))continue;if(Object.hasOwn(next,path))throw Error('Duplicate file: '+path);next[path]=await f.text();}
  if(!Object.keys(next).length)throw Error('No supported source files selected.');
  const paths=Object.keys(next);
  if(paths.every(p=>p.includes('/')&&p.split('/')[0]===paths[0].split('/')[0])){files=Object.create(null);for(const p of paths)files[p.slice(p.indexOf('/')+1)]=next[p];}else files=next;
  entry=chooseEntry();sync();status('Imported. Choose an entry and preview.');
 }catch(e){status(e.message,true);}finally{busy=false;}
}
function openStudio(){
 if(State.locked)return;
 const view=getOrCreateView('studio','Kay Studio','<div class="studio-shell"><header class="studio-hero"><span class="studio-eyebrow">DEVELOPER / WORKSPACE</span><h1>Build inside Kay.</h1><p>Import a project, edit its source, preview and install it on your home screen.</p><div class="studio-formats"><span>HTML</span><span>JS / JSX</span><span>TS / TSX</span><span>React</span></div></header><div class="studio-toolbar"><button id="studioImport" type="button">Import files / ZIP</button><button id="studioFolder" type="button">Import folder</button><button id="studioSample" type="button">React sample</button><button id="studioLead" type="button">Widgetflow lead app</button><button id="studioExport" type="button">Export ZIP</button><input type="file" id="studioFileInput" multiple accept=".html,.htm,.js,.jsx,.ts,.tsx,.css,.json,.zip" hidden><input type="file" id="studioFolderInput" webkitdirectory multiple hidden></div><label class="studio-label" for="studioName">App name</label><input id="studioName" class="studio-input" maxlength="60" value="My App"><label class="studio-label" for="studioEntry">Entry file</label><input id="studioEntry" class="studio-input" placeholder="src/main.tsx"><div class="studio-editorhead"><label for="studioFiles">Source</label><select id="studioFiles" aria-label="Source file"></select></div><textarea id="studioCode" spellcheck="false" autocapitalize="off" aria-label="Source editor"></textarea><div class="studio-toolbar"><button id="studioAdd" type="button">New file</button><button id="studioWidget" type="button">Add Widgetflow widget</button><button id="studioRun" type="button">Run preview</button><button id="studioInstall" type="button">Install</button></div><p id="studioStatus" role="status"></p><div class="studio-preview" id="studioPreview"><div class="studio-placeholder">Run your project to see it here.</div></div><p class="studio-foot">Local source only · sandboxed · React and relative imports supported. Widgetflow, lead capture widgets for websites, renders live from widgetflow.co in HTML and React projects, in preview and in installed apps. Use Add Widgetflow widget, or start from the Widgetflow lead app. Other external APIs stay blocked.</p></div>');
 view.classList.add('open');State.currentApp='studio';
 $('studioImport').onclick=()=>$('studioFileInput').click();$('studioFolder').onclick=()=>$('studioFolderInput').click();
 $('studioFileInput').onchange=e=>importFiles(e.target.files);$('studioFolderInput').onchange=e=>importFiles(e.target.files);
 $('studioSample').onclick=sample;$('studioLead').onclick=leadTemplate;$('studioWidget').onclick=addWidgetflow;$('studioExport').onclick=downloadZip;
 $('studioName').value=draftName;$('studioName').oninput=()=>{draftName=$('studioName').value;saveDraft();};
 $('studioFiles').onchange=()=>{$('studioCode').value=files[$('studioFiles').value]||'';};
 $('studioCode').oninput=()=>{const path=$('studioFiles').value;if(path){files[path]=$('studioCode').value;saveDraft();}};
 $('studioEntry').oninput=()=>{entry=$('studioEntry').value;saveDraft();};
 $('studioAdd').onclick=()=>{try{const raw=prompt('Relative filename, e.g. components/Card.tsx');if(!raw)return;const p=normalize(raw);if(!EXT.test(p)||Object.hasOwn(files,p))throw Error('Unsupported or duplicate filename.');files[p]='';if(!entry)entry=p;sync();$('studioFiles').value=p;$('studioCode').value='';}catch(e){status(e.message,true);}};
 $('studioRun').onclick=()=>{try{frameFor(project(),$('studioPreview'));status('Preview started. Runtime errors appear inside the preview.');}catch(e){status(e.message,true);}};
 $('studioInstall').onclick=async()=>{if(busy)return;busy=true;try{const p=project(),name=safeName($('studioName').value),id='app_'+(crypto.randomUUID?crypto.randomUUID():Date.now());
  await saveAppToDB(id,JSON.stringify(p));const app={id,name,icon:'◈',bg:'#315a50',desc:p.kind==='source'?'Source project · '+p.entry:'Isolated HTML project',category:'Utilities',page:2,isCustom:true,version:'1.0.0',runtime:'kay-project-v1',badge:0};
  storeApps.push(app);installedApps.push(app);saveData();renderHome();renderDock();status(name+' installed on Home.');}catch(e){status(e.message,true);}finally{busy=false;}};
 if(!Object.keys(files).length)sample();else sync();
}
async function openIsolated(app){
 const view=getOrCreateView(app.id,escapeHtml(app.name),'<div class="kay-custom-host" style="position:relative;height:100%;min-height:100%;"><p class="studio-placeholder">Loading isolated app…</p></div>');
 view.classList.add('open');State.currentApp=app.id;
 const host=view.querySelector('.kay-custom-host');
 try{const raw=await loadAppFromDB(app.id);if(!raw)throw Error('App files are missing. Reimport from Kay Studio.');
 if(!view.isConnected||!view.classList.contains('open')||State.locked)return;
 const p=app.runtime==='kay-project-v1'?JSON.parse(raw):{kind:'html',entry:'index.html',files:{'index.html':raw}};
 frameFor(p,host);
 }catch(e){host.textContent=e.message;}
}
Apps.studio={open:openStudio,close:()=>safeCloseView('studio')};
if(!installedApps.some(a=>a.id==='studio')){installedApps.push({id:'studio',name:'Kay Studio',icon:'◈',bg:'#315a50',page:2,badge:0});saveData();}
window.KayStudio={open:openStudio,openApp:openIsolated};
new MutationObserver(records=>{for(const r of records){const el=r.target;if(el instanceof Element&&el.matches('.app-view')&&!el.classList.contains('open'))el.querySelectorAll('.kay-custom-host iframe,.studio-preview iframe').forEach(frame=>frame.remove());}}).observe($('appViews'),{subtree:true,attributes:true,attributeFilter:['class']});
})();