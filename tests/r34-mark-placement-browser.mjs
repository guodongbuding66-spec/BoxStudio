// Actual user-entry /box and /marks; trusted desktop click and 390px touch.
// Synthetic fixtures only. Safe automatic placement is distinct from manual drag.
import assert from 'node:assert/strict';
import {createReadStream} from 'node:fs';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import http from 'node:http';
import puppeteer from 'puppeteer-core';
import {nativeDownloadsV74} from './native-download-v74.mjs';
import {rectanglesOverlapV66} from '../src/shippingMarkLayoutV66.js';
const root=resolve(process.argv[3]||'.'),out=resolve('artifacts/r34-mark-placement'),types={'.mjs':'text/javascript','.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://local').pathname,file=resolve(root,'.'+(['/','/box','/marks'].includes(p)?'/index.html':p));if(!file.startsWith(root+'/'))return res.writeHead(403).end();res.setHeader('content-type',types[extname(file)]||'application/octet-stream');createReadStream(file).on('error',()=>res.writeHead(404).end()).pipe(res);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));await mkdir(out,{recursive:true});
const base='http://127.0.0.1:'+server.address().port,chrome=process.argv[2]||'/usr/bin/chromium';
const checks=[],records=[],entry=process.env.R34_ENTRY||'both',onlyView=process.env.R34_VIEW||'';
assert.ok(['both','box','marks'].includes(entry)&&['','desktop','mobile'].includes(onlyView));
const resultFile=resolve(out,onlyView||entry!=='both'?'results-'+(onlyView||'all')+'-'+entry+'.json':'results.json');
const pass=(ok,label)=>{assert.ok(ok,label);checks.push(label);console.log('R34:',label);};
const rect=e=>[e.x,e.y,e.w,e.h];
const observed=p=>p.evaluate(()=>window.r34Trusted||[]);
async function activate(p,s,mobile){
 await p.waitForSelector(s,{visible:true,timeout:90000});
 if(mobile){await p.$eval(s,e=>e.scrollIntoView({block:'center',inline:'center',behavior:'instant'}));await p.tap(s);}
 else await p.locator(s).setTimeout(90000).click();
}
const visible=(p,s)=>p.$eval(s,e=>{const r=e.getBoundingClientRect();return !!(r.width&&r.height&&getComputedStyle(e).visibility!=='hidden');}).catch(()=>false);
const bState=p=>p.evaluate(()=>({state:window.BoxStudioEditor.getState(),history:window.BoxStudioEditor.getHistory()}));
const mState=p=>p.evaluate(async()=>{const {standaloneMarkUiV67:m}=await import('/src/standaloneMarkUiV67.js');return{state:m.getState(),history:m.getHistory()};});
async function openBoxLibrary(p,mobile){
 await p.waitForSelector('[data-v58-marks-studio]');
 if(mobile&&!await visible(p,'[data-v58-mark-panel]'))await activate(p,'[data-v94-mobile-panel="left"]',mobile);
 if(mobile&&await visible(p,'[data-v66-presets-toggle]')&&await p.$eval('[data-v66-presets-toggle]',b=>b.getAttribute('aria-expanded'))!=='true')await activate(p,'[data-v66-presets-toggle]',mobile);
 await p.waitForSelector('[data-v58-mark-panel]',{visible:true});await p.waitForSelector('[data-v58-mark="crn"]',{visible:true});
}
async function closeBoxLibrary(p,mobile){if(mobile&&await visible(p,'[data-v94-mobile-return]'))await activate(p,'[data-v94-mobile-return]',mobile);}
async function boxSelectFace(p,id){assert.ok(await visible(p,'[data-v58-mark-panel]'));await p.select('[data-v58-mark-panel]',id);assert.equal(await p.$eval('[data-v58-mark-panel]',e=>e.value),id);}
async function openMarkLibrary(p,mobile){
 if(mobile&&!await visible(p,'[data-library-tab="components"]'))await activate(p,'[data-mark-mobile-library]',mobile);
 if(!await visible(p,'[data-mark-insert="crn"]'))await activate(p,'[data-library-tab="components"]',mobile);
 await p.waitForSelector('[data-mark-insert="crn"]',{visible:true});
}
async function closeMarkLibrary(p,mobile){if(mobile&&await visible(p,'dialog[open] [data-close]'))await activate(p,'dialog[open] [data-close]',mobile);}
const newObjects=(before,after)=>after.elements.filter(e=>!before.elements.some(o=>o.id===e.id));
const sameExisting=(before,after)=>before.elements.every(e=>JSON.stringify(after.elements.find(a=>a.id===e.id))===JSON.stringify(e));
function clearance(rows,occupied){return rows.every((e,i)=>[...occupied,...rows.slice(0,i)].filter(a=>a.panelId===e.panelId).every(o=>!rectanglesOverlapV66(e,o,3)));}
let browser;
try{
 browser=await puppeteer.launch({executablePath:chrome,timeout:90000,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const [view,mobile] of [['desktop',false],['mobile',true]].filter(([name])=>!onlyView||name===onlyView)){
  const dir=resolve(out,view),context=await browser.createBrowserContext(),p=await context.newPage(),errors=[];
  p.setDefaultTimeout(90000);p.setDefaultNavigationTimeout(120000);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>{errors.push('Unexpected browser dialog: '+d.message());void d.dismiss();});
  await p.setViewport({width:mobile?390:1440,height:mobile?844:960,isMobile:mobile,hasTouch:mobile});
  // Attach trusted event witness before every true navigation/reload.
  await p.evaluateOnNewDocument(()=>{window.r34Trusted=[];document.addEventListener('click',e=>{const b=e.target.closest?.('[data-v58-mark="crn"],[data-mark-insert="crn"]');if(b){const r=b.getBoundingClientRect();window.r34Trusted.push({trusted:e.isTrusted,size:[r.width,r.height],viewport:[innerWidth,innerHeight]});}},true);});
  const record={view};records.push(record);
  try{
   if(entry!=='marks'){
   await p.goto(base+'/box',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.BoxStudioEditor&&window.BoxStudioV77);
   const origin=await p.evaluate(async()=>{const {prepareTemplateStateV47}=await import('/src/productExperienceV47.js'),{generateGeometry}=await import('/src/geometry.js');const s=prepareTemplateStateV47(window.BoxStudioEditor.getState(),'mailer-150010',{length:320,width:220,height:80});s.smartGuidesV77=true;s.variables.crn='R34-CRN';s.variables.sku='R34-ITEM';s.variables.qrValue='R34-QR';s.exportOptions={...s.exportOptions,outlineText:false,pdfxMode:'off'};window.BoxStudioEditor.commitState(s);window.BoxStudioEditor.navigate('editor','Marks');const g=generateGeometry(s.structure),lid=g.panelMap.lid;return{x:lid.x,y:lid.y,w:lid.w,h:lid.h,page:[g.width,g.height]};});
   await p.waitForSelector('[data-v58-marks-studio]');
   // An explicitly selected shipping face remains independent from a
   // different, visible multi-face graphic editing scope.
   if(!mobile){
    await activate(p,'[data-box-scope-mode="multi"]',false);await activate(p,'[data-box-scope-choose]',false);
    await p.waitForSelector('dialog[open] [data-box-face-all]',{visible:true});await activate(p,'dialog[open] [data-box-face-all]',false);await activate(p,'dialog[open] [data-box-face-apply]',false);
    pass(await p.$eval('[data-box-scope-mode="multi"]',e=>e.getAttribute('aria-pressed')==='true'||e.classList.contains('active')),view+' independent actual multi-face scope selected');
   }
   await openBoxLibrary(p,mobile);await boxSelectFace(p,'lid');
   const boxInitial=await bState(p),boxScale=await p.$eval('#designSvg',e=>Math.hypot(e.getScreenCTM().a,e.getScreenCTM().b));
   for(let i=0;i<2;i++){
    await openBoxLibrary(p,mobile);await boxSelectFace(p,'lid');const before=await bState(p);
    await activate(p,'[data-v58-mark="crn"]',mobile);
    await p.waitForFunction(n=>window.BoxStudioEditor.getState().elements.length>=n+1,{},before.state.elements.length);
    const after=await bState(p),added=newObjects(before.state,after.state),wanted=i===0?[5,141,100,22]:[108,141,100,22];
    pass(added.length===1&&added[0].panelId==='lid'&&JSON.stringify(rect(added[0]))===JSON.stringify(wanted),view+' box real click '+(i+1)+' stays on selected face at exact safe mm');
    pass(after.history.index===before.history.index+1&&sameExisting(before.state,after.state),view+' box one history step and prior artwork untouched');
    await p.waitForFunction(()=>document.querySelector('[data-v58-placement-status]')?.textContent.includes('自动占位间隔 ≥ 3 mm'));
    await openBoxLibrary(p,mobile);const status=await p.$eval('[data-v58-placement-status]',e=>({text:e.textContent,visible:!!e.getBoundingClientRect().height,role:e.getAttribute('role')}));
    pass(status.visible&&status.role==='status'&&status.text.includes('X '+wanted[0]+' / Y '+wanted[1]),view+' box visible physical placement feedback');
   }
   const boxAfter=await bState(p),boxRows=newObjects(boxInitial.state,boxAfter.state);
   pass(clearance(boxRows,boxInitial.state.elements)&&boxRows[0].y===138+3&&boxRows[1].x-(boxRows[0].x+boxRows[0].w)===3,view+' box both CRNs exactly 3mm from barcode and each other');
   const boxEvents=await observed(p);pass(boxEvents.length===2&&boxEvents.every(e=>e.trusted&&Math.min(...e.size)>=44),view+' box trusted real '+(mobile?'touch':'click')+' and ≥44px targets');
   await p.screenshot({path:dir+'-box-placement.png'});await closeBoxLibrary(p,mobile);
   await activate(p,'#undo',mobile);pass((await bState(p)).state.elements.length===boxAfter.state.elements.length-1,view+' box actual undo removes exactly second mark');
   await activate(p,'#redo',mobile);pass(JSON.stringify((await bState(p)).state.elements)===JSON.stringify(boxAfter.state.elements),view+' box redo restores exact coordinates');
   await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.BoxStudioEditor&&window.BoxStudioV77);
   // /box intentionally reopens Structure. Check persisted artwork before
   // using the actual stage control to return to the marks workbench.
   pass(JSON.stringify((await bState(p)).state.elements)===JSON.stringify(boxAfter.state.elements),view+' box reload preserves both editable positions');
   if((await bState(p)).state.editorTab!=='Marks')await activate(p,'[data-v63-stage="Marks"]',mobile);
   await p.waitForSelector('[data-v58-marks-studio]');
   await closeBoxLibrary(p,mobile);await activate(p,'[data-v63-stage="Export"]',mobile);
   const boxDir=resolve(dir,'box');await mkdir(boxDir,{recursive:true});const nativeB=await nativeDownloadsV74(browser,context,boxDir);
   const svg=await nativeB.capture('boxstudio-production.svg',()=>activate(p,'#exportSvg',mobile),90000);
   console.log('R34:',view,'box SVG native bytes',svg.length);
   // V60's real SVG route captures the full Design SVG and deliberately
   // returns to Design. Reopen the real Export stage for native PDF.
   if((await bState(p)).state.editorTab!=='Export')await activate(p,'[data-v63-stage="Export"]',mobile);
   await p.waitForSelector('#exportPdf',{visible:true});
   const pdf=await nativeB.capture('boxstudio-production-1to1.pdf',()=>activate(p,'#exportPdf',mobile),90000);
   pass(svg.length>1000&&new TextDecoder().decode(pdf.slice(0,8)).startsWith('%PDF-'),view+' box actual native SVG/PDF complete');await nativeB.dispose();
   const boxRecord={origin,scale:boxScale,events:boxEvents,crn:'CRN: R34-CRN',rows:boxRows.map(e=>({id:e.id,rect:rect(e)})),barcode:{id:'barcodeQr',rect:[25,58,250,80]},svgBytes:svg.length,pdfBytes:pdf.length};
   record.box=boxRecord;await writeFile(resolve(dir,'box-proof.json'),JSON.stringify(boxRecord,null,2));
   // Crowded separate synthetic fixture: nothing mutates on failed placement.
   await p.evaluate(()=>{const ed=window.BoxStudioEditor,s=ed.getState();s.elements=s.elements.filter(e=>e.panelId!=='lid');s.elements.push({id:'crowded-lid',type:'shape',group:'artwork',panelId:'lid',x:5,y:5,w:310,h:210,r:0,fill:'#ccc'});s.selectedId='crowded-lid';ed.commitState(s);ed.navigate('editor','Marks');});
   await openBoxLibrary(p,mobile);await boxSelectFace(p,'lid');const boxBlocked=await bState(p);await activate(p,'[data-v58-mark="crn"]',mobile);
   await p.waitForFunction(()=>document.querySelector('[data-mark-error]')?.textContent.includes('没有足够空位'));
   pass(await p.$eval('[data-mark-error]',e=>e.getAttribute('role')==='alert'&&!!e.getBoundingClientRect().height)&&JSON.stringify(await bState(p))===JSON.stringify(boxBlocked),view+' box crowded target explicit failure, entire project and history unchanged');
   await closeBoxLibrary(p,mobile);
   }
   // Actual standalone entry, with measured low zoom where prior 3mm vanished.
   if(entry!=='box'){
   await p.goto(base+'/marks',{waitUntil:'domcontentloaded'});await p.waitForSelector('[data-mark-board] svg');
   await p.evaluate(async()=>{const {standaloneMarkUiV67:m}=await import('/src/standaloneMarkUiV67.js'),{createMarkDocumentV67:d,setMarkArtboardV67:size}=await import('/src/standaloneMarksV67.js');const s=size(d('blank'),240,180);s.variables.crn='R34-MARK';s.elements=[{id:'standalone-obstacle',type:'shape',group:'marks',panelId:'label',x:8,y:8,w:70,h:22,r:0}];s.selectedId='standalone-obstacle';m.commit(s);m.fit();});
   for(let i=0;i<25&&await p.$eval('[data-mark-board] svg',s=>s.getBoundingClientRect().width/240)>1.65;i++)await activate(p,'[data-mark-zoom="-1"]',mobile);
   const markScale=await p.$eval('[data-mark-board] svg',s=>s.getBoundingClientRect().width/240);
   pass(markScale>0&&markScale<=1.65&&3*markScale<6,view+' marks real zoom measures 3mm below existing 6px tolerance');
   await openMarkLibrary(p,mobile);const markInitial=await mState(p);
   for(let i=0;i<2;i++){
    await openMarkLibrary(p,mobile);const before=await mState(p);
    await activate(p,'[data-mark-insert="crn"]',mobile);await p.waitForFunction(n=>window.BoxStudioV67.getMarkState().elements.length>=n+1,{},before.state.elements.length);
    const after=await mState(p),added=newObjects(before.state,after.state),wanted=i===0?[81,8,100,22]:[8,33,100,22];
    pass(added.length===1&&JSON.stringify(rect(added[0]))===JSON.stringify(wanted)&&added[0].panelId==='label',view+' standalone real click '+(i+1)+' preserves safe mm at low zoom');
    pass(after.history.index===before.history.index+1&&sameExisting(before.state,after.state),view+' standalone one history step and prior art unchanged');
    await p.waitForFunction(()=>document.querySelector('[data-v67-toast]')?.textContent.includes('占位间隔 ≥ 3 mm'));
    pass(await p.$eval('[data-v67-toast]',(e,wanted)=>e.dataset.show==='true'&&e.textContent.includes('X '+wanted[0]+' mm / Y '+wanted[1]+' mm'),wanted),view+' standalone visible exact placement feedback');
   }
   const markAfter=await mState(p),markRows=newObjects(markInitial.state,markAfter.state),markEvents=await observed(p);
   pass(clearance(markRows,markInitial.state.elements)&&markRows[0].x===78+3&&markRows[1].y===30+3,view+' standalone exact 3mm interval from obstacle/neighbor');
   pass(markEvents.length===2&&markEvents.every(e=>e.trusted&&Math.min(...e.size)>=44),view+' standalone trusted real '+(mobile?'touch':'click')+' and ≥44px controls');
   await closeMarkLibrary(p,mobile);await p.screenshot({path:dir+'-standalone-placement.png'});await activate(p,'[data-mark-undo]',mobile);pass((await mState(p)).state.elements.length===markAfter.state.elements.length-1,view+' mark undo one actual object');await activate(p,'[data-mark-redo]',mobile);pass(JSON.stringify((await mState(p)).state.elements)===JSON.stringify(markAfter.state.elements),view+' mark redo exact editable coordinates');
   await p.reload({waitUntil:'domcontentloaded'});await p.waitForSelector('[data-mark-board] svg');pass(JSON.stringify((await mState(p)).state.elements)===JSON.stringify(markAfter.state.elements),view+' mark true reload preserves exact layout');
   await activate(p,'#quickExport',mobile);await p.waitForSelector('dialog[open] [data-export="svg"]',{visible:true});
   const markDir=resolve(dir,'marks');await mkdir(markDir,{recursive:true});const nativeM=await nativeDownloadsV74(browser,context,markDir);
   const msvg=await nativeM.capture('boxstudio-mark.svg',()=>activate(p,'dialog[open] [data-export="svg"]',mobile),90000),mpdf=await nativeM.capture('boxstudio-mark-1to1.pdf',()=>activate(p,'dialog[open] [data-export="pdf"]',mobile),90000);await nativeM.dispose();const actualSvgText=new TextDecoder().decode(msvg);
   pass(actualSvgText.startsWith('<svg ')&&actualSvgText.trimEnd().endsWith('</svg>')&&markRows.every(e=>actualSvgText.includes('data-mark-object="'+e.id+'"'))&&new TextDecoder().decode(mpdf.slice(0,8)).startsWith('%PDF-'),view+' standalone actual native SVG/PDF complete');await activate(p,'dialog[open] [data-close]',mobile);
   const markRecord={origin:{x:0,y:0,page:[240,180]},scale:markScale,events:markEvents,crn:'CRN: R34-MARK',rows:markRows.map(e=>({id:e.id,rect:rect(e)})),obstacle:{id:'standalone-obstacle',rect:[8,8,70,22]},svgBytes:msvg.length,pdfBytes:mpdf.length};
   record.marks=markRecord;await writeFile(resolve(dir,'marks-proof.json'),JSON.stringify(markRecord,null,2));
   await p.evaluate(async()=>{const {standaloneMarkUiV67:m}=await import('/src/standaloneMarkUiV67.js'),s=m.getState();s.elements=[{id:'crowded-mark',type:'shape',group:'marks',panelId:'label',x:8,y:8,w:224,h:164,r:0}];s.selectedId='crowded-mark';m.commit(s);});
   await openMarkLibrary(p,mobile);const markBlocked=await mState(p);await activate(p,'[data-mark-insert="crn"]',mobile);await p.waitForFunction(()=>document.querySelector('[data-v67-toast]')?.textContent.includes('没有足够空位'));
   pass(await p.$eval('[data-v67-toast]',e=>e.dataset.show==='true'&&e.getAttribute('role')==='status')&&JSON.stringify(await mState(p))===JSON.stringify(markBlocked),view+' standalone crowded failure visible, project and history unchanged');
   await closeMarkLibrary(p,mobile);
   }
   pass(errors.length===0,view+' zero browser exceptions '+errors.join(';'));await writeFile(resultFile,JSON.stringify({checks,records},null,2));
  }catch(e){console.error('Failure',view,e);await p.screenshot({path:dir+'-failure.png'}).catch(()=>{});await writeFile(resolve(out,view+'-failure.html'),await p.content());throw e;}finally{await context.close();}
 }
 console.log('PASS R34 mark placement:',checks.length,'actual browser/physical workflow checks');
}finally{await writeFile(resultFile,JSON.stringify({checks,records},null,2));if(browser)await browser.close();server.close();}
