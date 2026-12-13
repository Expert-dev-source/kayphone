/* Signed-in productivity apps. Local guest data stays separate and is never auto-uploaded. */
(function(){
'use strict';
const signedIn=()=>!!Supa.getUser()&&!Supa.getUser().is_anonymous;
const esc=escapeHtml;
const schemas={
 notes:{title:'Notes',heading:'Your notebook',description:'Private notes, synced to your Kay ID.',api:Supa.notes,order:'updated_at',fields:[['title','Title','text',120],['body','Note','textarea',20000]],item:r=>[r.title||'Untitled',r.body],payload:v=>({title:v.title,body:v.body,updated_at:new Date().toISOString()})},
 reminders:{title:'Reminders',heading:'Make time for what matters',description:'Private tasks and due dates, synced to your account.',api:Supa.reminders,order:'created_at',fields:[['text','Reminder','text',500],['due_date','Due date','date',0]],item:r=>[r.text,r.due_date||'No due date'],payload:v=>({text:v.text,due_date:v.due_date||null}),toggle:'completed'},
 calendar:{title:'Calendar',heading:'Your schedule',description:'Private events on every signed-in device.',api:Supa.calendarEvents,order:'event_date',fields:[['title','Event name','text',200],['event_date','Date','date',0],['event_time','Time (optional)','time',0]],item:r=>[r.title,r.event_date+' · '+r.event_time],payload:v=>({title:v.title,event_date:v.event_date,event_time:v.event_time||'All Day'})}
};
function close(id){safeCloseView(id);}
function openRecords(id,s){
 const fields=s.fields.map(([name,label,type,max])=>'<label class="kay-field"><span>'+label+'</span>'+(type==='textarea'?'<textarea name="'+name+'" maxlength="'+max+'"></textarea>':'<input name="'+name+'" type="'+type+'" '+(max?'maxlength="'+max+'"':'')+'>')+'</label>').join('');
 const view=appViewOpen(id,s.title,'<div class="utility-shell kay-cloud-shell"><header class="utility-card kay-cloud-hero"><small>PRIVATE · KAY ID</small><h2>'+s.heading+'</h2><span>'+s.description+'</span></header><form class="utility-card" data-record-form>'+fields+'<div class="kay-cloud-actions"><button type="submit">Save</button><button type="button" data-cancel hidden>Cancel edit</button></div></form><label class="kay-field"><span>Search saved items</span><input type="search" data-record-search placeholder="Search '+s.title.toLowerCase()+'"></label><div role="status" class="utility-note" data-record-status>Loading your records…</div><div class="utility-list" data-record-list></div></div>');
 const form=view.querySelector('form'),list=view.querySelector('[data-record-list]'),status=view.querySelector('[data-record-status]'),save=form.querySelector('[type=submit]'),cancel=form.querySelector('[data-cancel]');
 const account=Supa.getUser().id;let rows=[],editing=null,busy=false;
 const search=view.querySelector('[data-record-search]');search.oninput=()=>{stash();render();};
 const active=()=>view.isConnected&&State.currentApp===id&&Supa.getUser()?.id===account;
 function message(t){if(active())status.textContent=t;}
 function stash(){if(active())KaySession.putDraft(id,{editing,values:Object.fromEntries(s.fields.map(([name])=>[name,form.elements[name].value])),query:search.value});}
 function reset(){editing=null;form.reset();cancel.hidden=true;save.textContent='Save';if(active())KaySession.dropDraft(id);}
 form.addEventListener('input',stash);
 const restored=KaySession.getDraft(id);if(restored){editing=restored.editing||null;for(const [name] of s.fields)form.elements[name].value=restored.values?.[name]??'';search.value=restored.query||'';save.textContent=editing?'Save changes':'Save';cancel.hidden=!editing;}
 function render(){
  list.replaceChildren();const q=search.value.trim().toLowerCase();const visible=rows.filter(row=>s.item(row).some(value=>String(value??'').toLowerCase().includes(q)));if(q&&!visible.length){list.textContent='No matching items.';return;}for(const row of visible){const [title,detail]=s.item(row);const card=document.createElement('article');card.className='utility-card kay-record';
   card.innerHTML='<div class="kay-record-heading"><b>'+esc(title)+'</b>'+(s.toggle?'<label><input type="checkbox" aria-label="Completed" '+(row[s.toggle]?'checked':'')+'> Done</label>':'')+'</div><span class="kay-record-detail">'+esc(detail)+'</span><div class="kay-cloud-actions"><button type="button" data-edit>Edit</button><button type="button" data-delete>Delete</button></div>';
   card.querySelector('[data-edit]').onclick=()=>{if(busy)return;editing=row.id;for(const [name] of s.fields){const val=row[name];form.elements[name].value=val==='All Day'?'':val??'';}save.textContent='Save changes';cancel.hidden=false;stash();form.scrollIntoView({block:'nearest'});};
   card.querySelector('[data-delete]').onclick=()=>mutate(async()=>{if(!confirm('Delete this item from your account?'))return;if(!await s.api.remove(row.id))throw Error('Delete failed.');if(editing===row.id)reset();await load();});
   const check=card.querySelector('[type=checkbox]');if(check)check.onchange=()=>mutate(async()=>{if(!await s.api.update(row.id,{[s.toggle]:check.checked}))throw Error('Update failed.');await load();}).then(()=>{if(active())render();});
   list.append(card);
  }
 }
 async function load(){const data=await s.api.list(s.order,id==='calendar');if(!active())return;rows=data;render();if(editing&&!rows.some(r=>r.id===editing)){message('The original item no longer exists. Cancel edit before creating a new item.');return;}const waiting=Supa.sync?Supa.sync.status().pending:0;message((restored?'Draft restored · ':'')+(rows.length?rows.length+' saved · '+(waiting?waiting+' waiting to sync':navigator.onLine?'cloud synced':'offline, showing this device'):'No saved items yet.'));}
 async function mutate(fn){if(busy||!active())return;busy=true;save.disabled=true;try{await fn();}catch(e){message(e.message||'Could not complete request. Retry.');}finally{busy=false;save.disabled=false;}}
 form.onsubmit=e=>{e.preventDefault();mutate(async()=>{const v=Object.fromEntries(s.fields.map(([name])=>[name,form.elements[name].value.trim()]));if(id==='notes'&&!v.title&&!v.body||id==='reminders'&&!v.text||id==='calendar'&&(!v.title||!v.event_date))throw Error('Fill in the required fields.');if(editing&&!rows.some(r=>r.id===editing))throw Error('Original record is unavailable. Cancel edit first.');const row=s.payload(v);const result=editing?await s.api.update(editing,row):await s.api.insert(row);if(!result)throw Error('Save failed. Your draft has not been cleared.');if(active()){reset();await load();}else if(Supa.getUser()?.id===account){const pending=KaySession.getDraft(id);if(pending&&pending.editing===editing&&s.fields.every(([name])=>String(pending.values?.[name]??'').trim()===v[name]))KaySession.dropDraft(id);}});};
 cancel.onclick=reset;mutate(load);return view;
}
for(const [id,s] of Object.entries(schemas)){const old=Apps[id];Apps[id]={open:()=>signedIn()?openRecords(id,s):old.open(),close:()=>close(id)};}

const oldFiles=Apps.files;
Apps.files={open:function(){
 if(!signedIn())return oldFiles.open();
 const view=appViewOpen('files','Files','<div class="utility-shell kay-cloud-shell"><header class="utility-card kay-cloud-hero"><small>PRIVATE / KAY CLOUD</small><h2>Your files</h2><span>Private account storage · 4 MB maximum per file.</span></header><div class="utility-card"><label class="kay-field"><span>Choose files</span><input type="file" id="kayFilePicker" multiple></label><button type="button" data-upload-file>Upload privately</button></div><div class="utility-card kay-file-toolbar"><label class="kay-field"><span>Search files</span><input type="search" data-file-search placeholder="Filename"></label><label class="kay-field"><span>Sort files</span><select data-file-sort><option value="recent">Newest first</option><option value="name">Name A–Z</option><option value="size">Largest first</option></select></label><button type="button" data-file-refresh>Refresh</button></div><p class="utility-note" role="status" id="kayFileStatus">Loading files…</p><section class="utility-card" data-preview hidden><div class="kay-record-heading"><b data-preview-title></b><button type="button" data-preview-close>Close</button></div><div class="kay-file-preview" data-preview-body></div></section><div class="utility-list" data-file-list></div><button type="button" data-file-more hidden>Show more</button></div>');
 const account=Supa.getUser().id,$=q=>view.querySelector(q),status=$('#kayFileStatus'),picker=$('#kayFilePicker'),button=$('[data-upload-file]'),list=$('[data-file-list]'),search=$('[data-file-search]'),sort=$('[data-file-sort]'),more=$('[data-file-more]'),preview=$('[data-preview]'),previewBody=$('[data-preview-body]');
 let busy=false,files=[],limit=30,previewUrl=null,previewRevision=0;
 const active=()=>view.isConnected&&State.currentApp==='files'&&Supa.getUser()?.id===account&&Supa.canEnter();
 const nameOf=f=>f.name.replace(/^[0-9a-f-]{36}_/,'');
 const sizeOf=f=>Math.max(0,Number(f.metadata?.size)||0);
 const sizeText=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(2)+' MB';
 const extOf=f=>nameOf(f).split('.').pop().toLowerCase();
 const imageTypes={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp'};
 const textTypes=new Set(['txt','md','csv','json','log','js','ts','css','html','xml','yaml','yml']);
 function msg(t){if(active())status.textContent=t;}
 function closePreview(){previewRevision++;if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=null;previewBody.replaceChildren();preview.hidden=true;}
 view.kayCleanup=closePreview;
 $('[data-preview-close]').onclick=closePreview;
 async function download(file){const blob=await Supa.files.download(file.name);if(!blob)throw Error('Download failed.');if(!active())return;const url=URL.createObjectURL(new Blob([blob],{type:'application/octet-stream'}));const a=document.createElement('a');a.href=url;a.download=nameOf(file);a.rel='noopener';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);msg('Download ready.');}
 async function showPreview(file){
  closePreview();const request=previewRevision;const ext=extOf(file);if(!imageTypes[ext]&&!textTypes.has(ext))throw Error('Preview unavailable for this file type. Use Download.');
  const blob=await Supa.files.download(file.name);if(!blob)throw Error('Preview download failed.');if(!active()||request!==previewRevision)return;
  if(blob.size>4*1024*1024)throw Error('File exceeds the preview limit.');
  $('[data-preview-title]').textContent=nameOf(file);
  if(imageTypes[ext]){const img=document.createElement('img');img.alt=nameOf(file);previewUrl=URL.createObjectURL(new Blob([blob],{type:imageTypes[ext]}));img.src=previewUrl;img.onerror=()=>{if(active()&&request===previewRevision)previewBody.textContent='Image could not be decoded.';};previewBody.append(img);}
  else{const contents=await blob.slice(0,512*1024).text();if(!active()||request!==previewRevision)return;if(ext==='html'||ext==='htm'){const render=document.createElement('button');render.type='button';render.textContent='Render page';render.onclick=()=>{previewBody.replaceChildren(kayWidgetFrame(contents,nameOf(file)));};const pre=document.createElement('pre');pre.textContent=contents.slice(0,128*1024);previewBody.append(render,pre);}else previewBody.textContent=contents.slice(0,128*1024)+(blob.size>128*1024?'\n\n[Preview truncated at 128 KB]':'');}
  preview.hidden=false;preview.scrollIntoView({block:'nearest'});
 }
 function render(){
  if(!active())return;const query=search.value.trim().toLowerCase();const rows=files.filter(f=>nameOf(f).toLowerCase().includes(query));rows.sort((a,b)=>sort.value==='name'?nameOf(a).localeCompare(nameOf(b)):sort.value==='size'?sizeOf(b)-sizeOf(a):(Date.parse(b.created_at)||0)-(Date.parse(a.created_at)||0));
  list.replaceChildren();
  for(const file of rows.slice(0,limit)){const row=document.createElement('article');row.className='utility-card kay-record';const label=document.createElement('b');label.textContent=nameOf(file);const meta=document.createElement('small');meta.textContent=sizeText(sizeOf(file))+(file.created_at?' · '+new Date(file.created_at).toLocaleDateString():'');const actions=document.createElement('div');actions.className='kay-cloud-actions';
   const make=(title,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=title;b.onclick=()=>run(fn);actions.append(b);};
   if(imageTypes[extOf(file)]||textTypes.has(extOf(file)))make('Preview',()=>showPreview(file));
   make('Download',()=>download(file));
   make('Delete',async()=>{if(!confirm('Delete this private file?'))return;if(!await Supa.files.remove(file.name))throw Error('Delete failed.');closePreview();await load();});
   row.append(label,meta,actions);list.append(row);
  }
  if(!rows.length)list.textContent=query?'No matching files.':'No files uploaded.';
  more.hidden=rows.length<=limit;msg(rows.length+' matching · '+files.length+' loaded'+(files.length>=1000?' · listing capped at 1,000':''));
 }
 async function load(){const next=await Supa.files.list();if(!active())return;files=next;render();}
 async function run(fn){if(busy||!active())return;busy=true;button.disabled=true;try{await fn();}catch(e){msg(e.message||'Request failed.');}finally{busy=false;button.disabled=false;}}
 search.oninput=()=>{limit=30;render();};sort.onchange=()=>{limit=30;render();};more.onclick=()=>{limit+=30;render();};$('[data-file-refresh]').onclick=()=>run(load);
 button.onclick=()=>run(async()=>{const selected=Array.from(picker.files).slice(0,20);if(!selected.length)throw Error('Select files first.');let saved=0,failed=0;for(const file of selected){if(!active())return;if(!file.size||file.size>4*1024*1024){failed++;continue;}const name=crypto.randomUUID()+'_'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(0,130);msg('Uploading '+nameOf({name})+'…');try{if(await Supa.files.upload(name,file,'application/octet-stream'))saved++;else failed++;}catch{failed++;}}picker.value='';await load();msg(saved+' uploaded · '+failed+' failed or too large.');});
 run(load);return view;
},close:()=>close('files')};
})();
