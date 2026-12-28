import assert from'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';import {resolve} from 'node:path';import puppeteer from 'puppeteer-core';import {createPreviewServer} from '../scripts/local-preview/serve-preview.mjs';
const chrome=process.argv[2],root=resolve(process.argv[3]||'dist'),out=resolve('artifacts/v113-sheet-grid');await mkdir(out,{recursive:true});
const server=createPreviewServer(root);await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const browser=await puppeteer.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const checks=[],errors=[],ck=(v,m)=>{assert.ok(v,m);checks.push(m);console.log('CHECK',m)};
try{for(const w of [1440,390,320]){
 const context=await browser.createBrowserContext(),p=await context.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));await p.setViewport({width:w,height:w===1440?960:844,isMobile:w<700,hasTouch:w<700,deviceScaleFactor:1});await p.goto(base+'/box',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.BoxStudioV81);
 const visible=async sel=>p.$eval(sel,e=>!!e.getBoundingClientRect().height).catch(()=>false);
 const click=async sel=>{const h=await p.waitForSelector(sel,{visible:true});await h.scrollIntoView();if(w<700)await h.tap();else await h.click();await h.dispose()};
 const set=async(sel,val)=>{await p.$eval(sel,(e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}))},val)};
 const state=()=>p.evaluate(()=>JSON.stringify(window.BoxStudioEditor.getState()));
 if(await visible('[data-v66-library]'))await click('[data-v66-library]');else{if(!await visible('[data-library]'))await click('[data-v94-mobile-panel="left"]');await click('[data-library]');}
 await p.waitForSelector('[data-v107-model="glued-tray"]');const old=await state();for(const id of ['glued-tray','double-wall-tray','auto-lock-bottom'])await click('[data-compare-pin="'+id+'"]');
 await click('[data-compare-open]');await p.waitForSelector('.v111-comparison[open]');await click('[data-compare-remove="auto-lock-bottom"]');
 for(const [key,val] of Object.entries({length:240.5,width:160.25,height:50.75,sheetW:670,sheetH:820,margin:10}))await set('[data-compare-field="'+key+'"]',val);
 await click('[data-v112-grid-enabled]');await set('[data-v112-grid-gap]',5);await set('[data-v112-grid-quantity]',1001);
 const row='[data-compare-row="glued-tray"]',row2='[data-compare-row="double-wall-tray"]';
 ck(await p.$eval(row+' [data-v112-grid-result]',e=>e.dataset.v112GridResult==='2'),w+' direct grid 2 pages');
 await click('[data-compare-rotate]');
 const output=await p.$eval(row+' [data-v112-grid-result]',e=>({count:e.dataset.v112GridResult,text:e.innerText,rects:[...e.querySelectorAll('.v112-grid-cell')].map(q=>['x','y','width','height'].map(k=>Number(q.getAttribute(k))))}));
 ck(output.count==='4'&&output.text.includes('251')&&output.text.includes('末张余 3')&&output.text.includes('90°'),w+' 4 pages, 251 sheets, 3 extras');
 ck(output.rects.length===4&&output.rects.every(([x,y,a,b])=>a===297.75&&b===378&&x>=-325&&y>=-400&&x+a<=325&&y+b<=400),w+' actual drawn rectangles retained physical page size');
 ck(await p.$eval(row2+' [data-v112-grid-result]',e=>e.dataset.v112GridResult==='1'&&e.innerText.includes('1,001')),w+' second candidate 1,001 sheets');
 ck(await p.$eval(row+' [data-compare-fit]',e=>e.innerText.includes('原方向')),w+' old one-page fit orientation stays in place');
 ck(await p.evaluate(()=>{const d=document.querySelector('.v111-comparison');return d.scrollWidth<=d.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1}),w+' no horizontal overflow');
 if(w<700)ck(await p.$$eval('.v112-grid-settings input[type=number],.v112-grid-switch',es=>es.every(e=>e.getBoundingClientRect().height>=44)),w+' touch settings min44');
 await set('[data-v112-grid-quantity]',0);ck(await p.$eval('[data-v112-grid-error]',e=>e.innerText.includes('计划数量'))&&await p.$$eval('[data-v112-grid-result]',es=>es.length)===0&&await visible(row+' [data-compare-use]'),w+' invalid estimate cleared but valid single choice not disabled');
 await set('[data-v112-grid-quantity]',1001);await p.$eval(row,e=>e.scrollIntoView({block:'center'}));await p.screenshot({path:out+'/sheet-grid-'+w+'.png'});await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('.v111-comparison'));ck((await state())===old,w+' no project mutation');await context.close();
}
ck(errors.length===0,'no uncaught page errors');await writeFile(out+'/browser.json',JSON.stringify({checks,errors},null,2));console.log('PASS R32 browser',checks.length)
}finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r))}
