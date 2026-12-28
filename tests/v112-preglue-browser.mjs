import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import puppeteer from 'puppeteer-core';
import {createPreviewServer} from '../scripts/local-preview/serve-preview.mjs';
const chrome=process.argv[2],root=resolve(process.argv[3]||'dist'),out='artifacts/v112-preglue',server=createPreviewServer(root);
await mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser,checks=[],errors=[];
const ck=(v,m)=>{assert.ok(v,m);checks.push(m);};
try{browser=await puppeteer.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const w of [1440,390]){const ctx=await browser.createBrowserContext(),p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(18000);await p.setViewport({width:w,height:w===390?844:1000,hasTouch:w===390,isMobile:w===390});await p.goto('http://127.0.0.1:'+server.address().port+'/box');await p.waitForFunction(()=>window.BoxStudioV77&&window.BoxStudioEditor);
const visible=s=>p.evaluate(s=>!!document.querySelector(s)?.getClientRects().length,s),click=async s=>{const h=await p.waitForSelector(s,{visible:true});await h.evaluate(e=>e.scrollIntoView({block:'center'}));if(w===390)await h.tap();else await h.click();await h.dispose();},set=(s,v)=>p.$eval(s,(e,x)=>{e.value=x;e.dispatchEvent(new Event('input',{bubbles:true}));},v),txt=s=>p.$eval(s,e=>e.textContent),state=()=>p.evaluate(()=>JSON.stringify(window.BoxStudioEditor.getState()));
if(await visible('[data-v66-library]'))await click('[data-v66-library]');else{if(!await visible('[data-library]'))await click('[data-v94-mobile-panel="left"]');await click('[data-library]');}
await p.waitForSelector('[data-v107-model="auto-lock-bottom"]');await p.select('[data-v107-status]','review');await click('[data-v47-template="auto-lock-bottom"]');
await p.waitForSelector('[data-v112-study-open]');const initial=await state(),initialConfig=await p.$$eval('[data-v47-config] .v47-size-grid input',es=>es.map(e=>e.value));ck((await txt('[data-v107-config-proof]')).includes('生产未通过'),w+' blocked template shows distinct preflight');
await click('[data-v112-study-open]');await p.waitForSelector('[data-v112-study-dialog][open]');ck((await txt('[data-study-angle]'))==='45°',w+' model opens at mid-position');ck(await p.$$eval('[data-study-pair]',es=>es.length===2),w+' two physical opposing pairs');
const shape=()=>p.$eval('[data-study-figure] svg',e=>e.outerHTML);const middle=await shape();
await click('[data-study-step="0"]');ck((await txt('[data-study-status]')).includes('没有可用的底面积'),w+' flat model correctly has no floor area');
await click('[data-study-step="90"]');ck((await txt('[data-study-status]')).includes('尚无机械锁止'),w+' full opening does not make lock claim');ck(await shape()!==middle,w+' new SVG geometry at full opening');
await click('[data-study-view="plan"]');ck(await p.$eval('[data-study-view="plan"]',b=>b.getAttribute('aria-pressed')==='true'),w+' true top projection selectable');
await click('[data-study-step="45"]');await p.focus('[data-study-slider]');await p.keyboard.press('ArrowRight');ck((await txt('[data-study-angle]'))==='46°',w+' keyboard independent one degree step');
for(const [k,v]of [['length',160.25],['width',92.5],['height',125.75]])await set('[data-study-size="'+k+'"]',String(v));
ck((await txt('[data-study-readings]')).includes('1069.53 mm²'),w+' actual updated per-wing area');
await click('[data-study-view="oblique"]');await click('[data-study-step="45"]');
if(w===1440)await p.screenshot({path:out+'/desktop.png'});
else{const boxes=await p.$$eval('[data-v112-study-dialog] button,[data-v112-study-dialog] input',es=>es.map(e=>[e.getBoundingClientRect().width,e.getBoundingClientRect().height]));ck(boxes.every(([w,h])=>h>=44&&w>=44),w+' all touch controls at least 44×44');ck(await p.$eval('[data-v112-study-dialog]',e=>e.scrollWidth<=e.clientWidth+1),w+' no horizontal overflow');await p.screenshot({path:out+'/mobile.png'});}
await set('[data-study-size="length"]','35');ck(await p.$eval('[data-study-status]',e=>e.dataset.error==='true')&&!await p.$('[data-study-figure] svg'),w+' impossible geometry clears stale drawing');await set('[data-study-size="length"]','85');await set('[data-study-size="width"]','110.5');await set('[data-study-size="height"]','130.5');ck((await txt('[data-study-readings]')).includes('1526.28 mm²'),w+' second real asymmetric fixture');
if(w===390)await click('[data-study-close]');else await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('[data-v112-study-dialog]'));ck(await p.evaluate(()=>document.activeElement?.hasAttribute('data-v112-study-open')),w+' focus returned');ck(await state()===initial,w+' read-only study never changes project');assert.deepEqual(await p.$$eval('[data-v47-config] .v47-size-grid input',es=>es.map(e=>e.value)),initialConfig);ck((await txt('[data-v107-config-proof]')).includes('生产未通过'),w+' original dimensions & blocked certification remain');
await p.goto('http://127.0.0.1:'+server.address().port+'/box',{waitUntil:'domcontentloaded'});await p.waitForSelector('#templateSelect');await p.select('#templateSelect','auto-lock-bottom');await p.waitForFunction(()=>window.BoxStudioEditor?.getState().structure.template==='auto-lock-bottom');if(w===390&&!await visible('[data-v101-topology-status] [data-v112-study-open]'))await click('[data-v94-mobile-panel="left"]');
const beforeProject=await state();await click('[data-v101-topology-status] [data-v112-study-open]');await p.waitForSelector('[data-v112-study-dialog][open]');ck((await txt('[data-study-angle]'))==='45°',w+' opened from current auto-lock project');await click('[data-study-step="90"]');await click('[data-study-close]');ck(await state()===beforeProject,w+' existing project unmodified after exit');ck((await txt('[data-v101-topology-status]')).includes('工程验证未通过'),w+' editor retains original block');
await ctx.close();}
ck(!errors.length,'no browser errors');await writeFile(out+'/checks.json',JSON.stringify({checks,errors},null,2));console.log('PASS '+checks.length+' desktop/mobile production route assertions');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
