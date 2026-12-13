import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4173';
// Mock only the SDK's auth/database boundary. No external account or email is used.
const sdk=String.raw`
window.supabase={createClient(){
 let profile=null,session=null,listener=()=>{};
 const user={id:'11111111-1111-4111-8111-111111111111',email:'fixture@example.com',is_anonymous:false,user_metadata:{}};
 window.__kayFixture={signup:null,signOut(){session=null;listener('SIGNED_OUT',null);}};
 return {
 auth:{
  async getSession(){return {data:{session}};},
  async getUser(){return {data:{user:session?.user||null}};},
  onAuthStateChange(fn){listener=fn;return {data:{subscription:{unsubscribe(){}}}};},
  async signUp(input){window.__kayFixture.signup=input;user.user_metadata=input.options.data;session={user,access_token:'test',refresh_token:'test'};return {data:{user,session}};},
  async signInWithPassword(input){if(input.password!=='test-password')return {error:new Error('Invalid login credentials')};session={user,access_token:'test',refresh_token:'test'};return {data:{user,session}};},
  async signOut(){window.__kayFixture.signOut();return {error:null};}
 },
 from(){return {select(){return this;},eq(){return this;},order(){return this;},limit(){return this;},then(resolve){resolve({data:[],error:null});},async maybeSingle(){return {data:profile,error:null};},async insert(row){profile=row;return {error:null};}}},
 storage:{from(bucket){return {async list(){return {data:bucket==='files'?[{id:'fixture-file',name:'example.html',metadata:{size:35},created_at:'2026-11-30T00:00:00Z'}]:[],error:null};},async download(){return {data:new Blob(['<script>window.__fileExecuted=true</script>'],{type:'text/html'}),error:null};}};}}
 };
}};
`;
let failures=0;
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await engine.launch();
 try{
  const context=await browser.newContext({viewport:{width:390,height:844}});
  await context.route('**/*',route=>{
   const u=new URL(route.request().url());
   if(u.hostname==='cdn.jsdelivr.net'&&u.pathname.includes('@supabase/supabase-js'))return route.fulfill({contentType:'application/javascript',body:sdk});
   if(u.origin!==base||u.pathname==='/sw.js')return route.abort();
   if(u.pathname==='/api/kay-recovery')return route.fulfill({contentType:'application/json',body:JSON.stringify({code:'ABCD-EFGH-JKMN-PQRS'})});
   if(u.pathname==='/js/config.js')return route.fulfill({contentType:'application/javascript',body:'window.KAYPHONE_CONFIG={configured:true,requireAccount:true,SUPABASE_URL:"https://example.invalid"};'});
   return route.continue();
  });
  const page=await context.newPage();page.setDefaultTimeout(10000);
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.clock.install();
  await page.goto(base);
  await page.locator('#accountSubmit:enabled').waitFor();
  assert.equal(await page.evaluate(()=>Supa.canEnter()),false);
  await page.locator('#accountModeToggle').click();
  await page.locator('#kayIdInput').fill('fixture.kay');
  assert.equal(await page.locator('#kayIdInput').inputValue(),'fixture');
  assert.equal(await page.locator('.kay-id-field span').textContent(),'.kay');
  await page.locator('#kayEmailInput').fill('fixture@example.com');
  await page.locator('#kayPasswordInput').fill('test-password');
  await page.locator('#accountSubmit').click();
  await page.locator('#kayCodeValue').getByText('ABCD-EFGH-JKMN-PQRS').waitFor();
  assert.equal(await page.locator('#accountSubmit').textContent(),'I saved my recovery code');
  await page.locator('#accountSubmit').click();
  await page.locator('#accountGate').waitFor({state:'hidden'});
  const result=await page.evaluate(()=>({allowed:Supa.canEnter(),id:window.__kayFixture.signup.options.data.kay_id,redirect:window.__kayFixture.signup.options.emailRedirectTo??null}));
  assert.deepEqual(result,{allowed:true,id:'fixture.kay',redirect:null});
  // Exercise real app code with only the database/auth boundary mocked.
  await page.evaluate(()=>{State.locked=false;goHome();openApp('notes');});
  await page.locator('#view-notes [data-record-status]').getByText('No saved items yet.').waitFor();
  await page.evaluate(()=>{const input=document.querySelector('#view-notes [name=title]');input.value='Unfinished note';input.dispatchEvent(new Event('input',{bubbles:true}));goHome();openApp('notes');});
  assert.equal(await page.locator('#view-notes [name=title]').inputValue(),'Unfinished note');
  await page.evaluate(()=>{goHome();openApp('clock');document.querySelector('[data-minutes]').value='1';document.querySelector('[data-timer-start]').click();goHome();});
  await page.clock.fastForward(61000);
  assert.equal(await page.evaluate(()=>notifications.filter(n=>n.action==='clock'&&n.title==='Timer complete').length),1);
  await page.evaluate(()=>{goHome();openApp('files');});
  await page.locator('#view-files [data-file-list]').getByText('example.html',{exact:true}).waitFor();
  await page.locator('#view-files').getByRole('button',{name:'Preview',exact:true}).click();
  await page.locator('#view-files [data-preview-body]').getByText('<script>window.__fileExecuted=true</script>',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>window.__fileExecuted??false),false);
  await page.locator('#view-files [data-file-search]').fill('nonexistent');
  await page.locator('#view-files').getByText('No matching files.').waitFor();
  await page.evaluate(()=>window.__kayFixture.signOut());

  await page.locator('#accountGate.open').waitFor();
  assert.equal(await page.evaluate(()=>Supa.canEnter()),false);
  await page.evaluate(()=>{State.locked=false;openApp('notes');});
  assert.equal(await page.locator('#view-notes.open').count(),0);
  assert.equal(await page.evaluate(()=>notifications.length),0);
  assert.equal(await page.evaluate(()=>KaySession.getDraft('notes')??null),null);
  assert.deepEqual(errors,[]);
  console.log('PASS '+name+' password-only signup, draft recovery, timer notification and session invalidation (mock SDK)');
 }catch(error){failures++;console.error('FAIL '+name+' account flow',error);}
 finally{await browser.close();}
}
if(failures)process.exitCode=1;
