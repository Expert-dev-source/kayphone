// ===== STORE =====
Apps.store = {
  open: function() {
    const old = document.getElementById('view-store');
    if (old) old.remove();
    const view = getOrCreateView('store', 'Kay Store',
      '<div style="padding:24px 20px 0;">' +
        '<div style="font-size:28px;font-weight:800;color:#fff;letter-spacing:-0.5px;">Kay Store</div>' +
        '<div style="font-size:13px;color:var(--ios-text-secondary);margin-top:4px;">Your app ecosystem — install, launch, and manage experiences</div>' +
      '</div>' +
      '<div style="margin:16px 16px 0;display:flex;align-items:center;gap:10px;background:rgba(255,255,255,0.08);border-radius:14px;padding:11px 14px;">' +
        '<span style="font-size:17px;color:var(--ios-text-secondary);">⌕</span><input id="storeSearch" type="search" placeholder="Search apps and categories" aria-label="Search Kay Store" oninput="renderStore()" style="flex:1;background:transparent;border:0;outline:0;color:#fff;font-size:15px;min-width:0;">' +
      '</div>' +
      '<div id="storeFilters" style="display:flex;gap:8px;overflow-x:auto;padding:14px 16px 2px;scrollbar-width:none;">' +
        ['Featured','Productivity','Creative','Games','Social','Utilities'].map(function(c,i) { return '<button type="button" class="store-filter ' + (i===0?'active':'') + '" data-storecategory="' + c + '" onclick="selectStoreCategory(\'' + c + '\')">' + c + '</button>'; }).join('') +
      '</div>' +
      '<div style="margin:16px 16px 0;" onclick="KayStudio.open()">' +
        '<div style="background:linear-gradient(135deg,rgba(10,132,255,0.15),rgba(191,90,242,0.15));border:2px dashed rgba(255,255,255,0.2);border-radius:22px;padding:28px 20px;text-align:center;cursor:pointer;">' +
          '<div style="width:60px;height:60px;border-radius:16px;background:linear-gradient(135deg,var(--ios-blue),var(--ios-purple));display:flex;align-items:center;justify-content:center;font-size:28px;margin:0 auto 12px;">📤</div>' +
          '<div style="font-size:16px;font-weight:700;color:#fff;margin-bottom:6px;">Open Kay Studio</div>' +
          '<div style="font-size:13px;color:var(--ios-text-secondary);line-height:1.5;">Import HTML, JavaScript, TypeScript or React. Edit, preview and install your own apps.</div>' +
        '</div>' +
      '</div>' +
      '<div style="padding:20px 16px 0;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;"><div style="font-size:13px;font-weight:700;color:var(--ios-text-secondary);text-transform:uppercase;letter-spacing:0.6px;">Discover</div><span id="storeResultCount" style="font-size:11px;color:var(--ios-text-tertiary);"></span></div>' +
        '<div id="storeAvailable"></div>' +
      '</div>' +
      '<div style="padding:20px 16px 16px;">' +
        '<div style="font-size:13px;font-weight:700;color:var(--ios-text-secondary);text-transform:uppercase;letter-spacing:0.6px;margin-bottom:12px;">Built-in Apps</div>' +
        '<div id="storeInstalled" style="display:flex;flex-direction:column;gap:6px;"></div>' +
      '</div>'
    );
    setTimeout(function() { view.classList.add('open'); renderStore(); }, 10);
    State.currentApp = 'store';
  },
  close: function() {
    const v = document.getElementById('view-store');
    if (v) v.classList.remove('open');
    State.currentApp = null;
  }
};

const KAY_STORE_CATALOG = [
  {id:'notes',name:'Notes+',icon:'📝',category:'Productivity',desc:'Capture ideas, checklists, and polished notes.',bg:'linear-gradient(135deg,#FFD60A,#FF9F0A)'},
  {id:'assistant',name:'Kay AI',icon:'🤖',category:'Utilities',desc:'A calm voice assistant for your phone.',bg:'linear-gradient(135deg,#5E5CE6,#BF5AF2)'},
  {id:'studio',name:'Kay Studio',icon:'🎨',category:'Creative',desc:'Create, remix, and share your next idea.',bg:'linear-gradient(135deg,#FF375F,#BF5AF2)'},
  {id:'games',name:'Kay Arcade',icon:'🎮',category:'Games',desc:'Three polished quick games designed for KayPhone.',bg:'linear-gradient(135deg,#0A84FF,#30D158)'},
  {id:'kaychat',name:'KayChat',icon:'💬',category:'Social',desc:'Keep conversations close and expressive.',bg:'linear-gradient(135deg,#25D366,#128C7E)'},
  {id:'files',name:'Files',icon:'📁',category:'Utilities',desc:'Organize downloads and cloud documents.',bg:'linear-gradient(135deg,#5E5CE6,#0A84FF)'}
];
let selectedStoreCategory = 'Featured';
function selectStoreCategory(category) {
  selectedStoreCategory = category;
  document.querySelectorAll('.store-filter').forEach(function(btn) { btn.classList.toggle('active', btn.dataset.storecategory === category); });
  renderStore();
}


