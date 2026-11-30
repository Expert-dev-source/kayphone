// Optional private Kay ID login. Never returns an email lookup to an unauthenticated caller.
module.exports=async function(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 const fail=(status,error)=>res.status(status).json({error});
 if(req.method!=='POST')return fail(405,'Method not allowed.');
 if(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return fail(403,'Cross-site request denied.');
 const base=(process.env.SUPABASE_URL||'').trim().replace(/\/$/,'');
 const key=(process.env.SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY||'').trim();
 const secret=(process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY||'').trim();
 if(!base||!key||!secret)return fail(503,'Kay ID sign-in is unavailable. Sign in with your email instead.');
 let good=secret.startsWith('sb_secret_');if(!good)try{good=JSON.parse(Buffer.from(secret.split('.')[1],'base64url')).role==='service_role';}catch{}
 if(!good)return fail(503,'Kay ID sign-in is unavailable. Sign in with your email instead.');
 if(Number(req.headers['content-length']||0)>4096)return fail(413,'Request too large.');
 let body=req.body;try{if(typeof body==='string'){if(body.length>4096)return fail(413,'Request too large.');body=JSON.parse(body);}}catch{return fail(400,'Invalid request.');}
 let id=typeof body?.kayId==='string'?body.kayId.trim().toLowerCase():'';
 if(!id.endsWith('.kay'))id+='.kay';
 const password=body?.password;
 if(!/^[a-z0-9][a-z0-9_-]{2,23}\.kay$/.test(id)||typeof password!=='string'||password.length<1||password.length>1024)return fail(400,'Invalid Kay ID or password.');
 const invalid=()=>fail(401,'Invalid Kay ID or password.');
 const adminHeaders={apikey:secret,...(secret.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+secret})};
 try{
  // Persistent, server-only limiter; fail closed if the limiter is unavailable.
  const ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||'unknown').split(',')[0].trim().slice(0,128);
  const {createHmac}=require('node:crypto');
  const ipHash=createHmac('sha256',secret).update('ip:'+ip).digest('hex');
  const idHash=createHmac('sha256',secret).update('id:'+id).digest('hex');
  const limit=await fetch(base+'/rest/v1/rpc/kay_handle_login_limit',{method:'POST',headers:{...adminHeaders,'Content-Type':'application/json'},body:JSON.stringify({p_ip:ipHash,p_handle:idHash}),signal:AbortSignal.timeout(6000)});
  if(!limit.ok)return fail(503,'Kay ID sign-in is temporarily unavailable. Try email sign-in.');
  if(await limit.json()!==true)return fail(429,'Too many sign-in attempts. Wait a few minutes.');
  const query=new URLSearchParams({select:'id',kay_id:'eq.'+id,limit:'1'});
  const profiles=await fetch(base+'/rest/v1/profiles?'+query,{headers:adminHeaders,signal:AbortSignal.timeout(6000)});
  if(!profiles.ok)return fail(503,'Kay ID sign-in is temporarily unavailable.');
  const rows=await profiles.json();
  const uid=rows[0]?.id;
  if(!uid)return invalid();
  const user=await fetch(base+'/auth/v1/admin/users/'+encodeURIComponent(uid),{headers:adminHeaders,signal:AbortSignal.timeout(6000)});
  if(!user.ok)return invalid();
  const payload=await user.json();const record=payload.user||payload;if(!record.email||!record.email_confirmed_at)return invalid();
  const token=await fetch(base+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:key,'Content-Type':'application/json',...(key.startsWith('sb_publishable_')?{}:{Authorization:'Bearer '+key})},body:JSON.stringify({email:record.email,password}),signal:AbortSignal.timeout(10000)});
  if(token.status===429)return fail(429,'Too many sign-in attempts. Try later.');
  if(!token.ok)return invalid();
  const session=await token.json();
  if(!session.access_token||!session.refresh_token||session.user?.id!==uid)return invalid();
  return res.status(200).json({access_token:session.access_token,refresh_token:session.refresh_token});
 }catch{return fail(503,'Kay ID sign-in is temporarily unavailable.');}
};
