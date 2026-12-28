import assert from 'node:assert/strict';
import {createServer} from 'node:http';import {createReadStream} from 'node:fs';
import {mkdir,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {resolve,extname} from 'node:path';import {tmpdir} from 'node:os';import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import puppeteer from 'puppeteer-core';
import {nativeDownloadsV74} from './native-download-v74.mjs';
import {inspectProjectPackageV81} from '../src/projectPackageV81.js';
const root=resolve(process.argv[3]||'.'),out=resolve('artifacts/v99-standalone-native-rotation/browser'),model=resolve('artifacts/v99-standalone-native-rotation/model');
await mkdir(out,{recursive:true});const temp=await mkdtemp(resolve(tmpdir(),'bs-v99-rotation-native-'));
const server=createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname,file=resolve(root,'.'+(['/','/box','/marks'].includes(p)?'/index.html':p));if(!file.startsWith(root+'/'))return res.writeHead(403).end();res.setHeader('Content-Type',({'.mjs':'text/javascript','.wasm':'application/wasm','.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'}[extname(file)]||'application/octet-stream'));createReadStream(file).on('error',()=>res.writeHead(404).end()).pipe(res);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
const checks=[],errors=[],check=(ok,name)=>{assert.ok(ok,name);checks.push(name);console.log('CHECK',name);},sha=b=>createHash('sha256').update(b).digest('hex');
const fixture=(await inspectProjectPackageV81(await (await import('node:fs/promises')).readFile(model+'/project.zip'))).state;
const browser=await puppeteer.launch({executablePath:process.argv[2]||'/tmp/boxstudio-browser/chrome-headless-shell-linux64/chrome-headless-shell',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let p,native;
const open=async(viewport)=>{const ctx=await browser.createBrowserContext(),page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(60000);await page.setViewport(viewport);await page.goto(url+'/marks',{waitUntil:'domcontentloaded'});await page.waitForSelector('.v67-mark-workspace');return{ctx,page};};
const state=page=>page.evaluate(async()=> (await import('/src/standaloneMarkUiV67.js')).standaloneMarkUiV67.getState());
const restore=async(page,file)=>{await page.locator('[data-v66-projects]').click();await page.locator('[data-v81-package]').click();await page.waitForSelector('[data-v81-project-package][open]');await(await page.$('[data-v81-file]')).uploadFile(file);await page.waitForSelector('[data-v81-open]:not([disabled])');check((await page.$eval('[data-v81-status]',e=>e.textContent)).includes('完整性检查通过'),'Actual private-local project ZIP digest and schema pass');await page.locator('[data-v81-open]').click();await page.waitForFunction(()=>document.querySelector('[data-v81-status]')?.textContent.includes('已恢复'));await page.locator('[data-v81-project-package] [data-close]').click();};
const ready=async(page,id,r)=>{await page.waitForFunction((id,r)=>{const el=document.querySelector('[data-mark-board] [data-mark-object="'+id+'"]');return el?.getAttribute('transform')?.includes('rotate('+r+' ')&&el.querySelectorAll('path[data-font-v74]').length>=3&&!el.querySelector('text');},{},id,r);};
try{
 const initial=await open({width:1440,height:960});p=initial.page;native=await nativeDownloadsV74(browser,initial.ctx,temp);
 check(await p.evaluate(async()=>!(await import('/src/fontSystemV74.js')).getFontV74('lato',400)),'Independent browser has not loaded Lato before actual restore');
 await restore(p,model+'/project.zip');
 check((await state(p)).projectId===fixture.projectId,'Actual project opened in independent browser');
 await ready(p,'rotated-rich',27);check(true,'Cold restored rich text prepares real outline runs without exporting or manual font warm');
 const s=await state(p);assert.deepEqual(s.markFacesV74,fixture.markFacesV74);check(s.variables.sku==='000123','All exact angle/source range/variable snapshots retained on first actual restore');
 await p.screenshot({path:out+'/cold-front.png'});
 await p.locator('[data-mark-face="side"]').click();await ready(p,'side-rich',-63);check(true,'Actual side navigation uses native rotated rich text outline');
 await p.screenshot({path:out+'/side-rich.png'});
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForSelector('.v67-mark-workspace');await ready(p,'side-rich',-63);check(true,'Cold module reload reads saved side angle first and restores prepared outlines');
 await p.locator('[data-mark-face="front"]').click();await ready(p,'rotated-rich',27);
 const r=await state(p);assert.deepEqual(r.markFacesV74,fixture.markFacesV74);check(true,'Reload/face change preserves front and side snapshots exactly');
 await p.locator('[data-mark-preflight]').click();await p.waitForSelector('dialog[open] [data-export="both"]');
 const b=await native.capture('boxstudio-front-and-side-marks.zip',()=>p.locator('dialog[open] [data-export="both"]').click(),90000);check(b.length>1000,'Actual front+side native artwork export completed through user menu');
 const file=temp+'/boxstudio-front-and-side-marks.zip',hashes={};
 for(const key of ['front-mark.svg','side-mark.svg','front-mark.pdf','side-mark.pdf','mark-project.json']){
  const bytes=execFileSync('unzip',['-p',file,key],{maxBuffer:8*1024*1024});hashes[key]=sha(bytes);await writeFile(out+'/'+key,bytes);
  if(key.endsWith('.svg'))check(bytes.toString().includes('data-font-v74')&&!bytes.toString().includes('字体尚未准备'),'Actual '+key+' contains prepared native paths, no placeholder');
 }
 await p.locator('dialog[open] [data-close]').click();
 const mobile=await open({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:1});const q=mobile.page;
 check(await q.evaluate(async()=>!(await import('/src/fontSystemV74.js')).getFontV74('lato',700)),'Second fresh touch browser has independent font cache');
 await restore(q,model+'/project.zip');await ready(q,'rotated-rich',27);
 check((await state(q)).elements[0].r===27&&await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'390px touch restored actual native rich rotation, no document overflow');
 await q.screenshot({path:out+'/mobile-cold.png'});
 check(errors.length===0,'Zero uncaught browser errors');await writeFile(out+'/results.json',JSON.stringify({status:'PASS',checks,errors,hashes},null,2));console.log('PASS R18 actual cold restored native rotation',checks.length);
}catch(e){if(p)await p.screenshot({path:out+'/failure.png'}).catch(()=>{});throw e;}finally{await native?.dispose();await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));await rm(temp,{recursive:true,force:true});}
