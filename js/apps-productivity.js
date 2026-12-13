function localList(key){try{const v=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(v)?v:[]}catch(e){return[]}}
function saveLocalList(key,value){localStorage.setItem(key,JSON.stringify(value))}

Apps.notes={open:function(){
 const items=localList('kayv3_notes_local');
 const view=appViewOpen('notes','Notes','<div class="utility-shell"><div class="utility-card"><input id="kayNoteTitle" placeholder="Note title" maxlength="120"><textarea id="kayNoteBody" placeholder="Start writing…"></textarea><button id="kayAddNote">Save note</button><button type="button" id="kayCancelNote" hidden>Cancel edit</button></div><label class="kay-field"><span>Search notes</span><input id="kayNoteSearch" type="search" placeholder="Search title or text"></label><div id="kayNotesList" class="utility-list"></div></div>');
 const list=document.getElementById('kayNotesList'),title=document.getElementById('kayNoteTitle'),body=document.getElementById('kayNoteBody'),save=document.getElementById('kayAddNote'),cancel=document.getElementById('kayCancelNote'),search=document.getElementById('kayNoteSearch');
 let editing=-1;
 function render(){
  const q=search.value.trim().toLowerCase();
  list.replaceChildren();
  const visible=items.map((n,i)=>[n,i]).filter(([n])=>!q||((n.title||'')+' '+(n.body||'')).toLowerCase().includes(q));
  if(!visible.length){list.innerHTML='<div class="utility-note">'+(q?'No matching notes.':'Your notes appear here. Write one above.')+'</div>';return;}
  for(const [note,index] of visible){
   const card=document.createElement('article');card.className='utility-card kay-record';
   const head=document.createElement('div');head.className='kay-record-heading';
   const heading=document.createElement('b');heading.textContent=note.title||'Untitled';
   head.append(heading);
   const text=document.createElement('span');text.textContent=note.body||'';
   const actions=document.createElement('div');actions.className='kay-cloud-actions';
   const edit=document.createElement('button');edit.type='button';edit.textContent='Edit';
   edit.onclick=()=>{editing=index;title.value=note.title||'';body.value=note.body||'';save.textContent='Save changes';cancel.hidden=false;title.focus();};
   const remove=document.createElement('button');remove.type='button';remove.textContent='Delete';remove.dataset.removeNote=index;
   remove.onclick=()=>{if(!confirm('Delete this note?'))return;items.splice(index,1);saveLocalList('kayv3_notes_local',items);if(editing===index)cancel.click();render();};
   actions.append(edit,remove);card.append(head,text,actions);list.append(card);
  }
 }
 save.onclick=()=>{
  const t=title.value.trim(),b=body.value.trim();
  if(!t&&!b){showToast('📝','Write something first');return;}
  if(editing>=0&&items[editing])items[editing]={...items[editing],title:t,body:b};
  else items.unshift({id:crypto.randomUUID(),title:t,body:b});
  saveLocalList('kayv3_notes_local',items);
  title.value='';body.value='';editing=-1;save.textContent='Save note';cancel.hidden=true;
  render();showToast('📝','Note saved');
 };
 cancel.onclick=()=>{editing=-1;title.value='';body.value='';save.textContent='Save note';cancel.hidden=true;};
 search.oninput=render;
 render();return view;
},close:function(){const v=document.getElementById('view-notes');if(v)v.remove();State.currentApp=null;}};
Apps.reminders={open:function(){
 const items=localList('kayv3_reminders_local');
 const view=appViewOpen('reminders','Reminders','<div class="utility-shell"><div class="utility-card"><input id="kayReminderText" placeholder="Remind me to…" maxlength="500"><label class="kay-field"><span>Due date</span><input id="kayReminderDue" type="date"></label><button id="kayAddReminder">Add reminder</button><button type="button" id="kayClearDone">Clear completed</button></div><div id="kayReminderList" class="utility-list"></div></div>');
 const list=document.getElementById('kayReminderList'),input=document.getElementById('kayReminderText'),due=document.getElementById('kayReminderDue');
 const today=new Date().toISOString().slice(0,10);
 function render(){
  list.replaceChildren();
  if(!items.length){list.innerHTML='<div class="utility-note">No reminders yet. Add one above.</div>';return;}
  const sorted=items.map((r,i)=>[r,i]).sort((a,b)=>(a[0].done-b[0].done)||String(a[0].due_date||'9999').localeCompare(String(b[0].due_date||'9999')));
  for(const [row,index] of sorted){
   const card=document.createElement('article');card.className='utility-card kay-record';
   const head=document.createElement('div');head.className='kay-record-heading';
   const label=document.createElement('label');
   const check=document.createElement('input');check.type='checkbox';check.checked=!!row.done;
   check.onchange=()=>{items[index].done=check.checked;saveLocalList('kayv3_reminders_local',items);render();window.KaySession?.checkDue();};
   const text=document.createElement('span');text.textContent=row.text;
   if(row.done)text.style.textDecoration='line-through';
   label.append(check,document.createTextNode(' '),text);
   const remove=document.createElement('button');remove.type='button';remove.textContent='Delete';
   remove.onclick=()=>{items.splice(index,1);saveLocalList('kayv3_reminders_local',items);render();};
   head.append(label,remove);card.append(head);
   if(row.due_date){
    const meta=document.createElement('small');
    meta.textContent=(row.due_date<today&&!row.done?'Overdue · ':'Due ')+row.due_date;
    if(row.due_date<today&&!row.done)meta.style.color='var(--ios-red)';
    card.append(meta);
   }
   list.append(card);
  }
 }
 document.getElementById('kayAddReminder').onclick=()=>{
  const text=input.value.trim();
  if(!text){showToast('✅','Write the reminder first');return;}
  items.push({id:crypto.randomUUID(),text,due_date:due.value||null,done:false});
  saveLocalList('kayv3_reminders_local',items);
  input.value='';due.value='';render();window.KaySession?.checkDue();
 };
 document.getElementById('kayClearDone').onclick=()=>{
  const kept=items.filter(r=>!r.done);
  items.length=0;items.push(...kept);
  saveLocalList('kayv3_reminders_local',items);render();
 };
 render();return view;
},close:function(){const v=document.getElementById('view-reminders');if(v)v.remove();State.currentApp=null;}};
function calculateKayExpression(expression){
 const tokens=expression.match(/\d+(?:\.\d*)?|\.\d+|[+−×÷%]/g)||[];
 if(!tokens.length||tokens.join('')!==expression||expression.length>200)throw Error('Invalid expression');
 let i=0;
 function number(){let sign=1;if(tokens[i]==='−'||tokens[i]==='+'){if(tokens[i++]==='−')sign=-1;}const t=tokens[i++];if(!t||!/^\d*\.?\d+$|^\d+\.$/.test(t))throw Error('Invalid number');return sign*Number(t);}
 function term(){let n=number();if(tokens[i]==='%'){i++;n=n/100;}while(tokens[i]==='×'||tokens[i]==='÷'){const op=tokens[i++],v=number();n=op==='×'?n*v:n/v;if(tokens[i]==='%'){i++;n=n/100;}}return n;}
 let result=term();while(tokens[i]==='+'||tokens[i]==='−'){const op=tokens[i++],v=term();result=op==='+'?result+v:result-v;}
 if(i!==tokens.length||!Number.isFinite(result))throw Error('Invalid result');return Number(result.toPrecision(12));
}

