import { chromium, firefox, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const base='http://127.0.0.1:4173';
const scenarios=[
 ['small-phone',chromium,{viewport:{width:320,height:568},isMobile:true,hasTouch:true}],
 ['iphone-webkit',webkit,{viewport:{width:390,height:844},isMobile:true,hasTouch:true}],
 ['android-sized',chromium,{viewport:{width:430,height:932},isMobile:true,hasTouch:true}],
 ['tablet',chromium,{viewport:{width:768,height:1024},hasTouch:true}],
 ['desktop-firefox',firefox,{viewport:{width:1440,height:900}}]
];
const expected=['phone','messages','safari','music','kaybook','kaychat','kaytok','kaytube','kaygram','kaypay','photos','camera','maps','weather','calendar','clock','notes','reminders','calculator','voicememos','files','settings','store','health','stocks','games','assistant','widgetflow','space','studio'];
await mkdir('test-artifacts/apps',{recursive:true});
async function audit([label,engine,options]){
 const browser=await engine.launch();
 let errors=[],failures=[],passed=0;
 try{
  const context=await browser.newContext(options);
  await context.route('**/*',r=>{
   const url=new URL(r.request().url());
   if(url.origin!==base||url.pathname==='/sw.js')return r.abort();
   if(url.pathname==='/js/config.js')return r.fulfill({contentType:'application/javascript',body:'window.KAYPHONE_CONFIG={configured:false,requireAccount:false};'});
   return r.continue();
  });
  const page=await context.newPage();page.setDefaultTimeout(7000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);
  await page.locator('#onboarding.open').waitFor();
  await page.locator('#onboardingSkip').click();
  await page.locator('#faceIdContainer').click();
  for(const digit of '123456')await page.locator('.passcode-key[onclick="enterPasscode(\''+digit+'\')"]').click();
  await page.locator('#screen-home.active').waitFor();
  const installed=await page.evaluate(()=>installedApps.map(a=>a.id));
  assert.deepEqual(expected.filter(id=>!installed.includes(id)),[],'Missing built-in applications');
  for(const id of expected){
   try{
    await page.evaluate(()=>{goHome();});
    await page.locator('.app-view.open,.assistant-view.open,.app-switcher.open').first().waitFor({state:'hidden'});
    await page.evaluate(appId=>{const app=installedApps.find(a=>a.id===appId);goToPage(app.page||0);},id);
    const icon=page.locator('.app-item[data-appid="'+id+'"]').first();
    await icon.scrollIntoViewIfNeeded();
    await icon.click();
    const appId=id;
    const view=id==='assistant'?page.locator('#assistantView.open'):page.locator('#view-'+appId+'.open');
    await view.waitFor({state:'visible'});
    await view.evaluate(async el=>{await Promise.allSettled(el.getAnimations().map(a=>a.finished));});
    await page.locator('#phone').evaluate(async el=>{await Promise.allSettled(el.getAnimations().map(a=>a.finished));});
    const bounds=await view.boundingBox(),phone=await page.locator('#phone').boundingBox();
    assert.ok(bounds&&bounds.width>100&&bounds.height>120,'App view collapsed');
    assert.ok(bounds.x>=phone.x-1&&bounds.x+bounds.width<=phone.x+phone.width+1,'App view exceeds device width: '+JSON.stringify({bounds,phone}));
    if(id!=='assistant'){
     const body=view.locator('.app-view-body');
     const geometry=await body.evaluate(el=>({client:el.clientWidth,scroll:el.scrollWidth,height:el.clientHeight}));
     assert.ok(geometry.height>80,'App body collapsed');
     assert.ok(geometry.scroll<=geometry.client+4,'Horizontal overflow: '+JSON.stringify(geometry));
    }
    if(id==='widgetflow')assert.equal(await view.locator('a.kay-web-launch').getAttribute('href'),'https://widgetflow.co/');
    if(id==='kaychat')await view.getByText('Sign in with Kay ID to use private messages.').waitFor();
    if(id==='calculator'){
     for(const key of ['2','+','3','×','4','='])await view.locator('[data-calc="'+key+'"]').click();
     assert.equal(await view.locator('#kayCalcDisplay').inputValue(),'14');
    }
    if(id==='notes'){
     await view.locator('#kayNoteTitle').fill('Layout test');
     await view.locator('#kayNoteBody').fill('A note with spaces and a long line to exercise wrapping.');
     await view.locator('#kayAddNote').click();
     await view.getByText('Layout test',{exact:true}).waitFor();
     await view.locator('[data-remove-note]').click();
    }
    if(id==='music'){
     const wav=Buffer.alloc(44+16000);wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);wav.writeUInt32LE(16000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(16000,40);
     await view.locator('[data-music-import]').setInputFiles({name:'test-tone.wav',mimeType:'audio/wav',buffer:wav});
     await view.locator('[data-music-list]').getByText('test-tone.wav',{exact:true}).waitFor();
     await page.evaluate(()=>{goHome();openApp('music');});
     await view.locator('[data-music-list]').getByText('test-tone.wav',{exact:true}).waitFor();
     await view.locator('[data-music-search]').fill('missing');
     await view.getByText('No matching tracks.',{exact:true}).waitFor();
    }
    if(id==='maps')assert.ok((await view.locator('#kayMap').boundingBox()).height>=200,'Map surface collapsed');
    if(id==='camera'){assert.ok((await view.locator('#kayCameraVideo').boundingBox()).height>100,'Camera preview collapsed');assert.ok(await view.locator('#kayCameraCapture').isDisabled());await view.locator('#kayEnableCamera').waitFor();}
    if(id==='settings'){
     await view.locator('[data-settingaction="display"]').click();
     const sub=page.locator('.app-view[id^="sub_"].open').last();
     await sub.waitFor();
     await sub.locator('.app-view-back').click();
     await sub.waitFor({state:'detached'});
     await view.locator('[data-settingaction="privacy"]').click();
     const privacy=page.locator('.app-view[id^="sub_"].open').last();
     await privacy.locator('[data-kay-permissions] input').first().uncheck();
     assert.equal(await page.evaluate(()=>KayCapabilities.allowed('camera')),false);
     await privacy.locator('[data-kay-permissions] input').first().check();
     await privacy.locator('.app-view-back').click();
     await privacy.waitFor({state:'detached'});
    }
    await page.screenshot({path:'test-artifacts/apps/'+label+'-'+id+'.png'});
    if(id==='assistant')await view.locator('.assistant-close').click();
    else await view.locator('.app-view-back').click();
    await view.waitFor({state:'hidden'});
    passed++;
    console.log('PASS '+label+' '+id);
   }catch(e){
    failures.push(id+': '+e.message.slice(0,2000));
    await page.screenshot({path:'test-artifacts/apps/'+label+'-'+id+'-FAIL.png'}).catch(()=>{});
    await page.evaluate(()=>{closeAssistant();goHome();}).catch(()=>{});
   }
  }
  if(errors.length)failures.push('Uncaught errors: '+JSON.stringify(errors));
  console.log(label+': '+passed+'/'+expected.length+' apps passed');
  for(const error of failures)console.error('FAIL '+label+' '+error);
 }catch(e){failures.push(e.message);console.error('FAIL '+label+' '+e.message);}
 finally{await browser.close();}
 return failures.length;
}
const results=await Promise.all(scenarios.map(audit));
if(results.some(n=>n>0))process.exitCode=1;
