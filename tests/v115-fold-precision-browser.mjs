import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import puppeteer from 'puppeteer-core';
import {createPreviewServer} from '../scripts/local-preview/serve-preview.mjs';

const out='artifacts/v115-fold-precision';await mkdir(out,{recursive:true});
const srv=createPreviewServer(resolve(process.argv[3]||'.'));await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const browser=await puppeteer.launch({headless:true,executablePath:process.argv[2]||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const report={browser:await browser.version(),status:'RUNNING',cases:[]};let page,record;
const save=()=>writeFile(out+'/checks.json',JSON.stringify(report,null,2)),ck=(v,m)=>{assert.ok(v,m);record.checks.push(m);};
const selector=where=>'[data-v78-player="'+where+'"] ',number=where=>selector(where)+'[data-v115-fold-number]',range=where=>selector(where)+'[data-v78-progress]';
const snap=()=>page.evaluate(async()=>{
 const s=window.BoxStudioEditor.getState(),{dielineDocumentFromStateV38}=await import('/src/dielineCadV38.js'),{buildDielineSvgV38,buildDielinePdfV38,buildDxfV38}=await import('/src/productionExportV38.js'),doc=dielineDocumentFromStateV38(s);
 const hash=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',typeof v==='string'?new TextEncoder().encode(v):v))).map(x=>x.toString(16).padStart(2,'0')).join('');
 return{structure:s.structure,elements:s.elements,variables:s.variables,history:window.BoxStudioEditor.getHistory().index,hashes:await Promise.all([hash(buildDielineSvgV38(doc)),hash(buildDielinePdfV38(doc)),hash(buildDxfV38(doc))])};
});
const closeTo=(a,b)=>Math.abs(Number(a)-b)<1e-8;
async function hit(sel){
 await page.waitForSelector(sel,{visible:true});
 await page.$eval(sel,e=>e.scrollIntoView({block:'center',inline:'nearest'}));
 if(record.width===390)await page.tap(sel);else await page.click(sel);
}
async function fill(where,value){
 const s=number(where);await hit(s);await page.keyboard.down('Control');await page.keyboard.press('a');await page.keyboard.up('Control');await page.keyboard.press('Backspace');if(value!=='')await page.type(s,value);
}
async function waitPose(where,value){
 await page.waitForFunction(async({where,value})=>{
  const {physicalDebugV79,livePhysicalContextV110}=await import('/src/studioLightingV74.js'),d=physicalDebugV79(),base='[data-v78-player="'+where+'"] ',c=document.querySelector(where==='sidebar'?'[data-v58-mini3d-host] canvas':'#threeCanvas canvas'),near=n=>(typeof n==='number'||(typeof n==='string'&&n.trim()!==''))&&Number.isFinite(Number(n))&&Math.abs(Number(n)-value)<1e-8;
  return livePhysicalContextV110()&&c?.dataset.renderer==='physical-webgl'&&near(c.dataset.fold)&&near(d?.progress)&&near(window.BoxStudioEditor.getState().foldProgress)&&near(document.querySelector(base+'[data-v78-progress]')?.value)&&near(document.querySelector(base+'[data-v115-fold-number]')?.value);
 },{timeout:75000},{where,value});
 ck(true,where+' actual model/range/numeric/physical canvas all '+value+'%');
}
async function measure(where){
 await page.waitForSelector(number(where),{visible:true});
 await page.$eval(number(where),e=>e.scrollIntoView({block:'center'}));await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const m=await page.$eval(number(where),e=>{const r=e.getBoundingClientRect(),s=e.closest('[data-v78-player]'),range=s.querySelector('[data-v78-progress]').getBoundingClientRect(),p=s.querySelector('[data-v78-play]').getBoundingClientRect();return{width:r.width,height:r.height,rangeWidth:range.width,rangeHeight:range.height,playWidth:p.width,playHeight:p.height,visible:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e,overflow:document.documentElement.scrollWidth>innerWidth+1};});
 record.measurements[where]=m;
 ck(m.visible&&!m.overflow,where+' precise field reachable, no horizontal overflow');
 ck(m.rangeWidth>140,where+' slider retains meaningful width');
 if(record.width===390)ck(m.width>=44&&m.height>=44&&m.playWidth>=44&&m.playHeight>=44&&m.rangeHeight>=44,where+' mobile ≥44px targets incl slider');
}
try{
 for(const [width,height] of [[1440,960],[390,844]]){
  const context=await browser.createBrowserContext();page=await context.newPage();record={width,height,checks:[],errors:[],measurements:{}};report.cases.push(record);const c=record;page.on('pageerror',e=>c.errors.push(e.message));page.setDefaultTimeout(75000);
  await page.setViewport({width,height,isMobile:width===390,hasTouch:width===390,deviceScaleFactor:1});await page.goto('http://127.0.0.1:'+srv.address().port+'/box');
  await page.waitForFunction(()=>window.BoxStudioEditor&&window.BoxStudioV80);
  await page.evaluate(async()=>{const{createArtworkProjectV71}=await import('/src/designTemplatesV71.js');const s=createArtworkProjectV71(window.BoxStudioEditor.getState(),'series-v80-3-2',{templateId:'straight-tuck-end'});s.foldProgress=35;window.BoxStudioEditor.commitState(s);window.BoxStudioEditor.setFoldViewProgress(35);window.BoxStudioEditor.navigate('editor','Structure');});
  if(width===390){const t='[data-v94-mobile-panel=preview]';await page.waitForSelector(t,{visible:true});if(await page.$eval(t,e=>e.getAttribute('aria-pressed')!=='true'))await hit(t);await page.waitForFunction(()=>document.querySelector('[data-v83-pane=preview]')?.dataset.v83Open==='true');}
  await waitPose('sidebar',35);const original=await snap();
  await measure('sidebar');
  await fill('sidebar','37.4');ck(await page.evaluate(()=>window.BoxStudioEditor.getState().foldProgress===35),'valid draft does not auto-change preview');await page.keyboard.press('Enter');await waitPose('sidebar',37.4);
  await page.screenshot({path:out+'/sidebar-'+width+'.png'});
  for(const invalid of ['100.1','-1','12.34','']){
   await fill('sidebar',invalid);await page.keyboard.press('Enter');
   ck(await page.$eval(number('sidebar'),e=>e.getAttribute('aria-invalid')==='true'),'invalid '+JSON.stringify(invalid)+' rejected');
   ck(closeTo(await page.evaluate(()=>window.BoxStudioEditor.getState().foldProgress),37.4),'invalid leaves pose untouched');
   await page.keyboard.press('Escape');await waitPose('sidebar',37.4);
  }
  await fill('sidebar','62.5');await page.keyboard.press('Tab');await waitPose('sidebar',62.5);
  await fill('sidebar','101');await page.keyboard.press('Tab');await waitPose('sidebar',62.5);ck(await page.$eval(selector('sidebar')+'[data-v115-fold-status]',e=>!e.hidden&&e.textContent.includes('保留')),'invalid blur restores original with explicit message');
  await page.focus(range('sidebar'));await page.keyboard.press('Home');await waitPose('sidebar',0);await page.keyboard.press('ArrowRight');await waitPose('sidebar',.1);await page.keyboard.press('End');await waitPose('sidebar',100);
  await fill('sidebar','37.4');await page.keyboard.press('Enter');await waitPose('sidebar',37.4);
  assert.deepEqual(await snap(),original);ck(true,'sidebar edit preserves document/history/native three structural SHA');
  await hit('[data-v58-open3d]');await waitPose('stage',37.4);await measure('stage');
  await fill('stage','42.7');await page.keyboard.press('Enter');await waitPose('stage',42.7);await page.screenshot({path:out+'/stage-'+width+'.png'});
  await hit(selector('stage')+'[data-v78-stage="0"]');await waitPose('stage',0);
  await page.select(selector('stage')+'[data-v78-duration]','12000');await hit(selector('stage')+'[data-v78-play]');
  await page.waitForFunction(()=>{const p=window.BoxStudioV78.getPlayer().getState();return p.running&&p.progress>0&&p.progress<95;});
  await hit(number('stage'));ck(await page.evaluate(()=>!window.BoxStudioV78.getPlayer().getState().running),'focus pauses playback before editing');
  const stopped=await page.evaluate(()=>window.BoxStudioV78.getPlayer().getState().progress);
  ck(Number.isFinite(stopped)&&stopped>0&&stopped<100,'focus stops at a real intermediate pose, not the playback endpoint');
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const paused=await page.evaluate(async()=>{const {physicalDebugV79,livePhysicalContextV110}=await import('/src/studioLightingV74.js'),d=physicalDebugV79(),c=document.querySelector('#threeCanvas canvas');return{clock:window.BoxStudioV78.getPlayer().getState().progress,model:window.BoxStudioEditor.getState().foldProgress,physical:d?.progress,canvas:c?.dataset.fold,renderer:c?.dataset.renderer,live:livePhysicalContextV110()};});
  ck(paused.live&&paused.renderer==='physical-webgl'&&[paused.clock,paused.model,paused.physical,paused.canvas].every(n=>n!==''&&n!==undefined&&n!==null&&closeTo(n,stopped)),'real paused clock, model, canvas and live world pose remain stable');
  await fill('stage','37.4');await page.keyboard.press('Enter');await waitPose('stage',37.4);
  const author=await page.$('[data-v50-sequence]');
  if(author){await page.$eval('[data-v50-sequence]',e=>{e.checked=true;e.dispatchEvent(new Event('change',{bubbles:true}));});await page.waitForFunction(()=>document.querySelector('[data-v78-player=stage]')?.dataset.v94Sequence==='true');ck(await page.$eval(number('stage'),e=>e.value===''&&e.placeholder==='—'),'advanced sequence does not display false common progress');await fill('stage','37.4');await page.keyboard.press('Enter');await waitPose('stage',37.4);ck(await page.$eval(selector('stage').trim(),e=>e.dataset.v94Sequence==='false'),'precise input returns to actual common fold');}
  assert.deepEqual(await snap(),original);ck(true,'stage edit preserves document/history/native three structural SHA');
  record.nativeHashes=original.hashes;assert.deepEqual(record.errors,[]);await save();console.log('PASS '+width+' '+record.checks.length+' actual precision checks',JSON.stringify(record.measurements));await context.close();page=null;
 }
 report.status='PASS';await save();
}catch(e){report.status='FAIL';report.failure={message:e.message,stack:e.stack};if(page)await page.screenshot({path:out+'/failure-'+record.width+'.png'}).catch(()=>{});await save();throw e;}finally{await browser.close();srv.closeAllConnections();await new Promise(r=>srv.close(r));}
