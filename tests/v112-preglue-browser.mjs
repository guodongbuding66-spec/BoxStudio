import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import puppeteer from 'puppeteer-core';
import {createPreviewServer} from '../scripts/local-preview/serve-preview.mjs';
const chrome=process.argv[2],root=resolve(process.argv[3]||'dist'),out=process.env.BOXSTUDIO_PREGLUE_ARTIFACTS||'artifacts/v112-preglue',server=createPreviewServer(root);
await mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser,checks=[],errors=[],measurements=[];
const ck=(v,m)=>{assert.ok(v,m);checks.push(m);};
try{browser=await puppeteer.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const w of [1440,390,320]){const touch=w!==1440,ctx=await browser.createBrowserContext(),p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(24000);await p.setViewport({width:w,height:touch?844:1000,hasTouch:touch,isMobile:touch});await p.goto('http://127.0.0.1:'+server.address().port+'/box');await p.waitForFunction(()=>window.BoxStudioV77&&window.BoxStudioEditor);
const visible=s=>p.evaluate(s=>!!document.querySelector(s)?.getClientRects().length,s),click=async s=>{const h=await p.waitForSelector(s,{visible:true});await h.evaluate(e=>e.scrollIntoView({block:'center'}));if(touch)await h.tap();else await h.click();await h.dispose();},set=(s,v)=>p.$eval(s,(e,x)=>{e.value=x;e.dispatchEvent(new Event('input',{bubbles:true}));},v),txt=s=>p.$eval(s,e=>e.textContent),state=()=>p.evaluate(()=>JSON.stringify(window.BoxStudioEditor.getState()));
if(await visible('[data-v66-library]'))await click('[data-v66-library]');else{if(!await visible('[data-library]'))await click('[data-v94-mobile-panel="left"]');await click('[data-library]');}
await p.waitForSelector('[data-v107-model="auto-lock-bottom"]');await p.select('[data-v107-status]','review');await click('[data-v47-template="auto-lock-bottom"]');
await p.waitForSelector('[data-v112-study-open]');const initial=await state(),initialConfig=await p.$$eval('[data-v47-config] .v47-size-grid input',es=>es.map(e=>e.value));ck((await txt('[data-v107-config-proof]')).includes('生产未通过'),w+' blocked template shows distinct preflight');
await click('[data-v112-study-open]');await p.waitForSelector('[data-v112-study-dialog][open]');await p.waitForFunction(()=>!!document.querySelector('[data-v112-study-style]')?.sheet);
const dimensions=()=>p.$$eval('[data-study-size]',es=>es.map(e=>e.value)),originalDimensions=await dimensions();
ck((await txt('[data-study-angle]'))==='45°',w+' model opens at mid-position');ck(await p.$$eval('[data-study-pair]',es=>es.length===2),w+' two physical opposing pairs');
const shape=()=>p.$eval('[data-study-figure] svg',e=>e.outerHTML);const middle=await shape();
await click('[data-study-step="0"]');ck((await txt('[data-study-status]')).includes('没有可用的底面积'),w+' flat model correctly has no floor area');
ck(await p.$eval('[data-study-nudge="-1"]',e=>e.disabled),w+' minimum decrement blocked, not silently clamped');
await click('[data-study-step="90"]');ck((await txt('[data-study-status]')).includes('尚无机械锁止'),w+' full opening does not make lock claim');ck(await shape()!==middle,w+' new SVG geometry at full opening');
ck(await p.$eval('[data-study-nudge="1"]',e=>e.disabled),w+' maximum increment blocked');
await click('[data-study-view="plan"]');ck(await p.$eval('[data-study-view="plan"]',b=>b.getAttribute('aria-pressed')==='true'),w+' true top projection selectable');
await click('[data-study-step="45"]');await p.focus('[data-study-slider]');await p.keyboard.press('ArrowRight');ck((await txt('[data-study-angle]'))==='46°',w+' keyboard independent one degree step');ck(await p.$eval('[data-study-exact]',e=>e.value==='46'),w+' slider syncs exact field');
await click('[data-study-nudge="1"]');ck((await txt('[data-study-angle]'))==='47°'&&await p.$eval('[data-study-slider]',e=>e.value==='47'),w+' nudge increments both controls');
await click('[data-study-nudge="-1"]');ck((await txt('[data-study-angle]'))==='46°',w+' nudge decrements');await click('[data-study-exact]');await p.keyboard.down('Control');await p.keyboard.press('A');await p.keyboard.up('Control');await p.keyboard.type('72');
ck((await txt('[data-study-angle]'))==='72°'&&await p.$eval('[data-study-slider]',e=>e.value==='72'),w+' actual numeric key input syncs geometry');
for(const invalid of ['','91','-1','45.5']){await set('[data-study-exact]',invalid);ck(await p.$eval('[data-study-status]',e=>e.dataset.error==='true')&&!await p.$('[data-study-figure] svg')&&await p.$eval('[data-study-exact]',e=>e.getAttribute('aria-invalid')==='true'),w+' invalid integer angle '+invalid+' clears stale diagram');}
await click('[data-study-step="45"]');ck(await p.$eval('[data-study-exact]',e=>e.value==='45'&&e.getAttribute('aria-invalid')==='false'),w+' preset valid after error');
for(const [k,v]of [['length',160.25],['width',92.5],['height',125.75]])await set('[data-study-size="'+k+'"]',String(v));
ck((await txt('[data-study-readings]')).includes('1069.53 mm²'),w+' actual updated per-wing area');
const panelPoints=()=>p.$$eval('[data-study-figure] .v112-main',es=>es.map(e=>e.getAttribute('points')));
const originalPoints=await panelPoints();
await click('[data-study-reference]');ck(await p.$('[data-study-reference-outline]')&&await p.$eval('[data-study-reference]',e=>e.getAttribute('aria-pressed')==='true'),w+' ghost reference enabled, actual overlay rendered');
assert.deepEqual(await panelPoints(),originalPoints);checks.push(w+' ghost did not rescale or alter actual panels');
const ghost=()=>p.$eval('[data-study-reference-outline]',e=>e.getAttribute('points')),g0=await ghost();
ck((await txt('[data-study-percent]'))==='70.71%'&&(await txt('[data-study-footprint-mm]')).includes('14823.13 mm²'),w+' projected tube area compared to rectangle');
await click('[data-study-step="90"]');ck(await ghost()===g0&&(await txt('[data-study-percent]'))==='100%',w+' ghost fixed same scale and 90-degree area');
await click('[data-study-step="0"]');ck(await ghost()===g0&&(await txt('[data-study-percent]'))==='0%',w+' flat tube 0% area');
await click('[data-study-step="45"]');await click('[data-study-reference]');ck(!await p.$('[data-study-reference-outline]')&&await p.$eval('[data-study-footprint]',e=>e.hidden),w+' hide reference restores unchanged diagram');
await click('[data-study-reset]');ck(JSON.stringify(await dimensions())===JSON.stringify(originalDimensions)&&await p.$eval('[data-study-exact]',e=>e.value==='45')&&await p.$eval('[data-study-view="oblique"]',e=>e.getAttribute('aria-pressed')==='true'),w+' reset restores input and view, not project');
for(const [k,v]of [['length',160.25],['width',92.5],['height',125.75]])await set('[data-study-size="'+k+'"]',String(v));
await click('[data-study-view="plan"]');await click('[data-study-reference]');
const captureMetrics=async font=>{
 if(font){await p.addStyleTag({content:'.v112-study button,.v112-study input{font-family:'+font+' !important}'});await p.evaluate(()=>document.fonts.ready);}
 const sizes=await p.$$eval('[data-v112-study-dialog] button,[data-v112-study-dialog] input',es=>es.map(e=>({label:e.getAttribute('aria-label')||e.textContent||e.dataset.studySize||e.type,width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height,font:getComputedStyle(e).fontFamily})));
 ck(sizes.every(x=>x.width>=44&&x.height>=44),w+' '+(font||'system')+' all controls >=44×44: '+JSON.stringify(sizes.filter(x=>x.width<44||x.height<44)));
 ck(await p.$$eval('[data-v112-study-dialog],[data-v112-study-dialog] main',es=>es.every(e=>e.scrollWidth<=e.clientWidth+1)),w+' '+(font||'system')+' no horizontal overflow');
 measurements.push({width:w,variant:font||'system',sizes});};
await captureMetrics(null);
await captureMetrics('Arial,sans-serif');
await captureMetrics('monospace');
await p.$eval('[data-v112-study-dialog] main',e=>e.scrollTop=0);
await p.screenshot({path:out+'/'+(w===1440?'desktop':w===390?'mobile':'narrow')+'.png'});
await set('[data-study-size="length"]','35');ck(await p.$eval('[data-study-status]',e=>e.dataset.error==='true')&&!await p.$('[data-study-figure] svg')&&await p.$eval('[data-study-footprint]',e=>e.hidden),w+' impossible geometry clears stale drawing and footprint');await set('[data-study-size="length"]','85');await set('[data-study-size="width"]','110.5');await set('[data-study-size="height"]','130.5');ck((await txt('[data-study-readings]')).includes('1526.28 mm²'),w+' second real asymmetric fixture');
if(touch)await click('[data-study-close]');else await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('[data-v112-study-dialog]'));ck(await p.evaluate(()=>document.activeElement?.hasAttribute('data-v112-study-open')),w+' focus returned');ck(await state()===initial,w+' read-only study never changes project');assert.deepEqual(await p.$$eval('[data-v47-config] .v47-size-grid input',es=>es.map(e=>e.value)),initialConfig);ck((await txt('[data-v107-config-proof]')).includes('生产未通过'),w+' original dimensions & blocked certification remain');
await p.goto('http://127.0.0.1:'+server.address().port+'/box',{waitUntil:'domcontentloaded'});await p.waitForSelector('#templateSelect');await p.select('#templateSelect','auto-lock-bottom');await p.waitForFunction(()=>window.BoxStudioEditor?.getState().structure.template==='auto-lock-bottom');if(touch&&!await visible('[data-v101-topology-status] [data-v112-study-open]'))await click('[data-v94-mobile-panel="left"]');
const beforeProject=await state();await click('[data-v101-topology-status] [data-v112-study-open]');await p.waitForSelector('[data-v112-study-dialog][open]');ck((await txt('[data-study-angle]'))==='45°',w+' opened from current auto-lock project');await click('[data-study-step="90"]');await click('[data-study-close]');ck(await state()===beforeProject,w+' existing project unmodified after exit');ck((await txt('[data-v101-topology-status]')).includes('工程验证未通过'),w+' editor retains original block');
await ctx.close();}
ck(!errors.length,'no browser errors');await writeFile(out+'/checks.json',JSON.stringify({checks,errors,measurements},null,2));console.log('PASS '+checks.length+' desktop/mobile production route assertions');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
