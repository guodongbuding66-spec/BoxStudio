import assert from 'node:assert/strict';
import {mkdir,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {resolve} from 'node:path';import {tmpdir} from 'node:os';import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';
import puppeteer from 'puppeteer-core';
import {createPreviewServer} from '../scripts/local-preview/serve-preview.mjs';
import {nativeDownloadsV74} from './native-download-v74.mjs';
import {inspectProjectPackageV81} from '../src/projectPackageV81.js';
if(!process.argv[2]||!process.argv[3])throw Error('Usage: node tests/v100-outline-project-browser.mjs CHROME EXACT_DIST');
const out=resolve('artifacts/v100-outline-project');await mkdir(out,{recursive:true});const temp=await mkdtemp(resolve(tmpdir(),'boxstudio-rotation-project-'));await mkdir(temp+'/a');await mkdir(temp+'/b');
const checks=[],errors=[],check=(ok,name)=>{assert.ok(ok,name);checks.push(name);console.log('CHECK',name);},sha=b=>createHash('sha256').update(b).digest('hex');
const server=createPreviewServer(resolve(process.argv[3]));await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
const browser=await puppeteer.launch({executablePath:process.argv[2],headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const state=p=>p.evaluate(async()=> (await import('/src/standaloneMarkUiV67.js')).standaloneMarkUiV67.getState());
async function page(c){const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(90000);await p.setViewport({width:1440,height:960});await p.goto(url+'/marks',{waitUntil:'domcontentloaded'});await p.waitForSelector('.v67-mark-workspace');return p;}
async function setAngle(p,angle,id){
 await p.waitForSelector('[data-mark-properties] input[name="r"]',{visible:true});
 const field=await p.$('[data-mark-properties] input[name="r"]');await field.click({clickCount:3});await p.keyboard.down('Control');await p.keyboard.press('a');await p.keyboard.up('Control');await field.type(String(angle));
 await p.locator('[data-mark-properties] button[type="submit"]').click();
 await p.waitForFunction(async(id,r)=>{const s=(await import('/src/standaloneMarkUiV67.js')).standaloneMarkUiV67.getState();return s.elements.find(e=>e.id===id)?.r===r;},{},id,angle);
 check((await state(p)).elements.find(e=>e.id===id).r===angle,'Actual angle input persists '+id+' '+angle+'°');
}
async function project(p){await p.locator('[data-v66-projects]').click();await p.locator('[data-v81-package]').click();await p.waitForSelector('[data-v81-project-package][open]');}
async function closeProject(p){await p.locator('[data-v81-project-package] [data-close]').click();}
async function both(p,native,dir){
 await p.locator('[data-mark-preflight]').click();await p.waitForSelector('dialog[open] [data-export="both"]');
 const b=await native.capture('boxstudio-front-and-side-marks.zip',()=>p.locator('dialog[open] [data-export="both"]').click(),90000);
 await p.waitForFunction(()=>document.querySelector('dialog[open] [data-result]')?.textContent.includes('文件已生成'));
 await p.locator('dialog[open] [data-close]').click();
 const file=dir+'/boxstudio-front-and-side-marks.zip';const entries={};
 for(const key of ['front-mark.svg','side-mark.svg','front-mark.pdf','side-mark.pdf','mark-project.json'])entries[key]=execFileSync('unzip',['-p',file,key],{maxBuffer:8*1024*1024});
 check(b.length>1000&&Object.values(entries).every(x=>x.length>0),'Actual native download completed with both SVG/PDF faces and editable JSON');
 return entries;
}
let n1,n2;
try{
 const release=await(await fetch(url+'/release.json')).json();check(release.candidateRound===19||process.env.ALLOW_DRAFT==='1','Candidate R19 local release');
 const c1=await browser.createBrowserContext(),p=await page(c1);n1=await nativeDownloadsV74(browser,c1,temp+'/a');
 await p.evaluate(async()=>{
  const {standaloneMarkUiV67:m}=await import('/src/standaloneMarkUiV67.js'),{createMarkDocumentV67}=await import('/src/standaloneMarksV67.js'),{syncMarkFacesV74}=await import('/src/markFacesV74.js'),{importPersonalHandlingSvgV96,personalHandlingElementV96}=await import('/src/personalHandlingIconsV96.js');
  const {makeMarkOutlineStrokeV100}=await import('/src/markOutlineV100.js');const rec=importPersonalHandlingSvgV96('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><title>Original R19 validation icon</title><path d="M10 10L85 10L85 85L10 85Z M20 20L50 20L50 50L20 50Z" fill="#315cda" fill-rule="evenodd"/><path d="M58 42C62 30 82 38 78 52L60 74Z" fill="#dd7733"/></svg>',{sourceFile:'synthetic-rotation.svg',category:'合成测试',makeId:()=> 'r19-rotation-synthetic'});
  let s=createMarkDocumentV67('blank');s.projectId='synthetic-r19-rotation';s.projectName='原创旋转验收 正侧唛';s.variables.sku='000123';
  s.elements=[{...personalHandlingElementV96(rec),id:'front-rotated-icon',type:'icon',group:'marks',panelId:'label',x:80,y:45,w:50,h:34,r:0},{id:'front-unrotated-shape',type:'shape',group:'marks',panelId:'label',x:150,y:48,w:50,h:30,r:0,outlineStrokeV100:makeMarkOutlineStrokeV100(1.25)}];s.selectedId=s.elements[0].id;s=syncMarkFacesV74(s);s.markFacesV74.side={artboard:{width:220,height:220},selectedId:'side-rotated-frame',elements:[{id:'side-rotated-frame',type:'shape',group:'marks',panelId:'label',x:85,y:70,w:60,h:24,r:0,outlineStrokeV100:makeMarkOutlineStrokeV100(1.6)}]};m.commit(s);m.select(['front-rotated-icon']);
 });
 await setAngle(p,37,'front-rotated-icon');
 await p.screenshot({path:out+'/front-angle.png'});
 await p.locator('[data-mark-face="side"]').click();await setAngle(p,-53,'side-rotated-frame');
 await p.screenshot({path:out+'/side-angle.png'});
 const before=await state(p);check(before.markFacesV74.front.elements[0].r===37&&before.markFacesV74.side.elements[0].r===-53&&before.variables.sku==='000123','Independent front and side angle + leading zero SKU preserved');
 const nativeBefore=await both(p,n1,temp+'/a');
 check(nativeBefore['front-mark.svg'].toString().includes('rotate(37 ')&&nativeBefore['side-mark.svg'].toString().includes('rotate(-53 '),'Actual downloaded SVG includes distinct real transforms');
 check(nativeBefore['front-mark.pdf'].subarray(0,4).toString()==='%PDF'&&nativeBefore['side-mark.pdf'].subarray(0,4).toString()==='%PDF','Actual downloaded front and side native PDFs');check(nativeBefore['front-mark.svg'].toString().includes('stroke-width="1.25"')&&nativeBefore['side-mark.svg'].toString().includes('stroke-width="1.6"')&&nativeBefore['front-mark.pdf'].toString().includes('3.54331 w')&&nativeBefore['side-mark.pdf'].toString().includes('4.53543 w'),'Actual zero and rotated physical stroke native SVG/PDF are print same-width intent');
 await project(p);const zip=await n1.capture('boxstudio-marks-project.zip',()=>p.locator('[data-v81-export]').click(),90000);check((await inspectProjectPackageV81(zip)).manifest.kind==='marks','Actual project archive verified as native marks');await closeProject(p);await p.reload({waitUntil:'domcontentloaded'});await p.waitForSelector('.v67-mark-workspace');
 const reloaded=await state(p);assert.deepEqual(reloaded.markFacesV74,before.markFacesV74);check(true,'Reload preserves both face positions, angles and source vector snapshots');
 const c2=await browser.createBrowserContext(),q=await page(c2);n2=await nativeDownloadsV74(browser,c2,temp+'/b');check((await state(q)).projectId!==before.projectId,'Independent browser does not inherit original local project');
 await project(q);await(await q.$('[data-v81-file]')).uploadFile(temp+'/a/boxstudio-marks-project.zip');await q.waitForFunction(()=>document.querySelector('[data-v81-project-package]')?.getAttribute('aria-busy')==='false');
 check(await q.$eval('[data-v81-status]',e=>e.textContent.includes('完整性检查通过')),'Actual ZIP integrity verified in clean browser');await q.locator('[data-v81-open]').click();await q.waitForFunction(()=>document.querySelector('[data-v81-status]')?.textContent.includes('已恢复'));await closeProject(q);
 const restored=await state(q);assert.deepEqual(restored.markFacesV74,before.markFacesV74);check(restored.variables.sku===before.variables.sku&&restored.markFacesV74.front.elements[1].outlineStrokeV100.widthMm===1.25&&restored.markFacesV74.side.elements[0].outlineStrokeV100.widthMm===1.6,'Restored editable native angles, physical-width versioned intents and variables');
 const nativeAfter=await both(q,n2,temp+'/b');const hashes={};
 for(const key of ['front-mark.svg','side-mark.svg','front-mark.pdf','side-mark.pdf']){assert.equal(sha(nativeBefore[key]),sha(nativeAfter[key]));hashes[key]=sha(nativeAfter[key]);await writeFile(out+'/'+key,nativeAfter[key]);}
 check(true,'All four native output bytes identical after independent project restoration');
 check(errors.length===0,'Zero uncaught browser errors');await q.screenshot({path:out+'/restored-side.png'});await writeFile(out+'/results.json',JSON.stringify({status:'PASS',checks,errors,hashes},null,2));console.log('PASS R19 actual rotation project/print restore',checks.length);
}finally{await n1?.dispose();await n2?.dispose();await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));await rm(temp,{recursive:true,force:true});}
