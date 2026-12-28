import assert from 'node:assert/strict';
import {mkdir,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {resolve} from 'node:path';import {tmpdir} from 'node:os';
import puppeteer from 'puppeteer-core';
import {startPreview,PREVIEW_URL} from '../scripts/local-preview/serve-preview.mjs';
import {nativeDownloadsV74} from './native-download-v74.mjs';
import {inspectProjectPackageV81} from '../src/projectPackageV81.js';
const oldRoot=process.argv[3],newRoot=process.argv[4]||resolve('dist');
if(!process.argv[2]||!oldRoot)throw Error('Usage: node tests/v93-preview-migration-browser.mjs CHROME previous-dist [next-dist]');
const out=resolve('artifacts/v93-migration'),temp=await mkdtemp(resolve(tmpdir(),'boxstudio-migration-')),checks=[],errors=[];
await mkdir(out,{recursive:true});await mkdir(temp+'/old',{recursive:true});
let server,browser,native;const check=(x,m)=>{assert.ok(x,m);checks.push(m);console.log('CHECK',m);};
const close=async()=>{if(server){const s=server;server=null;s.closeAllConnections();await new Promise(r=>s.close(r));}};
async function tab(ctx,route){
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(90000);await p.setViewport({width:1440,height:960});
 await p.goto(PREVIEW_URL+route,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.BoxStudioV81);return p;
}
async function project(p){await p.locator('[data-v66-projects]').click();await p.locator('[data-v81-package]').click();await p.waitForSelector('[data-v81-project-package][open]');}
async function hide(p){await p.locator('[data-v81-project-package] [data-close]').click();}
async function restore(p,name){
 await project(p);await(await p.$('[data-v81-file]')).uploadFile(temp+'/old/'+name);
 await p.waitForFunction(()=>document.querySelector('[data-v81-project-package]')?.getAttribute('aria-busy')==='false');
 check(await p.$eval('[data-v81-status]',x=>x.textContent.includes('完整性检查通过')),'Old '+name+' verifies in new browser');
 await p.locator('[data-v81-open]').click();await p.waitForFunction(()=>document.querySelector('[data-v81-status]').textContent.includes('已恢复'));await hide(p);
}
const boxState=async p=>p.evaluate(async()=>{
 const s=window.BoxStudioEditor.getState(),{readPrintFileV80}=await import('/src/printEvidenceV80.js'),{packageShaV81}=await import('/src/projectPackageV81.js'),path=s.elements.find(x=>x.id==='v87-migrate-path'),proof=s.printProofsV80?.[0],compound=s.elements.find(x=>x.type==='artwork-compound-v87');let hash=null;if(proof){const f=await readPrintFileV80(proof.photoSha256);if(f)hash=await packageShaV81(await f.arrayBuffer());}
 return {projectId:s.projectId,name:s.projectName,physicalWindow:s.structure.windowV89??null,paper:s.structure.paperV77?.insideV92??null,rich:s.elements.find(e=>e.id==='r11-rich-label')?{runs:s.elements.find(e=>e.id==='r11-rich-label').textRunsV77,style:s.elements.find(e=>e.id==='r11-rich-label').textStyleV76,template:s.elements.find(e=>e.id==='r11-rich-label').template}:null,path:path?{nodes:path.pathNodesV86,closed:path.pathClosedV86,paint:path.pathPaintV86,panel:path.panelId}:null,compound:compound?{id:compound.id,operation:compound.compoundOperationV87,base:compound.compoundBaseV87,mode:compound.compoundModeV87,operands:compound.compoundOperandsV87,paint:compound.compoundPaintV87}:null,hash};
});
const markState=async p=>p.evaluate(async()=>{
 const {standaloneMarkUiV67:m}=await import('/src/standaloneMarkUiV67.js'),s=m.getState();
 return{projectId:s.projectId,name:s.projectName,sku:s.variables.sku,faces:Object.fromEntries(['front','side'].map(k=>[k,s.markFacesV74?.[k]?.elements.map(e=>[e.id,e.template,e.x,e.y,e.fontIdV74,e.textRunsV77,e.assetIdV74,e.fillColor,e.w,e.h,e.textStyleV76])]))};
});
try{
 server=await startPreview({root:oldRoot});
 const oldIdentity=await(await fetch(PREVIEW_URL+'/release.json')).json();check(oldIdentity.candidateRound===11,'Actual round eleven application served');
 browser=await puppeteer.launch({executablePath:process.argv[2],headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ca=await browser.createBrowserContext();native=await nativeDownloadsV74(browser,ca,temp+'/old');
 let p=await tab(ca,'/box');
 await p.evaluate(async()=>{
  const [{createArtworkPathV86,pathCornerV86},{generateGeometry,defaultsForTemplate},{savePrintFileV80},{packageShaV81}]=await Promise.all([import('/src/artworkPathV86.js'),import('/src/geometry.js'),import('/src/printEvidenceV80.js'),import('/src/projectPackageV81.js')]);let s=window.BoxStudioEditor.getState();s.structure=defaultsForTemplate('straight-tuck-end');const {PAPER_PRESETS_V92}=await import('/src/paperTwoSideV92.js'),paper=PAPER_PRESETS_V92.find(p=>p.id==='black-kraft-duplex-v92');s.structure.materialId=paper.id;s.structure.paperV77=structuredClone(paper);s.structure.thickness=paper.thickness;s.structure.windowV89=(await import('/src/physicalWindowV89.js')).defaultWindowV89(generateGeometry(s.structure));s.elements=[];s.projectName='升级连续性纸盒';s.projectId='round11-to-round12-box';s=createArtworkPathV86(s,generateGeometry(s.structure),'front',[pathCornerV86([12,12]),{kind:'smooth',p:[34,25],in:[30,21],out:[38,29]},pathCornerV86([50,12])],{closed:true,id:'v87-migrate-path',style:{fill:'#d25842',stroke:'#24508b',strokeWidth:.65}});
  const {createCompoundV87,rectangleNodesV87,ellipseNodesV87}=await import('/src/compoundPathV87.js');const geom=generateGeometry(s.structure);
  s=createArtworkPathV86(s,geom,'front',rectangleNodesV87(15,75,80,55),{closed:true,id:'r6-migrate-badge',style:{fill:'#b75a36',stroke:'none',strokeWidth:.1}});
  s=createArtworkPathV86(s,geom,'front',ellipseNodesV87(37,100,7),{closed:true,id:'r6-migrate-hole-left',style:{fill:'#111111',stroke:'none',strokeWidth:.1}});
  s=createArtworkPathV86(s,geom,'front',ellipseNodesV87(73,100,7),{closed:true,id:'r6-migrate-hole-right',style:{fill:'#111111',stroke:'none',strokeWidth:.1}});
  s=createCompoundV87(s,geom,['r6-migrate-badge','r6-migrate-hole-left','r6-migrate-hole-right'],{operation:'subtract',baseId:'r6-migrate-badge',makeId:()=> 'upgrade-boolean'});s.selectedId='v87-migrate-path';const {advancedTextSpecimenV92,TEXT_PRESETS_ADVANCED_V92}=await import('/src/textPresetsV92.js');const rich={...advancedTextSpecimenV92(TEXT_PRESETS_ADVANCED_V92[0],90,44),id:'r11-rich-label',type:'text',group:'artwork',panelId:'back',x:10,y:10,r:0,fill:'#333333'};s.elements.push(rich);const {saveSpecimenV82}=await import('/src/personalSpecimensV82.js');saveSpecimenV82(localStorage,'R11 原生高级文字',rich,'user-r11-advanced');await(await import('/src/fontSystemV74.js')).prepareFontsV74(s);
  const c=document.createElement('canvas');c.width=c.height=16;c.getContext('2d').fillRect(0,0,16,16);const photo=new File([await new Promise(r=>c.toBlob(r))],'migration-proof.png',{type:'image/png',lastModified:1710000000000});const sha=await packageShaV81(await photo.arrayBuffer());await savePrintFileV80(sha,photo);s.printProofsV80=[{photoName:photo.name,photoSha256:sha,status:'UNVERIFIED_TEST_FIXTURE',isoGrade:null,createdAt:new Date().toISOString()}];window.BoxStudioEditor.commitState(s);
 });
 const kitShelf=await p.evaluate(async()=>{const k=await import('/src/cartonKitsV90.js');k.saveCartonKitV90(localStorage,{...structuredClone(k.CARTON_KITS_V90[0]),id:'user-r11-to-r12-kit',name:'R11 多面个人套件'});return k.readCartonKitsV90(localStorage);});check(kitShelf.length===1&&kitShelf[0].slots.length===3,'Actual R11 personal multi-face carton kit persisted');
 const richShelf=await p.evaluate(async()=> (await import('/src/personalSpecimensV82.js')).readShelfV82(localStorage));check(richShelf.length===1&&richShelf[0].specimen.textRunsV77.some(r=>r.scriptV92==='super'),'Actual R11 advanced personal specimen stored');const box=await boxState(p);check(box.paper?.schema==='boxstudio.paper-inside-v92'&&box.rich.runs.some(r=>r.scriptV92==='super'),'Actual R11 dual-sided paper and advanced rich text included in original box project');check(box.path.closed&&box.hash?.length===64&&box.compound?.operands.length===3&&box.compound.mode==='live'&&box.physicalWindow?.radius>0,'Round eleven project contains actual cubic path, live compound operands, physical window and attachment bytes');
 await project(p);const boxZip=await native.capture('boxstudio-box-project.zip',()=>p.locator('[data-v81-export]').click());check((await inspectProjectPackageV81(boxZip)).assets.length===1,'Round eleven actual box ZIP has its original attachment');await hide(p);await p.close();
 p=await tab(ca,'/marks');
 await p.evaluate(async()=>{
  const [{standaloneMarkUiV67:m},{createMarkDocumentV67,setMarkArtboardV67},{syncMarkFacesV74,switchMarkFaceV74}]=await Promise.all([import('/src/standaloneMarkUiV67.js'),import('/src/standaloneMarksV67.js'),import('/src/markFacesV74.js')]);let s=syncMarkFacesV74(createMarkDocumentV67());s.projectName='升级连续性正侧唛';s.projectId='round11-to-round12-marks';s.variables.sku='000087';s.elements[0].template='FRONT {{sku}}';s.elements=s.elements.slice(0,1);s=switchMarkFaceV74(syncMarkFacesV74(s),'side',setMarkArtboardV67);s.elements=s.elements.slice(0,1);s.elements[0].template='SIDE {{sku}}';s.elements[0].fontIdV74='lato';s.elements[0].textRunsV77=[{start:0,end:4,fontId:'lato',fontSize:7,bold:true,italic:false,underline:true,strike:false,color:'#315cda',trackingV92:120,baselineV92:50}];s.elements[0].textStyleV76={...(s.elements[0].textStyleV76||{}),paragraphSpacingV92:12};const {prepareMotifV92,placeMotifV92}=await import('/src/motifLibraryV92.js');let i=0;s=placeMotifV92(syncMarkFacesV74(s),null,prepareMotifV92('motif-pear',{mode:'marks',size:32}),{target:'both',placement:'auto',makeId:()=> 'r11-motif-'+(++i)}).state;await(await import('/src/fontSystemV74.js')).prepareFontsV74(s);m.commit(syncMarkFacesV74(s));const blocks=await import('/src/markBlocksV89.js');blocks.saveMarkBlockV89(localStorage,blocks.captureMarkBlockV89(m.getState(),[m.getState().elements[0].id],'旧版组件迁移测试',{makeId:()=> 'r11-to-r12-block'}));
 });
 const mark=await markState(p),oldBlocks=await p.evaluate(async()=> (await import('/src/markBlocksV89.js')).readMarkBlocksV89(localStorage));check(oldBlocks.length===1&&oldBlocks[0].elements[0].template==='SIDE {{sku}}','Actual R11 local reusable mark shelf contains native variable expression');check(mark.sku==='000087'&&mark.faces.front[0][1]==='FRONT {{sku}}'&&mark.faces.side[0][1]==='SIDE {{sku}}','Round eleven has two independent mark faces and leading zeros');check(mark.faces.front.some(e=>e[6]?.startsWith('motif-pear-part-'))&&mark.faces.side.some(e=>e[6]?.startsWith('motif-pear-part-'))&&mark.faces.side[0][5][0].trackingV92===120,'Actual R11 registered original vector parts and advanced text coexist on both marks faces');
 await project(p);const marksZip=await native.capture('boxstudio-marks-project.zip',()=>p.locator('[data-v81-export]').click());check((await inspectProjectPackageV81(marksZip)).manifest.kind==='marks','Visible marks ZIP preserves independent workspace');await hide(p);await p.close();
 await close();server=await startPreview({root:newRoot});const nextIdentity=await(await fetch(PREVIEW_URL+'/release.json')).json();check(nextIdentity.candidateRound===12||process.env.ALLOW_SAME_BUILD==='1','Actual round twelve candidate on unchanged origin');
 p=await tab(ca,'/box');
 if(process.env.ALLOW_SAME_BUILD!=='1'){await p.waitForFunction(()=>document.title.includes('R12')&&document.title.includes('本地候选'));check(await p.evaluate(()=>document.querySelector('meta[name="boxstudio-candidate-round"]')?.content==='12'),'Actual candidate title and metadata identify Round 12');}
 assert.deepEqual(await boxState(p),box);check(true,'Same-browser upgrade retains box editable path, live compound operands and attachment bytes');assert.deepEqual(await p.evaluate(async()=> (await import('/src/cartonKitsV90.js')).readCartonKitsV90(localStorage)),kitShelf);check(true,'Same-origin upgrade retains R11 personal carton kit with all native slots');assert.deepEqual(await p.evaluate(async()=> (await import('/src/personalSpecimensV82.js')).readShelfV82(localStorage)),richShelf);check(true,'Same-origin upgrade retains R11 personal advanced specimen exact metadata');await p.close();
 p=await tab(ca,'/marks');assert.deepEqual(await markState(p),mark);check(true,'Same-browser upgrade retains both mark faces and rich text');assert.deepEqual(await p.evaluate(async()=> (await import('/src/markBlocksV89.js')).readMarkBlocksV89(localStorage)),oldBlocks);check(true,'Same-origin upgrade retains R11 reusable mark library');await p.close();
 const cb=await browser.createBrowserContext();p=await tab(cb,'/box');check((await boxState(p)).projectId!==box.projectId,'New browser profile has separate local data, not deleted old work');check((await p.evaluate(async()=> (await import('/src/cartonKitsV90.js')).readCartonKitsV90(localStorage))).length===0,'Independent browser profile preserves separation of carton kit shelf and project backups');
 await restore(p,'boxstudio-box-project.zip');assert.deepEqual(await boxState(p),box);check(true,'Actual prior box ZIP restores exact editable path, dual-sided paper, native advanced text, live compound operands and attachment SHA into new build');
 await p.screenshot({path:out+'/restored-box.png'});await p.close();
 p=await tab(cb,'/marks');check((await markState(p)).projectId!==mark.projectId,'Clean mark workspace initially independent');check((await p.evaluate(async()=> (await import('/src/markBlocksV89.js')).readMarkBlocksV89(localStorage))).length===0,'Personal shelf is local and separate from editable project archive');
 await restore(p,'boxstudio-marks-project.zip');assert.deepEqual(await markState(p),mark);check(true,'Actual prior marks ZIP restores front, side, SKU zeroes and mixed formatting');
 await p.screenshot({path:out+'/restored-marks.png'});await p.close();
 p=await tab(cb,'/box');assert.deepEqual(await boxState(p),box);check(true,'Separate mark restore leaves restored carton and attachment unchanged');await p.close();
 check(errors.length===0,'No uncaught app errors: '+errors.join(';'));
 await writeFile(out+'/results.json',JSON.stringify({status:'PASS',oldIdentity,nextIdentity,checks,errors,boxAttachmentSha256:box.hash},null,2));
 console.log('PASS actual preview migration',checks.length);
}finally{await native?.dispose();await browser?.close();await close();await rm(temp,{recursive:true,force:true});}