Apps.calculator={open:function(){
 const view=appViewOpen('calculator','Calculator','<div class="calculator-shell"><input id="kayCalcDisplay" readonly value="0" aria-label="Calculator display"><div class="calculator-grid">'+['C','⌫','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','0','.','='].map(k=>'<button data-calc="'+k+'">'+k+'</button>').join('')+'</div><section class="utility-card"><div class="kay-record-heading"><b>History</b><button type="button" data-calc-clear>Clear</button></div><div data-calc-history></div></section></div>');
 let expr='';
 const display=document.getElementById('kayCalcDisplay'),historyBox=view.querySelector('[data-calc-history]');
 let history=localList('kay_calc_history_v1').filter(r=>r&&typeof r.expr==='string'&&typeof r.result==='string');
 function renderHistory(){
  historyBox.replaceChildren();
  if(!history.length){historyBox.textContent='No calculations yet.';return;}
  for(const row of history.slice(0,20)){
   const line=document.createElement('button');line.type='button';line.className='kay-calc-line';
   line.textContent=row.expr+' = '+row.result;
   line.onclick=()=>{expr=row.result.replace('-','−');display.value=expr;};
   historyBox.append(line);
  }
 }
 function press(k){
  if(k==='C'){expr='';display.value='0';return;}
  if(k==='⌫'){expr=expr.slice(0,-1);display.value=expr||'0';return;}
  if(k==='='){
   if(!expr)return;
   try{
    const result=String(calculateKayExpression(expr));
    history.unshift({expr,result});history=history.slice(0,50);
    saveLocalList('kay_calc_history_v1',history);renderHistory();
    display.value=result;expr=result.replace('-','−');
   }catch{display.value='Error';expr='';}
   return;
  }
  if(expr.length<100)expr+=k;
  display.value=expr;
 }
 view.addEventListener('click',e=>{
  const b=e.target.closest('[data-calc]');
  if(b){press(b.dataset.calc);return;}
  if(e.target.closest('[data-calc-clear]')){history=[];saveLocalList('kay_calc_history_v1',history);renderHistory();}
 });
 const onKey=e=>{
  if(State.currentApp!=='calculator')return;
  const map={'Enter':'=','=':'=','Escape':'C','Backspace':'⌫','*':'×','/':'÷','-':'−'};
  const k=map[e.key]||e.key;
  if(/^[0-9.+%]$/.test(k)||['=','C','⌫','×','÷','−'].includes(k)){e.preventDefault();press(k);}
 };
 document.addEventListener('keydown',onKey);
 view.kayCleanup=()=>document.removeEventListener('keydown',onKey);
 renderHistory();return view;
},close:function(){const v=document.getElementById('view-calculator');if(v)v.remove();State.currentApp=null;}};


