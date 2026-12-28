import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {tmpdir} from 'node:os';
import puppeteer from 'puppeteer-core';
import {createPreviewServer} from '../scripts/local-preview/serve-preview.mjs';
import {nativeDownloadsV74} from './native-download-v74.mjs';
if(!process.argv[2]||!process.argv[3]||!process.argv[4])throw Error('Usage: node tests/v110-sleeve-migration.mjs CHROME R28_DIST R29_DIST');
const out=resolve('artifacts/v110-sleeve-migration'),tmp=await mkdtemp(resolve(tmpdir(),'bs110-sleeve-migrate-'));await mkdir(out,{recursive:true});
const checks=[],errors=[],sha=b=>createHash('sha256').update(b).digest('hex');
const check=(v,m)=>{assert.ok(v,m);checks.push(m);console.log('CHECK',m)};
let browser,server,port,base,native,p;
async function start(root){server=createPreviewServer(resolve(root));await new Promise((yes,no)=>{server.once('error',no);server.listen(port||0,'127.0.0.1',yes)});port=server.address().port;base='http://127.0.0.1:'+port;}
async function close(){if(server){server.closeAllConnections();await new Promise(r=>server.close(r));server=null;}}
const snapshot=page=>page.evaluate(async()=>{const s=window.BoxStudioEditor.getState(),g=(await import('/src/geometry.js')).generateGeometry(s.structure),d=(await import('/src/dielineBundleV93.js'));return {id:s.projectId,projectName:s.projectName,front:s.structure.sleeveCornerV110,geometry:g.facetedSleeveV110,panels:g.panels.map(p=>[p.id,p.points]),cut:g.cutLines,crease:g.creaseLines,artwork:s.elements.map(e=>[e.id,e.type,e.x,e.y,e.w,e.h,e.panelId]),fingerprint:(await d.prepareDielineBundleV93(s)).fingerprint};});
const open=async ctx=>{const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(90000);await page.setViewport({width:1440,height:960});await page.goto(base+'/box',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.BoxStudioV77&&window.BoxStudioEditor);return page};
const click=async s=>{await p.waitForSelector(s,{visible:true});await p.locator(s).click()};
const settings='dialog.v83-structure-dialog[open] ';
const download=async()=>{await click('[data-v77-workbench]');await click('dialog [data-download]');const result={};for(const ext of ['svg','pdf','dxf']){await rm(tmp+'/boxstudio-dieline.'+ext,{force:true});const file=await native.capture('boxstudio-dieline.'+ext,()=>click('dialog [data-v77-export="'+ext+'"]'),90000);result[ext]={sha:sha(file),bytes:file.length};}await click('dialog [data-close]');return result;};
try{
 await start(process.argv[3]);check((await(await fetch(base+'/release.json')).json()).candidateRound===28,'Exact R28 candidate served');
 browser=await puppeteer.launch({executablePath:process.argv[2],headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.createBrowserContext();native=await nativeDownloadsV74(browser,ctx,tmp);p=await open(ctx);
 const library=await p.$('[data-v66-library]');if(library&&await library.boundingBox())await click('[data-v66-library]');else await p.evaluate(()=>window.BoxStudioEditor.navigate('templates'));
 await click('[data-v47-template="four-panel-sleeve"]');await click('[data-v47-start]');await p.waitForFunction(()=>window.BoxStudioEditor.getState().structure.template==='four-panel-sleeve'&&window.BoxStudioEditor.getState().page==='editor');
 // Synthetic independent editable artwork preserved with the variant; no production artwork.
 await p.evaluate(()=>{const s=window.BoxStudioEditor.getState();s.projectName='R28 原四面封套迁移合成样本';s.projectId='r28-rect-sleeve-preview-migration';s.elements.push({id:'r28-rect-sleeve-synthetic',type:'shape',group:'artwork',panelId:'base',x:15,y:15,w:20,h:12,r:0,shape:'rect',fill:'#2a69ae'});window.BoxStudioEditor.commitState(s)});
 const before=await snapshot(p);check(before.front===undefined&&before.geometry===undefined&&before.panels.length===5&&before.artwork.some(e=>e[0]==='r28-rect-sleeve-synthetic'),'R28 legacy rectangular sleeve, five panels and independent artwork captured');
 const beforeNative=await download();check(Object.values(beforeNative).every(x=>x.bytes>500),'Actual R28 SVG/PDF/DXF downloads captured');
 await click('[data-v66-projects]');await click('[data-v81-package]');await p.waitForSelector('[data-v81-project-package][open]');const zip=await native.capture('boxstudio-box-project.zip',()=>click('[data-v81-export]'),90000);check(zip.length>1000,'Actual R28 portable box ZIP downloaded');await click('[data-v81-project-package] [data-close]');await p.close();
 await close();await start(process.argv[4]);check((await(await fetch(base+'/release.json')).json()).candidateRound===29,'Exact intended candidate on same browser origin');
 p=await open(ctx);assert.deepEqual(await snapshot(p),before);check(true,'Same-origin R29 retains exact R28 rectangular sleeve, all panel paths, cut/crease data and artwork');
 assert.deepEqual(await download(),beforeNative);check(true,'Same-origin actual R29 SVG/PDF/DXF bytes equal R28');await p.close();
 await native.dispose();native=null;const clean=await browser.createBrowserContext();native=await nativeDownloadsV74(browser,clean,tmp);p=await open(clean);check((await snapshot(p)).id!==before.id,'New profile has independent project data');
 await click('[data-v66-projects]');await click('[data-v81-package]');await p.waitForSelector('[data-v81-project-package][open]');await p.waitForSelector('[data-v81-file]');await(await p.$('[data-v81-file]')).uploadFile(tmp+'/boxstudio-box-project.zip');await p.waitForFunction(()=>document.querySelector('[data-v81-project-package]')?.getAttribute('aria-busy')==='false');check(await p.$eval('[data-v81-status]',x=>x.textContent.includes('完整性检查通过')),'R28 ZIP SHA verified in independent R29 profile');await click('[data-v81-open]');await p.waitForFunction(()=>document.querySelector('[data-v81-status]').textContent.includes('已恢复'));await click('[data-v81-project-package] [data-close]');
 assert.deepEqual(await snapshot(p),before);check(true,'R28 ZIP restores exact legacy four-panel sleeve and object geometry in clean R29 profile');assert.deepEqual(await download(),beforeNative);check(true,'Restored actual R29 native files unchanged');
 await click('[data-v83-quick-dimensions]');const sel=settings+'[data-v110-sleeve-variant]';check(await p.$eval(sel,e=>e.value==='legacy'),'migrated project remains opt-out');await p.select(sel,'faceted');await click(settings+'[data-v83-apply]');await p.waitForFunction(()=>document.querySelector('dialog[open] [data-v83-status]')?.textContent.includes('已有图文'));assert.deepEqual(await snapshot(p),before);check(true,'migrated artwork prevents unsafe remap; original bytes retained');
 await p.screenshot({path:out+'/restored.png'});check(errors.length===0,'No uncaught browser errors');await writeFile(out+'/results.json',JSON.stringify({checks,errors,beforeNative},null,2));console.log('PASS',checks.length);
}finally{await native?.dispose();await browser?.close();await close();await rm(tmp,{recursive:true,force:true});}