// ===== STOCKS =====
Apps.stocks={
 open:function(){
  const key='kay_watchlist_v1_'+(Supa.getUser()?.id||'guest');
  let symbols=localList(key).filter(x=>typeof x==='string'&&/^[A-Z0-9.-]{1,12}$/.test(x));
  const view=appViewOpen('stocks','Stocks','<div class="utility-shell kay-cloud-shell"><header class="utility-card kay-cloud-hero"><small>MARKET WATCH</small><h2>Your watchlist</h2><span>Track symbols and open their market quotes. Live prices are not supplied inside KayPhone.</span></header><form class="utility-card"><label class="kay-field"><span>Stock symbol</span><input name="symbol" maxlength="12" placeholder="e.g. AAPL" autocomplete="off" required></label><button>Add symbol</button></form><div class="utility-list" data-watchlist></div><div class="utility-note" role="status" data-watch-status></div></div>');
  const list=view.querySelector('[data-watchlist]'),status=view.querySelector('[data-watch-status]'),form=view.querySelector('form');
  function render(){list.replaceChildren();for(const symbol of symbols){const card=document.createElement('article');card.className='utility-card';const title=document.createElement('b');title.textContent=symbol;const a=document.createElement('a');a.href='https://finance.yahoo.com/quote/'+encodeURIComponent(symbol)+'/';a.target='_blank';a.rel='noopener noreferrer';a.textContent='View market quote ↗';a.className='kay-market-link';const remove=document.createElement('button');remove.type='button';remove.textContent='Remove';remove.onclick=()=>{symbols=symbols.filter(x=>x!==symbol);saveLocalList(key,symbols);render();};card.append(title,a,remove);list.append(card);}status.textContent=symbols.length?symbols.length+' saved symbols · no live feed connected':'Add a symbol to build your watchlist.';}
  form.onsubmit=e=>{e.preventDefault();const value=form.elements.symbol.value.trim().toUpperCase();if(!/^[A-Z0-9.-]{1,12}$/.test(value)){status.textContent='Enter a valid market symbol.';return;}if(!symbols.includes(value)&&symbols.length<50){symbols.push(value);saveLocalList(key,symbols);}form.reset();render();};render();return view;
 },close:()=>safeCloseView('stocks')
};

// ===== KAY ARCADE =====
let snakeGame = null, snakeDx = 1, snakeDy = 0, stackGame = null, memoryState = null;
Apps.games = {
  open: function() {
    const old = document.getElementById('view-games'); if (old) old.remove();
    const view = getOrCreateView('games', 'Kay Arcade',
      '<div class="arcade-shell">' +
        '<div class="arcade-hero"><div class="arcade-kicker">KAY ORIGINALS · 01</div><div class="arcade-title">Play something<br><span>beautiful.</span></div><div class="arcade-subtitle">Quick games built for KayPhone. No ads. No waiting.</div><div class="arcade-stats"><span>🏆 Best score <b id="arcadeBestScore">' + (localStorage.getItem('kayv3_best_score') || '0') + '</b></span><span>⚡ 3 games</span></div></div>' +
        '<div class="arcade-section-label">CHOOSE A GAME</div>' +
        '<div class="arcade-game-list">' +
          '<button class="arcade-card arcade-snake" onclick="openSnake()"><span class="arcade-art">✦</span><span><b>Neon Snake</b><small>Classic chase · swipe or tap</small></span><i>›</i></button>' +
          '<button class="arcade-card arcade-stack" onclick="openStackRush()"><span class="arcade-art">▰</span><span><b>Stack Rush</b><small>Place the block · beat your best</small></span><i>›</i></button>' +
          '<button class="arcade-card arcade-memory" onclick="openMemoryFlip()"><span class="arcade-art">◈</span><span><b>Memory Flip</b><small>Match the pairs · train your brain</small></span><i>›</i></button>' +
        '</div>' +
        '<div id="gameArea" class="game-area"></div>' +
      '</div>'
    );
    setTimeout(() => view.classList.add('open'), 10); State.currentApp = 'games';
  },
  close: function() { if (snakeGame) clearInterval(snakeGame); if (stackGame) cancelAnimationFrame(stackGame); const v = document.getElementById('view-games'); if(v) v.classList.remove('open'); State.currentApp = null; }
};

