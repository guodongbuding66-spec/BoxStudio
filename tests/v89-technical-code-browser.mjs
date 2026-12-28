// Actual /box workbench -> production imposition pane -> ICC + K-only control -> native downloads.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';import {createReadStream} from 'node:fs';import {mkdir,writeFile,readFile,mkdtemp,rm} from 'node:fs/promises';import {resolve,extname} from 'node:path';import {tmpdir} from 'node:os';import puppeteer from 'puppeteer-core';
import {nativeDownloadsV74} from './native-download-v74.mjs';
const root=resolve('.'),out=resolve('artifacts/v89-technical-code-ink/browser'),profile=resolve('tests/fixtures/cmyk-v88-synthetic-test.icc'),tmp=await mkdtemp(resolve(tmpdir(),'boxstudio-v89-code-ui-'));await mkdir(out,{recursive:true});
const server=createServer((req,res)=>{const p=new URL(req.url,'http://local').pathname,file=resolve(root,'.'+(['/', '/box','/marks'].includes(p)?'/index.html':p));if(!file.startsWith(root+'/'))return res.writeHead(403).end();res.setHeader('Content-Type',({'.mjs':'text/javascript','.wasm':'application/wasm','.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg'}[extname(file)]||'application/octet-stream'));const stream=createReadStream(file);stream.on('error',()=>res.writeHead(404).end());stream.pipe(res);});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await puppeteer.launch({executablePath:process.argv[2]||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const context=await browser.createBrowserContext(),page=await context.newPage(),native=await nativeDownloadsV74(browser,context,tmp),errors=[],checks=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(90000);const click=s=>page.locator(s).setTimeout(90000).click(),fill=(s,v)=>page.locator(s).setTimeout(90000).fill(v),check=(v,m)=>{assert.ok(v,m);checks.push(m);console.log('CHECK',m);};
try{
 await page.setViewport({width:1440,height:960});await page.goto('http://127.0.0.1:'+server.address().port+'/box');await page.waitForFunction(()=>window.BoxStudioV77&&window.BoxStudioEditor);
 const expected=await page.evaluate(async()=>{const {technicalFixtureV89}=await import('/tests/v89-technical-code-fixture.mjs');const e=window.BoxStudioEditor,{state,samples,regions}=technicalFixtureV89(e.getState());state.projectName='V89 · 技术编码单黑';e.commitState(state);e.navigate('editor','Structure');return{samples,regions};});
 await new Promise(r=>setTimeout(r,600));
 const original=await page.evaluate(()=>({elements:window.BoxStudioEditor.getState().elements,history:window.BoxStudioEditor.getHistory().index}));
 await click('[data-v77-workbench]');await click('dialog [data-download]');await click('dialog [data-v84-imposition]');await page.waitForSelector('.v84-imposition-dialog');
 for(const [k,v] of Object.entries({width:'400',height:'670',margin:'5',gripper:'3',bleed:'1',gap:'2',quantity:'500'}))await fill('[data-v84-input="'+k+'"]',v);
 await click('input[name=v84-orientation][value=rotate]');await page.select('[data-v85-method]','rectangular');await page.select('[data-v86-mode]','artwork');await page.select('[data-v86-actual-bleed]','drawn');await page.waitForSelector('[data-v89-code-k-only]',{visible:true});
 await page.waitForFunction(()=>document.querySelector('[data-v86-ack-wrap]')?.hidden===false);
 check(await page.$eval('[data-v89-code-k-only]',e=>!e.checked),'Technical single K defaults OFF');
 if(await page.$('[data-v84-confirm]'))await click('[data-v84-confirm]');if(await page.$eval('[data-v86-ack]',b=>!b.checked))await click('[data-v86-ack]');
 const upload=await page.$('[data-v88-profile-file]');await upload.uploadFile(profile);await page.waitForSelector('[data-v88-ink-pdf]:not([disabled])',{visible:true});
 const count=Number(await page.$eval('[data-v84-count]',b=>b.textContent));check(count===4,'Four actual rotated layout copies');
 const file=await native.capture('boxstudio-imposed-artwork-cmyk.pdf',()=>click('[data-v88-ink-pdf]'),120000),defaultJson=await native.capture('boxstudio-imposed-cmyk-report.json',()=>click('[data-v88-cmyk-report]'),120000),defaultReport=JSON.parse(defaultJson.toString());
 check(!defaultReport.technicalCodesKOnly&&defaultReport.technicalCodePolicy.mode==='icc-converted','Unchecked actual CMYK download preserves prior all-ICC policy');await writeFile(out+'/ui-sheet-default.pdf',file);await writeFile(out+'/ui-default-report.json',defaultJson);
 await click('[data-v89-code-k-only]');check(await page.$eval('[data-v88-cmyk-report]',e=>e.disabled),'Policy toggle invalidates stale previous report');
 await page.$eval('[data-v89-code-k-only]',e=>e.scrollIntoView({block:'center'}));await page.screenshot({path:out+'/opt-in.png'});
 const k=await native.capture('boxstudio-imposed-artwork-cmyk.pdf',()=>click('[data-v88-ink-pdf]'),120000),kJson=await native.capture('boxstudio-imposed-cmyk-report.json',()=>click('[data-v88-cmyk-report]'),120000),report=JSON.parse(kJson.toString());
 check(report.technicalCodesKOnly&&report.technicalCodePolicy.quietZoneKnockout&&report.technicalCodePolicy.overprintDisabled&&report.technicalCodePolicy.objectCount===3&&report.technicalCodePolicy.printedObjectCount===12,'Actual opted-in report verifies native code objects and explicit knockout, 12 printed code objects');
 check(report.placements.length===4&&report.placements.every(p=>p.rotation===90)&&report.pdfX===false,'Actual PDF uses correct rotated matrix, no false PDF/X');
 check(report.colorConversionStats.vectorColors===3*(report.actualBleedMm>0?2:1),'Only ordinary colors converted by ICC; code shapes bypass exclusively');
 await writeFile(out+'/ui-sheet-k.pdf',k);await writeFile(out+'/ui-k-report.json',kJson);
 check(await page.$eval('[data-v88-profile-status]',e=>e.textContent.includes('保留设备分色数值')),'Completed status reminds preserve device separation');
 await page.setViewport({width:390,height:844});await page.$eval('[data-v89-code-k-only]',e=>e.scrollIntoView({block:'center'}));await page.screenshot({path:out+'/mobile-opt-in.png'});
 check(await page.$eval('.v84-imposition-dialog',d=>d.scrollWidth<=d.clientWidth+2),'390px real dialog and K option no horizontal overflow');
 await click('[data-v89-code-k-only]');check(await page.$eval('[data-v88-cmyk-report]',e=>e.disabled),'Turning off K invalidates stale report');
 check(!(await page.$eval('[data-v87-ink-pdf]',b=>b.disabled)),'RGB independent download remains available');
 await click('.v84-imposition-dialog header button');await page.waitForFunction(()=>!document.querySelector('.v84-imposition-dialog'));
 const after=await page.evaluate(()=>({elements:window.BoxStudioEditor.getState().elements,history:window.BoxStudioEditor.getHistory().index}));
 assert.deepEqual(after,original);check(true,'Export preference is ephemeral; editable artwork/history unchanged');check(errors.length===0,'No uncaught browser errors');
 await writeFile(out+'/results.json',JSON.stringify({status:'PASS',checks,count,expected,errors,defaultBytes:file.length,kBytes:k.length},null,2));
}catch(e){await page.screenshot({path:out+'/failure.png'}).catch(()=>{});console.error(await page.evaluate(()=>({print:document.querySelector('[data-v86-print-status]')?.textContent,icc:document.querySelector('[data-v88-profile-status]')?.textContent,button:document.querySelector('[data-v88-ink-pdf]')?.disabled})).catch(()=>{}));throw e;}finally{await native.dispose();await browser.close();server.close();await rm(tmp,{recursive:true,force:true});}
