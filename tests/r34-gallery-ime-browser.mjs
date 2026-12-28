import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import puppeteer from 'puppeteer-core';
import {createPreviewServer} from '../scripts/local-preview/serve-preview.mjs';
const out=resolve('artifacts/r34-gallery-ime');await mkdir(out,{recursive:true});
const report={checks:[],events:[],errors:[]};
const ck=(ok,label)=>{assert.ok(ok,label);report.checks.push(label);console.log('CHECK',label)};
const server=createPreviewServer(resolve(process.argv[3]||'dist'));await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await puppeteer.launch({executablePath:process.argv[2],headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
report.browser=await browser.version();
try {
 for (const w of [1440,390]) {
  const c=await browser.createBrowserContext(),p=await c.newPage();p.on('pageerror',e=>report.errors.push(e.message));p.setDefaultTimeout(45000);
  await p.setViewport({width:w,height:w===1440?960:844,hasTouch:w!==1440,isMobile:w!==1440});await p.goto('http://127.0.0.1:'+server.address().port+'/box',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.BoxStudioEditor&&window.BoxStudioV77);
  const click=async s=>{const h=await p.waitForSelector(s,{visible:true});await h.scrollIntoView();w===1440?await h.click():await h.tap();await h.dispose()};
  await click('[data-v66-library]');await p.waitForSelector('[data-v114-cat-count]');
  const prior=await p.evaluate(()=>JSON.stringify(window.BoxStudioEditor.getState()));
  await click('[data-v107-view="2d"]');await click('[data-v107-fav="fefco-0427"]');await click('[data-compare-pin="fefco-0427"]');await click('[data-v47-cat="mailer"]');
  await click('[data-v47-search]');await p.keyboard.sendCharacter('Mailer ');
  const state=()=>p.evaluate(()=>{const field=document.querySelector('[data-v47-search]');return {value:field.value,focus:document.activeElement===field,rows:[...document.querySelectorAll('[data-v107-model]')].map(e=>e.dataset.v107Model),count:document.querySelector('[data-v107-count]').textContent,counts:[...document.querySelectorAll('[data-v114-cat-count]')].map(e=>e.textContent),mutations:window.__imeMutations||0,events:window.__imeEvents||[]}});
  const start=await state();ck(start.rows.length>0&&start.focus,w+' committed prefix has results');
  await p.evaluate(()=>{window.__imeMutations=0;window.__imeEvents=[];const field=document.querySelector('[data-v47-search]');for(const name of ['compositionstart','compositionupdate','compositionend','input','keydown'])field.addEventListener(name,e=>window.__imeEvents.push({name,value:field.value,data:e.data??null,key:e.key??null,composing:e.isComposing??null,prevented:e.defaultPrevented,trusted:e.isTrusted}));new MutationObserver(records=>window.__imeMutations+=records.filter(r=>r.type==='childList').length).observe(document.querySelector('[data-v47-grid]'),{childList:true})});
  const cdp=await p.createCDPSession();
  const compose=text=>cdp.send('Input.imeSetComposition',{text,selectionStart:text.length,selectionEnd:text.length});
  const wait=()=>new Promise(r=>setTimeout(r,100));
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  await compose('wa');await wait();let now=await state();report.events.push({w,stage:'interim1',...now});ck(now.value==='Mailer wa'&&same(now.rows,start.rows)&&same(now.counts,start.counts)&&now.count===start.count&&now.mutations===0,w+' native composition keeps committed results and live counts');
  await compose('waleng');await wait();now=await state();report.events.push({w,stage:'interim2',...now});ck(now.value==='Mailer waleng'&&same(now.rows,start.rows)&&now.mutations===0,w+' multiple candidate updates avoid DOM churn');
  await p.screenshot({path:out+'/composing-'+w+'.png'});
  // Native browser candidate commit. Input.insertText replaces the active composition.
  await cdp.send('Input.insertText',{text:'瓦楞'});await p.waitForFunction(()=>document.querySelectorAll('[data-v107-model]').length===3,{timeout:15000});await wait();now=await state();report.events.push({w,stage:'commit',...now});ck(now.value==='Mailer 瓦楞'&&now.rows.join()==='mailer-150010,fefco-0427,roll-lock-mailer'&&now.mutations===1,w+' native commit updates matching model IDs once');
  const committed=now;
  await compose('zz');await wait();
  // CDP composition cancellation represents IME-owned Escape. Dispatch a keyboard event
  // with composing state to check app does not prevent default (not claiming OS popup).
  await p.evaluate(()=>{const field=document.querySelector('[data-v47-search]');const e=new KeyboardEvent('keydown',{key:'Escape',isComposing:true,bubbles:true,cancelable:true});field.dispatchEvent(e);window.__imeEscapePrevented=e.defaultPrevented;});
  ck(await p.evaluate(()=>window.__imeEscapePrevented===false),w+' app leaves composing Escape to IME');
  await compose('');await wait();now=await state();report.events.push({w,stage:'cancel',...now});ck(now.value===committed.value&&same(now.rows,committed.rows)&&now.mutations===committed.mutations&&now.focus,w+' native cancellation restores committed value without redraw');
  await p.evaluate(()=>{const f=document.querySelector('[data-v47-search]');const e=new KeyboardEvent('keydown',{key:'Escape',keyCode:229,bubbles:true,cancelable:true});f.dispatchEvent(e);window.__imeFallbackPrevented=e.defaultPrevented});ck(await p.evaluate(()=>!window.__imeFallbackPrevented),w+' IME 229 ordering fallback does not intercept Escape');
  await p.keyboard.press('Escape');await wait();now=await state();ck(now.value===''&&now.focus&&now.rows.length>=3&&now.mutations===committed.mutations+1,w+' ordinary Escape clears only query');
  ck(await p.$eval('[data-v47-cat="mailer"]',e=>e.getAttribute('aria-pressed')==='true')&&await p.$eval('[data-v107-fav="fefco-0427"]',e=>e.getAttribute('aria-pressed')==='true')&&await p.$eval('[data-compare-pin="fefco-0427"]',e=>e.getAttribute('aria-pressed')==='true')&&await p.$eval('[data-v107-view="2d"]',e=>e.getAttribute('aria-pressed')==='true'),w+' existing category favorite comparison and visual mode preserved');
  await p.keyboard.sendCharacter('ＦＥＦＣＯ－０４２７');await wait();now=await state();ck(now.rows.join()==='fefco-0427',w+' ordinary fullwidth committed search still works');
  ck(now.events.some(e=>e.name==='compositionstart'&&e.trusted)&&now.events.some(e=>e.name==='compositionend')&&now.events.some(e=>e.name==='input'&&e.composing===true&&e.trusted),w+' browser emitted composition lifecycle with trusted start and interim input');
  ck(prior===await p.evaluate(()=>JSON.stringify(window.BoxStudioEditor.getState())),w+' gallery search did not mutate carton project');await p.screenshot({path:out+'/committed-'+w+'.png'});await c.close();
 }
 ck(report.errors.length===0,'No runtime errors');
}finally {await writeFile(out+'/browser.json',JSON.stringify(report,null,2));await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
