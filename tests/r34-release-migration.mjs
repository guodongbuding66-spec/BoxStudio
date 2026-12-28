import assert from 'node:assert/strict';
import {mkdir,writeFile,mkdtemp} from 'node:fs/promises';
import {resolve} from 'node:path';
import {tmpdir} from 'node:os';
import puppeteer from 'puppeteer-core';
import {createPreviewServer} from '../scripts/local-preview/serve-preview.mjs';
import {nativeDownloadsV74} from './native-download-v74.mjs';
import {inspectProjectPackageV81} from '../src/projectPackageV81.js';
const [chrome,oldRoot,newRoot]=process.argv.slice(2);
if(!chrome||!oldRoot||!newRoot)throw Error('Usage: node tests/v112-public-baseline-migration.mjs CHROME exact-V1.14.0-disk-build next-dist');
const out=resolve('artifacts/r34-release-migration');await mkdir(out,{recursive:true});const dir=await mkdtemp(resolve(tmpdir(),'boxstudio-old-release-'));
const checks=[],errors=[];let server,port,origin,browser,native,p;
const ck=(v,s)=>{assert.ok(v,s);checks.push(s);console.log('CHECK',s)};
async function start(root){server=createPreviewServer(resolve(root));await new Promise((r,j)=>{server.once('error',j);server.listen(port||0,'127.0.0.1',r)});port=server.address().port;origin='http://127.0.0.1:'+port;return (await(await fetch(origin+'/release.json')).json())}
async function close(){if(server){server.closeAllConnections();await new Promise(r=>server.close(r));server=null}}
async function open(ctx,route){p=await ctx.newPage();p.setDefaultTimeout(90000);p.on('pageerror',e=>errors.push(e.message));await p.setViewport({width:1440,height:960});await p.goto(origin+route,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.BoxStudioV81&&window.BoxStudioV67);}
async function click(sel){await p.waitForSelector(sel,{visible:true});await p.locator(sel).click()}
async function project(){await click('[data-v66-projects]');await click('[data-v81-package]');await p.waitForSelector('[data-v81-project-package][open]')}
async function hide(){await click('[data-v81-project-package] [data-close]')}
async function backup(name){await project();const bytes=await native.capture(name,()=>click('[data-v81-export]'));await hide();await writeFile(dir+'/'+name,bytes);return await inspectProjectPackageV81(bytes)}
async function restore(name){await project();await (await p.$('[data-v81-file]')).uploadFile(dir+'/'+name);await p.waitForFunction(()=>document.querySelector('[data-v81-project-package]')?.getAttribute('aria-busy')==='false');ck((await p.$eval('[data-v81-status]',e=>e.textContent)).includes('完整性检查通过'),'Actual old ZIP checks '+name);await click('[data-v81-open]');await p.waitForFunction(()=>document.querySelector('[data-v81-status]').textContent.includes('已恢复'));await hide()}
const boxSnap=()=>p.evaluate(async()=>{
 const s=window.BoxStudioEditor.getState(),{readPrintFileV80}=await import('/src/printEvidenceV80.js'),{packageShaV81}=await import('/src/projectPackageV81.js'),a=s.printProofsV80[0],bytes=await readPrintFileV80(a.photoSha256);
 return {name:s.projectName,id:s.projectId,variables:s.variables,structure:s.structure,elements:s.elements,proofs:s.printProofsV80,attachment:await packageShaV81(new Uint8Array(await bytes.arrayBuffer()))};
});
const markSnap=()=>p.evaluate(async()=>{const s=(await import('/src/standaloneMarkUiV67.js')).standaloneMarkUiV67.getState();return {name:s.projectName,id:s.projectId,variables:s.variables,faces:s.markFacesV74,active:s.activeMarkFaceV74};});
try{
 const old=await start(oldRoot);ck(old.version==='1.14.0'&&old.commit==='6a133977967d48566fbf60dee0d4ef3c0f4dda01','Exact published baseline build and commit');
 browser=await puppeteer.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.createBrowserContext();native=await nativeDownloadsV74(browser,ctx,dir);
 await open(ctx,'/box');
 await p.evaluate(async()=>{const ed=window.BoxStudioEditor,s=ed.getState(),{savePrintFileV80}=await import('/src/printEvidenceV80.js'),{packageShaV81}=await import('/src/projectPackageV81.js');
  s.projectName='Synthetic V81 carton';s.projectId='synthetic-public-v81-carton';s.variables.sku='00128';s.variables.type='model';
  const e=s.elements.find(e=>e.type==='text');e.template='CARTON {{sku}}';
  const c=document.createElement('canvas');c.width=c.height=16;c.getContext('2d').fillRect(1,1,8,8);const f=new File([await new Promise(r=>c.toBlob(r))],'synthetic-proof.png',{type:'image/png',lastModified:1710000000000});const sha=await packageShaV81(new Uint8Array(await f.arrayBuffer()));await savePrintFileV80(sha,f);
  s.printProofsV80=[{photoName:f.name,photoSha256:sha,status:'UNVERIFIED_TEST_FIXTURE',isoGrade:null,createdAt:'2026-01-01T00:00:00.000Z'}];ed.commitState(s);
 });
 const box=await boxSnap(),boxZip=await backup('boxstudio-box-project.zip');ck(box.variables.sku==='00128'&&box.variables.type==='model'&&boxZip.assets.length===1,'Old real carton export includes synthetic print attachment and business fields');await p.close();
 await open(ctx,'/marks');
 await p.evaluate(async()=>{const [{standaloneMarkUiV67:m},{createMarkDocumentV67,setMarkArtboardV67},{syncMarkFacesV74,switchMarkFaceV74}]=await Promise.all([import('/src/standaloneMarkUiV67.js'),import('/src/standaloneMarksV67.js'),import('/src/markFacesV74.js')]);let s=syncMarkFacesV74(createMarkDocumentV67());s.projectId='synthetic-public-v81-marks';s.projectName='Synthetic V81 marks';s.variables.sku='00128';s.variables.type='model';s=switchMarkFaceV74(s,'side',setMarkArtboardV67);s.elements[0].template='SIDE {{sku}}';s.elements[0].fontIdV74='lato';s.elements[0].textRunsV77=[{start:0,end:4,fontId:'lato',fontSize:7,bold:true,italic:false,underline:true,strike:false,color:'#315cda'}];await(await import('/src/fontSystemV74.js')).prepareFontsV74(s);m.commit(syncMarkFacesV74(s));});
 const mark=await markSnap(),markZip=await backup('boxstudio-marks-project.zip');ck(mark.variables.sku==='00128'&&mark.variables.type==='model'&&markZip.manifest.kind==='marks','Actual independent two-face marks ZIP from public baseline');await p.close();await native.dispose();native=null;
 await close();const next=await start(newRoot);ck(next.version===(process.env.BOXSTUDIO_NEXT_VERSION||'1.15.0'),'Exact next version same origin');
 await open(ctx,'/box');assert.deepEqual(await boxSnap(),box);ck(true,'Same-browser carton preserves all editable elements, variables, structure and photo bytes');await p.close();
 await open(ctx,'/marks');assert.deepEqual(await markSnap(),mark);ck(true,'Same-browser marks preserve both faces, mixed formatting and leading zeroes');await p.close();
 const clean=await browser.createBrowserContext();await open(clean,'/box');await restore('boxstudio-box-project.zip');assert.deepEqual(await boxSnap(),box);ck(true,'Independent clean profile restores old carton ZIP including attachment bytes');await p.close();
 await open(clean,'/marks');await restore('boxstudio-marks-project.zip');assert.deepEqual(await markSnap(),mark);ck(true,'Independent clean profile restores old marks ZIP exactly');await p.close();
 await open(clean,'/box');assert.deepEqual(await boxSnap(),box);ck(true,'Restoring marks does not replace carton');await p.close();
 ck(errors.length===0,'No uncaught errors');await writeFile(out+'/checks.json',JSON.stringify({old,next,checks,errors},null,2));console.log('PASS baseline migration',checks.length);
}finally{await native?.dispose();await browser?.close();await close();}
