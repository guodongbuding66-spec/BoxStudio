import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {tmpdir} from 'node:os';
import puppeteer from 'puppeteer-core';
import {createPreviewServer} from '../scripts/local-preview/serve-preview.mjs';
import {nativeDownloadsV74} from './native-download-v74.mjs';
if(!process.argv[2]||!process.argv[3]||!process.argv[4])throw Error('Usage: node tests/v109-sloped-preview-migration.mjs CHROME R27_DIST R28_DIST');
const out=resolve('artifacts/v109-sloped-migration'),tmp=await mkdtemp(resolve(tmpdir(),'bs109-migrate-'));await mkdir(out,{recursive:true});
const checks=[],errors=[],sha=b=>createHash('sha256').update(b).digest('hex');
const check=(v,m)=>{assert.ok(v,m);checks.push(m);console.log('CHECK',m)};
let browser,server,port,base,native,p;
async function start(root){server=createPreviewServer(resolve(root));await new Promise((yes,no)=>{server.once('error',no);server.listen(port||0,'127.0.0.1',yes)});port=server.address().port;base='http://127.0.0.1:'+port;}
async function close(){if(server){server.closeAllConnections();await new Promise(r=>server.close(r));server=null;}}
const snapshot=page=>page.evaluate(async()=>{const s=window.BoxStudioEditor.getState(),g=(await import('/src/geometry.js')).generateGeometry(s.structure),d=(await import('/src/dielineBundleV93.js'));return {id:s.projectId,projectName:s.projectName,front:s.structure.displayFrontV108,geometry:g.slopedDisplayV108,panels:g.panels.map(p=>[p.id,p.points]),cut:g.cutLines,crease:g.creaseLines,artwork:s.elements.map(e=>[e.id,e.type,e.x,e.y,e.w,e.h,e.panelId]),fingerprint:(await d.prepareDielineBundleV93(s)).fingerprint};});
const open=async ctx=>{const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(90000);await page.setViewport({width:1440,height:960});await page.goto(base+'/box',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.BoxStudioV77&&window.BoxStudioEditor);return page};
const click=async s=>{await p.waitForSelector(s,{visible:true});await p.locator(s).click()};
const settings='dialog.v83-structure-dialog[open] ',select=settings+'[data-v108-display-variant]',field=settings+'[data-size=displayFrontV108]';
const download=async()=>{await click('[data-v77-workbench]');await click('dialog [data-download]');const result={};for(const ext of ['svg','pdf','dxf']){await rm(tmp+'/boxstudio-dieline.'+ext,{force:true});const file=await native.capture('boxstudio-dieline.'+ext,()=>click('dialog [data-v77-export="'+ext+'"]'),90000);result[ext]={sha:sha(file),bytes:file.length};}await click('dialog [data-close]');return result;};
try{
 await start(process.argv[3]);check((await(await fetch(base+'/release.json')).json()).candidateRound===27,'Exact R27 candidate served');
 browser=await puppeteer.launch({executablePath:process.argv[2],headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.createBrowserContext();native=await nativeDownloadsV74(browser,ctx,tmp);p=await open(ctx);
 const library=await p.$('[data-v66-library]');if(library&&await library.boundingBox())await click('[data-v66-library]');else await p.evaluate(()=>window.BoxStudioEditor.navigate('templates'));
 await click('[data-v47-template="display-tray"]');await click('[data-v47-start]');await p.waitForFunction(()=>window.BoxStudioEditor.getState().structure.template==='display-tray'&&window.BoxStudioEditor.getState().page==='editor');
 await click('[data-v83-quick-dimensions]');await p.waitForSelector(select);await p.select(select,'sloped');await p.waitForSelector(field,{visible:true});await p.$eval(field,e=>{e.value='22.75';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));});await click(settings+'[data-v83-apply]');await p.waitForFunction(()=>window.BoxStudioEditor.getState().structure.displayFrontV108===22.75);
 // Synthetic independent editable artwork preserved with the variant; no production artwork.
 await p.evaluate(()=>{const s=window.BoxStudioEditor.getState();s.projectName='R27 斜边变体迁移合成样本';s.projectId='r27-sloped-preview-migration';s.elements.push({id:'r27-sloped-synthetic',type:'shape',group:'artwork',panelId:'base',x:15,y:15,w:20,h:12,r:0,shape:'rect',fill:'#2a69ae'});window.BoxStudioEditor.commitState(s)});
 const before=await snapshot(p);check(before.front===22.75&&before.geometry.front===22.75&&before.panels.length===9&&before.artwork.some(e=>e[0]==='r27-sloped-synthetic'),'R27 real variant, nine panels and independent artwork captured');
 const beforeNative=await download();check(Object.values(beforeNative).every(x=>x.bytes>500),'Actual R27 SVG/PDF/DXF downloads captured');
 await click('[data-v66-projects]');await click('[data-v81-package]');await p.waitForSelector('[data-v81-project-package][open]');const zip=await native.capture('boxstudio-box-project.zip',()=>click('[data-v81-export]'),90000);check(zip.length>1000,'Actual R27 portable box ZIP downloaded');await click('[data-v81-project-package] [data-close]');await p.close();
 await close();await start(process.argv[4]);check((await(await fetch(base+'/release.json')).json()).candidateRound===(process.env.ALLOW_SAME_BUILD==='1'?27:28),'Exact intended candidate on same browser origin');
 p=await open(ctx);assert.deepEqual(await snapshot(p),before);check(true,'Same-origin R28 retains exact R27 front height, all panel paths, cut/crease data and artwork');
 assert.deepEqual(await download(),beforeNative);check(true,'Same-origin actual R28 SVG/PDF/DXF bytes equal R27');await p.close();
 await native.dispose();native=null;const clean=await browser.createBrowserContext();native=await nativeDownloadsV74(browser,clean,tmp);p=await open(clean);check((await snapshot(p)).id!==before.id,'New profile has independent project data');
 await click('[data-v66-projects]');await click('[data-v81-package]');await p.waitForSelector('[data-v81-project-package][open]');await p.waitForSelector('[data-v81-file]');await(await p.$('[data-v81-file]')).uploadFile(tmp+'/boxstudio-box-project.zip');await p.waitForFunction(()=>document.querySelector('[data-v81-project-package]')?.getAttribute('aria-busy')==='false');check(await p.$eval('[data-v81-status]',x=>x.textContent.includes('完整性检查通过')),'R27 ZIP SHA verified in independent R28 profile');await click('[data-v81-open]');await p.waitForFunction(()=>document.querySelector('[data-v81-status]').textContent.includes('已恢复'));await click('[data-v81-project-package] [data-close]');
 assert.deepEqual(await snapshot(p),before);check(true,'R27 ZIP restores exact variant and object geometry in clean R28 profile');assert.deepEqual(await download(),beforeNative);check(true,'Restored actual R28 native files unchanged');
 await p.screenshot({path:out+'/restored.png'});check(errors.length===0,'No uncaught browser errors');await writeFile(out+'/results.json',JSON.stringify({checks,errors,beforeNative},null,2));console.log('PASS',checks.length);
}finally{await native?.dispose();await browser?.close();await close();await rm(tmp,{recursive:true,force:true});}
