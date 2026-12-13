(function(){
'use strict';
Apps.kaychat={open(){
 const user=Supa.getUser();
 const view=appViewOpen('kaychat','KayChat','<div class="utility-shell kay-cloud-shell"><header class="utility-card kay-cloud-hero"><small>DIRECT MESSAGES</small><h2>KayChat</h2><span>Messages are visible to the sender and recipient. Not end-to-end encrypted.</span></header><form class="utility-card" data-find-peer><label class="kay-field"><span>Find by Kay ID</span><input name="kayid" placeholder="name.kay" maxlength="28" required></label><button>Start conversation</button></form><div class="utility-note" role="status" data-chat-status></div><div class="utility-list" data-inbox></div><section class="utility-card" data-thread hidden><b data-peer-name></b><div class="kay-thread" data-thread-list></div><form data-send-message><label class="kay-field"><span>Message</span><textarea name="body" maxlength="2000"></textarea></label><label class="kay-field"><span>Add a photo</span><input name="photo" type="file" accept="image/*"></label><button>Send</button></form></section></div>');
 const find=view.querySelector('[data-find-peer]'),send=view.querySelector('[data-send-message]'),status=view.querySelector('[data-chat-status]'),inbox=view.querySelector('[data-inbox]'),thread=view.querySelector('[data-thread]'),messages=view.querySelector('[data-thread-list]');
 let peer=null,busy=false,closed=false;
 const active=()=>!closed&&view.isConnected&&State.currentApp==='kaychat'&&Supa.getUser()?.id===user?.id;
 function say(t){if(active())status.textContent=t;}
 if(!user||user.is_anonymous){status.textContent='Sign in with Kay ID to use private messages.';find.querySelectorAll('input,button').forEach(el=>el.disabled=true);return view;}
 async function refresh(){
  const target=peer;
  if(target){
   const rows=await Supa.direct.list(target.id);if(!active()||peer!==target)return;
   const stick=messages.scrollHeight-messages.scrollTop-messages.clientHeight<60;
   messages.replaceChildren();
   for(const row of rows.reverse()){const bubble=document.createElement('div');bubble.className='kay-chat-bubble'+(row.sender_id===user.id?' mine':'');const body=document.createElement('div');body.textContent=row.body;const time=document.createElement('small');time.textContent=new Date(row.created_at).toLocaleString();bubble.append(body);if(row.media_path){const img=document.createElement('img');img.className='kay-chat-photo';img.alt='Photo in this conversation';Supa.social.mediaUrl(row.media_path).then(url=>{if(url)img.src=url;else img.alt='Photo unavailable. Reopen to retry.';});bubble.append(img);}bubble.append(time);messages.append(bubble);}
   if(stick)messages.scrollTop=messages.scrollHeight;
  }else{
   const rows=await Supa.direct.list();const ids=[...new Set(rows.map(r=>r.sender_id===user.id?r.recipient_id:r.sender_id))];const profiles=await Supa.direct.profiles(ids);if(!active()||peer)return;
   inbox.replaceChildren();
   const latest={};
   for(const row of rows){const other=row.sender_id===user.id?row.recipient_id:row.sender_id;if(!latest[other])latest[other]=row;}
   const ordered=ids.slice().sort((a,b)=>String(latest[b]?.created_at||'').localeCompare(String(latest[a]?.created_at||'')));
   for(const id of ordered){
    const p=profiles.find(x=>x.id===id)||{id,kay_id:'Kay member'};
    const b=document.createElement('button');b.className='kay-inbox-row';
    const name=document.createElement('b');name.textContent=p.kay_id||'Kay member';
    const last=latest[id];
    const preview=document.createElement('small');
    preview.textContent=last?((last.sender_id===user.id?'You: ':'')+(last.body||'Photo')+' · '+new Date(last.created_at).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})):'';
    b.append(name,document.createElement('br'),preview);
    b.onclick=()=>openPeer(p);inbox.append(b);
   }
   say(ids.length?'Your recent conversations':'No conversations yet. Find someone by Kay ID above to start one.');
  }
 }
 function openPeer(p){peer=p;thread.hidden=false;view.querySelector('[data-peer-name]').textContent=p.kay_id||'Kay member';messages.replaceChildren();inbox.replaceChildren();say('Private conversation');run(refresh);}
 async function run(fn){if(busy||!active())return;busy=true;try{await fn();}catch(e){say(e.message||'Chat request failed.');}finally{busy=false;}}
 find.onsubmit=e=>{e.preventDefault();run(async()=>{const p=await Supa.direct.find(find.elements.kayid.value);if(!p||p.id===user.id)throw Error('No other account matches that Kay ID.');if(!active())return;peer=p;thread.hidden=false;view.querySelector('[data-peer-name]').textContent=p.kay_id;messages.replaceChildren();inbox.replaceChildren();await refresh();say('Private conversation');});};
 send.onsubmit=e=>{e.preventDefault();if(!peer)return;if(!send.elements.body.value.trim()&&!send.elements.photo.files[0]){say('Write a message or add a photo first.');return;}run(async()=>{const input=send.elements.body;await Supa.direct.send(peer.id,input.value,send.elements.photo.files[0]||null);if(!active())return;input.value='';send.elements.photo.value='';await refresh();messages.scrollTop=messages.scrollHeight;say('Message sent');});};
 const back=document.createElement('button');back.type='button';back.textContent='All conversations';back.onclick=()=>{peer=null;thread.hidden=true;run(refresh);};thread.prepend(back);
 const timer=setInterval(()=>{if(!document.hidden)run(refresh);},8000);view.kayCleanup=()=>{closed=true;clearInterval(timer);messages.replaceChildren();inbox.replaceChildren();};run(refresh);return view;
},close(){const view=document.getElementById('view-kaychat');if(view)view.remove();State.currentApp=null;}};
})();
