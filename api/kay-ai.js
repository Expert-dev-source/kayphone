// Server-only AI Gateway integration. Disabled unless explicitly enabled.
module.exports=async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 res.setHeader('X-Content-Type-Options','nosniff');
 const fail=(status,error)=>res.status(status).json({error});
 if(req.method!=='POST')return fail(405,'Method not allowed.');
 if(process.env.KAY_AI_ENABLED!=='true'||!process.env.AI_GATEWAY_API_KEY)return fail(503,'Cloud AI is not configured.');
 const auth=req.headers.authorization||'';
 if(!/^Bearer [A-Za-z0-9._-]{20,8192}$/.test(auth))return fail(401,'Sign in with Kay ID.');
 const url=(process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL||'').replace(/\/$/,'');
 const key=process.env.SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!url||!key)return fail(503,'Cloud AI is not configured.');
 let body=req.body;try{if(typeof body==='string'){if(body.length>10000)return fail(413,'Request too large.');body=JSON.parse(body);}}catch(e){return fail(400,'Invalid request.');}
 const prompt=typeof body?.prompt==='string'?body.prompt.trim():'';
 if(!prompt||prompt.length>2000)return fail(400,'Enter a prompt up to 2,000 characters.');
 try{
  const headers={apikey:key,Authorization:auth};
  const verified=await fetch(url+'/auth/v1/user',{headers,signal:AbortSignal.timeout(6000)});
  if(!verified.ok)return fail(401,'Sign in with Kay ID.');
  const user=await verified.json();
  if(!user.id||user.is_anonymous)return fail(401,'Sign in with Kay ID.');
  const quota=await fetch(url+'/rest/v1/rpc/kay_consume_ai_slot',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(6000)});
  if(!quota.ok)return fail(503,'AI quota service unavailable.');
  if(await quota.json()!==true)return fail(429,'Daily limit reached (10 cloud requests).');
  const upstream=await fetch('https://ai-gateway.vercel.sh/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+process.env.AI_GATEWAY_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:'openai/gpt-4.1-mini',messages:[{role:'system',content:'You are Kay Assistant. Give concise helpful answers. You cannot access or modify user files, accounts, hardware, or the internet. Never claim you performed device actions.'},{role:'user',content:prompt}],max_tokens:600}),signal:AbortSignal.timeout(22000)});
  if(!upstream.ok)return fail(502,'AI provider unavailable or budget reached.');
  const data=await upstream.json(),answer=data.choices?.[0]?.message?.content;
  if(typeof answer!=='string'||!answer.trim())return fail(502,'No answer returned.');
  return res.status(200).json({answer:answer.slice(0,12000)});
 }catch(e){return fail(503,'Cloud AI could not complete this request.');}
};
