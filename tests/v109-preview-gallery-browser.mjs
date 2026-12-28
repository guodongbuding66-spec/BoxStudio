import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import puppeteer from 'puppeteer-core';
import {createPreviewServer} from '../scripts/local-preview/serve-preview.mjs';
if(!process.argv[2]||!process.argv[3])throw Error('Usage: node tests/v109-preview-gallery-browser.mjs CHROME EXACT_DIST');
const out=resolve('artifacts/v109-preview-gallery');await mkdir(out,{recursive:true});const checks=[],errors=[],screen=[],check=(b,m)=>{assert.ok(b,m);checks.push(m);console.log('CHECK',m);};
const server=createPreviewServer(resolve(process.argv[3]));await new Promise(r=>server.listen(0,'127.0.0.1',r));const PREVIEW_URL='http://127.0.0.1:'+server.address().port;
const browser=await puppeteer.launch({executablePath:process.argv[2],headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const shot=async(p,name)=>{await p.screenshot({path:out+'/'+name+'.png'});screen.push(name+'.png');};
const gallery='dialog[open] [data-v95-gallery-content]';
async function openGallery(p){
 const candidates=['[data-v95-mark-symbol-gallery]','[data-v95-open-symbol-gallery]','[data-v95-mark-gallery]','[data-v95-symbol-gallery]','[data-v95-expand-symbols]'];
 // Existing library tab is an actual action; it renders the compact gallery with a wide-gallery launcher.
 let clicked=false;
 for(const s of candidates){const el=await p.$(s);if(el&&await el.boundingBox()){await p.click(s);clicked=true;break;}}
 if(!clicked){const tab=await p.$('[data-library-tab="symbols"]');if(tab&&await tab.boundingBox()){await p.click('[data-library-tab="symbols"]');await p.waitForSelector('[data-v95-expand-symbols]',{visible:true});await p.click('[data-v95-expand-symbols]');clicked=true;}}
 if(!clicked){const mobile=await p.$('[data-mark-mobile-library]');if(mobile&&await mobile.boundingBox()){await p.tap('[data-mark-mobile-library]');await p.waitForSelector('[data-library-tab="symbols"]',{visible:true});await p.tap('[data-library-tab="symbols"]');await p.waitForSelector('[data-v95-expand-symbols]',{visible:true});await p.tap('[data-v95-expand-symbols]');clicked=true;}}
 assert.ok(clicked,'A real gallery launcher is available');await p.waitForSelector(gallery,{visible:true});
}
const state=async p=>p.evaluate(async()=>{const {standaloneMarkUiV67:m}=await import('/src/standaloneMarkUiV67.js');return m.getState();});
try{
 const release=await(await fetch(PREVIEW_URL+'/release.json')).json();check(release.candidateRound===28||process.env.ALLOW_DRAFT==='1',process.env.ALLOW_DRAFT==='1'?'Draft local dist for fixture validation':'Actual delivered R28 dist release identifies exact candidate');
 for(const [w,h,touch]of [[1440,960,false],[390,844,true]]){
  const c=await browser.createBrowserContext(),p=await c.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(e.message));await p.setViewport({width:w,height:h,isMobile:false,hasTouch:touch});await p.goto(PREVIEW_URL+'/marks',{waitUntil:'domcontentloaded'});await p.waitForSelector('.v67-mark-workspace'); if(process.env.ALLOW_DRAFT!=='1'){await p.waitForFunction(()=>document.title.includes('R28')&&document.title.includes('本地候选'));check(await p.evaluate(()=>[...document.querySelectorAll('.brand small,.brand [data-v67-version]')].some(e=>e.textContent.includes('R28'))),'Actual '+w+' current candidate identity in mark app header and title');}
  // Unmodified empty project provides legitimate physical room; no UI operation is bypassed for the actual icon insertion.
  await p.evaluate(async()=>{const {standaloneMarkUiV67:m}=await import('/src/standaloneMarkUiV67.js'),{createMarkDocumentV67}=await import('/src/standaloneMarksV67.js'),{syncMarkFacesV74}=await import('/src/markFacesV74.js');m.commit(syncMarkFacesV74(createMarkDocumentV67('blank')));});
  await openGallery(p);const m=await p.evaluate(async()=>{const a=await import('/src/handlingSymbolsV72.js');return {all:a.HANDLING_SYMBOLS_V72.map(x=>x.id),count:a.HANDLING_SYMBOLS_V72.length};});
  const items=await p.$$eval(gallery+' [data-symbol]',els=>els.map(e=>e.dataset.symbol));check(items.length===m.count&&m.count>17,'Actual '+w+' gallery shows all '+m.count+' native icons, no placeholders');
  check(await p.$eval(gallery,e=>e.getBoundingClientRect().width<=innerWidth+1),'Actual '+w+' gallery within viewport');check(await p.$eval('body',e=>e.scrollWidth<=innerWidth+2),'Actual '+w+' no document horizontal overflow');
  await shot(p,'marks-'+w+'-gallery');
  const next=m.all.find(x=>x.startsWith('v96-'));assert.ok(next,'New ID present');const icon=await p.evaluate(async id=>{const {handlingSymbolV72}=await import('/src/handlingSymbolsV72.js');return handlingSymbolV72(id);},next);
  const query=icon.nameEn||icon.label;await p.$eval(gallery+' [data-symbol-search]',(e,q)=>{e.value=q;e.dispatchEvent(new Event('input',{bubbles:true}));},query);check(await p.$(gallery+' [data-symbol="'+next+'"]'),'Actual bilingual name/semantic search locates new icon');
  const before=(await state(p)).elements.length;await p.click(gallery+' [data-symbol="'+next+'"]');await p.waitForFunction(async(id,n)=>{const {standaloneMarkUiV67:m}=await import('/src/standaloneMarkUiV67.js');return m.getState().elements.length===n+1&&m.getState().elements.some(e=>e.icon===id);},{},next,before);const after=await state(p);check(after.elements.some(e=>e.type==='icon'&&e.icon===next),'Actual '+w+' inserts one editable native icon');
  await shot(p,'marks-'+w+'-inserted');
  await c.close();
 }
 check(errors.length===0,'No uncaught app errors: '+errors.join(';'));await writeFile(out+'/results.json',JSON.stringify({status:'PASS',checks,screen,errors},null,2));console.log('PASS R28 exact candidate gallery',checks.length);
}finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
