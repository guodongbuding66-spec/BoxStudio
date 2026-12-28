import assert from 'node:assert/strict';
import {createServer} from 'node:http';import {createReadStream} from 'node:fs';
import {mkdir,writeFile,mkdtemp,rm} from 'node:fs/promises';import {resolve,extname} from 'node:path';import {tmpdir} from 'node:os';
import puppeteer from 'puppeteer-core';
import {nativeDownloadsV74} from './native-download-v74.mjs';
import {verifyHandoffV86} from '../src/productionHandoffV86.js';
const root=resolve('.'),out=resolve('artifacts/v88-handoff-dimensions'),temp=await mkdtemp(resolve(tmpdir(),'boxstudio-v88-dimension-')),checks=[],errors=[];
await mkdir(out,{recursive:true});
const server=createServer((req,res)=>{const p=new URL(req.url,'http://local').pathname,file=resolve(root,'.'+(['/','/marks','/box'].includes(p)?'/index.html':p));if(!file.startsWith(root+'/'))return res.writeHead(403).end();res.setHeader('Content-Type',({'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.json':'application/json','.wasm':'application/wasm','.jpg':'image/jpeg'}[extname(file)]||'application/octet-stream'));createReadStream(file).on('error',()=>res.writeHead(404).end()).pipe(res);});await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser,page,native;const check=(v,m)=>{assert.ok(v,m);checks.push(m);console.log('CHECK',m);};
const ready=()=>page.waitForFunction(()=>!document.querySelector('[data-v86-refresh]')?.disabled&&['warning','error','pass'].includes(document.querySelector('[data-v86-badge]')?.dataset.tone));
async function open(){await page.evaluate(()=>window.BoxStudioV86Handoff.open());await ready();await page.select('[data-v86-mode]','structure');await ready();}
const summary=()=>page.$eval('[data-v86-summary]',x=>x.textContent);
try{
 browser=await puppeteer.launch({executablePath:process.argv[2],headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.createBrowserContext();page=await ctx.newPage();native=await nativeDownloadsV74(browser,ctx,temp);page.setDefaultTimeout(90000);page.on('pageerror',e=>errors.push(e.message));await page.setViewport({width:1440,height:960});await page.goto('http://127.0.0.1:'+server.address().port+'/box');await page.waitForFunction(()=>window.BoxStudioV86Handoff);
 await page.evaluate(async()=>{const {defaultsForTemplate}=await import('/src/geometry.js'),e=window.BoxStudioEditor,s=e.getState();s.structure=defaultsForTemplate('mailer-150010');s.elements=[];delete s.dielineV38;s.projectName='旧盒型样本口径交接';s.projectId='v88-calibration-handoff';e.commitState(s);});
 await open();check((await summary()).includes('折线基准')&&(await summary()).includes('样本估算内未验证')&&(await summary()).includes('样本估算外未验证'),'Uncalibrated legacy visible handoff labels actual basis without fabricated finished inside or outside');
 await page.locator('.v86-handoff [data-close]').click();
 const expected=await page.evaluate(async()=>{const [{generateGeometry,calibrationReportV88},{createLegacyCalibrationV88}]=await Promise.all([import('/src/geometry.js'),import('/src/legacyCalibrationV88.js')]),e=window.BoxStudioEditor,s=e.getState(),g=generateGeometry(s.structure),basis=calibrationReportV88(s.structure,g).current.actualCreaseBasis,measured={inside:{},basis,external:{}};for(const k of ['L','W','H']){measured.inside[k]=Math.round((basis[k]-1)*1000)/1000;measured.external[k]=Math.round((basis[k]+2)*1000)/1000;}
 s.structure=createLegacyCalibrationV88(s.structure,g.structure,basis,measured,'合成样本 · 非实际印厂');e.commitState(s);return measured;});
 await open();
 const shown=await summary();check(shown.includes('样本估算内'+Object.values(expected.inside).join(' × '))&&shown.includes('样本估算外'+Object.values(expected.external).join(' × ')),'Calibrated estimated dimensions visibly appear alongside actual fold basis');
 check(await page.$eval('[data-v86-check-list]',e=>e.textContent.includes('实物测量')),'Visible handoff cautions sample-derived estimates are not measured finished cartons');
 await page.screenshot({path:out+'/01-calibrated-review.png'});
 await page.locator('[data-v86-accept]').click();const zip=await native.capture('boxstudio-production-handoff.zip',()=>page.locator('[data-v86-download]').click(),90000);
 const v=await verifyHandoffV86(zip);const c=v.manifest.review.legacyDimensionCalibration;
 assert.deepEqual(c.current.estimatedInside,expected.inside);assert.deepEqual(c.current.estimatedOutside,expected.external);
 check(v.manifest.mode==='structure'&&c.current.modelActive&&c.sample.label==='合成样本 · 非实际印厂','Actual verified downloadable manufacturing candidate preserves synthetic sample and estimated fields');
 await writeFile(out+'/candidate.zip',zip);await writeFile(out+'/review.json',JSON.stringify(v.manifest.review,null,2));
 // Change material thickness after preparing the old candidate. Existing
 // revision guard must stop, and refreshed sample becomes invalid.
 await page.evaluate(()=>{const e=window.BoxStudioEditor,s=e.getState();s.structure.thickness+=.5;e.commitState(s);});
 await page.locator('[data-v86-download]').click();await page.waitForFunction(()=>document.querySelector('[data-v86-status]')?.textContent.includes('已经修改'));
 check(true,'Thickness change blocks download of previously prepared calibrated design');
 await page.locator('[data-v86-refresh]').click();await ready();check((await summary()).includes('样本估算内未验证')&&(await summary()).includes('样本估算外未验证')&&await page.$eval('[data-v86-check-list]',e=>e.textContent.includes('重新校准')),'Refreshed handoff invalidates sample estimates instead of extrapolating');
 await page.screenshot({path:out+'/02-stale-calibration.png'});
 check(errors.length===0,'No uncaught page errors: '+errors.join(';'));await writeFile(out+'/results.json',JSON.stringify({status:'PASS',checks,errors,expected},null,2));console.log('PASS V88 calibrated handoff browser',checks.length);
}finally{await native?.dispose();await browser?.close();server.closeAllConnections();server.close();await rm(temp,{recursive:true,force:true});}
