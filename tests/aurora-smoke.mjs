import { chromium, firefox, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const runtimeAssets = {'/npm/react@18.3.1/umd/react.production.min.js':'node_modules/react/umd/react.production.min.js','/npm/react-dom@18.3.1/umd/react-dom.production.min.js':'node_modules/react-dom/umd/react-dom.production.min.js','/npm/@babel/standalone@7.26.10/babel.min.js':'node_modules/@babel/standalone/babel.min.js'};

const scenarios = [
  ['Chromium compact phone',chromium,{viewport:{width:320,height:568},hasTouch:true,isMobile:true}],
  ['WebKit iPhone-sized',webkit,{viewport:{width:390,height:844},hasTouch:true,isMobile:true}],
  ['Chromium large phone',chromium,{viewport:{width:430,height:932},hasTouch:true,isMobile:true}],
  ['Chromium tablet',chromium,{viewport:{width:768,height:1024},hasTouch:true}],
  ['Firefox laptop',firefox,{viewport:{width:1366,height:768}}],
  ['Chromium desktop',chromium,{viewport:{width:1920,height:1080}}],
  ['Chromium reduced motion',chromium,{viewport:{width:390,height:844},reducedMotion:'reduce'}],
];
let failed=0;
for(const [name,engine,options] of scenarios){
  const browser=await engine.launch({headless:true});
  try{
    const context=await browser.newContext(options);
    // Local-mode regression: no credentials or production network traffic.
    await context.route('**/*',async route=>{
      const url=new URL(route.request().url());
      if(url.origin==='https://cdn.jsdelivr.net'&&runtimeAssets[url.pathname])return route.fulfill({contentType:'application/javascript',body:await readFile(runtimeAssets[url.pathname])});
      if(url.origin!=='http://127.0.0.1:4173')return route.abort();
      if(url.pathname==='/sw.js')return route.abort();
      if(url.pathname==='/js/config.js')return route.fulfill({contentType:'application/javascript',body:'window.KAYPHONE_CONFIG={configured:false,requireAccount:false};'});
      return route.continue();
    });
    const page=await context.newPage();page.setDefaultTimeout(12000);
    const errors=[];const missing=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.url().startsWith('http://127.0.0.1:4173')&&r.status()>=400&&!r.url().endsWith('favicon.ico'))missing.push(r.url());});
    await page.goto('http://127.0.0.1:4173');
    await page.locator('#onboarding.open').waitFor();
    await page.locator('#onboardingSkip').click();
    await page.locator('#faceIdContainer').click();
    await page.locator('#passcodeOverlay.open').waitFor();
    for(const digit of '123456')await page.locator('.passcode-key[onclick="enterPasscode(\''+digit+'\')"]').click();
    await page.locator('#screen-home.active').waitFor();
    await page.locator('.kay-orbit-launch').click();
    await page.locator('#kayOrbit.open').waitFor();
    await page.locator('[data-orbit-look="ocean"]').click();
    await page.locator('[data-custom="kayIcons"][data-value="mono"]').click();
    await page.locator('[data-custom="kayDensity"][data-value="compact"]').click();
    await page.locator('[data-custom="kayBackdrop"][data-value="mesh"]').click();
    await page.locator('[data-custom="kayClock"][data-value="thin"]').click();
    assert.equal(await page.locator('body').getAttribute('data-kay-icons'),'mono');
    assert.equal(await page.locator('body').getAttribute('data-kay-density'),'compact');
    assert.equal(await page.locator('body').getAttribute('data-kay-look'),'ocean');
    await page.locator('#kayMotionToggle').click();
    assert.equal(await page.locator('body').getAttribute('data-kay-motion'),'off');
    await page.locator('[data-orbit-action="close"]').click();
    await page.screenshot({path:'test-artifacts/'+name.replaceAll(' ','-')+'-home.png'});
    // The viewport must not move when the launcher is scrolled.
    const shell=await page.locator('#phone').boundingBox();
    const pager=await page.locator('.page-dot[data-page="1"]').boundingBox();
    assert.ok(pager.y>=shell.y&&pager.y+pager.height<=shell.y+shell.height,'Page navigation is outside the device viewport');
    await page.locator('.page-dot[data-page="1"]').click();
    assert.equal(await page.evaluate(()=>State.homePage),1);
    await page.locator('.page-dot[data-page="2"]').click();
    assert.equal(await page.evaluate(()=>State.homePage),2);
    await page.locator('.page-dot[data-page="0"]').click();
    await page.locator('.kay-search-button').click();
    await page.locator('#spotlightInput').fill('calculator');
    await page.locator('[data-kay-appid="calculator"]').click();
    await page.locator('#view-calculator.open').waitFor();
    await page.locator('#view-calculator .app-view-back').click();
    await page.locator('#view-calculator.open').waitFor({state:'detached'});
    await page.locator('.kay-orbit-launch').click();
    await page.locator('[data-orbit-action="space"]').click();
    await page.locator('#view-space.open').waitFor();
    await page.locator('#view-space .app-view-back').click();
    await page.locator('#view-space.open').waitFor({state:'detached'});
    await page.locator('.page-dot[data-page="2"]').click();
    await page.locator('.app-item[data-appid="studio"]').click();
    await page.locator('#view-studio.open').waitFor();
    const zip=await page.evaluate(async()=>Array.from(new Uint8Array(await KayZip.write({'App.tsx':"import React,{useState} from 'react'; import {increment} from 'kay-math'; export default function App(){const [count,setCount]=useState<number>(0);return <button onClick={()=>setCount(increment(count))}>Count {count}</button>}",'vendor/math.ts':'export const increment=(n:number)=>n+1;','kay.dependencies.json':JSON.stringify({'kay-math':'vendor/math.ts'})}).arrayBuffer())));
    await page.locator('#studioFileInput').setInputFiles({name:'project.zip',mimeType:'application/zip',buffer:Buffer.from(zip)});
    await page.locator('#studioStatus').getByText('ZIP imported.',{exact:false}).waitFor();
    await page.locator('#studioRun').click();
    const preview=page.frameLocator('#studioPreview iframe');
    await preview.getByRole('button',{name:'Count 0'}).click({timeout:30000});
    await preview.getByRole('button',{name:'Count 1'}).waitFor();
    await page.locator('#studioName').fill('Test React App');
    await page.locator('#studioInstall').click();
    await page.locator('#studioStatus').getByText('Test React App installed on Home.').waitFor();
    await page.locator('#view-studio .app-view-back').click();
    await page.locator('#view-studio.open').waitFor({state:'detached'});
    await page.getByRole('button',{name:'Test React App',exact:true}).click();
    await page.frameLocator('.app-view.open .kay-custom-host iframe').getByRole('button',{name:'Count 0'}).click({timeout:30000});
    await page.frameLocator('.app-view.open .kay-custom-host iframe').getByRole('button',{name:'Count 1'}).waitFor();
    const bounds=await page.locator('#phone').boundingBox();
    assert.ok(bounds.x>=-1&&bounds.y>=-1&&bounds.x+bounds.width<=options.viewport.width+1&&bounds.y+bounds.height<=options.viewport.height+1,'Phone exceeds viewport');
    assert.deepEqual(missing,[],'Missing local assets');
    assert.deepEqual(errors,[],'Runtime errors');
    await page.screenshot({path:'test-artifacts/'+name.replaceAll(' ','-')+'.png'});

    await page.reload();
    await page.locator('#faceIdContainer').waitFor();
    assert.equal(await page.locator('body').getAttribute('data-kay-look'),'ocean');
    assert.equal(await page.locator('body').getAttribute('data-kay-motion'),'off');
    assert.equal(await page.locator('body').getAttribute('data-kay-icons'),'mono');
    assert.equal(await page.locator('body').getAttribute('data-kay-density'),'compact');
    assert.equal(await page.locator('body').getAttribute('data-kay-backdrop'),'mesh');
    assert.equal(await page.locator('body').getAttribute('data-kay-clock'),'thin');
    console.log('PASS '+name);
  }catch(error){failed++;console.error('FAIL '+name,error);}
  finally{await browser.close();}
}
// Isolated shell-only offline check with real service worker, no account credentials.
const offlineBrowser=await chromium.launch({headless:true});
try {
 const context=await offlineBrowser.newContext({viewport:{width:390,height:844}});
 const page=await context.newPage();page.setDefaultTimeout(15000);
 await context.route('**/*',route=>new URL(route.request().url()).origin==='http://127.0.0.1:4173'?route.continue():route.abort());
 await page.goto('http://127.0.0.1:4173');
 await page.evaluate(()=>navigator.serviceWorker.ready);
 await page.locator('#accountGate.open').waitFor({state:'hidden'});
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await context.setOffline(true);
 await page.reload();
 await page.locator('#kayOfflineNotice').waitFor({state:'visible'});
 await page.locator('#accountGate.open').waitFor({state:'hidden'});
 assert.equal(await page.evaluate(()=>Supa.requiresAccount),false);
 await page.locator('#onboarding.open').waitFor({state:'visible'});
 await page.locator('#onboardingSkip').click();
 await page.locator('#faceIdContainer').click();
 await page.locator('#passcodeOverlay.open').waitFor();
 for(const digit of '123456')await page.locator('.passcode-key[onclick="enterPasscode(\''+digit+'\')"]').click();
 await page.locator('#screen-home.active').waitFor();
 console.log('PASS offline shell');
} catch(error){failed++;console.error('FAIL offline shell',error);}
finally{await offlineBrowser.close();}
// A configured deployment without a working auth SDK must fail closed.
const gateBrowser=await chromium.launch();
try{
 const context=await gateBrowser.newContext({viewport:{width:390,height:844}});
 await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!=='http://127.0.0.1:4173'||u.pathname==='/sw.js')return r.abort();if(u.pathname==='/js/config.js')return r.fulfill({contentType:'application/javascript',body:'window.KAYPHONE_CONFIG={configured:true,requireAccount:true,SUPABASE_URL:"https://example.invalid"};'});return r.continue();});
 const page=await context.newPage();await page.goto('http://127.0.0.1:4173');await page.locator('#accountGate.open').waitFor();await page.waitForFunction(()=>Supa.requiresAccount&&document.querySelector('#accountSubmit').disabled);
 assert.equal(await page.evaluate(()=>Supa.canEnter()),false);await page.evaluate(()=>{State.locked=false;openApp('settings');openCC();openNotif();});
 assert.equal(await page.locator('#view-settings.open,#controlCenter.open,#notifCenter.open').count(),0);console.log('PASS configured auth failure remains blocked');
}catch(error){failed++;console.error('FAIL account gate',error);}finally{await gateBrowser.close();}
if(failed)process.exitCode=1;