Apps.files={open:function(){
 const view=appViewOpen('files','Files','<div class="utility-shell kay-cloud-shell"><header class="utility-card kay-cloud-hero"><small>LOCAL FILES</small><h2>Open a file</h2><span>Preview text and images here, or download a copy. Sign in with Kay ID for private cloud files on every device.</span></header><div class="utility-card"><label class="kay-field"><span>Choose a file</span><input id="kayFilePicker" type="file"></label><div id="kayFileStatus" class="utility-note" role="status">Nothing opened yet.</div><div class="kay-cloud-actions"><button type="button" data-local-download hidden>Download copy</button></div></div><section class="utility-card" data-local-preview hidden><b data-local-name></b><div data-local-body></div></section></div>');
 const picker=view.querySelector('#kayFilePicker'),status=view.querySelector('#kayFileStatus'),preview=view.querySelector('[data-local-preview]'),body=view.querySelector('[data-local-body]'),download=view.querySelector('[data-local-download]');
 let current=null,url=null;
 view.kayCleanup=()=>{if(url)URL.revokeObjectURL(url);};
 picker.onchange=async()=>{
  const file=picker.files[0];
  if(!file)return;
  current=file;
  if(url)URL.revokeObjectURL(url);
  url=URL.createObjectURL(file);
  download.hidden=false;
  view.querySelector('[data-local-name]').textContent=file.name;
  status.textContent=file.name+' · '+(file.size<1024?file.size+' B':file.size<1048576?(file.size/1024).toFixed(1)+' KB':(file.size/1048576).toFixed(2)+' MB')+' · '+(file.type||'unknown type');
  body.replaceChildren();preview.hidden=false;
  if(file.type.startsWith('image/')){
   const img=document.createElement('img');img.src=url;img.alt=file.name;img.style.maxWidth='100%';img.style.borderRadius='12px';body.append(img);
  }else if(file.type.startsWith('text/')||/\.(txt|md|csv|json|log|js|ts|css|xml|ya?ml)$/i.test(file.name)){
   const pre=document.createElement('pre');pre.style.whiteSpace='pre-wrap';pre.style.overflowWrap='anywhere';
   const text=await file.slice(0,128*1024).text();
   pre.textContent=text+(file.size>128*1024?'\n\n[Preview truncated at 128 KB]':'');
   body.append(pre);
  }else if(file.type.startsWith('audio/')||file.type.startsWith('video/')){
   const media=document.createElement(file.type.startsWith('audio/')?'audio':'video');
   media.src=url;media.controls=true;media.style.maxWidth='100%';body.append(media);
  }else{
   body.textContent='No preview for this file type. Download a copy to open it in another app.';
  }
 };
 download.onclick=()=>{if(!current||!url)return;const a=document.createElement('a');a.href=url;a.download=current.name;a.click();};
 return view;
},close:function(){const v=document.getElementById('view-files');if(v)v.remove();State.currentApp=null;}};

