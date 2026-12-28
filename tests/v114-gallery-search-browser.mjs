import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import puppeteer from 'puppeteer-core';
import {createPreviewServer} from '../scripts/local-preview/serve-preview.mjs';
const out=resolve('artifacts/v114-gallery-search');await mkdir(out,{recursive:true});const checks=[],errors=[],screens=[];
const ck=(v,m)=>{assert.ok(v,m);checks.push(m);console.log('CHECK',m);};
const server=createPreviewServer(resolve(process.argv[3]||'dist'));await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const browser=await puppeteer.launch({executablePath:process.argv[2],headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
for(const w of [1440,390,320]){
 const c=await browser.createBrowserContext(),p=await c.newPage();p.setDefaultTimeout(45000);p.on('pageerror',e=>errors.push(e.message));await p.setViewport({width:w,height:w===1440?960:844,hasTouch:w!==1440,isMobile:w!==1440});await p.goto(base+'/box',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.BoxStudioEditor&&window.BoxStudioV77);
 const click=async s=>{await p.waitForSelector(s,{visible:true});const h=await p.$(s);await h.scrollIntoView();w===1440?await h.click():await h.tap();await h.dispose();};
 const rows=()=>p.$$eval('[data-v107-model]',es=>es.map(e=>e.dataset.v107Model));
 const enter=async v=>{await click('[data-v47-search]');await p.keyboard.down('Control');await p.keyboard.press('A');await p.keyboard.up('Control');await p.keyboard.sendCharacter(v);};
 const count=sel=>p.$eval('[data-v47-cat="'+sel+'"] [data-v114-cat-count]',e=>Number(e.textContent));
 const lib=await p.$('[data-v66-library]');if(lib&&await lib.boundingBox())await click('[data-v66-library]');else await p.evaluate(()=>window.BoxStudioEditor.navigate('templates'));
 await p.waitForSelector('[data-v114-cat-count]');await p.waitForFunction(()=>document.querySelector('link[data-v114-gallery-css]')?.sheet);
 const before=await p.evaluate(()=>JSON.stringify(window.BoxStudioEditor.getState()));
 ck((await rows()).length===39&&await count('all')===39,w+' all actionable model count');
 ck(await p.$$eval('[data-v47-cat]',es=>es.every(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44;})),w+' category touch targets at least 44x44');
 await click('[data-v107-view="2d"]');await click('[data-v107-fav="fefco-0427"]');await click('[data-compare-pin="fefco-0427"]');
 await enter('ＦＥＦＣＯ－０４２７');ck((await rows()).join()==='fefco-0427'&&await count('all')===1&&await count('mailer')===1&&await count('tray')===0,w+' real mixed-width matching and conditional counts');
 ck(await p.$eval('[data-v114-clear-search]',e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44;}),w+' clear search target');
 await click('[data-v47-cat="tray"]');ck((await rows()).length===0&&await p.$eval('[data-v47-cat="tray"]',e=>e.getAttribute('aria-pressed')==='true')&&await p.$('[data-v114-empty-reset]'),w+' incompatible category explicit empty state');
 await click('[data-v114-clear-search]');ck(await count('all')===39&&(await rows()).length===await count('tray')&&await p.$eval('[data-v47-search]',e=>e.value===''&&document.activeElement===e),w+' clearing search preserves category and restores keyboard focus');
 await click('[data-v114-reset-filters]');ck((await rows()).length===39&&await p.$eval('[data-v47-cat="all"]',e=>e.getAttribute('aria-pressed')==='true')&&await p.$eval('[data-v114-reset-filters]',e=>e.disabled),w+' clear filters restores all 39');
 ck(await p.$eval('[data-v107-fav="fefco-0427"]',e=>e.getAttribute('aria-pressed')==='true')&&await p.$eval('[data-compare-pin="fefco-0427"]',e=>e.getAttribute('aria-pressed')==='true')&&await p.$eval('[data-v107-view="2d"]',e=>e.getAttribute('aria-pressed')==='true'),w+' favorites, comparison, and preview preserved');
 await enter('不存在 xyz');ck((await rows()).length===0&&await p.$eval('[data-v114-empty-reset]',e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44;}),w+' zero result actionable clear');
 await p.screenshot({path:out+'/empty-'+w+'.png'});screens.push('empty-'+w+'.png');await click('[data-v114-empty-reset]');
 await enter('Mailer 瓦楞');ck((await rows()).join()==='mailer-150010,fefco-0427,roll-lock-mailer'&&await count('all')===3,w+' multiword bilingual actual three results');
 await p.select('[data-v107-material]','paperboard');ck((await rows()).length===0&&await count('all')===0,w+' material intersection truthful zero');
 await click('[data-v114-reset-filters]');await enter('FEFCO0427');await p.keyboard.press('Escape');ck((await rows()).length===39&&await p.$eval('[data-v47-search]',e=>!e.value),w+' Escape clears search only');
 await enter('FEFCO 0427');ck(await p.$eval('body',e=>e.scrollWidth<=innerWidth+2)&&await p.$eval('[data-v114-reset-filters]',e=>{const r=e.getBoundingClientRect();return r.height>=44&&r.left>=0&&r.right<=innerWidth+1;}),w+' no document overflow or clipped reset');
 await p.screenshot({path:out+'/search-'+w+'.png'});screens.push('search-'+w+'.png');ck(before===await p.evaluate(()=>JSON.stringify(window.BoxStudioEditor.getState())),w+' filtering does not mutate project');
 await click('[data-v47-template="fefco-0427"]');await p.waitForSelector('[data-v107-config-2d] svg');ck(await p.$eval('[data-v107-config-2d] svg',e=>e.querySelectorAll('[data-edge-id]').length>40),w+' result opens real native configured dieline');await c.close();
}
ck(!errors.length,'No uncaught app errors');await writeFile(out+'/browser.json',JSON.stringify({checks,errors,screens},null,2));console.log('PASS R33 search browser',checks.length);
}finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
