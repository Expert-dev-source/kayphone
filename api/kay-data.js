// Same-origin Supabase transport. Only the publishable/anon key is used upstream.
module.exports=async function(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 const fail=(status,message)=>res.status(status).json({message,error:message});
 const url=(process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL||'').trim();
 const key=(process.env.SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||'').trim();
 let valid=/^sb_publishable_[A-Za-z0-9_-]+$/.test(key);
 if(!valid)try{valid=JSON.parse(Buffer.from(key.split('.')[1],'base64url')).role==='anon';}catch{}
 if(!url||!valid)return fail(503,'Kay ID service is not configured.');
 let base;try{base=new URL(url);if(base.protocol!=='https:'||base.pathname!=='/'||base.username||base.password||base.search||base.hash)throw Error();}catch{return fail(503,'Kay service configuration is invalid.');}
 const method=req.method;
 if(!['GET','HEAD','POST','PATCH','PUT','DELETE'].includes(method))return fail(405,'Method not allowed.');
 if(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return fail(403,'Cross-site request denied.');
 const raw=new URL(req.url,'http://localhost').searchParams.get('path')||'';
 if(raw.length>12000||!raw.startsWith('/')||raw.startsWith('//')||raw.includes('\\')||/%2f|%5c|%2e/i.test(raw.split('?')[0]))return fail(400,'Invalid request path.');
 let target;try{target=new URL(raw,base);if(target.origin!==base.origin||target.hash)throw Error();}catch{return fail(400,'Invalid request path.');}
 const p=target.pathname;
 const auth=/^\/auth\/v1\/(?:signup|token|user|logout|verify|settings)$/.test(p);
 const rest=/^\/rest\/v1\/(?:profiles|social_profiles|social_posts|social_likes|social_comments|social_follows|notes|reminders|calendar_events|voice_memos|conversations|messages|kay_direct_messages|kay_device_state)$/.test(p);
 const storage=/^\/storage\/v1\/object\/(?:(?:list|sign|authenticated)\/)?(?:photos|voice-memos|files|kay-social-media)(?:\/[^?#]*)?$/.test(p);
 if(!auth&&!rest&&!storage)return fail(404,'Unsupported Kay service request.');
 if(auth){const route=p.split('/').pop();const allowed={signup:['POST'],token:['POST'],user:['GET','PUT'],logout:['POST'],verify:['POST'],settings:['GET']};if(!allowed[route].includes(method))return fail(405,'Method not allowed.');}
 const headers=new Headers();
 for(const name of ['content-type','accept','prefer','range','range-unit','accept-profile','content-profile','x-upsert','cache-control','x-client-info'])if(req.headers[name])headers.set(name,String(req.headers[name]));
 headers.set('apikey',key);
 const token=String(req.headers.authorization||'');
 const hasToken=/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)&&token.length<8192;
 if(hasToken)headers.set('Authorization',token);
 else if(!key.startsWith('sb_publishable_'))headers.set('Authorization','Bearer '+key);
 if((!auth||p.endsWith('/user')||p.endsWith('/logout'))&&!hasToken)return fail(401,'Sign in with Kay ID.');
 try{
  let body;
  if(method!=='GET'&&method!=='HEAD'){
   const max=auth?16384:4*1024*1024+65536;
   if(Number(req.headers['content-length']||0)>max)return fail(413,'Uploads through KayPhone are limited to 4 MB.');
   const chunks=[];let total=0;
   for await(const chunk of req){const buf=Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk);total+=buf.length;if(total>max)return fail(413,'Request too large.');chunks.push(buf);}
   if(total)body=Buffer.concat(chunks);
   else if(req.body!=null){body=Buffer.isBuffer(req.body)?req.body:typeof req.body==='string'?req.body:JSON.stringify(req.body);if(Buffer.byteLength(body)>max)return fail(413,'Request too large.');}
  }
  const upstream=await fetch(target,{method,headers,body,redirect:'manual',signal:AbortSignal.timeout(25000)});
  if(upstream.status>=300&&upstream.status<400)return fail(502,'Unexpected upstream redirect.');
  for(const name of ['content-type','content-range','range-unit','x-total-count','content-disposition','retry-after']){const value=upstream.headers.get(name);if(value)res.setHeader(name,value);}
  res.status(upstream.status);
  if(method==='HEAD'||upstream.status===204)return res.end();
  return res.end(Buffer.from(await upstream.arrayBuffer()));
 }catch{return fail(502,'Kay service could not complete the request.');}
};
