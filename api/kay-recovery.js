// Recovery codes. Plain code is returned once on issue, only its hash is stored.
const {createHash,randomInt,timingSafeEqual}=require('node:crypto');
const ALPHABET='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function makeCode(){let raw='';for(let i=0;i<16;i++)raw+=ALPHABET[randomInt(ALPHABET.length)];return raw.match(/.{4}/g).join('-');}
function hashCode(code){return createHash('sha256').update(String(code).toUpperCase().replace(/[^A-Z0-9]/g,'')).digest('hex');}
module.exports=async function(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 const fail=(status,error)=>res.status(status).json({error});
 if(req.method!=='POST')return fail(405,'Method not allowed.');
 if(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return fail(403,'Cross-site request denied.');
 const base=(process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL||'').trim().replace(/\/$/,'');
 const key=(process.env.SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY||'').trim();
 const secret=(process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY||'').trim();
 if(!base||!key||!secret)return fail(503,'Recovery codes are not set up yet.');
 let good=secret.startsWith('sb_secret_');if(!good)try{good=JSON.parse(Buffer.from(secret.split('.')[1],'base64url')).role==='service_role';}catch{}
 if(!good)return fail(503,'Recovery codes are not set up yet.');
 if(Number(req.headers['content-length']||0)>4096)return fail(413,'Request too large.');
 let body=req.body;try{if(typeof body==='string'){if(body.length>4096)return fail(413,'Request too large.');body=JSON.parse(body);}}catch{return fail(400,'Invalid request.');}
 const adminHeaders={apikey:secret,...(secret.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+secret})};
 const rest=(path,init={})=>fetch(base+'/rest/v1/'+path,{...init,headers:{...adminHeaders,...(init.headers||{})},signal:AbortSignal.timeout(6000)});
 const missing=async response=>{if(response.ok)return false;const text=await response.clone().text().catch(()=>'');return /kay_recovery_codes|PGRST205|42P01|schema cache/i.test(text);};
 const notSetup=()=>fail(503,'Recovery codes are not set up yet.');
 async function caller(){
  const token=String(req.headers.authorization||'').replace(/^Bearer /,'');
  if(!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token))return null;
  const response=await fetch(base+'/auth/v1/user',{headers:{apikey:key,Authorization:'Bearer '+token},signal:AbortSignal.timeout(6000)});
  if(!response.ok)return null;
  const user=await response.json().catch(()=>null);
  return user&&user.id&&!user.is_anonymous?user:null;
 }
 try{
  if(body?.action==='issue'||body?.action==='status'){
   const user=await caller();
   if(!user)return fail(401,'Sign in first.');
   if(body.action==='status'){
    const response=await rest('kay_recovery_codes?select=created_at&user_id=eq.'+encodeURIComponent(user.id));
    if(await missing(response))return notSetup();
    if(!response.ok)return fail(503,'Recovery codes are unavailable. Try again.');
    const rows=await response.json();
    return res.status(200).json({hasCode:!!rows[0],createdAt:rows[0]?.created_at||null});
   }
   const code=makeCode();
   const response=await rest('kay_recovery_codes?on_conflict=user_id',{method:'POST',headers:{'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({user_id:user.id,code_hash:hashCode(code),created_at:new Date().toISOString(),failed_attempts:0,locked_until:null})});
   if(await missing(response))return notSetup();
   if(!response.ok)return fail(503,'Could not create a recovery code. Try again.');
   return res.status(200).json({code});
  }
  if(body?.action==='reset'){
   let id=typeof body.kayId==='string'?body.kayId.trim().toLowerCase():'';
   if(!id.endsWith('.kay'))id+='.kay';
   const code=typeof body.code==='string'?body.code.toUpperCase().replace(/[^A-Z0-9]/g,''):'';
   const password=body.newPassword;
   if(typeof password!=='string'||password.length<8||password.length>1024)return fail(400,'Use at least 8 characters for your new password.');
   const invalid=()=>fail(401,'Kay ID or recovery code is incorrect.');
   if(!/^[a-z0-9][a-z0-9_-]{2,23}\.kay$/.test(id)||code.length!==16)return invalid();
   const profiles=await rest('profiles?select=id&kay_id=eq.'+encodeURIComponent(id)+'&limit=1');
   if(!profiles.ok)return fail(503,'Password reset is temporarily unavailable.');
   const uid=(await profiles.json())[0]?.id;
   if(!uid)return invalid();
   const rowsResponse=await rest('kay_recovery_codes?select=code_hash,failed_attempts,locked_until&user_id=eq.'+encodeURIComponent(uid));
   if(await missing(rowsResponse))return notSetup();
   if(!rowsResponse.ok)return fail(503,'Password reset is temporarily unavailable.');
   const row=(await rowsResponse.json())[0];
   if(!row)return invalid();
   if(row.locked_until&&new Date(row.locked_until)>new Date())return fail(429,'Too many attempts. Try again later.');
   const given=Buffer.from(hashCode(code),'hex'),stored=Buffer.from(String(row.code_hash||''),'hex');
   const match=stored.length===given.length&&timingSafeEqual(given,stored);
   if(!match){
    const attempts=(row.failed_attempts||0)+1;
    await rest('kay_recovery_codes?user_id=eq.'+encodeURIComponent(uid),{method:'PATCH',headers:{'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({failed_attempts:attempts,locked_until:attempts>=5?new Date(Date.now()+15*60000).toISOString():null})});
    return attempts>=5?fail(429,'Too many attempts. Try again later.'):invalid();
   }
   const update=await fetch(base+'/auth/v1/admin/users/'+encodeURIComponent(uid),{method:'PUT',headers:{...adminHeaders,'Content-Type':'application/json'},body:JSON.stringify({password}),signal:AbortSignal.timeout(10000)});
   if(!update.ok)return fail(503,'Could not reset your password. Try again.');
   const removed=await rest('kay_recovery_codes?user_id=eq.'+encodeURIComponent(uid),{method:'DELETE',headers:{Prefer:'return=minimal'}});
   if(!removed.ok)await rest('kay_recovery_codes?user_id=eq.'+encodeURIComponent(uid),{method:'PATCH',headers:{'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({code_hash:hashCode(makeCode())})});
   return res.status(200).json({ok:true});
  }
  return fail(400,'Invalid request.');
 }catch{return fail(503,'Recovery codes are temporarily unavailable.');}
};