function arcadeBackToGames() { const area = document.getElementById('gameArea'); if (area) area.innerHTML = ''; }
function arcadeScore(score) { const best = Math.max(Number(localStorage.getItem('kayv3_best_score') || 0), score); localStorage.setItem('kayv3_best_score', best); const node = document.getElementById('arcadeBestScore'); if (node) node.textContent = best; }
function openSnake() {
  const area = document.getElementById('gameArea'); if (!area) return;
  area.innerHTML = '<div class="game-topline"><button onclick="arcadeBackToGames()">‹ Arcade</button><b>Neon Snake</b><span id="snakeScoreLabel">0</span></div><canvas id="snakeCanvas" width="300" height="300" class="game-canvas"></canvas><button class="game-primary" onclick="startSnake()">Start Run</button><div class="game-pad"><span></span><button onclick="snakeDir(0,-1)">▲</button><span></span><button onclick="snakeDir(-1,0)">◀</button><button onclick="snakeDir(0,1)">▼</button><button onclick="snakeDir(1,0)">▶</button></div><div class="game-hint">Swipe the board or use the controls</div>';
  const canvas = document.getElementById('snakeCanvas'); let sx, sy;
  canvas.addEventListener('touchstart', e => { sx=e.touches[0].clientX; sy=e.touches[0].clientY; }, {passive:true});
  canvas.addEventListener('touchend', e => { const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy; if(Math.abs(dx)>Math.abs(dy)) snakeDir(dx>0?1:-1,0); else if(Math.abs(dy)>12) snakeDir(0,dy>0?1:-1); }, {passive:true});
}
function snakeDir(dx, dy) { if (snakeDx + dx === 0 && snakeDy + dy === 0) return; snakeDx = dx; snakeDy = dy; }
function startSnake() {
  const canvas = document.getElementById('snakeCanvas'); if (!canvas) return; const ctx = canvas.getContext('2d'), size=15,count=20;
  let snake=[{x:10,y:10}], apple={x:15,y:15}, score=0; snakeDx=1; snakeDy=0; if(snakeGame) clearInterval(snakeGame);
  function draw(){ ctx.fillStyle='#070b16';ctx.fillRect(0,0,300,300);ctx.strokeStyle='rgba(100,210,255,.06)';for(let i=0;i<20;i++){ctx.beginPath();ctx.moveTo(i*15,0);ctx.lineTo(i*15,300);ctx.stroke();ctx.beginPath();ctx.moveTo(0,i*15);ctx.lineTo(300,i*15);ctx.stroke();}ctx.shadowBlur=12;ctx.shadowColor='#64D2FF';ctx.fillStyle='#64D2FF';snake.forEach((s,i)=>ctx.fillRect(s.x*size+1,s.y*size+1,size-3,size-3));ctx.shadowColor='#FF375F';ctx.fillStyle='#FF375F';ctx.beginPath();ctx.arc(apple.x*size+7,apple.y*size+7,5,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;}
  draw(); snakeGame=setInterval(()=>{const head={x:snake[0].x+snakeDx,y:snake[0].y+snakeDy};if(head.x<0||head.x>=count||head.y<0||head.y>=count||snake.some(s=>s.x===head.x&&s.y===head.y)){clearInterval(snakeGame);arcadeScore(score);showToast('💥','Run over · '+score+' points');return;}snake.unshift(head);if(head.x===apple.x&&head.y===apple.y){score+=10;const label=document.getElementById('snakeScoreLabel');if(label)label.textContent=score;do{apple={x:Math.floor(Math.random()*count),y:Math.floor(Math.random()*count)}}while(snake.some(s=>s.x===apple.x&&s.y===apple.y));}else snake.pop();draw();},105);
}

function openStackRush(){const area=document.getElementById('gameArea');if(!area)return;area.innerHTML='<div class="game-topline"><button onclick="arcadeBackToGames()">‹ Arcade</button><b>Stack Rush</b><span id="stackScoreLabel">0</span></div><canvas id="stackCanvas" width="300" height="360" class="game-canvas"></canvas><button class="game-primary" onclick="startStackRush()">Start Run</button><div class="game-hint">Tap anywhere to drop the moving block</div>';const canvas=document.getElementById('stackCanvas');canvas.onclick=dropStackBlock;}
function startStackRush(){const c=document.getElementById('stackCanvas');if(!c)return;const ctx=c.getContext('2d');let blocks=[{x:70,w:160,y:330}],moving={x:0,w:160,y:300,dir:1},score=0;function draw(){ctx.fillStyle='#090716';ctx.fillRect(0,0,300,360);ctx.strokeStyle='rgba(191,90,242,.08)';for(let y=0;y<360;y+=30){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(300,y);ctx.stroke()}blocks.forEach((b,i)=>{ctx.fillStyle=i%2?'#0A84FF':'#BF5AF2';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=16;ctx.fillRect(b.x,b.y,b.w,24)});ctx.fillStyle='#FF9F0A';ctx.shadowColor='#FF9F0A';ctx.fillRect(moving.x,moving.y,moving.w,24);ctx.shadowBlur=0}function tick(){moving.x+=moving.dir*3;if(moving.x<0||moving.x+moving.w>300)moving.dir*=-1;draw();stackGame=requestAnimationFrame(tick)}window._stack={blocks,moving,ctx,draw,score};draw();if(stackGame)cancelAnimationFrame(stackGame);stackGame=requestAnimationFrame(tick)}
function dropStackBlock(){const g=window._stack;if(!g||!g.moving)return;const last=g.blocks[g.blocks.length-1],left=Math.max(g.moving.x,last.x),right=Math.min(g.moving.x+g.moving.w,last.x+last.w),w=right-left;if(w<18){cancelAnimationFrame(stackGame);arcadeScore(g.score);showToast('💥','Stack ended · '+g.score+' points');return;}g.blocks.push({x:left,w:w,y:last.y-27});g.moving={x:0,w:w,y:last.y-54,dir:1};g.score+=10;const label=document.getElementById('stackScoreLabel');if(label)label.textContent=g.score;}

function openMemoryFlip(){const area=document.getElementById('gameArea');if(!area)return;const symbols=['✦','✧','◈','◇','●','○'];memoryState={open:[],matched:[],moves:0};area.innerHTML='<div class="game-topline"><button onclick="arcadeBackToGames()">‹ Arcade</button><b>Memory Flip</b><span id="memoryMovesLabel">0 moves</span></div><div id="memoryBoard" class="memory-board"></div><button class="game-primary" onclick="openMemoryFlip()">New Game</button><div class="game-hint">Find every matching pair</div>';const deck=symbols.concat(symbols).sort(()=>Math.random()-.5),board=document.getElementById('memoryBoard');board.innerHTML=deck.map((s,i)=>'<button class="memory-card" data-memory-index="'+i+'" data-memory-symbol="'+s+'" onclick="flipMemoryCard('+i+')"><span>?</span></button>').join('');memoryState.deck=deck;}
function flipMemoryCard(i){if(!memoryState||memoryState.matched.includes(i)||memoryState.open.includes(i)||memoryState.open.length===2)return;memoryState.open.push(i);const cards=document.querySelectorAll('.memory-card');cards[i].classList.add('flipped');cards[i].querySelector('span').textContent=memoryState.deck[i];if(memoryState.open.length===2){memoryState.moves++;document.getElementById('memoryMovesLabel').textContent=memoryState.moves+' moves';const[a,b]=memoryState.open;if(memoryState.deck[a]===memoryState.deck[b]){memoryState.matched.push(a,b);memoryState.open=[];if(memoryState.matched.length===memoryState.deck.length){arcadeScore(Math.max(10,100-memoryState.moves*3));showToast('🏆','Perfect match!');}}else setTimeout(()=>{cards[a].classList.remove('flipped');cards[b].classList.remove('flipped');memoryState.open=[];},650);}}

const LIVE_SOCIAL_META = {
  kaybook: {title:'KayBook', network:'kaybook', accent:'linear-gradient(135deg,#1877F2,#0A84FF)', prompt:'Share an update with your Kay circle…', icon:'📘'},
  kaytok: {title:'KayTok', network:'kaytok', accent:'linear-gradient(135deg,#ff0050,#00f2ea)', prompt:'Write a caption for your video…', icon:'🎵'},
  kaytube: {title:'KayTube', network:'kaytube', accent:'linear-gradient(135deg,#FF0000,#CC0000)', prompt:'Write a title or description…', icon:'▶️'},
  kaygram: {title:'KayGram', network:'kaygram', accent:'linear-gradient(135deg,#E1306C,#F77737)', prompt:'Write a caption for your photo…', icon:'📷'}
};
function liveSocialAuthor(post){const p=post.profiles||{};return escapeHtml(p.kay_id||p.display_name||'Kay member');}
function liveSocialTime(value){try{return new Intl.DateTimeFormat([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(new Date(value));}catch(e){return 'Recently';}}
function liveSocialEmpty(meta, text){return '<div class="social-empty"><div style="font-size:34px;">'+meta.icon+'</div><b>'+text+'</b><span>Connect Supabase and sign in with Kay ID to make this feed live.</span></div>';}
async function loadLiveSocial(meta){
  if(!meta)return;const list=document.getElementById('liveSocialList_'+meta.network); if(!list)return;
  if(!Supa.isConfigured||!Supa.getUser()){list.innerHTML=liveSocialEmpty(meta,'Sign in to use Kay Social');return;}
  list.innerHTML='<div class="social-loading">Loading live posts…</div>';
  const result=await Supa.social.listPosts(meta.network,40);
  if(result.error){list.innerHTML='<div class="social-empty"><b>Could not load this feed</b><span>'+escapeHtml(result.error.message||'Please try again later.')+'</span></div>';return;}
  const posts=result.data||[];
  if(!posts.length){list.innerHTML='<div class="social-empty"><b>Be the first to post</b><span>Start a conversation with your Kay community.</span></div>';return;}
  const counts=await Supa.social.getLikeCounts(posts.map(p=>p.id)); const likes={};(counts.data||[]).forEach(l=>{likes[l.post_id]=(likes[l.post_id]||0)+1;});
  const media=await Promise.all(posts.map(p=>p.media_path?Supa.social.mediaUrl(p.media_path).catch(()=>null):null));const avatars=await Promise.all(posts.map(p=>p.profiles&&p.profiles.avatar_path?Supa.social.mediaUrl(p.profiles.avatar_path).catch(()=>null):null));
  if(!list.isConnected)return;
  list.innerHTML=posts.map((p,i)=>{
    const kayLegacyVideo=kaySafeMediaUrl(p.video_url),kayLegacyImage=kaySafeMediaUrl(p.image_url);
    const kayFace=avatars[i]?'<img class="kay-social-face" loading="lazy" alt="" src="'+escapeHtml(avatars[i])+'">':meta.icon;
    const kayAsset=media[i]?(/\.(mp4|webm)$/i.test(p.media_path)?'<video class="kay-social-asset" controls playsinline preload="metadata" src="'+escapeHtml(media[i])+'"></video>':'<img class="kay-social-asset" loading="lazy" alt="Photo shared by a Kay member" src="'+escapeHtml(media[i])+'">')
      :p.media_path?'<p class="utility-note">Media unavailable. Reopen to retry.</p>'
      :kayLegacyVideo?'<video class="kay-social-asset" controls playsinline preload="metadata" src="'+escapeHtml(kayLegacyVideo)+'"></video>'
      :kayLegacyImage?'<img class="kay-social-asset" loading="lazy" alt="Photo shared by a Kay member" src="'+escapeHtml(kayLegacyImage)+'">'
      :kaySafeMediaUrl(p.media_url)?'<a class="social-post-media" href="'+escapeHtml(kaySafeMediaUrl(p.media_url))+'" target="_blank" rel="noopener">Open attached media</a>':'';
    const kayCopy=p.content||p.body||'';
    return '<article class="social-post" data-social-post="'+p.id+'"><div class="social-post-head"><div class="social-avatar" style="background:'+meta.accent+'">'+kayFace+'</div><div><b>'+liveSocialAuthor(p)+'</b><small>'+liveSocialTime(p.created_at)+'</small></div></div>'+(kayCopy?'<div class="social-post-copy">'+escapeHtml(kayCopy)+'</div>':'')+kayAsset+'<div class="social-post-actions"><button data-social-like="'+p.id+'">♡ '+(likes[p.id]||0)+'</button><button data-social-comments="'+p.id+'">💬 Comments</button><button data-social-follow="'+p.author_id+'">＋ Follow</button><button data-social-share="'+p.id+'">↗ Share</button></div><div class="social-comment-box" id="socialComments_'+p.id+'"></div></article>';
  }).join('');
}
function openLiveSocialApp(id){
  const meta=LIVE_SOCIAL_META[id]; const old=document.getElementById('view-'+id);if(old)old.remove();
  const view=getOrCreateView(id,meta.title,'<div class="live-social-shell"><div class="live-social-brand" style="background:'+meta.accent+'"><div><span>'+meta.icon+' KAY SOCIAL</span><h2>'+meta.title+'</h2><p>Real posts from your Kay community.</p></div></div><form class="social-composer" data-social-compose="'+meta.network+'"><textarea maxlength="2000" placeholder="'+meta.prompt+'"></textarea>'+('<label class="kay-field kay-media-picker"><span>'+(id==='kaybook'?'Add a photo (optional)':id==='kaygram'?'Photo':'Video')+' · shared with signed-in Kay members</span><input type="file" '+(id==='kaybook'?'':'required ')+'accept="'+(id==='kaytok'||id==='kaytube'?'video/mp4,video/webm':'image/*')+'"></label>')+'<div><small>'+(Supa.getUser()?'Signed in with Kay ID':'Sign in to post')+'</small><button type="submit" '+(!Supa.getUser()?'disabled':'')+'>Post</button></div></form><div class="social-feed-label">LATEST FROM KAY MEMBERS</div><div id="liveSocialList_'+meta.network+'"></div></div>');
  setTimeout(()=>view.classList.add('open'),10);State.currentApp=id;if(!Supa.getUser())view.querySelectorAll('.social-composer textarea,.social-composer button,.social-composer input').forEach(el=>el.disabled=true);loadLiveSocial(meta);
}
Apps.kaybook={open:()=>openLiveSocialApp('kaybook'),close:()=>{const v=document.getElementById('view-kaybook');if(v)v.classList.remove('open');State.currentApp=null;}};
Apps.kaytok={open:()=>openLiveSocialApp('kaytok'),close:()=>{const v=document.getElementById('view-kaytok');if(v)v.classList.remove('open');State.currentApp=null;}};
Apps.kaytube={open:()=>openLiveSocialApp('kaytube'),close:()=>{const v=document.getElementById('view-kaytube');if(v)v.classList.remove('open');State.currentApp=null;}};
Apps.kaygram={open:()=>openLiveSocialApp('kaygram'),close:()=>{const v=document.getElementById('view-kaygram');if(v)v.classList.remove('open');State.currentApp=null;}};
document.addEventListener('submit',async function(e){
  const comment=e.target.closest('[data-comment-post]');
  if(comment){e.preventDefault();const input=comment.querySelector('input'),btn=comment.querySelector('button');if(btn)btn.disabled=true;const result=await Supa.social.addComment(comment.dataset.commentPost,input.value);if(result.error)showToast('⚠️',result.error.message);else{input.value='';showToast('💬','Comment added');const post=document.querySelector('[data-social-post="'+comment.dataset.commentPost+'"] button[data-social-comments]');if(post)post.click();}if(btn)btn.disabled=false;return;}
  const form=e.target.closest('[data-social-compose]');if(!form)return;e.preventDefault();const btn=form.querySelector('button'),text=form.querySelector('textarea').value.trim(),network=form.dataset.socialCompose;if(btn)btn.disabled=true;try{const file=form.querySelector('input[type=file]')?.files[0];if(network!=='kaybook'&&!file){showToast('!','Choose a photo or video first.');return;}if(!text&&!file){showToast('!','Write something or add a photo.');return;}const result=file?await Supa.social.publishMedia(network,text,file):await Supa.social.createPost(network,text);if(result.error)showToast('⚠️',result.error.message);else{form.reset();showToast('✓','Posted. Visible to signed-in Kay members on every device.');await loadLiveSocial(LIVE_SOCIAL_META[network]);}}catch(e){showToast('!','Publishing failed. Try again.');}finally{if(btn)btn.disabled=false;}
});
document.addEventListener('click',async function(e){const like=e.target.closest('[data-social-like]');if(like){const r=await Supa.social.toggleLike(like.dataset.socialLike);if(r.error)showToast('⚠️',r.error.message);else {const meta=LIVE_SOCIAL_META[State.currentApp];if(meta)loadLiveSocial(meta);}return;}const follow=e.target.closest('[data-social-follow]');if(follow){const r=await Supa.social.toggleFollow(follow.dataset.socialFollow);if(r.error)showToast('⚠️',r.error.message);else{follow.textContent='✓ Following';showToast('👤','Following Kay member');}return;}const share=e.target.closest('[data-social-share]');if(share){try{await navigator.clipboard.writeText(location.href+'#post-'+share.dataset.socialShare);showToast('↗','Post link copied');}catch(err){showToast('↗','Share link ready');}return;}const comments=e.target.closest('[data-social-comments]');if(comments){const box=document.getElementById('socialComments_'+comments.dataset.socialComments);if(!box)return;box.innerHTML='<div class="social-comment-loading">Loading comments…</div>';const r=await Supa.social.listComments(comments.dataset.socialComments);if(r.error){box.innerHTML='<small>'+escapeHtml(r.error.message)+'</small>';return;}box.innerHTML=(r.data||[]).map(c=>'<div><b>'+liveSocialAuthor(c)+'</b> '+escapeHtml(c.body)+'</div>').join('')+'<form class="social-comment-form" data-comment-post="'+comments.dataset.socialComments+'"><input maxlength="500" placeholder="Add a comment…" required><button>Send</button></form>';}});

Apps.kaychat={open:function(){openApp('messages');},close:function(){Apps.messages.close();}};
Apps.kaypay={open:function(){return appViewOpen('kaypay','KayPay','<div class="utility-shell"><div class="utility-card"><small>KAY / PAY</small><b>Payment services are not connected</b><span>No balance or transactions are available. KayPhone does not hold money or process payments.</span></div></div>');},close:function(){safeCloseView('kaypay');}};
// Re-apply live social apps after the legacy visual definitions above.
Apps.kaybook={open:()=>openLiveSocialApp('kaybook'),close:()=>{const v=document.getElementById('view-kaybook');if(v)v.classList.remove('open');State.currentApp=null;}};
Apps.kaytok={open:()=>openLiveSocialApp('kaytok'),close:()=>{const v=document.getElementById('view-kaytok');if(v)v.classList.remove('open');State.currentApp=null;}};
Apps.kaytube={open:()=>openLiveSocialApp('kaytube'),close:()=>{const v=document.getElementById('view-kaytube');if(v)v.classList.remove('open');State.currentApp=null;}};
Apps.kaygram={open:()=>openLiveSocialApp('kaygram'),close:()=>{const v=document.getElementById('view-kaygram');if(v)v.classList.remove('open');State.currentApp=null;}};

Apps.assistant = { open: openAssistant, close: closeAssistant };

// Gestures handled by gestureInit()

// Long press handled via gestureInit
let longPressTimer;
document.addEventListener('touchstart', e => {
  if (e.target.closest('[data-appid]') && !State.locked) {
    longPressTimer = setTimeout(() => {
      State.editingMode = true; haptic('heavy'); renderHome();
      showToast('✏️', 'Editing mode — long press done. Tap × to delete, tap app to exit.');
    }, 700);
  }
}, {passive:true});
document.addEventListener('touchend', () => clearTimeout(longPressTimer), {passive:true});
document.addEventListener('touchmove', () => clearTimeout(longPressTimer), {passive:true});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (document.getElementById('appSwitcher').classList.contains('open')) closeSwitcher();
    else if (document.getElementById('spotlight').classList.contains('open')) closeSpotlight();
    else if (document.getElementById('controlCenter').classList.contains('open')) closeCC();
    else if (document.getElementById('notifCenter').classList.contains('open')) closeNotif();
    else if (State.currentApp && Apps[State.currentApp]) Apps[State.currentApp].close();
  }
  if (e.key === ' ' && !e.defaultPrevented && !State.locked && !State.currentApp && !e.target.closest('input,textarea,select,button,[contenteditable=true],[role=button]') && document.getElementById('screen-home').classList.contains('active')) {
    e.preventDefault();
    openSpotlight();
  }
});

function kaySafeMediaUrl(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch(e){return '';}}
