// ===================== SUPABASE CLIENT =====================
// Single source of truth for talking to the backend. Every app
// module calls into `Supa.*` below instead of touching
// localStorage or fake arrays — see each app's file for usage.

const Supa = (function () {
  const cfg = window.KAYPHONE_CONFIG || {};
  const isConfigured = cfg.configured === true && !!cfg.SUPABASE_URL;
  const requiresAccount = cfg.requireAccount === true || isConfigured || !('configured' in cfg);
  const origin = isConfigured ? new URL(cfg.SUPABASE_URL).origin : '';
  async function serverFetch(input,init){
    const source=new Request(input,init);const u=new URL(source.url);
    if(u.origin!==origin)throw Error('Unexpected service destination.');
    return fetch('/api/kay-data?path='+encodeURIComponent(u.pathname+u.search),{method:source.method,headers:source.headers,body:['GET','HEAD'].includes(source.method)?undefined:await source.blob(),signal:source.signal,cache:'no-store',credentials:'omit'});
  }

  let client = null;
  let currentUser = null;
  let profileReady = false;
  let ready = false;
  const readyCallbacks = [];

  if (isConfigured && window.supabase && window.supabase.createClient) {
    client = window.supabase.createClient(cfg.SUPABASE_URL, 'kayphone-server-proxy', {
      global: {fetch:serverFetch},
      auth: { persistSession: true, autoRefreshToken: true },
    });
  }

  function cleanKayId(value) {
    const id=String(value || '').trim().toLowerCase();
    return id.endsWith('.kay')?id:id+'.kay';
  }

  function validKayId(value) {
    return /^[a-z0-9][a-z0-9_-]{2,23}\.kay$/.test(cleanKayId(value));
  }

  async function init() {
    if (!client) { ready = true; flushReady(); return; }
    try {
      const { data: { session } } = await client.auth.getSession();
      if (session && session.user) {
        const verified=await client.auth.getUser();
        if(verified.error||!verified.data.user)throw Error('Session verification failed.');
        currentUser = verified.data.user;
        if (currentUser.is_anonymous) {
          await client.auth.signOut();
          currentUser = null;
        } else {
          try { await ensureProfile(); if(profileReady)kaySyncStart(); } catch(e) { profileReady=false; }
        }
      }
    } catch (e) {
      currentUser=null;profileReady=false;
      console.error('[Supa] session check failed');
    }
    client.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'||(!session&&event==='TOKEN_REFRESHED')){currentUser=null;profileReady=false;setTimeout(()=>{if(typeof window.requireKayAccount==='function')window.requireKayAccount();},0);}});
    ready = true;
    flushReady();
  }

  function flushReady() {
    while (readyCallbacks.length) readyCallbacks.shift()();
  }

  function onReady(cb) {
    if (ready) cb();
    else readyCallbacks.push(cb);
  }

  async function ensureProfile(requestedId) {
    profileReady=false;
    if(!currentUser||currentUser.is_anonymous)throw Error('Sign in first.');
    const {data,error}=await client.from('profiles').select('id,kay_id').eq('id',currentUser.id).maybeSingle();
    if(error)throw Error('Could not load your Kay profile. Retry.');
    if(data?.kay_id){profileReady=true;return;}
    const raw=requestedId||currentUser.user_metadata?.kay_id||'';
    const id=cleanKayId(raw);
    if(!validKayId(id))throw Error('Choose a Kay ID with 3–24 letters, numbers, underscores or hyphens.');
    if(data)throw Error('An incomplete legacy profile exists. Contact support.');
    const {error:insertError}=await client.from('profiles').insert({id:currentUser.id,kay_id:id,display_name:id.slice(0,-4),recovery_email:null});
    if(insertError){
      if(insertError.code==='23505')throw Error('That Kay ID is taken. Choose another.');
      throw Error('Could not save your Kay profile. Retry.');
    }
    profileReady=true;
  }
  async function signUpKay(kayId,password,email){
    if(!client)return {error:new Error('Kay ID service is not configured.')};
    const id=cleanKayId(kayId),address=String(email||'').trim().toLowerCase();
    if(!validKayId(id))return {error:new Error('Choose 3–24 letters, numbers, underscores or hyphens.')};
    if(typeof password!=='string'||password.length<8)return {error:new Error('Use at least 8 characters for your password.')};
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address))return {error:new Error('Enter an email address for password sign-in.')};
    const {data,error}=await client.auth.signUp({email:address,password,options:{data:{kay_id:id}}});
    if(error)return {error};
    if(!data?.user)return {error:new Error('Could not create your account. Retry.')};
    currentUser=data.session?data.user:null;
    if(!data.session)return {needsConfirmation:true};
    try{await ensureProfile(id);kaySyncStart();return {user:currentUser,session:data.session};}
    catch(e){return {needsProfile:true,error:null,profileError:e.message};}
  }
  async function signInKay(email,password){
    if(!client)return {error:new Error('Kay ID service is not configured.')};
    const address=String(email||'').trim().toLowerCase();
    let result;
    if(address.includes('@')){
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address))return {error:new Error('Enter your registered email address.')};
      result=await client.auth.signInWithPassword({email:address,password});
    }else{
      if(!validKayId(address))return {error:new Error('Enter a valid Kay ID.')};
      const response=await fetch('/api/kay-id-login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kayId:cleanKayId(address),password}),cache:'no-store'});
      const data=await response.json().catch(()=>({}));if(!response.ok||!data.access_token||!data.refresh_token)return {error:new Error(data.error||'Kay ID sign-in unavailable. Try email sign-in.')};
      result=await client.auth.setSession({access_token:data.access_token,refresh_token:data.refresh_token});
    }
    if(result.error)return result;
    currentUser=result.data.user;
    try{await ensureProfile();kaySyncStart();return result;}
    catch(e){return {needsProfile:true,profileError:e.message};}
  }
  async function recoveryCall(action,payload,auth){
    if(!client)return {error:new Error('Kay ID service is not configured.')};
    const headers={'Content-Type':'application/json'};
    if(auth){
      const {data}=await client.auth.getSession();
      if(!data.session)return {error:new Error('Sign in first.')};
      headers.Authorization='Bearer '+data.session.access_token;
    }
    try{
      const response=await fetch('/api/kay-recovery',{method:'POST',headers,body:JSON.stringify({action,...payload}),cache:'no-store'});
      const data=await response.json().catch(()=>({}));
      if(!response.ok)return {error:new Error(data.error||'Recovery codes are unavailable. Try again.')};
      return data;
    }catch{return {error:new Error('Could not reach Kay ID. Check your connection and retry.')};}
  }
  function issueRecoveryCode(){return recoveryCall('issue',{},true);}
  function recoveryCodeStatus(){return recoveryCall('status',{},true);}
  function resetWithRecoveryCode(kayId,code,newPassword){
    if(typeof newPassword!=='string'||newPassword.length<8)return Promise.resolve({error:new Error('Use at least 8 characters for your new password.')});
    return recoveryCall('reset',{kayId:cleanKayId(kayId),code,newPassword},false);
  }
  async function signOutKay(){
    currentUser=null;profileReady=false;
    if(client){const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;}
  }

  async function getAccount() {
    if (!client || !currentUser || currentUser.is_anonymous) return null;
    const { data } = await client.from('profiles').select('id, display_name, kay_id, recovery_email, avatar_path, created_at').eq('id', currentUser.id).maybeSingle();
    return data ? {...data,recovery_email:currentUser.email||null} : null;
  }

  async function getDisplayName() {
    if (!client || !currentUser) return 'Guest';
    const { data } = await client.from('profiles').select('display_name').eq('id', currentUser.id).maybeSingle();
    return (data && data.display_name) || 'Guest';
  }

  async function setDisplayName(name) {
    if (!client || !currentUser) return;
    await client.from('profiles').update({ display_name: name }).eq('id', currentUser.id);
  }

  function socialError(message) { return { data: [], error: new Error(message) }; }
  const social = {
    listPosts: async function (network, limit) {
      if (!client || !currentUser) return socialError('Sign in with Kay ID to load Kay Social.');
      let query = client.from('social_posts').select('id, author_id, network, body, media_url, image_url, video_url, media_path, created_at').order('created_at', { ascending: false }).limit(limit || 30);
      if (network) query = query.eq('network', network);
      const posts = await query;
      if (posts.error || !posts.data || !posts.data.length) return posts;
      posts.data.forEach(p => { p.content = p.body || ''; });
      const profiles = await client.from('social_profiles').select('id, kay_id, display_name, avatar_path').in('id', posts.data.map(p => p.author_id));
      const byId = {}; (profiles.data || []).forEach(p => { byId[p.id] = p; });
      posts.data.forEach(p => { p.profiles = byId[p.author_id] || {}; });
      return posts;
    },
    createPost: async function (network, content, mediaUrl, mediaPath) {
      if (!client || !currentUser) return socialError('Sign in with Kay ID before posting.');
      const body = String(content || '').trim();
      if ((!body && !mediaPath && !mediaUrl) || body.length > 2000) return socialError('Write between 1 and 2,000 characters, or add a photo or video.');
      const kayPost = await client.from('social_posts').insert({ author_id: currentUser.id, network: network || 'kaybook', body: body || null, media_url: mediaUrl || null, media_path: mediaPath || null }).select('id, author_id, network, body, media_url, image_url, video_url, media_path, created_at').single();
      if (kayPost.data) kayPost.data.content = kayPost.data.body || '';
      return kayPost;
    },
    async publishMedia(network,body,file){
      if(!client||!currentUser||currentUser.is_anonymous)return socialError('Sign in to publish.');
      if(!file)return socialError('Choose a photo or video first.');
      let ready=file;
      if(file.type.startsWith('image/')&&typeof kayShrinkImage==='function'){
        try{ready=await kayShrinkImage(file,1600,.85);}catch(e){return socialError(e.message);}
      }
      const types={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','video/mp4':'mp4','video/webm':'webm'};
      if(!types[ready.type]||ready.size>4*1024*1024||ready.size===0)return socialError('Choose an image or MP4/WebM video up to 4 MB. Videos are not compressed here.');
      if((network==='kaygram'&&!ready.type.startsWith('image/'))||(['kaytok','kaytube'].includes(network)&&!ready.type.startsWith('video/')))return socialError('Choose the required media type.');
      const path=currentUser.id+'/'+crypto.randomUUID()+'.'+types[ready.type];
      const bucket=client.storage.from('kay-social-media');
      const upload=await bucket.upload(path,ready,{contentType:ready.type,upsert:false});
      if(upload.error)return socialError('Media upload failed: '+upload.error.message);
      const result=await social.createPost(network,body,null,path);
      if(result.error){await bucket.remove([path]);return socialError('Post was not saved: '+result.error.message);}
      return result;
    },
    async mediaUrl(path){
      if(!client||!currentUser||currentUser.is_anonymous||!(/^[0-9a-f-]{36}\/(?:[0-9a-f-]{36}|avatar-[0-9a-f-]{36}|chat-[0-9a-f-]{36})\.(jpg|png|webp|gif|mp4|webm)$/i.test(path)))return null;
      const {data,error}=await client.storage.from('kay-social-media').createSignedUrl(path,300);
      return error?null:data.signedUrl;
    },
    async setAvatar(file){
      if(!client||!currentUser||currentUser.is_anonymous)return socialError('Sign in to add your photo.');
      let ready;
      try{ready=await kayShrinkImage(file,512,.85);}catch(e){return socialError(e.message);}
      const path=currentUser.id+'/avatar-'+crypto.randomUUID()+'.jpg';
      const bucket=client.storage.from('kay-social-media');
      const upload=await bucket.upload(path,ready,{contentType:'image/jpeg',upsert:false});
      if(upload.error)return socialError('Photo upload failed: '+upload.error.message);
      const {error}=await client.from('profiles').update({avatar_path:path}).eq('id',currentUser.id);
      if(error){await bucket.remove([path]);return socialError('Photo was not saved: '+error.message);}
      return {data:{avatar_path:path},error:null};
    },
    toggleLike: async function (postId) {
      if (!client || !currentUser) return socialError('Sign in with Kay ID before liking posts.');
      const existing = await client.from('social_likes').select('post_id').eq('post_id', postId).eq('user_id', currentUser.id).maybeSingle();
      if (existing.data) return await client.from('social_likes').delete().eq('post_id', postId).eq('user_id', currentUser.id);
      return await client.from('social_likes').insert({ post_id: postId, user_id: currentUser.id });
    },
    getLikeCounts: async function (postIds) {
      if (!client || !postIds || !postIds.length) return { data: [], error: null };
      return await client.from('social_likes').select('post_id, user_id').in('post_id', postIds);
    },
    listComments: async function (postId) {
      if (!client || !currentUser) return socialError('Sign in with Kay ID to load comments.');
      const comments = await client.from('social_comments').select('id, post_id, author_id, body, created_at').eq('post_id', postId).order('created_at', { ascending: true });
      if (comments.error || !comments.data || !comments.data.length) return comments;
      const profiles = await client.from('social_profiles').select('id, kay_id, display_name, avatar_path').in('id', comments.data.map(c => c.author_id));
      const byId = {}; (profiles.data || []).forEach(p => { byId[p.id] = p; });
      comments.data.forEach(c => { c.profiles = byId[c.author_id] || {}; });
      return comments;
    },
    addComment: async function (postId, body) {
      if (!client || !currentUser) return socialError('Sign in with Kay ID before commenting.');
      const text = String(body || '').trim();
      if (!text || text.length > 500) return socialError('Comment must be between 1 and 500 characters.');
      return await client.from('social_comments').insert({ post_id: postId, author_id: currentUser.id, body: text }).select('id, post_id, author_id, body, created_at').single();
    },
    deletePost: async function (postId) {
      if (!client || !currentUser) return socialError('Sign in with Kay ID before deleting posts.');
      return await client.from('social_posts').delete().eq('id', postId).eq('author_id', currentUser.id);
    },
    followingIds: async function () {
      if (!client || !currentUser) return { data: [], error: null };
      return await client.from('social_follows').select('following_id').eq('follower_id', currentUser.id);
    },
    toggleFollow: async function (profileId) {
      if (!client || !currentUser) return socialError('Sign in with Kay ID before following people.');
      if (profileId === currentUser.id) return socialError('You cannot follow yourself.');
      const existing = await client.from('social_follows').select('follower_id').eq('follower_id', currentUser.id).eq('following_id', profileId).maybeSingle();
      if (existing.data) return await client.from('social_follows').delete().eq('follower_id', currentUser.id).eq('following_id', profileId);
      return await client.from('social_follows').insert({ follower_id: currentUser.id, following_id: profileId });
    }
  };

  const kaySyncListeners=new Set();
  let kaySyncFlushing=false,kayStateReady=null,kayStateTimer=null;
  const kayStateKeys={
    wallpaper:()=> 'kayv3_wallpaper',layout:()=> 'kayv3_installed',library:()=> 'kayv3_applibrary',
    haptics:()=> 'kayv3_haptics',aiSpeech:()=> 'kayv3_ai_speech',brightness:()=> 'kay_brightness_v1',
    bootName:()=> 'kayv3_boot_name',bootTag:()=> 'kayv3_boot_tag',focus:()=> 'kayv3_focus',
    space:()=> 'kayos_space_v1',bookmarks:uid=> 'kay_browser_v2_'+uid+'_bookmarks',
    notifPrefs:uid=> 'kayv3_notif_prefs_'+encodeURIComponent(uid)
  };
  function kaySyncRead(key,fallback){try{const value=JSON.parse(localStorage.getItem(key)||'null');return value??fallback;}catch{return fallback;}}
  function kaySyncWrite(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{}}
  function kayQueueKey(uid){return 'kay_sync_queue_v1_'+uid;}
  function kayCacheKey(uid,table){return 'kay_sync_cache_v1_'+uid+'_'+table;}
  function kayMetaKey(uid){return 'kay_sync_meta_v1_'+uid;}
  function kayQueue(uid){const rows=kaySyncRead(kayQueueKey(uid),[]);return Array.isArray(rows)?rows:[];}
  function kaySaveQueue(uid,rows){kaySyncWrite(kayQueueKey(uid),rows);kaySyncEmit();}
  function kayCache(uid,table){const rows=kaySyncRead(kayCacheKey(uid,table),[]);return Array.isArray(rows)?rows:[];}
  function kaySaveCache(uid,table,rows){kaySyncWrite(kayCacheKey(uid,table),rows.slice(0,1000));}
  function kayMeta(uid){const meta=kaySyncRead(kayMetaKey(uid),{});return meta&&typeof meta==='object'?meta:{};}
  function kayTouch(uid){const meta=kayMeta(uid);meta.lastSync=Date.now();kaySyncWrite(kayMetaKey(uid),meta);kaySyncEmit();}
  function kayHash(text){let hash=5381;for(let i=0;i<text.length;i++)hash=((hash<<5)+hash+text.charCodeAt(i))>>>0;return String(hash);}
  function kayStateMeta(uid){const meta=kayMeta(uid);return meta.state&&typeof meta.state==='object'?meta.state:{};}
  function kayStateValue(name,uid){
    const value=localStorage.getItem(kayStateKeys[name](uid));
    if(value===null||name!=='layout')return value;
    try{const rows=JSON.parse(value);if(Array.isArray(rows))return JSON.stringify(rows.map(row=>{const copy={...row};delete copy.badge;return copy;}));}catch{}
    return value;
  }
  function kayStateDirty(uid){
    if(!uid)return [];
    const meta=kayStateMeta(uid),dirty=[];
    for(const [name,keyOf] of Object.entries(kayStateKeys)){
      const value=kayStateValue(name,uid);
      if(value===null)continue;
      if(!meta[name]||meta[name].hash!==kayHash(value))dirty.push(name);
    }
    return dirty;
  }
  function kaySyncStatus(){
    const uid=currentUser&&!currentUser.is_anonymous?currentUser.id:null;
    return {
      account:uid,online:navigator.onLine,
      pending:uid?kayQueue(uid).length:0,
      statePending:uid&&kayStateReady?kayStateDirty(uid).length:0,
      stateReady:kayStateReady,
      lastSync:uid?kayMeta(uid).lastSync||null:null
    };
  }
  function kaySyncEmit(){const status=kaySyncStatus();for(const fn of kaySyncListeners){try{fn(status);}catch{}}}
  function kayStripStamp(payload){const copy={...payload};delete copy.updated_at;return copy;}
  function kayStampError(error){return !!error&&/updated_at|PGRST204|42703/i.test(String(error.message||error.code||''));}
  async function kayRawInsert(table,payload){
    let result=await client.from(table).insert(payload).select().single();
    if(result.error&&kayStampError(result.error))result=await client.from(table).insert(kayStripStamp(payload)).select().single();
    return result;
  }
  async function kayRawUpdate(table,id,uid,patch){
    let result=await client.from(table).update(patch).eq('id',id).eq('user_id',uid).select().single();
    if(result.error&&kayStampError(result.error))result=await client.from(table).update(kayStripStamp(patch)).eq('id',id).eq('user_id',uid).select().single();
    return result;
  }
  function kayApplyOps(rows,ops,table){
    let next=rows.map(row=>({...row}));
    for(const op of ops){
      if(op.table!==table)continue;
      if(op.kind==='insert'&&!next.some(row=>row.id===op.rowId))next.push({id:op.rowId,...op.payload});
      if(op.kind==='update')next=next.map(row=>row.id===op.rowId?{...row,...op.payload}:row);
      if(op.kind==='remove')next=next.filter(row=>row.id!==op.rowId);
    }
    return next;
  }
  function kayCachePut(uid,table,row){
    const rows=kayCache(uid,table),at=rows.findIndex(item=>item.id===row.id);
    if(at>=0)rows[at]={...rows[at],...row};else rows.push(row);
    kaySaveCache(uid,table,rows);
  }
  function kayCacheDrop(uid,table,id){kaySaveCache(uid,table,kayCache(uid,table).filter(row=>row.id!==id));}
  async function kayFlushState(uid){
    if(!client||!navigator.onLine||kayStateReady===false)return;
    const meta=kayStateMeta(uid),dirty=kayStateDirty(uid);
    for(const name of dirty){
      const value=kayStateValue(name,uid);
      if(value===null)continue;
      const at=meta[name]?.hash===kayHash(value)&&meta[name]?.at?meta[name].at:Date.now();
      const stamp=new Date(at).toISOString();
      const query=client.from('kay_device_state');
      if(typeof query.upsert!=='function'){kayStateReady=false;return;}
      const {error}=await query.upsert({user_id:uid,key:name,value,updated_at:stamp},{onConflict:'user_id,key'});
      if(error){if(/kay_device_state|PGRST205|42P01/i.test(String(error.message||error.code||'')))kayStateReady=false;return;}
      kayStateReady=true;
      const all=kayMeta(uid);all.state={...kayStateMeta(uid),[name]:{at,hash:kayHash(value)}};all.lastSync=Date.now();kaySyncWrite(kayMetaKey(uid),all);
    }
    if(dirty.length)kaySyncEmit();
  }
  async function kayPullState(uid){
    if(!client||!navigator.onLine)return;
    const {data,error}=await client.from('kay_device_state').select('key,value,updated_at').eq('user_id',uid);
    if(error){if(/kay_device_state|PGRST205|42P01/i.test(String(error.message||error.code||'')))kayStateReady=false;kaySyncEmit();return;}
    kayStateReady=true;
    const meta=kayStateMeta(uid);let changed=false;
    for(const row of data||[]){
      if(!kayStateKeys[row.key]||typeof row.value!=='string')continue;
      const serverAt=Date.parse(row.updated_at)||0,localAt=meta[row.key]?.at||0;
      const localValue=kayStateValue(row.key,uid);
      if(serverAt>localAt&&row.value!==localValue){
        try{localStorage.setItem(kayStateKeys[row.key](uid),row.value);}catch{}
        meta[row.key]={at:serverAt,hash:kayHash(row.value)};changed=true;
      }else if(localValue!==null&&localAt>=serverAt&&(!meta[row.key]||meta[row.key].hash!==kayHash(localValue))){
        meta[row.key]={at:Math.max(localAt,serverAt+1),hash:kayHash(localValue)};
      }
    }
    const all=kayMeta(uid);all.state=meta;all.lastSync=Date.now();kaySyncWrite(kayMetaKey(uid),all);
    if(changed){
      const bright=Number(localStorage.getItem('kay_brightness_v1'));
      const phone=document.getElementById('phone');
      if(phone&&bright>=40&&bright<=100)phone.style.filter='brightness('+bright/100+')';
      if(typeof renderHome==='function')renderHome();
      if(typeof renderDock==='function')renderDock();
    }
    kaySyncEmit();
    await kayFlushState(uid);
  }
  async function kayFlush(){
    if(kaySyncFlushing||!client||!currentUser||currentUser.is_anonymous||!navigator.onLine)return kaySyncStatus();
    kaySyncFlushing=true;
    const uid=currentUser.id;
    try{
      let queue=kayQueue(uid);
      while(queue.length){
        if(currentUser?.id!==uid||!navigator.onLine)break;
        const op=queue[0];
        try{
          if(op.kind==='insert'){
            const {data,error}=await kayRawInsert(op.table,{id:op.rowId,user_id:uid,...op.payload});
            if(error&&String(error.code)!=='23505')throw error;
            if(data)kayCachePut(uid,op.table,data);
          }else if(op.kind==='update'){
            const {data:server,error:readError}=await client.from(op.table).select('*').eq('id',op.rowId).eq('user_id',uid).maybeSingle();
            if(readError)throw readError;
            if(!server){kayCacheDrop(uid,op.table,op.rowId);}
            else if(Date.parse(server.updated_at||0)>op.at){kayCachePut(uid,op.table,server);}
            else{
              const {data,error}=await kayRawUpdate(op.table,op.rowId,uid,op.payload);
              if(error)throw error;
              if(data)kayCachePut(uid,op.table,data);
            }
          }else if(op.kind==='remove'){
            const {error}=await client.from(op.table).delete().eq('id',op.rowId).eq('user_id',uid);
            if(error)throw error;
            kayCacheDrop(uid,op.table,op.rowId);
          }
        }catch{break;}
        queue=kayQueue(uid).filter(item=>item.id!==op.id);
        kaySaveQueue(uid,queue);
        kayTouch(uid);
      }
      await kayFlushState(uid);
    }finally{kaySyncFlushing=false;kaySyncEmit();}
    return kaySyncStatus();
  }
  function kaySyncStart(){
    if(!client||!currentUser||currentUser.is_anonymous)return;
    const uid=currentUser.id;
    kayPullState(uid).catch(()=>{});
    kayFlush().catch(()=>{});
    if(!kayStateTimer)kayStateTimer=setInterval(()=>{if(currentUser&&!currentUser.is_anonymous)kayFlushState(currentUser.id).catch(()=>{});},8000);
    kaySyncEmit();
  }
  window.addEventListener('online',()=>{kaySyncEmit();kaySyncStart();});
  window.addEventListener('offline',kaySyncEmit);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&currentUser&&!currentUser.is_anonymous)kayFlushState(currentUser.id).catch(()=>{});});
  function userTable(tableName) {
    const uidOf=()=>currentUser&&!currentUser.is_anonymous?currentUser.id:null;
    return {
      list: async function (orderCol, ascending) {
        const uid=uidOf();
        if (!client || !uid) throw Error('Sign in with Kay ID.');
        const cached=kayCache(uid,tableName);
        if(navigator.onLine){
          const { data, error } = await client.from(tableName).select('*')
            .eq('user_id', uid)
            .order(orderCol || 'created_at', { ascending: ascending !== false });
          if(!error){
            const server=data||[];
            let queue=kayQueue(uid);
            const stale=queue.filter(op=>op.table===tableName&&op.kind==='update'&&server.some(row=>row.id===op.rowId&&Date.parse(row.updated_at||0)>op.at));
            if(stale.length){queue=queue.filter(op=>!stale.includes(op));kaySaveQueue(uid,queue);}
            kaySaveCache(uid,tableName,server);
            kayTouch(uid);
            return kayApplyOps(server,queue,tableName);
          }
          if(!cached.length)throw Error('Could not load cloud records. Check your connection and database setup.');
        }
        return kayApplyOps(cached,kayQueue(uid),tableName);
      },
      insert: async function (row) {
        const uid=uidOf();
        if (!client || !uid) return null;
        const at=Date.now(),id=row.id||crypto.randomUUID();
        const payload={...row};delete payload.id;delete payload.user_id;
        if(tableName==='notes'||tableName==='reminders'||tableName==='calendar_events')payload.updated_at=new Date(at).toISOString();
        const record={id,user_id:uid,...payload};
        kayCachePut(uid,tableName,record);
        const queue=kayQueue(uid);
        queue.push({id:crypto.randomUUID(),table:tableName,kind:'insert',rowId:id,payload,at});
        kaySaveQueue(uid,queue);
        await kayFlush();
        return kayCache(uid,tableName).find(item=>item.id===id)||record;
      },
      update: async function (id, patch) {
        const uid=uidOf();
        if (!client || !uid) return null;
        const at=Date.now(),safePatch={...patch};delete safePatch.user_id;delete safePatch.id;
        if(tableName==='notes'||tableName==='reminders'||tableName==='calendar_events')safePatch.updated_at=new Date(at).toISOString();
        const existing=kayCache(uid,tableName).find(item=>item.id===id);
        kayCachePut(uid,tableName,{...(existing||{id,user_id:uid}),...safePatch});
        let queue=kayQueue(uid);
        const born=queue.find(op=>op.table===tableName&&op.rowId===id&&op.kind==='insert');
        if(born){born.payload={...born.payload,...safePatch};born.at=at;}
        else{
          const prior=queue.find(op=>op.table===tableName&&op.rowId===id&&op.kind==='update');
          if(prior){prior.payload={...prior.payload,...safePatch};prior.at=at;}
          else queue.push({id:crypto.randomUUID(),table:tableName,kind:'update',rowId:id,payload:safePatch,at});
        }
        kaySaveQueue(uid,queue);
        await kayFlush();
        return kayCache(uid,tableName).find(item=>item.id===id)||null;
      },
      remove: async function (id) {
        const uid=uidOf();
        if (!client || !uid) return false;
        let queue=kayQueue(uid);
        const born=queue.some(op=>op.table===tableName&&op.rowId===id&&op.kind==='insert');
        queue=queue.filter(op=>!(op.table===tableName&&op.rowId===id));
        if(!born)queue.push({id:crypto.randomUUID(),table:tableName,kind:'remove',rowId:id,payload:{},at:Date.now()});
        kayCacheDrop(uid,tableName,id);
        kaySaveQueue(uid,queue);
        await kayFlush();
        return true;
      },
    };
  }

  // ---------- messages / conversations ----------
  const messages = {
    listConversations: async function () {
      if (!client || !currentUser || currentUser.is_anonymous) return [];
      const { data, error } = await client.from('conversations').select('id, name, created_at').order('created_at', { ascending: false });
      if (error) { console.error('[Supa] listConversations', error.message); return []; }
      return data || [];
    },
    joinOrCreateConversation: async function (name) {
      if (!client || !currentUser) return null;
      const clean = name.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9_-]/g, '').slice(0, 60);
      if (!clean) return null;
      const { data: existing } = await client.from('conversations').select('*').eq('name', clean).maybeSingle();
      if (existing) return existing;
      const { data, error } = await client.from('conversations').insert({ name: clean, created_by: currentUser.id }).select().single();
      if (error) { console.error('[Supa] createConversation', error.message); return null; }
      return data;
    },
    listMessages: async function (conversationId) {
      if (!client || !currentUser || currentUser.is_anonymous) return [];
      const { data, error } = await client.from('messages').select('*').eq('conversation_id', conversationId).order('created_at', { ascending: true }).limit(200);
      if (error) { console.error('[Supa] listMessages', error.message); return []; }
      return data || [];
    },
    send: async function (conversationId, body) {
      if (!client || !currentUser) return null;
      const name = await getDisplayName();
      const { data, error } = await client.from('messages').insert({
        conversation_id: conversationId,
        sender_id: currentUser.id,
        sender_name: name,
        body: body.slice(0, 2000),
      }).select().single();
      if (error) { console.error('[Supa] send', error.message); return null; }
      return data;
    },
    subscribe: function(conversationId,onInsert){
      if(!client||!currentUser)return null;
      let stopped=false,busy=false;const userId=currentUser.id;
      async function poll(){
        if(stopped||busy||document.hidden||currentUser?.id!==userId)return;
        busy=true;try{const {data,error}=await client.from('messages').select('*').eq('conversation_id',conversationId).order('created_at',{ascending:false}).limit(50);if(!error&&!stopped)(data||[]).reverse().forEach(onInsert);}finally{busy=false;}
      }
      const timer=setInterval(()=>poll().catch(()=>{}),5000);
      return {stop(){stopped=true;clearInterval(timer);}};
    },
    unsubscribe: function(channel){channel?.stop?.();},
  };

  // ---------- storage (photos / voice memos / files) ----------
  function storageBucket(bucketName) {
    return {
      upload: async function (fileNameOrPath, blob, contentType) {
        if (!client || !currentUser) return null;
        if (!/^[a-zA-Z0-9._-]{1,180}$/.test(fileNameOrPath) || fileNameOrPath==='.' || fileNameOrPath==='..' || blob.size>4*1024*1024) return null;
        const path = currentUser.id + '/' + fileNameOrPath;
        const { error } = await client.storage.from(bucketName).upload(path, blob, {
          contentType: contentType || blob.type || 'application/octet-stream',
          upsert: false,
        });
        if (error) { console.error('[Supa] upload', bucketName, error.message); return null; }
        return path;
      },
      list: async function () {
        if (!client || !currentUser || currentUser.is_anonymous) return [];
        const account=currentUser.id;
        const cached=kayCache(account,'bucket_'+bucketName);
        if(!navigator.onLine)return cached;
        const files=[];
        for(let offset=0;offset<1000;offset+=100){
          const {data,error}=await client.storage.from(bucketName).list(account,{
            limit:100,offset,sortBy:{column:'name',order:'asc'}
          });
          if(currentUser?.id!==account)throw Error('Account changed.');
          if(error){if(cached.length)return cached;if(bucketName==='files')throw Error('Could not load private files. Check database policies and connectivity.');return [];}
          const page=data||[];
          files.push(...page.filter(f=>f.name!=='.emptyFolderPlaceholder'&&f.id));
          if(page.length<100)break;
        }
        kaySaveCache(account,'bucket_'+bucketName,files.map(f=>({id:f.id,name:f.name,created_at:f.created_at||null,metadata:{size:Number(f.metadata?.size)||0}})));
        kayTouch(account);
        return files;
      },
      download: async function(fileName) {
        if (!client || !currentUser || currentUser.is_anonymous || !/^[a-zA-Z0-9._-]{1,180}$/.test(fileName)) return null;
        const {data,error}=await client.storage.from(bucketName).download(currentUser.id+'/'+fileName);
        return error?null:data;
      },
      getSignedUrl: async function (fileName, expiresSeconds) {
        if (!client || !currentUser) return null;
        const path = currentUser.id + '/' + fileName;
        const { data, error } = await client.storage.from(bucketName).createSignedUrl(path, Math.min(expiresSeconds || 300, 600));
        if (error) { console.error('[Supa] signedUrl', bucketName, error.message); return null; }
        return data.signedUrl;
      },
      remove: async function (fileName) {
        if (!client || !currentUser) return false;
        const path = currentUser.id + '/' + fileName;
        const { error } = await client.storage.from(bucketName).remove([path]);
        if (error) { console.error('[Supa] remove storage', bucketName, error.message); return false; }
        return true;
      },
    };
  }

  const direct={
    async incoming(){
      if(!client||!currentUser||currentUser.is_anonymous)throw Error('Sign in with Kay ID.');
      const {data,error}=await client.from('kay_direct_messages').select('id,created_at').eq('recipient_id',currentUser.id).order('created_at',{ascending:false}).limit(100);
      if(error)throw Error('Message notifications unavailable.');return data||[];
    },
    async find(kayId){
      if(!client||!currentUser||currentUser.is_anonymous||!validKayId(kayId))throw Error('Sign in and enter a valid Kay ID.');
      const {data,error}=await client.from('social_profiles').select('id,kay_id,display_name,avatar_path').eq('kay_id',cleanKayId(kayId)).maybeSingle();
      if(error)throw Error('Could not find Kay ID.');return data;
    },
    async list(peer){
      if(!client||!currentUser||currentUser.is_anonymous)throw Error('Sign in with Kay ID.');
      let q=client.from('kay_direct_messages').select('id,sender_id,recipient_id,body,media_path,created_at');
      if(peer){if(!/^[0-9a-f-]{36}$/i.test(peer))throw Error('Invalid recipient');const me=currentUser.id;q=q.or('and(sender_id.eq.'+me+',recipient_id.eq.'+peer+'),and(sender_id.eq.'+peer+',recipient_id.eq.'+me+')');}
      const {data,error}=await q.order('created_at',{ascending:false}).limit(100);
      if(error)throw Error('Chat unavailable. Check database setup or connection.');return data||[];
    },
    async profiles(ids){
      if(!client||!currentUser||!ids.length)return [];
      const {data,error}=await client.from('social_profiles').select('id,kay_id,display_name,avatar_path').in('id',ids);
      if(error)throw Error('Could not load contacts.');return data||[];
    },
    async send(peer,body,file){
      if(!client||!currentUser||currentUser.is_anonymous||!/^[0-9a-f-]{36}$/i.test(peer)||peer===currentUser.id)throw Error('Invalid recipient.');
      const value=String(body||'').trim();
      if(!file&&(!value||value.length>2000))throw Error('Enter 1–2,000 characters.');
      let mediaPath=null;
      if(file){
        const ready=await kayShrinkImage(file,1600,.85);
        mediaPath=currentUser.id+'/chat-'+crypto.randomUUID()+'.jpg';
        const bucket=client.storage.from('kay-social-media');
        const upload=await bucket.upload(mediaPath,ready,{contentType:'image/jpeg',upsert:false});
        if(upload.error)throw Error('Photo upload failed: '+upload.error.message);
      }
      const {error}=await client.from('kay_direct_messages').insert({sender_id:currentUser.id,recipient_id:peer,body:value||'Photo',media_path:mediaPath});
      if(error){if(mediaPath)await client.storage.from('kay-social-media').remove([mediaPath]);throw Error('Message was not sent: '+error.message);}
    }
  };
  return {
    direct:direct,
    sync:{status:kaySyncStatus,flush:kayFlush,start:kaySyncStart,cached:function(table){return currentUser&&!currentUser.is_anonymous?kayApplyOps(kayCache(currentUser.id,table),kayQueue(currentUser.id),table):[];},onChange:function(fn){kaySyncListeners.add(fn);return function(){kaySyncListeners.delete(fn);};}},
    async askCloudAI(prompt){
      if(!client||!currentUser||currentUser.is_anonymous)throw Error('Sign in with Kay ID.');
      const {data,error}=await client.auth.getSession();if(error||!data.session?.access_token)throw Error('Sign in again.');
      const response=await fetch('/api/kay-ai',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+data.session.access_token},body:JSON.stringify({prompt}),signal:AbortSignal.timeout(40000)});
      const result=await response.json().catch(()=>({}));if(!response.ok||typeof result.answer!=='string')throw Error(result.error||'Cloud AI is not available.');return result.answer;
    },
    isConfigured: !!client,
    requiresAccount: requiresAccount,
    canEnter: ()=>!requiresAccount || (!!currentUser && profileReady && !currentUser.is_anonymous),
    init: init,
    onReady: onReady,
    getUser: function () { return currentUser; },
    hasKayProfile: ()=>profileReady,
    completeKayProfile: async function(id){await ensureProfile(id);kaySyncStart();},
    getDisplayName: getDisplayName,
    setDisplayName: setDisplayName,
    signUpKay: signUpKay,
    signInKay: signInKay,
    issueRecoveryCode: issueRecoveryCode,
    recoveryCodeStatus: recoveryCodeStatus,
    resetWithRecoveryCode: resetWithRecoveryCode,
    signOutKay: signOutKay,
    getAccount: getAccount,
    validKayId: validKayId,
    social: social,
    notes: userTable('notes'),
    reminders: userTable('reminders'),
    calendarEvents: userTable('calendar_events'),
    voiceMemoMeta: userTable('voice_memos'),
    messages: messages,
    photos: storageBucket('photos'),
    voiceMemos: storageBucket('voice-memos'),
    files: storageBucket('files'),
  };
})();

Supa.init();
