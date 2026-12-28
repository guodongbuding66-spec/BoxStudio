// Current public /box, actual file input + warning acknowledgement + native
// download. Original V60/V61 compatibility checks retain their own fixtures.
import assert from 'node:assert/strict';
import {mkdir,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {resolve} from 'node:path';
import {tmpdir} from 'node:os';
import puppeteer from 'puppeteer-core';
import {createPreviewServer} from '../scripts/local-preview/serve-preview.mjs';
import {nativeDownloadsV74} from './native-download-v74.mjs';
import {verifyHandoffV86,handoffRevisionV86} from '../src/productionHandoffV86.js';
import {readPackageZipV81} from '../src/projectPackageV81.js';
const root=resolve(process.argv[3]||'.'),out=resolve('artifacts/v114-receiver-legacy/public');
await mkdir(out,{recursive:true});const temp=await mkdtemp(resolve(tmpdir(),'bs-r33-native-')),server=createPreviewServer(root);await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await puppeteer.launch({executablePath:process.argv[2]||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-webgl','--disable-gpu']});
const checks=[],errors=[],alerts=[],ck=(v,m)=>{assert.ok(v,m);checks.push(m);console.log('PASS',m);};let native;
try{
 const ctx=await browser.createBrowserContext(),p=await ctx.newPage();p.setDefaultTimeout(40000);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',async d=>{alerts.push(d.message());await d.dismiss();});
 let mobile=false;const click=async s=>{const h=await p.waitForSelector(s,{visible:true});await h.scrollIntoView();if(mobile)await h.tap();else await h.click();await h.dispose();};
 await p.setViewport({width:1440,height:980});await p.goto('http://127.0.0.1:'+server.address().port+'/box');
 await p.waitForFunction(()=>window.BoxStudioEditor&&window.BoxStudioV60&&window.BoxStudioV86Handoff);
 const upload=await p.evaluate(async()=>{
  const [{defaultsForTemplate,generateGeometry},{upsertPanelFillV61}]=await Promise.all([import('/src/geometry.js'),import('/src/artworkStudioV61.js')]);const ed=window.BoxStudioEditor,s=ed.getState();
  Object.assign(s,{structure:defaultsForTemplate('fefco-0427'),elements:[],dielineV38:null,topologyV39:null,hiddenGroups:{},lockedGroups:{dieline:true},selectedId:null,projectName:'R33 · 原创透明彩样',projectId:'r33-receiver-synthetic',customerProfileId:'artwork',packagingRuleProfileId:'artwork',markTemplateId:null,lockedVariables:[],activeProductionJobId:null,markEditorPanelId:'base',page:'editor',editorTab:'Design'});s.exportOptions.pdfxMode='off';
  const g=generateGeometry(s.structure);const fill=upsertPanelFillV61(s,g,'base','#0f766e');fill.selectedId=fill.elements[0].id;ed.commitState(fill);ed.navigate('editor','Design');
  const c=document.createElement('canvas');c.width=1200;c.height=600;const x=c.getContext('2d');x.fillStyle='#1d4ed8';x.fillRect(120,80,960,440);x.clearRect(440,190,320,220);return c.toDataURL('image/png').split(',')[1];
 });
 await writeFile(out+'/uploaded.png',Buffer.from(upload,'base64'));await p.waitForSelector('#v60ArtworkFile');await(await p.$('#v60ArtworkFile')).uploadFile(out+'/uploaded.png');
 await p.waitForFunction(()=>window.BoxStudioEditor.getState().elements.some(e=>e.type==='image'));
 const data=await p.evaluate(async()=>{const{generateGeometry}=await import('/src/geometry.js'),s=window.BoxStudioEditor.getState(),g=generateGeometry(s.structure),i=s.elements.find(e=>e.type==='image');return{picture:i,base:g.panelMap.base,board:[g.width,g.height],state:s};});
 const picture=data.picture;ck(picture.panelId==='base'&&picture.pixelWidth===1200&&picture.pixelHeight===600&&picture.mime==='image/png'&&picture.pdfTransparencyFlattened,'Actual browser upload: original 1200×600 transparent PNG and legacy companion metadata');
 ck(await p.$eval('#designSvg',e=>Boolean(e.querySelector('[data-v61-panel-fill="base"]')&&e.querySelector('[data-v60-image] image'))),'Real editor displays vector color and uploaded image');
 await writeFile(out+'/project-image.png',Buffer.from(picture.src.split(',')[1],'base64'));
 const {src,pdfSrc,...pictureInfo}=picture;await writeFile(out+'/fixture.json',JSON.stringify({picture:pictureInfo,base:data.base,board:data.board},null,2));
 const prior=await handoffRevisionV86(data.state);
 await click('[data-v63-stage="Export"]');await click('#exportPdf');await p.waitForFunction(()=>window.BoxStudioEditor.getState().structure.template==='fefco-0427');
 ck(alerts.some(m=>m.includes('四个真实插孔')),'Actual old combined PDF button reports the four-slot refusal');
 await click('[data-v63-stage="Structure"]');
 const ready=()=>p.waitForFunction(()=>!document.querySelector('[data-v86-refresh]')?.disabled&&['warning','error','pass'].includes(document.querySelector('[data-v86-badge]')?.dataset.tone));
 async function currentDownload(label){
  await click('[data-v77-workbench]');await click('dialog [data-v86-handoff]');await ready();
  if(!await p.$eval('[data-v87-artwork-pdf]',e=>e.checked)){await click('[data-v87-artwork-pdf]');await ready();}
  const info=await p.$eval('.v86-handoff',e=>({err:Number(e.querySelector('[data-v86-errors]').textContent),list:e.querySelector('[data-v86-check-list]').textContent,bleed:e.querySelector('[data-v86-bleed]').value,mode:e.querySelector('[data-v88-color-mode]').value,overflow:e.scrollWidth-e.clientWidth}));
  ck(info.err===0&&info.bleed==='0'&&info.mode==='rgb'&&info.list.includes('四插孔'),label+' genuine separately registered RGB handoff, zero actual bleed, no blockers');
  ck(info.overflow<=2&&await p.$eval('[data-v86-download]',e=>e.disabled),label+' fits viewport and warning must be acknowledged');await p.screenshot({path:out+'/'+label+'-handoff.png'});await click('[data-v86-accept]');await p.waitForSelector('[data-v86-download]:not([disabled])');
  native=await nativeDownloadsV74(browser,ctx,await mkdtemp(resolve(temp,'dl-')));const z=await native.capture('boxstudio-production-handoff.zip',()=>click('[data-v86-download]'),120000);await native.dispose();native=null;
  const v=await verifyHandoffV86(z),m=v.manifest,files=readPackageZipV81(z);
  ck(m.receiverSlotsV102?.slots?.length===4&&m.receiverPdfBytesV103?.status==='verified-native-bytes'&&m.receiverPdfBytesV103.fullReceiverClipOperations===2&&m.includesArtworkPdf,label+' actual downloaded ZIP, two native even-odd four-hole clips verified from bytes');
  for(const [name,path]of [['artwork.svg','artwork/print.svg'],['artwork.pdf','artwork/print.pdf'],['dieline.svg','structure/dieline.svg'],['dieline.pdf','structure/dieline.pdf'],['dieline.dxf','structure/dieline.dxf'],['report.json','review/report.json']])await writeFile(out+'/'+label+'-'+name,files.get(path));await writeFile(out+'/'+label+'-handoff.zip',z);
  const svg=new TextDecoder().decode(files.get('artwork/print.svg')),pdf=new TextDecoder('latin1').decode(files.get('artwork/print.pdf'));
  ck(svg.includes(src)&&pdf.includes('/SMask'),'Native SVG preserves original project PNG bytes; PDF uses true alpha soft mask, not white JPEG companion');
  ck(await handoffRevisionV86(await p.evaluate(()=>window.BoxStudioEditor.getState()))===prior,'Export does not mutate the real authored project');
  await click('.v86-handoff [data-close]');
  return files;
 }
 const desktop=await currentDownload('desktop');
 mobile=true;await p.setViewport({width:390,height:844,hasTouch:true,isMobile:true});await p.waitForFunction(()=>window.BoxStudioEditor&&window.BoxStudioV86Handoff&&window.BoxStudioEditor.getState().projectId==='r33-receiver-synthetic');await click('[data-v63-stage="Structure"]');
 const small=await currentDownload('390');for(const name of ['artwork/print.svg','artwork/print.pdf','structure/dieline.svg','structure/dieline.pdf','structure/dieline.dxf'])assert.deepEqual(small.get(name),desktop.get(name),name+' native bytes differ between viewports');ck(true,'Desktop and real touch export all five native files byte-identically');
 ck(!errors.length,'no uncaught browser errors');await writeFile(out+'/browser.json',JSON.stringify({status:'PASS',checks,errors,alerts},null,2));console.log('PASS R33 actual registered PNG/vector handoff desktop + 390',checks.length);
}finally{await native?.dispose();await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));await rm(temp,{recursive:true,force:true});}
