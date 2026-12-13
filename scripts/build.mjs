// Build a static deployment with only browser-safe Supabase configuration.
import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const out=resolve(root,'dist');
function value(...names){for(const name of names){const v=process.env[name]?.trim();if(v)return v;}return '';}
const url=value('SUPABASE_URL','NEXT_PUBLIC_SUPABASE_URL');
const key=value('SUPABASE_PUBLISHABLE_KEY','NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY','SUPABASE_ANON_KEY','NEXT_PUBLIC_SUPABASE_ANON_KEY');
if(process.env.VERCEL_ENV==='production'&&(!url||!key))throw Error('Production requires SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY.');
if(Boolean(url)!==Boolean(key))throw Error('Configure both SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY.');
if(url){
 const parsed=new URL(url);
 if(parsed.protocol!=='https:'||parsed.username||parsed.password||parsed.search||parsed.hash||parsed.pathname!=='/')throw Error('SUPABASE_URL must be a plain HTTPS project URL.');
 let publicKey=/^sb_publishable_[A-Za-z0-9_-]+$/.test(key);
 if(!publicKey&&key.split('.').length===3){
  try{publicKey=JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString('utf8')).role==='anon';}catch{}
 }
 if(!publicKey)throw Error('Use a Supabase publishable or legacy anon key only. Secret/service-role keys are rejected.');
}
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});
for(const path of ['index.html','404.html','privacy.html','terms.html','robots.txt','sitemap.xml','manifest.webmanifest','sw.js','assets','css','js','runtime']){
 if(!existsSync(resolve(root,path)))continue;
 cpSync(resolve(root,path),resolve(out,path),{recursive:true,filter:src=>!/(^|[\\/])(?:\.env[^\\/]*|config\.local\.js|config\.example\.js|config\.js|[^\\/]+\.(?:pem|key))$/.test(src)});
}
mkdirSync(resolve(out,'js'),{recursive:true});
const config=JSON.stringify({SUPABASE_URL:url,configured:!!url,requireAccount:process.env.VERCEL_ENV==='production'||!!url}).replace(/</g,'\\u003c');
writeFileSync(resolve(out,'js/config.js'),'// Generated during build. No API keys in the browser.\nwindow.KAYPHONE_CONFIG = '+config+';\n');
console.log(url?'KayPhone build: Supabase server proxy configured.':'KayPhone build: local-only mode (no Supabase configuration).');

// Rotate the public shell cache whenever any shipped UI asset changes.
const digest=createHash('sha256');
function hashTree(dir){for(const name of readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){const path=resolve(dir,name.name);if(name.isDirectory())hashTree(path);else if(name.isFile()){digest.update(path.slice(out.length));digest.update(readFileSync(path));}}}
hashTree(out);
const worker=resolve(out,'sw.js');if(existsSync(worker)){const code=readFileSync(worker,'utf8').replace(/const CACHE='kayos-shell-[^']*';/, "const CACHE='kayos-shell-"+digest.digest('hex').slice(0,16)+"';");writeFileSync(worker,code);}
