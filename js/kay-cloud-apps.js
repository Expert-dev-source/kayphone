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
 async function load(){const data=await s.api.list(s.order,id==='calendar');if(!active())return;rows=data;render();if(editing&&!rows.some(r=>r.id===editing)){message('The original item no longer exists. Cancel edit before creating a new item.');return;}message((restored?'Draft restored · ':'')+(rows.length?rows.length+' saved · cloud synced':'No saved items yet.'));}
 async function mutate(fn){if(busy||!active())return;busy=true;save.disabled=true;try{await fn();}catch(e){message(e.message||'Could not complete request. Retry.');}finally{busy=false;save.disabled=false;}}
 form.onsubmit=e=>{e.preventDefault();mutate(async()=>{const v=Object.fromEntries(s.fields.map(([name])=>[name,form.elements[name].value.trim()]));if(id==='notes'&&!v.title&&!v.body||id==='reminders'&&!v.text||id==='calendar'&&(!v.title||!v.event_date))throw Error('Fill in the required fields.');if(editing&&!rows.some(r=>r.id===editing))throw Error('Original record is unavailable. Cancel edit first.');const row=s.payload(v);const result=editing?await s.api.update(editing,row):await s.api.insert(row);if(!result)throw Error('Save failed. Your draft has not been cleared.');if(active()){reset();await load();}else if(Supa.getUser()?.id===account){const pending=KaySession.getDraft(id);if(pending&&pending.editing===editing&&s.fields.every(([name])=>String(pending.values?.[name]??'').trim()===v[name]))KaySession.dropDraft(id);}});};
 cancel.onclick=reset;mutate(load);return view;
}
for(const [id,s] of Object.entries(schemas)){const old=Apps[id];Apps[id]={open:()=>signedIn()?openRecords(id,s):old.open(),close:()=>close(id)};}

const oldFiles=Apps.files;
Apps.files={open:function(){
 if(!signedIn())return oldFiles.open();
 const view=appViewOpen('files','Files','<div class="utility-shell kay-cloud-shell"><header class="utility-card kay-cloud-hero"><small>PRIVATE STORAGE</small><h2>Your files</h2><span>Upload, download and delete files in your own Kay account. Maximum 4 MB per file.</span></header><div class="utility-card"><label class="kay-field"><span>Select file</span><input type="file" id="kayFilePicker"></label><button type="button" data-upload-file>Upload privately</button></div><div class="utility-note" role="status" id="kayFileStatus">Loading files…</div><div class="utility-list" data-file-list></div></div>');
 const account=Supa.getUser().id, status=view.querySelector('#kayFileStatus'),picker=view.querySelector('#kayFilePicker'),button=view.querySelector('[data-upload-file]'),list=view.querySelector('[data-file-list]');
 let busy=false;const active=()=>view.isConnected&&Supa.getUser()?.id===account;
 function msg(t){if(active())status.textContent=t;}
 async function load(){const files=await Supa.files.list();if(!active())return;list.replaceChildren();for(const file of files){const row=document.createElement('div');row.className='utility-card';const label=document.createElement('b');label.textContent=file.name.replace(/^[0-9a-f-]{36}_/,'');const actions=document.createElement('div');actions.className='kay-cloud-actions';for(const action of ['Download','Delete']){const b=document.createElement('button');b.type='button';b.textContent=action;b.onclick=()=>run(async()=>{if(action==='Delete'){if(confirm('Delete this private file?')){if(!await Supa.files.remove(file.name))throw Error('Delete failed.');await load();}}else{const blob=await Supa.files.download(file.name);if(!blob)throw Error('Download failed.');if(!active())return;const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=label.textContent;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);msg('Download ready.');}});actions.append(b);}row.append(label,actions);list.append(row);}msg(files.length?files.length+' private files':'No files uploaded.');}
 async function run(fn){if(busy||!active())return;busy=true;button.disabled=true;try{await fn();}catch(e){msg(e.message||'Request failed.');}finally{busy=false;button.disabled=false;}}
 button.onclick=()=>run(async()=>{const file=picker.files[0];if(!file||file.size>4*1024*1024)throw Error('Select a file up to 4 MB.');const name=crypto.randomUUID()+'_'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(0,130);msg('Uploading…');if(!await Supa.files.upload(name,file,'application/octet-stream'))throw Error('Upload failed.');picker.value='';await load();});run(load);return view;
},close:()=>close('files')};
})();