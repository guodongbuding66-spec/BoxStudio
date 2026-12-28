// No current catalog default includes PERF. This proof uses one explicit
// authored straight PERF in a detached validated native document, not a new
// model, project mutation, imported proprietary design or production approval.
import assert from 'node:assert/strict';
import {writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import puppeteer from 'puppeteer-core';
import {createPreviewServer} from '../scripts/local-preview/serve-preview.mjs';
import {modelGalleryRowsV107,modelGalleryInspectionV107} from '../src/modelGalleryV107.js';
const [chrome,dir='dist']=process.argv.slice(2),out='artifacts/v114-dieline-legend',rows=modelGalleryRowsV107().map(r=>{const m=modelGalleryInspectionV107(r.id),count=k=>m.doc.edges.filter(e=>e.lineType===k).length;return{id:r.id,perf:count('PERF'),glue:count('GLUE')};});
assert.equal(rows.length,39);assert.equal(rows.filter(r=>r.perf).length,0,'Default catalog has no PERF; report this rather than inventing a model.');assert.equal(rows.filter(r=>r.glue).length,19);
const root=resolve(dir),server=createPreviewServer(root);await new Promise(r=>server.listen(0,'127.0.0.1',r));await mkdir(out,{recursive:true});
const browser=await puppeteer.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const results=[],errors=[];
try{for(const w of [1280,390]){
 const p=await browser.newPage();p.on('pageerror',e=>errors.push(e.message));await p.setViewport({width:w,height:840,hasTouch:w===390,isMobile:w===390});
 await p.goto('http://127.0.0.1:'+server.address().port+'/src/dielineLegendV114.js');
 await p.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/v48Ui.css"><link rel="stylesheet" href="/src/v59Ui.css"><link rel="stylesheet" href="/src/modelGalleryV107.css"><body style="font:14px system-ui;margin:12px;background:#f2f5f8"><div id="native" class="v59-template-stage" data-v107-native-preview="true"></div><div id="fallback" class="v59-template-stage"></div></body>');
 const x=await p.evaluate(async()=>{
  const {modelGalleryInspectionV107,modelGallerySvgV107}=await import('/src/modelGalleryV107.js'),{validateDielineDocumentV38}=await import('/src/dielineCadV38.js'),{lineLegendV114,bindLineLegendV114}=await import('/src/dielineLegendV114.js'),{buildDielineSvgV38,buildDxfV38}=await import('/src/productionExportV38.js'),{previewSvgForTemplateV48}=await import('/src/productExperienceV48.js');
  const m=modelGalleryInspectionV107('glued-tray'),original=JSON.stringify(m.doc),doc=structuredClone(m.doc),base=m.geo.panelMap.base;
  doc.nodes.push({id:'r33-perf-a',x:base.x+base.w*.2,y:base.y+base.h*.5},{id:'r33-perf-b',x:base.x+base.w*.6,y:base.y+base.h*.5});
  doc.edges.push({id:'r33-proof-perf',a:'r33-perf-a',b:'r33-perf-b',lineType:'PERF',curve:'line'});
  const check=validateDielineDocumentV38(doc),native=document.querySelector('#native'),fallback=document.querySelector('#fallback');
  native.innerHTML='<section class="v107-config-preview"><div class="v107-preview-pair"><figure><div data-v107-config-2d>'+modelGallerySvgV107({...m,doc},'2d')+'</div><figcaption>独立合成的已编写 PERF 线</figcaption></figure></div></section>'+lineLegendV114(true);
  fallback.innerHTML='<div class="v59-stage-canvas">'+previewSvgForTemplateV48('glued-tray')+'</div>'+lineLegendV114(false);
  bindLineLegendV114(native,native.querySelector('[data-v107-config-2d]'));bindLineLegendV114(fallback,null);
  return{ok:check.ok,warnings:check.warnings.length,stats:check.stats,untouched:JSON.stringify(m.doc)===original,svgSource:buildDielineSvgV38(doc).includes('data-edge-id="r33-proof-perf"'),dxfSource:/(?:^|\n)8\nPERF\n/.test(buildDxfV38(doc))};
 });
 assert.ok(x.ok&&x.warnings===0&&x.stats.perf===1&&x.untouched&&x.svgSource&&x.dxfSource,'authored native PERF, actual serializers, no mutation');
 const read=()=>p.evaluate(()=>{const a=document.querySelector('#native [data-line-type="PERF"] path'),l=document.querySelector('#native [data-v114-line="PERF"] line');return{edge:a.dataset.edgeId,d:a.getAttribute('d'),actualDash:getComputedStyle(a).strokeDasharray,sampleDash:l.getAttribute('stroke-dasharray'),actualStroke:getComputedStyle(a).stroke,sampleStroke:getComputedStyle(l).stroke,count:document.querySelector('#native [data-v114-count="PERF"]').textContent,fallbackKinds:[...document.querySelectorAll('#fallback [data-v114-line]')].map(e=>e.dataset.v114Line),fallbackBleed:document.querySelector('#fallback [data-v114-line="BLEED"]').textContent,fallbackCut:document.querySelector('#fallback [data-v114-count="CUT"]').textContent,fallbackCrease:document.querySelector('#fallback [data-v114-count="CREASE"]').textContent};});
 await p.waitForFunction(()=>getComputedStyle(document.querySelector('#native [data-line-type="PERF"] path')).strokeDasharray!=='none');
 const before=await read();assert.equal(before.edge,'r33-proof-perf');assert.equal(before.actualDash,'2px, 2px');assert.equal(before.sampleDash,'2 2');assert.equal(before.sampleStroke,before.actualStroke);assert.equal(before.count,'1 条');assert.deepEqual(before.fallbackKinds,['BLEED','CUT','CREASE']);assert.ok(before.fallbackBleed.includes('此图未显示')&&before.fallbackCut!=='0 条'&&before.fallbackCrease!=='0 条');
 const b=await p.$('#native button[data-v114-mono]');if(w===390)await b.tap();else await b.click();const mono=await read();assert.equal(mono.actualStroke,'rgb(39, 52, 72)');assert.equal(mono.sampleStroke,mono.actualStroke);assert.equal(mono.actualDash,before.actualDash);assert.equal(mono.d,before.d);
 await p.screenshot({path:out+'/authored-perf-'+w+'.png'});results.push({viewport:w,authored:x,before,mono});await p.close();
}assert.deepEqual(errors,[]);await writeFile(out+'/perf-proof.json',JSON.stringify({defaults:rows,authored:results,errors},null,2));console.log('PASS 39 default models: zero PERF; 19 GLUE. Explicit validated authored PERF, two real browser viewports, 2/2 cadence and mono unchanged.');}
finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
