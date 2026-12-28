// Run the original historical pages with a real clock. Chromium --dump-dom
// virtual-time may end on the navigation V60 intentionally performs mid-test.
// Both original pages' complete assertions still run; a missing sentinel fails.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import puppeteer from 'puppeteer-core';
import {createPreviewServer} from '../scripts/local-preview/serve-preview.mjs';
const version=process.argv[2];assert.ok(['60','61'].includes(version),'Select legacy artwork test 60 or 61');
const executablePath=process.argv[3]||'/usr/bin/chromium',out=resolve('artifacts/v114-receiver-legacy/v'+version);
await mkdir(out,{recursive:true});const server=createPreviewServer(resolve('.'));await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await puppeteer.launch({executablePath,headless:true,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--disable-background-networking','--no-first-run']});
const results=[];
try{
 for(const [w,h]of [[1280,900],[390,844]]){
  const context=await browser.createBrowserContext(),page=await context.newPage(),errors=[],consoleErrors=[];
  page.on('pageerror',e=>errors.push(String(e.message)));page.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text());});
  await page.setViewport({width:w,height:h,isMobile:w===390,hasTouch:w===390});
  await page.goto('http://127.0.0.1:'+server.address().port+'/tests/v'+version+'-browser-e2e.html');
  try{
   await page.waitForFunction(()=>document.body?.dataset.pass||document.body?.dataset.fail,{timeout:120000});
   const signal=await page.evaluate(()=>({pass:document.body.dataset.pass,fail:document.body.dataset.fail,width:window.innerWidth,docWidth:document.documentElement.scrollWidth}));
   assert.ok(signal.pass?.startsWith('PASS V0.'+version),signal.fail||'Missing real historical browser pass marker');
   assert.ok(signal.pass.includes('mobile='+String(w===390)),signal.pass);assert.equal(signal.width,w);
   assert.equal(errors.length,0,errors.join('\n'));results.push({viewport:w,signal,errors});console.log(signal.pass);
   await page.screenshot({path:out+'/'+w+'.png'});
  }catch(err){console.error('Legacy page failure',version,w,errors,consoleErrors.slice(-10));await page.screenshot({path:out+'/'+w+'-failure.png'}).catch(()=>{});throw err;}finally{await context.close();}
 }
 await writeFile(out+'/results.json',JSON.stringify({status:'PASS',results},null,2));
}finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
