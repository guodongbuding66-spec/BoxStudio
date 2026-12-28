// Exact previously delivered R29 project, real old and new browser runs.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import puppeteer from 'puppeteer-core';
import {createPreviewServer} from '../scripts/local-preview/serve-preview.mjs';
const [chrome,oldRoot,newRoot,zip]=process.argv.slice(2);
if(!chrome||!oldRoot||!newRoot||!zip)throw Error('Usage: node tests/v111-r29-stamps-migration.mjs CHROME R29_DIST R30_DIST R29_MARKS_ZIP');
const out=resolve('artifacts/v111-stamps-migration');await mkdir(out,{recursive:true});
const checks=[],errors=[];let browser,server,p,port,origin;const ck=(v,s)=>{assert.ok(v,s);checks.push(s);console.log('CHECK',s)};
async function start(root){server=createPreviewServer(resolve(root));await new Promise((yes,no)=>{server.once('error',no);server.listen(port||0,'127.0.0.1',yes)});port=server.address().port;origin='http://127.0.0.1:'+port}
async function close(){if(server){server.closeAllConnections();await new Promise(r=>server.close(r));server=null}}
async function open(ctx){p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(90000);await p.setViewport({width:1440,height:960});await p.goto(origin+'/marks',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.BoxStudioV67&&window.BoxStudioV81)}
async function click(sel){await p.waitForSelector(sel,{visible:true});await p.locator(sel).click()}
async function restore(){await click('[data-v66-projects]');await click('[data-v81-package]');await p.waitForSelector('[data-v81-project-package][open]');await (await p.$('[data-v81-file]')).uploadFile(resolve(zip));await p.waitForFunction(()=>document.querySelector('[data-v81-status]')?.textContent.includes('完整性检查通过'));await click('[data-v81-open]');await p.waitForFunction(()=>document.querySelector('[data-v81-status]')?.textContent.includes('已恢复'));await click('[data-v81-project-package] [data-close]')}
const snap=()=>p.evaluate(async()=>{
 const s=window.BoxStudioV67.getMarkState(),{syncMarkFacesV74,switchMarkFaceV74}=await import('/src/markFacesV74.js'),{buildMarkSvgV67,buildMarkPdfV67,setMarkArtboardV67}=await import('/src/standaloneMarksV67.js'),{packageShaV81}=await import('/src/projectPackageV81.js'),{prepareFontsV74}=await import('/src/fontSystemV74.js');
 let face=syncMarkFacesV74(s),print={};
 for(const label of ['front','side']){if(face.activeMarkFaceV74!==label)face=switchMarkFaceV74(face,label,setMarkArtboardV67);await prepareFontsV74(face);print[label]=[await packageShaV81(new TextEncoder().encode(buildMarkSvgV67(face,{ui:false}))),await packageShaV81(buildMarkPdfV67(face))]}
 return {projectId:s.projectId,projectName:s.projectName,variables:s.variables,faces:s.markFacesV74,print}
});
try{
 await start(oldRoot);ck((await(await fetch(origin+'/release.json')).json()).candidateRound===29,'Actual R29 build served');
 browser=await puppeteer.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.createBrowserContext();await open(ctx);await restore();const old=await snap();ck(Object.values(old.faces).some(f=>f.elements.length>3),'Original R29 shipped actual marks edit project recovered');ck(Object.values(old.print).flat().every(s=>/^[0-9a-f]{64}$/.test(s)),'Old front and side native SVG/PDF SHA captured');await p.close();
 await close();await start(newRoot);ck((await(await fetch(origin+'/release.json')).json()).candidateRound===30,'Actual R30 candidate on same origin');
 await open(ctx);assert.deepEqual(await snap(),old);ck(true,'Same-origin R30 preserves original R29 project data, every stored glyph snapshot, native SVG/PDF SHA');await p.close();
 const clean=await browser.createBrowserContext();await open(clean);ck((await snap()).projectId!==old.projectId,'Independent fresh browser has separate project');await restore();assert.deepEqual(await snap(),old);ck(true,'Clean-profile actual R29 project package restore preserves native SVG/PDF SHA and marks');await p.screenshot({path:out+'/restored.png'});
 ck(errors.length===0,'No uncaught browser errors');await writeFile(out+'/results.json',JSON.stringify({checks,errors,output:old.print},null,2));console.log('PASS',checks.length)
}finally{await browser?.close();await close()}
